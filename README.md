# bakman-mobile

App móvil (Android / iOS, también corre en web) para **bakman**, el backend manager del homelab. Hecha con Expo SDK 57, expo-router y TypeScript.

## Qué hace

- **Dashboard:** estado general, ejecuciones de las últimas 24 h, último backup de BD, uso del disco de la Pi, lo que requiere atención, próximas ejecuciones, actividad reciente e inventario.
- **Monitor:** todos los jobs con su último run, próxima ejecución y marcas de atrasado o colgado.
- **Detalle de job:** configuración, programación, comando, botón **Ejecutar ahora** e historial paginado.
- **Log:** final del log de cada run de tipo script.

Las pantallas se recargan al volver a ellas y cada 30 s (10 s en el detalle de un job).

## Requisitos

- bakman con la **API v1** (`routes/api.php`, Sanctum), en `/api/v1`.
- **Tailscale activo en el teléfono:** bakman solo se ve dentro de la tailnet (`http://100.76.255.29:8091`). Los builds permiten HTTP en claro (`usesCleartextTraffic` en Android y ATS en iOS) por eso mismo.

## Desarrollo

```bash
npm install
npx expo start          # Expo Go o emulador (a = Android)
npx expo start --web    # en el navegador
npm run typecheck && npx expo lint
```

El token se guarda en el llavero del teléfono (`expo-secure-store`). En web cae a `localStorage`, que solo sirve para desarrollo.

## Estructura

```
src/app/            rutas (expo-router)
  login.tsx
  (tabs)/           index (dashboard), jobs (monitor), settings
  job/[id].tsx      detalle + historial
  run/[id].tsx      log
src/lib/            api (cliente y tipos), session (auth), use-api, format, storage
src/components/     ui, job-row, run-row
```
