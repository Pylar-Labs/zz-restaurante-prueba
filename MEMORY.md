# MEMORY.md — Template restaurante — Pylar Labs
Memoria del proyecto entre sesiones. Máximo ~50 líneas: resume o elimina lo que ya no aporte.

## Estado actual
- Template de restaurantes/bares clonado de `template-landing` (Astro 7.4, React 19, Tailwind 4.3, shadcn/ui, TS, Node ≥ 22.23.4). Repo git local en `master` (sin remoto). Demo: «La Parrilla del Puerto».
- **Spec 001 (contrato 1.0) TERMINADA** (2026-12-14).
- **Spec 002 Menú TERMINADA** (T1-T13, 2026-12-14): barra sticky de anclas (≥2 categorías), tarjetas con/sin foto/precio, botón WhatsApp en pestaña nueva, fuentes `@fontsource` (latin, 72,3 KB, `FONT_BUDGET_KB` 120) y tokens de design.md GLOBALES, `aria.menuCategories`, contrato sin cambios.
- **Spec 003 Ubicación y horarios TERMINADA** (T1-T13, 2026-12-14, 17 RF, contrato sin cambios): `LocationHours.astro` entre Menú y Contacto, `ui.place` (4 claves), 4 fixtures `site.loc.*`, CI 20 variantes, check-dist sección 7. Verificación final: `test:schema` 1094, check-dist 41, ci-verify 68, i18n 109, compare-builds 17, typecheck 14, `verify:ci` 20/20, `schema:export` sin diff; Chrome 320-1280 OK (T10). Solo en Windows/Node 24: CI de Ubuntu sin ejecutar (sin remoto).
- Fuera de spec, aprobado: `Contact.astro` con `min-w-0` y `overflow-wrap:anywhere`. A 320 px el email de la demo se parte a mitad de palabra (aceptado).

## Decisiones (y por qué)
- 2026-12-15: el proyecto pasó de SDD a ODD. Los `specs/` anteriores son historial; el trabajo nuevo va en `odd/tasks/`. Por qué: ODD pide el resultado y solo documenta lo grande.
- Menú obligatorio y central; categorías LIBRES, en el orden de los datos.
- Se mantienen ProductGrid, `theme.css`, shadcn/ui y la estructura de `site.config.ts` (probados en el landing). Los dos templates no se sincronizan.
- Contrato propio 1.0 sin compatibilidad con 2.x. Negocio+ (multipágina) en la 006 como 1.1 compatible. CI de GitHub conservado.
- Contrato 1.0: forma en `AGENTS.md`; modo («consultar» por defecto) y moneda globales; un mensaje de WhatsApp por modo con `{dish}`; `schedule` texto libre ≤7; `location` (mapa solo https; sin `directionsUrl` → búsqueda Google Maps en `applyDefaults`); `gallery` 1-12; fotos `{url,alt}` (alt ≤120) también en hero/about; anclas fijas `#inicio #nosotros #menu #contacto`, `#galeria`/`#ubicacion` solo con datos. Fuera services/testimonials/about.stats/products/productGridConfig/contact.address (rechazo con sustituto).
- Hasta la 004: enlazar `#galeria` desde el hero valida pero falla check-dist.
- Textos: botón «Reservar/Pedir/Consultar por WhatsApp» (es; equivalentes en/pt); pt `aria.openMenu` «Abrir navegação» (evita falso positivo con «Menu» en).
- 002: botón del plato siempre relleno `primary`; «tarjeta» en check-dist = todo el menú salvo `nav` y `<a>` (sin hover/transition); clases `.menu-bar-scroll` y `.dish-img` en `global.css`; cabecera 68,8 px frente a `--header-h` 68 (aceptado, ±1). «Smørrebrød» → ancla `sm-rrebr-d` (aceptado).
- 003: mapa sin aviso de cookies ni consentimiento (aceptado, riesgo del dueño); `title` del mapa fijo traducido, sin nombre del negocio; iframe sin `sandbox` (rompería los mapas), sin `allow` y `referrerpolicy="strict-origin"`; rótulos `h3` «Horarios»/«Dirección» distintos del subtítulo de sección; 2 columnas desde `md`, una sola parte centrada al ancho de columna; sección sin padding superior (hueco con el menú 192→96 px; el `pb-24` del menú es para el WhatsApp flotante) y `scroll-mt` = header + 1 rem; check-dist toma lo esperado de `applyDefaults` (no detecta un error en el propio `href` por defecto); `site.min.en.json` con solo `sections.location` sin datos (excepción en `site-text-fields.test`). Decisiones del `/clarify` las tomó el orquestador por delegación de la persona.
- `check-setup` toma cualquier texto entre corchetes como placeholder (salvo `[]`, `[x]` y enlaces): en `AGENTS.md`/`MEMORY.md` escribir listas como `{...}[]` y evitar clases arbitrarias de Tailwind o marcas de tareas entre corchetes.
- Roadmap: 004 Galería → 005 Hero/About/Contacto + cabecera (incluye enlace «Ubicación» en la cabecera) → 006 Negocio+.

## Aprendizajes y errores a evitar
- GateGuard bloquea el primer Write/Edit de cada archivo: presentar los hechos y reintentar. `guard.mjs` exige `git add` y `git commit` en llamadas separadas. El hook de `rtk` reescribe comandos git y el clasificador de auto mode a veces rechaza el primer intento.
- Worktrees de agentes: arrancan desde `master` (commitear cada tanda antes de la siguiente; no marcar `tasks.md` en ellos: lo hace quien fusiona); no tienen `node_modules` → junction con `mklink /J` y quitarlo SOLO con `cmd /c rmdir` (desde Git Bash, vía `powershell -Command`). Pedir siempre «sin procesos en segundo plano». El agente `tester` no sirve aquí: usar `implementer` limitado al archivo de test.
- Agrupar en un mismo agente las fixtures nuevas y la subida del recuento de CI evita el fallo tolerado. Añadir campos a una fixture `min*` rompe `site-text-fields.test` (exige `sections` ausente): el plan debe revisar los tests que leen las fixtures que toca.
- `z.enum` informa todo valor inválido como `invalid_value`; el `.max()` de Zod 4 corta antes de validar elementos (por eso `LIST_LIMITS`). Spread condicional no estrecha tipos opcionales.
- Astro no deja abrir un segundo `dev`/`preview`; para revisar varias variantes en Chrome, servir las carpetas de `verify:ci` con un servidor estático (una a la vez). Sin lockfile, npm falla con `EALLOWREMOTE`. Temporales fuera del repo.
- Agentes: verificar sus informes antes de usarlos.

## Próximos pasos
- Siguiente: spec 004 Galería (`/spec`).
- Pendiente para la 005: h2 de secciones en `text-4xl` fijo frente a `text-3xl md:text-4xl` del diseño; bloque «Escribinos por WhatsApp» blanco sobre `#25D366` (1,98:1); títulos de hero/about/contacto tapados por la cabecera; aviso de autocomplete del formulario.
- Mejora futura: botones de plato sin el nombre del plato para lectores de pantalla; mensajes de check-dist que fijan palabras de los tests.
- Restos a borrar a mano: `servicio-webs/scratch-build.log` y `scratch-nm-old` fuera del repo.
- Pendientes: hablante nativo para en/pt (incluye `ui.place`); instalar `gitleaks`; `npm audit` 4 moderadas heredadas; `AGENTS.md` largo (~75 líneas); `/review-parallel` opcional de 001-003; contraste de 003 medido solo en es.
