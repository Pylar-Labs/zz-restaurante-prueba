# Spec 002 — Menú por categorías
> Solo el QUÉ y el POR QUÉ. Nada de stack, arquitectura ni nombres de archivos (eso va en plan.md).

## Contexto y objetivo
El contrato 1.0 (spec 001) ya entrega el menú como categorías libres con platos, pero la interfaz actual es una grilla genérica heredada del landing. El menú es la parte central de cada web de restaurante: el comensal, desde el móvil y con prisa, debe saltar a su categoría, ver platos apetitosos y pedir o reservar por WhatsApp en un toque. Esta spec implementa la UI del menú según `docs/design.md` («Mercado fresco») y aplica de forma global la tipografía, la paleta, el radio y el estilo de botones de esa dirección, para que el menú se vea como se diseñó y el resto de la página no quede con dos lenguajes visuales.

## Usuarios / actores
- Comensal que visita la web (sobre todo en móvil).
- Cliente del restaurante, cuyos datos alimentan el menú.
- Generador, que rellena los datos con el contrato 1.0 (no cambia).

## Historias de usuario
- H1: Como comensal quiero una barra de categorías siempre a mano para saltar a «Postres» o «Bebidas» sin recorrer toda la carta.
- H2: Como comensal quiero ver foto, nombre, descripción y precio de cada plato con un botón claro para pedir, reservar o consultar por WhatsApp.
- H3: Como cliente quiero que mi carta se vea bien aunque algunos platos no tengan foto o precio, o una foto falle.
- H4: Como cliente con una carta corta (una categoría) quiero que no aparezca una barra inútil.

## Requisitos funcionales (criterios de aceptación en EARS)
- RF-1 (barra de anclas): CUANDO el menú tiene 2 o más categorías, EL SISTEMA MOSTRARÁ bajo el título del menú una barra de navegación con un chip por categoría, en el orden de los datos. Cada chip enlazará al identificador de su sección, derivado del nombre de la categoría con la función de anclas del contrato.
- RF-2 (sticky y desplazamiento): MIENTRAS el usuario recorre el menú, EL SISTEMA MANTENDRÁ la barra pegada justo debajo de la cabecera fija, sin taparla, con fondo opaco y apilada por debajo de la cabecera. La altura de la cabecera (hoy ~67 px en móvil y ~69 px desde `md`, según el código) y la de la barra saldrán de UNA sola fuente (un token CSS), sin repetir números. CUANDO el usuario pulse un chip, EL SISTEMA MOSTRARÁ la sección destino de modo que el borde superior de su título de categoría quede por debajo de cabecera + barra; medible a 375 y 1280 px. El desplazamiento será suave, salvo con `prefers-reduced-motion`, donde será inmediato. Todo sin JS de cliente. El desplazamiento suave se declara a nivel de documento; el margen de salto de hero, about y contacto (que hoy quedan tapados por la cabecera) NO entra aquí: queda para la 005.
- RF-3 (muchas categorías): CUANDO los chips no caben en el ancho disponible (hasta 12 categorías, el límite del contrato), EL SISTEMA PERMITIRÁ scroll horizontal solo dentro de la barra. Cada chip irá en una sola línea, sin partir su texto, y la barra dará una pista visual de que hay más (un fragmento del siguiente chip visible o un fundido en el borde). No habrá pestañas, acordeones, menú «Más» ni resaltado de la categoría activa. La página no desbordará en horizontal.
- RF-4 (una categoría): SI el menú tiene una sola categoría, ENTONCES EL SISTEMA NO MOSTRARÁ la barra de anclas y conservará el título de la categoría.
- RF-5 (secciones): EL SISTEMA RENDERIZARÁ cada categoría como una sección con su título de nivel 3 bajo el título de nivel 2 del menú, en el orden de los datos. El título de nivel 2 del menú irá antes de la primera categoría. SI una categoría llegara sin platos (el contrato ya la rechaza con `empty_category`; esto es defensa en profundidad), ENTONCES EL SISTEMA NO LA MOSTRARÁ, ni en la barra ni como sección.
- RF-6 (grilla): EL SISTEMA MOSTRARÁ los platos en 1 columna en móvil, 2 columnas desde el ancho `md` y 3 columnas desde `xl`.
- RF-7 (tarjeta con foto): CUANDO el plato tiene foto, EL SISTEMA MOSTRARÁ la imagen en proporción 4:3 arriba (con `width`/`height` declarados, recorte tipo cover y su texto alternativo), y debajo el nombre, la descripción (máximo 3 líneas, truncada) y una fila inferior con precio y botón. La descripción completa solo se muestra sin truncar en la fila compacta sin foto (RF-8).
- RF-8 (tarjeta sin foto): SI el plato no tiene foto, ENTONCES EL SISTEMA LO MOSTRARÁ como fila compacta con una banda de 4 px a la izquierda, sin hueco ni imagen genérica. La fila compacta ocupa una celda de la grilla, con orientación horizontal: la banda a la izquierda, a su derecha nombre y descripción completa y, debajo, la fila de precio y botón. Los botones de tarjetas contiguas de la misma fila de la grilla se alinean al borde inferior. La banda usa el token `primary` (contraste ≥3:1 frente a la tarjeta).
- RF-9 (sin precio): SI el plato no tiene precio, ENTONCES EL SISTEMA OMITIRÁ la fila de precio y el botón ocupará todo el ancho de la tarjeta.
- RF-10 (botón WhatsApp y precio): EL SISTEMA MOSTRARÁ en cada plato un botón siempre relleno con el color `primary` (sin variante contorno según haya precio), con la etiqueta configurada del menú (`ctaLabel`), que abrirá WhatsApp con el mensaje del modo activo y el nombre del plato, en una pestaña nueva con `rel="noopener noreferrer"`. El botón medirá al menos 44 px de alto y admitirá etiquetas largas (hasta 40 caracteres) sin recortarlas. El precio nunca se partirá en dos líneas. SI precio y botón no caben en una fila, ENTONCES EL SISTEMA LOS APILARÁ, con el botón a ancho completo. Caso de aceptación: a 375 px, con el precio máximo (99.999.999,99) y una etiqueta de 40 caracteres, no hay desborde ni recorte. Si la web define una etiqueta propia y el modo es `reservar`, el botón sigue la etiqueta y el mensaje sigue el modo.
- RF-11 (imagen rota): SI la imagen de un plato falla al cargar, ENTONCES EL SISTEMA MOSTRARÁ en su lugar un fondo de color sólido, sin icono de imagen rota ni saltos de layout, y sin JS de cliente: el fondo vive en el contenedor y una capa se superpone al `<img>` para ocultarlo si no carga. El fondo usa el token `secondary` (contraste ≥3:1 frente a la tarjeta; el `accent` de partida no llega a 3:1, por eso no se usa aquí). Verificación manual en Chrome con una URL que devuelva 404 y un fixture/variante con una imagen inexistente. «Sin saltos» significa que la caja mantiene su proporción 4:3 (sin saltos de layout medibles en DevTools).
- RF-12 (fuentes y tokens globales, aprobación expresa): EL SISTEMA APLICARÁ a toda la página la tipografía de `docs/design.md`: Bricolage Grotesque (títulos) y Nunito Sans (cuerpo), autoalojadas mediante los dos paquetes `@fontsource` correspondientes (aprobados expresamente como únicas dependencias nuevas), variantes variables y solo el subconjunto `latin`, con carga que no bloquee el texto, una precarga para el cuerpo y fuente del sistema como respaldo. Presupuesto de peso verificable: los `.woff2` de la compilación suman como máximo 120 KB (cifra a validar en el plan con el tamaño real). EL SISTEMA APLICARÁ también estos tokens globales (HSL):
  - background 43 100% 99%; card 0 0% 100%; foreground 215 28% 17%; muted-foreground 217 11% 40%.
  - primary 8 74% 45%; secondary 144 46% 33%; accent 36 100% 93%; border e input 38 33% 86%.
  - Derivados: muted 40 30% 95% (bloques secundarios); ring = primary; primary-foreground y secondary-foreground = blanco; accent-foreground, card-foreground = foreground.
  - Radio: `--radius` pasa a 0.75rem y define el radio de los controles de formulario y componentes de shadcn; las tarjetas usan `rounded-2xl` (decisión que resuelve la contradicción de `docs/design.md`: el radio de tarjeta no depende de `--radius`, que en Tailwind 4 alimenta la familia `--radius-*`); botones y chips usan `rounded-full`.
  - Botones: el componente de botón cambia globalmente a `rounded-full`, alto mínimo 44 px y pulsación `scale(0.97)`; hero y contacto lo heredan. Hero, about y contacto heredan tokens y botones, y no se rediseñan (spec 005).
- RF-13 (movimiento): EL SISTEMA NO AÑADIRÁ animaciones al menú, salvo la pulsación de botones (escala 0.97). El hover actuará solo en dispositivos con hover y solo en botones y enlaces, nunca en tarjetas. Esto sustituye la elevación y el zoom actuales de las tarjetas.
- RF-14 (accesibilidad y contraste): EL SISTEMA MARCARÁ la barra como navegación con una etiqueta accesible tomada del texto de interfaz, mediante la única clave nueva `aria.menuCategories` con las mismas claves y marcadores en es, en y pt (en pt con «cardápio», no «menu», para no chocar con `nav.menu` en en). Los chips y botones tendrán foco visible (anillo de 2 px) y objetivo táctil de al menos 44 px. Habrá un solo `h1` y la jerarquía del menú será h2 (menú), h3 (categoría) y h4 (nombre de plato, sin saltos de nivel tras el h3). Contraste: texto/fondo ≥ 4.5:1; anillo de foco ≥ 3:1. Los chips y botones se distinguen por su texto y su foco, no por el borde: el token `border`/`input` (≈1.3:1 sobre blanco) no se oscurece (decidido en el plan). Se comprueba con el contrast checker de Chrome DevTools sobre los pares concretos: foreground/background, muted-foreground/card, primary-foreground/primary (reposo, hover y foco), texto del chip/fondo de la barra, y banda y fondo de imagen rota frente a la tarjeta. SI algún par falla, ENTONCES SE OSCURECERÁ el color.
- RF-15 (sin cambios de contrato): EL SISTEMA NO MODIFICARÁ la forma de los datos del contrato 1.0. Lo único nuevo en la interfaz es `aria.menuCategories`; el fixture mixto y el de imagen rota son datos de prueba.
- RF-16 (botón flotante): CUANDO el usuario llega al final del scroll del menú, EL SISTEMA DEJARÁ libre del botón flotante de WhatsApp el último botón de plato; verificado a mano a 375 px. Se acepta que el botón flotante tape transitoriamente un botón mientras se desplaza.

## Requisitos no funcionales
- Sin JS de cliente en la sección del menú (constitución). El script del menú de navegación de la cabecera no cambia.
- Sin texto fijo en los componentes: todo sale de los datos o del archivo de textos de interfaz.
- Rendimiento: imágenes con dimensiones declaradas y carga diferida; fuentes con presupuesto de peso (RF-12).
- Idiomas: es, en, pt con las mismas claves.
- Plataformas: móvil primero; reflow sin scroll horizontal desde 320 px y verificado a 375, 768, 1024 y 1280 px.

## Casos límite
- Nombre de categoría o plato muy largo: no desborda ni rompe la grilla.
- Etiqueta del botón de 40 caracteres y precio máximo: se apilan (RF-10).
- Anclas duplicadas o fijas (`#inicio`, `#nosotros`…): las rechaza el contrato (`duplicate_category_anchor`); el menú no necesita tratarlas.
- Menú con una categoría (sin barra), o con 12 (la barra solo hace scroll).
- Platos mezclados con y sin foto y con y sin precio en la misma categoría; precio máximo; etiqueta larga.
- Foto rota, o `alt` largo.
- Etiqueta propia con modo `reservar`: el botón sigue `ctaLabel` y el mensaje sigue el modo.
- Cabecera fija y barra sticky a la vez: el salto de ancla no deja el título oculto.
- Pantalla de 320 y 375 px sin scroll horizontal de la página.

## Fuera de alcance
- Hero, about, contacto, galería y ubicación (specs 003-005); su rediseño visual y el margen de salto de sus anclas quedan para la 005.
- Modo oscuro, variantes de tono por cliente.
- JS de cliente en el menú, resaltado de la categoría activa, pestañas, acordeones y lightbox.
- Cambios del contrato de datos.

## Verificación (automático / manual)
| Comprobación | Automático (`check-dist`) | Manual (Chrome) |
|---|---|---|
| Barra de navegación con `aria-label` solo con ≥2 categorías | sí | |
| Nº de chips = nº de categorías | sí | |
| `width`/`height` en todos los `<img>` del menú | sí | |
| Un único `h1` y jerarquía de títulos (h2 antes de la primera categoría, porque la comprobación corta en el primer cierre de sección) | sí | |
| Sin fuentes remotas (`fonts.googleapis`), precarga del cuerpo y un solo subconjunto | sí | |
| Peso de los `.woff2` ≤ presupuesto | sí | |
| Barra sticky y posición del título tras pulsar un chip (≥ cabecera + barra) | | sí |
| Foco visible, objetivo táctil ≥44 px | | sí |
| Imagen rota (URL 404) | | sí |
| Contraste (pares de RF-14) | | sí (DevTools) |
| Sin scroll horizontal de página y consola sin errores | | sí |
| Último botón libre del flotante | | sí (375 px) |

## Criterios de finalización
- Todos los RF verificados con la tabla anterior.
- Fixtures: `site.min` (1 categoría) comprueba la ausencia de barra; `site.max` (12 categorías) comprueba el scroll de la barra; un fixture mixto nuevo (platos con/sin foto, con/sin precio, precio máximo, etiqueta de 40 caracteres) y una variante con imagen inexistente.
- Chrome a 375 y 1280 px (saltos de ancla y sticky), 768 y 1024 px (grilla) y 320 px (reflow); sin scroll horizontal ni errores de consola.
- `npm run build` y las suites existentes en verde, incluida `verify:ci` (16 variantes, con `site.mixed` e `site.image-broken`) sin regresiones.

## Dudas abiertas
- Aceptado: la traducción en/pt de `aria.menuCategories` queda pendiente de hablante nativo, como el resto de textos en/pt.
- Aceptado: el cambio global de tokens, fuentes y botones altera hero, about y contacto hasta la spec 005 (transitorio).
- Resuelto: los contrastes de la paleta se comprueban con DevTools sobre los pares de RF-14; si fallan, se oscurece el color.
- [NECESITA ACLARACIÓN] El presupuesto de 120 KB de `.woff2` es una estimación inicial; se confirma con el peso real de los dos paquetes al planificar.
