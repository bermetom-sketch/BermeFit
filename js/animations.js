// BermeFit 2.1 — Reproductor realista tipo GIF (fotos 3D de máquinas Matrix + Zona Verde en WebP)
// con transición fluida a 60fps entre Posición Inicial y Movimiento + modo "2 pasos lado a lado"

export const PHOTO_EXERCISES = new Set([
  'ab_crunch',
  'biceps_curl',
  'bird_dog',
  'chest_press',
  'elliptical',
  'farmers_walk',
  'glute_bridge',
  'goblet_box_squat',
  'hip_abduction',
  'lat_pulldown',
  'leg_extension',
  'leg_press',
  'pec_fly',
  'rear_delt',
  'seated_leg_curl',
  'seated_row',
  'shoulder_press',
  'triceps_press'
]);

const FALLBACK_SVG_STYLE = `
  <style>
    .bf-anim-bd-arm { transform-origin: 128px 78px; animation: bfBdArm 2.6s ease-in-out infinite; }
    .bf-anim-bd-leg { transform-origin: 86px 78px; animation: bfBdLeg 2.6s ease-in-out infinite; }
    .bf-anim-ellip-l { transform-origin: 108px 82px; animation: bfEllipL 1.6s ease-in-out infinite; }
    .bf-anim-ellip-r { transform-origin: 108px 82px; animation: bfEllipR 1.6s ease-in-out infinite; }
    .bf-pulse { animation: bfPulse 2.4s ease-in-out infinite; }
    @keyframes bfBdArm { 0%,100% { transform: rotate(55deg); } 50% { transform: rotate(-6deg); } }
    @keyframes bfBdLeg { 0%,100% { transform: rotate(-55deg); } 50% { transform: rotate(6deg); } }
    @keyframes bfEllipL { 0%,100% { transform: rotate(20deg); } 50% { transform: rotate(-20deg); } }
    @keyframes bfEllipR { 0%,100% { transform: rotate(-20deg); } 50% { transform: rotate(20deg); } }
    @keyframes bfPulse { 0%,100% { opacity: 0.35; } 50% { opacity: 0.95; } }
  </style>
`;

function getFallbackSvg(key, label) {
  if (key === 'bird_dog') {
    return `
      <svg class="exercise-anim-svg" viewBox="0 0 220 140" role="img" aria-label="Animación de ${label}">
        ${FALLBACK_SVG_STYLE}
        <rect x="0" y="106" width="220" height="34" fill="#2e6f40" opacity="0.22"/>
        <rect x="26" y="104" width="168" height="9" rx="4" fill="#1e293b" opacity="0.72"/>
        <circle cx="144" cy="66" r="9.5" fill="currentColor" opacity="0.9"/>
        <path d="M84 78 L130 76" stroke="currentColor" stroke-width="11" stroke-linecap="round"/>
        <line x1="128" y1="78" x2="128" y2="105" stroke="currentColor" stroke-width="7" stroke-linecap="round" opacity="0.55"/>
        <line x1="88" y1="78" x2="88" y2="105" stroke="currentColor" stroke-width="7.5" stroke-linecap="round" opacity="0.55"/>
        <ellipse cx="108" cy="77" rx="14" ry="8" fill="var(--accent, #0f7a55)" class="bf-pulse"/>
        <g class="bf-anim-bd-arm"><line x1="130" y1="76" x2="174" y2="73" stroke="var(--accent, #0f7a55)" stroke-width="7" stroke-linecap="round"/></g>
        <g class="bf-anim-bd-leg"><line x1="84" y1="78" x2="40" y2="75" stroke="var(--accent, #0f7a55)" stroke-width="7.5" stroke-linecap="round"/></g>
        <text x="12" y="20" font-size="10.5" font-weight="700" fill="var(--accent, #0f7a55)">ZONA VERDE · BIRD-DOG EN ESTERILLA</text>
      </svg>
    `;
  }
  return `
    <svg class="exercise-anim-svg" viewBox="0 0 220 140" role="img" aria-label="Animación de ${label}">
      ${FALLBACK_SVG_STYLE}
      <rect x="26" y="118" width="168" height="7" rx="3.5" fill="currentColor" opacity="0.24"/>
      <circle cx="62" cy="102" r="16" fill="none" stroke="currentColor" stroke-width="5" opacity="0.35"/>
      <line x1="150" y1="118" x2="140" y2="44" stroke="currentColor" stroke-width="6" stroke-linecap="round" opacity="0.35"/>
      <circle cx="108" cy="36" r="10" fill="currentColor" opacity="0.9"/>
      <path d="M97 35 A11 11 0 0 1 119 35" fill="none" stroke="var(--amber, #d97706)" stroke-width="3.2"/>
      <path d="M108 48 L108 84" stroke="currentColor" stroke-width="11" stroke-linecap="round"/>
      <g class="bf-anim-ellip-l">
        <line x1="108" y1="84" x2="92" y2="112" stroke="currentColor" stroke-width="8" stroke-linecap="round"/>
        <line x1="108" y1="56" x2="134" y2="64" stroke="var(--accent, #0f7a55)" stroke-width="6" stroke-linecap="round"/>
      </g>
      <g class="bf-anim-ellip-r">
        <line x1="108" y1="84" x2="124" y2="112" stroke="currentColor" stroke-width="8" stroke-linecap="round"/>
        <line x1="108" y1="56" x2="126" y2="70" stroke="currentColor" stroke-width="5.5" stroke-linecap="round" opacity="0.55"/>
      </g>
      <text x="12" y="20" font-size="10.5" font-weight="700" fill="var(--amber, #d97706)">ELÍPTICA MATRIX · ZONA 2 + PODCAST</text>
    </svg>
  `;
}

/**
 * Devuelve un visor realista tipo GIF animado (con transición suave entre Inicio y Movimiento)
 * y un botón para alternar a vista "2 pasos" lado a lado.
 */
export function getExerciseAnimationSVG(key, label = '') {
  if (!PHOTO_EXERCISES.has(key)) {
    return getFallbackSvg(key, label);
  }
  const src1 = `./assets/exercises/${key}_1.webp`;
  const src2 = `./assets/exercises/${key}_2.webp`;
  const isMirroredWalk = key === 'farmers_walk';
  const step1Label = key === 'elliptical' ? '1 · Zancada A' : '1 · Inicio';
  const step2Label = key === 'elliptical' ? '2 · Zancada B' : '2 · Movimiento';
  const split2Label = key === 'elliptical' ? '2 · Zancada B' : '2 · Final';
  return `
    <div class="real-gif-wrap" data-gif-wrap>
      <div class="real-gif-stage">
        <img src="${src1}" alt="${label} — ${step1Label}" class="gif-frame gif-frame-1" decoding="async" />
        <img src="${src2}" alt="${label} — ${step2Label}" class="gif-frame gif-frame-2 ${isMirroredWalk ? 'gif-mirror' : ''}" decoding="async" />
        <span class="gif-phase-badge gif-phase-1">${step1Label}</span>
        <span class="gif-phase-badge gif-phase-2">${step2Label}</span>
      </div>
      <div class="real-gif-split">
        <figure class="gif-split-item">
          <img src="${src1}" alt="${label} inicio" decoding="async" />
          <figcaption>${step1Label}</figcaption>
        </figure>
        <figure class="gif-split-item">
          <img src="${src2}" alt="${label} movimiento" class="${isMirroredWalk ? 'gif-mirror' : ''}" decoding="async" />
          <figcaption>${split2Label}</figcaption>
        </figure>
      </div>
      <button type="button" class="gif-mode-btn" data-toggle-gif-mode>Ver 2 pasos</button>
    </div>
  `;
}
