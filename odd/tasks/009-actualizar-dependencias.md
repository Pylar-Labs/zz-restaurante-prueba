# ODD 009 — Actualizar astro y dependencias
Estado: hecho · Rama: master (como 001-008) · Entrega: ask-on-risk (sin commits salvo que la persona los pida)
Siguiente paso: ninguno (commit 007e2dd subido, CI verde).

## Specs
- S1: «actualiza astro». astro 7.4.12 → 7.5.2 (última, misma major). Check: `npm ls astro`, build + `compare-builds` frente a la base, tests.
- S2: «y lo que recomiendes». Recomendación del orquestador: subir a su última versión dentro de la major todas las directas desactualizadas: @astrojs/react 7.1.10, @tailwindcss/vite y tailwindcss 4.3.5, tailwind-merge 3.7.3, react y react-dom 19.3.1, @types/react 19.3.4, @types/react-dom 19.3.0, lucide-react 1.94.0, @types/node 22.20.8. Fuera: typescript 7 (incompatible con @astrojs/check 0.9.12, peer ^5 || ^6) y @types/node 26 (los tipos deben corresponder al mínimo de `engines`, Node 22). Los rangos `^` de `package.json` suben al nuevo mínimo. Probar a quitar el `overrides` de css-what (regla de AGENTS.md); svgo@latest sigue pidiendo css-what ^7, así que se espera que haga falta mantenerlo.
- Check común: ninguna diferencia de `compare-builds` sin explicar; `npm audit` 0.

## Tasks
- [x] T1 (S1, S2) riesgo:high (dependencias/entorno) ruta:implementer {archivos: package.json, package-lock.json} commit: 007e2dd
- [x] T2 (S1, S2) riesgo:high ruta:reviewer (contexto fresco, base a42220f) commit: —

## Verification
- Base: build de la demo en a42220f copiado a una carpeta en %TEMP% ANTES de actualizar.
- `npm ls astro @astrojs/react react tailwindcss lucide-react css-what` · `npm audit` (también `--omit=dev`)
- `npm run test:schema` · `node --test scripts/compare-builds.test.mjs` · `npm run test:typecheck`
- `npm run build` + `node scripts/check-dist.mjs` (con `SITE_DATA` también al ejecutarlo: demo, `scripts/fixtures/site.min.json`, `site.max.json`, `site.negocio.es.json`)
- `node scripts/compare-builds.mjs <base> dist` y explicar cada diferencia
- `npm run verify:ci -- --out <carpeta en %TEMP%>` redirigido a un log, contando filas ✅/❌ (26) · `node scripts/check-setup.mjs` sin ✗

## Known environmental failures
- MCP de Chrome DevTools sin conexión en esta sesión: sin comprobación visual a 375/1280 px (la sustituye `compare-builds`).

## Log
- L1: "actualiza astro y lo que recomiendes" (2026-12-17). 2 tareas: actualización (implementer) y revisión independiente.
- L2: (2026-12-17) verifier, solo lectura, Node 24.15.0 y npm 12.2.0: desactualizadas solo las directas de S2 (todas dentro de su major salvo typescript 7.0.2 y @types/node 26.6.12); `npm audit` 0 con el override; astro 7.5.2 engines node >=22.23.4 (sin cambios); @astrojs/react 7.1.10 pide como peer oxc-transform-react >=0.145.0 <0.157.0.
- L3: (2026-12-17) T1 GREEN (implementer, sin commit): versiones de S2 instaladas, sin conflictos de peer ni `--force`. Override css-what: sin él, css-what 7.0.0 y `npm audit` 4 moderadas → restaurado ^8.1.0, audit 0 (sigue haciendo falta). `test:schema` 1194/0, `compare-builds.test` 17/0, typecheck 14/0, build + check-dist demo/min/max/negocio.es sin problemas (primary 5,30:1), `verify:ci` 26/26, `check-setup` sin ✗. `compare-builds` base→nueva: contenido sin diferencias, 0 espacios perdidos; cambian `generator` (v7.5.2), CSS de Tailwind 4.3.5 (+109 B: espacios en `var()`, `margin-trim`, `:-moz-focusring`, pila de reserva del preflight anulada por `--default-font-family`), woff2 idénticas; JS cliente 191520 → 219956 B (+28 KB, causa sin verificar → T2). Orquestador leyó `package.json`. Chrome no disponible.
- L4: (2026-12-17) T2 reviewer (contexto fresco, base a42220f): APROBADO CON OBSERVACIONES. Repite `npm ci` (lock idempotente, sha256 igual), audit 0 (también `--omit=dev`), `test:schema` 1194/0, `compare-builds.test` 17/0, typecheck 14/0, build + check-dist demo/negocio.es/min/max sin problemas, `compare-builds` sin diferencias; sin override vuelven 4 moderadas. JS +28 KB: `client.*.js` es el cliente de react-dom que emite @astrojs/react sin islas (ningún `client:` en `src/`, ninguna página lo referencia): no se descarga; el aumento viene de react-dom 19.3 (`ViewTransition`), no de lucide ni de un build de desarrollo. CSS 4.3.5 sin efecto visual (el `:-moz-focusring` deja sin contorno automático un iframe en Firefox: marginal). Observaciones bajas, sin cambio: dos `rolldown` (1.4.0 para @astrojs/vite-plugin-astro, 1.5.1 para astro/vite; upstream); `client.*.js` muerto de 215 KB en `dist` (ya existía). Sin repetir: `verify:ci`, `check-setup`, Node 22.23.4/Ubuntu. Orquestador: `AGENTS.md` Stack «Astro 7.5».
- L5: (2026-12-17) Persona: «si» (commit de package.json, package-lock.json y AGENTS.md y push). Commit `007e2dd` (3 archivos; gitleaks sin hallazgos), push a42220f..007e2dd sin force. CI run 50093096885 success: Node 22.23.4 (6m8s) y Node 24 (4m50s), 26 variantes. MEMORY.md y documentos 008/009 quedan sin commit.
