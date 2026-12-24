# Contrato de datos del sitio

> Documento generado desde `src/content/site.schema.ts` con `npm run schema:export`. No se edita a mano.

Versión del contrato: 1.2

## Cómo se entregan los datos

Los datos del sitio son un archivo JSON (`src/content/site.data.json`). Se validan con `npm run validate` antes de construir la web, y la construcción (`npm run build`) falla si no son válidos.

Los datos no llevan un campo de versión: la versión es la de este contrato. Un campo `version` en los datos se rechaza como campo no previsto.

Los campos que no figuran en este documento se rechazan (`unrecognized_field`). Un campo opcional se omite quitándolo; si se incluye, no puede estar vacío. Las listas vacías equivalen a ausentes.

## Campos

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `language` | texto | No | Idioma de la interfaz fija de la web (opcional): `es` (español), `en` (inglés) o `pt` (portugués de Brasil), escritos exactos. Por defecto `es`. Cambia el menú de navegación, los botones, el pie, las tarjetas de contacto, los `aria-label`, los mensajes de WhatsApp, los títulos neutros de sección y la etiqueta por defecto del botón de los platos. No traduce lo que escribe el cliente. |
| `plan` | texto | No | Plan de la web (opcional): `catalogo` (1 página; por defecto) o `negocio` (Negocio+: el menú en su propia página `/menu/` y una página libre `page`). `negocio` exige `page`; `page` exige `negocio`. |
| `name` | texto | Sí | Nombre del negocio. Máximo 80 caracteres, una sola línea. |
| `tagline` | texto | Sí | Eslogan del negocio. Máximo 80 caracteres, una sola línea. |
| `description` | texto | Sí | Descripción del negocio (también para buscadores). Máximo 500 caracteres. |
| `hero` | objeto | Sí | Sección inicial de la web (obligatoria). |
| `hero.headline` | texto | Sí | Titular principal de la web. Máximo 80 caracteres, una sola línea. |
| `hero.subheadline` | texto | Sí | Subtítulo bajo el titular. Máximo 500 caracteres. |
| `hero.ctaPrimary` | objeto | Sí | Botón principal (obligatorio). |
| `hero.ctaPrimary.label` | texto | Sí | Texto del botón. Máximo 40 caracteres, una sola línea. |
| `hero.ctaPrimary.href` | texto | Sí | Destino del botón: URL completa http/https o ancla interna en minúsculas (por ejemplo #menu) a una sección que exista con estos datos. |
| `hero.ctaSecondary` | objeto | No | Botón secundario (opcional). Si se incluye, lleva etiqueta y destino. |
| `hero.ctaSecondary.label` | texto | Sí, si existe `hero.ctaSecondary` | Texto del botón. Máximo 40 caracteres, una sola línea. |
| `hero.ctaSecondary.href` | texto | Sí, si existe `hero.ctaSecondary` | Destino del botón: URL completa http/https o ancla interna en minúsculas (por ejemplo #menu) a una sección que exista con estos datos. |
| `hero.image` | objeto | No | Foto del hero (opcional). Sin foto se usa el fondo de acento. |
| `hero.image.url` | texto | Sí, si existe `hero.image` | URL de la foto (http o https). |
| `hero.image.alt` | texto | Sí, si existe `hero.image` | Texto alternativo de la foto. Máximo 120 caracteres, una sola línea. Obligatorio. |
| `about` | objeto | Sí | Sección "Nosotros" (obligatoria). |
| `about.title` | texto | Sí | Título de la sección "Nosotros". Máximo 80 caracteres. |
| `about.body` | texto | Sí | Texto de la sección "Nosotros". Máximo 500 caracteres. |
| `about.highlights[]` | lista (0 a 5) | No | Destacados breves (opcional): hasta 5, de 40 caracteres como máximo cada uno. Lista vacía equivale a ausente. |
| `about.image` | objeto | No | Foto de la sección "Nosotros" (opcional). Sin foto, Nosotros es una sola columna de texto. |
| `about.image.url` | texto | Sí, si existe `about.image` | URL de la foto (http o https). |
| `about.image.alt` | texto | Sí, si existe `about.image` | Texto alternativo de la foto. Máximo 120 caracteres, una sola línea. Obligatorio. |
| `contact` | objeto | Sí | Datos de contacto (obligatorio): WhatsApp y al menos un email o un teléfono. |
| `contact.whatsapp` | texto | Sí | WhatsApp de contacto: solo dígitos con código de país (de 8 a 15), sin +, espacios ni guiones. Lo usan el botón flotante, el contacto y los botones de cada plato. |
| `contact.email` | texto | No | Email de contacto. Formato válido, máximo 254 caracteres. Obligatorio si no hay teléfono. |
| `contact.phone` | texto | No | Teléfono de contacto. De 8 a 15 dígitos; admite +, espacios, guiones y paréntesis; se muestra tal cual. Obligatorio si no hay email. |
| `social` | objeto | No | Redes sociales (opcional). Solo Instagram y Facebook. |
| `social.instagram` | texto | No | URL de Instagram (opcional). http o https, hasta 2000 caracteres, sin usuario ni contraseña. |
| `social.facebook` | texto | No | URL de Facebook (opcional). http o https, hasta 2000 caracteres, sin usuario ni contraseña. |
| `menu` | objeto | Sí | Menú del restaurante (obligatorio): categorías con sus platos, modo del botón y moneda. |
| `menu.categories[]` | lista (1 a 12) | Sí | Categorías del menú, en el orden en que se muestran: de 1 a 12. |
| `menu.categories[].name` | texto | Sí | Nombre de la categoría. Máximo 40 caracteres, una sola línea. No se repite (sin distinguir mayúsculas, tildes ni espacios sobrantes) y su ancla (minúsculas, sin acentos, con guiones) no puede quedar vacía, repetirse ni coincidir con una sección fija (inicio, nosotros, menu, galeria, ubicacion, contacto). |
| `menu.categories[].dishes[]` | lista (desde 0) | Sí | Platos de la categoría, en el orden en que se muestran. Al menos uno; hasta 120 platos en total en todo el menú. |
| `menu.categories[].dishes[].id` | texto | Sí | Identificador único del plato en todo el menú: solo minúsculas, números y guiones, de 1 a 60 caracteres. |
| `menu.categories[].dishes[].name` | texto | Sí | Nombre del plato. Máximo 80 caracteres, una sola línea. |
| `menu.categories[].dishes[].description` | texto | No | Descripción del plato (opcional). Máximo 160 caracteres, una sola línea. |
| `menu.categories[].dishes[].price` | número | No | Precio (opcional): número mayor que 0, hasta 2 decimales, máximo 99.999.999,99. Se muestra con el formato estándar de la moneda del menú (`menu.currency`, por defecto ARS) y del idioma de la web. En CLP y COP no admite decimales. |
| `menu.categories[].dishes[].image` | objeto | No | Foto del plato (opcional). |
| `menu.categories[].dishes[].image.url` | texto | Sí, si existe `menu.categories[].dishes[].image` | URL de la foto (http o https). |
| `menu.categories[].dishes[].image.alt` | texto | Sí, si existe `menu.categories[].dishes[].image` | Texto alternativo de la foto. Máximo 120 caracteres, una sola línea. Obligatorio. |
| `menu.categories[].dishes[].featured` | verdadero/falso | No | Plato destacado (opcional). Con el plan `negocio` aparece en el adelanto de la página principal; hasta 4 en todo el menú. Con `catalogo` se admite y no cambia nada. |
| `menu.buttonMode` | texto | No | Modo del botón de los platos, global al menú (opcional): `reservar`, `pedir` o `consultar`, escritos exactos. Por defecto `consultar`. Cambia la etiqueta del botón y el mensaje de WhatsApp. |
| `menu.ctaLabel` | texto | No | Etiqueta propia del botón de los platos (opcional). Máximo 40 caracteres, una sola línea. Sin etiqueta se usa la del modo, según el idioma. Por defecto: reservar: "Reservar por WhatsApp" (es), "Book on WhatsApp" (en), "Reservar pelo WhatsApp" (pt); pedir: "Pedir por WhatsApp" (es), "Order on WhatsApp" (en), "Pedir pelo WhatsApp" (pt); consultar: "Consultar por WhatsApp" (es), "Ask on WhatsApp" (en), "Consultar pelo WhatsApp" (pt). |
| `menu.currency` | texto | No | Moneda de los precios del menú (opcional): ARS, USD, EUR, BRL, MXN, CLP, COP, PEN o UYU, escritas exactas. Por defecto ARS. CLP y COP no usan decimales. |
| `schedule[]` | lista (0 a 7) | No | Horarios (opcional): hasta 7 filas de texto libre; se admiten filas repetidas. Lista vacía equivale a ausente. |
| `schedule[].day` | texto | Sí, si existe `schedule` | Etiqueta del día o rango de días, texto libre (por ejemplo "Lunes a viernes"). Máximo 40 caracteres, una sola línea. |
| `schedule[].hours` | texto | Sí, si existe `schedule` | Horas de esa fila, texto libre (por ejemplo "12:00 a 23:00" o "Cerrado"). Máximo 80 caracteres, una sola línea. |
| `location` | objeto | No | Ubicación (opcional): dirección obligatoria, mapa embebido y enlace «Cómo llegar» opcionales. Junto con los horarios forma la sección «Ubicación y horarios» (#ubicacion), que existe si hay al menos uno de los dos. |
| `location.address` | texto | Sí, si existe `location` | Dirección del local. Máximo 150 caracteres, una sola línea. Obligatoria si hay ubicación. |
| `location.mapEmbedUrl` | texto | No | URL del mapa embebido (opcional). Debe ser https completa, sin espacios ni credenciales; no se restringe el dominio. |
| `location.directionsUrl` | texto | No | URL de «Cómo llegar» (opcional). http o https completa. Sin ella el enlace es una búsqueda de Google Maps con la dirección. |
| `gallery[]` | lista (0 a 12) | No | Galería de fotos (opcional): hasta 12, cada una con texto alternativo. Lista vacía equivale a ausente: sin sección #galeria. |
| `gallery[].url` | texto | Sí, si existe `gallery` | URL de la foto (http o https). |
| `gallery[].alt` | texto | Sí, si existe `gallery` | Texto alternativo de la foto. Máximo 120 caracteres, una sola línea. Obligatorio. |
| `page` | objeto | No | Página libre (opcional, solo con `plan: "negocio"`): `slug`, `title` y de 1 a 6 bloques con título, texto y foto opcional. |
| `page.slug` | texto | Sí, si existe `page` | Ruta de la página libre (`/<slug>/`): minúsculas, números y guiones simples (por ejemplo `nuestra-historia`). Máximo 60 caracteres. No puede ser `menu`, `404` ni `index`. |
| `page.title` | texto | Sí, si existe `page` | Título de la página libre (también el del enlace de la cabecera). Máximo 80 caracteres, una sola línea. |
| `page.blocks[]` | lista (1 a 6) | Sí, si existe `page` | Bloques de la página, en el orden en que se muestran: de 1 a 6. |
| `page.blocks[].title` | texto | Sí, si existe `page` | Título del bloque. Máximo 80 caracteres, una sola línea. |
| `page.blocks[].text` | texto | Sí, si existe `page` | Texto del bloque. Máximo 500 caracteres. |
| `page.blocks[].image` | objeto | No | Foto del bloque (opcional). |
| `page.blocks[].image.url` | texto | Sí, si existe `page` | URL de la foto (http o https). |
| `page.blocks[].image.alt` | texto | Sí, si existe `page` | Texto alternativo de la foto. Máximo 120 caracteres, una sola línea. Obligatorio. |
| `sections` | objeto | No | Títulos y subtítulos de las secciones de menú, galería, ubicación y contacto (opcional). Sin título cada sección muestra uno neutro; sin subtítulo no se muestra ninguno. |
| `sections.menu` | objeto | No | Título y subtítulo de la sección de menú (opcional). Si la sección no se muestra, no tiene efecto. |
| `sections.menu.title` | texto | No | Título de la sección de menú (opcional). Máximo 80 caracteres, una sola línea. Por defecto, según el idioma: "Menú" (es), "Menu" (en), "Cardápio" (pt). |
| `sections.menu.subtitle` | texto | No | Subtítulo de la sección de menú (opcional). Máximo 200 caracteres, una sola línea. Sin subtítulo no se muestra ninguno. |
| `sections.gallery` | objeto | No | Título y subtítulo de la sección de galería (opcional). Si la sección no se muestra, no tiene efecto. |
| `sections.gallery.title` | texto | No | Título de la sección de galería (opcional). Máximo 80 caracteres, una sola línea. Por defecto, según el idioma: "Galería" (es), "Gallery" (en), "Galeria" (pt). |
| `sections.gallery.subtitle` | texto | No | Subtítulo de la sección de galería (opcional). Máximo 200 caracteres, una sola línea. Sin subtítulo no se muestra ninguno. |
| `sections.location` | objeto | No | Título y subtítulo de la sección de ubicación y horarios (opcional). Si la sección no se muestra, no tiene efecto. |
| `sections.location.title` | texto | No | Título de la sección de ubicación y horarios (opcional). Máximo 80 caracteres, una sola línea. Por defecto, según el idioma: "Ubicación y horarios" (es), "Location & hours" (en), "Localização e horários" (pt). |
| `sections.location.subtitle` | texto | No | Subtítulo de la sección de ubicación y horarios (opcional). Máximo 200 caracteres, una sola línea. Sin subtítulo no se muestra ninguno. |
| `sections.contact` | objeto | No | Título y subtítulo de la sección de contacto (opcional). Si la sección no se muestra, no tiene efecto. |
| `sections.contact.title` | texto | No | Título de la sección de contacto (opcional). Máximo 80 caracteres, una sola línea. Por defecto, según el idioma: "Contacto" (es), "Contact" (en), "Contato" (pt). |
| `sections.contact.subtitle` | texto | No | Subtítulo de la sección de contacto (opcional). Máximo 200 caracteres, una sola línea. Sin subtítulo no se muestra ninguno. |
| `analytics` | objeto | No | Medición de visitas (opcional). Con algún identificador, la web muestra un aviso de cookies y solo carga la medición si el visitante acepta. Vacío equivale a ausente. |
| `analytics.ga4Id` | texto | No | ID de medición de Google Analytics 4 (opcional): `G-` y de 4 a 20 letras mayúsculas o números. |
| `analytics.metaPixelId` | texto | No | ID del Meta Pixel (opcional): de 5 a 20 dígitos. |

## Reglas entre campos

Estas reglas relacionan varios campos y no se pueden expresar en el JSON Schema.

| Código | Regla |
|---|---|
| `missing_contact_method` | En `contact` debe haber al menos un email o un teléfono, además del WhatsApp. |
| `empty_category` | Cada categoría de `menu.categories` tiene al menos un plato; se informa un error por cada categoría vacía. |
| `duplicate_category` | Dos categorías con el mismo nombre (sin distinguir mayúsculas, tildes ni espacios sobrantes; normalización Unicode NFC) se rechazan. |
| `empty_category_anchor` | El ancla de cada categoría (nombre en minúsculas, sin acentos, con guiones) no puede quedar vacía. |
| `duplicate_category_anchor` | El ancla de una categoría no se repite con la de otra ni coincide con una sección fija: `inicio`, `nosotros`, `menu`, `galeria`, `ubicacion` y `contacto`. |
| `too_many` | Hasta 120 platos en total entre todas las categorías (el error se informa en `menu`). |
| `duplicate_id` | Los identificadores de plato no se repiten en todo el menú, ni entre categorías. |
| `price_currency_decimals` | En CLP y COP (monedas sin decimales) los precios no llevan decimales. Sin `menu.currency` la moneda es ARS. |
| `plan_requires_page` | Con `plan: "negocio"` debe haber `page`. |
| `page_requires_plan` | `page` solo se admite con `plan: "negocio"` (sin `plan` o con `catalogo` se rechaza). |
| `too_many_featured` | Hasta 4 platos con `featured: true` en todo el menú (el error se informa en `menu`). |
| `reserved_slug` | El `slug` de `page` no puede ser `menu`, `404` ni `index` (rutas que el sitio ya genera o reserva; `_astro` ya queda fuera por el formato). |
| `unknown_anchor` | Los botones solo enlazan a secciones que existen con esos datos: `#inicio`, `#nosotros`, `#menu` y `#contacto` siempre; `#galeria` solo con fotos en `gallery`; `#ubicacion` solo con `schedule` o `location`. |

## Informe de validación

`npm run validate -- --json` devuelve un informe estructurado; sin `--json` imprime el mismo contenido como texto legible. Los errores salen ordenados por ruta y sin tope. Se informan todos a la vez: una lista que excede su máximo da el error de cantidad y además los errores de cada uno de sus elementos.

```json
{
  "ok": false,
  "schemaVersion": "1.2",
  "errors": [
    { "path": "menu.categories[0].dishes[2].price", "code": "price_not_positive", "message": "…", "expected": ["…"] }
  ]
}
```

`path` es la ruta exacta del campo (con la posición en las listas), `code` es estable, `message` está en español y `expected` solo aparece cuando hay valores permitidos.

## Códigos de error

| Código | Significado |
|---|---|
| `required` | Falta un campo obligatorio. |
| `invalid_type` | El valor no es del tipo esperado (texto, número, lista, objeto o verdadero/falso). |
| `empty` | Texto vacío o solo con espacios. |
| `too_long` | Texto más largo que el máximo permitido. |
| `line_break` | Salto de línea donde solo se admite una línea. |
| `too_few` | Lista con menos elementos que el mínimo. |
| `too_many` | Lista con más elementos que el máximo (también más de 120 platos en total, en `menu`). |
| `unrecognized_field` | Campo que no forma parte del contrato. |
| `removed_field` | Campo que existió en una versión anterior y fue eliminado; el mensaje indica qué usar. |
| `invalid_whatsapp` | WhatsApp con formato inválido (solo dígitos con código de país, de 8 a 15). |
| `invalid_phone` | Teléfono con formato inválido (8 a 15 dígitos; solo +, espacios, guiones y paréntesis). |
| `invalid_email` | Email con formato inválido o de más de 254 caracteres. |
| `unknown_language` | Idioma que el template no incluye (solo `es`, `en` y `pt`, escritos exactos); `expected` lista los permitidos. |
| `unknown_currency` | Moneda que el template no incluye (solo ARS, USD, EUR, BRL, MXN, CLP, COP, PEN y UYU, escritas exactas); `expected` lista las permitidas. |
| `unknown_button_mode` | Modo del botón que el template no incluye (solo `reservar`, `pedir` y `consultar`, escritos exactos); `expected` lista los permitidos. |
| `price_not_positive` | Precio igual o menor que 0. |
| `price_too_high` | Precio mayor que 99.999.999,99. |
| `price_too_many_decimals` | Precio con más de 2 decimales. |
| `price_currency_decimals` | Precio con decimales en una moneda que no los usa (CLP y COP); el mensaje nombra la moneda. |
| `invalid_id` | Identificador de plato con caracteres no permitidos o fuera de 1 a 60. |
| `invalid_url` | URL que no es http/https completa, con espacios, con credenciales o de más de 2000 caracteres. |
| `invalid_https_url` | URL que no es https completa (el mapa embebido no admite http), con espacios, con credenciales o de más de 2000 caracteres. |
| `invalid_anchor` | Ancla interna con formato inválido (minúsculas, números y guiones). |
| `missing_contact_method` | Falta un email o un teléfono además del WhatsApp. |
| `duplicate_id` | Identificador de plato repetido en el menú. |
| `empty_category` | Categoría del menú sin platos. |
| `duplicate_category` | Nombre de categoría repetido (sin distinguir mayúsculas, tildes ni espacios sobrantes). |
| `empty_category_anchor` | El nombre de la categoría no deja ancla (solo símbolos). |
| `duplicate_category_anchor` | Ancla de categoría repetida con la de otra categoría o igual a la de una sección fija de la web. |
| `unknown_anchor` | Botón que apunta a una sección que no existirá con estos datos; `expected` lista las disponibles. |
| `unknown_plan` | Plan que el template no incluye (solo `catalogo` y `negocio`, escritos exactos); `expected` lista los permitidos. |
| `plan_requires_page` | El plan `negocio` exige la página libre `page`. |
| `page_requires_plan` | `page` solo se admite con `plan: "negocio"`. |
| `too_many_featured` | Más de 4 platos con `featured: true` en todo el menú. |
| `invalid_slug` | Slug de la página libre con formato inválido (minúsculas, números y guiones simples, sin guion al inicio ni al final). |
| `reserved_slug` | Slug de la página libre igual a una ruta que el sitio ya usa o reserva: `menu`, `404` o `index`. |
| `invalid_analytics_id` | Identificador de analítica con formato inválido (`ga4Id`: `G-` y de 4 a 20 mayúsculas o números; `metaPixelId`: de 5 a 20 dígitos). |
| `invalid_value` | Valor no válido por otra razón. |

## Registro de cambios

### 1.2

- Compatible con 1.1 y 1.0: sin `analytics` la web no cambia (ni aviso de cookies ni JavaScript nuevo).
- Nuevo campo opcional `analytics` (`{ ga4Id, metaPixelId }`, cada uno opcional): Google Analytics 4 y Meta Pixel, que solo se cargan si el visitante acepta el aviso de cookies. Objeto vacío equivale a ausente.
- Código de error nuevo: `invalid_analytics_id`.

### 1.1

- Compatible con 1.0: una web 1.0 sin cambios sigue siendo válida y genera la misma web de 1 página.
- Nuevo campo opcional `plan`: `catalogo` (por defecto, 1 página) o `negocio` (Negocio+: el menú en su propia página y una página libre). `negocio` exige `page` y `page` exige `negocio`.
- Nuevo campo opcional `page` (`{ slug, title, blocks }`): página libre de 1 a 6 bloques (`title`, `text` e `image` opcional `{ url, alt }`). `slug` solo con minúsculas, números y guiones, distinto de las rutas reservadas `menu`, `404` e `index`, de 60 caracteres como máximo (más se rechaza con `too_long`).
- Nuevo campo opcional `featured` en el plato (verdadero/falso): platos destacados, hasta 4 en todo el menú.
- Códigos de error nuevos: `unknown_plan`, `plan_requires_page`, `page_requires_plan`, `too_many_featured`, `invalid_slug` y `reserved_slug`.

### 1.0

- Contrato propio del template de restaurante, independiente del landing y sin compatibilidad con sus versiones 2.x.
- Nuevo campo obligatorio `menu`: de 1 a 12 categorías (`menu.categories`) de nombre libre, cada una con sus platos (`dishes`); hasta 120 platos en total. Cada plato lleva `id` y `name`, y opcionalmente `description`, `price` e `image` (`{ url, alt }`). `menu.buttonMode` (`reservar`, `pedir` o `consultar`; por defecto `consultar`), `menu.ctaLabel` y `menu.currency` (por defecto `ARS`) son opcionales.
- Nuevos campos opcionales `schedule` (hasta 7 filas de horarios), `location` (dirección, mapa embebido y enlace «Cómo llegar»), `gallery` (hasta 12 fotos), `hero.image` y `about.image`.
- `sections` admite título y subtítulo de `menu`, `gallery`, `location` y `contact`.
- Campos eliminados (se rechazan con `removed_field`): `products`, `productGridConfig`, `contact.address`, `services`, `testimonials` y `about.stats`.
- Códigos de error nuevos: `empty_category`, `duplicate_category`, `empty_category_anchor`, `duplicate_category_anchor`, `unknown_button_mode` e `invalid_https_url`. Desaparecen `unknown_icon`, `invalid_rating`, `inconsistent_category` y `too_many_categories`.
