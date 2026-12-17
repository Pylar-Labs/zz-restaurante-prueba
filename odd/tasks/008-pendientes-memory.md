# ODD 008 — Pendientes de MEMORY.md
Estado: en curso · Rama: master (como 001-007) · Entrega: ask-on-risk (sin commits salvo que la persona los pida)
Siguiente paso: T1 (implementer) y T6 (researcher) en paralelo; pregunta a la persona sobre S3.

## Specs
> Alcance = los 13 pendientes de «Próximos pasos» de `MEMORY.md` (2026-12-16), tal como están escritos allí. Lo que exige una decisión, una persona o una acción fuera del repo queda nombrado, no se inventa.
- S1: «`viewport-fit=cover` si se quiere respetar la muesca». Meta `viewport` con `viewport-fit=cover` en todas las páginas y el botón flotante (y lo fijo en los bordes) respetando `env(safe-area-inset-*)`. Check: check-dist (meta presente en las 3 páginas) + build. Sin Chrome en esta sesión (MCP caído): sin medición visual.
- S2: «botones `outline` de Contacto con borde 1,3:1». Borde con contraste ≥ 3:1 (WCAG 1.4.11) según `docs/design.md`. La persona eligió «opcion 1» (L10): variante `outline` de `button.tsx` con `border-muted-foreground` (afecta a Contacto y al CTA secundario del hero). Check: check-dist exige el token en los botones `outline` + build.
- S3: «`primary` de una paleta clara queda en el límite (4,6:1)». La persona eligió «opcion 1» (L6): check-dist falla si el contraste de `primary` con `primary-foreground` de la paleta construida baja de 4,5:1. Check: test RED en check-dist.test + check-dist sobre la demo y las variantes de CI.
- S4: «botones de plato sin el nombre del plato para lectores de pantalla». Nombre accesible del botón de WhatsApp de cada plato con el nombre del plato, texto en `ui-text.ts` es/en/pt. Check: check-dist + `site-i18n.test`.
- S5: «contraste de 003 medido solo en es». Prueba de que en/pt usan los mismos colores que es en `#ubicacion` (comparación estática de builds; Chrome no disponible).
- S6: «`site-errors.test.mjs:568` falla a veces por tiempo (33 s > 30 s)». Que no falle por tiempo. Check: `npm run test:schema` dos veces.
- S7: «mensajes de check-dist que fijan palabras de los tests». Los tests de check-dist no dependen de la redacción completa del mensaje. Check: `check-dist.test` verde.
- S8: «instalar `gitleaks`». Check: `gitleaks version` y `guard.mjs` lo ejecuta.
- S9: «`npm audit` 4 moderadas heredadas». Investigar y corregir sin dependencias nuevas; actualizar existentes exige `compare-builds`. Decisión si no hay arreglo limpio.
- S10: «CI de Ubuntu sin ejecutar (sin remoto)». Necesita un remoto de GitHub: decisión y acción de la persona.
- S11: «hablante nativo para en/pt». Solo una persona: fuera del alcance de un agente.
- S12: «`AGENTS.md` largo (~76 líneas)». Condensar sin perder reglas. Al final (las otras tareas lo tocan).
- S13: «`servicio-webs/scratch-build.log` y `scratch-nm-old` fuera del repo». Borrado a mano por la persona (borrado recursivo denegado a los agentes).

## Tasks
- [x] T1 (S4) riesgo:medium ruta:implementer {archivos: src/components/sections/DishCard.astro, ProductGrid.astro/FeaturedMenu.astro si pintan el botón, src/content/ui-text.ts, scripts/check-dist.mjs, scripts/check-dist.test.mjs, scripts/site-i18n.test.mjs} commit: —
- [x] T2 (S1) riesgo:medium ruta:implementer {archivos: src/layouts/Layout.astro, src/styles/global.css, scripts/check-dist.mjs, scripts/check-dist.test.mjs} commit: —
- [x] T3 (S6) riesgo:medium ruta:implementer {archivos: scripts/site-errors.test.mjs} commit: —
- [x] T4 (S7) riesgo:medium ruta:implementer {archivos: scripts/check-dist.test.mjs} commit: —
- [x] T5 (S8) riesgo:medium ruta:implementer {archivos: ninguno del repo} commit: —
- [ ] T6 (S9) riesgo:high (dependencias/entorno) ruta:researcher → implementer {archivos: package.json, package-lock.json} commit: —
- [x] T7 (S2) riesgo:medium ruta:designer → implementer {archivos: docs/design.md, src/components/sections/Contact.astro o theme.css según la propuesta} commit: —
- [x] T8 (S3) riesgo:medium ruta:implementer (tras T2-T5: comparte check-dist) {archivos: scripts/check-dist.mjs, scripts/check-dist.test.mjs, AGENTS.md (frase de check-dist)} commit: —
- [x] T9 (S5) riesgo:passive ruta:verifier commit: —
- [ ] T10 (S10) ruta:persona commit: —
- [ ] T11 (S11) ruta:persona commit: —
- [ ] T12 (S12) riesgo:passive ruta:orquestador {archivos: AGENTS.md} commit: —
- [ ] T13 (S13) ruta:persona commit: —

## Verification
- `npm run test:schema` · `node --test scripts/check-dist.test.mjs` · `node --test scripts/site-i18n.test.mjs` · `npm run test:typecheck` · `npm run build` + `node scripts/check-dist.mjs` (con `SITE_DATA` también al ejecutarlo: demo, `site.min.json`, `site.max.json`, `site.negocio.es.json`) · `npm run verify:ci -- --out <carpeta en %TEMP%>` redirigido a un log, contando filas ✅/❌ (26) · `node scripts/check-setup.mjs` sin ✗.

## Known environmental failures
- `site-errors.test.mjs:568` falla a veces por tiempo (33 s > 30 s) hasta que cierre T3.
- MCP de Chrome DevTools sin conexión en esta sesión: sin verificación visual.

## Log
- L1: "quita esa linea y hace los 13 puntos pendientes" (2026-12-16; la línea = «Siguiente: Negocio+» de `MEMORY.md`, ya quitada). 13 tareas: 7 para agentes, 1 tras decisión de diseño, 5 que dependen de la persona o de acciones fuera del repo.
- L2: (2026-12-16) Pregunta a la persona sobre S3 (pendiente): check-dist falla si `primary` < 4,5:1 / solo aviso / dejarlo.
- L3: (2026-12-16) T7, designer (sin Chrome, cálculo a mano ±0,05): borde actual `border-input` 1,31:1. A) `border-muted-foreground` ~5,96:1 (recomendada; en `button.tsx` afecta también al CTA secundario del hero, o solo en `Contact.astro`); B) `border-foreground/60` ~4,0:1 (depende de la paleta); C) documentar la excepción. Pregunta en cola tras S3.
- L4: (2026-12-16) T6, researcher sin shell: sin datos; verifier `npm audit` (solo lectura): 4 moderadas, todas de producción por la cadena `astro 7.4.12 → svgo 4.1.0 → css-select 6.0.0 → css-what 7.0.0` (GHSA-4x64-245j-54h4, GHSA-2xp8-p559-r942, GHSA-9j36-46c5-8qff; corregido en css-what ≥ 8.1.0). Se ejecuta solo en build. `npm audit fix --dry-run` (astro 7.5.2, vite 8.4.4…) no cierra ninguna; svgo@latest 4.1.0 sigue pidiendo css-what ^7. Único arreglo: `overrides` css-what ^8.1.0 fuera del rango de css-select (sin probar) → decisión de la persona, en cola. Salidas en el scratchpad (`audit.json`, `fix-dry.json`). package.json/lock sin cambios.
- L5: (2026-12-16) T1 GREEN (implementer, sin commit): `aria-label` = `ui.aria.dishButton` «{label}: {dish}» (es/en/pt) en `DishCard.astro` (menú y destacados). RED `check-dist.test` 1 fallo → GREEN 119/0; `site-i18n` 110/0 (recuento 26 claves; `dishButton` exceptuada de «no repite el español»: solo marcadores); `test:schema` 1191/0; typecheck sin errores; build + check-dist demo, `negocio.pt`, `max` sin problemas; `verify:ci` 26/26; `check-setup` sin ✗. Orquestador comprobó por `grep` el componente y las 3 claves. Siguiente: un implementer con T2, T4, T3, T5 en serie (paso 0 repite T1).
- L6: (2026-12-16) Persona, sobre S3: «opcion 1» (check-dist falla si `primary` baja de 4,5:1 frente a su texto). T8 pasa a implementer, después de T2-T5.
- L7: (2026-12-16) T2, T4, T3, T5 GREEN (implementer, sin commit). Paso 0 repite T1 (`check-dist.test` 119/0, `test:schema` 1191/0 → T1 `[x]`). T2: `viewport-fit=cover` en `Layout.astro` + `max(…, env(safe-area-inset-*))` en cabecera, panel del desplegable y `WhatsAppFloat.astro` (`right`); check-dist exige el meta en las 3 páginas (RED → GREEN); el safe-area de los componentes no lo comprueba check-dist. T4: 27 regex de `check-dist.test` reducidas al dato distintivo; sin pruebas de mutación (riesgo menor: una regex más corta podría casar con otro error). T3: trabajo inherente (>3000 pares), límite interno 30 → 60 s con comentario; `test:schema` 1192/0 dos veces. T5: `winget` Gitleaks.Gitleaks 8.30.1 sin elevación; `gitleaks version` y el comando de `guard.mjs` OK con el PATH ajustado (la shell abierta no lo refresca). Final: `check-dist.test` 120/0, `site-i18n` 110/0, typecheck 14/0, build + check-dist demo/min/max/negocio.es sin problemas, `verify:ci` 26/26, `check-setup` sin ✗. Sin Chrome: muesca sin verificación visual.
- L8: (2026-12-16) T9, verifier (estático, builds de `verify:ci` de L7: `dist-max`, `.en`, `.pt`): `#ubicacion` con 37 elementos y la misma estructura; clases de color, tamaño y peso idénticas elemento a elemento (0 diferencias); solo cambia el `title` del iframe; CSS byte a byte idéntico (mismo sha256). El contraste medido en es (003) vale para en/pt. No medido renderizado (sin Chrome).
- L9: (2026-12-16) T8 GREEN (mismo implementer, sin commit; RED no observado por separado: check y test escritos a la vez, los casos de fallo solo dan status 1 con el check). check-dist lee `--primary`/`--primary-foreground` del CSS de dist (formato «H S% L%», `shortcut:` anotado; otro formato falla con mensaje), WCAG ≥ 4,5:1; demo 5,30:1. Test: claro falla, oscuro pasa, hex ilegible falla. `check-dist.test` 121/0 (repite T2/T4), `test:schema` 1193/0 x2 (repite T3), typecheck 14/0, build + check-dist demo/min/max/negocio.es sin problemas, `verify:ci` 26/26, `check-setup` sin ✗. Orquestador leyó el check (check-dist.mjs:742-765). → T2, T3, T4, T5 `[x]`.
- L10: (2026-12-17) Persona, sobre S2: «opcion 1» (A en toda la variante `outline`, `button.tsx`). Designer actualiza `docs/design.md`; después, implementer.
- L11: (2026-12-17) Designer: regla en `docs/design.md` (Paleta: borde `outline` = `muted-foreground`, ~5,96:1 demo, cálculo a mano; requisito para el generador ≥ 3:1 sobre `muted` y `accent`, sin comprobar en este template: anotado para la persona, no amplía alcance). T7 GREEN (implementer, sin commit): `button.tsx:14` `border-muted-foreground`; check-dist exige el token en `tel:`/`mailto:` de Contacto (el hero no se comprueba). RED → GREEN `check-dist.test` 122/0 (repite T8); `site-i18n` 110/0; `test:schema` 1194/0; typecheck 14/0; build + check-dist demo/min/max/negocio.es sin problemas; `verify:ci` 26/26; `check-setup` sin ✗. Orquestador leyó `button.tsx:14`. → T7, T8 `[x]`.
- L12: (2026-12-17) Persona: «hace los commit y crea el proyecto en github en la organizacion pylarlabs como privado, y por de los avisos hace la opcion 1». Plan en serie: (A) commits de T1-T8 + docs; (B) T6 `overrides` css-what ^8.1.0 (riesgo alto: build + `compare-builds` + `verify:ci`, UN reviewer, commit propio); (C) `gitleaks` sobre todo el historial, repo privado `pylarlabs/template-restaurante` con `gh`, push de `master` y resultado del CI de Ubuntu (S10). T12 (orquestador) entre A y C.
