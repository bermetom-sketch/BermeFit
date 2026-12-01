// BermeFit — Importadores reales de CSV para Samsung Health (Galaxy Watch Ultra)
// y Zepp Life / Mi Fitness / openScale (Xiaomi Scale 2), más respaldo JSON completo.

function splitCsvLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if ((ch === ',' || ch === ';') && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function normalizeDate(val) {
  if (!val) return null;
  const s = String(val).trim();
  // Epoch milliseconds (Samsung Health usa day_time en ms frecuentemente)
  if (/^\d{12,14}$/.test(s)) {
    const d = new Date(Number(s));
    if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  }
  // Epoch seconds
  if (/^\d{10}$/.test(s)) {
    const d = new Date(Number(s) * 1000);
    if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  }
  // YYYY-MM-DD...
  const isoMatch = s.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`;
  }
  // DD/MM/YYYY
  const esMatch = s.match(/(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (esMatch) {
    return `${esMatch[3]}-${esMatch[2].padStart(2, '0')}-${esMatch[1].padStart(2, '0')}`;
  }
  return null;
}

function parseTable(text) {
  const rawLines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (rawLines.length < 2) return { headers: [], rows: [], metaLine: '' };

  let headerIdx = 0;
  let metaLine = '';
  // Los CSV oficiales de Samsung Health incluyen una fila 0 de metadatos tipo: com.samsung.shealth...,1,2
  const firstCols = splitCsvLine(rawLines[0]);
  if (
    firstCols[0].startsWith('com.samsung.') ||
    (firstCols.length <= 4 && rawLines.length >= 3 && splitCsvLine(rawLines[1]).length > firstCols.length)
  ) {
    metaLine = rawLines[0];
    headerIdx = 1;
  }

  const headers = splitCsvLine(rawLines[headerIdx]).map((h) =>
    h.toLowerCase().replace(/^com\.samsung\.(s?health|health)\.[a-z0-9_]+\./, '').trim()
  );

  const rows = [];
  for (let i = headerIdx + 1; i < rawLines.length; i++) {
    const cols = splitCsvLine(rawLines[i]);
    if (cols.length < 2) continue;
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = cols[idx] ?? '';
    });
    rows.push(obj);
  }
  return { headers, rows, metaLine };
}

function findValue(row, candidates) {
  for (const key of candidates) {
    if (row[key] !== undefined && row[key] !== '') return row[key];
    // búsqueda parcial por sufijo
    const matchKey = Object.keys(row).find((k) => k.endsWith('.' + key) || k === key);
    if (matchKey && row[matchKey] !== '') return row[matchKey];
  }
  return null;
}

/**
 * Parsea CSV exportados desde Samsung Health, Health Connect, Zepp Life u openScale
 */
export function parseHealthCsvFile(fileName, text) {
  const lowerName = (fileName || '').toLowerCase();
  const { headers, rows, metaLine } = parseTable(text);
  const metaLower = metaLine.toLowerCase();

  const result = {
    type: 'unknown',
    measurements: [],
    dailyActivity: [],
    watchWorkouts: [],
    summary: ''
  };

  if (!rows.length) {
    result.summary = 'El archivo CSV no contiene filas válidas.';
    return result;
  }

  const hasCol = (name) => headers.some((h) => h === name || h.endsWith('.' + name) || h.includes(name));

  // 1. Pasos / Actividad diaria (Samsung Health pedometer_day_summary / step_daily_trend / Health Connect)
  if (
    lowerName.includes('pedometer') ||
    lowerName.includes('step') ||
    metaLower.includes('pedometer') ||
    metaLower.includes('step_daily') ||
    hasCol('step_count') ||
    hasCol('steps')
  ) {
    result.type = 'activity';
    const byDate = new Map();
    for (const row of rows) {
      const date = normalizeDate(findValue(row, ['day_time', 'date', 'start_time', 'create_time', 'update_time', 'time']));
      const steps = Number(findValue(row, ['step_count', 'steps', 'count']) || 0);
      const calories = Math.round(Number(findValue(row, ['calorie', 'calories', 'active_calories']) || 0));
      const distanceM = Number(findValue(row, ['distance']) || 0);
      if (!date || steps <= 0) continue;
      // Samsung Health puede tener varias filas por deviceuuid; conservamos la de mayor conteo consolidado del día
      const existing = byDate.get(date);
      if (!existing || steps > existing.steps) {
        byDate.set(date, {
          date,
          steps: Math.round(steps),
          calories,
          distanceKm: Number((distanceM > 100 ? distanceM / 1000 : distanceM).toFixed(2)),
          source: 'Samsung Health'
        });
      }
    }
    result.dailyActivity = Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
    result.summary = `Importados ${result.dailyActivity.length} días de pasos y actividad desde ${fileName}.`;
    return result;
  }

  // 2. Peso y Composición Corporal (Xiaomi Zepp Life / openScale / Samsung Health weight & body_composition)
  if (
    lowerName.includes('weight') ||
    lowerName.includes('body') ||
    lowerName.includes('scale') ||
    lowerName.includes('zepp') ||
    metaLower.includes('weight') ||
    metaLower.includes('body_composition') ||
    hasCol('weight') ||
    hasCol('peso')
  ) {
    result.type = 'measurements';
    const source = lowerName.includes('samsung') || metaLower.includes('samsung')
      ? 'Galaxy Watch Ultra / Samsung Health'
      : 'Xiaomi Scale 2 (CSV)';

    for (const row of rows) {
      const date = normalizeDate(findValue(row, ['start_time', 'create_time', 'date', 'time', 'datetime', 'fecha']));
      const weightKg = Number(String(findValue(row, ['weight', 'weight_kg', 'peso']) || '').replace(',', '.'));
      if (!date || !weightKg || weightKg < 30 || weightKg > 300) continue;

      const fatRaw = findValue(row, ['body_fat', 'body_fat_percentage', 'fat_rate', 'fat', 'grasa']);
      const muscleRaw = findValue(row, ['skeletal_muscle_mass', 'muscle_mass', 'muscle', 'musculo', 'muscle_rate']);
      const waterRaw = findValue(row, ['total_body_water', 'water_rate', 'water', 'agua']);
      const boneRaw = findValue(row, ['bone_mass', 'bone', 'hueso']);
      const visceralRaw = findValue(row, ['visceral_fat', 'visceral']);

      const bodyFatPct = fatRaw ? Number(String(fatRaw).replace(',', '.')) : null;
      let muscleMassKg = muscleRaw ? Number(String(muscleRaw).replace(',', '.')) : null;
      // Si viene como porcentaje de músculo en vez de kg, convertirlo si es < 60 y existe peso
      if (muscleMassKg && lowerName.includes('rate') && muscleMassKg < 60) {
        muscleMassKg = Number(((weightKg * muscleMassKg) / 100).toFixed(1));
      }

      result.measurements.push({
        id: `csv-${date}-${Math.round(weightKg * 10)}`,
        date,
        weightKg: Number(weightKg.toFixed(2)),
        bodyFatPct: bodyFatPct ? Number(bodyFatPct.toFixed(1)) : null,
        muscleMassKg: muscleMassKg ? Number(muscleMassKg.toFixed(1)) : null,
        boneMassKg: boneRaw ? Number(Number(String(boneRaw).replace(',', '.')).toFixed(1)) : null,
        waterPct: waterRaw ? Number(Number(String(waterRaw).replace(',', '.')).toFixed(1)) : null,
        visceralFat: visceralRaw ? Math.round(Number(String(visceralRaw).replace(',', '.'))) : null,
        impedance: null,
        waistCm: null,
        source
      });
    }
    result.summary = `Importados ${result.measurements.length} registros corporales desde ${fileName}.`;
    return result;
  }

  // 3. Ejercicios de Samsung Health (com.samsung.shealth.exercise)
  if (
    lowerName.includes('exercise') ||
    metaLower.includes('exercise') ||
    hasCol('exercise_type') ||
    hasCol('mean_heart_rate')
  ) {
    result.type = 'watchWorkouts';
    for (const row of rows) {
      const date = normalizeDate(findValue(row, ['start_time', 'create_time', 'date']));
      if (!date) continue;
      const durMs = Number(findValue(row, ['duration', 'active_time']) || 0);
      const durationMin = durMs > 1000 ? Math.round(durMs / 60000) : Math.round(durMs);
      const calories = Math.round(Number(findValue(row, ['calorie', 'calories']) || 0));
      const avgHr = Math.round(Number(findValue(row, ['mean_heart_rate', 'heart_rate']) || 0));
      const maxHr = Math.round(Number(findValue(row, ['max_heart_rate']) || 0));
      result.watchWorkouts.push({
        id: `sh-ex-${date}-${calories}-${durationMin}`,
        date,
        title: findValue(row, ['custom_title', 'exercise_type', 'title']) || 'Entrenamiento Galaxy Watch Ultra',
        durationMin: durationMin || 45,
        calories,
        avgHr: avgHr || null,
        maxHr: maxHr || null,
        source: 'Galaxy Watch Ultra'
      });
    }
    result.summary = `Importados ${result.watchWorkouts.length} entrenamientos de reloj desde ${fileName}.`;
    return result;
  }

  result.summary = `Formato no reconocido en ${fileName}. Usa archivos CSV de Samsung Health (pedometer, exercise, weight, body_composition) o Zepp Life.`;
  return result;
}

/**
 * Muestra realista para que el usuario pruebe la visualización de Samsung Health + Xiaomi Scale 2
 */
export function getDemoSamsungAndScaleBundle() {
  const daysAgo = (n) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return d.toISOString().slice(0, 10);
  };

  return {
    dailyActivity: [
      { date: daysAgo(6), steps: 7820, calories: 390, distanceKm: 5.9, source: 'Galaxy Watch Ultra (Demo)' },
      { date: daysAgo(5), steps: 9410, calories: 510, distanceKm: 7.2, source: 'Galaxy Watch Ultra (Demo)' },
      { date: daysAgo(4), steps: 8650, calories: 445, distanceKm: 6.5, source: 'Galaxy Watch Ultra (Demo)' },
      { date: daysAgo(3), steps: 10240, calories: 590, distanceKm: 7.9, source: 'Galaxy Watch Ultra (Demo)' },
      { date: daysAgo(2), steps: 6940, calories: 340, distanceKm: 5.2, source: 'Galaxy Watch Ultra (Demo)' },
      { date: daysAgo(1), steps: 9120, calories: 495, distanceKm: 7.0, source: 'Galaxy Watch Ultra (Demo)' },
      { date: daysAgo(0), steps: 8890, calories: 475, distanceKm: 6.8, source: 'Galaxy Watch Ultra (Demo)' }
    ],
    watchWorkouts: [
      { id: 'demo-gw-1', date: daysAgo(4), title: 'Entrenamiento de fuerza · Galaxy Watch Ultra', durationMin: 56, calories: 430, avgHr: 124, maxHr: 151, source: 'Galaxy Watch Ultra (Demo)' },
      { id: 'demo-gw-2', date: daysAgo(2), title: 'Cinta inclinada Zona 2 · Galaxy Watch Ultra', durationMin: 35, calories: 385, avgHr: 132, maxHr: 140, source: 'Galaxy Watch Ultra (Demo)' }
    ],
    measurements: [
      { id: 'demo-sc-1', date: daysAgo(21), weightKg: 137.4, bodyFatPct: 36.2, muscleMassKg: 82.4, boneMassKg: 4.9, waterPct: 46.5, visceralFat: 16, impedance: 476, waistCm: 124, source: 'Xiaomi Scale 2 (Demo)' },
      { id: 'demo-sc-2', date: daysAgo(14), weightKg: 136.5, bodyFatPct: 35.8, muscleMassKg: 82.5, boneMassKg: 4.9, waterPct: 46.8, visceralFat: 16, impedance: 472, waistCm: 123, source: 'Xiaomi Scale 2 (Demo)' },
      { id: 'demo-sc-3', date: daysAgo(7), weightKg: 135.7, bodyFatPct: 35.4, muscleMassKg: 82.7, boneMassKg: 4.9, waterPct: 47.1, visceralFat: 15, impedance: 468, waistCm: 122, source: 'Xiaomi Scale 2 (Demo)' },
      { id: 'demo-sc-4', date: daysAgo(0), weightKg: 135.0, bodyFatPct: 35.0, muscleMassKg: 82.9, boneMassKg: 4.9, waterPct: 47.4, visceralFat: 15, impedance: 464, waistCm: 121.5, source: 'Xiaomi Scale 2 (Demo)' }
    ]
  };
}
