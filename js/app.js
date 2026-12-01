// BermeFit — Controlador principal de la aplicación

import {
  DEFAULT_PROFILE,
  WORKOUT_SPLITS,
  EXERCISE_SWAPS,
  PROTEIN_PRESETS,
  COACHING_TIPS,
  calculateRecompMetrics,
  estimate1RM,
  createStarterMeasurements
} from './data.js';

import {
  connectXiaomiScaleGATT,
  startXiaomiScalePassiveScan,
  simulateXiaomiScaleFrame,
  connectHeartRateBLE
} from './ble-devices.js';

import {
  parseHealthCsvFile,
  getDemoSamsungAndScaleBundle
} from './importers.js';

import { renderRecompChart, renderActivityChart } from './charts.js';

const STORAGE_KEY = 'bermefit_state_v1';

const DEFAULT_HABITS = [
  { id: 'gym', label: 'Entrenamiento de fuerza / Zona 2' },
  { id: 'protein', label: 'Objetivo de proteína diaria alcanzado' },
  { id: 'steps', label: '8.500+ pasos (Galaxy Watch Ultra)' },
  { id: 'water', label: 'Hidratación 3.5 L de agua' },
  { id: 'sleep', label: 'Descanso 7h+ (clave para mantener músculo)' }
];

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        profile: { ...DEFAULT_PROFILE, ...(parsed.profile || {}) },
        measurements: Array.isArray(parsed.measurements) && parsed.measurements.length
          ? parsed.measurements
          : createStarterMeasurements(),
        workoutHistory: Array.isArray(parsed.workoutHistory) ? parsed.workoutHistory : [],
        watchWorkouts: Array.isArray(parsed.watchWorkouts) ? parsed.watchWorkouts : [],
        dailyActivity: Array.isArray(parsed.dailyActivity) ? parsed.dailyActivity : [],
        dailyLogs: parsed.dailyLogs || {},
        customExercises: parsed.customExercises || {},
        exerciseSwaps: parsed.exerciseSwaps || {},
        activeDayId: parsed.activeDayId || 'tp_torso_a',
        theme: parsed.theme || 'light',
        tipIndex: parsed.tipIndex || 0
      };
    }
  } catch {
    // ignore corrupt state
  }
  return {
    profile: { ...DEFAULT_PROFILE },
    measurements: createStarterMeasurements(),
    workoutHistory: [],
    watchWorkouts: [],
    dailyActivity: [],
    dailyLogs: {},
    customExercises: {},
    exerciseSwaps: {},
    activeDayId: 'tp_torso_a',
    theme: 'light',
    tipIndex: 0
  };
}

let state = loadState();
let currentView = 'hoy';
let activeSession = null;
let sessionInterval = null;
let restTimerSec = 90;
let restInterval = null;
let activeScaleConn = null;
let activeScanConn = null;
let activeHrConn = null;
let pendingScaleReading = null;

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // storage quota ignored
  }
}

function getTodayLog() {
  const key = todayKey();
  if (!state.dailyLogs[key]) {
    state.dailyLogs[key] = { proteinGrams: 0, waterLiters: 0, habits: {} };
  }
  return state.dailyLogs[key];
}

function getLatestMeasurement() {
  if (!state.measurements.length) return null;
  const sorted = [...state.measurements].sort((a, b) => b.date.localeCompare(a.date));
  return sorted[0];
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
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // audio not allowed
  }
}

function applyTheme(theme) {
  state.theme = theme;
  document.documentElement.setAttribute('data-theme', theme === 'dark' ? 'dark' : 'light');
  saveState();
  if (currentView === 'progreso') renderCharts();
}

function getActiveSplit() {
  return WORKOUT_SPLITS[state.profile.activeSplit] || WORKOUT_SPLITS.torso_pierna_4;
}

function getDayById(dayId) {
  const split = getActiveSplit();
  return split.days.find((d) => d.id === dayId) || split.days[0];
}

function getExercisesForDay(day) {
  const extras = state.customExercises[day.id] || [];
  return [...day.exercises, ...extras].map((ex) => {
    const swappedName = state.exerciseSwaps[`${day.id}:${ex.id}`];
    return swappedName ? { ...ex, name: swappedName } : { ...ex };
  });
}

function getLastExerciseLog(exerciseName) {
  for (let i = state.workoutHistory.length - 1; i >= 0; i--) {
    const sess = state.workoutHistory[i];
    const found = (sess.exercises || []).find((e) => e.name === exerciseName);
    if (found && found.sets && found.sets.length) return found;
  }
  return null;
}

function initSessionForDay(dayId) {
  const day = getDayById(dayId);
  const exercises = getExercisesForDay(day);
  activeSession = {
    dayId: day.id,
    title: day.title,
    startedAt: Date.now(),
    exercises: exercises.map((ex) => {
      const prev = getLastExerciseLog(ex.name);
      const sets = [];
      for (let i = 0; i < ex.sets; i++) {
        const prevSet = prev?.sets?.[i];
        sets.push({
          weight: prevSet ? prevSet.weight : ex.defaultWeight,
          reps: prevSet ? prevSet.reps : (parseInt(ex.repRange, 10) || 10),
          rir: prevSet?.rir ?? 2,
          done: false
        });
      }
      return {
        ...ex,
        prevBest1RM: prev ? Math.max(...prev.sets.map((s) => estimate1RM(s.weight, s.reps)), 0) : 0,
        prevSummary: prev
          ? `Última vez: ${prev.sets[0]?.weight ?? 0} kg × ${prev.sets.map((s) => s.reps).join('/')}`
          : 'Sin registro previo · Empieza cómodo con técnica limpia',
        sets
      };
    })
  };
  startElapsedClock();
}

function startElapsedClock() {
  clearInterval(sessionInterval);
  const update = () => {
    const el = document.getElementById('session-elapsed');
    if (!el || !activeSession) return;
    const sec = Math.floor((Date.now() - activeSession.startedAt) / 1000);
    const mm = String(Math.floor(sec / 60)).padStart(2, '0');
    const ss = String(sec % 60).padStart(2, '0');
    el.textContent = `${mm}:${ss}`;
  };
  update();
  sessionInterval = setInterval(update, 1000);
}

function formatTimer(sec) {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function updateRestDisplay() {
  const disp = document.getElementById('rest-display');
  const toggleBtn = document.getElementById('rest-toggle-btn');
  if (disp) {
    disp.textContent = formatTimer(restTimerSec);
    disp.classList.toggle('running', Boolean(restInterval));
  }
  if (toggleBtn) {
    toggleBtn.textContent = restInterval ? 'Pausar' : 'Iniciar';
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
      showToast('Descanso terminado. ¡A por la siguiente serie!');
      updateRestDisplay();
    }
  }, 1000);
  updateRestDisplay();
}

function toggleRestTimer() {
  if (restInterval) {
    clearInterval(restInterval);
    restInterval = null;
    updateRestDisplay();
  } else {
    if (restTimerSec <= 0) restTimerSec = 90;
    startRestTimer();
  }
}

/* ==================== RENDERIZADO DE VISTAS ==================== */

function switchView(viewName) {
  currentView = viewName;
  document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
  const target = document.getElementById(`view-${viewName}`);
  if (target) target.classList.add('active');

  document.querySelectorAll('.nav-btn, .nav-mobile-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === viewName);
  });

  if (viewName === 'hoy') renderHoy();
  if (viewName === 'rutina') renderRutina();
  if (viewName === 'progreso') renderProgreso();
  if (viewName === 'nutricion') renderNutricion();
  if (viewName === 'dispositivos') renderDispositivos();
}

function renderHoy() {
  const latest = getLatestMeasurement();
  const metrics = calculateRecompMetrics(state.profile, latest?.weightKg, latest?.bodyFatPct);
  const log = getTodayLog();

  document.getElementById('hoy-subtitle').textContent =
    `Fase de recomposición · ${state.profile.heightCm} cm · Objetivo: perder grasa protegiendo masa muscular`;

  document.getElementById('kpi-weight').textContent = `${metrics.weight.toFixed(1)} kg`;
  document.getElementById('kpi-weight-meta').textContent =
    `IMC ${metrics.bmi} · Meta ritmo -${metrics.weeklyLossKg} kg/sem`;

  const muscleVal = latest?.muscleMassKg ? `${latest.muscleMassKg.toFixed(1)} kg` : `${metrics.leanMassKg.toFixed(1)} kg magra`;
  document.getElementById('kpi-muscle').textContent = muscleVal;
  document.getElementById('kpi-muscle-meta').textContent =
    `Grasa ${metrics.fatPct}% (${metrics.fatMassKg} kg) · Clave mantener fuerza`;

  const protPct = Math.min(100, Math.round((log.proteinGrams / metrics.proteinGrams) * 100));
  document.getElementById('kpi-protein').textContent = `${log.proteinGrams} / ${metrics.proteinGrams} g`;
  document.getElementById('kpi-protein-bar').style.width = `${protPct}%`;

  const latestAct = [...state.dailyActivity].sort((a, b) => b.date.localeCompare(a.date))[0];
  if (latestAct) {
    document.getElementById('kpi-steps').textContent = latestAct.steps.toLocaleString('es-ES');
    document.getElementById('kpi-steps-meta').textContent =
      `${latestAct.date} · ${latestAct.calories || 0} kcal · Meta ${(state.profile.dailyStepsGoal || 8500).toLocaleString('es-ES')}`;
  } else {
    document.getElementById('kpi-steps').textContent = 'Sin datos';
    document.getElementById('kpi-steps-meta').textContent =
      `Meta ${(state.profile.dailyStepsGoal || 8500).toLocaleString('es-ES')} pasos · Importa Samsung Health en Dispositivos`;
  }

  // Siguiente rutina sugerida
  const split = getActiveSplit();
  const day = getDayById(state.activeDayId);
  document.getElementById('today-workout-badge').textContent = `${split.name.split('·')[0].trim()} · ${day.shortDay}`;
  document.getElementById('today-workout-title').textContent = day.title;
  document.getElementById('today-workout-focus').textContent = `${day.focus} · ~${day.durationMin} min`;
  document.getElementById('today-cardio-note').textContent = day.cardioNote;

  const exPreview = document.getElementById('today-exercise-preview');
  const exercises = getExercisesForDay(day);
  exPreview.innerHTML = exercises.map((ex) => `
    <li>
      <span><strong>${ex.name}</strong></span>
      <span class="tag tabular">${ex.sets} × ${ex.repRange}</span>
    </li>
  `).join('');

  // Hábitos diarios
  const habitsEl = document.getElementById('daily-habits-list');
  let doneCount = 0;
  habitsEl.innerHTML = DEFAULT_HABITS.map((h) => {
    const done = Boolean(log.habits[h.id]);
    if (done) doneCount++;
    return `
      <div class="habit-item ${done ? 'done' : ''}" data-habit-id="${h.id}" role="checkbox" aria-checked="${done}" tabindex="0">
        <div class="habit-left">
          <span class="habit-check">${done ? '✓' : ''}</span>
          <span class="habit-label">${h.label}</span>
        </div>
      </div>
    `;
  }).join('');
  document.getElementById('habits-score').textContent = `${doneCount}/${DEFAULT_HABITS.length}`;

  // Presets de proteína rápida
  const presetsEl = document.getElementById('hoy-protein-presets');
  presetsEl.innerHTML = PROTEIN_PRESETS.map((p, idx) => `
    <button class="btn btn-subtle btn-sm" data-add-protein="${p.grams}" data-preset-idx="${idx}">
      + ${p.grams}g · ${p.label.split('(')[0].trim()}
    </button>
  `).join('');

  // Consejo BermeFit
  const tip = COACHING_TIPS[state.tipIndex % COACHING_TIPS.length];
  document.getElementById('coaching-tip-title').textContent = tip.title;
  document.getElementById('coaching-tip-body').textContent = tip.body;
}

function renderRutina() {
  const split = getActiveSplit();
  const splitSelect = document.getElementById('split-select');
  splitSelect.innerHTML = Object.values(WORKOUT_SPLITS)
    .map((s) => `<option value="${s.id}" ${s.id === split.id ? 'selected' : ''}>${s.name}</option>`)
    .join('');
  document.getElementById('split-subtitle').textContent = split.subtitle;

  const activeDay = getDayById(state.activeDayId);
  state.activeDayId = activeDay.id;

  const tabsEl = document.getElementById('day-tabs');
  tabsEl.innerHTML = split.days.map((d) => `
    <button class="day-pill ${d.id === activeDay.id ? 'active' : ''}" data-day-id="${d.id}" role="tab" aria-selected="${d.id === activeDay.id}">
      <strong>${d.shortDay} · ${d.title.split('—')[0].trim()}</strong>
      <span>${d.focus}</span>
    </button>
  `).join('');

  if (!activeSession || activeSession.dayId !== activeDay.id) {
    initSessionForDay(activeDay.id);
  }

  renderActiveWorkoutCards();
  updateRestDisplay();
}

function renderActiveWorkoutCards() {
  const container = document.getElementById('workout-exercises');
  if (!activeSession) return;

  let totalSets = 0;
  let completedSets = 0;
  let totalVolume = 0;

  activeSession.exercises.forEach((ex) => {
    ex.sets.forEach((s) => {
      totalSets++;
      if (s.done) {
        completedSets++;
        totalVolume += (Number(s.weight) || 0) * (Number(s.reps) || 0);
      }
    });
  });

  document.getElementById('session-sets-done').textContent = `${completedSets} / ${totalSets}`;
  document.getElementById('session-volume').textContent = `${Math.round(totalVolume).toLocaleString('es-ES')} kg`;

  container.innerHTML = activeSession.exercises.map((ex, exIdx) => {
    const swaps = EXERCISE_SWAPS[ex.id] || [];
    const currentBest1RM = Math.max(...ex.sets.filter((s) => s.done).map((s) => estimate1RM(s.weight, s.reps)), 0);
    const maxRangeRep = parseInt((ex.repRange.match(/(\d+)$/) || [])[1] || '12', 10);
    const allHitTop = ex.sets.length > 0 && ex.sets.every((s) => s.done && Number(s.reps) >= maxRangeRep);

    let progressionText = ex.prevSummary;
    if (allHitTop && ex.defaultWeight > 0) {
      progressionText = '¡Objetivo de repeticiones completado! En la próxima sesión sube +2.5 kg.';
    } else if (currentBest1RM > ex.prevBest1RM && ex.prevBest1RM > 0) {
      progressionText = `¡Nuevo récord estimado 1RM: ${currentBest1RM} kg! (anterior: ${ex.prevBest1RM} kg)`;
    }

    return `
      <article class="exercise-card" data-ex-idx="${exIdx}">
        <div class="exercise-top">
          <div>
            <h3 class="exercise-name">${ex.name}</h3>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:5px;">
              <span class="tag">${ex.muscle}</span>
              <span class="tag tag-accent tabular">${ex.sets.length} × ${ex.repRange}</span>
              <span class="tag tabular">RIR ${ex.rir}</span>
              <span class="tag tabular">Descanso ${ex.restSec}s</span>
            </div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${swaps.length ? `<button class="btn btn-subtle btn-sm" data-swap-ex="${exIdx}">Cambiar máquina</button>` : ''}
            <button class="btn btn-subtle btn-sm" data-add-set="${exIdx}">+ Serie</button>
          </div>
        </div>

        <p class="exercise-cue">${ex.cue}</p>

        <div style="overflow-x:auto;">
          <table class="sets-table">
            <thead>
              <tr>
                <th>Serie</th>
                <th>Peso (kg)</th>
                <th>Reps</th>
                <th>RIR</th>
                <th>1RM est.</th>
                <th>Hecha</th>
              </tr>
            </thead>
            <tbody>
              ${ex.sets.map((s, sIdx) => `
                <tr class="${s.done ? 'set-done' : ''}">
                  <td class="tabular" style="font-weight:600;">#${sIdx + 1}</td>
                  <td>
                    <input class="set-input tabular" type="number" step="0.5" min="0" value="${s.weight}"
                      data-field="weight" data-ex="${exIdx}" data-set="${sIdx}" aria-label="Peso serie ${sIdx + 1}" />
                  </td>
                  <td>
                    <input class="set-input tabular" type="number" min="0" max="100" value="${s.reps}"
                      data-field="reps" data-ex="${exIdx}" data-set="${sIdx}" aria-label="Repeticiones serie ${sIdx + 1}" />
                  </td>
                  <td>
                    <input class="set-input tabular" type="number" min="0" max="6" value="${s.rir}"
                      data-field="rir" data-ex="${exIdx}" data-set="${sIdx}" aria-label="RIR serie ${sIdx + 1}" />
                  </td>
                  <td class="tabular" style="font-size:0.84rem;color:var(--text-muted);">
                    ${estimate1RM(s.weight, s.reps) ? `${estimate1RM(s.weight, s.reps)} kg` : '—'}
                  </td>
                  <td>
                    <button class="set-check-btn ${s.done ? 'done' : ''}" data-toggle-set="${exIdx}:${sIdx}" title="Marcar serie completada">
                      ✓
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <div class="progression-hint">${progressionText}</div>
      </article>
    `;
  }).join('');
}

function renderCharts() {
  const recompCanvas = document.getElementById('recomp-chart');
  const activityCanvas = document.getElementById('activity-chart');
  renderRecompChart(recompCanvas, state.measurements);
  renderActivityChart(activityCanvas, state.dailyActivity, state.profile.dailyStepsGoal || 8500);
}

function renderProgreso() {
  document.getElementById('m-date').value = todayKey();
  const latest = getLatestMeasurement();
  if (latest) {
    document.getElementById('m-weight').placeholder = latest.weightKg.toFixed(1);
    if (latest.bodyFatPct) document.getElementById('m-fat').placeholder = latest.bodyFatPct.toFixed(1);
    if (latest.muscleMassKg) document.getElementById('m-muscle').placeholder = latest.muscleMassKg.toFixed(1);
  }

  renderCharts();

  const whEl = document.getElementById('workout-history-list');
  const allWorkouts = [
    ...state.workoutHistory.map((w) => ({ ...w, kind: 'gym' })),
    ...state.watchWorkouts.map((w) => ({ ...w, kind: 'watch' }))
  ].sort((a, b) => b.date.localeCompare(a.date));

  if (!allWorkouts.length) {
    whEl.innerHTML = `<div class="history-row"><span style="color:var(--text-muted);">Aún no hay sesiones guardadas. Completa una rutina en la pestaña Rutina o importa Samsung Health.</span></div>`;
  } else {
    whEl.innerHTML = allWorkouts.slice(0, 12).map((w) => `
      <div class="history-row">
        <div>
          <strong>${w.title}</strong>
          <div style="font-size:0.78rem;color:var(--text-muted);">
            ${w.date} · ${w.kind === 'gym' ? `${w.completedSets} series · ${Math.round(w.totalVolume).toLocaleString('es-ES')} kg movidos` : `${w.durationMin} min · ${w.calories} kcal${w.avgHr ? ` · ${w.avgHr} bpm` : ''}`}
          </div>
        </div>
        <span class="tag ${w.kind === 'gym' ? 'tag-accent' : 'tag-info'}">${w.kind === 'gym' ? 'Gimnasio' : 'Galaxy Watch'}</span>
      </div>
    `).join('');
  }

  const mhEl = document.getElementById('measurement-history-list');
  const sortedM = [...state.measurements].sort((a, b) => b.date.localeCompare(a.date));
  mhEl.innerHTML = sortedM.slice(0, 12).map((m) => `
    <div class="history-row">
      <div>
        <strong class="tabular">${m.weightKg.toFixed(1)} kg</strong>
        <span style="color:var(--text-muted);font-size:0.82rem;">
          ${m.bodyFatPct ? ` · ${m.bodyFatPct}% grasa` : ''}
          ${m.muscleMassKg ? ` · ${m.muscleMassKg} kg músculo` : ''}
          ${m.waistCm ? ` · ${m.waistCm} cm cintura` : ''}
        </span>
        <div style="font-size:0.76rem;color:var(--text-muted);">${m.date} · ${m.source || 'Manual'}</div>
      </div>
      ${sortedM.length > 1 ? `<button class="btn btn-danger-ghost btn-sm" data-del-measurement="${m.id}">Borrar</button>` : ''}
    </div>
  `).join('');
}

function renderNutricion() {
  const p = state.profile;
  document.getElementById('p-age').value = p.age;
  document.getElementById('p-sex').value = p.sex;
  document.getElementById('p-height').value = p.heightCm;
  document.getElementById('p-fat').value = p.estimatedBodyFatPct;
  document.getElementById('p-activity').value = String(p.activityLevel);
  document.getElementById('p-deficit').value = String(p.deficitKcal);
  document.getElementById('p-rhr').value = p.restingHr;
  document.getElementById('p-steps-goal').value = p.dailyStepsGoal;

  const latest = getLatestMeasurement();
  const metrics = calculateRecompMetrics(p, latest?.weightKg, latest?.bodyFatPct ?? p.estimatedBodyFatPct);
  const log = getTodayLog();

  document.getElementById('recomp-summary-note').textContent =
    `Peso ${metrics.weight.toFixed(1)} kg · Masa magra est. ${metrics.leanMassKg} kg · Grasa ${metrics.fatMassKg} kg`;
  document.getElementById('recomp-pace-tag').textContent =
    `-${metrics.weeklyLossKg} kg/sem (${metrics.weeklyLossPct}%)`;
  document.getElementById('nutri-target-kcal').textContent =
    `${metrics.targetCalories.toLocaleString('es-ES')} kcal / día`;
  document.getElementById('nutri-bmr-tdee').textContent =
    `TMB: ${metrics.bmr.toLocaleString('es-ES')} kcal · Mantenimiento (TDEE): ${metrics.tdee.toLocaleString('es-ES')} kcal · Déficit: -${metrics.deficit} kcal`;

  document.getElementById('macro-protein').textContent = `${metrics.proteinGrams} g`;
  document.getElementById('macro-carbs').textContent = `${metrics.carbGrams} g`;
  document.getElementById('macro-fat').textContent = `${metrics.fatGrams} g`;

  const waterGoal = p.waterGoalLiters || 3.5;
  const waterPct = Math.min(100, Math.round((log.waterLiters / waterGoal) * 100));
  document.getElementById('water-readout').textContent = `${log.waterLiters.toFixed(2)} / ${waterGoal.toFixed(1)} L`;
  document.getElementById('water-bar').style.width = `${waterPct}%`;

  document.getElementById('max-hr-tag').textContent = `FC Máx est.: ${metrics.maxHr} bpm`;
  document.getElementById('hr-zones-tbody').innerHTML = metrics.hrZones.map((z) => `
    <tr class="${z.highlight ? 'zone-highlight' : ''}">
      <td><strong>${z.zone}</strong></td>
      <td>${z.name}</td>
      <td class="tabular">${z.pct}</td>
      <td class="tabular"><strong>${z.min}–${z.max} bpm</strong></td>
      <td>${z.desc}</td>
    </tr>
  `).join('');
}

function renderDispositivos() {
  // Mantiene el estado actual de dispositivos visibles
}

/* ==================== INTEGRACIONES Y EVENTOS ==================== */

function showScaleReading(decoded, bia, label) {
  pendingScaleReading = {
    id: `scale-${Date.now()}`,
    date: todayKey(),
    weightKg: bia.weightKg,
    bodyFatPct: bia.bodyFatPct,
    muscleMassKg: bia.muscleMassKg,
    boneMassKg: bia.boneMassKg,
    waterPct: bia.waterPct,
    visceralFat: bia.visceralFat,
    impedance: bia.impedance,
    waistCm: null,
    source: label
  };

  const box = document.getElementById('scale-live-result');
  box.style.display = 'block';
  document.getElementById('scale-res-weight').textContent = `${bia.weightKg.toFixed(2)} kg`;
  document.getElementById('scale-res-details').textContent = bia.bodyFatPct
    ? `Grasa ${bia.bodyFatPct}% · Músculo ${bia.muscleMassKg} kg · Agua ${bia.waterPct}% · Grasa visceral ${bia.visceralFat} · Impedancia ${bia.impedance} Ω`
    : `IMC ${bia.bmi} · Sin lectura de impedancia (pésate descalzo hasta que termine el parpadeo)`;
  document.getElementById('scale-res-hex').textContent = `Trama BLE 0x181B: ${decoded.rawHex} · Estabilizado: ${decoded.isStabilized ? 'Sí' : 'En curso'}`;
}

function mergeImportedData(parsed) {
  if (parsed.measurements.length) {
    const existingDates = new Set(state.measurements.map((m) => `${m.date}:${m.weightKg}`));
    parsed.measurements.forEach((m) => {
      if (!existingDates.has(`${m.date}:${m.weightKg}`)) {
        state.measurements.push(m);
      }
    });
  }
  if (parsed.dailyActivity.length) {
    const map = new Map(state.dailyActivity.map((d) => [d.date, d]));
    parsed.dailyActivity.forEach((d) => map.set(d.date, d));
    state.dailyActivity = Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
  }
  if (parsed.watchWorkouts.length) {
    const ids = new Set(state.watchWorkouts.map((w) => w.id));
    parsed.watchWorkouts.forEach((w) => {
      if (!ids.has(w.id)) state.watchWorkouts.push(w);
    });
  }
  saveState();
}

function handleCsvFiles(files, statusElementId) {
  const statusEl = document.getElementById(statusElementId);
  const summaries = [];
  let pending = files.length;
  if (!pending) return;

  Array.from(files).forEach((file) => {
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseHealthCsvFile(file.name, String(reader.result || ''));
      mergeImportedData(parsed);
      summaries.push(parsed.summary);
      pending--;
      if (pending === 0) {
        const msg = summaries.join(' ');
        if (statusEl) statusEl.textContent = msg;
        showToast(msg);
        if (currentView === 'progreso') renderProgreso();
      }
    };
    reader.readAsText(file);
  });
}

function bindDropzone(zoneId, inputId, statusId) {
  const zone = document.getElementById(zoneId);
  const input = document.getElementById(inputId);
  if (!zone || !input) return;

  zone.addEventListener('click', () => input.click());
  input.addEventListener('change', (e) => {
    if (e.target.files?.length) handleCsvFiles(e.target.files, statusId);
    input.value = '';
  });
  zone.addEventListener('dragover', (e) => {
    e.preventDefault();
    zone.classList.add('dragover');
  });
  zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.classList.remove('dragover');
    if (e.dataTransfer?.files?.length) handleCsvFiles(e.dataTransfer.files, statusId);
  });
}

function setupEvents() {
  // Navegación
  document.querySelectorAll('[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });
  document.getElementById('brand-home').addEventListener('click', (e) => {
    e.preventDefault();
    switchView('hoy');
  });

  // Tema
  document.getElementById('theme-toggle').addEventListener('click', () => {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
  });

  // Accesos rápidos de Hoy
  document.getElementById('quick-start-workout').addEventListener('click', () => switchView('rutina'));
  document.getElementById('hero-start-btn').addEventListener('click', () => switchView('rutina'));
  document.getElementById('quick-go-scale').addEventListener('click', () => switchView('dispositivos'));

  document.getElementById('next-tip-btn').addEventListener('click', () => {
    state.tipIndex = (state.tipIndex + 1) % COACHING_TIPS.length;
    saveState();
    renderHoy();
  });

  document.getElementById('btn-reset-protein').addEventListener('click', () => {
    const log = getTodayLog();
    log.proteinGrams = 0;
    log.habits.protein = false;
    saveState();
    renderHoy();
    showToast('Contador de proteína reiniciado para hoy.');
  });

  document.getElementById('hoy-protein-presets').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-add-protein]');
    if (!btn) return;
    const grams = Number(btn.dataset.addProtein) || 0;
    const log = getTodayLog();
    log.proteinGrams += grams;
    const metrics = calculateRecompMetrics(state.profile, getLatestMeasurement()?.weightKg);
    if (log.proteinGrams >= metrics.proteinGrams) log.habits.protein = true;
    saveState();
    renderHoy();
    showToast(`+${grams} g de proteína registrados (${log.proteinGrams} g hoy).`);
  });

  document.getElementById('daily-habits-list').addEventListener('click', (e) => {
    const item = e.target.closest('[data-habit-id]');
    if (!item) return;
    const id = item.dataset.habitId;
    const log = getTodayLog();
    log.habits[id] = !log.habits[id];
    saveState();
    renderHoy();
  });

  // Rutina
  document.getElementById('split-select').addEventListener('change', (e) => {
    state.profile.activeSplit = e.target.value;
    state.activeDayId = WORKOUT_SPLITS[e.target.value].days[0].id;
    activeSession = null;
    saveState();
    renderRutina();
  });

  document.getElementById('day-tabs').addEventListener('click', (e) => {
    const pill = e.target.closest('[data-day-id]');
    if (!pill) return;
    state.activeDayId = pill.dataset.dayId;
    activeSession = null;
    saveState();
    renderRutina();
  });

  document.getElementById('workout-exercises').addEventListener('input', (e) => {
    const input = e.target.closest('[data-field]');
    if (!input || !activeSession) return;
    const exIdx = Number(input.dataset.ex);
    const setIdx = Number(input.dataset.set);
    const field = input.dataset.field;
    activeSession.exercises[exIdx].sets[setIdx][field] = Number(input.value) || 0;
    // Actualiza celda 1RM sin reconstruir todo el DOM para no perder el foco
    const row = input.closest('tr');
    const setObj = activeSession.exercises[exIdx].sets[setIdx];
    if (row && row.cells[4]) {
      const rm = estimate1RM(setObj.weight, setObj.reps);
      row.cells[4].textContent = rm ? `${rm} kg` : '—';
    }
  });

  document.getElementById('workout-exercises').addEventListener('click', (e) => {
    const checkBtn = e.target.closest('[data-toggle-set]');
    if (checkBtn && activeSession) {
      const [exIdx, sIdx] = checkBtn.dataset.toggleSet.split(':').map(Number);
      const ex = activeSession.exercises[exIdx];
      const setObj = ex.sets[sIdx];
      setObj.done = !setObj.done;
      if (setObj.done) {
        startRestTimer(ex.restSec || 90);
      }
      renderActiveWorkoutCards();
      return;
    }

    const addSetBtn = e.target.closest('[data-add-set]');
    if (addSetBtn && activeSession) {
      const exIdx = Number(addSetBtn.dataset.addSet);
      const ex = activeSession.exercises[exIdx];
      const last = ex.sets[ex.sets.length - 1] || { weight: ex.defaultWeight, reps: 10, rir: 2 };
      ex.sets.push({ weight: last.weight, reps: last.reps, rir: last.rir, done: false });
      renderActiveWorkoutCards();
      return;
    }

    const swapBtn = e.target.closest('[data-swap-ex]');
    if (swapBtn && activeSession) {
      const exIdx = Number(swapBtn.dataset.swapEx);
      const ex = activeSession.exercises[exIdx];
      const options = [getDayById(activeSession.dayId).exercises.find((d) => d.id === ex.id)?.name, ...(EXERCISE_SWAPS[ex.id] || [])].filter(Boolean);
      const curr = options.indexOf(ex.name);
      const nextName = options[(curr + 1) % options.length];
      ex.name = nextName;
      state.exerciseSwaps[`${activeSession.dayId}:${ex.id}`] = nextName;
      saveState();
      renderActiveWorkoutCards();
      showToast(`Ejercicio cambiado a: ${nextName}`);
    }
  });

  document.getElementById('rest-toggle-btn').addEventListener('click', toggleRestTimer);
  document.getElementById('rest-plus-btn').addEventListener('click', () => {
    restTimerSec += 15;
    updateRestDisplay();
  });
  document.getElementById('rest-reset-btn').addEventListener('click', () => {
    clearInterval(restInterval);
    restInterval = null;
    restTimerSec = 90;
    updateRestDisplay();
  });

  document.getElementById('finish-workout-btn').addEventListener('click', () => {
    if (!activeSession) return;
    const completedSets = activeSession.exercises.reduce((acc, ex) => acc + ex.sets.filter((s) => s.done).length, 0);
    if (completedSets === 0) {
      showToast('Marca al menos una serie completada antes de guardar la sesión.');
      return;
    }
    const totalVolume = activeSession.exercises.reduce(
      (acc, ex) => acc + ex.sets.filter((s) => s.done).reduce((sAcc, s) => sAcc + (Number(s.weight) || 0) * (Number(s.reps) || 0), 0),
      0
    );
    const durationMin = Math.max(1, Math.round((Date.now() - activeSession.startedAt) / 60000));
    state.workoutHistory.push({
      id: `gym-${Date.now()}`,
      date: todayKey(),
      dayId: activeSession.dayId,
      title: activeSession.title,
      durationMin,
      completedSets,
      totalVolume: Math.round(totalVolume),
      exercises: activeSession.exercises.map((ex) => ({
        id: ex.id,
        name: ex.name,
        sets: ex.sets.filter((s) => s.done)
      })).filter((ex) => ex.sets.length > 0)
    });

    // Marcar hábito de entreno hoy y avanzar sugerencia al siguiente día
    const log = getTodayLog();
    log.habits.gym = true;
    const split = getActiveSplit();
    const curIdx = split.days.findIndex((d) => d.id === activeSession.dayId);
    state.activeDayId = split.days[(curIdx + 1) % split.days.length].id;
    activeSession = null;
    saveState();
    showToast(`¡Sesión guardada! ${completedSets} series · ${Math.round(totalVolume).toLocaleString('es-ES')} kg movidos.`);
    switchView('progreso');
  });

  document.getElementById('add-exercise-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('new-ex-name').value.trim();
    const muscle = document.getElementById('new-ex-muscle').value.trim() || 'Accesorio';
    const sets = Math.max(1, Number(document.getElementById('new-ex-sets').value) || 3);
    const repRange = document.getElementById('new-ex-reps').value.trim() || '10–12';
    if (!name) return;

    const newEx = {
      id: `custom-${Date.now()}`,
      name,
      muscle,
      sets,
      repRange,
      rir: '1–2',
      restSec: 90,
      defaultWeight: 20,
      cue: 'Ejercicio personalizado añadido por ti.'
    };
    const dayId = state.activeDayId;
    if (!state.customExercises[dayId]) state.customExercises[dayId] = [];
    state.customExercises[dayId].push(newEx);
    activeSession = null;
    saveState();
    e.target.reset();
    document.getElementById('new-ex-sets').value = '3';
    document.getElementById('new-ex-reps').value = '10–12';
    renderRutina();
    showToast(`Añadido "${name}" a esta sesión.`);
  });

  // Progreso: registro manual y borrado
  document.getElementById('manual-measurement-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const date = document.getElementById('m-date').value || todayKey();
    const weightKg = Number(document.getElementById('m-weight').value);
    if (!weightKg) return;
    const bodyFatPct = document.getElementById('m-fat').value ? Number(document.getElementById('m-fat').value) : null;
    const muscleMassKg = document.getElementById('m-muscle').value ? Number(document.getElementById('m-muscle').value) : null;
    const waistCm = document.getElementById('m-waist').value ? Number(document.getElementById('m-waist').value) : null;

    state.measurements.push({
      id: `man-${Date.now()}`,
      date,
      weightKg: Number(weightKg.toFixed(1)),
      bodyFatPct,
      muscleMassKg,
      waistCm,
      source: 'Manual'
    });
    if (bodyFatPct) state.profile.estimatedBodyFatPct = bodyFatPct;
    saveState();
    e.target.reset();
    renderProgreso();
    showToast(`Pesaje guardado: ${weightKg.toFixed(1)} kg.`);
  });

  document.getElementById('measurement-history-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-del-measurement]');
    if (!btn) return;
    state.measurements = state.measurements.filter((m) => m.id !== btn.dataset.delMeasurement);
    saveState();
    renderProgreso();
    showToast('Registro eliminado.');
  });

  const loadDemoData = () => {
    const demo = getDemoSamsungAndScaleBundle();
    mergeImportedData(demo);
    showToast('Datos de muestra de 3 semanas (Xiaomi Scale 2 + Galaxy Watch Ultra) cargados.');
    if (currentView === 'progreso') renderProgreso();
    else switchView('progreso');
  };
  document.getElementById('load-demo-progress-btn').addEventListener('click', loadDemoData);
  document.getElementById('btn-load-watch-demo').addEventListener('click', loadDemoData);

  // Nutrición y perfil
  document.getElementById('profile-form').addEventListener('input', () => {
    state.profile.age = Number(document.getElementById('p-age').value) || 35;
    state.profile.sex = document.getElementById('p-sex').value;
    state.profile.heightCm = Number(document.getElementById('p-height').value) || 188;
    state.profile.estimatedBodyFatPct = Number(document.getElementById('p-fat').value) || 35;
    state.profile.activityLevel = Number(document.getElementById('p-activity').value) || 1.45;
    state.profile.deficitKcal = Number(document.getElementById('p-deficit').value) || 550;
    state.profile.restingHr = Number(document.getElementById('p-rhr').value) || 64;
    state.profile.dailyStepsGoal = Number(document.getElementById('p-steps-goal').value) || 8500;
    saveState();
    renderNutricion();
  });

  document.querySelectorAll('[data-add-water]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const add = Number(btn.dataset.addWater) || 0;
      const log = getTodayLog();
      log.waterLiters = Number((log.waterLiters + add).toFixed(2));
      if (log.waterLiters >= (state.profile.waterGoalLiters || 3.5)) log.habits.water = true;
      saveState();
      renderNutricion();
      showToast(`Hidratación: ${log.waterLiters.toFixed(2)} L hoy.`);
    });
  });

  document.getElementById('reset-water-btn').addEventListener('click', () => {
    const log = getTodayLog();
    log.waterLiters = 0;
    log.habits.water = false;
    saveState();
    renderNutricion();
  });

  // Dispositivos: Xiaomi Scale 2 BLE
  const scaleStatusEl = document.getElementById('scale-status');
  document.getElementById('btn-scale-gatt').addEventListener('click', async () => {
    try {
      if (activeScaleConn) {
        activeScaleConn.disconnect();
        activeScaleConn = null;
      }
      activeScaleConn = await connectXiaomiScaleGATT({
        profile: state.profile,
        onStatus: (msg) => { scaleStatusEl.textContent = msg; },
        onReading: ({ decoded, bia, deviceName }) => {
          showScaleReading(decoded, bia, `${deviceName} (BLE GATT)`);
          if (decoded.isStabilized) {
            scaleStatusEl.textContent = `Lectura estabilizada recibida de ${deviceName}.`;
          }
        }
      });
    } catch (err) {
      scaleStatusEl.textContent = err.message || 'No se pudo conectar por Web Bluetooth.';
      showToast('Revisa los requisitos de Web Bluetooth en Chrome/Edge.');
    }
  });

  document.getElementById('btn-scale-scan').addEventListener('click', async () => {
    try {
      if (activeScanConn) {
        activeScanConn.stop();
        activeScanConn = null;
      }
      activeScanConn = await startXiaomiScalePassiveScan({
        profile: state.profile,
        onStatus: (msg) => { scaleStatusEl.textContent = msg; },
        onReading: ({ decoded, bia, deviceName }) => {
          showScaleReading(decoded, bia, `${deviceName} (BLE Scan)`);
        }
      });
    } catch (err) {
      scaleStatusEl.textContent = err.message || 'Escaneo pasivo BLE no disponible en este navegador.';
    }
  });

  document.getElementById('btn-scale-sim').addEventListener('click', () => {
    const base = getLatestMeasurement()?.weightKg || 135.0;
    const { decoded, bia } = simulateXiaomiScaleFrame(state.profile, base);
    scaleStatusEl.textContent = 'Pesaje simulado decodificado con el parser binario real de Xiaomi Scale 2 (servicio 0x181B).';
    showScaleReading(decoded, bia, 'Xiaomi Scale 2 (Simulación 0x181B)');
  });

  document.getElementById('btn-save-scale-reading').addEventListener('click', () => {
    if (!pendingScaleReading) return;
    state.measurements.push({ ...pendingScaleReading });
    if (pendingScaleReading.bodyFatPct) {
      state.profile.estimatedBodyFatPct = pendingScaleReading.bodyFatPct;
    }
    saveState();
    showToast(`Pesaje de ${pendingScaleReading.weightKg} kg guardado en Progreso.`);
    pendingScaleReading = null;
    document.getElementById('scale-live-result').style.display = 'none';
    switchView('progreso');
  });

  // Dispositivos: BLE Pulso en vivo (0x180D)
  const watchStatusEl = document.getElementById('watch-status');
  document.getElementById('btn-hr-connect').addEventListener('click', async () => {
    try {
      if (activeHrConn) {
        activeHrConn.disconnect();
        activeHrConn = null;
      }
      activeHrConn = await connectHeartRateBLE({
        onStatus: (msg) => { watchStatusEl.textContent = msg; },
        onBpm: (bpm) => {
          const metrics = calculateRecompMetrics(state.profile);
          const zone = metrics.hrZones.find((z) => bpm >= z.min && bpm <= z.max)
            || (bpm < metrics.hrZones[0].min ? { zone: 'Reposo' } : { zone: 'Z5' });
          const pill = document.getElementById('live-hr-pill');
          pill.classList.remove('hidden');
          document.getElementById('live-hr-bpm').textContent = bpm;
          document.getElementById('live-hr-zone').textContent = zone.zone;
        }
      });
    } catch (err) {
      watchStatusEl.textContent = err.message || 'No se pudo conectar el sensor de pulso BLE.';
    }
  });

  // Dropzones CSV
  bindDropzone('scale-csv-drop', 'scale-csv-input', 'scale-status');
  bindDropzone('samsung-csv-drop', 'samsung-csv-input', 'watch-status');

  // Respaldo JSON completo
  document.getElementById('export-json-btn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bermefit-backup-${todayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Respaldo JSON descargado. Puedes subirlo a tu carpeta BermeFit en Google Drive.');
  });

  document.getElementById('import-json-input').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (!parsed.profile) throw new Error('Archivo inválido');
        state = { ...state, ...parsed };
        saveState();
        switchView(currentView);
        showToast('Respaldo BermeFit restaurado correctamente.');
      } catch {
        showToast('El archivo JSON no es un respaldo válido de BermeFit.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  });

  // Redibujar gráficas en resize
  window.addEventListener('resize', () => {
    if (currentView === 'progreso') renderCharts();
  });
}

// Registro de Service Worker PWA
if ('serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

// Inicialización
applyTheme(state.theme);
setupEvents();
renderHoy();
