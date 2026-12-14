# Spec 001 — Contrato de datos 1.0 de restaurante
> Solo el QUÉ y el POR QUÉ. Nada de stack, arquitectura ni nombres de archivos (eso va en plan.md).

## Contexto y objetivo
El template nació como copia del landing y todavía habla su idioma: servicios, testimonios, cifras y un catálogo opcional (contrato 2.3). Un restaurante necesita otra cosa: un menú por categorías obligatorio y central, horarios, ubicación con mapa y galería. Esta spec define el contrato de datos propio del template, versión 1.0, independiente del landing y sin compatibilidad con 2.x: lo que escribe el generador y lo que el template valida. Define DATOS y validación, no la UI: las secciones visuales nuevas se tratan en specs posteriores (002 Menú, 003 Ubicación+horarios, 004 Galería, 005 Hero/About/Contacto+cabecera, 006 multipágina Negocio+). Mientras tanto el build debe seguir pasando y lo que hoy se muestra debe seguir funcionando o quedar explícitamente fuera (RF-14).

## Usuarios / actores
- Generador de webs (Pylar Labs): escribe los datos y necesita errores claros y estables si algo no cumple el contrato.
- Dueño del restaurante (indirecto): sus platos, categorías, horarios y ubicación aparecen en la web.
- Comensal: ve la carta y escribe por WhatsApp.
- Desarrollador del template: mantiene el contrato y su documentación.

## Historias de usuario
- H1: Como generador quiero un contrato propio de restaurante para describir carta, horarios, ubicación y galería sin campos del landing que no aplican.
- H2: Como restaurante quiero definir mis propias categorías y su orden para que la carta refleje mi negocio.
- H3: Como restaurante quiero platos sin foto, sin precio o sin descripción para publicar la carta aunque no tenga todo el material.
- H4: Como restaurante quiero elegir, para todo el menú, si el botón de los platos dice «Reservar», «Pedir» o «Consultar» para adaptarlo a cómo trabajo.
- H5: Como generador quiero que una web sin menú sea inválida para no publicar nunca un restaurante sin carta.
- H6: Como generador quiero errores con códigos estables y mensajes en español para corregir los datos automáticamente.
- H7: Como desarrollador quiero datos demo de un restaurante ficticio completos para ver y probar el template.

## Requisitos funcionales (criterios de aceptación en EARS)
- RF-1: EL SISTEMA identificará su contrato como versión 1.0, propia del template y sin compatibilidad con las 2.x del landing, con el historial de cambios reiniciado en la 1.0. SI los datos incluyen un campo eliminado, ENTONCES EL SISTEMA lo rechazará con un error de campo eliminado que indique su sustituto: `products` → el menú; `productGridConfig` → el modo del botón y la moneda del menú; `contact.address` → `location.address`; `services`, `testimonials` y `about.stats` → sin sustituto.
- RF-2: EL SISTEMA exigirá un menú formado por una lista ordenada de categorías de nombre libre (hasta 40 caracteres, una línea), cada una con sus platos. SI el menú falta o no contiene al menos una categoría, ENTONCES EL SISTEMA rechazará los datos. EL SISTEMA admitirá hasta 12 categorías y hasta 120 platos en total, y el orden de la carta será el orden de los datos.
- RF-3: SI una categoría no tiene platos, ENTONCES EL SISTEMA rechazará los datos con un error por cada categoría vacía. SI dos categorías tienen el mismo nombre (sin distinguir mayúsculas, tildes ni espacios sobrantes), ENTONCES EL SISTEMA lo rechazará. EL SISTEMA derivará de cada nombre de categoría un ancla (minúsculas, sin acentos, con guiones). SI el ancla resulta vacía, o repetida con la de otra categoría o con la de una sección fija de la web, ENTONCES EL SISTEMA rechazará los datos con un código de error estable.
- RF-4: EL SISTEMA exigirá en cada plato un identificador único en todo el menú (minúsculas, números y guiones, de 1 a 60 caracteres) y un nombre (hasta 80 caracteres, una línea). EL SISTEMA admitirá como opcionales una descripción (hasta 160 caracteres, una línea), un precio y una foto. SI hay precio, ENTONCES EL SISTEMA validará que sea un número mayor que 0, con hasta 2 decimales y como máximo 99.999.999,99. SI hay foto, ENTONCES EL SISTEMA exigirá una URL http/https y un texto alternativo de hasta 120 caracteres. SI dos platos repiten identificador, ENTONCES EL SISTEMA rechazará los datos.
- RF-5: EL SISTEMA admitirá un único modo del botón de los platos, global al menú y opcional: «reservar», «pedir» o «consultar». SI el modo falta, ENTONCES EL SISTEMA usará «consultar». SI el modo no es uno de los tres (escritos exactos), ENTONCES EL SISTEMA lo rechazará listando los valores permitidos. CUANDO no se indique una etiqueta propia, EL SISTEMA usará la etiqueta del modo en el idioma de la web (es, en o pt). CUANDO se indique una etiqueta propia (hasta 40 caracteres, una línea), EL SISTEMA la usará en lugar de la del modo. EL SISTEMA tendrá, para cada modo y en es, en y pt, su propio mensaje prellenado de WhatsApp.
- RF-6: EL SISTEMA admitirá una moneda global de los precios entre las 9 actuales, con ARS por defecto. SI la moneda es CLP o COP y un precio lleva decimales, ENTONCES EL SISTEMA rechazará el precio. SI la moneda no es una de las nueve, ENTONCES EL SISTEMA la rechazará listando las permitidas.
- RF-7: EL SISTEMA exigirá un único número de WhatsApp en `contact.whatsapp` (solo dígitos con código de país, de 8 a 15) más al menos un email o un teléfono válidos, y todos los botones de WhatsApp de la web usarán ese número. EL SISTEMA mantendrá sin cambios las reglas actuales de `language` y de `social` (Instagram y Facebook).
- RF-8: EL SISTEMA admitirá una lista opcional de hasta 7 filas de horarios, cada una con una etiqueta de día (hasta 40 caracteres) y un texto de horas (hasta 80 caracteres), ambos de texto libre y de una sola línea. EL SISTEMA permitirá filas repetidas. Una lista vacía equivaldrá a ausente.
- RF-9: EL SISTEMA admitirá un bloque opcional de ubicación. SI existe, ENTONCES la dirección será obligatoria (hasta 150 caracteres, una línea). EL SISTEMA admitirá además, como opcionales, una URL de mapa embebido, que debe ser https, y una URL de «Cómo llegar», que debe ser http/https; ninguna restringe el dominio y ambas se validan como URL completa. SI no hay URL de «Cómo llegar», ENTONCES el enlace será una búsqueda de Google Maps con la dirección codificada. Horarios y ubicación formarán una sola sección «Ubicación y horarios» (ancla `#ubicacion`) que existirá si hay al menos uno de los dos; CUANDO falte uno, la sección omitirá su parte.
- RF-10: EL SISTEMA admitirá una galería opcional de 1 a 12 fotos, cada una con URL http/https y texto alternativo obligatorio de hasta 120 caracteres. SI hay más de 12 fotos o falta algún texto alternativo, ENTONCES EL SISTEMA rechazará los datos. Una galería vacía equivaldrá a ausente.
- RF-11: EL SISTEMA mantendrá `language`, `name`, `tagline`, `description`, `hero`, `about` (título, texto y destacados opcionales), `social` y `sections` (título y subtítulo opcionales de menú, galería, ubicación y contacto, con títulos neutros en es/en/pt). EL SISTEMA admitirá `hero.image` y `about.image` opcionales, cada una con URL http/https y texto alternativo obligatorio de hasta 120 caracteres; si faltan, la interfaz usará el fondo de acento (su diseño es de la spec 005). EL SISTEMA tendrá siempre las secciones `#inicio`, `#nosotros`, `#menu` y `#contacto`, y `#galeria` y `#ubicacion` solo si hay datos. SI un botón del hero enlaza a una sección interna que no existe con esos datos, ENTONCES EL SISTEMA lo rechazará listando las secciones disponibles.
- RF-12: EL SISTEMA devolverá los errores de validación con ruta, código estable y mensaje en español. EL SISTEMA publicará la documentación y el esquema del contrato 1.0 con todos los campos, reglas y códigos de error, incluidos los nuevos: categoría sin platos, categoría repetida (sustituye al actual `inconsistent_category`, que desaparece), ancla de categoría vacía, ancla repetida, modo de botón desconocido y los que correspondan a las reglas de RF-1 a RF-11. Los códigos que se mantienen conservan su significado.
- RF-13: EL SISTEMA traerá datos demo válidos y completos de un restaurante ficticio, con 4 categorías y de 9 a 12 platos. Incluirán al menos un plato sin foto, otro sin precio y otro sin descripción; horarios con una fila «Cerrado»; ubicación con URL de mapa y de «Cómo llegar»; galería; y fotos de hero, sobre nosotros y galería con URLs de marcador de posición. Los fixtures de las pruebas se rehacen para el contrato 1.0.
- RF-14: MIENTRAS esta spec esté aplicada, EL SISTEMA construirá la web sin errores y las pruebas del esquema y las comprobaciones del resultado seguirán en verde, y la web seguirá siendo funcional con estos mínimos: la cabecera no enlazará a secciones eliminadas (hoy hay un enlace fijo a `#servicios`); Services y Testimonials dejarán de mostrarse; la sección de productos actual mostrará el menú agrupado por categoría con la estructura actual de ProductGrid; la tarjeta de Contacto leerá la dirección de `location.address` (o no la mostrará si no hay ubicación); las comprobaciones del resultado (textos antiguos, ids de sección) se actualizarán a las secciones del restaurante; y habrá claves en es, en y pt para los tres modos del botón y los títulos neutros de menú, galería y ubicación. Galería, horarios y ubicación quedarán sin mostrar hasta sus specs (003 y 004).

## Requisitos no funcionales
- Datos separados de interfaz (constitución): el contenido sale de los datos y el texto fijo de cada idioma tiene las mismas claves en es, en y pt.
- Los errores y la documentación están en español; el código, en inglés.
- Los textos del cliente no se traducen.
- Los datos demo son ficticios; no hay datos personales reales.
- Los límites de caracteres cuentan caracteres visibles.

## Casos límite
- Menú con una sola categoría y un solo plato: válido.
- Categorías con nombres casi iguales («Postres» y «postres », o con y sin tilde): rechazadas.
- Nombres de categoría distintos cuya ancla coincide («Carnes!» y «Carnes»): rechazados. Nombre que solo tiene símbolos y deja el ancla vacía: rechazado. Nombre cuya ancla coincide con una sección fija (por ejemplo «Menú»): rechazado.
- Comparación de nombres con normalización Unicode NFC, de modo que una letra con tilde compuesta o descompuesta cuenta igual.
- Nombre de categoría, plato o fila de horarios con salto de línea: rechazado.
- Identificador de plato repetido en distintas categorías: rechazado. Identificador con mayúsculas, espacios o más de 60 caracteres: rechazado.
- Plato con solo `id` y nombre: válido.
- Precio dado como texto («12,50»), con más de 2 decimales, cero o negativo: rechazado.
- Más de 120 platos o más de 12 categorías: rechazados, con informe de los demás errores.
- Campos del landing en datos antiguos (2.x): rechazados con mensaje sobre qué usar.
- Horarios con una fila «Cerrado», con turnos partidos o con filas repetidas: válidos al ser texto libre.
- URL de mapa con http (no https), credenciales o espacios: rechazada.
- Ubicación sin dirección: rechazada. Ubicación y horarios ausentes: la sección no existe y un botón que apunte a `#ubicacion` se rechaza.
- Listas vacías de horarios o galería: equivalen a ausentes.

## Fuera de alcance
- La UI de menú, ubicación, horarios, galería, hero, sobre nosotros, contacto y cabecera (specs 002 a 005).
- Multipágina y plan Negocio+ (006): el contrato sube a 1.1 de forma compatible; el 1.0 no incluye `plan` ni páginas.
- Modo del botón por plato, horarios estructurados y «abierto ahora».
- Idiomas nuevos, variantes de tono, instalación de fuentes y cambios de la paleta.
- Sincronización con el contrato del landing.

## Criterios de finalización
- Todos los RF con pruebas del esquema en verde, incluidos casos válidos e inválidos de cada regla nueva.
- El build y las comprobaciones del resultado pasan con los datos demo.
- La documentación y el esquema generados reflejan la 1.0 y la memoria del proyecto está actualizada.

## Dudas abiertas
- Ninguna.
