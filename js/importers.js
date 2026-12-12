// BermeFit 2.1 — Importadores reales de CSV para Samsung Health (Galaxy Watch Ultra),
// Health Connect -> Google Sheets (sincronización en 1 clic) y Zepp Life / Xiaomi Scale 2.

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

// Mapa oficial de códigos predefinidos de Samsung Health (exercise_type -> nombre legible en español)
export const SAMSUNG_EXERCISE_TYPE_NAMES = {
  0: 'Otro entrenamiento',
  1001: 'Caminata',
  1002: 'Carrera',
  1003: 'Caminata rápida',
  1004: 'Trote',
  2001: 'Béisbol',
  3001: 'Baloncesto',
  4001: 'Fútbol',
  6002: 'Tenis',
  6003: 'Bádminton',
  6004: 'Tenis de mesa',
  6006: 'Pádel / Squash',
  7001: 'Golf',
  9002: 'Pilates',
  9003: 'Yoga',
  9004: 'Estiramientos',
  10001: 'Aeróbic',
  10002: 'Calistenia',
  10004: 'Flexiones',
  10005: 'Dominadas',
  10006: 'Abdominales',
  10007: 'Entrenamiento en circuito',
  10008: 'Escaladores',
  10009: 'Jumping Jacks',
  10010: 'Burpees',
  10011: 'Press de banca',
  10012: 'Sentadillas',
  10013: 'Zancadas',
  10014: 'Prensa de piernas',
  10015: 'Extensión de piernas',
  10016: 'Curl femoral',
  10017: 'Press de hombros',
  10018: 'Remo con mancuernas',
  10019: 'Jalón al pecho',
  10020: 'Peso muerto',
  10021: 'Elevaciones frontales',
  10022: 'Elevaciones laterales',
  10023: 'Crunch abdominal',
  10024: 'Elevación de piernas',
  10025: 'Plancha',
  10026: 'Curl de bíceps',
  11007: 'Ciclismo',
  13001: 'Senderismo',
  13004: 'Bici de montaña',
  14001: 'Natación',
  14002: 'Aquagym',
  15001: 'Step / Escalera',
  15002: 'Máquina de pesas',
  15003: 'Bici estática',
  15004: 'Remo indoor',
  15005: 'Cinta de correr',
  15006: 'Elíptica'
};

// Códigos de Samsung Health que representan sesiones de gimnasio / entrenamiento estructurado
const GYM_EXERCISE_CODES = new Set([
  10001, 10002, 10004, 10005, 10006, 10007, 10008, 10009, 10010,
  10011, 10012, 10013, 10014, 10015, 10016, 10017, 10018, 10019,
  10020, 10021, 10022, 10023, 10024, 10025, 10026,
  15001, 15002, 15003, 15004, 15005, 15006
]);

export function resolveSamsungExerciseTitle(rawTitle, rawTypeCode) {
  const cleanTitle = String(rawTitle || '').trim();
  const codeStr = String(rawTypeCode ?? '').trim();
  const codeNum = /^\d+$/.test(codeStr) ? Number(codeStr) : (/^\d+$/.test(cleanTitle) ? Number(cleanTitle) : null);

  if (cleanTitle && !/^\d+$/.test(cleanTitle)) {
    return {
      title: cleanTitle,
      exerciseCode: codeNum,
      isGymSession: codeNum !== null ? GYM_EXERCISE_CODES.has(codeNum) : /circuito|circuit|gym|vivagym|fuerza|strength|elipt|elípt|pesas|weight|machine/i.test(cleanTitle)
    };
  }
  if (codeNum !== null) {
    const mapped = SAMSUNG_EXERCISE_TYPE_NAMES[codeNum] || `Entreno Samsung (${codeNum})`;
    return {
      title: mapped,
      exerciseCode: codeNum,
      isGymSession: GYM_EXERCISE_CODES.has(codeNum)
    };
  }
  return { title: 'Entreno Galaxy Watch Ultra', exerciseCode: null, isGymSession: false };
}

function parseUtcOffsetMinutes(offsetStr) {
  if (!offsetStr) return null;
  const m = String(offsetStr).trim().match(/([+-])(\d{2}):?(\d{2})/);
  if (!m) return null;
  const sign = m[1] === '-' ? -1 : 1;
  return sign * (Number(m[2]) * 60 + Number(m[3]));
}

function normalizeDate(val, timeOffset = null) {
  if (!val) return null;
  const s = String(val).trim();
  const offsetMin = parseUtcOffsetMinutes(timeOffset);

  if (/^\d{12,14}$/.test(s)) {
    const ms = Number(s) + (offsetMin ? offsetMin * 60000 : 0);
    const d = new Date(ms);
    if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  }
  if (/^\d{10}$/.test(s)) {
    const ms = Number(s) * 1000 + (offsetMin ? offsetMin * 60000 : 0);
    const d = new Date(ms);
    if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  }
  const isoTimeMatch = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (isoTimeMatch && offsetMin !== null) {
    const utcMs = Date.UTC(
      Number(isoTimeMatch[1]),
      Number(isoTimeMatch[2]) - 1,
      Number(isoTimeMatch[3]),
      Number(isoTimeMatch[4]),
      Number(isoTimeMatch[5]),
      Number(isoTimeMatch[6] || 0)
    );
    const localD = new Date(utcMs + offsetMin * 60000);
    if (!Number.isNaN(localD.getTime())) return localD.toISOString().slice(0, 10);
  }
  const isoMatch = s.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`;
  }
  const esMatch = s.match(/(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (esMatch) {
    return `${esMatch[3]}-${esMatch[2].padStart(2, '0')}-${esMatch[1].padStart(2, '0')}`;
  }
  return null;
}

function normalizeHeaderKey(raw) {
  return String(raw || '')
    .toLowerCase()
    .replace(/^com\.samsung\.(s?health|health)\.[a-z0-9_]+\./, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/[/]+/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .trim();
}

function parseLocaleNumber(val) {
  if (val === null || val === undefined || val === '') return NaN;
  const s = String(val).trim().replace(/\s/g, '');
  if (!s) return NaN;
  // Formato español "1.234,56" -> "1234.56", o "203,218" -> "203.218"
  if (s.includes(',') && s.includes('.')) {
    return Number(s.replace(/\./g, '').replace(',', '.'));
  }
  return Number(s.replace(',', '.'));
}

function parseTable(text) {
  const rawLines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (rawLines.length < 2) return { headers: [], rows: [], metaLine: '' };

  let headerIdx = 0;
  let metaLine = '';
  const firstCols = splitCsvLine(rawLines[0]);
  if (
    firstCols[0].startsWith('com.samsung.') ||
    (firstCols.length <= 4 && rawLines.length >= 3 && splitCsvLine(rawLines[1]).length > firstCols.length)
  ) {
    metaLine = rawLines[0];
    headerIdx = 1;
  }

  const rawHeaders = splitCsvLine(rawLines[headerIdx]);
  const headers = rawHeaders.map((h) => normalizeHeaderKey(h));

  const rows = [];
  for (let i = headerIdx + 1; i < rawLines.length; i++) {
    const cols = splitCsvLine(rawLines[i]);
    if (cols.length < 2) continue;
    const obj = {};
    headers.forEach((h, idx) => {
      if (!h) return;
      const v = cols[idx] ?? '';
      if (obj[h] === undefined || obj[h] === '') obj[h] = v;
    });
    rows.push(obj);
  }
  return { headers, rows, metaLine };
}

function findValue(row, candidates) {
  for (const key of candidates) {
    if (row[key] !== undefined && row[key] !== '') return row[key];
    const matchKey = Object.keys(row).find((k) => k.endsWith('.' + key) || k === key);
    if (matchKey && row[matchKey] !== '') return row[matchKey];
  }
  return null;
}

function findValueWithKey(row, candidates) {
  for (const key of candidates) {
    if (row[key] !== undefined && row[key] !== '') return { key, value: row[key] };
    const matchKey = Object.keys(row).find((k) => k.endsWith('.' + key) || k === key);
    if (matchKey && row[matchKey] !== '') return { key: matchKey, value: row[matchKey] };
  }
  return { key: null, value: null };
}

/**
 * Parsea CSV de Samsung Health, Health Connect / Health Data Export (Google Sheets) y Zepp Life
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
    result.summary = 'La pestaña está vacía o no contiene filas válidas. Si usas Health Data Export, publica la pestaña "Activity" (no "Hoja 1").';
    return result;
  }

  const hasCol = (name) => headers.some((h) => h === name || h.endsWith('.' + name) || h.includes(name));
  const summaryParts = [];

  // 1. Pasos / Actividad (soporta Samsung Health nativo con source_type=-2 y tablas multi-fuente de Health Data Export)
  if (
    lowerName.includes('pedometer') ||
    lowerName.includes('step') ||
    lowerName.includes('activity') ||
    metaLower.includes('pedometer') ||
    metaLower.includes('step_daily') ||
    metaLower.includes('activity.day_summary') ||
    hasCol('step_count') ||
    hasCol('steps') ||
    hasCol('pasos')
  ) {
    result.type = 'activity';
    const byDate = new Map();
    for (const row of rows) {
      // En Samsung Health, day_time ya viene en medianoche local del día; no aplicar offset a day_time
      const dayTimeRaw = findValue(row, ['day_time', 'date', 'fecha']);
      const date = dayTimeRaw
        ? normalizeDate(dayTimeRaw)
        : normalizeDate(
            findValue(row, ['start_time', 'start_date_time', 'create_time', 'update_time', 'time']),
            findValue(row, ['time_offset'])
          );
      if (!date) continue;

      const stepsNum = parseLocaleNumber(findValue(row, ['step_count', 'steps', 'pasos', 'count']));
      const steps = Number.isFinite(stepsNum) && stepsNum > 0 ? Math.round(stepsNum) : 0;

      // Preferir calorías activas (no las totales con metabolismo basal de ~2300 kcal)
      const activeCalRaw = findValue(row, ['active_calories', 'active_energy', 'calorie', 'calories', 'calorias']);
      const activeCalNum = parseLocaleNumber(activeCalRaw);
      const calories = Number.isFinite(activeCalNum) && activeCalNum > 0 ? Math.round(activeCalNum) : 0;

      const distNum = parseLocaleNumber(findValue(row, ['distance', 'distancia']));
      const distanceKm = Number.isFinite(distNum) && distNum > 0
        ? Number((distNum > 50 ? distNum / 1000 : distNum).toFixed(2))
        : 0;

      if (steps <= 0 && calories <= 0 && distanceKm <= 0) continue;

      const rowSrc = String(findValue(row, ['source', 'sources', 'data_origin', 'source_pkg_name']) || '').toLowerCase();
      const sourceType = String(findValue(row, ['source_type']) ?? '').trim();
      const isSamsungMerged = sourceType === '-2';
      const isWatch = rowSrc.includes('shealth') || rowSrc.includes('samsung') || sourceType === '109' || sourceType === '105';
      const sourceLabel = lowerName.includes('sheet')
        ? 'Galaxy Watch Ultra (Sheets)'
        : (isSamsungMerged || isWatch ? 'Samsung Health (Watch Ultra)' : 'Samsung Health');

      const existing = byDate.get(date);
      if (!existing) {
        byDate.set(date, {
          date,
          steps,
          calories,
          distanceKm,
          source: sourceLabel,
          _merged: isSamsungMerged
        });
      } else if (isSamsungMerged) {
        // Priorizar siempre el total oficial fusionado de Samsung Health (source_type = -2)
        existing.steps = steps;
        existing.calories = calories;
        existing.distanceKm = distanceKm;
        existing.source = sourceLabel;
        existing._merged = true;
      } else if (!existing._merged) {
        // Deduplicar varias fuentes del mismo día (shealth + google fit + phone) sin sumarlas ni perder calorías/distancia
        existing.steps = Math.max(existing.steps, steps);
        existing.calories = Math.max(existing.calories, calories);
        existing.distanceKm = Math.max(existing.distanceKm, distanceKm);
        if (isWatch) existing.source = sourceLabel;
      }
    }
    result.dailyActivity = Array.from(byDate.values())
      .filter((d) => d.steps > 0 || d.calories > 0)
      .map(({ _merged, ...clean }) => clean)
      .sort((a, b) => a.date.localeCompare(b.date));
    if (result.dailyActivity.length) summaryParts.push(`${result.dailyActivity.length} días de actividad`);
  }

  // 2. Peso y Composición Corporal (Zepp Life GDPR BODY_*.csv, Samsung Health y Body Measurements de Health Data Export)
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
    if (result.type === 'unknown') result.type = 'measurements';
    const isSamsungFile = lowerName.includes('samsung') || metaLower.includes('samsung') || metaLower.includes('shealth');
    const isZeppFile = !isSamsungFile && (
      lowerName.includes('zepp') ||
      lowerName.includes('body_') ||
      hasCol('fatrate') ||
      hasCol('bodywaterrate') ||
      hasCol('visceralfat')
    );
    const source = isSamsungFile || lowerName.includes('sheet')
      ? 'Galaxy Watch Ultra / Health Connect'
      : (isZeppFile ? 'Zepp Life (Xiaomi Scale 2)' : 'Xiaomi Scale 2 (CSV)');

    const byDate = new Map();
    const scoreMeasurement = (m) =>
      (m.bodyFatPct ? 2 : 0) +
      (m.muscleMassKg ? 2 : 0) +
      (m.waterPct ? 1 : 0) +
      (m.boneMassKg ? 1 : 0) +
      (m.visceralFat ? 1 : 0) +
      (m.bmr ? 1 : 0);

    for (const row of rows) {
      const date = normalizeDate(
        findValue(row, ['start_time', 'start_date_time', 'create_time', 'timestamp', 'date', 'time', 'datetime', 'fecha']),
        findValue(row, ['time_offset'])
      );
      const weightKg = parseLocaleNumber(findValue(row, ['weight', 'weight_kg', 'peso']));
      if (!date || !Number.isFinite(weightKg) || weightKg < 30 || weightKg > 300) continue;

      const fatRaw = findValue(row, ['body_fat', 'body_fat_percentage', 'fat_rate', 'fatrate', 'fat', 'grasa']);
      const muscleRaw = findValue(row, ['skeletal_muscle_mass', 'muscle_mass', 'lean_body_mass', 'musclerate', 'muscle_rate', 'muscle', 'musculo']);
      const waterHit = findValueWithKey(row, ['water_rate', 'bodywaterrate', 'body_water_percentage', 'water_pct', 'total_body_water', 'body_water_mass', 'water', 'agua']);
      const boneRaw = findValue(row, ['bone_mass', 'bonemass', 'bone', 'hueso']);
      const visceralRaw = findValue(row, ['visceral_fat', 'visceralfat', 'vfa_level', 'visceral']);
      const bmrRaw = findValue(row, ['basal_metabolic_rate', 'metabolism', 'bmr']);

      const fatNum = parseLocaleNumber(fatRaw);
      const bodyFatPct = Number.isFinite(fatNum) && fatNum > 0 ? Number(fatNum.toFixed(1)) : null;

      let muscleMassKg = parseLocaleNumber(muscleRaw);
      muscleMassKg = Number.isFinite(muscleMassKg) && muscleMassKg > 0 ? muscleMassKg : null;
      if (muscleMassKg && !isZeppFile && lowerName.includes('rate') && muscleMassKg < 60) {
        muscleMassKg = Number(((weightKg * muscleMassKg) / 100).toFixed(2));
      }

      const boneNum = parseLocaleNumber(boneRaw);
      let waterNum = parseLocaleNumber(waterHit.value);
      // En Samsung Health (weight.csv / body_composition) total_body_water y body_water_mass vienen en kg, no en %
      if (
        Number.isFinite(waterNum) &&
        waterNum > 0 &&
        (waterHit.key === 'total_body_water' || waterHit.key === 'body_water_mass') &&
        (isSamsungFile || waterHit.key === 'body_water_mass')
      ) {
        const pctFromKg = (waterNum / weightKg) * 100;
        if (pctFromKg >= 25 && pctFromKg <= 75) {
          waterNum = pctFromKg;
        }
      }
      const visceralNum = parseLocaleNumber(visceralRaw);
      const bmrNum = parseLocaleNumber(bmrRaw);

      const entry = {
        id: `csv-${date}-${Math.round(weightKg * 10)}`,
        date,
        weightKg: Number(weightKg.toFixed(2)),
        bodyFatPct,
        muscleMassKg: muscleMassKg ? Number(muscleMassKg.toFixed(2)) : null,
        boneMassKg: Number.isFinite(boneNum) && boneNum > 0 ? Number(boneNum.toFixed(2)) : null,
        waterPct: Number.isFinite(waterNum) && waterNum > 0 ? Number(waterNum.toFixed(1)) : null,
        visceralFat: Number.isFinite(visceralNum) && visceralNum > 0 ? Math.round(visceralNum) : null,
        bmr: Number.isFinite(bmrNum) && bmrNum > 500 ? Math.round(bmrNum) : null,
        impedance: null,
        source
      };

      const prev = byDate.get(date);
      if (!prev || scoreMeasurement(entry) >= scoreMeasurement(prev)) {
        byDate.set(date, entry);
      }
    }

    result.measurements = Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
    if (result.measurements.length) summaryParts.push(`${result.measurements.length} pesajes`);
  }

  // 3. Ejercicios del Galaxy Watch Ultra (Samsung Health CSV y columnas Exercise Name de Health Data Export)
  if (
    lowerName.includes('exercise') ||
    metaLower.includes('exercise') ||
    hasCol('exercise_type') ||
    hasCol('exercise_name') ||
    hasCol('mean_heart_rate') ||
    hasCol('workout')
  ) {
    if (result.type === 'unknown') result.type = 'watchWorkouts';
    const isCombinedActivitySheet = hasCol('exercise_name') && hasCol('steps');
    for (const row of rows) {
      const rawTitle = findValue(row, ['custom_title', 'exercise_name', 'workout', 'title']);
      const rawTypeCode = findValue(row, ['exercise_type']);
      // En la pestaña Activity de Health Data Export solo las filas con Exercise Name son sesiones de entreno
      if (isCombinedActivitySheet && !rawTitle) continue;

      const date = normalizeDate(
        findValue(row, ['start_date_time', 'start_time', 'create_time', 'date', 'fecha']),
        findValue(row, ['time_offset'])
      );
      if (!date) continue;

      const resolved = resolveSamsungExerciseTitle(rawTitle, rawTypeCode);

      const durRaw = parseLocaleNumber(findValue(row, ['duration', 'active_time', 'duracion']));
      const durNum = Number.isFinite(durRaw) ? durRaw : 0;
      const durationMin = durNum > 1000 ? Math.max(1, Math.round(durNum / 60000)) : Math.round(durNum);

      const calRaw = parseLocaleNumber(findValue(row, ['exercise_calories', 'calorie', 'calories', 'active_calories', 'calorias']));
      const calories = Number.isFinite(calRaw) ? Math.round(calRaw) : 0;

      const avgHrRaw = parseLocaleNumber(findValue(row, ['mean_heart_rate', 'avg_heart_rate', 'heart_rate_avg', 'heart_rate']));
      const maxHrRaw = parseLocaleNumber(findValue(row, ['max_heart_rate', 'heart_rate_max']));
      const avgHr = Number.isFinite(avgHrRaw) && avgHrRaw > 0 ? Math.round(avgHrRaw) : null;
      const maxHr = Number.isFinite(maxHrRaw) && maxHrRaw > 0 ? Math.round(maxHrRaw) : null;

      result.watchWorkouts.push({
        id: `sh-ex-${date}-${calories}-${durationMin}-${String(resolved.exerciseCode ?? resolved.title).slice(0, 10)}`,
        date,
        title: resolved.title,
        exerciseCode: resolved.exerciseCode,
        isGymSession: resolved.isGymSession,
        durationMin: durationMin || 30,
        calories,
        avgHr,
        maxHr,
        source: 'Galaxy Watch Ultra'
      });
    }
    if (result.watchWorkouts.length) summaryParts.push(`${result.watchWorkouts.length} entrenamientos`);
  }

  result.summary = summaryParts.length
    ? `Sincronizados ${summaryParts.join(', ')} desde ${fileName}.`
    : `No se reconocieron datos importables en ${fileName}.`;
  return result;
}

/**
 * Convierte cualquier enlace estándar o publicado de Google Sheets en URL de descarga CSV directa
 */
export function normalizeGoogleSheetsCsvUrl(rawUrl) {
  const url = String(rawUrl || '').trim();
  if (!url) return '';
  if (url.includes('output=csv') || url.includes('format=csv')) return url;
  // Enlace "Publicar en la web" en formato página web (/pubhtml) -> convertir a /pub?output=csv
  if (url.includes('/pubhtml')) {
    const base = url.split('?')[0].replace('/pubhtml', '/pub');
    const gidMatch = url.match(/gid=(\d+)/);
    return gidMatch ? `${base}?gid=${gidMatch[1]}&single=true&output=csv` : `${base}?output=csv`;
  }
  const match = url.match(/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (match && match[1] !== 'e') {
    const gidMatch = url.match(/gid=(\d+)/);
    const gidParam = gidMatch ? `&gid=${gidMatch[1]}` : '';
    return `https://docs.google.com/spreadsheets/d/${match[1]}/export?format=csv${gidParam}`;
  }
  return url;
}

/**
 * Sincroniza en 1 clic desde un Google Sheet publicado (alimentado por Health Connect / Health Data Export)
 */
export async function syncGalaxyWatchFromSheetUrl(rawUrl) {
  const csvUrl = normalizeGoogleSheetsCsvUrl(rawUrl);
  if (!csvUrl) throw new Error('Pega primero el enlace CSV de tu Google Sheet de Health Connect.');
  const resp = await fetch(csvUrl, { cache: 'no-store' });
  if (!resp.ok) {
    throw new Error(`No se pudo leer el enlace (HTTP ${resp.status}). Verifica que esté publicado como CSV en Google Sheets.`);
  }
  const text = await resp.text();
  if (text.trim().startsWith('<!DOCTYPE html') || text.trim().startsWith('<html')) {
    throw new Error('Google devolvió una página de acceso. En el Sheet usa: Archivo → Compartir → Publicar en la web → elige la pestaña "Activity" en formato CSV.');
  }
  if (!text.trim() || text.trim().split(/\r?\n/).length < 2) {
    throw new Error('La pestaña publicada está vacía (probablemente "Hoja 1"). En Publicar en la web selecciona la pestaña "Activity" en formato CSV.');
  }
  return parseHealthCsvFile('google-sheets-health-connect.csv', text);
}

export function getDemoSamsungAndScaleBundle() {
  const daysAgo = (n) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return d.toISOString().slice(0, 10);
  };

  return {
    dailyActivity: [
      { date: daysAgo(6), steps: 6820, calories: 340, distanceKm: 5.1, source: 'Galaxy Watch Ultra (Demo)' },
      { date: daysAgo(5), steps: 8410, calories: 455, distanceKm: 6.4, source: 'Galaxy Watch Ultra (Demo)' },
      { date: daysAgo(4), steps: 7650, calories: 405, distanceKm: 5.8, source: 'Galaxy Watch Ultra (Demo)' },
      { date: daysAgo(3), steps: 9140, calories: 510, distanceKm: 7.0, source: 'Galaxy Watch Ultra (Demo)' },
      { date: daysAgo(2), steps: 6440, calories: 320, distanceKm: 4.9, source: 'Galaxy Watch Ultra (Demo)' },
      { date: daysAgo(1), steps: 8120, calories: 440, distanceKm: 6.2, source: 'Galaxy Watch Ultra (Demo)' },
      { date: daysAgo(0), steps: 7890, calories: 425, distanceKm: 6.0, source: 'Galaxy Watch Ultra (Demo)' }
    ],
    watchWorkouts: [
      { id: 'demo-gw-1', date: daysAgo(3), title: 'Elíptica + Máquinas · VivaGym L’Eliana', durationMin: 52, calories: 465, avgHr: 126, maxHr: 145, source: 'Galaxy Watch Ultra (Demo)' },
      { id: 'demo-gw-2', date: daysAgo(1), title: 'Elíptica Zona 2 · Galaxy Watch Ultra', durationMin: 30, calories: 310, avgHr: 130, maxHr: 138, source: 'Galaxy Watch Ultra (Demo)' }
    ],
    measurements: [
      { id: 'demo-sc-1', date: daysAgo(14), weightKg: 130.1, bodyFatPct: 37.9, muscleMassKg: 76.6, boneMassKg: 4.12, waterPct: 44.6, visceralFat: 17, source: 'Xiaomi Scale 2 (Demo)' },
      { id: 'demo-sc-2', date: daysAgo(7), weightKg: 129.6, bodyFatPct: 37.6, muscleMassKg: 76.7, boneMassKg: 4.12, waterPct: 45.2, visceralFat: 16, source: 'Xiaomi Scale 2 (Demo)' },
      { id: 'demo-sc-3', date: daysAgo(0), weightKg: 129.1, bodyFatPct: 37.3, muscleMassKg: 76.8, boneMassKg: 4.12, waterPct: 45.8, visceralFat: 16, source: 'Xiaomi Scale 2 (Demo)' }
    ]
  };
}
