# ODD 005 — Arreglos de cabecera y secciones (sin rediseño)
Estado: hecho · Rama: master (como 001-004) · Entrega: ask-on-risk · Commit: edfe329 (T1-T4 en un único commit, pedido por la persona)
Siguiente paso: feature de rediseño de hero/nosotros/contacto.

## Specs
> Alcance aceptado por la persona: «primero los arreglos y después el rediseño, en dos features». Los arreglos son la lista pendiente de 002-004 que se le presentó (L2). Nada de rediseño visual (foto del hero, overlay, composición): eso es la feature siguiente.
- S1: la cabecera (escritorio y desplegable móvil) enlaza también a Galería y Ubicación cuando esas secciones existen, en el orden de la página; nunca a una sección que no existe. El menú horizontal aparece desde el ancho que salga de recalcularlo con el enlace más largo de es/en/pt (hoy `lg`). Decisión de la persona: «Galería y Ubicación en el orden de la página» → Inicio · Nosotros · Menú · Galería · Ubicación · Contacto (Inicio se mantiene; Galería y Ubicación solo si la sección existe; textos `ui.nav.gallery` y `ui.nav.location`, ya en es/en/pt). Ejemplo: `site.min.json` (sin galería ni ubicación) → 4 enlaces como hoy; demo (con las dos) → 6. Check: `node --test scripts/check-dist.test.mjs` + `verify:ci` 22/22 + Chrome (protocolo «Cabecera» de `AGENTS.md`).
- S2: el botón de la cabecera usa el botón global (`buttonVariants`: `rounded-full`, ≥ 44 px), no el `rounded-lg` ad hoc. Check: build + Chrome (altura de la cabecera constante ±1 px).
- S3: al saltar a `#nosotros` y `#contacto` (cabecera, URL o botón del hero) el título no queda tapado por la cabecera: `h2` con `getBoundingClientRect().top` ≥ `--header-h` a 375 y 1280 px. Check: Chrome.
- S4: el bloque «Escribinos por WhatsApp» de Contacto cumple contraste ≥ 4.5:1 en su texto (hoy blanco sobre `#25D366`, 1,98:1). Decisión de la persona: «usa el color principal de la paleta» → fondo `primary` y texto `primary-foreground` (tokens de `theme.css`), sin `#25D366` ni otro color fijo en el componente; `docs/design.md` no cambia. Check: medida de contraste en Chrome (demo) y `grep` sin `#25D366` en `Contact.astro`.
- S5: los h2 de todas las secciones usan la escala de `docs/design.md`, `text-3xl md:text-4xl` (hoy `text-4xl` fijo). Check: build + `grep` sin `text-4xl` fijo en los h2 de secciones.
- S6: el formulario de contacto (maqueta, no envía) no genera el aviso de `autocomplete` en la consola: los campos llevan su `autocomplete` (nombre, email; asunto y mensaje `off`). Check: Chrome, consola sin `[issue]` de autocomplete.

## Tasks
- [x] T1 (S1, S2) riesgo:medium ruta:implementer {archivos: src/pages/index.astro, scripts/check-dist.mjs, scripts/check-dist.test.mjs} commit: — (sin commit, no pedido)
- [x] T2 (S3, S5, S6) riesgo:medium ruta:implementer {archivos: src/components/sections/About.astro, Contact.astro, ProductGrid.astro, Gallery.astro, LocationHours.astro} commit: — (sin commit, no pedido; efectos visuales pendientes de T4)
- [x] T3 (S4) riesgo:medium ruta:implementer, junto con T2 (L5) {archivos: src/components/sections/Contact.astro} commit: — (contraste pendiente de medir en T4)
- [x] T4 (S1-S6) riesgo:medium ruta:verifier: Chrome (protocolo «Cabecera» de `AGENTS.md` + S3, S4, S6) y verificación automática completa. Después el orquestador actualiza `AGENTS.md` (sección 8 de `check-dist`, enlaces de la cabecera) y `MEMORY.md`. commit: —

## Verification
- `npm run test:schema`
- `node --test scripts/check-dist.test.mjs`
- `npm run test:typecheck`
- `npm run build` + `node scripts/check-dist.mjs`
- `npm run verify:ci -- --out <carpeta fuera del repo>` (22/22)
- Chrome: protocolo «Cabecera» de `AGENTS.md` (tres nombres, es/en/pt, 375/768/1023/1024/1280 y 812×375 con el desplegable), S3, S4, S6.

## Known environmental failures
- (ninguno conocido). placehold.co: Chrome bloquea parte de sus respuestas (ERR_BLOCKED_BY_ORB); no es fallo.

## Log
- L1: "podemos seguir como task de odd"
- L2: (2026-12-15) La persona eligió «primero los arreglos y después el rediseño, en dos features». Lista presentada: títulos tapados por la cabecera, h2 `text-4xl` fijo frente a `text-3xl md:text-4xl`, bloque de WhatsApp 1,98:1, aviso de autocomplete, enlaces de Ubicación y Galería en la cabecera con recálculo del ancho `lg`, botón de la cabecera `rounded-lg`.
- L3: S1 invierte la regla de la 004 (check-dist sección 8: «sin `href="#galeria"` en `<header>`»), que existía solo hasta la 005 (spec 004, RF-9).
- L4: (2026-12-15) S1 decidido por la persona: «Galería y Ubicación en el orden de la página».
- L5: (2026-12-15) S4 decidido por la persona: «usa el color principal de la paleta». T3 se une a T2 (mismo archivo `Contact.astro`, mismo implementer). Fuera de alcance, para el rediseño: el botón flotante de WhatsApp probablemente usa el mismo verde fijo.
- L6: (2026-12-15) T1 GREEN. RED: `check-dist.test` 50/51 (test 9 nuevo falla con la regla de la 004). GREEN: `check-dist.test` 51/51; `test:schema` 1107/0; `test:typecheck` 14/0; build + check-dist demo (10 enlaces), `site.min` (4), `site.gal.five.en` (5), `site.loc.hours.es` (5), `site.max.pt` (18) sin problemas; `verify:ci` «Todas las variantes pasan», 22 carpetas. Regla nueva en check-dist sección 8: enlaces `#` de `<header>` = `#inicio #nosotros #menu` + `#galeria` (si fotos) + `#ubicacion` (si horarios o ubicación) + `#contacto`, en orden. Breakpoint: `lg` se mantiene por estimación (pt 954 px de 992; margen ~38 px); medir en T4, si no cabe `lg` → `xl` en `index.astro`. Orquestador leyó `index.astro` (navLinks y botón con `cn(buttonVariants(), …)`).
- L7: (2026-12-15) T2+T3 GREEN (sin test nuevo: clases CSS, contraste y aviso de consola solo se miden en Chrome, T4). h2 `text-3xl md:text-4xl` en las 5 secciones; `scroll-mt-[var(--header-h)]` en About y Contact (tienen `py-24`, patrón de `#menu`); bloque WhatsApp `bg-primary text-primary-foreground`; `autocomplete` name/email/off/off. `test:schema` 1107/0, `check-dist.test` 51/0, `test:typecheck` 14/0, build + check-dist demo, `site.min`, `site.max.pt` sin problemas, `verify:ci` 22/22 (22 carpetas). Orquestador comprobó con `grep` las clases y atributos en los 5 archivos. `WhatsAppFloat.astro` conserva `#25D366` (fuera de alcance, L5).
- L8: (2026-12-15) T4 (verifier, Chrome + automático): S1-S6 pasan. S1: pt con 6 enlaces a 1024 px, nombre de 80 caracteres 355,9 px con elipsis, nav 506,8 px, sin solapes → `lg` se mantiene; enlaces y orden correctos en demo (6), `min` (4), `gal.five.en` (5), `loc.hours.es` (5), escritorio y desplegable. S2: botón píldora 44 px; cabecera 68 px en 375/768/1023/1024/1280/812×375. S3: h2 de Nosotros y Contacto a ~164 px (cabecera 68,8) por clic, URL y botón del hero, a 375 y 1280. S4: `primary` rgb(200,52,30) con blanco 5,30:1; subtítulo con opacidad 0,9 4,57:1 (margen justo; depende de la paleta de cada cliente). S5: h2 30 px a 375 y 36 px a 1280. S6: consola vacía en la demo (control: el build de la 004 sí daba el `[issue]`). Automático: `test:schema` 1107/0, `check-dist.test` 51/0, `ci-verify.test` 68/0, `compare-builds.test` 17/0, `test:typecheck` 14/0, build + check-dist demo sin problemas, `verify:ci` 22/22, `schema:export` sin diff, `git diff` solo en los 8 archivos previstos. No comprobado: Safari, consola de variantes distintas de la demo, nombres de prueba inyectados en el DOM (no builds). Orquestador actualizó `AGENTS.md` (orden de enlaces de la cabecera, regla de check-dist, medida a 1024 px, botón global).
