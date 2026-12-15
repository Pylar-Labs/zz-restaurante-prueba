# Plan 004 — Galería
> El CÓMO. Debe cumplir `docs/constitution.md` y cubrir todos los RF de `spec.md` (RF-1..RF-14).
> Plan aprobado por la persona tal cual, aceptando sus avisos: (1) el título neutro en pt lo cubre solo `site-i18n.test.mjs`, sin tercera variante; (2) RF-2 solo con unitarios, sin tocar las `min*`; (3) la «limitación» de `#galeria` se reduce a quitar la nota de `AGENTS.md`; (4) `scroll-mt` como en `LocationHours.astro`; (5) los checks extra de `check-dist` (`width` = `height`, `src` por posición, sin `hover:`/`transition`, sin `#galeria` en la cabecera).

## Enfoque técnico
Todo es HTML y CSS estático, sin JS de cliente, sin dependencias nuevas y **sin claves nuevas de texto fijo**. El contrato 1.0 no cambia.
- **Componente nuevo `Gallery.astro`** (sin choque de nombres con tipos globales del DOM). Lee `siteConfig.gallery` y `siteConfig.sections.gallery`; **decide por sí mismo si se dibuja** (`gallery.length > 0`), igual que `LocationHours.astro`. `applyDefaults` ya devuelve `gallery: []` si falta o está vacía y `sections.gallery.title` con el título de los datos o `ui.nav.gallery` (Galería / Gallery / Galeria), así que no hay lógica de título en el componente (RF-1, RF-2, RF-11). Sin fotos no se emite nada, aunque haya título o subtítulo.
- **`index.astro`**: `import Gallery` y una línea `<Gallery />` entre `<ProductGrid />` y `<LocationHours />` (hoy imports en las líneas 7-8 y `<main>` en las 97-98). `navLinks` (líneas 13-18) **no se toca** (RF-9).
- **Patrón de referencia**: `LocationHours.astro` para la sección (cabecera, espaciado, `scroll-mt`) y `ProductGrid.astro` para la imagen (`<img>` con `.dish-img`). No se usa `ui/card.tsx` ni se añade lightbox (descartados por el diseño).
- **Sección**: `<section id="galeria" class="scroll-mt-[calc(var(--header-h)+1rem)] bg-background pb-16 md:pb-24">`. Es exactamente el espaciado de `LocationHours.astro:15` (sin `pt`, con `pb-16 md:pb-24`): el hueco con el menú lo pone el `pb-24` del menú (`ProductGrid.astro:25`, `pt-16 pb-24 md:py-24`) y el que hay con Ubicación lo pone el `pb` de la galería, sin duplicar huecos. El `h2` queda en el borde superior de la sección, por lo que `scroll-mt` = cabecera + 1 rem deja el título visible 1 rem bajo la cabecera (RF-10; es el valor real de 003, no el `var(--header-h)` solo que decía su plan).
- **Cabecera de la sección**: copia literal de la de Ubicación/Menú: `div.mb-8.text-center` con `h2 text-4xl font-bold tracking-tight text-foreground break-words` y `p mt-4 text-lg text-muted-foreground break-words` solo si hay subtítulo (RF-3, RF-12).
- **Grilla**: `container mx-auto max-w-6xl px-4` y dentro `grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6` (los mismos huecos que `ProductGrid.astro`; `md` = 768 px, RF-4). Sin `justify-items-*`, `place-items-*` ni `items-stretch`: la última fila incompleta queda a la izquierda con el tamaño de columna por defecto del `grid` y sin celdas vacías. Orden = orden de `siteConfig.gallery`; `map` sin `key` ni deduplicado (las direcciones repetidas se muestran todas).
- **Foto** (RF-5..RF-8): un recuadro por foto, `div.relative.aspect-square.min-w-0.overflow-hidden.rounded-2xl.bg-secondary` y dentro `<img src alt width="800" height="800" loading="lazy" decoding="async" class="dish-img h-full w-full object-cover">`.
  - `aspect-square` + `width`/`height` iguales reservan el recuadro 1:1 antes de cargar (RF-5). `object-cover` recorta las verticales y panorámicas al centro sin deformar.
  - **Imagen rota**: se reutiliza `.dish-img::after` de `global.css:45-50` (`position:absolute; inset:0; background: hsl(var(--secondary))`), que necesita un ancestro `relative` (el recuadro) y se recorta con `overflow-hidden rounded-2xl`; además el recuadro lleva `bg-secondary` como el del plato. Así la imagen rota no cambia el tamaño del recuadro ni el de las demás. Solo verificado en Chrome (aceptado en la spec). **`global.css` no se toca**: el nombre `.dish-img` queda como deuda de nombre (renombrarlo tocaría `ProductGrid.astro` y está fuera de la spec).
  - `alt={photo.alt}` tal cual, sin `figure` ni pie de foto (RF-6). Sin `<a>`, sin `<script>`, sin `client:*`, sin `hover:` ni `transition` (RF-7, RNF). Esquinas redondeadas `rounded-2xl` (radio de tarjeta), sin borde ni sombra (decisión de la persona).
  - `loading="lazy"` nativo (RF-8). Se mantiene `decoding="async"` como en los platos (la spec lo admite sin exigirlo).
  - El recuadro es un `div` plano (como la tarjeta del plato), no `ul/li`: la spec no pide semántica de lista y evita un `<li>` más que contar en `check-dist`.
- **`check-dist.mjs`**: bloque nuevo (sección 8 «Galería») con su propia porción, de `id="galeria"` a la siguiente sección fija o `</main>`. Confirmado: la galería no anida otras `<section>` y las búsquedas ya existentes terminan en ella (`check-dist.mjs:185` del menú y `:270` de Ubicación incluyen `galeria` en su lista de «siguiente sección fija»; la sección 4 ya incluye `galeria` en `SECTION_IDS`, `:112`), así que **no hay que tocar las porciones de las secciones 6 y 7**. `decodeEntities` ya está extraída (`:88`, de la 003) y se reutiliza.
- **Limitación del hero**: en `check-dist` no hay código que prohíba `#galeria`; el «falla» actual es la sección 1 (enlace interno sin `id`). Al dibujar la sección desaparece sola. Lo que se retira es la nota de `AGENTS.md:41`.
- **Alternativas descartadas**: `ul/li` (sin beneficio pedido por la spec); `<figure>`/`figcaption` (sin pie de foto); renombrar `.dish-img` (fuera de alcance); crear una clase `.gallery-img` duplicando el CSS (dos fuentes de la misma regla); `aspect-ratio` solo en el `img` (la imagen rota no recortaría su contenido, RF-5); lightbox o `<a>` (decidido: foto estática).

## Decisiones técnicas (tomadas en este plan)
| # | Decisión | Porqué |
|---|---|---|
| D1 | Componente `Gallery.astro` que se oculta solo; `index.astro` con una línea | Una sola fuente de la regla «hay fotos»; el mismo patrón que `LocationHours.astro` |
| D2 | Sin claves nuevas en `ui-text.ts` | El título neutro es `ui.nav.gallery`, ya en es/en/pt; no hay más texto fijo (la foto solo usa `alt` de datos). `site-i18n.test.mjs` y la documentación del contrato no cambian |
| D3 | Reutilizar `.dish-img` y no tocar `global.css` | RF-5 pide «el mismo fondo de imagen rota que los platos»; una sola regla CSS |
| D4 | `width="800" height="800"` | RF-5 exige ancho y alto cuadrados; el valor solo reserva la proporción (`object-cover` recorta); no hay redimensionado (fuera de alcance) |
| D5 | `scroll-mt-[calc(var(--header-h)+1rem)]` y `pb-16 md:pb-24`, sin `pt` | Igual que `LocationHours.astro`; el `h2` es lo primero de la sección y queda 1 rem bajo la cabecera (RF-10) |
| D6 | `check-dist`: bloque nuevo con el orden relativo de la galería (después del menú; antes de Ubicación y de Contacto cuando existen) | La sección 7 ya cubre «Ubicación entre menú y contacto»; juntas fijan Menú, Galería, Ubicación, Contacto sin duplicar mensajes |
| D7 | `check-dist` compara `src` y `alt` de cada `<img>` con los datos, por posición, tras decodificar entidades, y exige `width` = `height` | La spec pide «una imagen por foto, en su orden de posición» con direcciones repetidas: solo `src` + `alt` juntos permiten comprobar orden; el `width` = `height` sale de RF-5 (cuadradas) |
| D8 | `check-dist` comprueba también que ni la porción ni `header` llevan lo que prohíben RF-7 y RF-9: sin `<a`, `<script`, `astro-island`, `hover:` ni `transition` en la galería, y sin `href="#galeria"` dentro de `<header>` | RF-7 y RF-9 lo piden como comportamiento; sin esto no habría test. Un botón del hero a `#galeria` sí es válido (está fuera de `<header>`) |
| D9 | Dos fixtures nuevas: `site.gal.one.es.json` (1 foto, es) y `site.gal.five.en.json` (5 fotos, en) | RF-14. Nombres ordenados por `listVariants` (alfabético): `gal.five.en`, `gal.one.es` entran antes de `image-broken` |
| D10 | Ninguna de las dos fixtures lleva `sections.gallery`, y no se tocan las `min*` | Cubren el título neutro en es y en en un build real y evitan la lección de `site-text-fields.test` (campos añadidos a `min*`) |

## Archivos a crear / modificar
| Archivo | Cambio |
|---|---|
| `src/components/sections/Gallery.astro` (nuevo) | La sección completa (ver «Enfoque técnico» y «Diseño de la UI») |
| `src/pages/index.astro` | `import Gallery` y `<Gallery />` entre `<ProductGrid />` y `<LocationHours />`. No se toca `navLinks` |
| `scripts/check-dist.mjs` | Sección 8 «Galería» (ver «Casos de los unitarios»); cabecera del archivo con la lista de reglas (spec 004: RF-1, RF-2, RF-5, RF-7..RF-9, RF-13) |
| `scripts/check-dist.test.mjs` | Casos nuevos. `run()` admite `gallery` en los datos (y ya pasa `sections`) y una función `gallerySection(o)` análoga a `locationSection(o)`; el orden de `menu + galería + ubicación + contacto` se arma con una lista para que `locPos` siga igual |
| `scripts/fixtures/site.gal.one.es.json` (nuevo) | Copia de `site.min.json` con `gallery` de 1 foto (es) y sin `sections` |
| `scripts/fixtures/site.gal.five.en.json` (nuevo) | Copia de `site.min.en.json` sin `sections`, con `hero.ctaSecondary` a `#galeria` y `gallery` de 5 fotos: una con `alt` con comillas y `&` (p. ej. `Chef's "special" & drinks`), una URL repetida y URLs de `placehold.co` con distintos tamaños (vertical y panorámica) para ver el recorte |
| `scripts/site-schema.test.mjs` | En «RF-13: fixtures del contrato 1.0» un caso: las dos fixtures son válidas y traen lo que dice su nombre (1 foto es; 5 fotos en con `#galeria` en el hero y un `alt` con `"` y `&`; ninguna con `sections`). `site-errors.test.mjs` ya recorre solas todas las fixtures (valida las nuevas sin cambios) |
| `scripts/ci-verify.mjs`, `scripts/ci-verify.test.mjs`, `.github/workflows/verificacion.yml` | «20 variantes» pasa a «22»: `ci-verify.mjs` líneas 1, 107 y 277; test líneas 1, 15, 18, 237, 383, 384, 425, 523, 611 y la lista de nombres (`gal.five.en`, `gal.one.es` antes de `image-broken`); workflow líneas 1 y 80. Se confirma con `grep -n "20 variantes"` y `grep -n "\b20\b"` en los tres archivos |
| `AGENTS.md`, `MEMORY.md` | Ver «Actualizaciones previstas» |
| `docs/design.md` | Ya actualizado en `/clarify`; no se vuelve a tocar |

**No se tocan**: `site.schema.ts`, `site.config.ts`, `site.data.json`, `ui-text.ts`, `docs/site-schema.md`, `docs/site.schema.json` (se confirma con `schema:export` sin diff), `global.css`, `theme.css`, `ProductGrid.astro`, `LocationHours.astro`, `Hero`, `About`, `Contact`, `WhatsAppFloat`, cabecera y script del menú móvil, las fixtures existentes (`max*`, `mixed`, `image-broken`, `min*`, `loc.*`) y `site-i18n.test.mjs`. No se crea `tailwind.config.js` ni carpeta `tests/` y no se añaden dependencias.

## Modelo de datos / interfaces
- **Contrato 1.0 sin cambios**: ni forma, ni límites (`gallery` 1-12, `{url, alt}`, alt ≤ 120), ni versión, ni `CHANGELOG`. Se leen `siteConfig.gallery` (ya `[]` por defecto) y `siteConfig.sections.gallery.{title, subtitle?}`.
- **La regla `unknown_anchor` ya acepta `#galeria` con fotos** (`site.schema.ts:817`) y la rechaza sin fotos o con lista vacía (`site-schema.test.mjs:1110-1136`): sin cambios.
- **`schema:export` sin diff**: no cambia ningún texto de `ui-text.ts` ni el esquema.
- **Textos**: ninguno nuevo. `site-i18n.test.mjs` (`:193`) ya comprueba que `sections.gallery.title` por defecto es `UI_TEXT[language].nav.gallery` en los tres idiomas; el recuento de claves (34→38 de la 003) no cambia.
- **Compatibilidad de la comprobación de idioma (5b de `check-dist`)**: el `alt` no entra en lo que 5b revisa (solo `aria-label`, `placeholder`, `title`) y el único texto fijo nuevo es el título neutro, ya presente en el idioma de la web. «Galeria» (pt) frente a «Galería» (es) se distingue por palabra completa con tilde: sin falsos positivos.

## Diseño de la UI (tokens de `docs/design.md`)
- **Sección y cabecera**: las clases de «Enfoque técnico»; todo ya usado en Menú y Ubicación (`bg-background`, `text-foreground`, `text-muted-foreground`), sin colores, fuentes ni animaciones nuevos. Contraste heredado del título de Menú, sin medición aparte (spec).
- **Foto**: `rounded-2xl` (radio de tarjeta de `--radius` 0.75rem de `theme.css`), fondo `bg-secondary` solo visible si la imagen falla, sin borde, sin sombra, sin `hover:` ni `transition`.
- **Textos**: ninguno fijo en el componente; solo `sections.gallery` y `alt` de los datos.
- **Hueco con Contacto cuando no hay Ubicación**: `pb-16 md:pb-24` de la galería + `py-24` de `Contact.astro:10` (fondo `muted/30`): igual que hoy entre Menú y Contacto sin Ubicación; se acepta (spec: mismo espaciado que Ubicación).

## Mapa RF → implementación → test
Tests automáticos: `check-dist` en cada build (y en las 22 variantes de `verify:ci`), `check-dist.test.mjs`, `site-schema.test.mjs` (fixtures) y `ci-verify.test.mjs`. Lo demás es manual en Chrome (MCP DevTools), según los criterios de finalización de la spec.

| RF | Dónde se implementa | Test que lo verifica |
|---|---|---|
| RF-1 | `Gallery.astro` (`id="galeria"`, `h2` = `sections.gallery.title`); `index.astro` (entre menú y ubicación) | check-dist 8: existe con fotos, `h2` igual al título esperado de `applyDefaults` (datos o neutro), después de `id="menu"` y antes de `id="ubicacion"` y de `id="contacto"` si existen. Unitarios 1, 5, 6 y 7. Variantes `gal.one.es` (neutro es), `gal.five.en` (neutro en), demo, `max*`, `mixed`, `image-broken` (título de los datos) |
| RF-2 | Guarda `gallery.length > 0` en el componente | check-dist 8: sin fotos no hay `id="galeria"`. Unitario 3 (título y subtítulo sin fotos: con sección falla, sin ella pasa). `site-text-fields.test.mjs:153` ya prueba que los datos con título y sin fotos son válidos. Variantes sin galería (`min*`, `loc.*`, `price.*`, `mode.*`) confirman que no sale |
| RF-3 | Subtítulo `<p>` condicional con las clases del menú | Manual: con subtítulo (`max*` en pt/es/en) y sin él (`gal.one.es`, `gal.five.en`, demo): sin hueco. check-dist 5b no lo cubre |
| RF-4 | `grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6` dentro del `container max-w-6xl px-4`; orden de `map` | check-dist 8 (orden por posición, unitario 4). Manual a 767/768 y 1280 px con 1, 5 y 12 fotos: 2/3 columnas, última fila a la izquierda con el ancho de columna, sin celdas vacías |
| RF-5 | `aspect-square`, `width="800" height="800"`, `object-cover`, recuadro `relative overflow-hidden rounded-2xl bg-secondary` con `.dish-img` | check-dist 8: `width` y `height` presentes e iguales. Manual con `image-broken` y bloqueando `placehold.co`: recuadro cuadrado con fondo `secondary`, sin cambiar el tamaño ni el de las demás; vertical y panorámica de `gal.five.en` recortadas (Chrome) |
| RF-6 | `alt={photo.alt}` sin `figure` | check-dist 8: `alt` igual al de los datos tras `decodeEntities` (variante `gal.five.en` con `"` y `&`; unitario con entidades `&#34;` y `&#38;`). Manual: sin texto visible bajo la foto |
| RF-7 | `<img>` suelta, sin `<a>`, `<script>`, `client:*`, `hover:` ni `transition` | check-dist 8 (unitario 8): sin `<a`, `<script`, `astro-island`, `hover:` ni `transition` en la porción. Manual: pulsar una foto no hace nada; revisión del diff (sin imports de cliente) |
| RF-8 | `loading="lazy"` en cada `<img>` | check-dist 8: `loading="lazy"` obligatorio (unitario 7); `decoding` no se comprueba |
| RF-9 | `navLinks` de `index.astro` intacto | check-dist 8: ningún `href="#galeria"` dentro de `<header>` (unitario 9); un botón del hero a `#galeria` sí se acepta (variante `gal.five.en`). `git diff` de `index.astro` solo con import y una línea |
| RF-10 | `scroll-mt-[calc(var(--header-h)+1rem)]` sin `pt` | Manual: saltar a `#galeria` desde el hero (`gal.five.en`) y por URL a 375 y 1280 px; `getBoundingClientRect().top` del `h2` ≥ `--header-h` |
| RF-11 | Sin claves nuevas; título de `applyDefaults` (`ui.nav.gallery`) | check-dist 8: `h2` igual a `ui.nav.gallery` del idioma sin título en datos (`gal.one.es`, `gal.five.en`) y 5b (ningún texto fijo de otro idioma). `site-i18n.test.mjs:193` (título por defecto en es/en/pt). `git diff` vacío de `ui-text.ts`. Ver riesgo 2 sobre pt |
| RF-12 | `break-words` en `h2` y subtítulo, `min-w-0` en cada recuadro, columnas `minmax(0,1fr)` de `grid-cols-*` | Manual a 375 y 320 px con `max*` (título 80 y subtítulo 200 caracteres sin espacios): `document.documentElement.scrollWidth <= clientWidth`, nada superpuesto; `alt` de 120 caracteres no visible (solo lo pinta el navegador con foto rota, recortado) |
| RF-13 | Sección 8 de `check-dist.mjs` y sus tests | `check-dist.test.mjs` casos 1-10 (ver más abajo); las 22 variantes de `verify:ci`; el `#galeria` del hero deja de ser «enlace roto» |
| RF-14 | Dos fixtures nuevas; `max*`, `mixed`, `image-broken` y demo ya traen galería; recuento 20→22 | `ci-verify.test.mjs` (22 variantes, nombres, número del paso, literales); `site-schema.test.mjs` (fixtures válidas y con lo que dice su nombre); `npm run verify:ci -- --out <carpeta fuera del repo>` con 22/22 en verde (incluye 12 fotos con `max.pt`) |

## Casos de los unitarios de `check-dist` (sección 8)
Se amplía el constructor `run()` con datos `gallery` y `sections` (ya pasa estos), con `gallerySection(o)` que emite `<section id="galeria"><h2>…</h2><div><div><img src alt width height loading="lazy"></div>…</div></section>` y con un `<header>` opcional. Los `o.gal*` introducen un defecto. Casos:
1. Dist correcto con galería (con y sin subtítulo, con y sin Ubicación): pasa.
2. Sin datos y sin sección: pasa (lo cubre el dist base); con 1 foto y con 12 fotos: pasan.
3. Datos con título y subtítulo pero sin fotos (o `gallery: []`): con sección falla (RF-2); sin sección pasa.
4. Hay fotos y falta la sección: falla; menos o más `<img>` que fotos, o fotos en otro orden (por `src` y `alt`): falla.
5. `h2` distinto al esperado (título de datos o neutro del idioma), o `h2` ausente: falla.
6. Sección antes del menú, después de Ubicación o después de Contacto: falla (RF-1). Con Menú → Galería → Contacto (sin Ubicación): pasa.
7. `<img>` sin `alt`, sin `width`, sin `height`, con `width` ≠ `height`, o sin `loading="lazy"` (también `loading="eager"`): falla (uno por caso). Con `decoding="async"` y sin `decoding`: pasa.
8. `<a`, `<script`, `astro-island`, `hover:` o `transition` dentro de la sección: falla (uno por caso).
9. `href="#galeria"` dentro de `<header>`: falla; el mismo enlace en el hero (fuera de `<header>`): pasa.
10. `alt` y `src` con entidades HTML (`&#34;`, `&#38;`, `&amp;`): pasa tras decodificar; direcciones repetidas: pasa.
Las pruebas existentes de las secciones 6 y 7 no cambian (con `galeria` por medio sus porciones siguen terminando donde deben).

## Plan de verificación y tareas previstas (para `/tasks`)
1. **T1 Componente**: `Gallery.astro` y la línea en `index.astro`. Con la demo (4 fotos y título propio) se ve la sección; `npm run build` y `check-dist` de la demo.
2. **T2 Fixtures + recuento de CI** (en la MISMA tarea, lección de la 003): las dos `site.gal.*`, el caso de `site-schema.test.mjs` y «20» → «22» en `ci-verify.mjs`, su test y el workflow. Comprobar con `npm run validate -- <ruta>` y `node --test scripts/ci-verify.test.mjs`.
3. **T3 check-dist**: sección 8 y `check-dist.test.mjs`. Puede escribirse sobre HTML de ejemplo, pero depende de T1 para comprobar con el HTML real.
4. **T4 Verificación y cierre**: `npm run test:schema`, `npm run test:typecheck`, `npm run build`, `node --test scripts/check-dist.test.mjs scripts/ci-verify.test.mjs`, `check-dist` con `site.min`, `site.max` y las dos `gal.*` (`SITE_DATA=...`), `npm run verify:ci -- --out <fuera del repo>` (22/22), `npm run schema:export` sin diff; revisión manual en Chrome (320, 375, 768, 1024 y 1280 px; 1, 5 y 12 fotos; es, en y pt; salto desde el hero; clic sin efecto; foto rota; consola sin errores); `AGENTS.md` y `MEMORY.md`.
T2 y T3 son independientes entre sí tras T1. Recordatorios: tareas paralelas que dependen una de otra necesitan fallo tolerado explícito; commitear cada tanda antes de la siguiente (worktrees).

## Riesgos y casos límite
1. **Imagen rota** (RF-5): depende de que `img::after` se pinte (Chrome sí; Safari no, aceptado). Si el recuadro no llevara `relative`, la capa `absolute` se saldría de él: la revisión manual con `image-broken` y la red bloqueada lo comprueba.
2. **Cobertura del título neutro en pt**: la spec dice que la diferencia «Galería» (es) / «Galeria» (pt) la confirma la variante pt, pero `max.pt` (y demo, `mixed`, `image-broken`) traen `sections.gallery.title`, y las dos variantes nuevas son es y en. En un build real el título neutro solo se ve en es y en; el de pt lo cubre `site-i18n.test.mjs:193` (`applyDefaults`). **No se añade una tercera variante** (la spec fija exactamente dos). Se pide a la persona confirmar que es suficiente.
3. **RF-2 sin variante de build**: ninguna variante trae `sections.gallery` sin fotos. Lo cubren los unitarios de check-dist y `site-text-fields.test.mjs:153`. Añadir `sections.gallery` a `site.min.en.json` obligaría a tocar una `min*` y la excepción de `site-text-fields.test.mjs:240-242`; no se hace (fuera de lo que pide la spec).
4. **Comparación del `alt` y `src` con entidades**: Astro emite `&#34;` y `&#38;`; `decodeEntities` los cubre (unitario 10) y se prueba con `gal.five.en` en un build real.
5. **Checks extra derivados** (D7, D8: `width` = `height`, `src` por posición, sin `hover:`/`transition`, sin enlace en `<header>`): salen de RF-5, RF-7, RF-9 y el RNF visual, no de RF-13 literalmente. Si la persona los considera fuera de la spec, se quitan sin afectar al resto.
6. **Hueco con Contacto si no hay Ubicación**: 64/96 px de la galería + 96 px de `Contact.astro`; es el mismo patrón que Menú → Contacto hoy. Se mira en la revisión manual.
7. **Desborde a 320 px**: cada columna mide ~136 px; `grid-cols-2` usa `minmax(0,1fr)` y las fotos llenan el recuadro (sin ancho propio), así que el desborde solo podría venir del título o subtítulo (`break-words`, comprobados con `max*`).
8. **Carga**: 12 fotos de terceros con `loading="lazy"`; el navegador decide cuándo cargar. Sin optimización de imágenes (fuera de alcance); `placehold.co` en las fixtures puede estar caído sin red (las fixtures no hacen peticiones al construir).
9. **Acoplamiento «20 variantes»** en `ci-verify.mjs`, su test y el workflow: un olvido rompe `ci-verify.test.mjs` (que ya compara el nombre del paso con `listVariants`). Se busca con `grep` en T2; los documentos de specs anteriores no se editan.
10. **Datos sensibles**: las fixtures nuevas usan `placehold.co` y textos ficticios.
11. **Tipos**: `siteConfig.gallery` es `{url, alt}[]` no opcional tras `applyDefaults`; `npm run test:typecheck` lo confirma.

## Comprobación con la constitución
- [x] 1 Simplicidad: HTML y CSS estáticos, un componente nuevo, sin dependencias ni JS de cliente (sin lightbox).
- [x] 2 La spec manda: cada cambio responde a un RF. Fuera de la spec solo hay verificación (fixtures, recuento de CI, checks D7/D8 derivados de RF-5, RF-7 y RF-9, señalados en el riesgo 5); no se toca la cabecera, Hero, Nosotros, Contacto ni el contrato. Las dudas (riesgos 2 y 3) se plantean, no se resuelven por cuenta propia.
- [x] 3 Datos separados de interfaz: sin texto fijo en el componente; el título neutro viene de `ui.nav.gallery` (`ui-text.ts`, es/en/pt, sin claves nuevas); fotos, `alt`, título y subtítulo salen de los datos; la paleta solo de tokens existentes.
- [x] 4 El build como puerta: T4 exige `test:schema`, `test:typecheck`, `build`, `check-dist` y `verify:ci` 22/22 en verde antes de dar algo por hecho.
- [x] 5 Contrato sagrado: sin cambios de forma ni de versión; `schema:export` sin diff; el menú sigue obligatorio y central.
- [x] 6 Idioma: código y nombres en inglés (`Gallery`, `gal`); documentación y comentarios de los scripts en español; interfaz en el idioma de los datos.
- [x] 7 Diseño: todo sale de `docs/design.md` (galería 1:1 uniforme, `grid-cols-2 md:grid-cols-3`, `loading="lazy"`, foto estática con radio de tarjeta, sin borde ni sombra, última fila a la izquierda, foto rota con `secondary`, secciones sin movimiento); sin colores, fuentes ni animaciones nuevos; no hace falta `/design`.

## Actualizaciones previstas
- **AGENTS.md**: línea 9 (Galería `#galeria` entre Menú y Ubicación, solo con fotos; ya no «su UI llega en la 004»); línea 41: quitar la salvedad «Hasta la spec 004 … `check-dist` falla: no enlazarla…» (un botón del hero a `#galeria` es válido con fotos) y pasar «CI: 20 variantes (demo + 19 fixtures…)» a «22 variantes (demo + 21 fixtures…)»; en la línea de la imagen rota del plato añadir que la galería la reutiliza (`.dish-img`, recuadro `relative overflow-hidden`); añadir qué comprueba `check-dist` de la galería (sección 8: existe solo con fotos y entre menú y ubicación, `h2`, una `img` por foto con `src`/`alt`/`width` = `height`/`loading="lazy"`, sin `a`, `script` ni `hover:`/`transition`, sin enlace en la cabecera) y que la galería no se enlaza desde la cabecera hasta la spec 005.
- **MEMORY.md**: estado de la spec 004 al terminar (RF, variantes 22, totales de tests); decisiones D1-D10 con su porqué; lección sobre la cobertura del título neutro en pt y que `.dish-img` es compartida; «Próximos pasos»: 005. Quitar «Hasta la 004: enlazar `#galeria`… falla check-dist» y mantenerlo en ~50 líneas.
- **docs/design.md**: sin más cambios (actualizado en `/clarify`).
