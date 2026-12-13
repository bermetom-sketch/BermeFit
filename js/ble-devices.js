// BermeFit — Web Bluetooth real para Xiaomi Mi Body Composition Scale 2 (0x181B / 0x181D)
// y Sensor de Frecuencia Cardíaca BLE (0x180D) compatible con Galaxy Watch Ultra (Wear OS HR broadcast) o bandas BLE

const SERVICE_BODY_COMPOSITION = 0x181b;
const CHAR_BODY_COMPOSITION_MEASUREMENT = 0x2a9c;
const SERVICE_WEIGHT_SCALE = 0x181d;
const CHAR_WEIGHT_MEASUREMENT = 0x2a9d;
const SERVICE_HEART_RATE = 0x180d;
const CHAR_HEART_RATE_MEASUREMENT = 0x2a37;

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

/**
 * Motor BIA basado en las ecuaciones estándar de Xiaomi Mi Body Composition Scale 2 (50 kHz)
 * Entrada: peso (kg), impedancia (ohmios), altura (cm), edad (años), sexo ('male'|'female')
 */
export function computeXiaomiBIA({ weightKg, impedance, heightCm = 188, age = 35, sex = 'male' }) {
  const h = Number(heightCm) || 188;
  const w = Number(weightKg) || 135;
  const a = Number(age) || 35;
  const imp = Number(impedance) || 0;
  const bmi = w / Math.pow(h / 100, 2);

  if (!imp || imp < 150 || imp > 1500) {
    return {
      weightKg: Number(w.toFixed(2)),
      bmi: Number(bmi.toFixed(1)),
      impedance: imp || null,
      bodyFatPct: null,
      muscleMassKg: null,
      boneMassKg: null,
      waterPct: null,
      proteinPct: null,
      visceralFat: null
    };
  }

  // Coeficiente LBM (Lean Body Mass) de Xiaomi Mi Scale 2
  let lbm = (h * 9.058 / 100) * (h / 100);
  lbm += w * 0.32 + 12.226;
  lbm -= imp * 0.0068;
  lbm -= a * 0.0542;

  let constant = 0.8;
  if (sex === 'female') {
    constant = a <= 49 ? 9.25 : 7.25;
  }

  let coeff = 1.0;
  if (sex === 'male' && w < 61) {
    coeff = 0.98;
  } else if (sex === 'female' && w > 60) {
    coeff = 0.96;
    if (h > 160) coeff *= 1.03;
  } else if (sex === 'female' && w < 50) {
    coeff = 1.02;
    if (h > 160) coeff *= 1.03;
  }

  let bodyFatPct = (1.0 - (((lbm - constant) * coeff) / w)) * 100;
  if (bodyFatPct > 63) bodyFatPct = 75;
  bodyFatPct = clamp(bodyFatPct, 5, 75);

  let waterPct = (100 - bodyFatPct) * 0.7;
  waterPct *= waterPct <= 50 ? 1.02 : 0.98;
  waterPct = clamp(waterPct, 35, 75);

  const baseBone = sex === 'female' ? 0.245691014 : 0.18016894;
  let boneMassKg = (lbm - baseBone) * 0.05158;
  boneMassKg = boneMassKg > 2.2 ? boneMassKg + 0.1 : boneMassKg - 0.1;
  boneMassKg = clamp(boneMassKg, 0.5, 8.0);

  let muscleMassKg = w - (w * (bodyFatPct / 100)) - boneMassKg;
  muscleMassKg = clamp(muscleMassKg, 10, 120);

  const bonePct = (boneMassKg / w) * 100;
  const proteinPct = clamp(100 - bodyFatPct - waterPct - bonePct, 10, 26);

  let visceralFat;
  if (sex === 'female') {
    if (w > (13 - h * 0.5) * -1) {
      const subsubcalc = h * 1.45 + h * 0.1158 * h - 120;
      const subcalc = w * 500 / subsubcalc;
      visceralFat = (subcalc - 6) + a * 0.07;
    } else {
      const subcalc = 0.691 + h * -0.0024 + h * -0.0024;
      visceralFat = (((h * 0.027 - subcalc * w) * -1) + a * 0.07) - a;
    }
  } else {
    if (h < w * 1.6) {
      const subcalc = ((h * 0.4) - (h * (h * 0.0826))) * -1;
      visceralFat = ((w * 305) / (subcalc + 48)) - 2.9 + a * 0.15;
    } else {
      const subcalc = 0.765 + h * -0.0015;
      visceralFat = (((h * 0.143) - (w * subcalc)) * -1) + a * 0.15 - 5.0;
    }
  }
  visceralFat = Math.round(clamp(visceralFat, 1, 50));

  return {
    weightKg: Number(w.toFixed(2)),
    bmi: Number(bmi.toFixed(1)),
    impedance: Math.round(imp),
    bodyFatPct: Number(bodyFatPct.toFixed(1)),
    muscleMassKg: Number(muscleMassKg.toFixed(1)),
    boneMassKg: Number(boneMassKg.toFixed(1)),
    waterPct: Number(waterPct.toFixed(1)),
    proteinPct: Number(proteinPct.toFixed(1)),
    visceralFat
  };
}

/**
 * Decodifica un paquete BLE de 13 bytes (servicio 0x181B, Xiaomi Mi Body Composition Scale 2)
 */
export function parseXiaomiBodyCompositionFrame(dataView) {
  if (!dataView || dataView.byteLength < 13) return null;
  const offset = dataView.byteLength > 13 ? dataView.byteLength - 13 : 0;

  const ctrl0 = dataView.getUint8(offset);
  const ctrl1 = dataView.getUint8(offset + 1);

  const isLbs = (ctrl0 & 0x01) !== 0;
  const isJin = (ctrl1 & 0x40) !== 0;
  const isStabilized = (ctrl1 & 0x20) !== 0;
  const hasImpedance = (ctrl1 & 0x02) !== 0;
  const isWeightRemoved = (ctrl1 & 0x80) !== 0;

  const year = dataView.getUint16(offset + 2, true);
  const month = dataView.getUint8(offset + 4);
  const day = dataView.getUint8(offset + 5);
  const hour = dataView.getUint8(offset + 6);
  const minute = dataView.getUint8(offset + 7);
  const second = dataView.getUint8(offset + 8);

  const impedance = dataView.getUint16(offset + 9, true);
  const rawWeight = dataView.getUint16(offset + 11, true);

  let weightKg = rawWeight / 200;
  if (isLbs) weightKg = (rawWeight / 100) * 0.45359237;
  else if (isJin) weightKg = (rawWeight / 100) * 0.5;

  const hexBytes = [];
  for (let i = 0; i < 13; i++) {
    hexBytes.push(dataView.getUint8(offset + i).toString(16).padStart(2, '0').toUpperCase());
  }

  return {
    weightKg: Number(weightKg.toFixed(2)),
    impedance: hasImpedance && impedance > 0 && impedance < 3000 ? impedance : null,
    isStabilized,
    hasImpedance,
    isWeightRemoved,
    timestamp: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')} ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`,
    rawHex: hexBytes.join(' ')
  };
}

/**
 * Decodifica un paquete del servicio 0x181D (Xiaomi Mi Smart Scale 2 solo peso)
 */
export function parseXiaomiWeightOnlyFrame(dataView) {
  if (!dataView || dataView.byteLength < 3) return null;
  const flags = dataView.getUint8(0);
  const isLbs = (flags & 0x01) !== 0;
  const isJin = (flags & 0x10) !== 0;
  const isStabilized = (flags & 0x20) !== 0;
  const rawWeight = dataView.getUint16(1, true);
  let weightKg = rawWeight / 200;
  if (isLbs) weightKg = (rawWeight / 100) * 0.45359237;
  else if (isJin) weightKg = (rawWeight / 100) * 0.5;

  return {
    weightKg: Number(weightKg.toFixed(2)),
    impedance: null,
    isStabilized,
    hasImpedance: false,
    isWeightRemoved: false,
    timestamp: new Date().toISOString().slice(0, 19).replace('T', ' '),
    rawHex: '0x181D'
  };
}

/**
 * Genera una trama binaria BLE real de 13 bytes (0x181B) y la decodifica para demostración
 */
export function simulateXiaomiScaleFrame(profile, baseWeightKg = 134.6) {
  const now = new Date();
  const buf = new ArrayBuffer(13);
  const view = new DataView(buf);
  const ctrl0 = 0x02; // kg
  const ctrl1 = 0x22; // stabilized (0x20) + impedance present (0x02)
  const simulatedWeight = Number((baseWeightKg - 0.15 + (Math.random() * 0.25 - 0.15)).toFixed(2));
  const simulatedImpedance = Math.round(455 + Math.random() * 26);

  view.setUint8(0, ctrl0);
  view.setUint8(1, ctrl1);
  view.setUint16(2, now.getFullYear(), true);
  view.setUint8(4, now.getMonth() + 1);
  view.setUint8(5, now.getDate());
  view.setUint8(6, now.getHours());
  view.setUint8(7, now.getMinutes());
  view.setUint8(8, now.getSeconds());
  view.setUint16(9, simulatedImpedance, true);
  view.setUint16(11, Math.round(simulatedWeight * 200), true);

  const decoded = parseXiaomiBodyCompositionFrame(view);
  const bia = computeXiaomiBIA({
    weightKg: decoded.weightKg,
    impedance: decoded.impedance,
    heightCm: profile.heightCm,
    age: profile.age,
    sex: profile.sex
  });

  return { decoded, bia };
}

export function getWebBluetoothCapabilities() {
  const isSecure = window.isSecureContext;
  const hasBluetooth = typeof navigator !== 'undefined' && 'bluetooth' in navigator;
  const hasLEScan = hasBluetooth && typeof navigator.bluetooth.requestLEScan === 'function';
  return { isSecure, hasBluetooth, hasLEScan };
}

/**
 * Conecta por Web Bluetooth GATT a Xiaomi Mi Body Composition Scale 2 o Smart Scale 2
 */
export async function connectXiaomiScaleGATT({ profile, onStatus, onReading }) {
  const { isSecure, hasBluetooth } = getWebBluetoothCapabilities();
  if (!isSecure || !hasBluetooth) {
    throw new Error('Web Bluetooth requiere Chrome/Edge/Brave (Android, Windows, macOS o Linux) sobre HTTPS o localhost.');
  }

  onStatus('Buscando Xiaomi Scale 2 (súbete descalzo para despertarla)...');
  const device = await navigator.bluetooth.requestDevice({
    filters: [
      { namePrefix: 'MIBFS' },
      { namePrefix: 'MI_SCALE' },
      { namePrefix: 'MI SCALE' },
      { services: [SERVICE_BODY_COMPOSITION] },
      { services: [SERVICE_WEIGHT_SCALE] }
    ],
    optionalServices: [SERVICE_BODY_COMPOSITION, SERVICE_WEIGHT_SCALE]
  });

  onStatus(`Conectando a ${device.name || 'Xiaomi Scale 2'}...`);
  const server = await device.gatt.connect();

  let characteristic = null;
  let mode = '0x181B';
  try {
    const svc = await server.getPrimaryService(SERVICE_BODY_COMPOSITION);
    characteristic = await svc.getCharacteristic(CHAR_BODY_COMPOSITION_MEASUREMENT);
  } catch {
    mode = '0x181D';
    const svc = await server.getPrimaryService(SERVICE_WEIGHT_SCALE);
    characteristic = await svc.getCharacteristic(CHAR_WEIGHT_MEASUREMENT);
  }

  await characteristic.startNotifications();
  onStatus(`Conectado (${mode}). Mantente quieto en la báscula hasta estabilizar peso e impedancia...`);

  const handleChange = (event) => {
    const dv = event.target.value;
    const decoded = mode === '0x181B'
      ? parseXiaomiBodyCompositionFrame(dv)
      : parseXiaomiWeightOnlyFrame(dv);
    if (!decoded || decoded.weightKg < 10) return;

    const bia = computeXiaomiBIA({
      weightKg: decoded.weightKg,
      impedance: decoded.impedance,
      heightCm: profile.heightCm,
      age: profile.age,
      sex: profile.sex
    });
    onReading({ decoded, bia, deviceName: device.name || 'Xiaomi Scale 2' });
  };

  characteristic.addEventListener('characteristicvaluechanged', handleChange);

  return {
    device,
    disconnect: () => {
      try {
        characteristic.removeEventListener('characteristicvaluechanged', handleChange);
        if (device.gatt && device.gatt.connected) device.gatt.disconnect();
      } catch {
        // noop
      }
    }
  };
}

/**
 * Escaneo pasivo BLE (requestLEScan) para firmwares XMTZC05HM que emiten solo por broadcast 0x181B
 */
export async function startXiaomiScalePassiveScan({ profile, onStatus, onReading }) {
  const { hasLEScan } = getWebBluetoothCapabilities();
  if (!hasLEScan) {
    throw new Error('Tu navegador no tiene activo requestLEScan. En Chrome Android/Desktop activa chrome://flags/#enable-experimental-web-platform-features o usa la conexión GATT.');
  }

  onStatus('Escaneando anuncios BLE pasivos (0x181B)... Súbete a la báscula.');
  const scan = await navigator.bluetooth.requestLEScan({
    acceptAllAdvertisements: true
  });

  const onAdv = (event) => {
    const name = event.device?.name || '';
    const svcData = event.serviceData;
    if (!svcData) return;

    for (const [uuid, dv] of svcData.entries()) {
      const normalized = String(uuid).toLowerCase();
      if (normalized.includes('181b') || name.toUpperCase().includes('MIBFS')) {
        const decoded = parseXiaomiBodyCompositionFrame(dv);
        if (decoded && decoded.weightKg >= 10) {
          const bia = computeXiaomiBIA({
            weightKg: decoded.weightKg,
            impedance: decoded.impedance,
            heightCm: profile.heightCm,
            age: profile.age,
            sex: profile.sex
          });
          onReading({ decoded, bia, deviceName: name || 'MIBFS (Broadcast)' });
        }
      }
    }
  };

  navigator.bluetooth.addEventListener('advertisementreceived', onAdv);
  return {
    stop: () => {
      try {
        navigator.bluetooth.removeEventListener('advertisementreceived', onAdv);
        scan.stop();
      } catch {
        // noop
      }
    }
  };
}

/**
 * Conecta por Web Bluetooth al perfil estándar Heart Rate (0x180D / 0x2A37)
 * Compatible con apps Wear OS de difusión BLE HR en Galaxy Watch Ultra o bandas pectorales
 */
export async function connectHeartRateBLE({ onStatus, onBpm }) {
  const { isSecure, hasBluetooth } = getWebBluetoothCapabilities();
  if (!isSecure || !hasBluetooth) {
    throw new Error('Web Bluetooth requiere Chrome/Edge sobre HTTPS o localhost.');
  }

  onStatus('Buscando sensor de pulso BLE (0x180D)...');
  const device = await navigator.bluetooth.requestDevice({
    filters: [{ services: [SERVICE_HEART_RATE] }]
  });

  const server = await device.gatt.connect();
  const service = await server.getPrimaryService(SERVICE_HEART_RATE);
  const char = await service.getCharacteristic(CHAR_HEART_RATE_MEASUREMENT);
  await char.startNotifications();
  onStatus(`Pulso en vivo conectado: ${device.name || 'Sensor HR BLE'}`);

  const handleHr = (event) => {
    const dv = event.target.value;
    const flags = dv.getUint8(0);
    const is16Bit = (flags & 0x01) !== 0;
    const bpm = is16Bit ? dv.getUint16(1, true) : dv.getUint8(1);
    if (bpm > 30 && bpm < 230) onBpm(bpm, device.name || 'Sensor HR');
  };

  char.addEventListener('characteristicvaluechanged', handleHr);
  return {
    device,
    disconnect: () => {
      try {
        char.removeEventListener('characteristicvaluechanged', handleHr);
        if (device.gatt && device.gatt.connected) device.gatt.disconnect();
      } catch {
        // noop
      }
    }
  };
}
