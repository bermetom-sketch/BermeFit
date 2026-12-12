// BermeFit — Gráficas Canvas nítidas (HiDPI) adaptables a tema claro/oscuro

function setupCanvas(canvas) {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(260, rect.width || canvas.parentElement?.clientWidth || 600);
  const height = Number(canvas.dataset.height) || 240;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  return { ctx, width, height };
}

function getThemeColors() {
  const cs = getComputedStyle(document.documentElement);
  const get = (name, fallback) => cs.getPropertyValue(name).trim() || fallback;
  return {
    text: get('--text', '#141917'),
    muted: get('--text-muted', '#5b6661'),
    grid: get('--border', '#e2e6e3'),
    primary: get('--accent', '#0f8a5f'),
    secondary: get('--amber', '#d97706'),
    blue: get('--info', '#2563eb'),
    surface: get('--surface', '#ffffff')
  };
}

/**
 * Gráfica de Recomposición: Peso Total (kg) vs Masa Muscular (kg)
 */
export function renderRecompChart(canvas, measurements) {
  if (!canvas) return;
  const { ctx, width, height } = setupCanvas(canvas);
  const colors = getThemeColors();
  ctx.clearRect(0, 0, width, height);

  const sorted = [...(measurements || [])]
    .filter((m) => m.weightKg > 0)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-60);

  if (sorted.length === 0) {
    ctx.fillStyle = colors.muted;
    ctx.font = '13px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Registra pesajes o conecta tu Xiaomi Scale 2 para ver tu evolución.', width / 2, height / 2);
    return;
  }

  const pad = { top: 28, right: 54, bottom: 32, left: 48 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const weights = sorted.map((d) => d.weightKg);
  const muscles = sorted.map((d) => d.muscleMassKg).filter((v) => v != null && v > 0);

  const wMin = Math.floor(Math.min(...weights) - 1.5);
  const wMax = Math.ceil(Math.max(...weights) + 1.5);
  const mMin = muscles.length ? Math.floor(Math.min(...muscles) - 1.5) : 70;
  const mMax = muscles.length ? Math.ceil(Math.max(...muscles) + 1.5) : 95;

  const xAt = (i) => sorted.length === 1 ? pad.left + plotW / 2 : pad.left + (i / (sorted.length - 1)) * plotW;
  const yWeight = (w) => pad.top + plotH - ((w - wMin) / Math.max(1, wMax - wMin)) * plotH;
  const yMuscle = (m) => pad.top + plotH - ((m - mMin) / Math.max(1, mMax - mMin)) * plotH;

  // Líneas horizontales guía
  ctx.strokeStyle = colors.grid;
  ctx.lineWidth = 1;
  ctx.font = '11px Inter, system-ui, sans-serif';
  for (let i = 0; i <= 4; i++) {
    const y = pad.top + (plotH / 4) * i;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(width - pad.right, y);
    ctx.stroke();

    const wVal = (wMax - ((wMax - wMin) / 4) * i).toFixed(1);
    ctx.fillStyle = colors.muted;
    ctx.textAlign = 'right';
    ctx.fillText(`${wVal}`, pad.left - 8, y + 4);

    if (muscles.length) {
      const mVal = (mMax - ((mMax - mMin) / 4) * i).toFixed(1);
      ctx.fillStyle = colors.primary;
      ctx.textAlign = 'left';
      ctx.fillText(`${mVal}`, width - pad.right + 8, y + 4);
    }
  }

  // Etiquetas eje X (YY-MM si hay varios años, MM-DD en el mismo año)
  ctx.fillStyle = colors.muted;
  ctx.textAlign = 'center';
  const multiYear = sorted.length > 1 && sorted[0].date.slice(0, 4) !== sorted[sorted.length - 1].date.slice(0, 4);
  const step = Math.max(1, Math.ceil(sorted.length / 6));
  const dotRadius = sorted.length > 24 ? 2.6 : 4;
  sorted.forEach((d, i) => {
    if (i % step === 0 || i === sorted.length - 1) {
      const label = multiYear ? d.date.slice(2, 7) : d.date.slice(5);
      ctx.fillText(label, xAt(i), height - 10);
    }
  });

  // Serie 1: Peso total (ámbar / línea principal)
  ctx.strokeStyle = colors.secondary;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  sorted.forEach((d, i) => {
    const x = xAt(i);
    const y = yWeight(d.weightKg);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  sorted.forEach((d, i) => {
    ctx.fillStyle = colors.surface;
    ctx.strokeStyle = colors.secondary;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(xAt(i), yWeight(d.weightKg), dotRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // Serie 2: Masa Muscular (verde esmeralda)
  if (muscles.length) {
    ctx.strokeStyle = colors.primary;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    let started = false;
    sorted.forEach((d, i) => {
      if (!d.muscleMassKg) return;
      const x = xAt(i);
      const y = yMuscle(d.muscleMassKg);
      if (!started) {
        ctx.moveTo(x, y);
        started = true;
      } else {
        ctx.lineTo(x, y);
      }
    });
    ctx.stroke();

    sorted.forEach((d, i) => {
      if (!d.muscleMassKg) return;
      ctx.fillStyle = colors.surface;
      ctx.strokeStyle = colors.primary;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(xAt(i), yMuscle(d.muscleMassKg), dotRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  }

  // Leyenda superior limpia
  ctx.font = '600 11px Inter, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = colors.secondary;
  ctx.fillText('● Peso total (kg · eje izq.)', pad.left, 14);
  if (muscles.length) {
    ctx.fillStyle = colors.primary;
    ctx.textAlign = 'right';
    ctx.fillText('● Masa muscular (kg · eje der.)', width - pad.right, 14);
  }
}

/**
 * Gráfica de Pasos Diarios (Galaxy Watch Ultra / Samsung Health)
 */
export function renderActivityChart(canvas, dailyActivity, goalSteps = 8500) {
  if (!canvas) return;
  const { ctx, width, height } = setupCanvas(canvas);
  const colors = getThemeColors();
  ctx.clearRect(0, 0, width, height);

  const items = [...(dailyActivity || [])]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-14);

  if (items.length === 0) {
    ctx.fillStyle = colors.muted;
    ctx.font = '13px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Importa un CSV de Samsung Health o carga la muestra para ver tus pasos.', width / 2, height / 2);
    return;
  }

  const pad = { top: 24, right: 16, bottom: 30, left: 46 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxSteps = Math.max(goalSteps * 1.15, ...items.map((d) => d.steps));
  const yAt = (val) => pad.top + plotH - (val / maxSteps) * plotH;

  // Línea de objetivo
  const goalY = yAt(goalSteps);
  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = colors.primary;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad.left, goalY);
  ctx.lineTo(width - pad.right, goalY);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = colors.primary;
  ctx.font = '600 11px Inter, system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Meta ${goalSteps.toLocaleString('es-ES')}`, width - pad.right, goalY - 6);

  const slotW = plotW / items.length;
  const barW = Math.min(34, slotW * 0.56);

  items.forEach((d, i) => {
    const x = pad.left + slotW * i + (slotW - barW) / 2;
    const y = yAt(d.steps);
    const barH = Math.max(2, pad.top + plotH - y);
    const reached = d.steps >= goalSteps;

    ctx.fillStyle = reached ? colors.primary : colors.blue;
    ctx.globalAlpha = reached ? 0.9 : 0.65;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x, y, barW, barH, [5, 5, 0, 0]) : ctx.rect(x, y, barW, barH);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.fillStyle = colors.muted;
    ctx.font = '11px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(d.date.slice(5), x + barW / 2, height - 10);
  });

  // Etiquetas eje Y
  ctx.fillStyle = colors.muted;
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(maxSteps / 1000)}k`, pad.left - 8, pad.top + 8);
  ctx.fillText('0', pad.left - 8, pad.top + plotH + 4);
}
