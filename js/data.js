// BermeFit — Datos de rutinas, librería de ejercicios y cálculos científicos de recomposición

export const DEFAULT_PROFILE = {
  name: 'Atleta BermeFit',
  sex: 'male',
  age: 35,
  heightCm: 188,
  startWeightKg: 135.0,
  targetWeightKg: 105.0,
  estimatedBodyFatPct: 35.0,
  activityLevel: 1.45, // Entreno fuerza 4d + pasos moderados
  deficitKcal: 550, // Déficit óptimo para recomposición sin perder músculo
  dailyStepsGoal: 8500,
  waterGoalLiters: 3.5,
  restingHr: 64,
  activeSplit: 'torso_pierna_4'
};

export const EXERCISE_SWAPS = {
  press_inclinado_manc: [
    'Press inclinado en máquina convergente',
    'Press inclinado en multipower (30°)',
    'Press plano con mancuernas'
  ],
  remo_pecho_apoyado: [
    'Remo en polea baja sentado (agarre neutro)',
    'Remo unilateral con mancuerna en banco',
    'Remo en máquina Hammer Strength'
  ],
  jalon_pecho: [
    'Jalón agarre neutro cerrado',
    'Dominadas asistidas en máquina',
    'Pullover en polea alta con cuerda'
  ],
  press_hombro_maq: [
    'Press militar sentado con mancuernas',
    'Press Arnold con mancuernas',
    'Press en multipower sentado'
  ],
  elevaciones_laterales: [
    'Elevaciones laterales en polea baja',
    'Elevaciones laterales en máquina',
    'Remo al mentón agarre ancho en polea'
  ],
  triceps_polea: [
    'Extensión de tríceps sobre la cabeza en polea',
    'Fondos asistidos en máquina',
    'Press francés con barra Z'
  ],
  prensa_inclinada: [
    'Sentadilla Hack en máquina',
    'Sentadilla Goblet con mancuerna',
    'Sentadilla en multipower'
  ],
  peso_muerto_rumano: [
    'Peso muerto rumano en multipower',
    'Hip Thrust en máquina / barra',
    'Extensiones de cadera en banco 45°'
  ],
  curl_femoral: [
    'Curl femoral tumbado',
    'Curl femoral unilateral de pie',
    'Peso muerto piernas semirrígidas con mancuernas'
  ],
  extension_cuadriceps: [
    'Zancada estática asistida (split squat)',
    'Step-up controlado en cajón bajo',
    'Prensa horizontal unilateral'
  ],
  gemelo_prensa: [
    'Elevación de talones de pie en máquina',
    'Elevación de talones sentado',
    'Gemelo en multipower con step'
  ],
  pallof_press: [
    'Plancha frontal inclinada en banco',
    'Dead Bug controlado en colchoneta',
    'Crunch en polea alta de rodillas'
  ],
  press_pecho_maq: [
    'Press banca con barra',
    'Press plano con mancuernas',
    'Aperturas en máquina Peck-Deck'
  ],
  remo_polea_baja: [
    'Remo con pecho apoyado en máquina',
    'Remo en T con apoyo',
    'Remo con mancuerna a una mano'
  ],
  face_pull: [
    'Pájaros en máquina (Peck-Deck inverso)',
    'Vuelos posteriores con mancuernas en banco',
    'Band pull-apart con banda elástica'
  ],
  curl_biceps_inclinado: [
    'Curl martillo con mancuernas',
    'Curl en polea baja con barra Z',
    'Curl predicador en máquina'
  ],
  sentadilla_hack: [
    'Prensa inclinada 45°',
    'Sentadilla Goblet profunda',
    'Prensa horizontal en máquina'
  ],
  hip_thrust: [
    'Puente de glúteo con mancuerna',
    'Patada de glúteo en polea',
    'Peso muerto rumano con mancuernas'
  ],
  abductores_maq: [
    'Caminata lateral con miniband',
    'Aductores + Abductores superserie en máquina',
    'Clamshell con goma elástica'
  ],
  cardio_zona2: [
    'Cinta inclinada (8–10% a 4.5–5.2 km/h)',
    'Bicicleta estática resistencia media (75–85 rpm)',
    'Elíptica de bajo impacto articular'
  ]
};

export const WORKOUT_SPLITS = {
  torso_pierna_4: {
    id: 'torso_pierna_4',
    name: 'Torso / Pierna · 4 Días (Recomendado)',
    subtitle: 'Frecuencia 2 por grupo muscular · Óptimo para perder grasa protegiendo músculo y articulaciones',
    days: [
      {
        id: 'tp_torso_a',
        shortDay: 'Día 1',
        title: 'Torso A — Empuje y Tirón Base',
        focus: 'Pecho, Espalda, Hombros y Tríceps',
        durationMin: 55,
        cardioNote: 'Opcional al acabar: 15 min cinta inclinada en Zona 2 (controla con Galaxy Watch Ultra)',
        exercises: [
          {
            id: 'press_inclinado_manc',
            name: 'Press inclinado con mancuernas (30°)',
            muscle: 'Pecho superior',
            sets: 4,
            repRange: '8–10',
            rir: '1–2',
            restSec: 120,
            defaultWeight: 22,
            cue: 'Escápulas retraídas, codos a ~45° del torso. Baja controlado en 2–3 s.'
          },
          {
            id: 'remo_pecho_apoyado',
            name: 'Remo en máquina con pecho apoyado',
            muscle: 'Espalda media',
            sets: 4,
            repRange: '8–12',
            rir: '1–2',
            restSec: 120,
            defaultWeight: 55,
            cue: 'El apoyo pectoral protege la zona lumbar y maximiza el estímulo dorsal.'
          },
          {
            id: 'jalon_pecho',
            name: 'Jalón al pecho agarre prono medio',
            muscle: 'Dorsal ancho',
            sets: 3,
            repRange: '10–12',
            rir: '1–2',
            restSec: 90,
            defaultWeight: 55,
            cue: 'Lleva los codos hacia las caderas sin balancear el tronco.'
          },
          {
            id: 'press_hombro_maq',
            name: 'Press de hombro en máquina convergente',
            muscle: 'Deltoides',
            sets: 3,
            repRange: '10–12',
            rir: '2',
            restSec: 90,
            defaultWeight: 35,
            cue: 'Rango completo sin hiperextender la espalda baja.'
          },
          {
            id: 'elevaciones_laterales',
            name: 'Elevaciones laterales con mancuernas',
            muscle: 'Deltoides lateral',
            sets: 3,
            repRange: '12–15',
            rir: '1',
            restSec: 60,
            defaultWeight: 10,
            cue: 'Sube hasta línea de hombros liderando con el codo, pausa breve arriba.'
          },
          {
            id: 'triceps_polea',
            name: 'Extensión de tríceps en polea con cuerda',
            muscle: 'Tríceps',
            sets: 3,
            repRange: '10–14',
            rir: '1',
            restSec: 60,
            defaultWeight: 25,
            cue: 'Codos fijos a los costados; abre la cuerda al final de la extensión.'
          }
        ]
      },
      {
        id: 'tp_pierna_a',
        shortDay: 'Día 2',
        title: 'Pierna A — Cuádriceps y Cadena Posterior',
        focus: 'Cuádriceps, Isquios, Gemelo y Core',
        durationMin: 55,
        cardioNote: 'Día de pierna: prioriza pasos suaves durante el día en lugar de cardio intenso post-entreno',
        exercises: [
          {
            id: 'prensa_inclinada',
            name: 'Prensa inclinada 45°',
            muscle: 'Cuádriceps y Glúteos',
            sets: 4,
            repRange: '8–12',
            rir: '1–2',
            restSec: 150,
            defaultWeight: 140,
            cue: 'Excelente relación estímulo/fatiga sin carga axial lumbar. No despegues el sacro del respaldo.'
          },
          {
            id: 'peso_muerto_rumano',
            name: 'Peso muerto rumano con mancuernas',
            muscle: 'Isquios y Glúteos',
            sets: 4,
            repRange: '8–10',
            rir: '2',
            restSec: 120,
            defaultWeight: 24,
            cue: 'Bisagra de cadera llevando glúteos atrás, columna neutra y rodillas semibloqueadas.'
          },
          {
            id: 'extension_cuadriceps',
            name: 'Extensión de cuádriceps en máquina',
            muscle: 'Cuádriceps',
            sets: 3,
            repRange: '12–15',
            rir: '1',
            restSec: 75,
            defaultWeight: 55,
            cue: 'Sostén 1 segundo arriba en máxima contracción; baja sin soltar el peso de golpe.'
          },
          {
            id: 'curl_femoral',
            name: 'Curl femoral sentado en máquina',
            muscle: 'Isquiotibiales',
            sets: 3,
            repRange: '10–14',
            rir: '1',
            restSec: 75,
            defaultWeight: 50,
            cue: 'Ajusta el rodillo firme sobre los muslos; máximo estiramiento al inicio.'
          },
          {
            id: 'gemelo_prensa',
            name: 'Elevación de gemelos en prensa',
            muscle: 'Gemelos',
            sets: 3,
            repRange: '12–16',
            rir: '1',
            restSec: 60,
            defaultWeight: 90,
            cue: 'Pausa de 2 s en el estiramiento inferior para eliminar el rebote del tendón.'
          },
          {
            id: 'pallof_press',
            name: 'Press Pallof antirotación en polea',
            muscle: 'Core profundo',
            sets: 3,
            repRange: '12/lado',
            rir: '2',
            restSec: 60,
            defaultWeight: 15,
            cue: 'Abdomen firme y glúteos activos; protege la columna sin sobrecargar flexores.'
          }
        ]
      },
      {
        id: 'tp_torso_b',
        shortDay: 'Día 3',
        title: 'Torso B — Densidad y Salud de Hombro',
        focus: 'Espalda, Pecho, Hombro Posterior y Bíceps',
        durationMin: 55,
        cardioNote: 'Opcional al acabar: 20 min bicicleta o cinta inclinada en Zona 2',
        exercises: [
          {
            id: 'press_pecho_maq',
            name: 'Press de pecho plano en máquina convergente',
            muscle: 'Pecho medio',
            sets: 4,
            repRange: '8–12',
            rir: '1–2',
            restSec: 120,
            defaultWeight: 60,
            cue: 'Estabilidad máxima para exprimir la hipertrofia de forma segura.'
          },
          {
            id: 'remo_polea_baja',
            name: 'Remo sentado en polea baja (agarre neutro)',
            muscle: 'Espalda completa',
            sets: 4,
            repRange: '10–12',
            rir: '1–2',
            restSec: 120,
            defaultWeight: 60,
            cue: 'Pecho erguido, tira hacia el ombligo juntando escápulas al final.'
          },
          {
            id: 'jalon_pecho',
            name: 'Jalón unilateral o agarre neutro estrecho',
            muscle: 'Dorsal',
            sets: 3,
            repRange: '10–12',
            rir: '1–2',
            restSec: 90,
            defaultWeight: 50,
            cue: 'Estira bien arriba al subir y evita encoger los hombros hacia las orejas.'
          },
          {
            id: 'face_pull',
            name: 'Face Pull en polea alta con cuerda',
            muscle: 'Deltoides posterior y manguito',
            sets: 3,
            repRange: '15–18',
            rir: '1–2',
            restSec: 60,
            defaultWeight: 20,
            cue: 'Tira hacia la frente haciendo rotación externa; clave para postura y salud del hombro.'
          },
          {
            id: 'curl_biceps_inclinado',
            name: 'Curl de bíceps en banco inclinado (45°)',
            muscle: 'Bíceps',
            sets: 3,
            repRange: '10–12',
            rir: '1',
            restSec: 75,
            defaultWeight: 12,
            cue: 'Codos atrás del torso para trabajar el bíceps en máximo estiramiento.'
          },
          {
            id: 'triceps_polea',
            name: 'Extensión de tríceps sobre la cabeza en polea',
            muscle: 'Tríceps (cabeza larga)',
            sets: 3,
            repRange: '12–15',
            rir: '1',
            restSec: 60,
            defaultWeight: 22,
            cue: 'Mantén los brazos pegados cerca de la cabeza y controla la fase excéntrica.'
          }
        ]
      },
      {
        id: 'tp_pierna_b',
        shortDay: 'Día 4',
        title: 'Pierna B — Glúteo, Fuerza y Estabilidad',
        focus: 'Glúteos, Cuádriceps, Isquios y Core',
        durationMin: 55,
        cardioNote: 'Opcional: 10–15 min caminata suave de descarga',
        exercises: [
          {
            id: 'sentadilla_hack',
            name: 'Sentadilla Hack en máquina (o Prensa horizontal)',
            muscle: 'Cuádriceps',
            sets: 4,
            repRange: '8–10',
            rir: '1–2',
            restSec: 150,
            defaultWeight: 80,
            cue: 'Talones bien apoyados, rodillas alineadas con las puntas de los pies.'
          },
          {
            id: 'hip_thrust',
            name: 'Hip Thrust en máquina o barra',
            muscle: 'Glúteo mayor',
            sets: 4,
            repRange: '10–12',
            rir: '1–2',
            restSec: 120,
            defaultWeight: 80,
            cue: 'Barbilla recogida, empuja con talones y aguanta 1 s arriba sin arquear lumbar.'
          },
          {
            id: 'curl_femoral',
            name: 'Curl femoral tumbado',
            muscle: 'Isquiotibiales',
            sets: 3,
            repRange: '10–12',
            rir: '1',
            restSec: 90,
            defaultWeight: 45,
            cue: 'Mantén la cadera pegada al banco durante toda la subida.'
          },
          {
            id: 'abductores_maq',
            name: 'Abductores de cadera en máquina',
            muscle: 'Glúteo medio / estabilidad',
            sets: 3,
            repRange: '15–18',
            rir: '1',
            restSec: 60,
            defaultWeight: 55,
            cue: 'Fortalece estabilidad de cadera y protege rodillas al caminar y hacer fuerza.'
          },
          {
            id: 'gemelo_prensa',
            name: 'Gemelos sentado en máquina',
            muscle: 'Sóleo / Gemelos',
            sets: 3,
            repRange: '12–15',
            rir: '1',
            restSec: 60,
            defaultWeight: 40,
            cue: 'Recorrido completo y lento.'
          },
          {
            id: 'pallof_press',
            name: 'Plancha frontal (en banco o suelo)',
            muscle: 'Core',
            sets: 3,
            repRange: '40–60 s',
            rir: '2',
            restSec: 60,
            defaultWeight: 0,
            cue: 'Empuja el suelo/banco, retroversión pélvica suave y respiración controlada.'
          }
        ]
      },
      {
        id: 'tp_zona2',
        shortDay: 'Extra',
        title: 'Cardio Zona 2 + Movilidad (Galaxy Watch Ultra)',
        focus: 'Oxidación de grasas, VO2 y recuperación',
        durationMin: 40,
        cardioNote: 'Activa "Cinta" o "Bici" en tu Galaxy Watch Ultra y mantente en Zona 2 (60–70% FC máx)',
        exercises: [
          {
            id: 'cardio_zona2',
            name: 'Cinta inclinada o Elíptica en Zona 2',
            muscle: 'Sistema aeróbico',
            sets: 1,
            repRange: '30–40 min',
            rir: 'Conversacional',
            restSec: 60,
            defaultWeight: 0,
            cue: 'Debes poder hablar en frases cortas sin ahogarte. Bajo impacto para cuidar rodillas y tobillos.'
          },
          {
            id: 'pallof_press',
            name: 'Dead Bug + Movilidad torácica y de cadera',
            muscle: 'Core y Movilidad',
            sets: 3,
            repRange: '10/lado',
            rir: 'Suave',
            restSec: 45,
            defaultWeight: 0,
            cue: 'Mejora la postura y acelera la recuperación entre sesiones de fuerza.'
          }
        ]
      }
    ]
  },
  full_body_3: {
    id: 'full_body_3',
    name: 'Full Body · 3 Días',
    subtitle: 'Ideal para semanas con agenda apretada manteniendo estímulo completo',
    days: [
      {
        id: 'fb_a',
        shortDay: 'Día A',
        title: 'Full Body A — Patrones Base',
        focus: 'Cuerpo completo',
        durationMin: 60,
        cardioNote: '15 min Zona 2 opcional al finalizar',
        exercises: [
          { id: 'prensa_inclinada', name: 'Prensa inclinada 45°', muscle: 'Pierna', sets: 4, repRange: '8–12', rir: '1–2', restSec: 150, defaultWeight: 140, cue: 'Controla el descenso y mantén la lumbar apoyada.' },
          { id: 'press_inclinado_manc', name: 'Press inclinado con mancuernas', muscle: 'Pecho', sets: 4, repRange: '8–10', rir: '1–2', restSec: 120, defaultWeight: 22, cue: 'Codos a 45°, recorrido limpio.' },
          { id: 'remo_pecho_apoyado', name: 'Remo en máquina con pecho apoyado', muscle: 'Espalda', sets: 4, repRange: '10–12', rir: '1–2', restSec: 120, defaultWeight: 55, cue: 'Junta escápulas al final.' },
          { id: 'curl_femoral', name: 'Curl femoral sentado', muscle: 'Isquios', sets: 3, repRange: '10–14', rir: '1', restSec: 90, defaultWeight: 50, cue: 'Excéntrica lenta.' },
          { id: 'elevaciones_laterales', name: 'Elevaciones laterales', muscle: 'Hombro', sets: 3, repRange: '12–15', rir: '1', restSec: 60, defaultWeight: 10, cue: 'Sin impulso lumbar.' },
          { id: 'pallof_press', name: 'Press Pallof en polea', muscle: 'Core', sets: 3, repRange: '12/lado', rir: '2', restSec: 60, defaultWeight: 15, cue: 'Tronco completamente estable.' }
        ]
      },
      {
        id: 'fb_b',
        shortDay: 'Día B',
        title: 'Full Body B — Cadena Posterior y Tirón',
        focus: 'Cuerpo completo',
        durationMin: 60,
        cardioNote: '15 min bicicleta estática en Zona 2',
        exercises: [
          { id: 'peso_muerto_rumano', name: 'Peso muerto rumano con mancuernas', muscle: 'Isquios / Glúteo', sets: 4, repRange: '8–10', rir: '2', restSec: 120, defaultWeight: 24, cue: 'Cadera atrás, espalda neutra.' },
          { id: 'jalon_pecho', name: 'Jalón al pecho agarre prono', muscle: 'Dorsal', sets: 4, repRange: '10–12', rir: '1–2', restSec: 90, defaultWeight: 55, cue: 'Codos hacia abajo, pecho alto.' },
          { id: 'press_hombro_maq', name: 'Press hombro en máquina', muscle: 'Hombros', sets: 3, repRange: '10–12', rir: '1–2', restSec: 90, defaultWeight: 35, cue: 'Empuje vertical controlado.' },
          { id: 'extension_cuadriceps', name: 'Extensión de cuádriceps', muscle: 'Cuádriceps', sets: 3, repRange: '12–15', rir: '1', restSec: 75, defaultWeight: 55, cue: 'Pausa arriba.' },
          { id: 'curl_biceps_inclinado', name: 'Curl bíceps inclinado', muscle: 'Bíceps', sets: 3, repRange: '10–12', rir: '1', restSec: 60, defaultWeight: 12, cue: 'Sin balancear hombros.' },
          { id: 'triceps_polea', name: 'Extensión tríceps en polea', muscle: 'Tríceps', sets: 3, repRange: '12–14', rir: '1', restSec: 60, defaultWeight: 25, cue: 'Codos pegados al cuerpo.' }
        ]
      },
      {
        id: 'fb_c',
        shortDay: 'Día C',
        title: 'Full Body C — Fuerza Controlada y Glúteo',
        focus: 'Cuerpo completo',
        durationMin: 60,
        cardioNote: '20 min cinta inclinada Zona 2',
        exercises: [
          { id: 'sentadilla_hack', name: 'Sentadilla Hack en máquina', muscle: 'Cuádriceps', sets: 4, repRange: '8–10', rir: '1–2', restSec: 150, defaultWeight: 80, cue: 'Profundidad cómoda y talones firmes.' },
          { id: 'press_pecho_maq', name: 'Press de pecho en máquina', muscle: 'Pecho', sets: 4, repRange: '10–12', rir: '1–2', restSec: 120, defaultWeight: 60, cue: 'Recorrido completo.' },
          { id: 'remo_polea_baja', name: 'Remo en polea baja neutro', muscle: 'Espalda', sets: 4, repRange: '10–12', rir: '1–2', restSec: 90, defaultWeight: 60, cue: 'Espalda recta.' },
          { id: 'hip_thrust', name: 'Hip Thrust en máquina', muscle: 'Glúteo', sets: 3, repRange: '10–12', rir: '1–2', restSec: 120, defaultWeight: 80, cue: 'Aprieta glúteos arriba.' },
          { id: 'face_pull', name: 'Face Pull en polea', muscle: 'Hombro posterior', sets: 3, repRange: '15–18', rir: '1–2', restSec: 60, defaultWeight: 20, cue: 'Rotación externa completa.' },
          { id: 'gemelo_prensa', name: 'Gemelos en prensa', muscle: 'Gemelos', sets: 3, repRange: '12–15', rir: '1', restSec: 60, defaultWeight: 90, cue: 'Pausa abajo.' }
        ]
      }
    ]
  }
};

export const PROTEIN_PRESETS = [
  { label: 'Batido Whey / Proteína', grams: 30, kcal: 135 },
  { label: 'Pechuga pollo / pavo (200g)', grams: 44, kcal: 240 },
  { label: 'Huevos x3 + 150 ml claras', grams: 34, kcal: 280 },
  { label: 'Salmón / Atún / Merluza (200g)', grams: 40, kcal: 300 },
  { label: 'Queso fresco batido 0% (250g)', grams: 22, kcal: 125 },
  { label: 'Ternera magra / Lomo (200g)', grams: 42, kcal: 290 }
];

export const COACHING_TIPS = [
  {
    title: 'Por qué tu proteína se calcula sobre tu masa magra (no sobre 135 kg)',
    body: 'Con 188 cm y 135 kg, usar 2 g/kg de peso total daría 270 g innecesarios. Usar ~2.1 g/kg de masa magra (o ~1 g/cm de altura: ~185–190 g/día) protege al 100% tu músculo en déficit y es mucho más cómodo de digerir y sostener.'
  },
  {
    title: 'El truco real de la recomposición: la báscula miente en días sueltos',
    body: 'Tu peso puede fluctuar ±1.5 kg por glucógeno, sal y agua tras entrenar pierna. Evalúa siempre la media semanal de la Xiaomi Scale 2 junto a tu progresión de cargas en el gimnasio y la circunferencia de cintura.'
  },
  {
    title: 'Galaxy Watch Ultra + Zona 2 = grasa fuera sin quemar tus piernas',
    body: 'Caminar con inclinación (8–10%) o hacer elíptica en Zona 2 (60–70% FC máx) oxida grasa de forma eficiente sin castigar rodillas ni interferir con la recuperación de tu entrenamiento de fuerza.'
  },
  {
    title: 'Sobrecarga progresiva: tu seguro de masa muscular',
    body: 'Mientras mantengas o subas tus kilos/repeticiones en los ejercicios principales (prensa, press inclinado, remos, jalones), tu cuerpo recibe una señal clara: "necesito este músculo, quema la grasa en su lugar".'
  }
];

/**
 * Cálculos científicos de recomposición corporal
 */
export function calculateRecompMetrics(profile, latestWeightKg = null, latestFatPct = null) {
  const weight = latestWeightKg || profile.startWeightKg || 135;
  const height = profile.heightCm || 188;
  const age = profile.age || 35;
  const sex = profile.sex || 'male';
  const fatPct = latestFatPct ?? profile.estimatedBodyFatPct ?? 35;

  const heightM = height / 100;
  const bmi = weight / (heightM * heightM);

  const fatMassKg = weight * (fatPct / 100);
  const leanMassKg = Math.max(40, weight - fatMassKg);
  const skeletalMuscleEstKg = leanMassKg * 0.55; // Estimación orientativa si no viene de BIA

  // Mifflin-St Jeor (validado para población con sobrepeso/obesidad también; promediado con Katch-McArdle si hay BIA)
  const bmrMifflin = sex === 'male'
    ? 10 * weight + 6.25 * height - 5 * age + 5
    : 10 * weight + 6.25 * height - 5 * age - 161;
  const bmrKatch = 370 + 21.6 * leanMassKg;
  const bmr = Math.round((bmrMifflin + bmrKatch) / 2);

  const tdee = Math.round(bmr * (profile.activityLevel || 1.45));
  const deficit = profile.deficitKcal || 550;
  const targetCalories = Math.max(1650, tdee - deficit);

  // Proteína basada en masa magra / altura de referencia (~2.1 g/kg LBM, acotada entre 1.8 y 2.2)
  const proteinGrams = Math.round(Math.min(230, Math.max(140, leanMassKg * 2.15)));
  const proteinKcal = proteinGrams * 4;

  // Grasas saludables ~0.85 g/kg de masa magra (mínimo 60 g para salud hormonal)
  const fatGrams = Math.round(Math.max(60, leanMassKg * 0.85));
  const fatKcal = fatGrams * 9;

  // Carbohidratos: el resto de calorías para rendir en el gimnasio
  const carbGrams = Math.max(100, Math.round((targetCalories - proteinKcal - fatKcal) / 4));

  // Ritmo estimado semanal (7700 kcal ≈ 1 kg tejido adiposo)
  const weeklyLossKg = Number(((deficit * 7) / 7700).toFixed(2));
  const weeklyLossPct = Number(((weeklyLossKg / weight) * 100).toFixed(2));

  // Zonas de frecuencia cardíaca (Tanaka + Karvonen)
  const maxHr = Math.round(208 - 0.7 * age);
  const restingHr = profile.restingHr || 64;
  const hrr = maxHr - restingHr;
  const hrZones = [
    { zone: 'Z1', name: 'Recuperación', pct: '50–60%', min: Math.round(restingHr + hrr * 0.50), max: Math.round(restingHr + hrr * 0.60), desc: 'Paseos suaves y vuelta a la calma' },
    { zone: 'Z2', name: 'Quema de grasa / Base', pct: '60–70%', min: Math.round(restingHr + hrr * 0.60), max: Math.round(restingHr + hrr * 0.70), desc: 'Óptima para cinta inclinada / bici sin fatigar músculo', highlight: true },
    { zone: 'Z3', name: 'Aeróbico moderado', pct: '70–80%', min: Math.round(restingHr + hrr * 0.70), max: Math.round(restingHr + hrr * 0.80), desc: 'Mejora capacidad cardiovascular' },
    { zone: 'Z4', name: 'Umbral anaeróbico', pct: '80–90%', min: Math.round(restingHr + hrr * 0.80), max: Math.round(restingHr + hrr * 0.90), desc: 'Intervalos cortos (usar con moderación)' },
    { zone: 'Z5', name: 'Esfuerzo máximo', pct: '90–100%', min: Math.round(restingHr + hrr * 0.90), max: maxHr, desc: 'Picos máximos' }
  ];

  return {
    weight,
    bmi: Number(bmi.toFixed(1)),
    fatPct: Number(fatPct.toFixed(1)),
    fatMassKg: Number(fatMassKg.toFixed(1)),
    leanMassKg: Number(leanMassKg.toFixed(1)),
    skeletalMuscleEstKg: Number(skeletalMuscleEstKg.toFixed(1)),
    bmr,
    tdee,
    targetCalories,
    deficit,
    proteinGrams,
    fatGrams,
    carbGrams,
    weeklyLossKg,
    weeklyLossPct,
    maxHr,
    hrZones
  };
}

export function estimate1RM(weightKg, reps) {
  const w = Number(weightKg) || 0;
  const r = Number(reps) || 0;
  if (w <= 0 || r <= 0) return 0;
  if (r === 1) return Math.round(w);
  return Math.round(w * (1 + r / 30));
}

export function createStarterMeasurements() {
  // Punto inicial del usuario (135 kg, 188 cm) con fecha de hoy
  const today = new Date().toISOString().slice(0, 10);
  return [
    {
      id: 'init-1',
      date: today,
      weightKg: 135.0,
      bodyFatPct: 35.0,
      muscleMassKg: 82.8,
      boneMassKg: 4.9,
      waterPct: 47.4,
      visceralFat: 15,
      impedance: null,
      waistCm: null,
      source: 'Inicial (editable)'
    }
  ];
}
