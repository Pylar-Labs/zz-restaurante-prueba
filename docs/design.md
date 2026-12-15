# Diseño — Template restaurante — Pylar Labs
Fuente de verdad visual de todas las webs generadas. Dirección única: **«Mercado fresco»** (aprobada). Sin variantes de tono ni modo oscuro.

## Concepto y audiencia
Comensales que miran desde el móvil, a menudo con prisa, para ver la carta, la dirección y los horarios, y escribir por WhatsApp. Sensación: cercana, apetitosa, luminosa y rápida de leer. Sirve a restaurantes, cafeterías, pizzerías y bares de día; con una paleta oscura de cliente seguirá funcionando, pero no se diseña para ello.

## Dirección estética
- Hacer: fondo cálido casi blanco, tarjetas redondeadas, fotos como protagonistas, precio y botón siempre visibles, mucho aire entre secciones.
- Evitar: gradientes morados, sombras pesadas, texto sobre foto sin overlay, hover en todas las tarjetas, animación en cada sección, iconos decorativos sin función.

## Paleta (solo esto varía por cliente)
Se cambian los tokens de `src/styles/theme.css` (HSL, mismo mecanismo `@theme inline`). Valores de partida; el cliente sustituye primary, secondary y accent.
| Token | Hex | HSL | Uso |
|---|---|---|---|
| background | #FFFDF8 | 43 100% 99% | fondo de página |
| card | #FFFFFF | 0 0% 100% | tarjetas |
| foreground | #1F2937 | 215 28% 17% | texto |
| muted-foreground | #5B6472 | 217 11% 40% | descripciones |
| primary | #C8321E | 8 74% 45% | botones, precios, enlaces (texto blanco encima) |
| secondary | #2F7D4F | 144 46% 33% | etiquetas, estados «abierto» |
| accent | #FFF0D9 | 36 100% 93% | chips, fondo de bloques, placeholder sin foto |
| border / input | #E8DFD0 | 38 33% 86% | filetes y campos |
- Regla de generación: todo par texto/fondo ≥ 4.5:1 (primary sobre blanco y foreground sobre background incluidos). El generador debe validarlo y, si falla, oscurecer el color. Contrastes de los valores de partida: a comprobar con herramienta (no comprobado).
- `--radius` pasa a 0.75rem (tarjetas) y los botones y chips usan `rounded-full`.

## Tipografía (decisión: dos familias, autoalojadas con `@fontsource`)
- Títulos: **Bricolage Grotesque** (variable, pesos 600-800). Cuerpo: **Nunito Sans** (variable, 400-700).
- Instaladas y autoalojadas: `@font-face` propio en `global.css`, solo latino (cubre es/en/pt), `font-display: swap`, una precarga para el cuerpo, presupuesto 120 KB (`check-dist`). Fallback: `system-ui, sans-serif`.
- Escala: h1 `text-4xl md:text-6xl` (800), h2 `text-3xl md:text-4xl` (700), categoría h3 `text-xl md:text-2xl` (700), nombre de plato h4 `text-lg` (700), textos de datos con `break-words` (dentro de flex, `min-w-0` + `[overflow-wrap:anywhere]`), cuerpo `text-base` (16 px mínimo), descripción `text-sm`, precio `text-lg` (700, `tabular-nums`). Línea de texto < 70 caracteres (`max-w-prose`).

## Espaciado y forma
- Base 4 px (escala Tailwind). Secciones `py-16 md:py-24`, contenedor `max-w-6xl px-4`, huecos de grilla `gap-4 md:gap-6`. El menú usa `pb-24` en móvil: margen para el botón flotante de WhatsApp.
- Tarjetas: `rounded-2xl`, borde 1 px `border`, sombra solo `shadow-sm`, `overflow-hidden`, `min-w-0` y misma altura en la fila (`h-full`, `items-stretch`). Botones: `rounded-full`, alto mínimo 44 px. Chips: `rounded-full`, `bg-accent`.
- Fotos: platos 4:3, nosotros 4:3, hero 16:9 (en móvil la recorta `object-cover`), galería 1:1 uniforme (todas las fotos cuadradas); siempre `object-cover` con `width`/`height` para evitar saltos de layout.

## Movimiento
- Un solo momento orquestado: entrada del hero (opacidad + `translateY` de 8 px, `ease-out`, ≤ 300 ms, CSS puro: `.hero-enter` en `global.css`). Sin animaciones infinitas (se elimina el rebote de la flecha).
- Pulsación de botones `scale(0.97)`; hover solo bajo `@media (hover: hover)` y solo en botones y enlaces: las tarjetas no llevan hover ni `transition`; solo se animan `nav` y `<a>` (chips de la barra y botón del plato). Solo `transform` y `opacity`.
- `prefers-reduced-motion`: se quita el desplazamiento y queda un fundido breve; el scroll de anclas pasa a `auto`.

## Componentes y patrones
- **Hero** (rediseño 006): con `hero.image`, foto a sangre (`object-cover`, `width`/`height`) con overlay en degradado hacia abajo de negro fijo (`black/70` → `black/90`; excepción a la paleta, decidida en la 006 para que el contraste no dependa del `foreground` del cliente: ≥ 8:1 sobre foto blanca) tras el texto, y texto en blanco. Sin foto, fondo liso `accent` y texto `foreground`, sin degradados. Altura `min-h-[80svh]`, contenido centrado en móvil y a la izquierda desde `md`; la foto llena el hero con `object-cover` (16:9 de origen; en móvil la recorta la altura del hero, sin segunda imagen 4:5). Orden: chip de tagline `bg-background/90` + `foreground` con y sin foto (sobre el fondo `accent`, un chip `accent` no se vería), h1 `text-4xl md:text-6xl`, subtítulo `max-w-prose`, CTA primario relleno y secundario `outline` (con fondo opaco, legible sobre foto). Sin flecha de scroll.
- **Sobre nosotros** (rediseño 006): `py-16 md:py-24`, título centrado como el resto de secciones. Con `about.image`: 2 columnas desde `md` (texto `max-w-prose` y foto 4:3 `rounded-2xl`); en móvil, texto y foto debajo. Sin foto: una columna centrada de `max-w-prose`. Destacados: chips `bg-accent` + `accent-foreground` (no `primary` sobre `primary/10`).
- **Menú (central)**: barra sticky de anclas `#categoria` bajo el encabezado, chips en una fila con scroll horizontal en móvil, sin JS de cliente (`scroll-behavior: smooth`). Solo existe con 2 o más categorías. Alto `--menu-bar-h` 3,5 rem bajo `--header-h` 4,25 rem, fondo `background` con `border-b`, chips `min-h-11 text-sm bg-accent`, sin barra de scroll y con difuminado a la derecha (`.menu-bar-scroll`). Cada sección usa `scroll-mt` = header + barra + 1 rem (sin barra, header + 1 rem). Categorías libres en el orden de los datos; cada una es `<section>` con `h3`, ancla de `categoryAnchor()` y `break-words`. Grilla 1 columna en móvil, 2 en `md`, 3 en `xl`. Con muchas categorías la barra solo hace scroll: no hay pestañas ni acordeones.
- **Tarjeta de plato**: con foto, imagen 4:3 arriba, luego nombre, descripción (con foto, máx. 3 líneas con `line-clamp-3`; sin foto, sin límite), fila inferior con precio (`whitespace-nowrap`) y botón WhatsApp (Reservar / Pedir / Consultar, texto de configuración) siempre relleno `primary`, `min-h-11`; su etiqueta (hasta 40 caracteres) se parte con `[overflow-wrap:anywhere]` y el botón crece (`grow basis-40`). Sin foto: la tarjeta pierde la imagen y se vuelve una fila compacta con una banda `primary` de 4 px a la izquierda; no se deja hueco ni imagen genérica. Plato sin precio: se omite la fila de precio y el botón ocupa el ancho.
- **Galería**: CSS grid `grid-cols-2 md:grid-cols-3`, `loading="lazy"`, `alt` obligatorio desde los datos. Sin lightbox: cada foto es una imagen estática, sin enlace ni JS, solo con esquinas redondeadas (radio de tarjeta), sin borde ni sombra. Última fila incompleta alineada a la izquierda con el tamaño de columna; foto rota con el fondo `secondary` como en los platos (solo verificado en Chrome).
- **Ubicación y horarios**: desde `md`, 2 columnas de igual ancho alineadas arriba: tarjeta de horarios (rótulo `h3` «Horarios», lista día/hora; si no caben, las horas bajan bajo el día) a la izquierda; a la derecha, mapa (si hay) y debajo la tarjeta de dirección (rótulo `h3` «Dirección», dirección en texto y botón «Cómo llegar» relleno `primary`, `min-h-11`). Apilado en móvil, horarios primero. Con una sola parte, esa parte centrada al ancho de una columna. Mapa en `<iframe loading="lazy" title="…">` con proporción 4:3 (altura reservada). Subtítulo de sección como en Menú. No se resalta «abierto ahora» (requeriría JS y zona horaria).
- **Contacto** (rediseño 006, sin formulario): `py-16 md:py-24`, título y subtítulo centrados. Protagonista, un bloque WhatsApp `bg-primary text-primary-foreground`, `rounded-2xl`, ancho `max-w-xl`, icono, `ui.whatsapp.title` y subtítulo en `primary-foreground` pleno (sin `opacity`), enlace entero con `min-h-11`. Debajo, teléfono (`tel:`) y email (`mailto:`) como botones `outline` `rounded-full` `min-h-11` con su texto visible, solo los que existan. La dirección no se repite: vive en Ubicación, que existe siempre que hay `location`, y ahí está «Cómo llegar». Fondo `background` (no `muted/30`) para alternar con Nosotros.
- **WhatsAppFloat** (rediseño 006): `bg-primary text-primary-foreground`, `shadow-sm`, foco con `ring-offset`, sin `scale-110`, pulsación `scale(0.97)`, `bottom` con `max(1.5rem, env(safe-area-inset-bottom))`. Fijo abajo a la derecha; no tapa el botón de un plato (margen inferior en la grilla).
- **Destacados** (spec 007, solo `plan: "negocio"`, página principal; ocupa el lugar de `#menu`, mantiene ese ancla): `py-16 md:py-24`, `h2` y subtítulo centrados como el resto (los de `sections.menu`). Hasta 4 tarjetas de plato **idénticas a las del menú** (mismo markup, foto 4:3, botón WhatsApp del modo configurado; sin barra de categorías ni `h3` de categoría; el nombre del plato pasa de `h4` a `h3`). Rejilla 1 columna a 375, 2 desde `md` (768) y 2 a 1280 con contenedor `max-w-4xl` centrado: 4 columnas dejaría tarjetas de ~262 px con precio y botón apretados (no medido) y 3 dejaría un huérfano. Debajo, centrado y con `mt-8`, botón «Ver menú completo» (`ui.menuPage.viewFull`) relleno `primary`, `buttonVariants` default, `min-h-11`, enlace a `/menu/`. `pb-24` en móvil por el botón flotante, como el menú.
- **Página de menú** (`/menu/`, spec 007): sin hero ni banner. La cabecera fija y, debajo, el ProductGrid actual tal cual (barra de categorías sticky, tarjetas, `scroll-mt`), con un relleno superior de `--header-h` en el `main` (la cabecera es `fixed`). Su encabezado (`sections.menu.title` y subtítulo) pasa a ser el único `h1` de la página, con las mismas clases (`text-3xl md:text-4xl`); las categorías suben a `h2` y los platos a `h3` (misma apariencia). Sin pie de página distinto: reutiliza el pie y el botón flotante.
- **Página libre** (`/<slug>/`, spec 007): mismo relleno superior de cabecera; `h1` con el título de la página, centrado, `text-3xl md:text-4xl`, `break-words`, `max-w-prose` (hasta 80 caracteres). Hasta 6 bloques apilados con `py-8 md:py-12` entre ellos; cada bloque: `h2` (`text-xl md:text-2xl`, 700), texto `max-w-prose` (`text-base`, `break-words`) y foto opcional. Con foto: 2 columnas desde `md` (texto a la izquierda, foto 4:3 `rounded-2xl` a la derecha, `object-cover`, `width`/`height`, `loading="lazy"`, `alt` de los datos), igual que Sobre nosotros; en móvil, título, texto y foto debajo. Sin foto: una columna centrada `max-w-prose` con el `h2` centrado. Sin zigzag, sin tarjetas ni fondos alternados; todo en `background`. Sin hover ni animación.
- **Cabecera Negocio+** (spec 007): 7 enlaces: Inicio · Nosotros · Menú (`/menu/`) · título de la página libre (`/<slug>/`) · Galería · Ubicación · Contacto (Galería y Ubicación solo si existen). Desde `/menu/` y `/<slug>/` los enlaces a secciones van a `/#ancla`; el del propio sitio resalta con `aria-current="page"` y `text-foreground`. El título de la página libre se trunca en el enlace (`max-w-[12rem] truncate`, `title` con el título completo; en el desplegable se muestra entero y puede partirse). Medido (Nunito Sans 14 px/500, `gap-6`, CTA ~82-89 px, nombre `text-xl` 700): con 7 enlaces el menú horizontal **no cabe a `lg`**: con el nombre a 260 px el título de página tendría que medir ≤ ~86 px (pt, el peor); con 12 rem a `xl` (1280) quedan ~282 px para el nombre en pt y más en es/en. Decisión: en Negocio+ el menú horizontal aparece desde `xl` (1280) y por debajo hay desplegable (botón de menú `xl:hidden`); Catálogo sigue en `lg`. La altura, el CTA global y las reglas del nombre no cambian.
- **Estados**: categoría sin platos no se muestra; imagen que falla muestra el fondo `secondary` (capa `img::after`, `.dish-img`; verificada solo en Chrome, no en Safari); menú vacío no se renderiza (el contrato lo impide).

## Accesibilidad mínima
Contraste ≥ 4.5:1, foco visible (`ring` 2 px con `ring-offset`), objetivos táctiles ≥ 44 px, sin desborde horizontal a 375 px, un solo `h1`, jerarquía h2 > h3 (categoría) > h4 (plato) en el menú, `lang` de la página según el idioma, barra de anclas como `<nav aria-label>`. Texto sobre foto solo con overlay (≥ 4,5:1 en el peor caso); iconos decorativos con `aria-hidden`.

## Decisiones descartadas
- Oscuro «Barra y neón»: exige duplicar tokens y fotos buenas; sin modo oscuro (decidido).
- Serif editorial «Mesa de mantel»: no encaja en bares y casual.
- Variantes de tono (`tone`) por cliente: tocaría el contrato del generador; fuera de alcance.
- Pestañas con JS para el menú y lightbox: contra el principio de la constitución (sin JS de cliente).
- Fuentes de Google por CDN: se prefiere autoalojar (rendimiento y privacidad).
- Hero partido en 2 columnas y franja de datos (dirección/horario) en el hero: se repite lo de Ubicación; elegida la foto a sangre (rediseño 006).
- Formulario de contacto (maqueta) y verde fijo `#25D366` en el botón flotante: retirados; WhatsApp usa `primary`.
