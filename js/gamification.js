// BermeFit — Motor de Gamificación pensado para constancia, salud y funcionalidad
// (Sin culpa, centrado en semanas de 3 días, exploración de máquinas Matrix y Zona Verde)

export const LEVELS = [
  { level: 1, minXp: 0, title: 'Arranque Saludable' },
  { level: 2, minXp: 250, title: 'Hábito en Marcha' },
  { level: 3, minXp: 600, title: 'Explorador Matrix' },
  { level: 4, minXp: 1050, title: 'Espalda de Acero' },
  { level: 5, minXp: 1600, title: 'Motor Funcional' },
  { level: 6, minXp: 2300, title: 'Constancia VivaGym' },
  { level: 7, minXp: 3100, title: 'Energía Diaria' },
  { level: 8, minXp: 4100, title: 'Cuerpo Invencible' },
  { level: 9, minXp: 5300, title: 'Maestro del Hábito' },
  { level: 10, minXp: 6800, title: 'Leyenda BermeFit' }
];

export const BADGE_DEFINITIONS = [
  {
    id: 'veteran_year1',
    icon: '🏅',
    title: 'Veterano del 1.er Año',
    desc: 'Llegaste aquí con 1 año completo de constancia en el gimnasio. ¡Lo más difícil ya lo conseguiste!'
  },
  {
    id: 'first_session',
    icon: '🚀',
    title: 'Primera Sesión BermeFit',
    desc: 'Completaste tu primera sesión organizada en VivaGym L’Eliana.'
  },
  {
    id: 'perfect_week',
    icon: '🔥',
    title: 'Semana Perfecta (3/3)',
    desc: 'Completaste tus 3 días objetivo en una misma semana.'
  },
  {
    id: 'matrix_explorer',
    icon: '🧭',
    title: 'Explorador Matrix',
    desc: 'Probaste ejercicios de espalda (Lat Pulldown o Seated Row) saliendo de la rutina repetitiva.'
  },
  {
    id: 'green_zone_hero',
    icon: '🌿',
    title: 'Rey de la Zona Verde',
    desc: 'Completaste 3 sesiones incluyendo el bloque funcional en suelo verde.'
  },
  {
    id: 'podcast_cardio',
    icon: '🎧',
    title: 'Elíptica & Podcast',
    desc: 'Registraste 3 sesiones de elíptica disfrutando de tus podcasts.'
  },
  {
    id: 'hydration_pro',
    icon: '💧',
    title: 'Hidratación en Forma',
    desc: 'Alcanzaste 3 L de agua en 3 días distintos (clave para subir tu 44,1% de agua corporal).'
  },
  {
    id: 'muscle_guardian',
    icon: '💪',
    title: 'Guardián del Músculo',
    desc: 'Mantuviste tu masa muscular por encima de 76 kg mientras cuidas tu peso.'
  },
  {
    id: 'progress_up',
    icon: '📈',
    title: 'Un Punto Más Fuerte',
    desc: 'Superaste tu peso o repeticiones anteriores en una máquina Matrix.'
  },
  {
    id: 'ten_sessions',
    icon: '🏆',
    title: 'Club de las 10 Sesiones',
    desc: 'Acumulaste 10 entrenamientos registrados en BermeFit.'
  },
  {
    id: 'visceral_quest',
    icon: '❤️',
    title: 'Misión Salud Visceral',
    desc: 'Bajaste tu grasa visceral por debajo de 16 en un pesaje.'
  },
  {
    id: 'four_weeks_streak',
    icon: '⭐',
    title: 'Mes Imparable',
    desc: 'Lograste 4 semanas completas cumpliendo tus 3 días.'
  }
];

export function getIsoWeekKey(dateInput = new Date()) {
  const d = typeof dateInput === 'string' ? new Date(dateInput + 'T12:00:00') : new Date(dateInput);
  const target = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((target - yearStart) / 86400000) + 1) / 7);
  return `${target.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getLevelInfo(xp = 0) {
  let current = LEVELS[0];
  let next = LEVELS[1];
  for (let i = 0; i < LEVELS.length; i++) {
    if (xp >= LEVELS[i].minXp) {
      current = LEVELS[i];
      next = LEVELS[i + 1] || null;
    }
  }
  const intoLevel = xp - current.minXp;
  const span = next ? next.minXp - current.minXp : 1;
  const pct = next ? Math.min(100, Math.round((intoLevel / span) * 100)) : 100;
  const remaining = next ? Math.max(0, next.minXp - xp) : 0;
  return { ...current, xp, next, pct, remaining };
}

function isWatchGymSession(w) {
  if (!w) return false;
  if (w.isGymSession === true) return true;
  if (w.isGymSession === false) return false;
  return /circuito|circuit|gym|vivagym|fuerza|strength|elipt|elípt|pesas|weight|máquina/i.test(String(w.title || ''));
}

export function getWeeklyStats(state) {
  const currentWeek = getIsoWeekKey();
  const weekWorkouts = (state.workoutHistory || []).filter((w) => getIsoWeekKey(w.date) === currentWeek);
  const watchGymWorkouts = (state.watchWorkouts || []).filter(isWatchGymSession);
  const weekWatchGym = watchGymWorkouts.filter((w) => getIsoWeekKey(w.date) === currentWeek);

  const uniqueDays = new Set([
    ...weekWorkouts.map((w) => w.date),
    ...weekWatchGym.map((w) => w.date)
  ]);
  const isBonusEntry = (w) => Boolean(w?.isCardioBonus || w?.dayId === 'vg_cardio_bonus');
  const bonusCardioWorkouts = weekWorkouts.filter(isBonusEntry);
  const strengthDates = new Set([
    ...weekWorkouts.filter((w) => !isBonusEntry(w)).map((w) => w.date),
    ...weekWatchGym.filter((w) => !/bonus|solo el[ií]ptica/i.test(String(w.title || ''))).map((w) => w.date)
  ]);
  const goal = state.profile.weeklyGoalDays || 3;

  // Calcular cuántas semanas completas (>= goal) ha logrado (BermeFit + sesiones de gimnasio del Watch)
  const byWeek = new Map();
  [...(state.workoutHistory || []), ...watchGymWorkouts].forEach((w) => {
    if (!w?.date) return;
    const wk = getIsoWeekKey(w.date);
    if (!byWeek.has(wk)) byWeek.set(wk, new Set());
    byWeek.get(wk).add(w.date);
  });

  let completedWeeks = 0;
  byWeek.forEach((dates) => {
    if (dates.size >= goal) completedWeeks++;
  });

  // Contar misiones de esta semana
  const greenZoneThisWeek = weekWorkouts.filter((w) => w.didGreenZone).length;
  const ellipticalThisWeek = weekWorkouts.filter((w) => w.didElliptical).length
    + weekWatchGym.filter((w) => /elipt|elípt/i.test(String(w.title || ''))).length;
  const backMatrixThisWeek = weekWorkouts.filter((w) =>
    (w.exercises || []).some((e) => ['lat_pulldown', 'seated_row'].includes(e.id))
  ).length;

  const missions = [
    {
      id: 'm_3days',
      title: `Ir tus ${goal} días de la semana al VivaGym`,
      progress: Math.min(goal, uniqueDays.size),
      target: goal,
      rewardXp: 150,
      done: uniqueDays.size >= goal
    },
    {
      id: 'm_back',
      title: 'Cuidar tu espalda en Matrix (Jalón o Remo)',
      progress: Math.min(1, backMatrixThisWeek),
      target: 1,
      rewardXp: 60,
      done: backMatrixThisWeek >= 1
    },
    {
      id: 'm_green',
      title: 'Hacer 1 bloque en la Zona Verde (suelo verde)',
      progress: Math.min(1, greenZoneThisWeek),
      target: 1,
      rewardXp: 50,
      done: greenZoneThisWeek >= 1
    },
    {
      id: 'm_podcast',
      title: 'Registrar tu elíptica + podcast (2 sesiones)',
      progress: Math.min(2, ellipticalThisWeek),
      target: 2,
      rewardXp: 60,
      done: ellipticalThisWeek >= 2
    }
  ];

  return {
    currentWeek,
    daysDone: uniqueDays.size,
    strengthDaysDone: strengthDates.size,
    bonusCardioCount: bonusCardioWorkouts.length,
    goal,
    completedWeeks,
    missions
  };
}

export function evaluateBadges(state) {
  const unlocked = new Set(state.gamification?.badges || ['veteran_year1', 'muscle_guardian']);
  const newlyUnlocked = [];

  const unlock = (id) => {
    if (!unlocked.has(id)) {
      unlocked.add(id);
      const def = BADGE_DEFINITIONS.find((b) => b.id === id);
      if (def) newlyUnlocked.push(def);
    }
  };

  const history = state.workoutHistory || [];
  const watchGymCount = (state.watchWorkouts || []).filter(isWatchGymSession).length;
  const weekly = getWeeklyStats(state);

  if (history.length >= 1) unlock('first_session');
  if (history.length + watchGymCount >= 10) unlock('ten_sessions');
  if (weekly.daysDone >= weekly.goal || weekly.completedWeeks >= 1) unlock('perfect_week');
  if (weekly.completedWeeks >= 4) unlock('four_weeks_streak');

  const usedBack = history.some((w) => (w.exercises || []).some((e) => ['lat_pulldown', 'seated_row'].includes(e.id)));
  if (usedBack) unlock('matrix_explorer');

  const greenCount = history.filter((w) => w.didGreenZone).length;
  if (greenCount >= 3) unlock('green_zone_hero');

  const ellipCount = history.filter((w) => w.didElliptical).length;
  if (ellipCount >= 3) unlock('podcast_cardio');

  const hydratedDays = Object.values(state.dailyLogs || {}).filter((d) => (d.waterLiters || 0) >= 3.0).length;
  if (hydratedDays >= 3) unlock('hydration_pro');

  const hasPR = history.some((w) => w.hadProgressUp);
  if (hasPR) unlock('progress_up');

  const latestM = [...(state.measurements || [])].sort((a, b) => b.date.localeCompare(a.date))[0];
  if (latestM?.muscleMassKg >= 76) unlock('muscle_guardian');
  if (latestM?.visceralFat && latestM.visceralFat < 16) unlock('visceral_quest');

  state.gamification.badges = Array.from(unlocked);
  return newlyUnlocked;
}

export function launchConfetti(canvas) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  canvas.style.display = 'block';

  const colors = ['#0f7a55', '#22b57f', '#d97706', '#2563eb', '#f59e0b'];
  const pieces = Array.from({ length: 65 }, () => ({
    x: Math.random() * canvas.width,
    y: -20 - Math.random() * 120,
    vx: (Math.random() - 0.5) * 4,
    vy: 2.5 + Math.random() * 4.5,
    size: 5 + Math.random() * 6,
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 0.2,
    color: colors[Math.floor(Math.random() * colors.length)]
  }));

  let frame = 0;
  function step() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
      ctx.restore();
    });
    frame++;
    if (frame < 110) requestAnimationFrame(step);
    else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      canvas.style.display = 'none';
    }
  }
  requestAnimationFrame(step);
}
