// BermeFit 2.0 — Controlador principal (VivaGym L'Eliana · Matrix, Zona Verde, Gamificación y Zepp Life)

import {
  DEFAULT_PROFILE,
  MATRIX_GUIDE,
  GUIDE_BY_ID,
  EXERCISE_SWAPS,
  WORKOUT_SPLITS,
  PROTEIN_PRESETS,
  COACHING_TIPS,
  createTomasStarterMeasurements,
  calculateRecompMetrics
} from './data.js';

import { getExerciseAnimationSVG } from './animations.js';

import {
  BADGE_DEFINITIONS,
  getLevelInfo,
  getWeeklyStats,
  evaluateBadges,
  launchConfetti
} from './gamification.js';

import {
  connectXiaomiScaleGATT,
  startXiaomiScalePassiveScan,
  simulateXiaomiScaleFrame,
  connectHeartRateBLE
} from './ble-devices.js';

import {
  parseHealthCsvFile,
  syncGalaxyWatchFromSheetUrl,
  getDemoSamsungAndScaleBundle
} from './importers.js';

import {
  APPS_SCRIPT_CODE,
  isValidAppsScriptUrl,
  formatWorkoutDetails,
  pushToCloudSheet,
  syncAllWithCloudSheet
} from './cloud-sync.js';

import { renderRecompChart, renderActivityChart } from './charts.js';

const STORAGE_KEY = 'bermefit_state_v2';

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function zoneTagClass(zone) {
  if (zone === 'amarilla') return 'tag-yellow-plate';
  if (zone === 'azul') return 'tag-blue-plate';
  if (zone === 'verde') return 'tag-green-zone';
  return 'tag-amber';
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const profile = { ...DEFAULT_PROFILE, ...(parsed.profile || {}) };
      const prevMig = Number(parsed.profileMigrationVersion) || 0;
      if (prevMig < 2) {
        if (profile.heightCm === 189) profile.heightCm = 186;
        if (profile.restingHr === 63) profile.restingHr = 59;
      }
      const loaded = {
        profile,
        profileMigrationVersion: 4,
        measurements: Array.isArray(parsed.measurements) && parsed.measurements.length
          ? parsed.measurements
          : createTomasStarterMeasurements(),
        workoutHistory: Array.isArray(parsed.workoutHistory) ? parsed.workoutHistory : [],
        watchWorkouts: Array.isArray(parsed.watchWorkouts) ? parsed.watchWorkouts : [],
        dailyActivity: Array.isArray(parsed.dailyActivity) ? parsed.dailyActivity : [],
        dailyLogs: parsed.dailyLogs || {},
        exerciseSwaps: parsed.exerciseSwaps || {},
        watchSheetUrl: parsed.watchSheetUrl || '',
        cloudSyncUrl: parsed.cloudSyncUrl || '',
        gamification: {
          xp: parsed.gamification?.xp ?? 150,
          badges: Array.isArray(parsed.gamification?.badges)
            ? parsed.gamification.badges
            : ['veteran_year1', 'muscle_guardian'],
          claimedWeeklyBonuses: parsed.gamification?.claimedWeeklyBonuses || []
        },
        activeDayId: parsed.activeDayId || 'vg_dia_a',
        savedStrengthDayId: parsed.savedStrengthDayId || 'vg_dia_a',
        theme: parsed.theme || 'light',
        tipIndex: parsed.tipIndex || 0
      };
      if (prevMig < 3) {
        let addedEllipXp = 0;
        const targetDates = new Set(['2026-12-16', '2026-12-18']);
        loaded.workoutHistory.forEach((w) => {
          if (w && targetDates.has(w.date) && !w.didElliptical) {
            w.didElliptical = true;
            w.ellipticalMin = w.ellipticalMin || 30;
            w.xpEarned = (Number(w.xpEarned) || 0) + 60;
            addedEllipXp += 60;
          }
        });
        if (addedEllipXp > 0) {
          loaded.gamification.xp += addedEllipXp;
          evaluateBadges(loaded);
          loaded._justCreditedEllipXp = addedEllipXp;
        }
      }
      if (prevMig < 4) {
        if (loaded.profile.age === 44) loaded.profile.age = 45;
        loaded.workoutHistory.forEach((w) => {
          if (w && w.date === '2026-12-16' && Array.isArray(w.exercises)) {
            const tri = w.exercises.find((ex) => ex.id === 'triceps_press');
            if (tri && Array.isArray(tri.sets) && tri.sets.length === 1) {
              tri.sets.push({ ...tri.sets[0], done: true });
              w.completedSets = (Number(w.completedSets) || 0) + 1;
              w.xpEarned = (Number(w.xpEarned) || 0) + 10;
              loaded.gamification.xp += 10;
            }
          }
        });
      }
      return loaded;
    }
  } catch {
    // ignore corrupt state
  }
  return {
    profile: { ...DEFAULT_PROFILE },
    profileMigrationVersion: 4,
    measurements: createTomasStarterMeasurements(),
    workoutHistory: [],
    watchWorkouts: [],
    dailyActivity: [],
    dailyLogs: {},
    exerciseSwaps: {},
    watchSheetUrl: '',
    cloudSyncUrl: '',
    gamification: {
      xp: 150, // Reconocimiento inicial por su 1.er año de constancia
      badges: ['veteran_year1', 'muscle_guardian'],
      claimedWeeklyBonuses: []
    },
    activeDayId: 'vg_dia_a',
    savedStrengthDayId: 'vg_dia_a',
    theme: 'light',
    tipIndex: 0
  };
}

let state = loadState();
const creditedEllipXpOnBoot = state._justCreditedEllipXp || 0;
delete state._justCreditedEllipXp;
try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* quota ignored */ }
let currentView = 'hoy';
let currentProgressSubtab = 'evolucion';
let currentGuideFilter = 'all';
let activeSession = null;
let sessionInterval = null;
let restTimerSec = 75;
let restInterval = null;
let activeScaleConn = null;
let activeScanConn = null;
let activeHrConn = null;
let pendingScaleReading = null;

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // quota ignored
  }
}

function getTodayLog() {
  const k = todayKey();
  if (!state.dailyLogs[k]) {
    state.dailyLogs[k] = { proteinGrams: 0, waterLiters: 0, fruitCount: 0, waterXpGiven: false, proteinXpGiven: false };
  } else if (typeof state.dailyLogs[k].fruitCount !== 'number') {
    state.dailyLogs[k].fruitCount = 0;
  }
  return state.dailyLogs[k];
}

function getLatestMeasurement() {
  if (!state.measurements.length) return null;
  return [...state.measurements].sort((a, b) => b.date.localeCompare(a.date))[0];
}

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove('show'), 3400);
}

function playBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.11, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.32);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.34);
  } catch {
    // noop
  }
}

function updateHeaderXp() {
  const lvl = getLevelInfo(state.gamification.xp);
  const lvEl = document.getElementById('header-level');
  const xpEl = document.getElementById('header-xp');
  if (lvEl) lvEl.textContent = lvl.level;
  if (xpEl) xpEl.textContent = lvl.xp;
}

function applyTheme(theme) {
  state.theme = theme;
  document.documentElement.setAttribute('data-theme', theme === 'dark' ? 'dark' : 'light');
  saveState();
  if (currentView === 'progreso' && currentProgressSubtab === 'evolucion') renderCharts();
}

function getActiveSplit() {
  return WORKOUT_SPLITS[state.profile.activeSplit] || WORKOUT_SPLITS.vivagym_matrix_3;
}

function getDayById(dayId) {
  const split = getActiveSplit();
  return split.days.find((d) => d.id === dayId) || split.days[0];
}

function getLastExerciseLog(exerciseId) {
  for (let i = state.workoutHistory.length - 1; i >= 0; i--) {
    const sess = state.workoutHistory[i];
    const found = (sess.exercises || []).find((e) => e.id === exerciseId);
    if (found && found.sets?.length) return found;
  }
  return null;
}

function buildWeightCoach(prev, item) {
  const stepKg = item.id === 'leg_press' ? 5 : (item.isGreenZone ? 2 : 2.5);
  const maxRepMatch = String(item.repRange || '12').match(/(\d+)\s*$/);
  const topRep = maxRepMatch ? parseInt(maxRepMatch[1], 10) : 12;
  const isWeighted = (item.defaultWeight || 0) > 0;

  if (!prev || !prev.sets?.length) {
    return {
      status: 'first',
      suggestedWeight: item.defaultWeight,
      banner: isWeighted
        ? `🎯 Primera vez en BermeFit: prueba con ${item.defaultWeight} kg. Si al acabar las ${item.sets} series notas que podías hacer 3+ más, marca 🟢 Fácil abajo.`
        : '🎯 Empieza suave cuidando la postura y la respiración.'
    };
  }

  // Usar el peso de trabajo real (máximo completado, por si ajustaste kilos en la serie 2 o 3)
  const completedWeights = prev.sets.map((s) => Number(s.weight) || 0).filter((w) => w > 0);
  const prevWeight = completedWeights.length ? Math.max(...completedWeights) : (Number(item.defaultWeight) || 0);
  const exceededTopClearly = prev.sets.length >= item.sets && prev.sets.every((s) => Number(s.reps) >= topRep + 2);

  if (prev.feeling === 'hard' && isWeighted && prevWeight > stepKg) {
    const lower = Number(Math.max(item.isGreenZone ? 2 : 5, prevWeight - stepKg).toFixed(1));
    return {
      status: 'down',
      suggestedWeight: lower,
      banner: `⬇️ Baja a ${lower} kg hoy: la última vez la marcaste como 🔴 Duro. Prioriza control y cero molestias.`
    };
  }

  if ((prev.feeling === 'easy' || (prev.feeling !== 'hard' && exceededTopClearly)) && isWeighted) {
    const nextW = Number((prevWeight + stepKg).toFixed(1));
    return {
      status: 'up',
      suggestedWeight: nextW,
      banner: `⬆️ ¡Hoy toca subir a ${nextW} kg (+${stepKg} kg)! ${item.isGreenZone ? 'Coge la siguiente mancuerna cómoda en Zona Verde.' : 'Truco Matrix: usa el pasador superior de +2,3 kg para subir suave sin saltar una placa entera.'}`
    };
  }

  return {
    status: 'keep',
    suggestedWeight: prevWeight,
    banner: isWeighted
      ? `🎯 Mantén ${prevWeight} kg hoy (marcaste 🟡 Justo) e intenta completar ${item.sets} × ${topRep} muy cómodas; cuando sobren fuerzas, marca 🟢 Fácil y subirá solo.`
      : `🎯 Mantén el ritmo y busca completar ${item.sets} × ${item.repRange} controladas.`
  };
}

const ACTIVE_SESSION_KEY = 'bermefit_active_session_v1';
let wakeLockSentinel = null;

function saveActiveSession() {
  try {
    if (!activeSession) {
      localStorage.removeItem(ACTIVE_SESSION_KEY);
      return;
    }
    localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify({
      date: todayKey(),
      session: activeSession
    }));
  } catch { /* noop */ }
}

function loadSavedSessionForDay(dayId) {
  try {
    const raw = localStorage.getItem(ACTIVE_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.date === todayKey() && parsed?.session?.dayId === dayId) {
      const s = parsed.session;
      // Migración suave si venía de una sesión previa con solo startedAt
      if (typeof s.timerRunning !== 'boolean') {
        const hasProgress = (s.exercises || []).some((ex) => (ex.sets || []).some((st) => st.done)) || s.ellipticalDone;
        s.elapsedSec = 0;
        s.timerRunning = Boolean(hasProgress);
        s.timerStartedAt = hasProgress ? (s.startedAt || Date.now()) : null;
      }
      return s;
    }
  } catch { /* noop */ }
  return null;
}

function vibratePhone(pattern) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch { /* noop */ }
}

function getSessionElapsedSec(sess = activeSession) {
  if (!sess) return 0;
  const base = Number(sess.elapsedSec) || 0;
  if (sess.timerRunning && sess.timerStartedAt) {
    return base + Math.max(0, Math.floor((Date.now() - sess.timerStartedAt) / 1000));
  }
  return base;
}

function updateSessionTimerUI() {
  const el = document.getElementById('session-elapsed');
  const startBtn = document.getElementById('session-start-btn');
  const resetBtn = document.getElementById('session-reset-timer-btn');
  const finishBtn = document.getElementById('finish-workout-btn');
  if (!activeSession) return;

  const s = getSessionElapsedSec(activeSession);
  if (el) {
    el.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    el.classList.toggle('running', Boolean(activeSession.timerRunning));
  }
  if (startBtn) {
    if (activeSession.timerRunning) {
      startBtn.textContent = '⏸ Pausar';
      startBtn.classList.remove('btn-primary');
      startBtn.classList.add('btn-secondary');
    } else {
      startBtn.textContent = s > 0 ? '▶ Reanudar' : '▶ Iniciar entreno';
      startBtn.classList.remove('btn-secondary');
      startBtn.classList.add('btn-primary');
    }
  }
  if (resetBtn) {
    resetBtn.style.display = (!activeSession.timerRunning && s > 0) ? '' : 'none';
  }
  if (finishBtn) {
    const doneSets = (activeSession.exercises || []).reduce((a, ex) => a + ex.sets.filter((st) => st.done).length, 0);
    const active = activeSession.timerRunning || s > 0 || doneSets > 0 || activeSession.ellipticalDone;
    finishBtn.classList.toggle('btn-primary', active);
    finishBtn.classList.toggle('btn-secondary', !active);
  }
}

function startSessionTimer(toastMsg = null) {
  if (!activeSession || activeSession.timerRunning) return;
  activeSession.timerRunning = true;
  activeSession.timerStartedAt = Date.now();
  saveActiveSession();
  startElapsedClock();
  updateSessionTimerUI();
  if (toastMsg) showToast(toastMsg);
}

function pauseSessionTimer() {
  if (!activeSession || !activeSession.timerRunning) return;
  activeSession.elapsedSec = getSessionElapsedSec(activeSession);
  activeSession.timerRunning = false;
  activeSession.timerStartedAt = null;
  clearInterval(sessionInterval);
  sessionInterval = null;
  saveActiveSession();
  updateSessionTimerUI();
}

function resetSessionTimer() {
  if (!activeSession) return;
  activeSession.elapsedSec = 0;
  activeSession.timerRunning = false;
  activeSession.timerStartedAt = null;
  clearInterval(sessionInterval);
  sessionInterval = null;
  saveActiveSession();
  updateSessionTimerUI();
}

function initSessionForDay(dayId) {
  const restored = loadSavedSessionForDay(dayId);
  if (restored) {
    activeSession = restored;
    startElapsedClock();
    updateSessionTimerUI();
    return;
  }
  const day = getDayById(dayId);
  activeSession = {
    dayId: day.id,
    isCardioBonus: Boolean(day.isCardioBonus),
    title: day.title,
    timerRunning: false,
    timerStartedAt: null,
    elapsedSec: 0,
    ellipticalDone: false,
    ellipticalMin: day.ellipticalMin || (day.isCardioBonus ? 40 : 30),
    podcastTitle: '',
    exercises: day.exercises.map((item) => {
      const guide = GUIDE_BY_ID[item.id] || {};
      const swappedName = state.exerciseSwaps[`${day.id}:${item.id}`];
      const prev = getLastExerciseLog(item.id);
      const coach = buildWeightCoach(prev, item);
      const sets = [];
      for (let i = 0; i < item.sets; i++) {
        const ps = prev?.sets?.[i];
        sets.push({
          weight: coach.suggestedWeight,
          reps: coach.status === 'up'
            ? (parseInt(item.repRange, 10) || 10)
            : (ps ? ps.reps : (parseInt(item.repRange, 10) || 12)),
          done: false
        });
      }
      const prevMaxW = prev ? Math.max(...prev.sets.map((s) => Number(s.weight) || 0), 0) : 0;
      return {
        ...item,
        matrixName: swappedName || guide.matrixName || item.id,
        spanishName: guide.spanishName || '',
        zone: guide.zone || 'amarilla',
        zoneLabel: guide.zoneLabel || 'Matrix',
        muscle: guide.muscle || '',
        functionalBenefit: guide.functionalBenefit || '',
        setupSteps: guide.setupSteps || [],
        cue: guide.cue || '',
        animKey: guide.animKey || item.id,
        youtubeQuery: guide.youtubeQuery || `${guide.matrixName || item.id} how to use`,
        coach,
        feeling: 'just',
        collapsed: false,
        prevMaxWeight: prevMaxW,
        prevSummary: prev
          ? `Última vez: ${prevMaxW} kg × ${prev.sets.map((s) => s.reps).join('/')}${prev.feeling === 'easy' ? ' (🟢 Fácil)' : prev.feeling === 'hard' ? ' (🔴 Duro)' : ' (🟡 Justo)'}`
          : 'Sin registro previo todavía',
        sets
      };
    })
  };
  saveActiveSession();
  startElapsedClock();
  updateSessionTimerUI();
}

function startElapsedClock() {
  clearInterval(sessionInterval);
  sessionInterval = null;
  updateSessionTimerUI();
  if (!activeSession || !activeSession.timerRunning) return;
  sessionInterval = setInterval(updateSessionTimerUI, 1000);
}

function formatTimer(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function updateRestDisplay() {
  const txt = formatTimer(restTimerSec);
  const disp = document.getElementById('rest-display');
  const btn = document.getElementById('rest-toggle-btn');
  if (disp) {
    disp.textContent = txt;
    disp.classList.toggle('running', Boolean(restInterval));
  }
  if (btn) btn.textContent = restInterval ? 'Pausar' : 'Iniciar';

  const floatBar = document.getElementById('floating-rest-bar');
  const floatDisp = document.getElementById('floating-rest-display');
  if (floatDisp) floatDisp.textContent = txt;
  if (floatBar) {
    floatBar.classList.toggle('visible', Boolean(restInterval) && currentView === 'entrenar');
  }
}

function startRestTimer(seconds = null) {
  if (seconds !== null) restTimerSec = seconds;
  clearInterval(restInterval);
  restInterval = setInterval(() => {
    restTimerSec--;
    updateRestDisplay();
    if (restTimerSec <= 0) {
      clearInterval(restInterval);
      restInterval = null;
      playBeep();
      vibratePhone([90, 60, 90]);
      showToast('Descanso listo. ¡A por la siguiente serie!');
      updateRestDisplay();
    }
  }, 1000);
  updateRestDisplay();
}

function computeSessionXpPreview() {
  if (!activeSession) return 0;
  if (activeSession.isCardioBonus) {
    return activeSession.ellipticalDone ? 90 : 0;
  }
  const doneSets = activeSession.exercises.reduce((a, ex) => a + ex.sets.filter((s) => s.done).length, 0);
  let xp = doneSets * 10;
  if (doneSets >= 3) xp += 80; // Bono completar bloque de fuerza
  if (activeSession.ellipticalDone) xp += 60; // Bono elíptica + podcast
  return xp;
}

/* ==================== RENDERIZADO ==================== */

function switchView(viewName) {
  currentView = viewName;
  document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
  const el = document.getElementById(`view-${viewName}`);
  if (el) el.classList.add('active');

  document.querySelectorAll('.nav-btn, .nav-mobile-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.view === viewName);
  });

  updateHeaderXp();
  updateRestDisplay();
  if (viewName === 'hoy') renderHoy();
  if (viewName === 'entrenar') renderEntrenar();
  if (viewName === 'maquinas') renderGuiaMatrix();
  if (viewName === 'progreso') renderProgreso();
}

function renderHoy() {
  const lvl = getLevelInfo(state.gamification.xp);
  const weekly = getWeeklyStats(state);
  const latest = getLatestMeasurement();
  const metrics = calculateRecompMetrics(state.profile, latest?.weightKg, latest?.bodyFatPct);
  const log = getTodayLog();

  // Banner nivel + semana
  document.getElementById('banner-level-num').textContent = lvl.level;
  document.getElementById('banner-level-title').textContent = `Nivel ${lvl.level} · ${lvl.title}`;
  document.getElementById('banner-xp-label').textContent = `${lvl.xp} XP`;
  document.getElementById('banner-xp-bar').style.width = `${lvl.pct}%`;
  document.getElementById('banner-xp-next').textContent = lvl.next
    ? `Te faltan ${lvl.remaining} XP para Nivel ${lvl.next.level} · ${lvl.next.title}`
    : '¡Has alcanzado el nivel máximo BermeFit!';

  const baseDaysDone = weekly.bonusCardioCount > 0 ? weekly.strengthDaysDone : weekly.daysDone;
  document.getElementById('week-progress-tag').textContent = weekly.bonusCardioCount > 0
    ? `${baseDaysDone} / ${weekly.goal} fuerza · +${weekly.bonusCardioCount} 🎧`
    : `${weekly.daysDone} / ${weekly.goal} días`;
  const labels = ['Día A · Base', 'Día B · Espalda', 'Día C · Funcional'];
  const bonusPill = weekly.bonusCardioCount > 0
    ? `<div class="week-bonus-pill">🎧 +${weekly.bonusCardioCount} ${weekly.bonusCardioCount === 1 ? 'día bonus' : 'días bonus'} de Elíptica + Podcast esta semana</div>`
    : '';
  document.getElementById('week-dots').innerHTML = labels.map((lbl, idx) => {
    const done = idx < baseDaysDone;
    return `<div class="week-slot ${done ? 'done' : ''}">${done ? '✓ ' : ''}${lbl}</div>`;
  }).join('') + bonusPill;

  // KPIs
  document.getElementById('kpi-weight').textContent = `${metrics.weight.toFixed(1)} kg`;
  const sortedDesc = [...state.measurements].sort((a, b) => b.date.localeCompare(a.date));
  const prevM = sortedDesc[1] || sortedDesc[0];
  const diff = prevM && prevM !== sortedDesc[0] ? Number((metrics.weight - prevM.weightKg).toFixed(2)) : 0;
  document.getElementById('kpi-weight-meta').textContent = diff < 0
    ? `${diff.toFixed(2)} kg desde ${prevM.date} · IMC ${metrics.bmi}`
    : `IMC ${metrics.bmi} · Meta suave -${metrics.weeklyLossKg} kg/sem`;

  document.getElementById('kpi-muscle').textContent = `${(latest?.muscleMassKg || 76.56).toFixed(2)} kg`;
  document.getElementById('kpi-muscle-meta').textContent = `Grasa ${metrics.fatPct}% · Grasa visceral: ${latest?.visceralFat || 17}`;

  const waterGoal = state.profile.waterGoalLiters || 3.3;
  const scaleWater = latest?.waterPct ?? state.profile.waterPct ?? 43.4;
  const waterLabelEl = document.getElementById('kpi-water-label');
  if (waterLabelEl) waterLabelEl.textContent = `Agua hoy (Báscula: ${String(scaleWater).replace('.', ',')}%)`;
  document.getElementById('kpi-water').textContent = `${log.waterLiters.toFixed(2)} / ${waterGoal.toFixed(1)} L`;

  const protPct = Math.min(100, Math.round((log.proteinGrams / metrics.proteinGrams) * 100));
  document.getElementById('kpi-protein').textContent = `${log.proteinGrams} / ${metrics.proteinGrams} g`;
  document.getElementById('kpi-protein-bar').style.width = `${protPct}%`;
  const fruitMetaEl = document.getElementById('kpi-fruit-meta');
  if (fruitMetaEl) fruitMetaEl.textContent = `🍊 Fruta hoy: ${log.fruitCount || 0} / 2 piezas`;

  // Siguiente sesión
  const day = getDayById(state.activeDayId);
  document.getElementById('today-workout-badge').textContent = `VivaGym L'Eliana · ${day.shortDay}`;
  document.getElementById('today-workout-title').textContent = day.title;
  document.getElementById('today-workout-focus').textContent = day.isCardioBonus
    ? `Descanso activo · Cero pesas · ${day.ellipticalMin} min Elíptica suave Zona 2 + Podcast`
    : `~${day.strengthMin} min máquinas y Zona Verde + ${day.ellipticalMin} min Elíptica con Podcast`;
  document.getElementById('today-why-combo').textContent = day.whyThisCombo;

  document.getElementById('today-exercise-preview').innerHTML = day.exercises.map((item) => {
    const g = GUIDE_BY_ID[item.id] || {};
    return `
      <li>
        <span>
          <strong>${g.matrixName || item.id}</strong>
          ${item.isNewForUser ? '<span class="tag tag-amber" style="margin-left:6px;">Nuevo</span>' : ''}
        </span>
        <span class="tag ${zoneTagClass(g.zone)} tabular">${item.sets} × ${item.repRange}</span>
      </li>
    `;
  }).join('') + `
    <li>
      <span><strong>🎧 Elíptica + Podcast (Zona 2)</strong></span>
      <span class="tag tag-amber tabular">${day.ellipticalMin} min</span>
    </li>
  `;

  // Misiones semanales
  document.getElementById('weekly-missions-list').innerHTML = weekly.missions.map((m) => `
    <div class="mission-item ${m.done ? 'done' : ''}">
      <div>
        <strong>${m.done ? '✓ ' : ''}${m.title}</strong>
        <div style="font-size:0.75rem;color:var(--text-muted);">Progreso: ${m.progress} / ${m.target}</div>
      </div>
      <span class="tag ${m.done ? 'tag-accent' : 'tag-amber'} tabular">+${m.rewardXp} XP</span>
    </div>
  `).join('');

  // Comidas rápidas (1 toque)
  document.getElementById('hoy-protein-presets').innerHTML = renderFoodPresetButtonsHtml();

  // Consejo
  const tip = COACHING_TIPS[state.tipIndex % COACHING_TIPS.length];
  document.getElementById('coaching-tip-title').textContent = tip.title;
  document.getElementById('coaching-tip-body').textContent = tip.body;
}

function renderEntrenar() {
  const split = getActiveSplit();
  const sel = document.getElementById('split-select');
  sel.innerHTML = Object.values(WORKOUT_SPLITS)
    .map((s) => `<option value="${s.id}" ${s.id === split.id ? 'selected' : ''}>${s.name}</option>`)
    .join('');
  document.getElementById('split-subtitle').textContent = split.subtitle;

  const activeDay = getDayById(state.activeDayId);
  state.activeDayId = activeDay.id;

  document.getElementById('day-tabs').innerHTML = split.days.map((d) => `
    <button class="day-pill ${d.id === activeDay.id ? 'active' : ''}" data-day-id="${d.id}" role="tab">
      <strong>${d.shortDay} · ${d.title.split('—')[0].trim()}</strong>
      <span>${d.focus}</span>
    </button>
  `).join('');

  const isCardioBonus = Boolean(activeDay.isCardioBonus);
  const strengthFirst = state.profile.preferStrengthFirst !== false;
  document.getElementById('order-label').innerHTML = isCardioBonus
    ? `<strong>Descanso activo (Martes / Jueves):</strong> Cero pesas hoy · Disfruta ${activeDay.ellipticalMin} min de elíptica suave en Zona 2 (130–142 bpm) con tu podcast`
    : (strengthFirst
      ? `<strong>Orden sugerido:</strong> 1.º Máquinas Matrix y Zona Verde (~${activeDay.strengthMin} min) → 2.º Elíptica + Podcast de premio (${activeDay.ellipticalMin} min)`
      : `<strong>Tu orden habitual:</strong> 1.º Elíptica + Podcast (${activeDay.ellipticalMin} min) → 2.º Máquinas Matrix y Zona Verde (~${activeDay.strengthMin} min)`);

  const toggleOrderBtn = document.getElementById('btn-toggle-order');
  if (toggleOrderBtn) toggleOrderBtn.style.display = isCardioBonus ? 'none' : '';
  const weightGuideEl = document.getElementById('weight-progression-guide');
  if (weightGuideEl) weightGuideEl.style.display = isCardioBonus ? 'none' : '';
  const restBoxEl = document.getElementById('rest-timer-box');
  if (restBoxEl) restBoxEl.style.display = isCardioBonus ? 'none' : '';

  if (!activeSession || activeSession.dayId !== activeDay.id) {
    initSessionForDay(activeDay.id);
  }

  renderWorkoutBlocks();
  updateRestDisplay();
  updateSessionTimerUI();
}

function renderWorkoutBlocks() {
  if (!activeSession) return;
  const isCardioBonus = Boolean(activeSession.isCardioBonus);
  let totalSets = 0;
  let doneSets = 0;
  activeSession.exercises.forEach((ex) => ex.sets.forEach((s) => {
    totalSets++;
    if (s.done) doneSets++;
  }));

  const setsLabelEl = document.getElementById('session-sets-label');
  if (setsLabelEl) setsLabelEl.textContent = isCardioBonus ? 'Cardio' : 'Series';
  document.getElementById('session-sets-done').textContent = isCardioBonus
    ? (activeSession.ellipticalDone ? '1 / 1 ✓' : '0 / 1')
    : `${doneSets} / ${totalSets}`;
  document.getElementById('session-xp-preview').textContent = `+${computeSessionXpPreview()} XP`;
  updateSessionTimerUI();
  const progFill = document.getElementById('session-progress-fill');
  if (progFill) {
    const pct = isCardioBonus
      ? (activeSession.ellipticalDone ? 100 : 0)
      : (totalSets > 0 ? Math.round((doneSets / totalSets) * 100) : 0);
    progFill.style.width = `${pct}%`;
  }

  const strengthHtml = `
    <div class="exercise-list">
      ${activeSession.exercises.map((ex, exIdx) => {
        const swaps = EXERCISE_SWAPS[ex.id] || [];
        const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(ex.youtubeQuery)}`;
        const exDoneCount = ex.sets.filter((s) => s.done).length;
        const isAllDone = ex.sets.length > 0 && exDoneCount === ex.sets.length;
        const isCollapsed = Boolean(ex.collapsed);
        return `
          <article class="exercise-card ${isAllDone ? 'all-done' : ''} ${isCollapsed ? 'collapsed' : ''}">
            <div class="exercise-top" style="margin-bottom:${isCollapsed ? '0' : '10px'};">
              <div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:5px;">
                  <span class="tag ${zoneTagClass(ex.zone)}">${ex.zoneLabel}</span>
                  ${isAllDone ? '<span class="tag tag-accent">✓ Completada</span>' : (ex.isNewForUser ? '<span class="tag tag-amber">Nuevo · ¡Pruébalo!</span>' : '')}
                  <span class="tag tabular">${exDoneCount}/${ex.sets.length} · ${ex.repRange}</span>
                </div>
                <h3 class="exercise-name">${ex.matrixName} <span style="font-weight:400;font-size:0.86rem;color:var(--text-muted);">· ${ex.spanishName}</span></h3>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button type="button" class="btn btn-subtle btn-sm" data-toggle-collapse="${exIdx}">${isCollapsed ? 'Abrir' : 'Plegar'}</button>
                ${!isCollapsed && swaps.length ? `<button type="button" class="btn btn-subtle btn-sm" data-swap-ex="${exIdx}">¿Ocupada?</button>` : ''}
                ${!isCollapsed ? `<button type="button" class="btn btn-subtle btn-sm" data-add-set="${exIdx}">+ Serie</button>` : ''}
              </div>
            </div>

            <div class="exercise-collapse-body">
              <div class="exercise-grid">
                <div class="anim-box">
                  ${getExerciseAnimationSVG(ex.animKey, ex.matrixName)}
                  <a class="btn btn-subtle btn-sm" href="${ytUrl}" target="_blank" rel="noopener noreferrer" style="width:100%;">
                    ▶ Vídeo corto YouTube
                  </a>
                </div>

                <div>
                  <p class="exercise-benefit"><strong>Para tu día a día:</strong> ${ex.functionalBenefit}</p>

                  <div class="weight-coach-banner ${ex.coach?.status || ''}">
                    ${ex.coach?.banner || ''}
                  </div>

                  <details class="guide-accordion" style="margin-bottom:10px;">
                    <summary>Cómo ajustar esta máquina en 10 segundos</summary>
                    <ol>
                      ${ex.setupSteps.map((st) => `<li>${st}</li>`).join('')}
                    </ol>
                  </details>

                  <div style="overflow-x:auto;">
                    <table class="sets-table">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Peso (kg)</th>
                          <th>Reps</th>
                          <th>OK</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${ex.sets.map((s, sIdx) => `
                          <tr class="${s.done ? 'set-done' : ''}">
                            <td class="tabular" style="font-weight:700;">${sIdx + 1}</td>
                            <td>
                              <div class="stepper">
                                <button type="button" class="step-btn" data-step="w:${exIdx}:${sIdx}:-1" aria-label="Bajar peso">−</button>
                                <input class="set-input tabular" type="number" step="0.5" min="0" value="${s.weight}" data-field="weight" data-ex="${exIdx}" data-set="${sIdx}" aria-label="Peso" />
                                <button type="button" class="step-btn" data-step="w:${exIdx}:${sIdx}:1" aria-label="Subir peso">+</button>
                              </div>
                            </td>
                            <td>
                              <div class="stepper">
                                <button type="button" class="step-btn" data-step="r:${exIdx}:${sIdx}:-1" aria-label="Menos reps">−</button>
                                <input class="set-input reps-input tabular" type="number" min="1" max="120" value="${s.reps}" data-field="reps" data-ex="${exIdx}" data-set="${sIdx}" aria-label="Repeticiones" />
                                <button type="button" class="step-btn" data-step="r:${exIdx}:${sIdx}:1" aria-label="Más reps">+</button>
                              </div>
                            </td>
                            <td>
                              <button type="button" class="set-check-btn ${s.done ? 'done' : ''}" data-toggle-set="${exIdx}:${sIdx}" title="Marcar serie completada">✓</button>
                            </td>
                          </tr>
                        `).join('')}
                      </tbody>
                    </table>
                  </div>

                  <div class="feeling-row">
                    <span class="feeling-label">¿Cómo notaste el peso?</span>
                    <button type="button" class="feeling-btn ${ex.feeling === 'easy' ? 'active-easy' : ''}" data-set-feeling="${exIdx}:easy">🟢 Fácil</button>
                    <button type="button" class="feeling-btn ${ex.feeling === 'just' ? 'active-just' : ''}" data-set-feeling="${exIdx}:just">🟡 Justo</button>
                    <button type="button" class="feeling-btn ${ex.feeling === 'hard' ? 'active-hard' : ''}" data-set-feeling="${exIdx}:hard">🔴 Duro</button>
                  </div>

                  <div style="margin-top:6px;font-size:0.78rem;color:var(--text-muted);">${ex.prevSummary}</div>
                </div>
              </div>
            </div>
          </article>
        `;
      }).join('')}
    </div>
  `;

  const ellipXp = isCardioBonus ? 90 : 60;
  const ellipOptions = [20, 25, 30, 35, 40, 45, 50].map((mins) => {
    const note = isCardioBonus && mins === 40
      ? ' (Ideal Día Bonus)'
      : (!isCardioBonus && mins === 30 ? ' (Tu clásico)' : '');
    return `<option value="${mins}" ${activeSession.ellipticalMin === mins ? 'selected' : ''}>${mins} min${note}</option>`;
  }).join('');

  const podcastHtml = `
    <article class="podcast-card">
      <div class="anim-box">
        ${getExerciseAnimationSVG('elliptical', 'Elíptica con Podcast')}
      </div>
      <div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
          <span class="tag tag-amber">🎧 ${isCardioBonus ? 'Día Bonus · Descanso activo' : 'Tu momento favorito'} · +${ellipXp} XP</span>
          <span class="tag tag-info">Zona 2 (130–142 bpm) · Watch Ultra</span>
        </div>
        <h3 class="exercise-name">${isCardioBonus ? 'Solo Elíptica + Podcast' : 'Elíptica + Podcast'} (${activeSession.ellipticalMin} min)</h3>
        <p class="exercise-benefit">${isCardioBonus
          ? 'Hoy tus músculos y hombros descansan (cero pesas). Rueda cómodo en Zona 2 escuchando tu podcast: cero impacto articular y oro puro para tu salud cardiovascular y grasa visceral.'
          : 'Ritmo cómodo donde puedas disfrutar del episodio sin ahogarte. Cero impacto articular y genial contra la grasa visceral.'}</p>
        <div class="form-grid" style="margin-top:10px;">
          <div class="field">
            <label for="podcast-input">¿Qué podcast escuchas hoy? (opcional)</label>
            <input id="podcast-input" class="input" type="text" placeholder="Ej. Nadie Sabe Nada, The Wild Project..." value="${activeSession.podcastTitle || ''}" />
          </div>
          <div class="field">
            <label for="ellip-min-select">Minutos</label>
            <select id="ellip-min-select" class="select">
              ${ellipOptions}
            </select>
          </div>
          <div class="field" style="justify-content:flex-end;">
            <button type="button" class="btn ${activeSession.ellipticalDone ? 'btn-primary' : 'btn-secondary'}" id="btn-toggle-elliptical">
              ${activeSession.ellipticalDone ? `✓ Elíptica hecha (+${ellipXp} XP)` : `Marcar elíptica hecha (+${ellipXp} XP)`}
            </button>
          </div>
        </div>
      </div>
    </article>
  `;

  const container = document.getElementById('workout-blocks-container');
  if (isCardioBonus) {
    container.innerHTML = podcastHtml;
  } else {
    const strengthFirst = state.profile.preferStrengthFirst !== false;
    container.innerHTML = strengthFirst ? (strengthHtml + podcastHtml) : (podcastHtml + strengthHtml);
  }
}

function renderGuiaMatrix() {
  document.querySelectorAll('#guide-filters .filter-pill').forEach((p) => {
    p.classList.toggle('active', p.dataset.zone === currentGuideFilter);
  });

  const items = currentGuideFilter === 'all'
    ? MATRIX_GUIDE
    : MATRIX_GUIDE.filter((m) => m.zone === currentGuideFilter);

  document.getElementById('matrix-guide-grid').innerHTML = items.map((m) => {
    const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(m.youtubeQuery)}`;
    return `
      <article class="guide-card">
        <div class="anim-box">
          ${getExerciseAnimationSVG(m.animKey, m.matrixName)}
        </div>
        <div>
          <span class="tag ${zoneTagClass(m.zone)}">${m.zoneLabel}</span>
          <h3 class="card-title" style="margin-top:6px;">${m.matrixName}</h3>
          <div style="font-size:0.82rem;color:var(--text-muted);">${m.spanishName} · <strong>${m.muscle}</strong></div>
        </div>
        <p style="font-size:0.82rem;margin:0;color:var(--text);">${m.functionalBenefit}</p>
        <ol class="setup-steps">
          ${m.setupSteps.map((s) => `<li>${s}</li>`).join('')}
        </ol>
        <a class="btn btn-secondary btn-sm" href="${ytUrl}" target="_blank" rel="noopener noreferrer" style="margin-top:auto;">
          ▶ Ver vídeo corto en YouTube
        </a>
      </article>
    `;
  }).join('');
}

function renderCharts() {
  renderRecompChart(document.getElementById('recomp-chart'), state.measurements);
  renderActivityChart(document.getElementById('activity-chart'), state.dailyActivity, state.profile.dailyStepsGoal || 8500);
}

function renderWeightProgressCard() {
  const grid = document.getElementById('weight-progress-grid');
  const countEl = document.getElementById('weight-progress-count');
  if (!grid) return;

  // Mapa de configuración de cada ejercicio en tu rutina para calcular la propuesta de la próxima sesión
  const planItemById = {};
  Object.values(WORKOUT_SPLITS).forEach((sp) => {
    (sp.days || []).forEach((d) => {
      (d.exercises || []).forEach((ex) => {
        if (!planItemById[ex.id]) planItemById[ex.id] = ex;
      });
    });
  });

  // Recoger historial cronológico de state.workoutHistory
  const byEx = new Map();
  const sortedHist = [...(state.workoutHistory || [])].sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  sortedHist.forEach((sess) => {
    (sess.exercises || []).forEach((ex) => {
      const sets = ex.sets || [];
      if (!sets.length) return;
      const weights = sets.map((s) => Number(s.weight) || 0);
      const maxW = Math.max(...weights, 0);
      const key = ex.id || ex.name;
      if (!byEx.has(key)) {
        byEx.set(key, { id: ex.id, name: ex.name, entries: [] });
      }
      byEx.get(key).entries.push({
        date: sess.date,
        weight: maxW,
        repsTxt: sets.map((s) => s.reps).join('/'),
        feeling: ex.feeling || 'just',
        raw: ex
      });
    });
  });

  const items = Array.from(byEx.values());
  if (countEl) {
    countEl.textContent = `${items.length} ${items.length === 1 ? 'máquina' : 'máquinas'}`;
  }

  if (!items.length) {
    grid.innerHTML = `<div style="color:var(--text-muted);font-size:0.85rem;">Completa tu primera sesión en VivaGym y aquí verás la evolución automática de kilos, récords y próximas subidas de cada máquina Matrix.</div>`;
    return;
  }

  const feelingLabel = (f) => (f === 'easy' ? '🟢 Fácil' : f === 'hard' ? '🔴 Duro' : '🟡 Justo');
  grid.innerHTML = items.map((item) => {
    const g = GUIDE_BY_ID[item.id] || {};
    const first = item.entries[0];
    const last = item.entries[item.entries.length - 1];
    const bestW = Math.max(...item.entries.map((e) => e.weight), 0);
    const delta = Number((last.weight - first.weight).toFixed(1));
    const isWeighted = bestW > 0 || ((planItemById[item.id]?.defaultWeight || 0) > 0);
    const planDef = planItemById[item.id] || { id: item.id, sets: 3, repRange: '12', defaultWeight: bestW, isGreenZone: g.zone === 'verde' };
    const coach = buildWeightCoach(last.raw, planDef);

    const trail = item.entries.slice(-5).map((e) => (isWeighted ? `${e.weight}` : e.repsTxt)).join(' → ');
    const deltaTag = isWeighted
      ? (delta > 0
        ? `<span class="tag tag-accent tabular">+${delta} kg</span>`
        : (item.entries.length === 1
          ? `<span class="tag tabular">Base · 1.ª sem</span>`
          : `<span class="tag tabular">Récord ${bestW} kg</span>`))
      : `<span class="tag tag-green-zone">${item.entries.length} ses.</span>`;

    let nextLine = '';
    if (isWeighted) {
      if (coach.status === 'up') nextLine = `⬆️ Próxima sesión sube sola a ${coach.suggestedWeight} kg`;
      else if (coach.status === 'down') nextLine = `⬇️ Próxima sesión ajusta a ${coach.suggestedWeight} kg`;
      else nextLine = `🎯 Próxima sesión: mantener ${coach.suggestedWeight} kg`;
    } else {
      nextLine = `🎯 Última: ${last.repsTxt} (${feelingLabel(last.feeling)})`;
    }

    return `
      <div class="weight-prog-item">
        <div class="weight-prog-top">
          <div>
            <strong style="font-size:0.9rem;">${g.matrixName || item.name || item.id}</strong>
            <div style="font-size:0.74rem;color:var(--text-muted);">${last.date} · ${feelingLabel(last.feeling)}</div>
          </div>
          ${deltaTag}
        </div>
        <div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;">
          <span class="weight-prog-val tabular">${isWeighted ? `${last.weight} kg` : 'Peso corporal'}</span>
          <span style="font-size:0.76rem;color:var(--text-muted);" class="tabular">${last.repsTxt} reps${isWeighted && bestW > last.weight ? ` · Máx ${bestW} kg` : ''}</span>
        </div>
        <div class="weight-prog-trail tabular">${item.entries.length > 1 ? `Evolución: ${trail}${isWeighted ? ' kg' : ''}` : `Primera marca registrada (${item.entries.length} sesión)`}</div>
        <div class="weight-prog-next">${nextLine}</div>
      </div>
    `;
  }).join('');
}

function renderProgreso() {
  document.querySelectorAll('[data-subtab]').forEach((b) => {
    b.classList.toggle('active', b.dataset.subtab === currentProgressSubtab);
  });
  document.getElementById('subtab-evolucion').style.display = currentProgressSubtab === 'evolucion' ? 'block' : 'none';
  document.getElementById('subtab-nutricion').style.display = currentProgressSubtab === 'nutricion' ? 'block' : 'none';

  if (currentProgressSubtab === 'nutricion') {
    renderNutricion();
    return;
  }

  document.getElementById('m-date').value = todayKey();
  const sortedDescM = [...state.measurements].sort((a, b) => b.date.localeCompare(a.date));
  const latest = sortedDescM[0] || {};
  const prevM = sortedDescM.find((m, idx) => idx > 0 && m.date !== latest.date) || sortedDescM[1] || null;

  const subEl = document.getElementById('zepp-summary-subtitle');
  if (subEl) {
    let subText = latest.date
      ? `Último pesaje: ${latest.date}${latest.source ? ` (${latest.source})` : ''}`
      : 'Sin pesajes registrados todavía.';
    if (latest.weightKg && prevM?.weightKg) {
      const dw = latest.weightKg - prevM.weightKg;
      const sign = dw > 0 ? '+' : '';
      subText += ` · Vs. ${prevM.date}: ${sign}${dw.toFixed(2)} kg`;
      if (latest.muscleMassKg && prevM.muscleMassKg) {
        const dm = latest.muscleMassKg - prevM.muscleMassKg;
        subText += ` · Músculo ${dm >= 0 ? '+' : ''}${dm.toFixed(2)} kg`;
      }
    }
    subEl.textContent = subText;
  }

  const estProteinPct = latest.proteinPct ?? (
    latest.bodyFatPct && latest.waterPct && latest.weightKg
      ? Number(Math.max(10, Math.min(25, 100 - latest.bodyFatPct - latest.waterPct - (((latest.boneMassKg || 4.1) / latest.weightKg) * 100))).toFixed(1))
      : null
  );

  const heightCm = Number(state.profile.heightCm) || 186;
  const curWeight = Number(latest.weightKg) || state.profile.startWeightKg || 130.4;
  const bmi = Number((curWeight / Math.pow(heightCm / 100, 2)).toFixed(1));
  const bmiNote = bmi >= 35
    ? `Meta intermedia: < 35 (${heightCm} cm)`
    : bmi >= 30
      ? `¡Bajando hacia < 30! (${heightCm} cm)`
      : `Muy buena zona (${heightCm} cm)`;

  const scoreTag = document.getElementById('zepp-score-tag');
  if (scoreTag) {
    scoreTag.textContent = latest.bodyScore
      ? `Puntuación: ${latest.bodyScore}`
      : `IMC ${bmi.toFixed(1)}`;
  }

  const zeppCards = [
    {
      label: 'Peso actual',
      val: `${curWeight.toFixed(1)} kg`,
      meta: 'Meta intermedia: bajar de 125 kg'
    },
    {
      label: 'IMC',
      val: `${bmi.toFixed(1)}`,
      meta: bmiNote
    },
    {
      label: 'Grasa corporal',
      val: latest.bodyFatPct ? `${latest.bodyFatPct}%` : '--%',
      meta: latest.boneMassKg ? `Masa ósea: ${latest.boneMassKg} kg` : 'Objetivo: perder grasa, no músculo'
    },
    {
      label: 'Masa muscular',
      val: latest.muscleMassKg ? `${latest.muscleMassKg.toFixed(2)} kg` : '-- kg',
      meta: latest.muscleMassKg && latest.muscleMassKg >= 76 ? '✓ Muy buena base (> 76 kg)' : 'Prioridad: fuerza + proteína'
    },
    {
      label: 'Grasa visceral',
      val: latest.visceralFat ? `${latest.visceralFat}` : '--',
      meta: 'Misión salud: bajar hacia < 12'
    },
    {
      label: 'Agua / Proteína',
      val: `${latest.waterPct ? `${latest.waterPct}%` : '--'} / ${estProteinPct ? `${estProteinPct}%` : '--'}`,
      meta: 'Meta agua: 3,3 L/día'
    }
  ];
  document.getElementById('zepp-summary-grid').innerHTML = zeppCards.map((c) => `
    <div class="kpi-card">
      <div class="kpi-label">${c.label}</div>
      <div class="kpi-value tabular">${c.val}</div>
      <div class="kpi-meta">${c.meta}</div>
    </div>
  `).join('');

  renderCharts();
  renderWeightProgressCard();

  // Vitrina de Medallas
  const unlockedSet = new Set(state.gamification.badges || []);
  document.getElementById('badges-count-tag').textContent = `${unlockedSet.size} / ${BADGE_DEFINITIONS.length} desbloqueadas`;
  document.getElementById('badges-grid').innerHTML = BADGE_DEFINITIONS.map((b) => {
    const isUnlocked = unlockedSet.has(b.id);
    return `
      <div class="badge-tile ${isUnlocked ? 'unlocked' : ''}">
        <div class="badge-icon">${b.icon}</div>
        <div>
          <div class="badge-title">${b.title}</div>
          <div class="badge-desc">${b.desc}</div>
        </div>
      </div>
    `;
  }).join('');

  // Historiales
  const allWorkouts = [
    ...state.workoutHistory.map((w) => ({ ...w, kind: 'gym' })),
    ...state.watchWorkouts.map((w) => ({ ...w, kind: 'watch' }))
  ].sort((a, b) => b.date.localeCompare(a.date));

  const whEl = document.getElementById('workout-history-list');
  whEl.innerHTML = allWorkouts.length
    ? allWorkouts.slice(0, 20).map((w) => `
        <div class="history-row">
          <div>
            <strong>${w.title}</strong>
            <div style="font-size:0.78rem;color:var(--text-muted);">
              ${w.date} · ${w.kind === 'gym'
                ? (w.isCardioBonus || (w.completedSets === 0 && w.didElliptical)
                  ? `🎧 Descanso activo · Elíptica ${w.ellipticalMin} min${w.podcastTitle ? ` (${w.podcastTitle})` : ''}`
                  : `${w.completedSets} series${w.didElliptical ? ` · 🎧 Elíptica ${w.ellipticalMin} min` : ''}${w.podcastTitle ? ` (${w.podcastTitle})` : ''}`)
                : `${w.durationMin} min · ${w.calories} kcal${w.avgHr ? ` · ♥ ${w.avgHr}${w.maxHr ? `/${w.maxHr}` : ''} bpm` : ''}`}
            </div>
          </div>
          <span class="tag ${w.kind === 'gym' ? 'tag-amber' : 'tag-info'}">${w.kind === 'gym' ? `+${w.xpEarned || 0} XP` : 'Watch Ultra'}</span>
        </div>
      `).join('')
    : `<div class="history-row"><span style="color:var(--text-muted);">Completa tu primera sesión en VivaGym para estrenar el historial y ganar XP.</span></div>`;

  const sortedM = [...state.measurements].sort((a, b) => b.date.localeCompare(a.date));
  document.getElementById('measurement-history-list').innerHTML = sortedM.slice(0, 60).map((m) => `
    <div class="history-row">
      <div>
        <strong class="tabular">${m.weightKg.toFixed(1)} kg</strong>
        <span style="color:var(--text-muted);font-size:0.8rem;">
          ${m.bodyFatPct ? ` · ${m.bodyFatPct}% grasa` : ''}
          ${m.muscleMassKg ? ` · ${m.muscleMassKg} kg músc.` : ''}
          ${m.waterPct ? ` · ${m.waterPct}% agua` : ''}
          ${m.visceralFat ? ` · Visceral ${m.visceralFat}` : ''}
        </span>
        <div style="font-size:0.75rem;color:var(--text-muted);">${m.date} · ${m.source || 'Manual'}</div>
      </div>
      ${sortedM.length > 1 ? `<button class="btn btn-danger-ghost btn-sm" data-del-measurement="${m.id}">Borrar</button>` : ''}
    </div>
  `).join('');
}

function renderFoodPresetButtonsHtml() {
  return PROTEIN_PRESETS.map((p, idx) => {
    const key = p.id || `p${idx}`;
    const shortText = p.label.split('(')[0].trim();
    let badge;
    if (p.grams > 0 && p.fruitCount > 0) badge = `+${p.grams}g · 🍊`;
    else if (p.grams > 0) badge = `+${p.grams}g`;
    else if (p.waterLiters) badge = `+${Math.round(p.waterLiters * 1000)} ml`;
    else badge = '+1';
    return `<button type="button" class="btn btn-subtle btn-sm" data-food-preset="${key}">${shortText} · <strong>${badge}</strong></button>`;
  }).join('');
}

function renderNutricion() {
  const p = state.profile;
  document.getElementById('p-age').value = p.age;
  document.getElementById('p-height').value = p.heightCm;
  document.getElementById('p-fat').value = p.estimatedBodyFatPct;
  document.getElementById('p-deficit').value = String(p.deficitKcal);
  document.getElementById('p-rhr').value = p.restingHr;
  document.getElementById('p-steps-goal').value = p.dailyStepsGoal;

  const latest = getLatestMeasurement();
  const m = calculateRecompMetrics(p, latest?.weightKg, latest?.bodyFatPct ?? p.estimatedBodyFatPct);
  const log = getTodayLog();

  // Registro rápido de hoy en 1 toque (Proteína + Fruta + Agua)
  const protPct = Math.min(100, Math.round((log.proteinGrams / m.proteinGrams) * 100));
  const nutriProtReadout = document.getElementById('nutri-protein-readout');
  if (nutriProtReadout) nutriProtReadout.textContent = `${log.proteinGrams} / ${m.proteinGrams} g`;
  const nutriProtBar = document.getElementById('nutri-protein-bar');
  if (nutriProtBar) nutriProtBar.style.width = `${protPct}%`;
  const nutriFruitTag = document.getElementById('nutri-fruit-tag');
  if (nutriFruitTag) nutriFruitTag.textContent = `🍊 Fruta: ${log.fruitCount || 0} / 2`;
  const nutriPresets = document.getElementById('nutri-protein-presets');
  if (nutriPresets) nutriPresets.innerHTML = renderFoodPresetButtonsHtml();

  document.getElementById('recomp-summary-note').textContent = `Peso ${m.weight.toFixed(1)} kg · IMC ${m.bmi} · Masa magra ${m.leanMassKg} kg`;
  document.getElementById('recomp-pace-tag').textContent = `-${m.weeklyLossKg} kg/sem`;
  document.getElementById('nutri-target-kcal').textContent = `${m.targetCalories.toLocaleString('es-ES')} kcal / día`;
  document.getElementById('nutri-bmr-tdee').textContent = `TMB estimada: ${m.bmr.toLocaleString('es-ES')} kcal · Mantenimiento: ${m.tdee.toLocaleString('es-ES')} kcal · Déficit: -${m.deficit} kcal`;
  document.getElementById('macro-protein').textContent = `${m.proteinGrams} g`;
  document.getElementById('macro-carbs').textContent = `${m.carbGrams} g`;
  document.getElementById('macro-fat').textContent = `${m.fatGrams} g`;

  const wg = p.waterGoalLiters || 3.3;
  document.getElementById('water-readout').textContent = `${log.waterLiters.toFixed(2)} / ${wg.toFixed(1)} L`;
  document.getElementById('water-bar').style.width = `${Math.min(100, Math.round((log.waterLiters / wg) * 100))}%`;

  document.getElementById('max-hr-tag').textContent = `FC Máx est.: ${m.maxHr} bpm`;
  document.getElementById('hr-zones-tbody').innerHTML = m.hrZones.map((z) => `
    <tr class="${z.highlight ? 'zone-highlight' : ''}">
      <td><strong>${z.zone}</strong></td>
      <td>${z.name}</td>
      <td class="tabular">${z.pct}</td>
      <td class="tabular"><strong>${z.min}–${z.max} bpm</strong></td>
      <td>${z.desc}</td>
    </tr>
  `).join('');
}

/* ==================== DISPOSITIVOS Y EVENTOS ==================== */

function showScaleReading(decoded, bia, label) {
  pendingScaleReading = {
    id: `scale-${Date.now()}`,
    date: todayKey(),
    weightKg: bia.weightKg,
    bodyFatPct: bia.bodyFatPct,
    muscleMassKg: bia.muscleMassKg,
    boneMassKg: bia.boneMassKg,
    waterPct: bia.waterPct,
    proteinPct: bia.proteinPct ?? null,
    visceralFat: bia.visceralFat,
    impedance: bia.impedance,
    source: label
  };
  document.getElementById('scale-live-result').style.display = 'block';
  document.getElementById('scale-res-weight').textContent = `${bia.weightKg.toFixed(2)} kg`;
  document.getElementById('scale-res-details').textContent = bia.bodyFatPct
    ? `Grasa ${bia.bodyFatPct}% · Músculo ${bia.muscleMassKg} kg · Agua ${bia.waterPct}% · Prot. ${bia.proteinPct ?? '--'}% · Ósea ${bia.boneMassKg} kg · Visceral ${bia.visceralFat}`
    : `IMC ${bia.bmi} · Solo peso`;
  document.getElementById('scale-res-hex').textContent = `Trama BLE 0x181B: ${decoded.rawHex}`;
}

function mergeImportedData(parsed) {
  if (parsed.measurements?.length) {
    const mKey = (m) => `${m.date}:${Number(m.weightKg).toFixed(1)}`;
    const existing = new Set(state.measurements.map(mKey));
    parsed.measurements.forEach((m) => {
      const k = mKey(m);
      if (!existing.has(k)) {
        existing.add(k);
        state.measurements.push(m);
      }
    });
    state.measurements.sort((a, b) => a.date.localeCompare(b.date));
  }
  if (parsed.dailyActivity?.length) {
    const map = new Map(state.dailyActivity.map((d) => [d.date, d]));
    parsed.dailyActivity.forEach((d) => {
      const prev = map.get(d.date);
      if (!prev || (d.steps || 0) >= (prev.steps || 0)) map.set(d.date, d);
    });
    state.dailyActivity = Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
  }
  if (parsed.watchWorkouts?.length) {
    const wKey = (w) => `${w.date}|${String(w.title || '').toLowerCase()}|${w.durationMin || 0}`;
    const keys = new Set(state.watchWorkouts.map(wKey));
    parsed.watchWorkouts.forEach((w) => {
      const k = wKey(w);
      if (!keys.has(k)) {
        keys.add(k);
        state.watchWorkouts.push(w);
      }
    });
    state.watchWorkouts.sort((a, b) => a.date.localeCompare(b.date));
  }
  evaluateBadges(state);
  updateHeaderXp();
  saveState();
}

function handleCsvFiles(files, statusId) {
  const st = document.getElementById(statusId);
  Array.from(files).forEach((file) => {
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseHealthCsvFile(file.name, String(reader.result || ''));
      mergeImportedData(parsed);
      if (st) st.textContent = parsed.summary;
      showToast(parsed.summary);
      if (currentView === 'progreso') renderProgreso();
    };
    reader.readAsText(file);
  });
}

function bindDropzone(zoneId, inputId, statusId) {
  const z = document.getElementById(zoneId), inp = document.getElementById(inputId);
  if (!z || !inp) return;
  z.addEventListener('click', () => inp.click());
  inp.addEventListener('change', (e) => { if (e.target.files?.length) handleCsvFiles(e.target.files, statusId); inp.value = ''; });
  z.addEventListener('dragover', (e) => { e.preventDefault(); z.classList.add('dragover'); });
  z.addEventListener('dragleave', () => z.classList.remove('dragover'));
  z.addEventListener('drop', (e) => { e.preventDefault(); z.classList.remove('dragover'); if (e.dataTransfer?.files?.length) handleCsvFiles(e.dataTransfer.files, statusId); });
}

function addWater(liters) {
  const log = getTodayLog();
  log.waterLiters = Number((log.waterLiters + liters).toFixed(2));
  let bonusMsg = '';
  if (log.waterLiters >= 3.0 && !log.waterXpGiven) {
    log.waterXpGiven = true;
    state.gamification.xp += 25;
    evaluateBadges(state);
    bonusMsg = ' · ¡+25 XP por buena hidratación!';
  }
  saveState();
  updateHeaderXp();
  if (currentView === 'hoy') renderHoy();
  if (currentView === 'progreso') renderProgreso();
  showToast(`Agua hoy: ${log.waterLiters.toFixed(2)} L${bonusMsg}`);
}

function setupEvents() {
  document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => switchView(b.dataset.view)));
  document.getElementById('brand-home').addEventListener('click', (e) => { e.preventDefault(); switchView('hoy'); });
  document.getElementById('header-xp-pill').addEventListener('click', () => { currentProgressSubtab = 'evolucion'; switchView('progreso'); });
  document.getElementById('theme-toggle').addEventListener('click', () => applyTheme(state.theme === 'dark' ? 'light' : 'dark'));

  const rememberStrengthDay = () => {
    if (state.profile.activeSplit === 'vivagym_matrix_3' && ['vg_dia_a', 'vg_dia_b', 'vg_dia_c'].includes(state.activeDayId)) {
      state.savedStrengthDayId = state.activeDayId;
    }
  };

  // Accesos rápidos Hoy
  document.getElementById('quick-start-workout').addEventListener('click', () => switchView('entrenar'));
  document.getElementById('hero-start-btn').addEventListener('click', () => switchView('entrenar'));
  document.getElementById('quick-open-guide').addEventListener('click', () => switchView('maquinas'));
  document.getElementById('btn-mode-cardio-bonus')?.addEventListener('click', () => {
    rememberStrengthDay();
    state.profile.activeSplit = 'vivagym_cardio_bonus';
    state.activeDayId = 'vg_cardio_bonus';
    activeSession = null;
    saveActiveSession();
    saveState();
    switchView('entrenar');
    showToast('🎧 Día Bonus activado: cero pesas hoy, disfruta 35–45 min de elíptica Zona 2 con tu podcast.');
  });
  document.getElementById('btn-mode-express').addEventListener('click', () => {
    rememberStrengthDay();
    state.profile.activeSplit = 'vivagym_sin_ganas';
    state.activeDayId = 'vg_express';
    activeSession = null;
    saveActiveSession();
    saveState();
    switchView('entrenar');
    showToast('Modo Express activado: 15 min + elíptica. ¡Mantienes el hábito sin agobio!');
  });
  document.getElementById('next-tip-btn').addEventListener('click', () => {
    state.tipIndex = (state.tipIndex + 1) % COACHING_TIPS.length;
    saveState();
    renderHoy();
  });

  function applyFoodPreset(presetKey) {
    const preset = PROTEIN_PRESETS.find((p, idx) => (p.id || `p${idx}`) === presetKey);
    if (!preset) return;
    const log = getTodayLog();
    const parts = [];
    const extras = [];

    if (preset.grams > 0) {
      log.proteinGrams += preset.grams;
      parts.push(`+${preset.grams} g prot. (${log.proteinGrams} g hoy)`);
      const latest = getLatestMeasurement();
      const m = calculateRecompMetrics(state.profile, latest?.weightKg, latest?.bodyFatPct ?? state.profile.estimatedBodyFatPct);
      if (log.proteinGrams >= m.proteinGrams && !log.proteinXpGiven) {
        log.proteinXpGiven = true;
        state.gamification.xp += 25;
        extras.push('¡Objetivo proteína +25 XP!');
      }
    }
    if (preset.fruitCount > 0) {
      log.fruitCount = (log.fruitCount || 0) + preset.fruitCount;
      parts.push(`🍊 ${log.fruitCount}/2 fruta`);
    }
    if (preset.waterLiters > 0) {
      log.waterLiters = Number((log.waterLiters + preset.waterLiters).toFixed(2));
      parts.push(`+${Math.round(preset.waterLiters * 1000)} ml agua (${log.waterLiters.toFixed(2)} L)`);
      if (log.waterLiters >= 3.0 && !log.waterXpGiven) {
        log.waterXpGiven = true;
        state.gamification.xp += 25;
        evaluateBadges(state);
        extras.push('¡Buena hidratación +25 XP!');
      }
    }

    vibratePhone(25);
    saveState();
    updateHeaderXp();
    if (currentView === 'hoy') renderHoy();
    if (currentView === 'progreso') renderProgreso();
    showToast(`${parts.join(' · ')}${extras.length ? ` · ${extras.join(' ')}` : ''}`);
  }

  function resetTodayFood() {
    const log = getTodayLog();
    log.proteinGrams = 0;
    log.fruitCount = 0;
    saveState();
    if (currentView === 'hoy') renderHoy();
    if (currentView === 'progreso') renderProgreso();
    showToast('Registro de proteína y fruta de hoy reiniciado.');
  }

  // Agua rápida + comidas rápidas (Hoy y Nutrición) + alternar GIF animado / 2 pasos lado a lado
  document.addEventListener('click', (e) => {
    const wBtn = e.target.closest('[data-quick-water]');
    if (wBtn) {
      addWater(Number(wBtn.dataset.quickWater) || 0.25);
      return;
    }
    const foodBtn = e.target.closest('[data-food-preset]');
    if (foodBtn) {
      applyFoodPreset(foodBtn.dataset.foodPreset);
      return;
    }
    const gifBtn = e.target.closest('[data-toggle-gif-mode]');
    if (gifBtn) {
      const wrap = gifBtn.closest('[data-gif-wrap]');
      if (wrap) {
        const isSplit = wrap.classList.toggle('split-mode');
        gifBtn.textContent = isSplit ? '▶ Ver animado' : 'Ver 2 pasos';
      }
    }
  });

  document.getElementById('btn-reset-protein')?.addEventListener('click', resetTodayFood);
  document.getElementById('btn-reset-protein-nutri')?.addEventListener('click', resetTodayFood);

  // Entrenar
  document.getElementById('split-select').addEventListener('change', (e) => {
    rememberStrengthDay();
    const nextSplit = e.target.value;
    state.profile.activeSplit = nextSplit;
    state.activeDayId = nextSplit === 'vivagym_matrix_3'
      ? (state.savedStrengthDayId || 'vg_dia_a')
      : WORKOUT_SPLITS[nextSplit].days[0].id;
    activeSession = null;
    saveActiveSession();
    saveState();
    renderEntrenar();
  });

  document.getElementById('day-tabs').addEventListener('click', (e) => {
    const p = e.target.closest('[data-day-id]');
    if (!p) return;
    state.activeDayId = p.dataset.dayId;
    rememberStrengthDay();
    activeSession = null;
    saveActiveSession();
    saveState();
    renderEntrenar();
  });

  document.getElementById('btn-toggle-order').addEventListener('click', () => {
    state.profile.preferStrengthFirst = !state.profile.preferStrengthFirst;
    saveState();
    renderEntrenar();
  });

  // Mantener pantalla activa en el gimnasio (Screen Wake Lock API)
  const wakeBtn = document.getElementById('btn-wake-lock');
  if (wakeBtn) {
    wakeBtn.addEventListener('click', async () => {
      if (wakeLockSentinel) {
        try { await wakeLockSentinel.release(); } catch { /* noop */ }
        wakeLockSentinel = null;
        wakeBtn.classList.remove('active');
        wakeBtn.textContent = '☀️ Pantalla activa';
        showToast('Bloqueo automático de pantalla restaurado.');
        return;
      }
      if (!('wakeLock' in navigator)) {
        showToast('Tu navegador no soporta bloqueo de pantalla automático.');
        return;
      }
      try {
        wakeLockSentinel = await navigator.wakeLock.request('screen');
        wakeLockSentinel.addEventListener('release', () => {
          wakeLockSentinel = null;
          wakeBtn.classList.remove('active');
          wakeBtn.textContent = '☀️ Pantalla activa';
        });
        wakeBtn.classList.add('active');
        wakeBtn.textContent = '☀️ Pantalla fija ON';
        showToast('Pantalla fija activada: no se apagará entre series.');
      } catch {
        showToast('No se pudo activar pantalla fija.');
      }
    });
  }

  const blocksContainer = document.getElementById('workout-blocks-container');
  blocksContainer.addEventListener('input', (e) => {
    if (!activeSession) return;
    if (e.target.id === 'podcast-input') {
      activeSession.podcastTitle = e.target.value;
      saveActiveSession();
      return;
    }
    if (e.target.id === 'ellip-min-select') {
      activeSession.ellipticalMin = Number(e.target.value) || (activeSession.isCardioBonus ? 40 : 30);
      saveActiveSession();
      renderWorkoutBlocks();
      return;
    }
    const inp = e.target.closest('[data-field]');
    if (inp) {
      const ei = Number(inp.dataset.ex);
      const si = Number(inp.dataset.set);
      const val = Math.max(0, Number(inp.value) || 0);
      const ex = activeSession.exercises[ei];
      ex.sets[si][inp.dataset.field] = val;
      // Si ajustas el peso de la serie #1, propágalo a las series pendientes para ahorrarte toques
      if (inp.dataset.field === 'weight' && si === 0) {
        ex.sets.forEach((s, idx) => {
          if (idx > 0 && !s.done) s.weight = val;
        });
      }
      saveActiveSession();
    }
  });

  blocksContainer.addEventListener('click', (e) => {
    if (!activeSession) return;
    if (e.target.id === 'btn-toggle-elliptical') {
      activeSession.ellipticalDone = !activeSession.ellipticalDone;
      if (activeSession.ellipticalDone) {
        if (!activeSession.timerRunning && getSessionElapsedSec(activeSession) === 0) {
          startSessionTimer();
        }
        vibratePhone(25);
      }
      saveActiveSession();
      renderWorkoutBlocks();
      if (activeSession.ellipticalDone) {
        const xpLbl = activeSession.isCardioBonus ? '+90 XP' : '+60 XP';
        showToast(`¡Elíptica + podcast marcada! ${xpLbl} listos al guardar.`);
      }
      return;
    }
    const colBtn = e.target.closest('[data-toggle-collapse]');
    if (colBtn) {
      const ex = activeSession.exercises[Number(colBtn.dataset.toggleCollapse)];
      ex.collapsed = !ex.collapsed;
      saveActiveSession();
      renderWorkoutBlocks();
      return;
    }
    const stepBtn = e.target.closest('[data-step]');
    if (stepBtn) {
      const [kind, eiStr, siStr, dirStr] = stepBtn.dataset.step.split(':');
      const ei = Number(eiStr);
      const si = Number(siStr);
      const dir = Number(dirStr);
      const ex = activeSession.exercises[ei];
      const setObj = ex.sets[si];
      if (kind === 'w') {
        const inc = ex.id === 'leg_press' ? 5 : (ex.isGreenZone ? 2 : 2.5);
        const nextW = Math.max(0, Number(((Number(setObj.weight) || 0) + dir * inc).toFixed(1)));
        setObj.weight = nextW;
        if (si === 0) {
          ex.sets.forEach((s, idx) => {
            if (idx > 0 && !s.done) s.weight = nextW;
          });
        }
      } else {
        const inc = String(ex.repRange || '').includes('s') ? 5 : 1;
        setObj.reps = Math.max(1, (Number(setObj.reps) || 10) + dir * inc);
      }
      vibratePhone(12);
      saveActiveSession();
      renderWorkoutBlocks();
      return;
    }
    const feelBtn = e.target.closest('[data-set-feeling]');
    if (feelBtn) {
      const [ei, feeling] = feelBtn.dataset.setFeeling.split(':');
      activeSession.exercises[Number(ei)].feeling = feeling;
      saveActiveSession();
      renderWorkoutBlocks();
      if (feeling === 'easy') showToast('Apuntado 🟢 Fácil: la próxima vez subirá solo de peso.');
      else if (feeling === 'hard') showToast('Apuntado 🔴 Duro: la próxima vez ajustaremos un poco más cómodo.');
      return;
    }
    const chk = e.target.closest('[data-toggle-set]');
    if (chk) {
      const [ei, si] = chk.dataset.toggleSet.split(':').map(Number);
      const ex = activeSession.exercises[ei];
      ex.sets[si].done = !ex.sets[si].done;
      if (ex.sets[si].done) {
        if (!activeSession.timerRunning) {
          startSessionTimer(getSessionElapsedSec(activeSession) === 0 ? '⏱️ Cronómetro iniciado con tu primera serie.' : null);
        }
        vibratePhone(25);
        startRestTimer(ex.restSec || 75);
      }
      saveActiveSession();
      renderWorkoutBlocks();
      return;
    }
    const addS = e.target.closest('[data-add-set]');
    if (addS) {
      const ex = activeSession.exercises[Number(addS.dataset.addSet)];
      const last = ex.sets[ex.sets.length - 1] || { weight: ex.defaultWeight, reps: 10 };
      ex.sets.push({ weight: last.weight, reps: last.reps, done: false });
      saveActiveSession();
      renderWorkoutBlocks();
      return;
    }
    const sw = e.target.closest('[data-swap-ex]');
    if (sw) {
      const ex = activeSession.exercises[Number(sw.dataset.swapEx)];
      const orig = GUIDE_BY_ID[ex.id]?.matrixName || ex.id;
      const opts = [orig, ...(EXERCISE_SWAPS[ex.id] || [])];
      const next = opts[(opts.indexOf(ex.matrixName) + 1) % opts.length];
      ex.matrixName = next;
      state.exerciseSwaps[`${activeSession.dayId}:${ex.id}`] = next;
      saveState();
      saveActiveSession();
      renderWorkoutBlocks();
      showToast(`Alternativa elegida: ${next}`);
    }
  });

  // Botón explícito de inicio / pausa / reset del cronómetro total de entrenamiento
  document.getElementById('session-start-btn')?.addEventListener('click', () => {
    if (!activeSession) return;
    if (activeSession.timerRunning) {
      pauseSessionTimer();
      showToast('⏸️ Cronómetro en pausa.');
    } else {
      const isResume = getSessionElapsedSec(activeSession) > 0;
      startSessionTimer(isResume ? '▶️ Entrenamiento reanudado.' : '▶️ ¡Entrenamiento iniciado! ¡A por ello!');
      vibratePhone(25);
    }
  });
  document.getElementById('session-reset-timer-btn')?.addEventListener('click', () => {
    if (!activeSession) return;
    resetSessionTimer();
    showToast('↺ Cronómetro reiniciado a 00:00.');
  });

  // Temporizador descanso (barra superior + pastilla flotante inferior)
  document.getElementById('rest-toggle-btn').addEventListener('click', () => {
    if (restInterval) { clearInterval(restInterval); restInterval = null; updateRestDisplay(); }
    else startRestTimer(restTimerSec <= 0 ? 75 : restTimerSec);
  });
  document.getElementById('rest-plus-btn').addEventListener('click', () => { restTimerSec += 15; updateRestDisplay(); });
  document.getElementById('rest-reset-btn').addEventListener('click', () => { clearInterval(restInterval); restInterval = null; restTimerSec = 75; updateRestDisplay(); });
  document.getElementById('floating-rest-plus').addEventListener('click', () => { restTimerSec += 15; updateRestDisplay(); });
  document.getElementById('floating-rest-skip').addEventListener('click', () => { clearInterval(restInterval); restInterval = null; restTimerSec = 75; updateRestDisplay(); });

  // Terminar sesión y cobrar XP + confeti
  document.getElementById('finish-workout-btn').addEventListener('click', () => {
    if (!activeSession) return;
    const isCardioBonus = Boolean(activeSession.isCardioBonus);
    if (isCardioBonus) {
      activeSession.ellipticalDone = true;
    }
    const doneSets = activeSession.exercises.reduce((a, ex) => a + ex.sets.filter((s) => s.done).length, 0);
    if (doneSets === 0 && !activeSession.ellipticalDone) {
      showToast('Marca al menos una serie o tu elíptica antes de guardar la sesión.');
      return;
    }
    if (!isCardioBonus && doneSets > 0 && !activeSession.ellipticalDone) {
      if (window.confirm('¿Has hecho también tu elíptica hoy?\n\nPulsa Aceptar para añadirla (+60 XP) o Cancelar para guardar solo las máquinas.')) {
        activeSession.ellipticalDone = true;
      }
    }

    const didGreenZone = activeSession.exercises.some((ex) => ex.isGreenZone && ex.sets.some((s) => s.done));
    const hadProgressUp = activeSession.exercises.some((ex) =>
      ex.prevMaxWeight > 0 && ex.sets.some((s) => s.done && Number(s.weight) > ex.prevMaxWeight)
    );

    let xpEarned = computeSessionXpPreview();
    if (hadProgressUp) xpEarned += 30;

    const elapsedMin = Math.round(getSessionElapsedSec(activeSession) / 60);
    const minFallback = isCardioBonus
      ? (activeSession.ellipticalMin || 40)
      : (activeSession.ellipticalDone ? (activeSession.ellipticalMin || 30) : Math.max(10, doneSets * 2));
    const durationMin = isCardioBonus
      ? Math.max(minFallback, elapsedMin)
      : (elapsedMin >= 1 ? elapsedMin : minFallback);

    const workoutEntry = {
      id: `vg-${Date.now()}`,
      date: todayKey(),
      dayId: activeSession.dayId,
      isCardioBonus,
      title: activeSession.title,
      durationMin,
      completedSets: doneSets,
      didGreenZone,
      didElliptical: activeSession.ellipticalDone,
      ellipticalMin: activeSession.ellipticalMin,
      podcastTitle: (activeSession.podcastTitle || '').trim(),
      hadProgressUp,
      xpEarned,
      exercises: activeSession.exercises
        .map((ex) => ({ id: ex.id, name: ex.matrixName, feeling: ex.feeling || 'just', sets: ex.sets.filter((s) => s.done) }))
        .filter((ex) => ex.sets.length > 0)
    };
    state.workoutHistory.push(workoutEntry);

    // Bonus semana perfecta 3/3 (una vez por semana ISO)
    const weekly = getWeeklyStats(state);
    let weekBonus = 0;
    if (weekly.daysDone >= weekly.goal && !state.gamification.claimedWeeklyBonuses.includes(weekly.currentWeek)) {
      weekBonus = 150;
      xpEarned += weekBonus;
      state.gamification.claimedWeeklyBonuses.push(weekly.currentWeek);
    }

    state.gamification.xp += xpEarned;
    const newBadges = evaluateBadges(state);

    // Avanzar al siguiente día de fuerza (si era Día Bonus o Express, restaura exactamente tu siguiente Día A/B/C)
    if (state.profile.activeSplit === 'vivagym_sin_ganas' || state.profile.activeSplit === 'vivagym_cardio_bonus') {
      state.profile.activeSplit = 'vivagym_matrix_3';
      state.activeDayId = state.savedStrengthDayId || 'vg_dia_a';
    } else {
      const split = getActiveSplit();
      const idx = split.days.findIndex((d) => d.id === activeSession.dayId);
      state.activeDayId = split.days[(idx + 1) % split.days.length].id;
      state.savedStrengthDayId = state.activeDayId;
    }

    const lvlAfter = getLevelInfo(state.gamification.xp);
    activeSession = null;
    clearInterval(sessionInterval);
    sessionInterval = null;
    clearInterval(restInterval);
    restInterval = null;
    updateRestDisplay();
    saveActiveSession();
    saveState();
    updateHeaderXp();

    // Auto-envío silencioso al Google Sheet si está configurado
    if (isValidAppsScriptUrl(state.cloudSyncUrl)) {
      pushToCloudSheet(state.cloudSyncUrl, {
        heightCm: state.profile.heightCm,
        workouts: [{
          date: workoutEntry.date,
          title: workoutEntry.title,
          isGymSession: true,
          durationMin: workoutEntry.durationMin,
          calories: (doneSets * 14) + (workoutEntry.didElliptical ? (workoutEntry.ellipticalMin || 30) * 9 : 0),
          source: 'BermeFit App',
          details: formatWorkoutDetails(workoutEntry)
        }]
      }).then(() => showToast('☁️ Sesión y pesos enviados a tu Google Sheet.')).catch(() => {});
    }

    // Celebración!
    document.getElementById('celeb-subtitle').textContent = isCardioBonus
      ? `🎧 Día Bonus completado: ${workoutEntry.ellipticalMin} min de Elíptica Zona 2${workoutEntry.podcastTitle ? ` (${workoutEntry.podcastTitle})` : ''} · Tus músculos descansan y tu corazón suma salud${weekBonus ? ' · ¡SEMANA PERFECTA (+150 XP bonus)!' : ''} · Ahora eres Nivel ${lvlAfter.level} (${lvlAfter.title}).`
      : `${doneSets} series completadas${didGreenZone ? ' + Zona Verde' : ''}${weekBonus ? ' · ¡SEMANA PERFECTA 3/3 (+150 XP bonus)!' : ''} · Ahora eres Nivel ${lvlAfter.level} (${lvlAfter.title}).`;
    document.getElementById('celeb-xp').textContent = `+${xpEarned} XP ganados`;
    document.getElementById('celeb-badges').innerHTML = newBadges.length
      ? `<strong>🏅 ¡Nueva medalla desbloqueada!</strong><br/>${newBadges.map((b) => `${b.icon} ${b.title}`).join(' · ')}`
      : (weekly.bonusCardioCount > 0
        ? `Llevas ${weekly.strengthDaysDone}/${weekly.goal} días de fuerza y +${weekly.bonusCardioCount} bonus 🎧 esta semana. ¡Brutal!`
        : `Llevas ${weekly.daysDone}/${weekly.goal} días esta semana. ¡El hábito manda!`);
    document.getElementById('celebration-modal').classList.add('open');
    launchConfetti(document.getElementById('confetti-canvas'));
  });

  document.getElementById('celeb-close-btn').addEventListener('click', () => {
    document.getElementById('celebration-modal').classList.remove('open');
    currentProgressSubtab = 'evolucion';
    switchView('progreso');
  });

  // Guía Matrix filtros
  document.getElementById('guide-filters').addEventListener('click', (e) => {
    const p = e.target.closest('[data-zone]');
    if (!p) return;
    currentGuideFilter = p.dataset.zone;
    renderGuiaMatrix();
  });

  // Sub-tabs Progreso
  document.querySelectorAll('[data-subtab]').forEach((b) => {
    b.addEventListener('click', () => {
      currentProgressSubtab = b.dataset.subtab;
      renderProgreso();
    });
  });

  // Helper para enviar automáticamente un nuevo pesaje al Google Sheet si está conectado
  function autoPushMeasurement(entry) {
    if (!isValidAppsScriptUrl(state.cloudSyncUrl)) return;
    pushToCloudSheet(state.cloudSyncUrl, {
      heightCm: state.profile.heightCm,
      measurements: [entry]
    })
      .then(() => {
        const stEl = document.getElementById('cloud-sync-status');
        if (stEl) stEl.textContent = `☁️ Último pesaje (${entry.weightKg} kg) enviado automáticamente a tu Google Sheet.`;
        showToast('☁️ Pesaje guardado también en tu Google Sheet.');
      })
      .catch(() => {});
  }

  // Pesaje manual (+30 XP)
  document.getElementById('manual-measurement-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const weightKg = Number(document.getElementById('m-weight').value);
    if (!weightKg) return;
    const bodyFatPct = document.getElementById('m-fat').value ? Number(document.getElementById('m-fat').value) : null;
    const muscleMassKg = document.getElementById('m-muscle').value ? Number(document.getElementById('m-muscle').value) : null;
    const waterPct = document.getElementById('m-water').value ? Number(document.getElementById('m-water').value) : null;
    const visceralFat = document.getElementById('m-visceral').value ? Math.round(Number(document.getElementById('m-visceral').value)) : null;

    const entry = {
      id: `man-${Date.now()}`,
      date: document.getElementById('m-date').value || todayKey(),
      weightKg: Number(weightKg.toFixed(1)),
      bodyFatPct, muscleMassKg, waterPct, visceralFat,
      source: 'Manual / Zepp Life'
    };
    state.measurements.push(entry);
    if (bodyFatPct) state.profile.estimatedBodyFatPct = bodyFatPct;
    state.gamification.xp += 30;
    evaluateBadges(state);
    saveState();
    updateHeaderXp();
    e.target.reset();
    renderProgreso();
    showToast(`Pesaje de ${weightKg.toFixed(1)} kg guardado (+30 XP).`);
    autoPushMeasurement(entry);
  });

  document.getElementById('measurement-history-list').addEventListener('click', (e) => {
    const b = e.target.closest('[data-del-measurement]');
    if (!b) return;
    state.measurements = state.measurements.filter((m) => m.id !== b.dataset.delMeasurement);
    saveState();
    renderProgreso();
  });

  const loadDemo = () => {
    mergeImportedData(getDemoSamsungAndScaleBundle());
    showToast('Evolución de muestra cargada en tus gráficas.');
    currentProgressSubtab = 'evolucion';
    switchView('progreso');
  };
  document.getElementById('load-demo-progress-btn').addEventListener('click', loadDemo);
  document.getElementById('btn-load-watch-demo').addEventListener('click', loadDemo);

  // Perfil nutrición
  document.getElementById('profile-form').addEventListener('input', () => {
    state.profile.age = Number(document.getElementById('p-age').value) || 45;
    state.profile.heightCm = Number(document.getElementById('p-height').value) || 186;
    state.profile.estimatedBodyFatPct = Number(document.getElementById('p-fat').value) || 39.2;
    state.profile.deficitKcal = Number(document.getElementById('p-deficit').value) || 500;
    state.profile.restingHr = Number(document.getElementById('p-rhr').value) || 59;
    state.profile.dailyStepsGoal = Number(document.getElementById('p-steps-goal').value) || 8500;
    saveState();
    renderNutricion();
  });

  document.getElementById('reset-water-btn').addEventListener('click', () => {
    getTodayLog().waterLiters = 0;
    saveState();
    renderNutricion();
  });

  // Conexión Automática 2 vías con Google Sheet (Apps Script Web App)
  const cloudSt = document.getElementById('cloud-sync-status');
  const cloudInput = document.getElementById('cloud-sync-url');
  const headerSyncBtn = document.getElementById('header-cloud-sync-btn');
  const updateHeaderSyncVisibility = () => {
    if (headerSyncBtn) {
      headerSyncBtn.classList.toggle('hidden', !isValidAppsScriptUrl(state.cloudSyncUrl));
    }
  };
  if (cloudInput && state.cloudSyncUrl) {
    cloudInput.value = state.cloudSyncUrl;
    if (cloudSt && isValidAppsScriptUrl(state.cloudSyncUrl)) {
      cloudSt.textContent = '✓ Auto-envío activo: cada pesaje Bluetooth y cada entreno se guardan solos en tu Google Sheet.';
    }
  }
  updateHeaderSyncVisibility();

  document.getElementById('btn-copy-apps-script').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_CODE);
      if (cloudSt) cloudSt.textContent = '📋 Código Apps Script copiado. Pégalo en tu Google Sheet → Extensiones → Apps Script.';
      showToast('Código Apps Script copiado al portapapeles.');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = APPS_SCRIPT_CODE;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast('Código Apps Script copiado.');
    }
  });

  async function runCloudSync(fromHeader = false) {
    const rawUrl = fromHeader ? (state.cloudSyncUrl || '').trim() : (cloudInput?.value || state.cloudSyncUrl || '').trim();
    if (!isValidAppsScriptUrl(rawUrl)) {
      if (cloudSt) cloudSt.textContent = 'Pega una URL válida de Google Apps Script (empieza por https://script.google.com/macros/s/.../exec).';
      if (fromHeader) showToast('Configura primero la URL de Apps Script en Equipos.');
      return;
    }
    state.cloudSyncUrl = rawUrl;
    if (cloudInput) cloudInput.value = rawUrl;
    saveState();
    updateHeaderSyncVisibility();
    if (cloudSt) cloudSt.textContent = '☁️ Sincronizando ida y vuelta con tu Google Sheet Health Data Export...';
    if (fromHeader) showToast('☁️ Sincronizando con tu Google Sheet...');
    try {
      const res = await syncAllWithCloudSheet(rawUrl, state);
      mergeImportedData(res.pulled);
      const updTxt = res.pushed?.updatedWorkouts ? ` · ${res.pushed.updatedWorkouts} con pesos actualizados` : '';
      const msg = `☁️ ¡Al día! ${res.pulled.measurements.length} pesajes · ${res.pulled.dailyActivity.length} días · ${res.pulled.watchWorkouts.length} entrenos${updTxt}.`;
      if (cloudSt) cloudSt.textContent = msg;
      showToast(msg);
      if (currentView === 'hoy') renderHoy();
      else if (currentView === 'progreso') renderProgreso();
      else if (!fromHeader) {
        currentProgressSubtab = 'evolucion';
        switchView('progreso');
      }
    } catch (err) {
      if (cloudSt) cloudSt.textContent = err.message || 'No se pudo conectar con Apps Script. Verifica acceso: "Cualquier usuario".';
      showToast('Error al sincronizar con el Google Sheet.');
    }
  }

  document.getElementById('btn-cloud-sync-now').addEventListener('click', () => runCloudSync(false));
  if (headerSyncBtn) headerSyncBtn.addEventListener('click', () => runCloudSync(true));

  // Dispositivos BLE
  const scaleSt = document.getElementById('scale-status');
  document.getElementById('btn-scale-gatt').addEventListener('click', async () => {
    try {
      if (activeScaleConn) activeScaleConn.disconnect();
      activeScaleConn = await connectXiaomiScaleGATT({
        profile: state.profile,
        onStatus: (m) => { scaleSt.textContent = m; },
        onReading: ({ decoded, bia, deviceName }) => showScaleReading(decoded, bia, `${deviceName} (BLE)`)
      });
    } catch (err) { scaleSt.textContent = err.message; }
  });

  document.getElementById('btn-scale-scan').addEventListener('click', async () => {
    try {
      if (activeScanConn) activeScanConn.stop();
      activeScanConn = await startXiaomiScalePassiveScan({
        profile: state.profile,
        onStatus: (m) => { scaleSt.textContent = m; },
        onReading: ({ decoded, bia, deviceName }) => showScaleReading(decoded, bia, `${deviceName} (Broadcast)`)
      });
    } catch (err) { scaleSt.textContent = err.message; }
  });

  document.getElementById('btn-scale-sim').addEventListener('click', () => {
    const { decoded, bia } = simulateXiaomiScaleFrame(state.profile, getLatestMeasurement()?.weightKg || 130.4);
    scaleSt.textContent = 'Pesaje simulado decodificado con protocolo binario real 0x181B.';
    showScaleReading(decoded, bia, 'Xiaomi Scale 2 (Simulación)');
  });

  document.getElementById('btn-save-scale-reading').addEventListener('click', () => {
    if (!pendingScaleReading) return;
    const saved = { ...pendingScaleReading };
    state.measurements.push(saved);
    if (saved.bodyFatPct) state.profile.estimatedBodyFatPct = saved.bodyFatPct;
    state.gamification.xp += 30;
    evaluateBadges(state);
    saveState();
    updateHeaderXp();
    pendingScaleReading = null;
    document.getElementById('scale-live-result').style.display = 'none';
    showToast('Pesaje de báscula guardado (+30 XP).');
    autoPushMeasurement(saved);
    currentProgressSubtab = 'evolucion';
    switchView('progreso');
  });

  const watchSt = document.getElementById('watch-status');
  const sheetInput = document.getElementById('watch-sheet-url');
  if (sheetInput && state.watchSheetUrl) {
    sheetInput.value = state.watchSheetUrl;
  }
  document.getElementById('btn-sync-watch-sheet').addEventListener('click', async () => {
    const rawUrl = (sheetInput?.value || '').trim();
    if (!rawUrl) {
      watchSt.textContent = 'Pega primero el enlace CSV publicado de tu Google Sheet de Health Connect.';
      return;
    }
    state.watchSheetUrl = rawUrl;
    saveState();
    watchSt.textContent = 'Sincronizando datos de tu Galaxy Watch Ultra desde Google Sheets...';
    try {
      const parsed = await syncGalaxyWatchFromSheetUrl(rawUrl);
      mergeImportedData(parsed);
      watchSt.textContent = parsed.summary;
      showToast(parsed.summary);
      if (currentView === 'progreso') renderProgreso();
    } catch (err) {
      watchSt.textContent = err.message || 'Error al sincronizar el Google Sheet.';
      showToast('Revisa que el Google Sheet esté publicado en la web como CSV.');
    }
  });

  document.getElementById('btn-hr-connect').addEventListener('click', async () => {
    try {
      if (activeHrConn) activeHrConn.disconnect();
      activeHrConn = await connectHeartRateBLE({
        onStatus: (m) => { watchSt.textContent = m; },
        onBpm: (bpm) => {
          const m = calculateRecompMetrics(state.profile);
          const z = m.hrZones.find((x) => bpm >= x.min && bpm <= x.max)?.zone || 'Z2';
          document.getElementById('live-hr-pill').classList.remove('hidden');
          document.getElementById('live-hr-bpm').textContent = bpm;
          document.getElementById('live-hr-zone').textContent = z;
        }
      });
    } catch (err) { watchSt.textContent = err.message; }
  });

  bindDropzone('scale-csv-drop', 'scale-csv-input', 'scale-status');
  bindDropzone('samsung-csv-drop', 'samsung-csv-input', 'watch-status');

  document.getElementById('export-json-btn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bermefit-tomas-${todayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Respaldo JSON descargado.');
  });

  document.getElementById('import-json-input').addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const parsed = JSON.parse(String(r.result || '{}'));
        if (!parsed.profile) throw new Error();
        state = {
          ...state,
          ...parsed,
          profile: { ...DEFAULT_PROFILE, ...(state.profile || {}), ...(parsed.profile || {}) },
          gamification: {
            xp: parsed.gamification?.xp ?? state.gamification?.xp ?? 150,
            badges: Array.isArray(parsed.gamification?.badges)
              ? parsed.gamification.badges
              : (state.gamification?.badges || ['veteran_year1', 'muscle_guardian']),
            claimedWeeklyBonuses: Array.isArray(parsed.gamification?.claimedWeeklyBonuses)
              ? parsed.gamification.claimedWeeklyBonuses
              : (state.gamification?.claimedWeeklyBonuses || [])
          }
        };
        if (sheetInput && state.watchSheetUrl) {
          sheetInput.value = state.watchSheetUrl;
        }
        evaluateBadges(state);
        applyTheme(state.theme || 'light');
        updateHeaderXp();
        saveState();
        currentProgressSubtab = 'evolucion';
        switchView('progreso');
        const actCount = state.dailyActivity?.length || 0;
        const wCount = (state.watchWorkouts?.length || 0) + (state.workoutHistory?.length || 0);
        showToast(`Respaldo restaurado: ${wCount} entrenos y ${actCount} días de actividad.`);
      } catch { showToast('Archivo JSON inválido.'); }
    };
    r.readAsText(f);
    e.target.value = '';
  });

  window.addEventListener('resize', () => {
    if (currentView === 'progreso' && currentProgressSubtab === 'evolucion') renderCharts();
  });
}

if ('serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

applyTheme(state.theme);
updateHeaderXp();
setupEvents();
renderHoy();
if (creditedEllipXpOnBoot > 0) {
  showToast(`🎧 ¡Elíptica del miércoles 16 y viernes 18 añadida! +${creditedEllipXpOnBoot} XP sumados.`);
}
