# Plan 003 — Ubicación y horarios
> El CÓMO. Debe cumplir `docs/constitution.md` y cubrir todos los RF de `spec.md` (RF-1..RF-17).

## Enfoque técnico
Todo es HTML y CSS estático, sin JS de cliente y sin dependencias nuevas. El contrato 1.0 no cambia.
- **Componente nuevo `LocationHours.astro`** (no `Location.astro`, para no chocar con el tipo global `Location` del DOM). Lee `siteConfig.schedule`, `siteConfig.location` y `siteConfig.sections.location`; **decide por sí mismo si se dibuja** (`hasHours || hasLocation`), de modo que `index.astro` solo añade el import y una línea `<LocationHours />` entre `<ProductGrid />` y `<Contact />`. Así la 004 decide la posición de la galería tocando una sola línea.
  - `hasHours = schedule.length > 0` (`applyDefaults` ya da `[]` si falta) y `hasLocation = location !== undefined`. Sin ninguno: no se emite nada, aunque haya título o subtítulo (RF-2).
- **Patrón de referencia**: `ProductGrid.astro` (cabecera `h2` + subtítulo `p` con las mismas clases, tarjetas como `div` `rounded-2xl border border-border bg-card shadow-sm`, `min-w-0`, `[overflow-wrap:anywhere]`). **No se usa `ui/card.tsx`** (es `rounded-xl`; el diseño y el menú usan `rounded-2xl` con `div` plano). El botón usa `buttonVariants()` + `cn()` como el del plato.
- **Disposición**: una rejilla `grid grid-cols-1 items-start gap-4 md:gap-6`.
  - Con las dos partes: `md:grid-cols-2` (dos columnas iguales, alineadas arriba).
  - Con una sola: sin columnas y `mx-auto md:w-[calc((100%-1.5rem)/2)]`, que es exactamente el ancho de una columna del caso de dos (1,5 rem = el `md:gap-6`); por debajo de `md` ocupa todo el ancho (RF-10).
  - Hijos con `min-w-0` (sin eso una celda de rejilla con texto sin espacios desborda).
  - Orden del DOM = orden visual = orden de tabulación: tarjeta de horarios, luego (mapa, tarjeta de dirección) en una columna `flex flex-col gap-4 md:gap-6` (RF-9, accesibilidad).
- **Horarios**: `<ul>` con un `<li>` por fila (no `<dl>`). Un `<li>` con `<span>` del día y `<span>` de las horas se lee seguido en lectores de pantalla (el soporte de `dl` es irregular) y cumple «cada día junto a sus horas». Fila: `flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-border py-3 last:border-0 last:pb-0`; día `min-w-0 font-semibold [overflow-wrap:anywhere]`, horas `min-w-0 [overflow-wrap:anywhere]`. Con `flex-wrap`, si ambos no caben en una línea las horas pasan debajo del día, alineadas a la izquierda (RF-13).
- **Mapa**: `<div class="aspect-[4/3] overflow-hidden rounded-2xl border border-border bg-accent shadow-sm">` con `<iframe class="h-full w-full border-0" src title loading="lazy" referrerpolicy="strict-origin">`. La caja 4:3 reserva la altura antes de cargar (sin salto de maquetación) y, si el tercero no deja incrustar, queda el recuadro `accent` (token del diseño para «placeholder sin foto»).
- **Tarjeta de dirección**: `h3` rótulo, `<p>` con la dirección y `<a>` «Cómo llegar» relleno `primary` (`buttonVariants()`, `w-full whitespace-normal text-center`), `target="_blank"` y `rel="noopener noreferrer"`, `href={location.directionsUrl}` (ya resuelto por `applyDefaults`, con la búsqueda por defecto codificada con `encodeURIComponent`).
- **Cabecera de la sección**: `<section id="ubicacion" class="scroll-mt-[var(--header-h)] bg-background py-16 md:py-24">`; `h2` = `siteConfig.sections.location.title` (los datos o `ui.nav.location`, que ya es el título neutro en los tres idiomas); subtítulo solo si existe. Mismas clases que el `h2` del menú (`text-4xl` fijo; la deriva frente a `text-3xl md:text-4xl` del diseño ya está anotada para la 005).
- **`check-dist.mjs`**: sección 7 nueva con su propia porción (de `id="ubicacion"` a la siguiente sección fija o `</main>`), igual que la del menú. La búsqueda actual de la sección 4 (hasta el primer `</section>`) sigue valiendo porque la sección no anida otras `<section>`; no se toca.
- **Alternativas descartadas**: `ui/card.tsx` (radio distinto); `<dl>` (lectores de pantalla); columnas con `flex` (el `grid` da columnas iguales sin cálculos); resaltar «abierto ahora» (fuera de spec); `sandbox` en el iframe (decidido en la spec: rompe mapas habituales).

## Decisiones técnicas (tomadas en este plan)
| # | Decisión | Porqué |
|---|---|---|
| D1 | Componente `LocationHours.astro` que se oculta solo (no condicional en `index.astro`) | Una sola fuente de la regla «hay datos» (`hasHours \|\| hasLocation`) y `index.astro` queda con una línea |
| D2 | `referrerpolicy="strict-origin"` | Envía como mucho el origen y nada si la web baja de https a http; es lo más estricto que cumple RF-8 y los mapas habituales siguen funcionando |
| D3 | **No** emitir `allow` ni `allowfullscreen` (en vez de `allow=""`) | Un iframe de otro origen no recibe geolocalización, cámara ni micrófono si no se le conceden; menos atributos. `check-dist` exige que `allow` falte o esté vacío y que no haya `allowfullscreen`; `sandbox` no se emite (decidido en la spec) y no se comprueba |
| D4 | Horarios como `<ul>/<li>` | Lectura de «día + horas» seguida en lectores de pantalla; `check-dist` cuenta `<li>` = filas |
| D5 | Una sola clave nueva de grupo: `ui.place = { hours, address, directions, mapTitle }`; el título neutro de la sección reutiliza `ui.nav.location` (ya existe) | Evita duplicar el título neutro; `place` no se confunde con `siteConfig.location` |
| D6 | `scroll-mt-[var(--header-h)]` en la sección | La sección tiene `py-16` arriba: al saltar, el borde queda bajo la cabecera y el `h2` queda unos 64 px más abajo, visible (RF-14). No hay barra sticky aquí, a diferencia del menú |
| D7 | Una sola parte: ancho `md:w-[calc((100%-1.5rem)/2)]` centrado | Es el ancho exacto de una columna del caso de dos columnas (RF-10); se calcula con el mismo `gap-6` |
| D8 | Fixtures nuevas `site.loc.<caso>.<idioma>.json` (ver más abajo) y `sections.location` añadido a `site.min.en.json` | RF-17 y RF-2 con build real: «título sin datos → sin sección» |
| D9 | Sin tests de navegador automáticos: lo visual es manual en Chrome (como la 002) | No hay herramienta de e2e en el proyecto y no se añade una |

## Archivos a crear / modificar
| Archivo | Cambio |
|---|---|
| `src/components/sections/LocationHours.astro` (nuevo) | La sección completa (ver «Diseño de la UI») |
| `src/pages/index.astro` | `import LocationHours` y `<LocationHours />` entre `<ProductGrid />` y `<Contact />`. No se toca `navLinks` ni la cabecera (spec 005) |
| `src/content/ui-text.ts` | Grupo `place` en es, en y pt (4 claves): es «Horarios», «Dirección», «Cómo llegar», «Mapa de la ubicación»; en «Hours», «Address», «Get directions», «Location map»; pt «Horários», «Endereço», «Como chegar», «Mapa da localização» (pendientes de hablante nativo, como los de la 002) |
| `scripts/site-i18n.test.mjs` | El recuento fijo de claves del español pasa de 34 a 38 (y el texto del `it`); caso nuevo: `place.*` existe y no está vacío en los tres idiomas |
| `scripts/check-dist.mjs` | Sección 7 «Ubicación y horarios» (spec 003); los decodificadores de entidades HTML de la sección 3 se extraen a una función para reutilizarla (sin cambiar su comportamiento); cabecera del archivo con la lista de reglas |
| `scripts/check-dist.test.mjs` | Casos nuevos de la sección 7 (el constructor de HTML mínimo admite datos y HTML de la sección) |
| `scripts/fixtures/site.loc.hours.es.json` (nuevo) | Solo horarios (es): 7 filas; una con «Cerrado», una repetida, una con turno partido y una con día de 40 y horas de 80 caracteres sin espacios; en `sections.location` título de 80 caracteres sin espacios y subtítulo de 200 |
| `scripts/fixtures/site.loc.map.en.json` (nuevo) | Solo ubicación con mapa (en): dirección de 150 caracteres sin espacios; con `directionsUrl` propio con `http://` (lo permite el contrato) |
| `scripts/fixtures/site.loc.nomap.pt.json` (nuevo) | Solo ubicación sin mapa (pt): dirección con comillas, `&`, `#` y emoji, sin `directionsUrl` (búsqueda por defecto) |
| `scripts/fixtures/site.loc.both.es.json` (nuevo) | Horarios + ubicación sin mapa (es): datos verosímiles; botón secundario del hero con `href: "#ubicacion"` (RF-15); subtítulo de sección normal |
| `scripts/fixtures/site.min.en.json` | Se añade `sections.location` con título y subtítulo y SIN `schedule` ni `location` (RF-2 con build real) |
| `scripts/ci-verify.mjs`, `scripts/ci-verify.test.mjs`, `.github/workflows/verificacion.yml` | «16 variantes» pasa a «20» (comentario de cabecera, `STEP_NAMES.builds`, mensaje de `--resumen-pasos`/`--out`, nombre del paso y cada literal de los tests; la lista de nombres esperada gana `loc.both.es`, `loc.hours.es`, `loc.map.en`, `loc.nomap.pt` en el orden que dé `listVariants`) |
| `AGENTS.md`, `MEMORY.md` | Ver «Actualizaciones previstas» |
| `docs/design.md` | Ya actualizado en `/clarify` (línea de Ubicación); ninguna tarea lo vuelve a tocar: la línea de «Ubicación y horarios» ya cubre lo que se dibuja y todo sale de sus tokens |

**No se tocan**: `site.schema.ts`, `site.config.ts`, `site.data.json`, `docs/site-schema.md`, `docs/site.schema.json` (se confirma con `schema:export` sin diff), `Contact.astro` (RF-16), `Hero`, `About`, `ProductGrid`, `WhatsAppFloat`, `button.tsx`, `card.tsx`, `global.css`, `theme.css`, la cabecera y el script del menú móvil. No se crea `tailwind.config.js` ni carpeta `tests/`, y no se añaden dependencias.

## Modelo de datos / interfaces
- **Contrato 1.0 sin cambios**: ni forma, ni límites, ni versión, ni `CHANGELOG`. Los datos que se leen ya existen: `schedule: {day, hours}[]` (≤7, texto libre), `location {address, mapEmbedUrl? (https), directionsUrl}` (ya resuelto), `sections.location {title, subtitle?}`. `applyDefaults` ya cubre la lista vacía (`[]`), el título neutro (`ui.nav.location`) y el enlace por defecto.
- **La regla `unknown_anchor` ya acepta `#ubicacion` con horarios o ubicación** (comprobado en `crossRules`): no cambia nada y sus tests siguen igual.
- **`schema:export` sin diff**: `ui-text.ts` solo alimenta la documentación del contrato por `ui.nav[section]` y `ui.catalog[mode]`; el grupo nuevo `ui.place` no entra en ninguna descripción. Se confirma con `git diff` vacío de los dos documentos.
- **Interfaz de textos** (`ResolvedSite.ui` toma el tipo de `UI_TEXT.es`): `ui.place.{hours,address,directions,mapTitle}` (strings, sin marcadores). `site-i18n.test.mjs` ya exige mismas claves y marcadores en los tres idiomas y que en/pt no repitan el texto en español: los textos elegidos difieren entre sí (p. ej. pt «Horários» ≠ es «Horarios»).
- **Compatibilidad de la comprobación de idioma (5b de `check-dist`)**: los textos nuevos no chocan con los de otro idioma por palabra completa («Cerrado» y demás datos del cliente son datos, no texto fijo, y además los textos que están en los datos se eximen). El `title` del iframe entra en lo que 5b revisa (atributos `title`), por eso va en el idioma de la web.

## Diseño de la UI (tokens de `docs/design.md`)
- **Sección**: `id="ubicacion"`, `scroll-mt-[var(--header-h)]`, `bg-background py-16 md:py-24`, contenedor `container mx-auto max-w-6xl px-4`. Si el hueco con el menú (`pb-24` + `py-16`) se ve excesivo en la revisión visual, se ajusta el `py` de esta sección y se anota; sin colores nuevos.
- **Cabecera**: `mb-8 text-center`; `h2 text-4xl font-bold tracking-tight text-foreground break-words`; subtítulo `mt-4 text-lg text-muted-foreground break-words` solo si existe.
- **Tarjetas** (horarios y dirección): `min-w-0 rounded-2xl border border-border bg-card p-6 shadow-sm md:p-8`; sin `hover:` ni `transition` (el diseño prohíbe movimiento en tarjetas).
- **Rótulos `h3`**: misma escala que el `h3` de categoría del menú: `mb-4 break-words text-xl font-bold text-foreground md:text-2xl`.
- **Dirección**: `<p class="mb-6 text-base text-foreground [overflow-wrap:anywhere]">`.
- **«Cómo llegar»**: `buttonVariants()` (relleno `primary`, `rounded-full`, `min-h-11`, foco `ring` 2 px ya incluidos) + `cn(..., "w-full whitespace-normal text-center")`.
- **Mapa**: caja `aspect-[4/3]` descrita arriba; el iframe lleva `class="h-full w-full border-0"`.
- **Contraste**: solo pares ya usados (`foreground`/`card`, `muted-foreground`/`background`, `primary-foreground`/`primary`); se confirman con DevTools en la revisión manual.
- **Textos**: ninguno fijo en el componente; todo sale de `ui.place`, `ui.nav.location` y los datos.

## Mapa RF → implementación → test
Tests automáticos: `check-dist` en cada build (y en las 20 variantes de `verify:ci`), `check-dist.test.mjs`, `site-i18n.test.mjs` y `ci-verify.test.mjs`. Lo demás es manual en Chrome (MCP DevTools), según los criterios de finalización de la spec.

| RF | Dónde se implementa | Test que lo verifica |
|---|---|---|
| RF-1 | `LocationHours.astro` (sección `#ubicacion`, `h2` con título de los datos o `ui.nav.location`); `index.astro` (entre menú y contacto) | check-dist 7: la sección existe si hay datos, el `h2` es el título esperado y su posición está después de `id="menu"` y antes de `id="contacto"`. Variantes `loc.*`, `max*`, `mixed`, `image-broken`, demo. Unitarios: orden correcto y orden invertido |
| RF-2 | Guarda `hasHours \|\| hasLocation` en el componente | check-dist 7: sin datos no hay `id="ubicacion"`. Variantes `min`, `min.pt`, y `min.en` (con `sections.location` pero sin datos). Unitarios: datos vacíos + sección falla; datos con título y sin sección pasa |
| RF-3 | Subtítulo `<p>` condicional con las clases del menú | Manual: con subtítulo (`loc.hours.es`, `loc.both.es`) y sin él (`loc.map.en`): sin hueco. check-dist indirecto (5b) no lo cubre; se revisa en el HTML construido |
| RF-4 | `<ul>/<li>` en la tarjeta de horarios, orden y texto de los datos | check-dist 7: un `<li>` por fila de `schedule` y un `h3` de horarios. Manual: «Cerrado», turno partido y filas repetidas tal cual en `loc.hours.es` |
| RF-5 | Tarjeta de dirección: `h3`, `<p>`, `<a>` con `buttonVariants()` | check-dist 7: `h3` de dirección igual a `ui.place.address`, un solo `<a>` en la sección cuando hay ubicación y ninguno si no. Manual: relleno `primary` y ≥ 44 px |
| RF-6 | `href={location.directionsUrl}`, `target="_blank"`, `rel="noopener noreferrer"` | check-dist 7: `href` = `directionsUrl` de los datos o la búsqueda `https://www.google.com/maps/search/?api=1&query=` + `encodeURIComponent(address)` (se decodifican las entidades HTML antes de comparar); `target` y `rel` con `noopener` y `noreferrer`. Variantes `loc.nomap.pt` (dirección con `"`, `&`, `#`, emoji) y `loc.map.en` (enlace `http://`) |
| RF-7 | `<div aspect-[4/3]>` + `<iframe title loading="lazy">`; la tarjeta de dirección va después en el DOM | check-dist 7: con `mapEmbedUrl`, un `<iframe>` con `src` igual al dato, `title` = `ui.place.mapTitle`, `loading="lazy"`; sin `mapEmbedUrl`, ningún `<iframe>`. Manual: recuadro 4:3 sin salto y dirección debajo |
| RF-8 | `referrerpolicy="strict-origin"`, sin `allow`, `allowfullscreen` ni `sandbox` (D2, D3) | check-dist 7: `referrerpolicy` igual a `strict-origin` o `no-referrer`; `allow` ausente o vacío; sin `allowfullscreen` |
| RF-9 | Rejilla `grid-cols-1 md:grid-cols-2 items-start`, orden horarios → mapa → tarjeta | Manual a 767/768 y 1280 px con `max*` y `loc.both.es`: dos columnas iguales alineadas arriba y apilado por debajo; orden de tabulación (horarios, mapa, «Cómo llegar») |
| RF-10 | Una sola parte: `mx-auto md:w-[calc((100%-1.5rem)/2)]`, sin rótulo de la parte ausente | check-dist 7: solo horarios → un `h3` (horarios); solo ubicación → un `h3` (dirección). Manual en `loc.hours.es` (sin columna vacía) y en `loc.map.en`/`loc.nomap.pt`: ancho = una columna de `max` a 1280 y 768 |
| RF-11 | Sin `<script>`, sin `client:*` y sin cálculo de hora en el componente | check-dist 7: la porción no contiene `<script` ni `astro-island`. Revisión del diff: el componente no importa nada de cliente |
| RF-12 | `ui-text.ts` (`place`, es/en/pt); el componente solo lee `siteConfig.ui` | `site-i18n.test.mjs` (mismas claves, sin vacíos, en/pt distintos del español); check-dist 7 (`h3` y `title` iguales a los del idioma) y 5b (ningún texto de otro idioma). Variantes `loc.map.en` y `loc.nomap.pt` |
| RF-13 | `min-w-0`, `[overflow-wrap:anywhere]` en día, horas y dirección, `break-words` en `h2`/`h3`; `flex-wrap` en cada fila | Manual a 375 y 320 px con `loc.hours.es` (día 40 y horas 80 sin espacios, título 80, subtítulo 200) y `loc.map.en` (dirección 150 sin espacios): `document.documentElement.scrollWidth <= clientWidth`, horas debajo del día, nada superpuesto |
| RF-14 | `scroll-mt-[var(--header-h)]` (D6) | Manual: saltar a `#ubicacion` desde el hero (`loc.both.es`) y por URL; el `h2` queda visible bajo la cabecera a 375 y 1280 px |
| RF-15 | Sección 7 de `check-dist.mjs` | `check-dist.test.mjs`: casos nuevos (ver «Casos de los unitarios»). Variantes de CI. El botón del hero a `#ubicacion` se acepta (`loc.both.es`: ya no sale «enlace roto») |
| RF-16 | No se toca `Contact.astro` | `git diff` vacío de `Contact.astro`; manual: la dirección sigue en el bloque de contacto con su rótulo actual |
| RF-17 | 4 fixtures nuevas + `max*` + `mixed` + `image-broken` + demo (las variantes que ya traen datos pasan a dibujar la sección) | `ci-verify.test.mjs` (20 variantes, nombres y número del paso); `npm run verify:ci -- --out <carpeta fuera del repo>` con las 20 en verde |

## Casos de los unitarios de `check-dist` (sección 7)
Se amplía el constructor `run()` de `check-dist.test.mjs` con datos opcionales (`schedule`, `location`, `sections`) y con el HTML de la sección. Casos:
1. Dist correcto con horarios + ubicación con mapa: pasa.
2. Solo horarios, solo ubicación sin mapa y solo ubicación con mapa: pasan.
3. Sin datos y sin sección: pasa (ya lo cubre el dist base).
4. Datos con título y subtítulo pero sin horarios ni ubicación y con sección: falla (RF-2); sin la sección: pasa.
5. Hay datos y falta la sección: falla.
6. Sección antes del menú o después del contacto: falla (RF-1).
7. `h3` ausente o con el texto de otro idioma: falla.
8. `<li>` distintos de las filas de `schedule`: falla.
9. Iframe sin `title`, con otro `title`, sin `loading="lazy"`, con `allow` con valor, con `allowfullscreen`, o sin `referrerpolicy` válido: falla (uno por caso).
10. Iframe cuando los datos no traen `mapEmbedUrl`: falla.
11. Enlace «Cómo llegar» sin `target="_blank"`, sin `rel` o con `href` distinto del esperado: falla; con el valor por defecto con `&` escapado como entidad: pasa.
12. `<script` dentro de la sección: falla.

## Plan de verificación y tareas previstas (para `/tasks`)
1. **T1 Textos**: grupo `place` en `ui-text.ts` (es, en, pt) y ajuste de `site-i18n.test.mjs` (34 → 38, caso de `place`). Primero: el componente depende de las claves.
2. **T2 Componente**: `LocationHours.astro` y la línea en `index.astro`. Con la demo (trae horarios, ubicación y mapa) se ve la sección.
3. **T3 Fixtures**: las 4 `site.loc.*` y el `sections.location` de `site.min.en.json`; comprobar con `npm run validate -- <ruta>` y que ninguna enlace `#galeria`.
4. **T4 check-dist**: sección 7, función de decodificación compartida y `check-dist.test.mjs`. Depende de T1 y T2 (para ver el HTML real) pero puede escribirse sobre HTML de ejemplo.
5. **T5 Variantes**: «16» → «20» en `ci-verify.mjs`, su test y el workflow (`grep "16 variantes"` y `grep -n "16"` en los tests para no dejar ninguna).
6. **T6 Verificación y cierre**: `test:schema`, `test:typecheck`, `build`, `check-dist` con `site.min`/`site.max` y las `loc.*` (`SITE_DATA=...`), `verify:ci -- --out <fuera del repo>`, `schema:export` sin diff; revisión manual en Chrome (320, 375, 768, 1024 y 1280 px; es, en y pt; con y sin mapa, solo horarios, solo ubicación; salto desde el hero; foco con teclado; consola sin errores); actualización de `AGENTS.md` y `MEMORY.md`.

T3, T4 y T5 son independientes entre sí tras T1 y T2. Recordatorio de las lecciones de la 002: tareas paralelas que dependen una de otra necesitan fallo tolerado explícito, y añadir fixtures rompe el test de CI hasta subir el recuento (T3 y T5 van juntas en la misma tanda).

## Riesgos y casos límite
1. **El mapa depende de un tercero** (cookies, JS del proveedor, sitios que no se dejan incrustar): aceptado en la spec. Si no carga, queda la caja 4:3 en `accent` y la tarjeta de dirección sigue siendo útil. El template no valida dominios.
2. **Escape de `&` en atributos**: Astro puede emitir `&amp;` o `&#38;` en `href` y `src`. `check-dist` decodifica las entidades antes de comparar (función compartida con la sección 3); un caso unitario lo cubre.
3. **Falsos positivos de 5b (texto de otro idioma)**: los textos nuevos están elegidos distintos entre idiomas y la comprobación va por palabra completa; «Cerrado» y las horas son datos. Si alguna variante falla por este motivo, se corrige el texto de `ui-text.ts` o la fixture, no la comprobación.
4. **Desborde a 320 px**: rejilla con `grid-cols-1` (columna `minmax(0,1fr)`), `min-w-0` en cada celda y `[overflow-wrap:anywhere]` en los textos. La revisión manual con `loc.hours.es` y `loc.map.en` lo comprueba; la tarjeta deja ~240 px de texto a 320 px.
5. **Filas con `flex-wrap`**: el comportamiento «las horas pasan debajo del día» depende del motor; se verifica solo en Chrome (como en la 002).
6. **Hueco visual con el menú** (`pb-24` del menú + `py-16` de la sección): se mira en la revisión y se ajusta el `py` de esta sección si hace falta.
7. **Salto a `#ubicacion` bajo la cabecera fija** (RF-14): el `scroll-mt` y el `py-16` dejan el `h2` visible; se mide con `getBoundingClientRect().top` ≥ `--header-h` a 375 y 1280 px.
8. **Acoplamiento «16 variantes»** en 3 archivos de código/CI, más `AGENTS.md`: si se deja algún sitio con 16 falla un test; `grep` en T5. Los documentos de specs anteriores no se editan.
9. **Tiempo de CI**: 4 builds más; aceptado.
10. **Posición respecto a Galería** (spec 004): la deja abierta la 004; aquí basta con una línea en `index.astro`. Hasta entonces `#galeria` sigue prohibido en datos de prueba (comprobado: ninguna variante enlaza a `#galeria`).
11. **Datos sensibles**: las fixtures usan direcciones, teléfonos y enlaces ficticios (sin nombres ni direcciones reales).
12. **Tipos**: `siteConfig.location` es opcional; el componente estrecha con una variable local (`const { location, schedule } = siteConfig`) y `npm run test:typecheck` lo confirma.

## Comprobación con la constitución
- [x] 1 Simplicidad: HTML y CSS estáticos, un componente nuevo, sin dependencias ni JS de cliente. Única excepción: el JS del proveedor del mapa dentro del iframe, aceptada en la spec (campo del contrato 1.0).
- [x] 2 La spec manda: cada cambio responde a un RF. Fuera de la spec solo hay trabajo de verificación (fixtures, `sections.location` en `site.min.en.json` para RF-2, extracción de una función en `check-dist`); no se toca la cabecera, Contacto ni Galería.
- [x] 3 Datos separados de interfaz: el texto fijo vive en `ui-text.ts` (`place`, es/en/pt); el título neutro reutiliza `nav.location`; la paleta solo sale de los tokens existentes; el contenido sale de los datos.
- [x] 4 El build como puerta: T6 exige `test:schema`, `test:typecheck`, `build`, `check-dist` y `verify:ci` en verde; ninguna tarea avanza con el build roto.
- [x] 5 Contrato sagrado: sin cambios de forma ni de versión; `schema:export` sin diff; el menú sigue obligatorio y central.
- [x] 6 Idioma: código y nombres en inglés (`LocationHours`, `place`, `loc`); documentación y comentarios de los scripts en español; interfaz en el idioma de los datos.
- [x] 7 Diseño: todo sale de `docs/design.md` (tarjetas `rounded-2xl`, botón relleno `primary` de 44 px, rótulos `h3`, mapa 4:3, una sola parte centrada, sin hover ni movimiento en tarjetas); no hay colores, fuentes ni animaciones nuevos y no hace falta `/design`.

## Actualizaciones previstas
- **AGENTS.md**: sección «Ubicación + horarios `#ubicacion`» ya se dibuja (queda solo Galería con su UI en la 004); quitar la salvedad «hasta las specs 003/004 … `#ubicacion` falla `check-dist`» (queda solo `#galeria`); añadir la política del iframe (`referrerpolicy="strict-origin"`, sin `allow` ni `sandbox`, caja 4:3, JS del tercero aceptado); lo que comprueba ahora `check-dist` de la sección (existe solo con datos, orden, `h2`/`h3`, `<li>` por fila, iframe, «Cómo llegar», sin `<script`); `ui.place`; CI: 20 variantes (demo + 19 fixtures).
- **MEMORY.md**: estado de la spec 003 al terminar; decisiones D1-D9 con su porqué; aprendizajes.
- **docs/design.md**: sin más cambios (su línea de Ubicación se actualizó en `/clarify`).
