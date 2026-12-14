# Plan 002 — Menú por categorías
> El CÓMO. Debe cumplir `docs/constitution.md` y cubrir todos los RF de `spec.md` (RF-1..RF-16).

## Enfoque técnico
Todo es HTML y CSS estático. No se añade JS de cliente.
- **Menú**: se reescribe `ProductGrid.astro`. Sale una barra `<nav>` sticky con chips `<a href="#ancla">` y, debajo, una `<section>` por categoría con su `h3`.
  - Las anclas salen de `categoryAnchor()` del contrato.
  - El desplazamiento suave y el margen de salto son CSS puro (`scroll-behavior`, `scroll-margin-top`).
  - Tarjeta con foto y fila compacta sin foto son dos ramas del mismo mapa de platos.
- **Una sola fuente de alturas**: dos variables CSS en `global.css` (`--header-h`, `--menu-bar-h`).
  - La cabecera pasa de `py-4` (altura que depende del contenido, hoy ~67/69 px) a una altura fija `h-[var(--header-h)]`.
  - La barra usa `top-[var(--header-h)]` y `h-[var(--menu-bar-h)]`.
  - Cada categoría usa `scroll-margin-top: calc(var(--header-h) + var(--menu-bar-h) + 1rem)`.
  - Valores propuestos: `--header-h: 4.25rem` (68 px, el mismo en móvil y en `md`) y `--menu-bar-h: 3.5rem` (chips de 44 px más `py-1.5`).
- **Imagen rota sin JS**: el contenedor `aspect-[4/3] bg-secondary` conserva la proporción. El `<img>` lleva una clase con `img::after { content:""; position:absolute; inset:0; background: hsl(var(--secondary)) }`. Los navegadores solo pintan el pseudoelemento `::after` de un `<img>` cuando la imagen falla, así que esa capa cubre el icono roto y el alt visible. Una imagen sana no lo muestra.
- **Tokens globales**: se sustituyen los valores HSL de `theme.css` por los de la spec (RF-12), incluidos los derivados.
  - `--radius` pasa a 0.75rem.
  - Se añaden `--font-sans` (Nunito Sans Variable) y `--font-heading` (Bricolage Grotesque Variable) en `@theme inline`, con respaldo `system-ui, sans-serif`.
  - En `global.css`, `@layer base` pone `body` en `font-sans` y `h1..h4` en `font-heading`.
- **Botón global** (`button.tsx`): base `rounded-full`, `min-h-11`, `active:scale-[0.97]`, y `transition` solo de color y `transform`.
  - Se quita `rounded-md` de los tamaños. Los tamaños `sm`, `default` e `icon` suben a 44 px; `lg` conserva `min-h-12`.
  - El `hover:` de Tailwind 4 ya se aplica solo con `@media (hover:hover)`, así que no hace falta más. Hay que comprobarlo en el CSS compilado (tarea T2).
  - El plato usa `variant: default` siempre (sin `outline`), con `cn()` para permitir `h-auto whitespace-normal text-center`.
- **Fuentes**: se instalan `@fontsource-variable/bricolage-grotesque` y `@fontsource-variable/nunito-sans`.
  - No se importa su `index.css`: declara todos los subconjuntos y Vite emitiría todos los `.woff2`.
  - Se escriben dos `@font-face` propios en `global.css`, con `font-display: swap`, `font-weight` en rango y `src` apuntando al archivo `files/<familia>-latin-wght-normal.woff2` del paquete. Solo `latin`.
  - La precarga del cuerpo (una sola) se hace en `index.astro` con `import url from "...nunito-sans-latin-wght-normal.woff2?url"` y `<link rel="preload" as="font" type="font/woff2" crossorigin>`.
  - Si el paquete no deja importar `files/...` (campo `exports`) o el nombre difiere, se usa la ruta real. Se confirma en T1.
- **Alternativas descartadas**: `index.css` de fontsource (pesa más por cargar todos los subconjuntos); JS para resaltar la categoría activa (fuera de la spec); chips con `<details>` o pestañas (fuera de la spec); poner el `@font-face` en `theme.css` (ahí solo va la paleta).

## Archivos a crear / modificar
| Archivo | Cambio |
|---|---|
| `package.json` (+ lockfile si existe) | 2 dependencias nuevas: `@fontsource-variable/bricolage-grotesque`, `@fontsource-variable/nunito-sans` (aprobadas en la spec) |
| `src/styles/theme.css` | Tokens HSL de RF-12 y derivados; `--radius: 0.75rem`; `--font-sans` y `--font-heading` en `@theme inline` |
| `src/styles/global.css` | `@font-face` latin x2; `--header-h` y `--menu-bar-h`; `html{scroll-behavior:smooth}` con `prefers-reduced-motion` → `auto`; base de fuentes; `.dish-img::after` (capa de imagen rota); máscara de la pista de scroll de la barra |
| `src/components/ui/button.tsx` | Radio, alto, pulsación y transición (global) |
| `src/components/sections/ProductGrid.astro` | Reescritura: barra, secciones, grilla, tarjeta con foto, fila sin foto, fila precio+botón, `pb` para el flotante |
| `src/pages/index.astro` | Cabecera: altura fija con el token; `<link rel="preload">` de la fuente del cuerpo. No se toca el script del menú móvil |
| `src/content/ui-text.ts` | Clave `aria.menuCategories` en es, en y pt (la única clave nueva) |
| `scripts/check-dist.mjs` | Comprobaciones nuevas del menú y de las fuentes (ver el mapa de pruebas); variable opcional `DIST_DIR` (por defecto `dist`) para poder probarlo |
| `scripts/check-dist.test.mjs` (nuevo) | Pocos casos con HTML mínimo: pasa y falla por nav, chips, `img` sin tamaño, 2 `h1`, fuente remota y peso |
| `scripts/fixtures/site.mixed.json` (nuevo) | Platos con/sin foto y con/sin precio, precio 99999999.99, etiqueta de 40 caracteres, modo `reservar`; datos sintéticos |
| `scripts/fixtures/site.image-broken.json` (nuevo) | Datos válidos con una imagen en un dominio `.invalid` (no resuelve nunca) |
| `scripts/ci-verify.mjs`, `scripts/ci-verify.test.mjs`, `.github/workflows/verificacion.yml` | «14 variantes» → «16» (nombre del paso y tests; el comentario de `listVariants` no cambia). `listVariants` las lista solo |
| `package.json` → `test:schema` | Añadir `scripts/check-dist.test.mjs` a la lista |
| `AGENTS.md`, `MEMORY.md` | Ver «Actualizaciones previstas» |

**No se tocan**: `site.schema.ts`, `site.data.json`, `site.config.ts`, `price-format.ts`, `docs/site-schema.md`, `docs/site.schema.json` (se confirma con `schema:export` sin diff), `Hero`, `About`, `Contact` (heredan tokens y botón y ya está), `WhatsAppFloat` (RF-16 se resuelve con el margen del menú), el script del menú móvil y el CTA ad hoc de la cabecera (`rounded-lg`, queda para la 005). Tampoco se crea `tailwind.config.js`, y no hay `tests/`.

## Modelo de datos / interfaces
- **Contrato 1.0 sin cambios** (RF-15): ni forma, ni campos, ni límites, ni versión, ni `CHANGELOG`. Los fixtures nuevos son datos válidos de la 1.0.
- **Interfaz de textos**: `ui.aria.menuCategories` (string) en es («Categorías del menú»), en («Menu categories») y pt («Categorias do cardápio»). Los marcadores no cambian (no lleva ninguno).
  - `site-i18n.test.mjs` ya comprueba que los tres idiomas tengan las mismas claves.
  - Los textos están pendientes de hablante nativo (aceptado en la spec).
- **CSS (interfaz interna)**: `--header-h` y `--menu-bar-h` en `:root`. `--font-sans` y `--font-heading` en `@theme inline`.
- **Entradas del menú**: los platos usan `menu.buttonMode`, `ctaLabel`, `currency` y `formatPrice()` como hoy.
  - Imágenes: `width=800 height=600` fijos (la proporción 4:3 la fija el contenedor y `object-cover`; son constantes de maquetación, no texto).
  - `loading="lazy"` y `decoding="async"`.
  - Defensa de RF-5: `categories.filter(c => c.dishes.length > 0)` antes de pintar la barra y las secciones.
  - La barra solo se pinta si el resultado filtrado tiene 2 o más categorías.

## Diseño de la UI (tokens de `docs/design.md` y de la spec)
- **Sección**: `pt-16 pb-24 md:py-24`.
  - El `pb-24` garantiza ≥80 px libres bajo el último botón (flotante 56 px + 24 px de margen) también en móvil (RF-16).
  - Además `scroll-mt-[var(--header-h)]` en `#menu`: el enlace «Menú» de la cabecera no deja el h2 tapado (la propia sección del menú queda dentro de la 002).
- **Barra** (hija directa del contenedor del menú, para que el sticky dure todo el menú):
  - `sticky top-[var(--header-h)] z-30 -mx-4 px-4 h-[var(--menu-bar-h)] bg-background border-b border-border`, con `z-30` bajo el `z-40` de la cabecera.
  - Dentro: `<ul class="flex h-full items-center gap-2 overflow-x-auto pr-8">` con scroll horizontal solo en la lista, `overscroll-x-contain` y barra de scroll oculta.
  - Pista de «hay más»: `mask-image: linear-gradient(to right, #000 calc(100% - 2rem), transparent)`. El `pr-8` deja el último chip fuera del fundido al llegar al final.
  - Chip: `inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full bg-accent px-4 text-sm font-semibold text-foreground` y foco `focus-visible:ring-2 ring-ring ring-offset-2`. El hover va solo con `hover:` (ya limitado a dispositivos con hover) en `hover:bg-accent/70`.
- **Categoría**: `<section id={anchor} class="scroll-mt-[calc(var(--header-h)+var(--menu-bar-h)+1rem)]">` con `h3` (`font-heading text-xl md:text-2xl font-bold`). Con una sola categoría el margen es solo `var(--header-h)+1rem`.
- **Grilla**: `grid gap-4 md:gap-6 md:grid-cols-2 xl:grid-cols-3`, `items-stretch`.
- **Tarjeta con foto**: `flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm`.
  - Imagen en un contenedor `relative aspect-[4/3] bg-secondary`; el `img` lleva `.dish-img h-full w-full object-cover`.
  - Cuerpo `flex flex-1 flex-col p-4`: `h4` `font-heading text-lg font-bold`, descripción `text-sm text-muted-foreground line-clamp-3`, fila inferior `mt-auto`.
- **Fila sin foto**: misma tarjeta en `flex-row`; `<span aria-hidden class="w-1 shrink-0 bg-primary">` (4 px) y cuerpo con la descripción completa (sin `line-clamp`), con la fila precio+botón abajo (`mt-auto`). Los botones de celdas contiguas se alinean al borde inferior porque la tarjeta es `h-full` y la fila inferior `mt-auto`.
- **Fila precio+botón**: `mt-4 flex flex-wrap items-center gap-3`.
  - Precio: `whitespace-nowrap tabular-nums text-lg font-bold text-primary`.
  - Botón: `<a>` con `buttonVariants()` + `grow basis-40 h-auto min-h-11 whitespace-normal text-center py-2.5`. Si precio y botón no caben, el botón baja a su línea a ancho completo (RF-10). Sin precio, es el único elemento y ocupa todo el ancho (RF-9). Siempre `variant: default`, `target="_blank"` y `rel="noopener noreferrer"`.
- **Nombres y descripciones largos**: `break-words` en `h3` y `h4`, y `min-w-0` en los contenedores flex.
- **Movimiento**: el menú no lleva `transition` ni `hover` en tarjetas (se quitan `group`, `hover:shadow-md`, `-translate-y-1` y el zoom). Lo único con movimiento es `active:scale-[0.97]` del botón.
- **Contraste de partida** (cálculo propio con la fórmula WCAG, a confirmar en DevTools):
  - `primary`/blanco ≈ 5.3:1.
  - `primary` con hover `/90` sobre crema ≈ 4.6:1 (justo sobre 4.5).
  - `secondary`/blanco ≈ 5.0:1.
  - `muted-foreground`/blanco ≈ 6.0:1.
  - `border`/blanco ≈ 1.3:1 (decisión (a), ver riesgo 6).

## Mapa RF → implementación → test
Los tests automáticos son `check-dist` (tras cada build, también en las 16 variantes de `verify:ci`) y `check-dist.test.mjs` (unitarios). El resto es manual en Chrome (MCP DevTools) según la tabla de verificación de la spec.

| RF | Dónde se implementa | Test que lo verifica |
|---|---|---|
| RF-1 | `ProductGrid.astro`: `<nav aria-label={ui.aria.menuCategories}>` con un `<a href="#{categoryAnchor(name)}">` por categoría, en el orden de los datos, solo con ≥2 | check-dist: con ≥2 categorías hay un `<nav>` con `aria-label` igual al texto del idioma, nº de chips = nº de categorías y cada `href` = `categoryAnchor(name)` en orden; el enlace roto ya lo cubre la comprobación 1. Fixtures `site.max`, `demo`, `mixed` |
| RF-2 | `global.css` (variables, `scroll-behavior`, `prefers-reduced-motion`); `index.astro` (cabecera de altura fija); `ProductGrid.astro` (sticky y `scroll-margin-top`) | Manual en Chrome a 375 y 1280 px: barra pegada bajo la cabecera, opaca, sin taparla; tras pulsar un chip, `getBoundingClientRect().top` del `h3` ≥ `--header-h` + `--menu-bar-h`; con reduced-motion el salto es inmediato. Se comprueba que la cabecera mide `--header-h` a 375 y 1280 (si el cálculo no coincide, se ajusta el token) |
| RF-3 | Lista `overflow-x-auto` solo en la barra, chips `whitespace-nowrap shrink-0`, máscara y `pr-8` | Manual con `site.max` (12 categorías) a 320, 375 y 1280: scroll solo en la barra, pista visible, `document.documentElement.scrollWidth <= clientWidth`. Sin pestañas ni resaltado: nada de JS (revisión del HTML) |
| RF-4 | `ProductGrid.astro`: barra condicionada a `visibleCategories.length >= 2`; el `h3` siempre se pinta | check-dist: con 1 categoría no hay `<nav aria-label>` del menú y sigue el `h3`. Fixture `site.min` |
| RF-5 | `ProductGrid.astro`: `h2` antes de las secciones, `<section>` + `h3` por categoría, filtro de categorías sin platos | check-dist: porción del menú (de `id="menu"` al siguiente `<section>` fijo, no la regex perezosa actual); el `h2` va antes del primer `h3`, nº de `h3` = nº de categorías, nº de `h4` = nº de platos, ningún `h4` antes de su `h3`, un solo `h1` en la página. Unitario: caso sin `h1` y caso con dos |
| RF-6 | Clases de la grilla: `md:grid-cols-2 xl:grid-cols-3` | Manual a 375, 768, 1024 y 1280 px: 1, 2, 2 y 3 columnas |
| RF-7 | `ProductGrid.astro`: contenedor `aspect-[4/3]`, `img` con `width`/`height`, `object-cover`, `alt`, `line-clamp-3`, fila inferior | check-dist: todo `<img>` del menú lleva `width`, `height` y `alt`. Manual: proporción 4:3 y descripción truncada en `site.mixed` |
| RF-8 | `ProductGrid.astro`: rama sin foto en `flex-row` con la banda `w-1 bg-primary`; botón en `mt-auto` | Manual con `site.mixed`: fila compacta, banda de 4 px, botones alineados abajo en la misma fila de la grilla. Contraste de la banda con DevTools |
| RF-9 | `ProductGrid.astro`: la fila de precio es condicional y el botón es `grow` | Manual con `site.mixed`: el botón ocupa todo el ancho. check-dist (indirecto): el número de enlaces `wa.me` de plato coincide con el número de platos |
| RF-10 | `button.tsx` (`rounded-full`, `min-h-11`); fila `flex-wrap` con precio `whitespace-nowrap`; `variant: default` fijo; `target`/`rel` | check-dist: enlaces de plato con `target="_blank"` y `rel="noopener noreferrer"`, y el mensaje del modo (ya existe). Manual a 375 px con `site.mixed` (precio 99.999.999,99 y etiqueta de 40 caracteres): se apilan, sin desborde ni recorte, botón ≥44 px, relleno `primary`. Modo `reservar` con etiqueta propia: botón con `ctaLabel` y mensaje de reserva |
| RF-11 | `global.css` `.dish-img::after` + contenedor `bg-secondary aspect-[4/3]` | Manual en Chrome con `site.image-broken` (host `.invalid`) y con una URL 404: fondo verde sólido, sin icono ni alt visible, caja 4:3 sin cambios (CLS 0 en DevTools). Contraste del fondo frente a la tarjeta |
| RF-12 | `theme.css` (tokens y radio); `global.css` (`@font-face`, base); `button.tsx`; `index.astro` (precarga); `package.json` | check-dist: sin `fonts.googleapis`/`fonts.gstatic` en html ni css; una sola precarga `font/woff2` con `crossorigin` y nombre de Nunito Sans; los `.woff2` de `dist` son exactamente 2, ambos `latin` (ninguno `latin-ext`), y suman ≤ `FONT_BUDGET_KB`. Manual: inspeccionar el valor computado de `--primary`, `--radius` y la familia de `body` y `h2`; hero y contacto heredan el botón |
| RF-13 | Sin `transition` ni `hover` en tarjetas; solo `active:scale-[0.97]` en `button.tsx` | check-dist (indirecto): ninguna tarjeta de plato lleva `hover:` ni `transition`. Manual: tarjetas sin movimiento al pasar el ratón; el botón escala al pulsar |
| RF-14 | `ui-text.ts` (`aria.menuCategories`); `ProductGrid.astro` (`<nav aria-label>`, `h2/h3/h4`, foco, 44 px); tokens de contraste. **Bordes (decisión (a))**: no se cambia el token `border`/`input`; los chips se apoyan en el texto (≥4.5:1) y en el foco visible (anillo de 2 px ≥3:1) | `site-i18n.test.mjs` (claves iguales en los tres idiomas); check-dist: `aria-label` del `nav`, un `h1`, jerarquía h2>h3>h4. Manual: foco visible de 2 px, objetivos ≥44 px, y contraste con DevTools de los pares de texto, anillo de foco, banda y fondo de imagen rota (si falla uno, se oscurece el token y se anota). El borde de los controles no se mide contra 3:1: el punto de RF-14 sobre bordes de controles se reformula en `spec.md` para texto y foco |
| RF-15 | No se toca `site.schema.ts` ni los datos | `npm run test:schema` en verde y `npm run schema:export` sin cambios en `docs/` (`git diff` vacío en `docs/site-schema.md` y `docs/site.schema.json`) |
| RF-16 | `ProductGrid.astro`: padding inferior `pb-24` de la sección | Manual a 375 px: al llegar al final del menú, el último botón queda libre del flotante (`site.mixed` o la demo). Se acepta que lo tape mientras se desplaza |

## Plan de verificación y tareas previstas (para `/tasks`)
1. **T1 Fuentes y peso**: `npm i` de los dos paquetes; listar `node_modules/@fontsource-variable/*/files/*latin-wght-normal.woff2` y medir el tamaño real. Confirmar la ruta de importación de `files/` y fijar `FONT_BUDGET_KB`.
2. **T2 Tokens y botón**: `theme.css`, `global.css`, `button.tsx` y la precarga. Revisar en el CSS compilado que `hover:` va dentro de `@media (hover:hover)`.
3. **T3 Textos**: `aria.menuCategories` en es, en y pt.
4. **T4 Menú**: `ProductGrid.astro` y la altura fija de la cabecera.
5. **T5 Fixtures** `mixed` e `image-broken`, y el cambio de 14 a 16 variantes.
6. **T6 check-dist** y `check-dist.test.mjs`.
7. **T7 Verificación manual en Chrome** (tabla de la spec; 320, 375, 768, 1024 y 1280 px) y cierre (`test:schema`, `test:typecheck`, `build`, `verify:ci`).

## Presupuesto de fuentes ([NECESITA ACLARACIÓN] de la spec)
**No se ha podido medir**: no hay `node_modules` en el repo, así que no se ha visto el peso real de los paquetes.
- Estimación (de memoria, no comprobada): con solo el eje `wght` y solo `latin`, cada familia pesa unas decenas de KB, de modo que las dos deberían quedar por debajo de 120 KB.
- Valor provisional: **120 KB**, como `FONT_BUDGET_KB` en `check-dist.mjs`.
- T1 lo mide con el peso real. Si la suma sale ≤120 KB, la cifra se confirma. Si sale más, no se sube sola: se para y se pregunta (alternativa: pesos estáticos, que son menos flexibles).
- Hasta T1 la aclaración sigue pendiente y no se escribe código que dependa de la cifra.

## Riesgos y casos límite
1. **Altura de cabecera real ≠ token**: con la altura fija ya no depende del contenido. Si el nombre largo o el menú móvil abierto cambian la altura, el sticky se desfasa. Mitigación: contenedor interno de altura fija (el desplegable móvil queda fuera de esa altura); comprobación manual a 375, 1023 y 1024 px (checklist de cabecera de `AGENTS.md`).
2. **`img::after` en imagen rota** depende del navegador: Chrome y Firefox lo pintan, Safari puede variar. La spec solo exige Chrome. Se anota la limitación en `AGENTS.md`.
3. **Importar `files/...woff2`** puede estar bloqueado por el `exports` del paquete o tener otro nombre. T1 lo comprueba. Alternativa si no es posible: copiar los dos `.woff2` a `src/assets/fonts/` (sin tocar la dependencia), previa consulta.
4. **El cambio global de tokens y botones afecta al hero, about y contacto** hasta la spec 005 (aceptado). Se revisa a ojo que nada quede ilegible. Los títulos tapados por la cabecera siguen para la 005.
5. **`check-dist` parte el HTML**: las secciones de categoría están anidadas en `<section id="menu">`. La regex perezosa del punto 4 cortaría en el primer `</section>` (válido para el `h2`, que va antes). Las nuevas comprobaciones usan su propia porción, que termina en la siguiente sección fija o en `</main>`.
6. **Contraste de bordes de control (decidido: opción (a))**: `border`/`input` (#E8DFD0) sobre blanco da ≈1.3:1, lejos de 3:1. Decisión de la persona: no se cambia el token. Los chips se apoyan en el texto (≥4.5:1) y en el foco visible (anillo de 2 px), y el punto de RF-14 sobre bordes de controles se reformula en `spec.md` para texto y foco (edición del coordinador). Los campos del formulario de contacto (spec 005) tienen el mismo borde y no se tocan aquí.
7. **Fixture `.invalid`**: ningún build ni test necesita red. La imagen solo falla cuando un navegador abre la página.
8. **Acoplamiento «14 variantes»**: el número está en el nombre de un paso de la CI, en `ci-verify.mjs` y en sus tests. Si se deja algún sitio con 14, falla una prueba. T5 hace `grep "14 variantes"`.
9. **Nombres muy largos y 12 categorías**: `break-words` y `min-w-0` en las tarjetas; la barra solo desborda dentro de sí misma. `site.max` lo cubre.
10. **Subpíxeles**: `--header-h` en rem (4.25rem) y el redondeo de DevTools pueden dar ±1 px; la medida acepta ±1 px.

## Decisiones tomadas en el plan (aprobadas)
1. Variantes de CI: 14 pasan a 16 (dos fixtures nuevos).
2. Cabecera de altura fija (`4.25rem`).
3. `pb-24` en la sección del menú y `scroll-mt` en `#menu`.
4. Fuentes con `@font-face` propio (solo el `.woff2` latino).
5. Archivo de test nuevo `check-dist.test.mjs` y variable opcional `DIST_DIR`.
6. Bordes de control: opción (a), el token `border`/`input` no cambia; los chips se apoyan en texto y foco.
7. Presupuesto de 120 KB: provisional hasta medir en T1.

## Comprobación con la constitución
- [x] 1 Simplicidad: HTML y CSS estáticos; sin JS de cliente; solo las 2 dependencias aprobadas. Sin componentes nuevos, y se reescribe el que existe.
- [x] 2 La spec manda: cada cambio está en un RF. Se señalan las dos decisiones propias que van más allá del texto literal (`scroll-mt` de `#menu` y `pb-24`); la primera se puede quitar.
- [x] 3 Datos separados de interfaz: la única clave nueva de texto va en `ui-text.ts` (es, en, pt); la paleta y las familias solo en `theme.css`; los componentes no llevan texto fijo; el nombre de la categoría y del plato salen de los datos.
- [x] 4 El build como puerta: T7 exige `build`, `test:schema`, `test:typecheck` y `verify:ci` en verde; ninguna tarea avanza con el build roto.
- [x] 5 Contrato sagrado: sin cambios de forma (RF-15); se confirma con `schema:export` sin diff.
- [x] 6 Idioma: código en inglés; este plan y los comentarios de los scripts en español; la interfaz en el idioma de los datos.

## Actualizaciones previstas
- **AGENTS.md**: fuentes `@fontsource` y presupuesto; tokens globales y `--header-h`/`--menu-bar-h` (cabecera de altura fija); `button.tsx` global (`rounded-full`, 44 px); qué comprueba ahora `check-dist` (nav, chips, `img`, jerarquía, fuentes); CI: 16 variantes (demo + 15 fixtures); límite de la capa de imagen rota (`img::after`).
- **MEMORY.md**: estado de la spec 002; decisiones y su porqué; el aprendizaje de `img::after`.
- **docs/design.md** (propuesta, para `/design`): alinear con la spec 002, que lo supera en estos puntos: `line-clamp-3`; banda sin foto en `primary`; imagen rota en `secondary`; tarjeta `rounded-2xl`.
