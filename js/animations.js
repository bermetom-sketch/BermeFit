// BermeFit — Animaciones vectoriales tipo GIF (SVG + CSS keyframes)
// 100% offline, nítidas en cualquier pantalla, para máquinas Matrix y Zona Verde de VivaGym L'Eliana

const ANIM_STYLE_TAG = `
  <style>
    .bf-anim-push { animation: bfPush 2.4s ease-in-out infinite; }
    .bf-anim-pull-h { animation: bfPullH 2.4s ease-in-out infinite; }
    .bf-anim-pull-v { animation: bfPullV 2.4s ease-in-out infinite; }
    .bf-anim-press-up { animation: bfPressUp 2.4s ease-in-out infinite; }
    .bf-anim-press-down { animation: bfPressDown 2.2s ease-in-out infinite; }
    .bf-anim-leg-press { animation: bfLegPress 2.6s ease-in-out infinite; }
    .bf-anim-curl-arm { transform-origin: 94px 86px; animation: bfCurlArm 2.2s ease-in-out infinite; }
    .bf-anim-leg-curl { transform-origin: 108px 92px; animation: bfLegCurl 2.4s ease-in-out infinite; }
    .bf-anim-leg-ext { transform-origin: 106px 90px; animation: bfLegExt 2.4s ease-in-out infinite; }
    .bf-anim-abduct-l { transform-origin: 92px 86px; animation: bfAbdL 2.4s ease-in-out infinite; }
    .bf-anim-abduct-r { transform-origin: 128px 86px; animation: bfAbdR 2.4s ease-in-out infinite; }
    .bf-anim-fly-l { transform-origin: 96px 68px; animation: bfFlyL 2.4s ease-in-out infinite; }
    .bf-anim-fly-r { transform-origin: 124px 68px; animation: bfFlyR 2.4s ease-in-out infinite; }
    .bf-anim-crunch { transform-origin: 94px 96px; animation: bfCrunch 2.4s ease-in-out infinite; }
    .bf-anim-walk-body { animation: bfWalkBody 1.5s ease-in-out infinite; }
    .bf-anim-walk-l { transform-origin: 110px 84px; animation: bfWalkL 1.5s ease-in-out infinite; }
    .bf-anim-walk-r { transform-origin: 110px 84px; animation: bfWalkR 1.5s ease-in-out infinite; }
    .bf-anim-bridge { transform-origin: 64px 104px; animation: bfBridge 2.6s ease-in-out infinite; }
    .bf-anim-squat { animation: bfSquat 2.6s ease-in-out infinite; }
    .bf-anim-bd-arm { transform-origin: 128px 78px; animation: bfBdArm 2.8s ease-in-out infinite; }
    .bf-anim-bd-leg { transform-origin: 86px 78px; animation: bfBdLeg 2.8s ease-in-out infinite; }
    .bf-anim-ellip-l { transform-origin: 108px 82px; animation: bfEllipL 1.6s ease-in-out infinite; }
    .bf-anim-ellip-r { transform-origin: 108px 82px; animation: bfEllipR 1.6s ease-in-out infinite; }
    .bf-pulse { animation: bfPulse 2.4s ease-in-out infinite; }

    @keyframes bfPush { 0%,100% { transform: translateX(0); } 50% { transform: translateX(22px); } }
    @keyframes bfPullH { 0%,100% { transform: translateX(20px); } 50% { transform: translateX(-6px); } }
    @keyframes bfPullV { 0%,100% { transform: translateY(0); } 50% { transform: translateY(24px); } }
    @keyframes bfPressUp { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-22px); } }
    @keyframes bfPressDown { 0%,100% { transform: translateY(0); } 50% { transform: translateY(20px); } }
    @keyframes bfLegPress { 0%,100% { transform: translateX(0); } 50% { transform: translateX(22px); } }
    @keyframes bfCurlArm { 0%,100% { transform: rotate(22deg); } 50% { transform: rotate(-42deg); } }
    @keyframes bfLegCurl { 0%,100% { transform: rotate(-20deg); } 50% { transform: rotate(52deg); } }
    @keyframes bfLegExt { 0%,100% { transform: rotate(45deg); } 50% { transform: rotate(-28deg); } }
    @keyframes bfAbdL { 0%,100% { transform: rotate(0deg); } 50% { transform: rotate(24deg); } }
    @keyframes bfAbdR { 0%,100% { transform: rotate(0deg); } 50% { transform: rotate(-24deg); } }
    @keyframes bfFlyL { 0%,100% { transform: rotate(-26deg); } 50% { transform: rotate(26deg); } }
    @keyframes bfFlyR { 0%,100% { transform: rotate(26deg); } 50% { transform: rotate(-26deg); } }
    @keyframes bfCrunch { 0%,100% { transform: rotate(0deg); } 50% { transform: rotate(22deg); } }
    @keyframes bfWalkBody { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
    @keyframes bfWalkL { 0%,100% { transform: rotate(18deg); } 50% { transform: rotate(-18deg); } }
    @keyframes bfWalkR { 0%,100% { transform: rotate(-18deg); } 50% { transform: rotate(18deg); } }
    @keyframes bfBridge { 0%,100% { transform: rotate(0deg); } 50% { transform: rotate(-18deg); } }
    @keyframes bfSquat { 0%,100% { transform: translateY(0); } 50% { transform: translateY(18px); } }
    @keyframes bfBdArm { 0%,100% { transform: rotate(55deg); } 50% { transform: rotate(-8deg); } }
    @keyframes bfBdLeg { 0%,100% { transform: rotate(-55deg); } 50% { transform: rotate(8deg); } }
    @keyframes bfEllipL { 0%,100% { transform: rotate(20deg); } 50% { transform: rotate(-20deg); } }
    @keyframes bfEllipR { 0%,100% { transform: rotate(-20deg); } 50% { transform: rotate(20deg); } }
    @keyframes bfPulse { 0%,100% { opacity: 0.35; } 50% { opacity: 0.95; } }
  </style>
`;

const SCENES = {
  leg_press: () => `
    <!-- Máquina Matrix Leg Press -->
    <rect x="26" y="114" width="168" height="6" rx="3" fill="currentColor" opacity="0.22"/>
    <path d="M44 114 L58 64 L72 64 L60 114" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" opacity="0.35"/>
    <rect x="64" y="92" width="38" height="9" rx="4" fill="currentColor" opacity="0.35"/>
    <!-- Persona sentada -->
    <circle cx="64" cy="52" r="9" fill="currentColor" opacity="0.85"/>
    <path d="M68 62 L84 94" stroke="currentColor" stroke-width="8" stroke-linecap="round" opacity="0.85"/>
    <!-- Piernas + plataforma móvil -->
    <g class="bf-anim-leg-press">
      <rect x="148" y="48" width="10" height="58" rx="4" fill="var(--accent, #0f7a55)"/>
      <path d="M84 94 L118 76 L146 76" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="106" cy="82" r="7" fill="var(--accent, #0f7a55)" class="bf-pulse"/>
    </g>
    <!-- Flecha de movimiento -->
    <path d="M132 34 L164 34 M158 29 L164 34 L158 39" fill="none" stroke="var(--accent, #0f7a55)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="16" y="20" font-size="10" font-weight="700" fill="currentColor" opacity="0.65">MATRIX · LEG PRESS</text>
  `,

  chest_press: () => `
    <!-- Estructura Matrix Chest Press -->
    <rect x="34" y="114" width="152" height="6" rx="3" fill="currentColor" opacity="0.22"/>
    <rect x="52" y="34" width="18" height="80" rx="4" fill="currentColor" opacity="0.2"/>
    <rect x="76" y="54" width="8" height="44" rx="4" fill="currentColor" opacity="0.38"/>
    <rect x="78" y="94" width="30" height="8" rx="4" fill="currentColor" opacity="0.38"/>
    <!-- Persona -->
    <circle cx="90" cy="44" r="9" fill="currentColor" opacity="0.88"/>
    <path d="M90 55 L90 92 L114 96 L116 114" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" opacity="0.85"/>
    <circle cx="96" cy="68" r="7" fill="var(--accent, #0f7a55)" class="bf-pulse"/>
    <!-- Brazos empujando maneral -->
    <g class="bf-anim-push">
      <line x1="94" y1="68" x2="132" y2="68" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>
      <line x1="132" y1="54" x2="132" y2="80" stroke="var(--accent, #0f7a55)" stroke-width="5" stroke-linecap="round"/>
    </g>
    <path d="M136 38 L166 38 M160 33 L166 38 L160 43" fill="none" stroke="var(--accent, #0f7a55)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="16" y="20" font-size="10" font-weight="700" fill="currentColor" opacity="0.65">MATRIX · CHEST PRESS</text>
  `,

  lat_pulldown: () => `
    <!-- Torre Matrix Lat Pulldown -->
    <rect x="38" y="114" width="144" height="6" rx="3" fill="currentColor" opacity="0.22"/>
    <path d="M150 114 L150 26 L104 26" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" opacity="0.3"/>
    <rect x="88" y="92" width="34" height="8" rx="4" fill="currentColor" opacity="0.38"/>
    <rect x="108" y="84" width="16" height="6" rx="3" fill="var(--amber, #d97706)" opacity="0.75"/>
    <!-- Persona -->
    <circle cx="102" cy="54" r="9" fill="currentColor" opacity="0.88"/>
    <path d="M102 64 L102 92 L120 96 L120 114" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" opacity="0.85"/>
    <circle cx="102" cy="74" r="7" fill="var(--accent, #0f7a55)" class="bf-pulse"/>
    <!-- Barra bajando al pecho -->
    <g class="bf-anim-pull-v">
      <line x1="104" y1="26" x2="104" y2="38" stroke="currentColor" stroke-width="2" stroke-dasharray="3 2" opacity="0.5"/>
      <line x1="78" y1="38" x2="130" y2="38" stroke="var(--accent, #0f7a55)" stroke-width="5" stroke-linecap="round"/>
      <path d="M102 64 L84 40 M102 64 L122 40" stroke="currentColor" stroke-width="5.5" stroke-linecap="round"/>
    </g>
    <path d="M54 38 L54 68 M49 62 L54 68 L59 62" fill="none" stroke="var(--accent, #0f7a55)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="16" y="20" font-size="10" font-weight="700" fill="currentColor" opacity="0.65">MATRIX · LAT PULLDOWN</text>
  `,

  seated_row: () => `
    <!-- Estructura Matrix Seated Row con apoyo pectoral -->
    <rect x="34" y="114" width="152" height="6" rx="3" fill="currentColor" opacity="0.22"/>
    <rect x="150" y="34" width="18" height="80" rx="4" fill="currentColor" opacity="0.2"/>
    <rect x="116" y="56" width="8" height="32" rx="4" fill="var(--amber, #d97706)" opacity="0.8"/>
    <rect x="76" y="94" width="32" height="8" rx="4" fill="currentColor" opacity="0.38"/>
    <!-- Persona apoyando pecho -->
    <circle cx="100" cy="44" r="9" fill="currentColor" opacity="0.88"/>
    <path d="M100 54 L94 92 L114 96 L116 114" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" opacity="0.85"/>
    <circle cx="94" cy="68" r="7" fill="var(--accent, #0f7a55)" class="bf-pulse"/>
    <!-- Brazos remando hacia atrás -->
    <g class="bf-anim-pull-h">
      <line x1="100" y1="68" x2="132" y2="68" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>
      <line x1="132" y1="58" x2="132" y2="78" stroke="var(--accent, #0f7a55)" stroke-width="5" stroke-linecap="round"/>
    </g>
    <path d="M72 44 L44 44 M50 39 L44 44 L50 49" fill="none" stroke="var(--accent, #0f7a55)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="16" y="20" font-size="10" font-weight="700" fill="currentColor" opacity="0.65">MATRIX · SEATED ROW</text>
  `,

  biceps_curl: () => `
    <!-- Matrix Biceps Curl -->
    <rect x="38" y="114" width="144" height="6" rx="3" fill="currentColor" opacity="0.22"/>
    <rect x="64" y="92" width="30" height="8" rx="4" fill="currentColor" opacity="0.38"/>
    <path d="M98 76 L118 92" stroke="currentColor" stroke-width="8" stroke-linecap="round" opacity="0.35"/>
    <circle cx="80" cy="48" r="9" fill="currentColor" opacity="0.88"/>
    <path d="M80 58 L78 92 L98 98 L98 114" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" opacity="0.85"/>
    <line x1="80" y1="66" x2="96" y2="86" stroke="currentColor" stroke-width="6.5" stroke-linecap="round"/>
    <circle cx="90" cy="76" r="6.5" fill="var(--accent, #0f7a55)" class="bf-pulse"/>
    <g class="bf-anim-curl-arm">
      <line x1="94" y1="86" x2="128" y2="86" stroke="currentColor" stroke-width="6.5" stroke-linecap="round"/>
      <circle cx="130" cy="86" r="5" fill="var(--accent, #0f7a55)"/>
    </g>
    <path d="M138 68 A26 26 0 0 0 122 48" fill="none" stroke="var(--accent, #0f7a55)" stroke-width="2.5" stroke-linecap="round"/>
    <text x="16" y="20" font-size="10" font-weight="700" fill="currentColor" opacity="0.65">MATRIX · BICEPS CURL</text>
  `,

  seated_leg_curl: () => `
    <!-- Matrix Seated Leg Curl -->
    <rect x="34" y="114" width="152" height="6" rx="3" fill="currentColor" opacity="0.22"/>
    <rect x="64" y="54" width="8" height="40" rx="4" fill="currentColor" opacity="0.35"/>
    <rect x="68" y="90" width="42" height="8" rx="4" fill="currentColor" opacity="0.35"/>
    <circle cx="80" cy="44" r="9" fill="currentColor" opacity="0.88"/>
    <path d="M80 54 L80 88 L108 92" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" opacity="0.85"/>
    <circle cx="96" cy="94" r="6.5" fill="var(--accent, #0f7a55)" class="bf-pulse"/>
    <g class="bf-anim-leg-curl">
      <line x1="108" y1="92" x2="146" y2="96" stroke="currentColor" stroke-width="7.5" stroke-linecap="round"/>
      <circle cx="144" cy="100" r="5.5" fill="var(--accent, #0f7a55)"/>
    </g>
    <path d="M150 96 A34 34 0 0 1 124 114" fill="none" stroke="var(--accent, #0f7a55)" stroke-width="2.5" stroke-linecap="round"/>
    <text x="16" y="20" font-size="10" font-weight="700" fill="currentColor" opacity="0.65">MATRIX · SEATED LEG CURL</text>
  `,

  shoulder_press: () => `
    <!-- Matrix Shoulder Press -->
    <rect x="38" y="114" width="144" height="6" rx="3" fill="currentColor" opacity="0.22"/>
    <rect x="86" y="54" width="8" height="42" rx="4" fill="currentColor" opacity="0.32"/>
    <rect x="88" y="94" width="32" height="8" rx="4" fill="currentColor" opacity="0.32"/>
    <circle cx="104" cy="48" r="9" fill="currentColor" opacity="0.88"/>
    <path d="M104 58 L104 92 L122 96 L122 114" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" opacity="0.85"/>
    <circle cx="104" cy="62" r="7" fill="var(--accent, #0f7a55)" class="bf-pulse"/>
    <g class="bf-anim-press-up">
      <path d="M84 62 L84 44 M124 62 L124 44" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>
      <line x1="74" y1="44" x2="94" y2="44" stroke="var(--accent, #0f7a55)" stroke-width="5" stroke-linecap="round"/>
      <line x1="114" y1="44" x2="134" y2="44" stroke="var(--accent, #0f7a55)" stroke-width="5" stroke-linecap="round"/>
    </g>
    <path d="M56 72 L56 42 M51 48 L56 42 L61 48" fill="none" stroke="var(--accent, #0f7a55)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="16" y="20" font-size="10" font-weight="700" fill="currentColor" opacity="0.65">MATRIX · SHOULDER PRESS</text>
  `,

  triceps_press: () => `
    <!-- Matrix Triceps Press -->
    <rect x="38" y="114" width="144" height="6" rx="3" fill="currentColor" opacity="0.22"/>
    <rect x="74" y="54" width="8" height="42" rx="4" fill="currentColor" opacity="0.32"/>
    <rect x="78" y="94" width="32" height="8" rx="4" fill="currentColor" opacity="0.32"/>
    <circle cx="94" cy="46" r="9" fill="currentColor" opacity="0.88"/>
    <path d="M94 56 L94 92 L114 96 L114 114" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" opacity="0.85"/>
    <circle cx="104" cy="68" r="6.5" fill="var(--accent, #0f7a55)" class="bf-pulse"/>
    <g class="bf-anim-press-down">
      <path d="M96 62 L114 70 L124 72" fill="none" stroke="currentColor" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
      <line x1="118" y1="72" x2="134" y2="72" stroke="var(--accent, #0f7a55)" stroke-width="5.5" stroke-linecap="round"/>
    </g>
    <path d="M154 54 L154 88 M149 82 L154 88 L159 82" fill="none" stroke="var(--accent, #0f7a55)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="16" y="20" font-size="10" font-weight="700" fill="currentColor" opacity="0.65">MATRIX · TRICEPS PRESS</text>
  `,

  leg_extension: () => `
    <!-- Matrix Leg Extension -->
    <rect x="34" y="114" width="152" height="6" rx="3" fill="currentColor" opacity="0.22"/>
    <rect x="64" y="54" width="8" height="40" rx="4" fill="currentColor" opacity="0.35"/>
    <rect x="68" y="90" width="40" height="8" rx="4" fill="currentColor" opacity="0.35"/>
    <circle cx="80" cy="44" r="9" fill="currentColor" opacity="0.88"/>
    <path d="M80 54 L80 88 L106 90" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" opacity="0.85"/>
    <circle cx="96" cy="84" r="6.5" fill="var(--accent, #0f7a55)" class="bf-pulse"/>
    <g class="bf-anim-leg-ext">
      <line x1="106" y1="90" x2="144" y2="96" stroke="currentColor" stroke-width="7.5" stroke-linecap="round"/>
      <circle cx="140" cy="92" r="5.5" fill="var(--accent, #0f7a55)"/>
    </g>
    <path d="M132 108 A34 34 0 0 0 154 78" fill="none" stroke="var(--accent, #0f7a55)" stroke-width="2.5" stroke-linecap="round"/>
    <text x="16" y="20" font-size="10" font-weight="700" fill="currentColor" opacity="0.65">MATRIX · LEG EXTENSION</text>
  `,

  hip_abduction: () => `
    <!-- Vista frontal Matrix Hip Abduction -->
    <rect x="44" y="114" width="132" height="6" rx="3" fill="currentColor" opacity="0.22"/>
    <rect x="86" y="76" width="48" height="10" rx="4" fill="currentColor" opacity="0.32"/>
    <circle cx="110" cy="36" r="9" fill="currentColor" opacity="0.88"/>
    <path d="M110 46 L110 78" stroke="currentColor" stroke-width="10" stroke-linecap="round" opacity="0.85"/>
    <circle cx="94" cy="80" r="6" fill="var(--accent, #0f7a55)" class="bf-pulse"/>
    <circle cx="126" cy="80" r="6" fill="var(--accent, #0f7a55)" class="bf-pulse"/>
    <g class="bf-anim-abduct-l">
      <path d="M98 82 L82 108" stroke="currentColor" stroke-width="7.5" stroke-linecap="round"/>
      <rect x="74" y="92" width="7" height="14" rx="3" fill="var(--accent, #0f7a55)"/>
    </g>
    <g class="bf-anim-abduct-r">
      <path d="M122 82 L138 108" stroke="currentColor" stroke-width="7.5" stroke-linecap="round"/>
      <rect x="139" y="92" width="7" height="14" rx="3" fill="var(--accent, #0f7a55)"/>
    </g>
    <path d="M62 96 L46 96 M51 91 L46 96 L51 101 M158 96 L174 96 M169 91 L174 96 L169 101" fill="none" stroke="var(--accent, #0f7a55)" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="16" y="20" font-size="10" font-weight="700" fill="currentColor" opacity="0.65">MATRIX · HIP ABDUCTION</text>
  `,

  pec_fly: () => `
    <!-- Vista superior/frontal Matrix Pectoral Fly / Rear Delt -->
    <rect x="44" y="114" width="132" height="6" rx="3" fill="currentColor" opacity="0.22"/>
    <circle cx="110" cy="40" r="9" fill="currentColor" opacity="0.88"/>
    <path d="M110 50 L110 92" stroke="currentColor" stroke-width="10" stroke-linecap="round" opacity="0.85"/>
    <circle cx="110" cy="64" r="8" fill="var(--accent, #0f7a55)" class="bf-pulse"/>
    <g class="bf-anim-fly-l">
      <path d="M98 66 L64 66" stroke="currentColor" stroke-width="6.5" stroke-linecap="round"/>
      <line x1="64" y1="54" x2="64" y2="78" stroke="var(--accent, #0f7a55)" stroke-width="4.5" stroke-linecap="round"/>
    </g>
    <g class="bf-anim-fly-r">
      <path d="M122 66 L156 66" stroke="currentColor" stroke-width="6.5" stroke-linecap="round"/>
      <line x1="156" y1="54" x2="156" y2="78" stroke="var(--accent, #0f7a55)" stroke-width="4.5" stroke-linecap="round"/>
    </g>
    <text x="16" y="20" font-size="10" font-weight="700" fill="currentColor" opacity="0.65">MATRIX · PECTORAL FLY / REAR DELT</text>
  `,

  ab_crunch: () => `
    <!-- Matrix Abdominal Crunch -->
    <rect x="38" y="114" width="144" height="6" rx="3" fill="currentColor" opacity="0.22"/>
    <rect x="78" y="94" width="36" height="8" rx="4" fill="currentColor" opacity="0.35"/>
    <path d="M94 94 L118 98 L120 114" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" opacity="0.85"/>
    <g class="bf-anim-crunch">
      <path d="M94 94 L90 56" stroke="currentColor" stroke-width="9" stroke-linecap="round"/>
      <circle cx="90" cy="44" r="9" fill="currentColor" opacity="0.88"/>
      <path d="M90 60 L108 58 L108 46" fill="none" stroke="var(--accent, #0f7a55)" stroke-width="5" stroke-linecap="round"/>
      <circle cx="94" cy="76" r="7" fill="var(--accent, #0f7a55)" class="bf-pulse"/>
    </g>
    <path d="M124 44 A24 24 0 0 1 140 68" fill="none" stroke="var(--accent, #0f7a55)" stroke-width="2.5" stroke-linecap="round"/>
    <text x="16" y="20" font-size="10" font-weight="700" fill="currentColor" opacity="0.65">MATRIX · ABDOMINAL CRUNCH</text>
  `,

  farmers_walk: () => `
    <!-- Zona Verde: Suelo verde + Paseo del Granjero -->
    <rect x="18" y="108" width="184" height="12" rx="4" fill="var(--accent, #0f7a55)" opacity="0.24"/>
    <g class="bf-anim-walk-body">
      <circle cx="110" cy="34" r="9" fill="currentColor" opacity="0.9"/>
      <path d="M110 44 L110 82" stroke="currentColor" stroke-width="9" stroke-linecap="round"/>
      <circle cx="110" cy="64" r="6.5" fill="var(--accent, #0f7a55)" class="bf-pulse"/>
      <!-- Brazos con mancuernas pequeñas -->
      <line x1="100" y1="50" x2="94" y2="80" stroke="currentColor" stroke-width="5.5" stroke-linecap="round"/>
      <line x1="120" y1="50" x2="126" y2="80" stroke="currentColor" stroke-width="5.5" stroke-linecap="round"/>
      <rect x="86" y="78" width="16" height="7" rx="3" fill="var(--amber, #d97706)"/>
      <rect x="118" y="78" width="16" height="7" rx="3" fill="var(--amber, #d97706)"/>
    </g>
    <g class="bf-anim-walk-l"><line x1="110" y1="84" x2="104" y2="108" stroke="currentColor" stroke-width="7" stroke-linecap="round"/></g>
    <g class="bf-anim-walk-r"><line x1="110" y1="84" x2="116" y2="108" stroke="currentColor" stroke-width="7" stroke-linecap="round"/></g>
    <path d="M148 48 L178 48 M172 43 L178 48 L172 53" fill="none" stroke="var(--accent, #0f7a55)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="16" y="20" font-size="10" font-weight="700" fill="var(--accent, #0f7a55)">ZONA VERDE · PASEO DEL GRANJERO</text>
  `,

  glute_bridge: () => `
    <!-- Zona Verde: Esterilla + Puente de Glúteo -->
    <rect x="18" y="108" width="184" height="12" rx="4" fill="var(--accent, #0f7a55)" opacity="0.22"/>
    <rect x="34" y="103" width="146" height="6" rx="3" fill="var(--accent, #0f7a55)" opacity="0.55"/>
    <circle cx="52" cy="96" r="8" fill="currentColor" opacity="0.9"/>
    <g class="bf-anim-bridge">
      <path d="M64 100 L112 98 L138 74 L148 102" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="110" cy="94" r="7.5" fill="var(--accent, #0f7a55)" class="bf-pulse"/>
    </g>
    <path d="M112 68 L112 44 M107 50 L112 44 L117 50" fill="none" stroke="var(--accent, #0f7a55)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="16" y="20" font-size="10" font-weight="700" fill="var(--accent, #0f7a55)">ZONA VERDE · PUENTE DE GLÚTEO</text>
  `,

  goblet_box_squat: () => `
    <!-- Zona Verde: Sentadilla a cajón con mancuerna al pecho -->
    <rect x="18" y="108" width="184" height="12" rx="4" fill="var(--accent, #0f7a55)" opacity="0.22"/>
    <rect x="52" y="80" width="32" height="28" rx="4" fill="currentColor" opacity="0.26"/>
    <g class="bf-anim-squat">
      <circle cx="106" cy="36" r="8.5" fill="currentColor" opacity="0.9"/>
      <path d="M106 46 L100 78 L118 88 L118 108" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
      <line x1="104" y1="54" x2="122" y2="58" stroke="currentColor" stroke-width="5.5" stroke-linecap="round"/>
      <rect x="120" y="52" width="10" height="14" rx="3" fill="var(--amber, #d97706)"/>
      <circle cx="104" cy="80" r="6.5" fill="var(--accent, #0f7a55)" class="bf-pulse"/>
    </g>
    <path d="M154 46 L154 78 M149 72 L154 78 L159 72" fill="none" stroke="var(--accent, #0f7a55)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="16" y="20" font-size="10" font-weight="700" fill="var(--accent, #0f7a55)">ZONA VERDE · SENTADILLA A CAJÓN</text>
  `,

  bird_dog: () => `
    <!-- Zona Verde: Bird-Dog en esterilla -->
    <rect x="18" y="108" width="184" height="12" rx="4" fill="var(--accent, #0f7a55)" opacity="0.22"/>
    <rect x="36" y="103" width="144" height="6" rx="3" fill="var(--accent, #0f7a55)" opacity="0.55"/>
    <circle cx="140" cy="68" r="8" fill="currentColor" opacity="0.9"/>
    <path d="M86 78 L128 76" stroke="currentColor" stroke-width="9" stroke-linecap="round"/>
    <line x1="126" y1="78" x2="126" y2="104" stroke="currentColor" stroke-width="6" stroke-linecap="round" opacity="0.5"/>
    <line x1="88" y1="78" x2="88" y2="104" stroke="currentColor" stroke-width="6.5" stroke-linecap="round" opacity="0.5"/>
    <circle cx="108" cy="77" r="6.5" fill="var(--accent, #0f7a55)" class="bf-pulse"/>
    <g class="bf-anim-bd-arm">
      <line x1="128" y1="76" x2="168" y2="74" stroke="var(--accent, #0f7a55)" stroke-width="6" stroke-linecap="round"/>
    </g>
    <g class="bf-anim-bd-leg">
      <line x1="86" y1="78" x2="46" y2="76" stroke="var(--accent, #0f7a55)" stroke-width="6.5" stroke-linecap="round"/>
    </g>
    <text x="16" y="20" font-size="10" font-weight="700" fill="var(--accent, #0f7a55)">ZONA VERDE · BIRD-DOG (CORE)</text>
  `,

  elliptical: () => `
    <!-- Elíptica Matrix + Podcast -->
    <rect x="30" y="114" width="160" height="6" rx="3" fill="currentColor" opacity="0.22"/>
    <circle cx="62" cy="100" r="14" fill="none" stroke="currentColor" stroke-width="4" opacity="0.35"/>
    <line x1="146" y1="114" x2="138" y2="48" stroke="currentColor" stroke-width="5" stroke-linecap="round" opacity="0.35"/>
    <circle cx="108" cy="36" r="9" fill="currentColor" opacity="0.9"/>
    <!-- Auriculares podcast -->
    <path d="M98 35 A10 10 0 0 1 118 35" fill="none" stroke="var(--amber, #d97706)" stroke-width="3"/>
    <path d="M108 46 L108 82" stroke="currentColor" stroke-width="9" stroke-linecap="round"/>
    <g class="bf-anim-ellip-l">
      <line x1="108" y1="82" x2="94" y2="108" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>
      <line x1="108" y1="54" x2="132" y2="62" stroke="var(--accent, #0f7a55)" stroke-width="5.5" stroke-linecap="round"/>
    </g>
    <g class="bf-anim-ellip-r">
      <line x1="108" y1="82" x2="122" y2="108" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>
      <line x1="108" y1="54" x2="124" y2="68" stroke="currentColor" stroke-width="5" stroke-linecap="round" opacity="0.6"/>
    </g>
    <text x="16" y="20" font-size="10" font-weight="700" fill="var(--amber, #d97706)">ELÍPTICA ZONA 2 + PODCAST</text>
  `
};

export function getExerciseAnimationSVG(key, label = '') {
  const sceneFn = SCENES[key] || SCENES.chest_press;
  return `
    <svg class="exercise-anim-svg" viewBox="0 0 220 126" role="img" aria-label="Animación de ${label || key}" xmlns="http://www.w3.org/2000/svg">
      ${ANIM_STYLE_TAG}
      ${sceneFn()}
    </svg>
  `;
}
