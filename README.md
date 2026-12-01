# BermeFit — Webapp de Fuerza, Recomposición Corporal y Dispositivos

Webapp progresiva (PWA) sin dependencias externas diseñada para entrenar en el gimnasio, perder grasa manteniendo/ganando masa muscular y conectar tus métricas de **Xiaomi Mi Body Composition Scale 2** y **Samsung Galaxy Watch Ultra**.

**URL de la app (GitHub Pages HTTPS):** https://bermetom-sketch.github.io/BermeFit/

## Estructura del proyecto

- `index.html` — Aplicación web responsiva (5 vistas: Hoy, Rutina en vivo, Progreso, Nutrición y Dispositivos).
- `styles.css` — Estilos propios (Vanilla CSS) con modo claro/oscuro y controles táctiles grandes para usar en el gimnasio.
- `js/data.js` — Rutinas Torso/Pierna 4 días y Full Body 3 días respetuosas con las articulaciones, sustituciones de máquinas, calculadora científica de proteína sobre masa magra y zonas de frecuencia cardíaca (Karvonen).
- `js/ble-devices.js` — Conexión Web Bluetooth real para Xiaomi Scale 2 (`0x181B` / `0x181D` + escaneo pasivo `requestLEScan` + motor BIA 50 kHz) y sensor de pulso BLE (`0x180D`).
- `js/importers.js` — Importador de archivos CSV de Samsung Health (`pedometer_day_summary`, `exercise`, `weight`, `body_composition`) y Zepp Life / openScale, además de respaldo completo en JSON.
- `js/charts.js` — Gráficas Canvas HiDPI de recomposición (Peso vs. Masa Muscular) y pasos diarios.
- `manifest.json` y `sw.js` — Soporte PWA instalable en Android y funcionamiento offline en el gimnasio.

## Uso en tu móvil Android (en el gimnasio)

1. Abre **https://bermetom-sketch.github.io/BermeFit/** en **Google Chrome**.
2. Pulsa el menú `⋮` → **"Añadir a pantalla de inicio"** para instalarla como app.
3. **Xiaomi Scale 2:** entra en *Dispositivos → Conectar por Bluetooth (GATT)* (o activa `chrome://flags/#enable-experimental-web-platform-features` para *Escaneo pasivo BLE* si tu firmware XMTZC05HM solo emite por broadcast).
4. **Samsung Galaxy Watch Ultra:**
   - **Histórico (pasos, entrenos, composición corporal):** en Samsung Health ve a *Ajustes → Descargar datos personales* e importa los CSV en *Dispositivos*.
   - **Pulso en vivo (Zona 2):** usa una app Wear OS emisora BLE Heart Rate (`0x180D`) en el reloj y pulsa *Conectar pulso en vivo*.

## Desarrollo y pruebas Bluetooth locales (Antigravity en PC)

Para depurar el Bluetooth físico con tu báscula al lado del ordenador:

```bash
git clone https://github.com/bermetom-sketch/BermeFit.git
cd BermeFit
python3 -m http.server 8000
```

Abre `http://localhost:8000` en Chrome o Edge (`localhost` es un contexto seguro para Web Bluetooth).
