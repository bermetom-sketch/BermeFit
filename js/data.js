// BermeFit 2.0 — Datos reales de Tomás Berná (Zepp Life), catálogo de máquinas Matrix
// de VivaGym L'Eliana, Zona Verde funcional y rutina semanal de 3 días + Elíptica con Podcast

export const DEFAULT_PROFILE = {
  name: 'Tomás Berná',
  gymName: "VivaGym L'Eliana",
  sex: 'male',
  age: 45,
  heightCm: 186,
  startWeightKg: 134.1,
  targetWeightKg: 112.0,
  estimatedBodyFatPct: 39.2,
  muscleMassKg: 77.2,
  boneMassKg: 4.3,
  waterPct: 43.4,
  proteinPct: 14.2,
  visceralFat: 18,
  bodyScore: 45,
  bodyAge: 69,
  activityLevel: 1.38, // 3 días gym + ~8.500 pasos/día
  deficitKcal: 500, // Déficit cómodo (~2.550 kcal/día) para bajar visceral sin hambre
  dailyStepsGoal: 8500, // Acorde a tu media real de 2026 (8.775 pasos/día)
  waterGoalLiters: 3.3, // Prioridad: subir ese 43,4% de agua corporal
  restingHr: 59,
  weeklyGoalDays: 3,
  preferStrengthFirst: true, // Sugerido: 22 min fuerza primero, luego 30 min elíptica con podcast de premio
  activeSplit: 'vivagym_matrix_3'
};

/**
 * Catálogo visual de máquinas Matrix de VivaGym L'Eliana y Zona Verde (suelo verde)
 */
export const MATRIX_GUIDE = [
  {
    id: 'leg_press',
    matrixName: 'Leg Press',
    spanishName: 'Prensa de piernas sentada',
    zone: 'azul',
    zoneLabel: 'Matrix · Placa Azul (Piernas)',
    muscle: 'Cuádriceps y Glúteos',
    functionalBenefit: 'Fuerza para levantarte, subir escaleras y proteger rodillas sin cargar la espalda.',
    setupSteps: [
      'Ajusta el asiento (palanca amarilla) para que las rodillas queden a unos 90° al empezar.',
      'Apoya toda la espalda y coloca los pies al ancho de los hombros en el centro de la plataforma.',
      'Empuja suave hasta casi estirar las piernas (sin bloquear rodillas del todo) y vuelve lento.'
    ],
    cue: 'No despegues el glúteo ni la zona lumbar del respaldo.',
    animKey: 'leg_press',
    youtubeQuery: 'Matrix Leg Press machine how to use'
  },
  {
    id: 'seated_leg_curl',
    matrixName: 'Seated Leg Curl',
    spanishName: 'Curl femoral sentado (parte trasera del muslo)',
    zone: 'azul',
    zoneLabel: 'Matrix · Placa Azul (Piernas)',
    muscle: 'Isquiotibiales',
    functionalBenefit: 'Compensa los cuádriceps, da estabilidad a la rodilla y evita tirones al caminar o agacharte.',
    setupSteps: [
      'Alinea tu rodilla con el eje/punto amarillo de giro de la máquina.',
      'Coloca el rodillo inferior justo detrás de los tobillos y baja el rodillo superior sobre los muslos.',
      'Dobla las rodillas tirando de los talones hacia atrás y aguanta 1 segundo.'
    ],
    cue: 'Sube el rodillo despacio al volver, sin que golpeen las placas.',
    animKey: 'seated_leg_curl',
    youtubeQuery: 'Matrix Seated Leg Curl how to use'
  },
  {
    id: 'leg_extension',
    matrixName: 'Leg Extension',
    spanishName: 'Extensión de cuádriceps',
    zone: 'azul',
    zoneLabel: 'Matrix · Placa Azul (Piernas)',
    muscle: 'Cuádriceps',
    functionalBenefit: 'Fortalece el músculo que sujeta la rótula y mejora la firmeza de las piernas.',
    setupSteps: [
      'Ajusta el respaldo para que la parte trasera de tu rodilla toque el borde del asiento.',
      'Pon el rodillo justo encima del tobillo (no en la espinilla alta).',
      'Extiende las piernas hacia arriba suavemente y baja controlado en 2–3 segundos.'
    ],
    cue: 'Usa un peso cómodo que no moleste en la rodilla; prioriza el control.',
    animKey: 'leg_extension',
    youtubeQuery: 'Matrix Leg Extension how to use'
  },
  {
    id: 'hip_abduction',
    matrixName: 'Hip Abduction',
    spanishName: 'Abductores de cadera (abrir piernas)',
    zone: 'azul',
    zoneLabel: 'Matrix · Placa Azul (Piernas)',
    muscle: 'Glúteo medio y cadera',
    functionalBenefit: 'Estabiliza la pelvis al caminar, reduce sobrecargas lumbares y mejora el equilibrio.',
    setupSteps: [
      'Siéntate con las almohadillas tocando la cara externa de tus muslos/rodillas.',
      'Coloca los pies en los apoyos y agarra las asas laterales.',
      'Abre las piernas de forma fluida, pausa 1 segundo y cierra despacio.'
    ],
    cue: 'Mantén el torso quieto; el movimiento sale solo de la cadera.',
    animKey: 'hip_abduction',
    youtubeQuery: 'Matrix Hip Abduction machine how to use'
  },
  {
    id: 'chest_press',
    matrixName: 'Chest Press',
    spanishName: 'Press de pecho sentado',
    zone: 'amarilla',
    zoneLabel: 'Matrix · Placa Amarilla (Torso)',
    muscle: 'Pecho, Hombros y Tríceps',
    functionalBenefit: 'Empuje frontal seguro y guiado; mucho más cómodo para los hombros que la barra libre.',
    setupSteps: [
      'Regula la altura del asiento para que las asas queden a mitad del pecho y tus codos no queden por detrás de la espalda al empezar.',
      'Si tiene pedal de ayuda abajo, písalo para acercar las asas al empezar y soltar al acabar.',
      'Empuja hacia delante soltando el aire de forma fluida (sin apneas) y vuelve controlando el peso.'
    ],
    cue: 'Hombros pegados al respaldo y abajo; codos nunca más atrás de tu tronco y respiración fluida.',
    animKey: 'chest_press',
    youtubeQuery: 'Matrix Chest Press machine how to use'
  },
  {
    id: 'lat_pulldown',
    matrixName: 'Lat Pulldown',
    spanishName: 'Jalón al pecho (espalda alta)',
    zone: 'amarilla',
    zoneLabel: 'Matrix · Placa Amarilla (Torso)',
    muscle: 'Dorsal ancho y Espalda alta',
    functionalBenefit: '¡Clave que aún no hacías! Abre la postura, descomprime el cuello y fortalece toda la espalda.',
    setupSteps: [
      'Ajusta el rodillo de muslos para quedar sujeto al asiento sin levantarte.',
      'Agarra la barra al ancho de tus hombros (o maneral neutro si te resulta más cómodo).',
      'Tira hacia el pecho soltando el aire, llevando los codos abajo y atrás (nunca trasnuca).'
    ],
    cue: 'Controla al subir sin dejarte colgar de golpe arriba; respira fluido en cada repetición.',
    animKey: 'lat_pulldown',
    youtubeQuery: 'Matrix Lat Pulldown machine how to use'
  },
  {
    id: 'seated_row',
    matrixName: 'Seated Row',
    spanishName: 'Remo sentado con pecho apoyado',
    zone: 'amarilla',
    zoneLabel: 'Matrix · Placa Amarilla (Torso)',
    muscle: 'Espalda media y Postura',
    functionalBenefit: 'La máquina reina contra el dolor de espalda y la postura encorvada de oficina o coche.',
    setupSteps: [
      'Ajusta la almohadilla delantera para apoyar el pecho cómodamente y llegar a las asas.',
      'Agarra las asas neutras (palmas enfrentadas) con los brazos estirados.',
      'Tira hacia atrás soltando el aire juntando los omóplatos y vuelve despacio sin despegar el pecho.'
    ],
    cue: 'Como el pecho está apoyado, tu zona lumbar descansa al 100%.',
    animKey: 'seated_row',
    youtubeQuery: 'Matrix Seated Row machine how to use'
  },
  {
    id: 'rear_delt',
    matrixName: 'Rear Delt (Pec Fly al revés)',
    spanishName: 'Hombro posterior y postura (sentado al revés)',
    zone: 'amarilla',
    zoneLabel: 'Matrix · Placa Amarilla (Torso)',
    muscle: 'Hombro posterior, Escápulas y Postura',
    functionalBenefit: 'Fortalece la parte trasera del hombro y abre la postura sin cargar por encima de la cabeza — súper respetuosa con la articulación.',
    setupSteps: [
      'Ajusta el asiento para que las asas queden a la altura del pecho/hombros y pon el pin superior amarillo en posición Rear Delt (brazos juntos delante).',
      'Siéntate al revés apoyando bien el pecho contra el respaldo vertical y sujeta las asas con codos ligeramente suaves.',
      'Abre los brazos hacia fuera soltando el aire hasta alinearlos con tu tronco (sin forzar más atrás) y vuelve despacio.'
    ],
    cue: 'Hombros abajo lejos de las orejas, recorrido controlado y respiración fluida sin aguantar el aire.',
    animKey: 'rear_delt',
    youtubeQuery: 'Matrix Rear Delt Reverse Pec Fly machine how to use'
  },
  {
    id: 'shoulder_press',
    matrixName: 'Shoulder Press',
    spanishName: 'Press de hombros guiado (opcional)',
    zone: 'amarilla',
    zoneLabel: 'Matrix · Placa Amarilla (Torso)',
    muscle: 'Hombros y Tríceps',
    functionalBenefit: 'Press vertical guiado opcional. Si prefieres evitar empujes por encima de la cabeza y cuidar al máximo los hombros, usa Rear Delt.',
    setupSteps: [
      'Ajusta el asiento para que las asas empiecen justo a la altura de tus hombros/orejas.',
      'Usa siempre el agarre neutro (palmas enfrentadas) para reducir tensión en el hombro.',
      'Empuja hacia arriba suave soltando el aire, con peso ligero y sin arquear la espalda baja.'
    ],
    cue: 'Solo con agarre neutro, peso cómodo, cero molestias y respiración fluida.',
    animKey: 'shoulder_press',
    youtubeQuery: 'Matrix Shoulder Press machine how to use'
  },
  {
    id: 'biceps_curl',
    matrixName: 'Biceps Curl',
    spanishName: 'Curl de bíceps en máquina',
    zone: 'amarilla',
    zoneLabel: 'Matrix · Placa Amarilla (Brazos)',
    muscle: 'Bíceps',
    functionalBenefit: 'Tu ejercicio conocido, bien ejecutado para fuerza de brazos y levantar peso en el día a día.',
    setupSteps: [
      'Ajusta el asiento para que tus axilas descansen cómodas sobre el borde superior del cojín.',
      'Alinea los codos con el eje amarillo lateral de la máquina.',
      'Flexiona los brazos sin levantar los hombros y baja despacio.'
    ],
    cue: 'No hace falta mover muchísimo peso: controla la bajada 2 segundos.',
    animKey: 'biceps_curl',
    youtubeQuery: 'Matrix Biceps Curl machine how to use'
  },
  {
    id: 'triceps_press',
    matrixName: 'Triceps Press / Extension',
    spanishName: 'Press o extensión de tríceps',
    zone: 'amarilla',
    zoneLabel: 'Matrix · Placa Amarilla (Brazos)',
    muscle: 'Tríceps',
    functionalBenefit: 'Equilibra el brazo junto al bíceps y te ayuda a impulsarte al levantarte de sillas o camas.',
    setupSteps: [
      'Ajusta el asiento para apoyar bien la espalda y llegar cómodo a los manerales.',
      'Mantén los codos pegados al cuerpo (no los abras hacia fuera).',
      'Empuja hacia abajo extendiendo los brazos y vuelve frenando el peso.'
    ],
    cue: 'Si en VivaGym está libre la polea con cuerda, sirve exactamente igual.',
    animKey: 'triceps_press',
    youtubeQuery: 'Matrix Triceps Press machine how to use'
  },
  {
    id: 'pec_fly',
    matrixName: 'Pectoral Fly',
    spanishName: 'Aperturas de pecho guiadas',
    zone: 'amarilla',
    zoneLabel: 'Matrix · Placa Amarilla (Torso)',
    muscle: 'Pecho',
    functionalBenefit: 'Máquina 2 en 1 muy intuitiva: mirando al frente trabaja pecho de forma guiada; sentado al revés (Rear Delt) fortalece hombro posterior y postura.',
    setupSteps: [
      'Coloca el pin superior amarillo en un punto cómodo donde tus codos NO pasen por detrás de la espalda al empezar.',
      'Con codos ligeramente flexionados, junta las manos delante del pecho soltando el aire.',
      'Acompaña la vuelta despacio hasta la línea del tronco sin estiramiento brusco atrás.'
    ],
    cue: 'Codos a la altura del pecho (nunca detrás de la espalda) y respiración fluida sin apneas.',
    animKey: 'pec_fly',
    youtubeQuery: 'Matrix Pectoral Fly Rear Delt how to use'
  },
  {
    id: 'ab_crunch',
    matrixName: 'Abdominal Crunch',
    spanishName: 'Abdominales guiados en máquina',
    zone: 'amarilla',
    zoneLabel: 'Matrix · Placa Amarilla (Core)',
    muscle: 'Abdomen y faja lumbar',
    functionalBenefit: 'Fortalece el abdomen protegiendo la espalda sin tener que hacer cientos de abdominales en el suelo.',
    setupSteps: [
      'Siéntate cómodo, agarra las asas superiores junto a los hombros y coloca los pies en el apoyo.',
      'Suelta el aire mientras flexionas suavemente el torso hacia delante usando el abdomen (no tirando del cuello).',
      'Vuelve despacio hasta la vertical.'
    ],
    cue: 'Peso ligero-medio y movimiento lento: notarás el abdomen sin cargar el cuello.',
    animKey: 'ab_crunch',
    youtubeQuery: 'Matrix Abdominal Crunch machine how to use'
  },
  {
    id: 'farmers_walk',
    matrixName: "Zona Verde · Paseo del Granjero",
    spanishName: 'Caminata con mancuernas (Farmer’s Walk)',
    zone: 'verde',
    zoneLabel: 'Zona Verde · Suelo verde y mancuernas',
    muscle: 'Core, Agarre, Trapecio y Postura',
    functionalBenefit: 'El ejercicio más funcional que existe: cargar bolsas, maletas y fortalecer toda la columna caminando.',
    setupSteps: [
      'Coge dos mancuernas pequeñas/medianas (ej. 8–12 kg por mano) en la zona de suelo verde.',
      'Crece hacia arriba: pecho abierto, hombros atrás y abdomen firme.',
      'Camina tranquilo de un extremo a otro del césped verde durante 30 segundos y descansa.'
    ],
    cue: 'No te inclines hacia los lados; camina recto y orgulloso.',
    animKey: 'farmers_walk',
    youtubeQuery: 'paseo del granjero mancuernas tecnica correcta'
  },
  {
    id: 'glute_bridge',
    matrixName: 'Zona Verde · Puente de Glúteo',
    spanishName: 'Puente de glúteo en esterilla',
    zone: 'verde',
    zoneLabel: 'Zona Verde · Esterilla',
    muscle: 'Glúteos y Zona lumbar sana',
    functionalBenefit: 'Despierta los glúteos tras horas sentado y descarga la zona lumbar de forma súper cómoda.',
    setupSteps: [
      'Túmbate boca arriba en una esterilla con rodillas dobladas y pies apoyados cerca del glúteo.',
      'Empuja con los talones y sube la cadera hasta alinear rodillas, cadera y hombros.',
      'Aprieta glúteos 2 segundos arriba y baja suave vértebra a vértebra.'
    ],
    cue: 'No arquees la espalda baja de más; sube solo hasta quedar en línea recta.',
    animKey: 'glute_bridge',
    youtubeQuery: 'puente de gluteo esterilla tecnica principiantes'
  },
  {
    id: 'goblet_box_squat',
    matrixName: 'Zona Verde · Sentadilla a Cajón',
    spanishName: 'Sentadilla controlada a banco/cajón con mancuerna',
    zone: 'verde',
    zoneLabel: 'Zona Verde · Mancuerna pequeña',
    muscle: 'Piernas, Glúteos y Movilidad',
    functionalBenefit: 'Entrena el gesto más importante de la vida diaria: sentarse y levantarse con potencia y seguridad.',
    setupSteps: [
      'Colócate de espaldas a un banco o cajón alto en la zona verde sujetando una mancuerna ligera (4–8 kg) al pecho.',
      'Lleva la cadera atrás hasta tocar suavemente el cajón con el glúteo (sin desplomarte).',
      'Vuelve a ponerte de pie empujando con toda la planta del pie.'
    ],
    cue: 'El cajón te da seguridad total y protege tus rodillas.',
    animKey: 'goblet_box_squat',
    youtubeQuery: 'sentadilla goblet a cajon tecnica'
  },
  {
    id: 'bird_dog',
    matrixName: 'Zona Verde · Bird-Dog',
    spanishName: 'Pájaro-Perro en esterilla (estabilidad)',
    zone: 'verde',
    zoneLabel: 'Zona Verde · Esterilla',
    muscle: 'Core profundo y Espalda baja',
    functionalBenefit: 'Recomendado por fisioterapeutas para blindar la columna y mejorar equilibrio y coordinación.',
    setupSteps: [
      'Colócate a cuatro apoyos en una esterilla (manos bajo hombros, rodillas bajo caderas).',
      'Estira despacio el brazo derecho adelante y la pierna izquierda atrás sin girar la cadera.',
      'Aguanta 2 segundos, vuelve al centro y cambia de lado.'
    ],
    cue: 'Imagina que llevas un vaso de agua en la espalda y no quieres derramarlo.',
    animKey: 'bird_dog',
    youtubeQuery: 'ejercicio bird dog tecnica espalda sana'
  },
  {
    id: 'elliptical',
    matrixName: 'Elíptica Matrix + Podcast',
    spanishName: 'Cardio Zona 2 sin impacto',
    zone: 'cardio',
    zoneLabel: 'Zona Cardio · Tu momento favorito',
    muscle: 'Corazón, Resistencia y Quema de grasa',
    functionalBenefit: 'Cero impacto para rodillas y tobillos, reduce grasa visceral y despeja la mente con tus podcasts.',
    setupSteps: [
      'Ponte tu podcast favorito y ajusta resistencia media-suave (nivel 4–7 según la máquina).',
      'Mantén un ritmo constante donde puedas respirar cómodo (Zona 2 en tu Galaxy Watch Ultra).',
      'Usa también los brazos móviles para activar todo el cuerpo.'
    ],
    cue: 'Tip BermeFit: hacer las máquinas primero (20–25 min) y la elíptica después te hará disfrutarla aún más como premio.',
    animKey: 'elliptical',
    youtubeQuery: 'eliptica postura correcta gimnasio'
  }
];

export const GUIDE_BY_ID = Object.fromEntries(MATRIX_GUIDE.map((item) => [item.id, item]));

export const EXERCISE_SWAPS = {
  leg_press: ['Leg Extension (Placa Azul)', 'Sentadilla a cajón en Zona Verde'],
  chest_press: ['Pectoral Fly (Placa Amarilla · recorrido seguro)', 'Press con mancuernas en banco'],
  lat_pulldown: ['Seated Row (Placa Amarilla)', 'Jalón en polea con agarre neutro'],
  biceps_curl: ['Curl de bíceps con mancuernas pequeñas en Zona Verde', 'Curl en polea baja'],
  seated_leg_curl: ['Puente de glúteo en esterilla (Zona Verde)', 'Curl femoral tumbado'],
  seated_row: ['Lat Pulldown (Placa Amarilla)', 'Remo en polea baja'],
  rear_delt: ['Seated Row (Placa Amarilla)', 'Elevaciones ligeras con mancuernas por debajo de 90° (Zona Verde)'],
  shoulder_press: ['Rear Delt en máquina Pec Fly al revés (Placa Amarilla)', 'Seated Row (Placa Amarilla)'],
  triceps_press: ['Extensión de tríceps en polea con cuerda', 'Press cerrado suave'],
  leg_extension: ['Leg Press (Placa Azul)', 'Sentadilla a cajón (Zona Verde)'],
  hip_abduction: ['Caminata lateral en Zona Verde', 'Puente de glúteo en esterilla'],
  pec_fly: ['Chest Press (Placa Amarilla)', 'Rear Delt (sentado al revés)'],
  ab_crunch: ['Bird-Dog en esterilla (Zona Verde)', 'Plancha inclinada apoyado en banco'],
  farmers_walk: ['Plancha inclinada apoyado en banco (3×25 s)', 'Caminata suave llevando 1 mancuerna por lado'],
  glute_bridge: ['Abductores en máquina (Placa Azul)', 'Sentadilla a cajón'],
  goblet_box_squat: ['Leg Press suave (Placa Azul)', 'Puente de glúteo en esterilla'],
  bird_dog: ['Abdominal Crunch Matrix', 'Dead Bug tumbado boca arriba en esterilla']
};

export const WORKOUT_SPLITS = {
  vivagym_matrix_3: {
    id: 'vivagym_matrix_3',
    name: "VivaGym L'Eliana · 3 Días Matrix + Zona Verde (Recomendado)",
    subtitle: '3 días/semana · ~22 min fuerza variada (4 máquinas Matrix + Zona Verde) + 30 min elíptica con podcast',
    days: [
      {
        id: 'vg_dia_a',
        shortDay: 'Día A',
        title: 'Día A — Base Completa (Empuje, Espalda Alta y Pierna)',
        focus: 'Piernas, Pecho, Espalda alta, Bíceps y Zona Verde',
        strengthMin: 22,
        ellipticalMin: 30,
        whyThisCombo: 'Conserva lo que ya dominas (pecho, pierna y bíceps) e introduce tu primera máquina clave de espalda (Lat Pulldown) + 5 min en suelo verde.',
        exercises: [
          { id: 'leg_press', sets: 3, repRange: '10–12', restSec: 75, defaultWeight: 60 },
          { id: 'chest_press', sets: 3, repRange: '10–12', restSec: 75, defaultWeight: 35 },
          { id: 'lat_pulldown', sets: 3, repRange: '10–12', restSec: 75, defaultWeight: 35, isNewForUser: true },
          { id: 'biceps_curl', sets: 2, repRange: '12', restSec: 60, defaultWeight: 20 },
          { id: 'farmers_walk', sets: 3, repRange: '30 s', restSec: 45, defaultWeight: 10, isGreenZone: true }
        ]
      },
      {
        id: 'vg_dia_b',
        shortDay: 'Día B',
        title: 'Día B — Espalda Sana, Pierna Posterior y Postura',
        focus: 'Isquios, Espalda media, Hombro posterior, Tríceps y Esterilla',
        strengthMin: 22,
        ellipticalMin: 30,
        whyThisCombo: 'El día más agradecido para tus hombros, postura y rodillas: fortalece toda la cadena posterior con máquinas Matrix guiadas y cero sobrecarga por encima de la cabeza.',
        exercises: [
          { id: 'seated_leg_curl', sets: 3, repRange: '10–12', restSec: 75, defaultWeight: 35, isNewForUser: true },
          { id: 'seated_row', sets: 3, repRange: '10–12', restSec: 75, defaultWeight: 35, isNewForUser: true },
          { id: 'rear_delt', sets: 3, repRange: '12–15', restSec: 60, defaultWeight: 20, isNewForUser: true },
          { id: 'triceps_press', sets: 2, repRange: '12', restSec: 60, defaultWeight: 25, isNewForUser: true },
          { id: 'glute_bridge', sets: 3, repRange: '12', restSec: 45, defaultWeight: 0, isGreenZone: true }
        ]
      },
      {
        id: 'vg_dia_c',
        shortDay: 'Día C',
        title: 'Día C — Funcional, Cadera, Pecho y Core',
        focus: 'Cuádriceps, Cadera, Pecho/Postura, Abdomen y Zona Verde',
        strengthMin: 22,
        ellipticalMin: 30,
        whyThisCombo: 'Cierra la semana trabajando estabilidad de cadera, core y el gesto funcional de sentarse/levantarse para sentirte más ágil cada semana.',
        exercises: [
          { id: 'leg_extension', sets: 3, repRange: '12', restSec: 60, defaultWeight: 35 },
          { id: 'hip_abduction', sets: 3, repRange: '12–15', restSec: 60, defaultWeight: 40, isNewForUser: true },
          { id: 'pec_fly', sets: 3, repRange: '12', restSec: 60, defaultWeight: 30, isNewForUser: true },
          { id: 'ab_crunch', sets: 2, repRange: '12–15', restSec: 60, defaultWeight: 25, isNewForUser: true },
          { id: 'goblet_box_squat', sets: 2, repRange: '10', restSec: 60, defaultWeight: 6, isGreenZone: true },
          { id: 'bird_dog', sets: 2, repRange: '8/lado', restSec: 45, defaultWeight: 0, isGreenZone: true }
        ]
      }
    ]
  },
  vivagym_cardio_bonus: {
    id: 'vivagym_cardio_bonus',
    name: '🎧 Día Bonus · Solo Elíptica + Podcast (Martes / Jueves)',
    subtitle: 'Descanso activo entre días de fuerza · Cero pesas · 35–45 min Zona 2 (130–142 bpm) disfrutando de tu podcast',
    days: [
      {
        id: 'vg_cardio_bonus',
        shortDay: 'Bonus Cardio',
        isCardioBonus: true,
        title: 'Día Bonus — Solo Elíptica + Podcast (Zona 2)',
        focus: 'Descanso activo · Cero pesas · 35–45 min Zona 2 (130–142 bpm)',
        strengthMin: 0,
        ellipticalMin: 40,
        whyThisCombo: 'Ideal para martes y jueves entre tus 3 días de fuerza: tus músculos y hombros descansan 48 h mientras sumas salud cardiovascular y atacas la grasa visceral sin impacto.',
        exercises: []
      }
    ]
  },
  vivagym_sin_ganas: {
    id: 'vivagym_sin_ganas',
    name: 'Modo "Hoy Cuesta Arrancar" · 15 min + Elíptica',
    subtitle: 'Para días de cansancio o cero ganas: versión corta de 3 máquinas que mantiene tu hábito y suma XP igual',
    days: [
      {
        id: 'vg_express',
        shortDay: 'Express',
        title: 'Sesión Express Antirrendición (15 min + Podcast)',
        focus: '3 máquinas clave de cuerpo completo · Cero excusas',
        strengthMin: 15,
        ellipticalMin: 25,
        whyThisCombo: 'En los días en que no te apetece nada ir, cumplir esta versión corta vale ORO: mantienes el hábito vivo sin sufrir.',
        exercises: [
          { id: 'leg_press', sets: 3, repRange: '10', restSec: 60, defaultWeight: 55 },
          { id: 'seated_row', sets: 3, repRange: '10', restSec: 60, defaultWeight: 35, isNewForUser: true },
          { id: 'chest_press', sets: 3, repRange: '10', restSec: 60, defaultWeight: 30 },
          { id: 'farmers_walk', sets: 2, repRange: '30 s', restSec: 45, defaultWeight: 8, isGreenZone: true }
        ]
      }
    ]
  }
};

export const PROTEIN_PRESETS = [
  { id: 'post_gym', label: '🥛 07:30 · 2 yogures +Prot. + 4 tortitas + fruta', grams: 31, fruitCount: 1 },
  { id: 'colevisa', label: '🍽️ 12:30 · Menú Colevisa', grams: 44 },
  { id: 'merienda', label: '🥚 17:00 · 3 huevos cocidos + 4 tortitas + fruta', grams: 29, fruitCount: 1 },
  { id: 'cena_rapida', label: '🐟 21:00 · Cena (pescado azul / pollo)', grams: 40 },
  { id: 'nueces', label: '🥜 25 g nueces / almendras nat.', grams: 6 },
  { id: 'fruta_agua', label: '🍊 Fruta extra + agua', grams: 0, waterLiters: 0.25, fruitCount: 1 },
  { id: 'yogur_solo', label: '🥛 1 yogur +Prot. extra', grams: 12 }
];

export const COACHING_TIPS = [
  {
    title: 'Entrenar a las 06:00 AM tiene un mérito brutal — ¡corta el ayuno a las 07:30!',
    body: 'Ir solo con el café de las 05:30 está genial, y al salir tus 2 yogures +Proteínas 0% + 1 bolsita de 4 tortitas de legumbres + 1 fruta (~31 g prot. y solo 304 kcal) recuperan el músculo de maravilla.'
  },
  {
    title: 'Fórmula 3 + 2 entre semana (y el sueño manda siempre)',
    body: 'Lunes, miércoles y viernes: fuerza (A, B, C) + elíptica. Martes y jueves opcionales: Día Bonus de solo elíptica + podcast (cero pesas). Si una mañana duermes poco, prioriza descansar sin culpa.'
  },
  {
    title: 'El truco «cortafuegos» de las 17:00 sin nevera',
    body: 'De Colevisa (12:30) a la cena pasan 8 horas. Tus 3 huevos cocidos (sin nevera) + 1 bolsita de 4 tortitas + 1 fruta (~29 g prot. y 390 kcal) cortan el hambre nocturna sin manchar nada.'
  },
  {
    title: 'Grasas cardioprotectoras + respiración fluida en cada serie',
    body: 'Suma 1 puñado diario (25 g) de nueces o almendras al natural, AOVE en crudo y pescado azul 2–3 cenas/semana. En las máquinas Matrix, suelta el aire al empujar o tirar sin hacer apneas.'
  },
  {
    title: 'Jueves con amigos + cenas familiares sin culpa',
    body: 'Cuenta los jueves con amigos como 1 de tus 2 comidas libres y cambia 1–2 pintas por 0,0 tostada. En casa, come el mismo menú familiar ajustando la ración de hidratos y prioriza tu botella fija de 1 L de agua.'
  },
  {
    title: 'Sube 1–2 puntos la resistencia en la elíptica de las 06:30',
    body: 'En 2026 tu pulso medio en el gym fue 114 bpm. Rodar cómodo en 130–142 bpm (Zona 2) mientras escuchas tu podcast multiplica la salud cardiovascular y la quema de grasa visceral.'
  }
];

/**
 * Registros reales extraídos de las capturas de Zepp Life de Tomás Berná
 */
export function createTomasStarterMeasurements() {
  return [
    {
      id: 'zepp-2026-03-02',
      date: '2026-03-02',
      weightKg: 131.8,
      bodyFatPct: 38.6,
      muscleMassKg: 76.73,
      boneMassKg: 4.12,
      waterPct: 43.8,
      proteinPct: 14.4,
      visceralFat: 17,
      bmr: 2295,
      bodyScore: 44,
      bodyAge: 69,
      source: 'Zepp Life (histórico 2 mar)'
    },
    {
      id: 'zepp-2026-04-29',
      date: '2026-04-29',
      weightKg: 130.4,
      bodyFatPct: 38.1,
      muscleMassKg: 76.56,
      boneMassKg: 4.12,
      waterPct: 44.1,
      proteinPct: 14.5,
      visceralFat: 17,
      bmr: 2290,
      bodyScore: 45,
      bodyAge: 69,
      source: 'Zepp Life (captura real)'
    }
  ];
}

export function calculateRecompMetrics(profile, latestWeightKg = null, latestFatPct = null) {
  const weight = latestWeightKg || profile.startWeightKg || 130.4;
  const height = profile.heightCm || 186;
  const age = profile.age || 45;
  const sex = profile.sex || 'male';
  const fatPct = latestFatPct ?? profile.estimatedBodyFatPct ?? 38.1;

  const heightM = height / 100;
  const bmi = weight / (heightM * heightM);

  const fatMassKg = weight * (fatPct / 100);
  const leanMassKg = Math.max(40, weight - fatMassKg);

  // Combinamos Mifflin-St Jeor con Katch-McArdle (muy cercano a tus 2.290 kcal de Zepp Life!)
  const bmrMifflin = sex === 'male'
    ? 10 * weight + 6.25 * height - 5 * age + 5
    : 10 * weight + 6.25 * height - 5 * age - 161;
  const bmrKatch = 370 + 21.6 * leanMassKg;
  const bmr = Math.round((bmrMifflin + bmrKatch) / 2);

  const tdee = Math.round(bmr * (profile.activityLevel || 1.38));
  const deficit = profile.deficitKcal || 500;
  const targetCalories = Math.max(1650, tdee - deficit);

  // Proteína calculada sobre masa magra (~1.75 g/kg de masa magra ≈ 143 g/día, realista y protectora de músculo)
  const proteinGrams = Math.round(Math.min(190, Math.max(130, leanMassKg * 1.75)));
  const fatGrams = Math.round(Math.max(60, leanMassKg * 0.85));
  const carbGrams = Math.max(100, Math.round((targetCalories - proteinGrams * 4 - fatGrams * 9) / 4));

  const weeklyLossKg = Number(((deficit * 7) / 7700).toFixed(2));
  const weeklyLossPct = Number(((weeklyLossKg / weight) * 100).toFixed(2));

  const maxHr = Math.round(208 - 0.7 * age);
  const restingHr = profile.restingHr || 59;
  const hrr = maxHr - restingHr;
  const hrZones = [
    { zone: 'Z1', name: 'Paseo / Calentamiento', pct: '50–60%', min: Math.round(restingHr + hrr * 0.50), max: Math.round(restingHr + hrr * 0.60), desc: 'Primeros 5 min en la elíptica' },
    { zone: 'Z2', name: 'Elíptica + Podcast (Quema grasa)', pct: '60–70%', min: Math.round(restingHr + hrr * 0.60), max: Math.round(restingHr + hrr * 0.70), desc: 'Tu zona ideal: quemas grasa visceral sin ahogarte mientras escuchas podcast', highlight: true },
    { zone: 'Z3', name: 'Aeróbico alegre', pct: '70–80%', min: Math.round(restingHr + hrr * 0.70), max: Math.round(restingHr + hrr * 0.80), desc: 'Mejora tu fondo si un día te apetece apretar 5 min' },
    { zone: 'Z4', name: 'Intenso', pct: '80–90%', min: Math.round(restingHr + hrr * 0.80), max: Math.round(restingHr + hrr * 0.90), desc: 'No hace falta para tu objetivo actual' }
  ];

  return {
    weight,
    bmi: Number(bmi.toFixed(1)),
    fatPct: Number(fatPct.toFixed(1)),
    fatMassKg: Number(fatMassKg.toFixed(1)),
    leanMassKg: Number(leanMassKg.toFixed(1)),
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
