# MEMORY.md — Template restaurante — Pylar Labs
Memoria del proyecto entre sesiones. Máximo ~50 líneas: resume o elimina lo que ya no aporte.

## Estado actual
- Template de restaurantes/bares clonado de `template-landing` (Astro 7.4, React 19, Tailwind 4.3, shadcn/ui, TS, Node ≥ 22.23.4). Repo git local en `master` (sin remoto). Demo: «La Parrilla del Puerto».
- **001 contrato 1.0, 002 Menú y 003 Ubicación y horarios TERMINADAS** (2026-12-14; detalle en `specs/00x/`).
- **004 Galería TERMINADA** (T1-T7, 2026-12-15, contrato sin cambios): `Gallery.astro` entre Menú y Ubicación, solo con fotos; 2 columnas / 3 desde `md`, cuadradas, sin enlace ni visor; fixtures `site.gal.one.es` y `site.gal.five.en`; CI 22 variantes; check-dist sección 8. Verificación final: `test:schema` 1107, check-dist 51, ci-verify 68, compare-builds 17, typecheck 14, 14 builds con `SITE_DATA` + check-dist, `verify:ci` 22/22, `schema:export` sin diff; Chrome 320-1280 OK (T5).
- **005 Arreglos de cabecera y secciones TERMINADA** (commit edfe329) (2026-12-15, `odd/tasks/005-arreglos-cabecera-secciones.md`): cabecera con Galería y Ubicación (si existen) en orden de página, botón global píldora, `scroll-mt` en Nosotros/Contacto, h2 `text-3xl md:text-4xl`, bloque WhatsApp de Contacto en `primary`, `autocomplete` en el formulario; check-dist sección 8 exige los enlaces de la cabecera. T4: S1-S6 pasan, 22/22.
- **006 Rediseño de hero, nosotros y contacto TERMINADA** (2026-12-15, `odd/tasks/006-rediseno-hero-nosotros-contacto.md`, dos commits): hero con foto a sangre y overlay negro fijo (sin foto, `accent`), entrada CSS única; Nosotros 2 columnas con foto; Contacto sin formulario (WhatsApp protagonista, `tel:`/`mailto:`, sin dirección); flotante en `primary`; claves `ui.form.*`/`ui.info.*` borradas; check-dist secciones 9-12; fixture `site.photo.hero.es` → CI 23 variantes. Final: check-dist 81, `test:schema` 1138, typecheck 14, i18n 109, `verify:ci` 23/23; reviewer aprobado tras una tanda; Chrome 320-1280 OK.
- Proceso migrado de SDD a ODD (commit 929adfc). Solo verificado en Windows/Node 24: CI de Ubuntu sin ejecutar (sin remoto).

## Decisiones (y por qué)
- 2026-12-15: de SDD a ODD. `specs/` es historial; el trabajo nuevo va en `odd/tasks/`. Por qué: ODD pide el resultado y solo documenta lo grande.
- Menú obligatorio y central; categorías LIBRES, en el orden de los datos.
- Se mantienen ProductGrid, `theme.css`, shadcn/ui y la estructura de `site.config.ts`. Los dos templates no se sincronizan.
- Contrato propio 1.0 sin compatibilidad con 2.x. Negocio+ (multipágina) en la 006 como 1.1 compatible. CI de GitHub conservado.
- Contrato 1.0: forma en `AGENTS.md`; modo («consultar» por defecto) y moneda globales; un mensaje de WhatsApp por modo con `{dish}`; `schedule` texto libre ≤7; `location` (mapa solo https; sin `directionsUrl` → búsqueda Google Maps en `applyDefaults`); `gallery` 1-12; fotos `{url,alt}` (alt ≤120); anclas fijas `#inicio #nosotros #menu #contacto`, `#galeria`/`#ubicacion` solo con datos. Fuera services/testimonials/about.stats/products/productGridConfig/contact.address (rechazo con sustituto).
- Textos: botón «Reservar/Pedir/Consultar por WhatsApp» (es; equivalentes en/pt); pt `aria.openMenu` «Abrir navegação» (evita falso positivo con «Menu» en).
- 002: botón del plato siempre relleno `primary`; «tarjeta» en check-dist = todo el menú salvo `nav` y `<a>`; `.menu-bar-scroll` y `.dish-img` en `global.css`; cabecera 68,8 px frente a `--header-h` 68 (aceptado, ±1). «Smørrebrød» → ancla `sm-rrebr-d` (aceptado).
- 003: mapa sin aviso de cookies (riesgo del dueño); `title` del mapa fijo traducido; iframe sin `sandbox` (rompería los mapas), sin `allow`, `referrerpolicy="strict-origin"`; 2 columnas desde `md`; sección sin padding superior y `scroll-mt` = header + 1 rem; check-dist toma lo esperado de `applyDefaults`; `site.min.en.json` con solo `sections.location` sin datos.
- 004: componente que se oculta solo (patrón de `LocationHours`); sin claves nuevas (título neutro = `ui.nav.gallery`); reutiliza `.dish-img` (una sola regla de imagen rota, compartida con el menú); `width`/`height` 800 solo reservan la proporción (sin redimensionado); mismo padding y `scroll-mt` que Ubicación; check-dist compara `src`+`alt` por posición (admite URL repetidas) y prohíbe `a`/`script`/hover/transition y `#galeria` en la cabecera; las fixtures nuevas no llevan `sections` ni se tocan las `min*`.
- `check-setup` toma cualquier texto entre corchetes como placeholder (salvo `[]`, `[x]` y enlaces): en `AGENTS.md`/`MEMORY.md` escribir listas como `{...}[]` y evitar clases arbitrarias de Tailwind o marcas de tareas entre corchetes.
- 005 (decisiones de la persona): dos features, primero arreglos y luego rediseño; cabecera «Galería y Ubicación en el orden de la página» (Inicio se mantiene); bloque WhatsApp «usa el color principal de la paleta» (sin verde fijo). `scroll-mt` = `--header-h` en secciones con padding superior, `--header-h` + 1rem en las que no lo tienen. `lg` se mantiene: pt con 6 enlaces deja el nombre en ~356 px a 1024.
- 006 (persona): dirección «la evolutiva, con foto a sangre en el hero»; formulario «quítalo, WhatsApp como protagonista»; «overlay negro fijo» (excepción a la paleta: el `foreground` del cliente puede quedar en 4,5:1 y el overlay no llegaría); solape del flotante durante el scroll «acéptalo tal cual». Orquestador: hero sin foto `accent` (ya lo fijaban paleta y contrato); chip del hero `background/90` siempre; foto 16:9 única recortada; sin `viewport-fit=cover` (el `env(safe-area)` del flotante vale 0); 0,2 px de subpíxel a 375 aceptado.
- Roadmap: Negocio+ (multipágina, contrato 1.1 compatible) es la siguiente feature (antes numerada 006).

## Aprendizajes y errores a evitar
- GateGuard bloquea el primer Write/Edit de cada archivo: presentar los hechos y reintentar. `guard.mjs` exige `git add` y `git commit` en llamadas separadas. El orquestador no puede escribir en `specs/` (hook): lo marca quien commitea.
- Worktrees de agentes: arrancan desde `master` (commitear cada tanda antes de la siguiente); no tienen `node_modules` → junction con `mklink /J` y quitarlo SOLO con `cmd /c rmdir`. Pedir siempre «sin procesos en segundo plano». El agente `tester` no sirve aquí: usar `implementer` limitado al archivo de test.
- Agrupar fixtures nuevas y subida del recuento de CI en el mismo agente. Añadir campos a una fixture `min*` rompe `site-text-fields.test`.
- `check-dist` compara con los datos de `SITE_DATA`: ponerla también al ejecutarlo, no solo en el build (si no, falsos fallos).
- El título neutro de la galería en pt solo lo cubre `site-i18n.test.mjs` (sin build real). Sin fixture de 2 fotos.
- placehold.co: Chrome bloquea parte de sus respuestas (ERR_BLOCKED_BY_ORB) y `image-broken` no está rota de verdad; la foto rota se prueba forzando un 404 en el DOM.
- `z.enum` informa todo valor inválido como `invalid_value`; el `.max()` de Zod 4 corta antes de validar elementos (por eso `LIST_LIMITS`). Spread condicional no estrecha tipos opcionales.
- Astro no deja abrir un segundo `dev`/`preview`: servir las carpetas de `verify:ci` con un servidor estático de `node:http` (una a la vez). Sin lockfile, npm falla con `EALLOWREMOTE`. Temporales fuera del repo. Verificar los informes de los agentes.

## Próximos pasos
- Siguiente: Negocio+ (multipágina). Pendientes de la 006: `viewport-fit=cover` si se quiere respetar la muesca; botones `outline` de Contacto con borde 1,3:1 (el texto identifica el control); `primary` de una paleta clara queda en el límite (4,6:1); `site-errors.test.mjs:568` falla a veces por tiempo (33 s > 30 s).
- Lección: los agentes que ejecutan `verify:ci` deben redirigirlo a un log y contar filas ✅/❌; la herramienta lo pasa a segundo plano a los 180 s (no lanzar esperas propias).
- Mejora futura: botones de plato sin el nombre del plato para lectores de pantalla; mensajes de check-dist que fijan palabras de los tests.
- Restos a borrar a mano: `servicio-webs/scratch-build.log` y `scratch-nm-old` fuera del repo.
- Pendientes: hablante nativo para en/pt; instalar `gitleaks`; `npm audit` 4 moderadas heredadas; `AGENTS.md` largo (~76 líneas); contraste de 003 medido solo en es.
