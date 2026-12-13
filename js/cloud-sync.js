// BermeFit 2.2 — Sincronización bidireccional automática con Google Sheets (vía Google Apps Script propio del usuario)
// Envía automáticamente cada pesaje (BLE o manual) y cada entreno al Sheet "Health Data Export"
// y permite traer todo el histórico (60+ pesajes, 346+ días de pasos, 314+ entrenos) en 1 clic.

export const APPS_SCRIPT_CODE = `// BermeFit — Puente bidireccional privado para Google Sheets ("Health Data Export")
// 1. En tu Google Sheet: Extensiones -> Apps Script -> pega este código y guarda.
// 2. Implementar -> Nueva implementación -> Aplicación web -> Ejecutar como: Yo -> Quién tiene acceso: Cualquier usuario.
// 3. Copia la URL generada y pégala en BermeFit -> Equipos -> Conexión Automática Google Sheet.

function getOrCreateSheet_(ss, name, headers) {
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(headers);
    sh.setFrozenRows(1);
  }
  return sh;
}

function toIsoDate_(val) {
  if (!val) return '';
  if (val instanceof Date) {
    return Utilities.formatDate(val, 'Europe/Madrid', 'yyyy-MM-dd');
  }
  var s = String(val).trim();
  var m = s.match(/(\\d{4})[-/](\\d{1,2})[-/](\\d{1,2})/);
  if (m) return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
  return s.slice(0, 10);
}

function toNum_(val) {
  if (val === '' || val === null || val === undefined) return null;
  if (typeof val === 'number') return isFinite(val) ? val : null;
  var n = Number(String(val).replace(',', '.'));
  return isFinite(n) ? n : null;
}

function appendMeasurements_(ss, items, heightCm) {
  var sh = getOrCreateSheet_(ss, 'BermeFit_Peso', [
    'Fecha', 'Peso (kg)', 'IMC', 'Grasa (%)', 'Músculo (kg)',
    'Grasa Visceral', 'Agua (%)', 'Proteína (%)', 'Masa Ósea (kg)', 'TMB (kcal)', 'Fuente'
  ]);
  var hM = (Number(heightCm) || 186) / 100;
  var existing = sh.getDataRange().getValues();
  var seen = {};
  for (var i = 1; i < existing.length; i++) {
    var dKey = toIsoDate_(existing[i][0]);
    var wKey = toNum_(existing[i][1]);
    if (dKey && wKey) seen[dKey + ':' + wKey.toFixed(1)] = true;
  }

  var added = 0;
  for (var j = 0; j < items.length; j++) {
    var m = items[j];
    var d = toIsoDate_(m.date);
    var w = toNum_(m.weightKg);
    if (!d || !w || w < 30 || w > 300) continue;
    var key = d + ':' + w.toFixed(1);
    if (seen[key]) continue;
    seen[key] = true;

    var bmi = Number((w / (hM * hM)).toFixed(1));
    var fat = toNum_(m.bodyFatPct);
    var water = toNum_(m.waterPct);
    var bone = toNum_(m.boneMassKg);
    var prot = toNum_(m.proteinPct);
    if (prot === null && fat !== null && water !== null) {
      prot = Number(Math.max(10, Math.min(25, 100 - fat - water - (((bone || 4.1) / w) * 100))).toFixed(1));
    }

    sh.appendRow([
      d,
      Number(w.toFixed(2)),
      bmi,
      fat !== null ? fat : '',
      toNum_(m.muscleMassKg) !== null ? toNum_(m.muscleMassKg) : '',
      toNum_(m.visceralFat) !== null ? Math.round(toNum_(m.visceralFat)) : '',
      water !== null ? water : '',
      prot !== null ? prot : '',
      bone !== null ? bone : '',
      toNum_(m.bmr) !== null ? Math.round(toNum_(m.bmr)) : '',
      m.source || 'BermeFit'
    ]);
    added++;
  }

  if (added > 0 && sh.getLastRow() > 2) {
    sh.getRange(2, 1, sh.getLastRow() - 1, 11).sort({ column: 1, ascending: true });
  }
  return added;
}

function appendWorkouts_(ss, items) {
  var sh = getOrCreateSheet_(ss, 'BermeFit_Entrenos', [
    'Fecha', 'Entrenamiento', 'Gimnasio', 'Duración (min)',
    'Calorías (kcal)', 'FC Media (bpm)', 'FC Máx (bpm)', 'Fuente'
  ]);
  var existing = sh.getDataRange().getValues();
  var seen = {};
  for (var i = 1; i < existing.length; i++) {
    seen[toIsoDate_(existing[i][0]) + '|' + String(existing[i][1] || '') + '|' + String(existing[i][3] || '')] = true;
  }

  var added = 0;
  for (var j = 0; j < items.length; j++) {
    var w = items[j];
    var d = toIsoDate_(w.date);
    var title = String(w.title || 'Sesión BermeFit');
    var dur = Math.round(toNum_(w.durationMin) || 45);
    var key = d + '|' + title + '|' + dur;
    if (!d || seen[key]) continue;
    seen[key] = true;
    sh.appendRow([
      d,
      title,
      w.isGymSession !== false ? 'Sí' : 'No',
      dur,
      Math.round(toNum_(w.calories) || 0),
      toNum_(w.avgHr) !== null ? Math.round(toNum_(w.avgHr)) : '',
      toNum_(w.maxHr) !== null ? Math.round(toNum_(w.maxHr)) : '',
      w.source || 'BermeFit'
    ]);
    added++;
  }
  return added;
}

function doPost(e) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var payload = JSON.parse((e && e.postData && e.postData.contents) ? e.postData.contents : '{}');
    var addedMeas = 0;
    var addedWork = 0;
    if (payload.measurements && payload.measurements.length) {
      addedMeas = appendMeasurements_(ss, payload.measurements, payload.heightCm);
    }
    if (payload.workouts && payload.workouts.length) {
      addedWork = appendWorkouts_(ss, payload.workouts);
    }
    return ContentService
      .createTextOutput(JSON.stringify({ ok: true, addedMeasurements: addedMeas, addedWorkouts: addedWork }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var measurements = [];
  var shP = ss.getSheetByName('BermeFit_Peso');
  if (shP) {
    var rowsP = shP.getDataRange().getValues();
    for (var i = 1; i < rowsP.length; i++) {
      var d = toIsoDate_(rowsP[i][0]);
      var w = toNum_(rowsP[i][1]);
      if (!d || !w) continue;
      measurements.push({
        id: 'sheet-' + d + '-' + Math.round(w * 10),
        date: d,
        weightKg: Number(w.toFixed(2)),
        bodyFatPct: toNum_(rowsP[i][3]),
        muscleMassKg: toNum_(rowsP[i][4]),
        visceralFat: toNum_(rowsP[i][5]) !== null ? Math.round(toNum_(rowsP[i][5])) : null,
        waterPct: toNum_(rowsP[i][6]),
        proteinPct: toNum_(rowsP[i][7]),
        boneMassKg: toNum_(rowsP[i][8]),
        bmr: toNum_(rowsP[i][9]) !== null ? Math.round(toNum_(rowsP[i][9])) : null,
        source: String(rowsP[i][10] || 'Google Sheet')
      });
    }
  }

  var actByDate = {};
  var shA = ss.getSheetByName('BermeFit_Actividad');
  if (shA) {
    var rowsA = shA.getDataRange().getValues();
    for (var j = 1; j < rowsA.length; j++) {
      var da = toIsoDate_(rowsA[j][0]);
      var st = toNum_(rowsA[j][1]) || 0;
      if (!da || st <= 0) continue;
      actByDate[da] = {
        date: da,
        steps: Math.round(st),
        calories: Math.round(toNum_(rowsA[j][2]) || 0),
        distanceKm: Number((toNum_(rowsA[j][3]) || 0).toFixed(2)),
        source: String(rowsA[j][4] || 'Google Sheet')
      };
    }
  }
  // También fusiona la pestaña diaria "Activity" de Health Data Export
  var shHC = ss.getSheetByName('Activity');
  if (shHC) {
    var rowsHC = shHC.getDataRange().getValues();
    for (var k = 1; k < rowsHC.length; k++) {
      var dh = toIsoDate_(rowsHC[k][0]);
      if (!dh) continue;
      var stepsH = Math.round(toNum_(rowsHC[k][3]) || 0);
      var distM = toNum_(rowsHC[k][4]) || 0;
      var distKm = distM > 50 ? Number((distM / 1000).toFixed(2)) : Number(distM.toFixed(2));
      var activeCal = Math.round(toNum_(rowsHC[k][8]) || 0);
      if (stepsH <= 0 && activeCal <= 0) continue;
      var prev = actByDate[dh];
      if (!prev) {
        actByDate[dh] = { date: dh, steps: stepsH, calories: activeCal, distanceKm: distKm, source: 'Galaxy Watch Ultra (HC)' };
      } else {
        prev.steps = Math.max(prev.steps, stepsH);
        prev.calories = Math.max(prev.calories, activeCal);
        prev.distanceKm = Math.max(prev.distanceKm, distKm);
      }
    }
  }
  var dailyActivity = Object.keys(actByDate).sort().map(function (k) { return actByDate[k]; });

  var workouts = [];
  var shW = ss.getSheetByName('BermeFit_Entrenos');
  if (shW) {
    var rowsW = shW.getDataRange().getValues();
    for (var r = 1; r < rowsW.length; r++) {
      var dw = toIsoDate_(rowsW[r][0]);
      if (!dw) continue;
      var titleW = String(rowsW[r][1] || 'Entreno');
      var durW = Math.round(toNum_(rowsW[r][3]) || 30);
      var calW = Math.round(toNum_(rowsW[r][4]) || 0);
      workouts.push({
        id: 'sheet-w-' + dw + '-' + durW + '-' + calW + '-' + r,
        date: dw,
        title: titleW,
        isGymSession: String(rowsW[r][2] || '').toLowerCase().indexOf('s') === 0,
        durationMin: durW,
        calories: calW,
        avgHr: toNum_(rowsW[r][5]) !== null ? Math.round(toNum_(rowsW[r][5])) : null,
        maxHr: toNum_(rowsW[r][6]) !== null ? Math.round(toNum_(rowsW[r][6])) : null,
        source: String(rowsW[r][7] || 'Google Sheet')
      });
    }
  }

  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, measurements: measurements, dailyActivity: dailyActivity, watchWorkouts: workouts }))
    .setMimeType(ContentService.MimeType.JSON);
}
`;

export function isValidAppsScriptUrl(url) {
  return /^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]+\/exec/.test(String(url || '').trim());
}

/**
 * Envía en segundo plano pesajes o entrenos al Google Sheet mediante POST sin preflight CORS
 */
export async function pushToCloudSheet(syncUrl, { measurements = [], workouts = [], heightCm = 186 }) {
  const url = String(syncUrl || '').trim();
  if (!isValidAppsScriptUrl(url)) return { sent: false, reason: 'invalid_url' };
  const payload = JSON.stringify({ heightCm, measurements, workouts });
  // Content-Type text/plain evita preflight OPTIONS y funciona directo con Google Apps Script Web App
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: payload,
    redirect: 'follow'
  });
  if (!resp.ok) throw new Error(`Error al enviar al Google Sheet (HTTP ${resp.status}).`);
  const data = await resp.json().catch(() => ({ ok: true }));
  if (data && data.ok === false) throw new Error(data.error || 'Error interno en Apps Script.');
  return { sent: true, ...data };
}

/**
 * Sincronización bidireccional completa: sube lo nuevo del móvil y descarga todo el histórico del Google Sheet
 */
export async function syncAllWithCloudSheet(syncUrl, state) {
  const url = String(syncUrl || '').trim();
  if (!isValidAppsScriptUrl(url)) {
    throw new Error('Pega la URL de tu Google Apps Script (empieza por https://script.google.com/macros/s/.../exec).');
  }

  // 1. Subir pesajes y entrenamientos de gimnasio locales que falten en el Sheet
  const gymWorkouts = (state.workoutHistory || []).map((w) => ({
    date: w.date,
    title: w.title || 'Sesión VivaGym (BermeFit)',
    isGymSession: true,
    durationMin: w.durationMin || (w.isCardioBonus ? (w.ellipticalMin || 40) : 50),
    calories: (w.completedSets ?? 0) * 14 + (w.didElliptical ? (w.ellipticalMin || 30) * 9 : 0),
    avgHr: null,
    maxHr: null,
    source: 'BermeFit App'
  }));

  const pushed = await pushToCloudSheet(url, {
    heightCm: state.profile?.heightCm || 186,
    measurements: state.measurements || [],
    workouts: gymWorkouts
  });

  // 2. Descargar el histórico completo del Sheet (BermeFit_Peso + BermeFit_Actividad + Activity + BermeFit_Entrenos)
  const resp = await fetch(url, { method: 'GET', redirect: 'follow', cache: 'no-store' });
  if (!resp.ok) throw new Error(`No se pudo leer el Google Sheet (HTTP ${resp.status}).`);
  const data = await resp.json();
  if (!data || data.ok === false) {
    throw new Error(data?.error || 'Respuesta inesperada del Google Apps Script.');
  }

  return {
    pushed,
    pulled: {
      measurements: data.measurements || [],
      dailyActivity: data.dailyActivity || [],
      watchWorkouts: data.watchWorkouts || []
    }
  };
}
