# Plan 001 — Contrato de datos 1.0 de restaurante
> El CÓMO. Cumple `docs/constitution.md` y cubre RF-1..RF-14 de `spec.md`.

## Enfoque técnico
Se reutiliza el motor de validación del landing tal cual (Zod con `astro/zod`, dos pasadas: esquema "relajado" + reglas cruzadas sobre datos crudos, `LIST_LIMITS`, informe con ruta/código/mensaje, `REMOVED_FIELDS`, `applyDefaults`, `exportSchema`) y solo se cambia el MODELO: se quitan `services`, `testimonials`, `about.stats`, `products`, `productGridConfig`, `contact.address` y se añaden `menu`, `schedule`, `location`, `gallery`, `hero.image`, `about.image`. Alternativa descartada: escribir un esquema nuevo desde cero (se perderían ~850 tests y el comportamiento ya probado: orden de errores, listas excedidas informadas completas, deduplicado por ruta+código).

Principios del cambio:
- Una sola fuente de verdad: `site.schema.ts`. Docs generadas con `npm run schema:export`.
- UI mínima (RF-14): sin diseño nuevo. `ProductGrid.astro` se adapta para leer `menu` (misma estructura visual, sin tokens nuevos de `docs/design.md`); Services y Testimonials se BORRAN (sus tipos dejan de existir y `astro check` del `prebuild` fallaría si quedaran).
- Sin dependencias nuevas. `name` de `package.json` y `package-lock.json` → `template-restaurante` (edición de texto, sin `npm install`).
- Dejan de usarse `Icon`, `Rating`, `StatValue` y la importación de `icons.ts` en el esquema; `src/lib/icons.ts` y `ui/icon.tsx` se conservan (la 005 puede usarlos).

## Modelo de datos (nombres de campo; la spec no los fija)
```
language?  name  tagline  description
hero:   { headline, subheadline, ctaPrimary{label,href}, ctaSecondary?, image?: Photo }
about:  { title, body, highlights?: Label[≤5], image?: Photo }
contact:{ whatsapp, email?, phone? }                 // address eliminado
social?: { instagram?, facebook? }
menu:   { categories: Category[1..12],
          buttonMode?: "reservar"|"pedir"|"consultar",   // def. consultar
          ctaLabel?: Label(40),                           // etiqueta propia
          currency?: 9 monedas }                          // def. ARS
  Category = { name: Label(40, 1 línea), dishes: Dish[] }   // vacía → error cruzado
  Dish     = { id (^[a-z0-9-]{1,60}$), name: Short(80), description?: plain(160, 1 línea),
               price?: Price, image?: Photo }
Photo = { url: HttpUrl, alt: plain(120, 1 línea) }
schedule?: { day: Label(40), hours: plain(80, 1 línea) }[≤7]       // [] ≡ ausente
location?: { address: Address(150), mapEmbedUrl?: HttpsUrl, directionsUrl?: HttpUrl }
gallery?:  Photo[≤12]                                              // [] ≡ ausente
sections?: { menu?, gallery?, location?, contact? } cada una { title?, subtitle? }
```
- `LIST_LIMITS`: `about.highlights` 5, `menu.categories` 12, `schedule` 7, `gallery` 12 (se borran `about.stats`, `services`, `testimonials`, `products`). `menu.categories` lleva `min 1` (código `too_few`). Los platos por categoría no tienen tope propio: el total (120) y la categoría vacía son reglas cruzadas (`too_many` en `menu`; error por cada categoría vacía).
- `ResolvedSite` (applyDefaults): `menu: { categories, buttonMode, ctaLabel, currency }` (la moneda pasa de la raíz al menú; `ctaLabel` = `menu.ctaLabel ?? ui.catalog[buttonMode]`), `schedule: []`, `gallery: []`, `location?`, `sections` con claves `menu|gallery|location|contact` (`DEFAULT_SECTION_TITLES` pasa a esas cuatro, tomadas de `ui.nav`).
- Compatibilidad: ninguna con 2.x (decisión aprobada). `SCHEMA_VERSION = "1.0"`, `CHANGELOG` reiniciado con una sola entrada 1.0.

### Reglas cruzadas (nuevas, en `crossRules`, tolerantes a cualquier forma de datos)
| Regla | Código estable | Ruta |
|---|---|---|
| Categoría sin platos | `empty_category` | `menu.categories[i].dishes` |
| Nombre repetido (NFC + sin tildes + minúsculas + espacios colapsados) | `duplicate_category` | `menu.categories[j].name` (la segunda) |
| Ancla derivada vacía (`name` → NFD, sin marcas, minúsculas, `[^a-z0-9]+`→`-`, recorte de `-`) | `empty_category_anchor` | `…name` |
| Ancla repetida o igual a una sección fija (`inicio nosotros menu galeria ubicacion contacto`, siempre reservadas) | `duplicate_category_anchor` | `…name` (solo si los nombres NO son ya duplicados, para no informar dos veces) |
| Total de platos > 120 | `too_many` | `menu` |
| `id` de plato repetido en todo el menú | `duplicate_id` (se mantiene) | `…dishes[j].id` |
| CLP/COP con precio decimal (siempre) | `price_currency_decimals` (se mantiene) | `…dishes[j].price` |
| Botón de hero a ancla inexistente | `unknown_anchor` (se mantiene) | `hero.ctaX.href` |
Disponibles: `#inicio #nosotros #menu #contacto` siempre; `#galeria` si hay fotos; `#ubicacion` si hay horarios o ubicación.
- Errores nuevos de valor: `unknown_button_mode` (enum con `expected`, igual que `unknown_language`), `invalid_https_url` (mapa embebido, http rechazado). Se mantienen: `required, invalid_type, empty, too_long, line_break, too_few, too_many, unrecognized_field, removed_field, invalid_whatsapp, invalid_phone, invalid_email, unknown_language, unknown_currency, price_*, invalid_id, invalid_url, invalid_anchor, missing_contact_method, duplicate_id, unknown_anchor, invalid_value`. Desaparecen `unknown_icon`, `invalid_rating`, `inconsistent_category`, `too_many_categories` (lo cubre `too_many` en `menu.categories`).
- `REMOVED_FIELDS`: `products`, `productGridConfig`, `contact.address`, `services`, `testimonials`, `about.stats` con el texto de sustituto de RF-1 (se retira `productGridConfig.whatsappNumber`: el padre ya se rechaza entero).
- Se exporta `categoryAnchor(name)` (la 002 la reutilizará); no se escribe aún en el HTML.

## Archivos a crear / modificar
| Archivo | Cambio |
|---|---|
| `package.json`, `package-lock.json` | `name` → `template-restaurante` (2 sitios en el lock). |
| `src/content/site.schema.ts` | Modelo y reglas de arriba; `SCHEMA_VERSION` 1.0, `CHANGELOG`, `ERROR_CODES`, `CROSS_RULES`, `REMOVED_FIELDS`, `LIST_LIMITS`, `DEFAULT_SECTION_TITLES`, `applyDefaults`, `ResolvedSite`, mensajes en español, tabla `CUSTOM_MESSAGES`, rama `invalid_value` para `menu.buttonMode`/`menu.currency`. |
| `src/content/ui-text.ts` | `nav`: `home, about, menu, gallery, location, contact` (se quitan services/products/testimonials; `location` = «Ubicación y horarios»). `catalog: {reservar, pedir, consultar}` (etiquetas del botón). `message: {general, reservar, pedir, consultar}` con marcador `{dish}` (reemplaza `{product}`). Mismas claves en es/en/pt. |
| `src/content/site.data.json` | Demo ficticio nuevo: 4 categorías, 9-12 platos (uno sin foto, uno sin precio, uno sin descripción), horarios con «Cerrado», ubicación con mapa y «Cómo llegar», galería, fotos placehold.co en hero/about/galería; `ctaPrimary → #menu`. Sin las palabras del landing («servicios», «testimonios», «productos»). |
| `src/pages/index.astro` | Quitar imports/uso de Services y Testimonials; `navLinks` = inicio, nosotros, menú, contacto (sin enlaces a galería/ubicación: aún no se muestran); lee `menu.categories.length`/`ui.nav.menu`. |
| `src/components/sections/ProductGrid.astro` | Lee `menu`: id de sección `menu`, título `sections.menu`, `h3` por categoría siempre, foto/descripción/precio condicionales, botón con `menu.ctaLabel`, mensaje `ui.message[menu.buttonMode]` con `{dish}`, `formatPrice(…, menu.currency, …)`. Mismas clases. |
| `src/components/sections/About.astro` | Quitar la tarjeta de cifras y sus ayudantes; solo título, texto y destacados. |
| `src/components/sections/Contact.astro` | Dirección desde `siteConfig.location?.address` (sin ubicación no se muestra). |
| `src/components/sections/Services.astro`, `Testimonials.astro` | BORRAR. |
| `scripts/export-schema.mjs` | Ejemplo del informe (`products[2].price` → `menu.categories[0].dishes[2].price`); sin más cambios (recorre el JSON Schema anidado; se verifica que `collectRows` pinta bien `menu.categories[].dishes[].image`). |
| `scripts/check-dist.mjs` | `OLD_FIXED_TEXTS` → restos del landing («años de experiencia», «clientes satisfechos», «Nuestros servicios», «Testimonios», «Servicios») que no pueden verse si no están en los datos; `SECTION_IDS` → `nosotros, menu, galeria, ubicacion, contacto`; cabecera de comentarios. El resto (enlaces, wa.me, idioma, mensajes por idioma) no cambia; los mensajes por modo salen solos de `Object.values(own.message)`. |
| `scripts/ci-verify.mjs`, `.github/workflows/verificacion.yml` | «16 variantes» → «14» (comentarios, `STEP_NAMES.builds`, nombre del paso). El número lo valida ya un test contra `listVariants`. |
| `scripts/fixtures/` | Rehacer los 11 que se conservan para 1.0: `site.min(.en/.pt).json` (1 categoría, 1 plato solo con `id` y nombre), `site.max(.en/.pt).json` (12 categorías, 7 horarios, 12 fotos, 5 destacados, todo en su límite), `site.price.{ars.en,ars.pt,clp.es,mxn.es,usd.es}.json` (3 platos con precio en `menu.currency`). BORRAR `site.stats.{one,two,two-limits,three-limits}.json`. NUEVOS: `site.mode.pedir.en.json`, `site.mode.reservar.pt.json` (cubren los otros dos modos en build). Total CI: demo + 13 = 14 variantes. |
| `scripts/site-schema.test.mjs` | Reescritura sobre los mismos ayudantes (`mutate`, `setPath`, `expectInvalidAt`…): quitar bloques de servicios/testimonios/rating/icono/producto-config/categorías antiguas; añadir los de menú, categorías, anclas, platos, modo, horarios, ubicación, galería, fotos, campos eliminados, CLI `validate` y docs generadas. |
| `scripts/site-text-fields.test.mjs` | Quitar cifras; conservar títulos/subtítulos de `sections` (claves nuevas), no-corrección, versión 1.0, docs. |
| `scripts/site-currency.test.mjs` | `productGridConfig.currency` → `menu.currency`; helper `catalog()` construye `menu`; versión 1.0; fixtures `price.*`. |
| `scripts/site-i18n.test.mjs` | Contador de textos (hoy «28»), claves nuevas, `{dish}`, resolución por defecto (`ctaLabel` por modo, `DEFAULT_SECTION_TITLES`), fixtures `*.en/pt`. |
| `scripts/site-errors.test.mjs` | `LISTS` = `about.highlights`, `menu.categories`, `schedule`, `gallery`; umbral de fixtures (`>= 12` → `>= 10`); caso de 121 platos generado en el propio test. |
| `scripts/ci-verify.test.mjs` | Lista de nombres de variantes y los «16» (12 apariciones). El resto (resumen de pasos, `--out`) no cambia. |
| `scripts/compare-builds.test.mjs`, `text-compare.test.mjs`, `typecheck.test.mjs` | Sin cambios. |
| `docs/site-schema.md`, `docs/site.schema.json` | Regenerar con `npm run schema:export` (no editar a mano). |
| `AGENTS.md`, `MEMORY.md` | Ver «Actualizaciones previstas». |

## Mapa RF → implementación → test
| RF | Dónde se implementa | Test que lo verifica |
|---|---|---|
| RF-1 | `SCHEMA_VERSION`, `CHANGELOG`, `REMOVED_FIELDS` (6 campos) en `site.schema.ts`; `strictObject` | `site-schema` («versión 1.0 y changelog con una entrada», un caso `removed_field` por campo con su mensaje de sustituto); `site-text-fields` (versión) |
| RF-2 | `menu` + `list(…, "menu.categories", min 1)`; `LIST_LIMITS`; regla total 120 | `site-schema` (sin menú / sin categorías → error; 12 válido, 13 → `too_many`; 120 válido, 121 → `too_many` en `menu`; orden preservado); `site-errors` (13 categorías + errores internos juntos) |
| RF-3 | `crossRules` + `categoryAnchor` | `site-schema`: «Postres»/«postres »/con-sin tilde, NFC vs NFD, «Carnes!»/«Carnes», solo símbolos, «Menú» → `duplicate_category_anchor`, categoría vacía (un error por cada una), salto de línea |
| RF-4 | `Dish`, `Photo`, `Price` | `site-schema`: solo `id`+nombre válido; id con mayúsculas/espacios/61 → `invalid_id`; id repetido entre categorías; precio «12,50», 0, negativo, 3 decimales, > máximo; descripción 160/161; foto sin `alt` / con `ftp` |
| RF-5 | `menu.buttonMode`, `menu.ctaLabel`, `applyDefaults`, `ui.catalog`, `ui.message` | `site-schema` (modo inválido → `unknown_button_mode` con `expected`; `Pedir` mayúscula rechazado); `site-i18n` (default `consultar`; etiqueta por modo y por idioma; etiqueta propia gana; 40/41 caracteres; 3 mensajes × 3 idiomas con `{dish}`); check-dist 5c en las variantes `mode.*` |
| RF-6 | `menu.currency` + regla `price_currency_decimals` | `site-currency` (9 monedas, ARS por defecto, desconocida → `unknown_currency`, CLP/COP con decimales, formato en fixtures `price.*`) |
| RF-7 | `Contact` sin `address`; `missing_contact_method`; `language`/`social` intactos | `site-schema` (WhatsApp 8-15, email/teléfono, social, idioma: bloques existentes adaptados); check-dist (todos los `wa.me` con el mismo número) |
| RF-8 | `schedule` (LIST_LIMITS 7) | `site-schema`: 7 válido/8 `too_many`, 40/41 y 80/81, salto de línea, «Cerrado», turnos partidos, filas repetidas, `[]` ≡ ausente |
| RF-9 | `location`, `HttpsUrl`, `available` en `crossRules` | `site-schema`: sin dirección → `required`; mapa `http`/credenciales/espacios → `invalid_https_url`; «Cómo llegar» http válido; ancla `#ubicacion` con/sin horarios o ubicación |
| RF-10 | `gallery` (LIST_LIMITS 12), `Photo` | `site-schema`: 12 válido, 13 → `too_many`, sin `alt` → `required`, `[]` ≡ ausente, `#galeria` solo con fotos |
| RF-11 | `hero.image`, `about.image`, `sections`, `unknown_anchor` | `site-schema` (imagen opcional con `alt` obligatorio; botón a `#galeria` sin galería → `unknown_anchor` con `expected`); `site-text-fields` (títulos neutros en 3 idiomas, subtítulo opcional) |
| RF-12 | `ERROR_CODES`, `CROSS_RULES`, `export-schema.mjs` y docs regeneradas | `site-schema` («documentación»: cada código de `ERROR_CODES` aparece en el `.md` y en el `.json` coincide con el esquema; códigos nuevos presentes, `inconsistent_category` ausente; los que se mantienen conservan significado); `site-errors` (informe completo, orden, sin duplicados) |
| RF-13 | `site.data.json` demo; fixtures rehechos | `site-schema` («demo válido»: 4 categorías, 9-12 platos, un plato sin foto/precio/descripción, fila «Cerrado», mapa y «Cómo llegar», galería); fixtures válidos en las 3 variantes de idioma |
| RF-14 | `index.astro`, `ProductGrid.astro`, `About.astro`, `Contact.astro`, `check-dist.mjs`, `ui-text.ts` | `npm run build` + `check-dist` en la demo y en las 13 variantes (`verify:ci`); `site-i18n` (mismas claves es/en/pt); `typecheck.test` (sin cambios); revisión manual a 375 px con Chrome DevTools del menú agrupado |

## Cómo se mantiene verde `npm run verify:ci`
1. Orden de trabajo: esquema + `ui-text` + demo + componentes en el mismo paso, porque `prebuild` valida los datos y ejecuta `astro check`: cualquier mitad rota deja el build en rojo.
2. `check-dist` y `ci-verify` ya son genéricos: recorren `scripts/fixtures/site.*.json`. Cada fixture debe pasar el build completo (validación + tipos + check-dist), por eso se rehacen todos antes de correr `verify:ci`.
3. `listVariants` es automático; solo hay que ajustar el test con la lista de nombres y el «14» del paso (el test «el número del nombre del paso coincide» lo detecta si se olvida).
4. Variantes que cubren lo nuevo: `min*` (plato solo `id`+nombre, modo `consultar`), `max*` (límites), `mode.pedir.en` y `mode.reservar.pt` (otros modos y mensajes en otro idioma), `price.*` (monedas).
5. Verificación de cierre: `npm run schema:export` (docs sin diff al repetir), `npm run test:schema`, `node --test scripts/compare-builds.test.mjs`, `npm run test:typecheck`, `npm run build`, `node scripts/check-dist.mjs`, `npm run verify:ci -- --out <carpeta fuera del repo>`.

## Riesgos y casos límite
- **Falsos positivos de `check-dist` 5b** al añadir textos (p. ej. «Menu» en inglés vs «Menú», «Reservar» igual en es y pt): se mitigan con la exención por `ownTexts` y con búsqueda por palabra completa; si salta, ajustar el texto de `ui-text.ts`, no el comprobador.
- **Ancla de categoría**: la normalización NFC + sin tildes debe ser la misma para duplicado de nombre y de ancla; una sola función con tests de pares NFC/NFD. Los nombres no se modifican (no se corrige nada).
- **Total de platos (120)** y categoría vacía no caben en JSON Schema: quedan en `CROSS_RULES` y descritos en el `description` del campo.
- **Estructura anidada** en `export-schema.mjs` (`menu.categories[].dishes[]`): comprobar la tabla del `.md` tras regenerar.
- **Cambio de marcador `{product}` → `{dish}`** y de la forma de `message`/`catalog`: lo leen `ProductGrid`, `check-dist` y `site-i18n.test`; se buscan todas las apariciones antes de renombrar.
- **Traducciones nuevas** (en/pt) sin revisión nativa (ya anotado en MEMORY).
- **Borrar Services/Testimonials** quita la referencia de estilo citada en AGENTS: pasa a ser `ProductGrid.astro`.
- Las pruebas son ~3.600 líneas acopladas al 2.3: es el mayor coste de la spec; se reescribe por archivo conservando los bloques genéricos (texto, WhatsApp, URL, precio, CLI, docs).
- Repositorio sin `git`: no hay reversión; hacer copia antes de borrar fixtures y componentes.

## Comprobación con la constitución
- [x] 1 Simplicidad: sin dependencias, sin JS de cliente nuevo, sin UI nueva.
- [x] 2 La spec manda: solo RF-1..14; galería/horarios/ubicación sin renderizar hasta 003/004.
- [x] 3 Datos separados: todo texto fijo nuevo en `ui-text.ts` con claves es/en/pt idénticas; nada de texto en componentes; sin colores nuevos.
- [x] 4 Build como puerta: `npm run build` + `verify:ci` en verde antes de cerrar.
- [x] 5 Contrato propio 1.0 sin compatibilidad 2.x, menú obligatorio.
- [x] 6 Idioma: código en inglés (campos y códigos de error), errores y docs en español.

## Actualizaciones previstas
- **AGENTS.md**: quitar la nota «al copiar el código hay que pasarlo de 2.3 a 1.0»; referencia de estilo → `ProductGrid.astro`; moneda en `menu.currency`; comando de variantes (14); mapa de campos del contrato 1.0 (menu/schedule/location/gallery) y códigos nuevos.
- **MEMORY.md**: estado (contrato 1.0 hecho, 14 variantes, nombre del paquete), decisiones (nombres de campo `menu.categories[].dishes`, `buttonMode`, `ctaLabel`, `Photo {url, alt}`; moneda dentro del menú; `{dish}`; Services/Testimonials borrados) y siguiente paso: spec 002 Menú.
