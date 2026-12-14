# MEMORY.md — Template restaurante — Pylar Labs
Memoria del proyecto entre sesiones. Máximo ~50 líneas: resume o elimina lo que ya no aporte.

## Estado actual
- Template de restaurantes/bares clonado de `template-landing` (Astro 7.4, React 19, Tailwind 4.3, shadcn/ui, TS, Node ≥ 22.23.4). Repo git local en `master` (sin remoto). Demo: «La Parrilla del Puerto».
- **Spec 001 (contrato 1.0) TERMINADA** (2026-12-14).
- **Spec 002 Menú TERMINADA** (T1-T13, 2026-12-14): barra sticky de anclas (≥2 categorías), tarjetas con/sin foto/precio, botón WhatsApp en pestaña nueva, fuentes `@fontsource` (latin, 72,3 KB, `FONT_BUDGET_KB` 120) y tokens de design.md GLOBALES, `aria.menuCategories`, contrato sin cambios. Verificación final: `test:schema` 1077, compare-builds 17, `test:typecheck` 14, build + check-dist en 9 variantes y `verify:ci` 16/16 en verde; `schema:export` sin diff; Chrome 320-1280 OK (T10, dos pasadas). Cada tanda revisada por reviewer.
- Fuera de spec, aprobado: `Contact.astro` con `min-w-0` y `overflow-wrap:anywhere` (desbordaba a 320 px y con email largo). A 320 px el email de la demo se parte a mitad de palabra (aceptado).

## Decisiones (y por qué)
- Menú obligatorio y central; categorías LIBRES, en el orden de los datos.
- Se mantienen ProductGrid, `theme.css`, shadcn/ui y la estructura de `site.config.ts` (probados en el landing). Los dos templates no se sincronizan.
- Contrato propio 1.0 sin compatibilidad con 2.x. Negocio+ (multipágina) en la 006 como 1.1 compatible. CI de GitHub conservado.
- Contrato 1.0: forma en `AGENTS.md`; modo («consultar» por defecto) y moneda globales; un mensaje de WhatsApp por modo con `{dish}`; `schedule` texto libre ≤7; `location` (mapa solo https; sin `directionsUrl` → búsqueda Google Maps en `applyDefaults`); `gallery` 1-12; fotos `{url,alt}` (alt ≤120) también en hero/about; anclas fijas `#inicio #nosotros #menu #contacto`, `#galeria`/`#ubicacion` solo con datos. Fuera services/testimonials/about.stats/products/productGridConfig/contact.address (rechazo con sustituto).
- Hasta las specs 003/004: enlazar `#galeria`/`#ubicacion` desde el hero valida pero falla check-dist (aceptado; demo y fixtures enlazan `#contacto`).
- Textos: botón «Reservar/Pedir/Consultar por WhatsApp» (es; equivalentes en/pt); pt `aria.openMenu` «Abrir navegação» (evita falso positivo con «Menu» en).
- 002: botón del plato siempre relleno `primary`; «tarjeta» en check-dist = todo el menú salvo `nav` y `<a>` (sin hover/transition); clases `.menu-bar-scroll` y `.dish-img` en `global.css`; cabecera 68,8 px frente a `--header-h` 68 (aceptado, ±1). «Smørrebrød» → ancla `sm-rrebr-d` (aceptado).
- `check-setup` toma cualquier texto entre corchetes como placeholder (salvo `[]`, `[x]` y enlaces): en `AGENTS.md`/`MEMORY.md` escribir listas como `{...}[]` y evitar clases arbitrarias de Tailwind o marcas de tareas entre corchetes.
- Roadmap: 003 Ubicación+horarios → 004 Galería → 005 Hero/About/Contacto + cabecera → 006 Negocio+.

## Aprendizajes y errores a evitar
- GateGuard bloquea el primer Write/Edit de cada archivo: presentar los hechos y reintentar. `guard.mjs` exige `git add` y `git commit` en llamadas separadas. El hook de `rtk` reescribe comandos git y el clasificador de auto mode a veces rechaza el primer intento.
- Worktrees de agentes: arrancan desde `master` (commitear cada tanda antes de la siguiente; no marcar `tasks.md` en ellos: lo hace quien fusiona); no tienen `node_modules` → junction con `mklink /J` (o `New-Item -ItemType Junction`) y quitarlo SOLO con `cmd /c rmdir`. Pedir siempre «sin procesos en segundo plano». El agente `tester` no sirve aquí (tests en `scripts/*.test.mjs`): usar `implementer` limitado al archivo de test.
- Tareas paralelas cuyo criterio depende de otra tarea paralela (T8 y la precarga de T7) necesitan un fallo tolerado explícito; añadir fixtures rompe el test de CI hasta subir el recuento.
- `z.enum` informa todo valor inválido como `invalid_value`; el `.max()` de Zod 4 corta antes de validar elementos (por eso `LIST_LIMITS`). Spread condicional no estrecha tipos opcionales.
- Astro no deja abrir un segundo `dev`/`preview`. Sin lockfile, npm falla con `EALLOWREMOTE`. Temporales fuera del repo.
- Agentes: verificar sus informes antes de usarlos.

## Próximos pasos
- **Spec 003 Ubicación+horarios CLARIFICADA** (2026-12-14, 17 RF, sin cambio de contrato): 34 hallazgos de `/clarify` resueltos por el orquestador (la persona delegó). Claves: rótulos `h3` «Horarios»/«Dirección» ≠ subtítulo de sección (se muestra si viene); 2 columnas desde 768 px; una sola parte centrada al ancho de columna; mapa sin cookies/consentimiento (aceptado), `title` fijo traducido, sin permisos extra y referente solo origen, sin `sandbox`; `scroll-mt`; check-dist gana reglas de la sección; 4 fixtures nuevas. `design.md` línea de Ubicación actualizada. **Plan APROBADO** (2026-12-14): componente `LocationHours.astro`, `ui.place` (4 claves, i18n 34→38), fixtures `site.loc.*` (4) + título sin datos en `site.min.en.json`, CI 16→20, check-dist sección 7 (+12 casos). **Tareas APROBADAS** (T1-T13): T1→T2 en serie, tanda A `[P]` T3-T8 (ci-verify.test en rojo hasta fusionar), cierre T9-T13. **T1-T2 HECHAS** (reviewer OK con menores; pendiente para T10: hueco vertical Menú→Ubicación ~192 px, mismo fondo). Siguiente: tanda A T3-T8 en worktrees.
- `docs/design.md` alineado con la 002 (2026-12-14, `/design` ajuste aprobado; incluye `pb-24` móvil del menú). Pendiente para la 005: h2 de secciones en `text-4xl` fijo frente a `text-3xl md:text-4xl` del diseño.
- Para la 005: bloque «Escribinos por WhatsApp» blanco sobre `#25D366` (1,98:1); títulos de hero/about/contacto tapados por la cabecera; aviso de autocomplete del formulario.
- Mejora futura: botones de plato sin el nombre del plato para lectores de pantalla.
- Restos a borrar a mano: carpeta vacía `.claude/worktrees/agent-a763664e20bd1831a`; `servicio-webs/scratch-build.log` y `scratch-nm-old` fuera del repo.
- Pendientes: hablante nativo para en/pt; instalar `gitleaks`; `npm audit` 4 moderadas heredadas; `AGENTS.md` largo (~74 líneas); `/review-parallel` opcional de 001/002.
