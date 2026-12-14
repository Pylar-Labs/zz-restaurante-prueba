# Spec 003 — Ubicación y horarios
> Solo el QUÉ y el POR QUÉ. Nada de stack, arquitectura ni nombres de archivos (eso va en plan.md).
> Revisada con `/clarify` (2026-12-14): 34 hallazgos resueltos; ver «Decisiones de la revisión».

## Contexto y objetivo
El contrato 1.0 ya acepta los horarios y la ubicación del local (dirección, mapa embebido y enlace «Cómo llegar»), pero la web no dibuja la sección correspondiente. El comensal que mira desde el móvil, a menudo con prisa, necesita saber a qué hora abre el local y cómo llegar sin salir de la web. Hoy, además, un botón del hero que apunte a `#ubicacion` valida pero hace fallar la comprobación del build. Esta spec dibuja la sección «Ubicación y horarios» y retira esa limitación. No cambia la forma del contrato.

## Usuarios / actores
- Comensal (móvil o escritorio): consulta horarios, dirección y mapa.
- Dueño del restaurante (indirecto): sus datos de horarios y ubicación aparecen en la web.
- Generador de webs: rellena los datos y espera que la sección aparezca solo si hay datos.

## Historias de usuario
- H1: Como comensal quiero ver los horarios del local para saber si puedo ir.
- H2: Como comensal quiero ver la dirección y un botón «Cómo llegar» para llegar con mi aplicación de mapas.
- H3: Como comensal quiero ver un mapa del local sin salir de la web para ubicarlo de un vistazo.
- H4: Como generador quiero que la sección aparezca solo con datos y se adapte a lo que falte, sin huecos ni textos vacíos.

## Vocabulario
- **Título y subtítulo de sección**: los textos del cliente en los datos de la sección (`title`, `subtitle`), como en Menú y Contacto.
- **Rótulos**: los textos fijos de la interfaz «Horarios» y «Dirección» que encabezan cada parte. No son el subtítulo de sección.
- **Hay horarios**: la lista de horarios existe y tiene al menos una fila (una lista vacía equivale a no tener horarios).
- **Hay ubicación**: los datos traen el objeto de ubicación (su dirección es obligatoria en el contrato).

## Requisitos funcionales (criterios de aceptación en EARS)
- RF-1: CUANDO hay horarios o ubicación, EL SISTEMA mostrará la sección «Ubicación y horarios» con el ancla `#ubicacion`, después de Menú y antes de Contacto, con el título de los datos o, si no lo traen, el título neutro del idioma. (La posición respecto a Galería la fija la spec 004.)
- RF-2: SI no hay horarios ni ubicación, ENTONCES EL SISTEMA no mostrará la sección ni su ancla, aunque los datos traigan título o subtítulo para ella.
- RF-3: CUANDO los datos traen subtítulo de sección, EL SISTEMA lo mostrará bajo el título, con el mismo estilo que en Menú y Contacto; si no lo traen, no habrá hueco.
- RF-4: CUANDO hay horarios, EL SISTEMA los mostrará en una tarjeta con el rótulo «Horarios» y una lista de pares día/horas, en el orden de los datos, con el texto libre tal cual (incluidos «Cerrado», turnos partidos y filas repetidas). Un lector de pantalla leerá cada día junto a sus horas.
- RF-5: CUANDO hay ubicación, EL SISTEMA mostrará una tarjeta con el rótulo «Dirección», la dirección en texto y el botón «Cómo llegar» (relleno `primary`, como el botón de los platos).
- RF-6: CUANDO el comensal pulsa «Cómo llegar», EL SISTEMA abrirá en una pestaña nueva el enlace «Cómo llegar» de los datos o, si no lo traen, la búsqueda de mapas con la dirección que completa el contrato, con `rel="noopener noreferrer"` (igual que los enlaces de WhatsApp de los platos).
- RF-7: CUANDO la ubicación trae mapa embebido, EL SISTEMA mostrará el mapa con carga diferida del navegador, proporción 4:3 con su altura reservada antes de cargar, y un título accesible fijo y traducido («Mapa de la ubicación» o equivalente; no lleva el nombre del negocio). La tarjeta de dirección irá debajo del mapa.
- RF-8: El mapa no recibirá permisos adicionales del navegador (geolocalización, cámara, etc.) y enviará como máximo el origen de la web como referente, no la URL completa.
- RF-9: MIENTRAS hay horarios y ubicación, EL SISTEMA los mostrará desde 768 px en dos columnas de igual ancho, alineadas arriba: horarios a la izquierda; a la derecha, el mapa (si hay) con la tarjeta de dirección debajo, o solo la tarjeta. Por debajo de 768 px irán apilados: horarios primero y después el mapa (si hay) y la tarjeta.
- RF-10: SI hay solo una de las dos partes (solo horarios, o solo ubicación con o sin mapa), ENTONCES EL SISTEMA mostrará solo esa parte, centrada y no más ancha que una columna del caso de dos columnas, sin columna vacía ni rótulo de la parte ausente.
- RF-11: EL SISTEMA no mostrará «abierto ahora» ni ningún indicador que dependa de la hora actual, y el template no añadirá JavaScript de cliente para esta sección. El contenido del mapa embebido es de un tercero y queda fuera de esta regla (ver «Decisiones de la revisión»).
- RF-12: EL SISTEMA mostrará todos los textos fijos de la sección (rótulos, «Cómo llegar», título del mapa y título neutro de la sección) en el idioma de la web, con las mismas claves en español, inglés y portugués.
- RF-13: CUANDO un texto de los datos (día, horas, dirección, título de 80 caracteres o subtítulo de 200) es largo o no tiene espacios, EL SISTEMA lo partirá sin desbordar ni tapar otros elementos. En cada fila de horarios, si día y horas no caben en una línea, las horas pasarán debajo del día. Se garantiza a 375 px y no habrá desborde horizontal a 320 px.
- RF-14: CUANDO se salta a `#ubicacion` (desde el hero o la URL), EL SISTEMA dejará el título de la sección visible debajo de la cabecera fija.
- RF-15: CUANDO hay horarios o ubicación, la comprobación del build aceptará un botón del hero que apunte a `#ubicacion` y comprobará además: que la sección existe si y solo si hay datos; título `h2` y rótulos `h3`; el mapa (si hay) con título, carga diferida y sin permisos extra; «Cómo llegar» con pestaña nueva y `rel`; los textos fijos de la sección en el idioma de la web, sin confundir con textos de otro idioma los datos del cliente (p. ej. «Cerrado»).
- RF-16: EL SISTEMA mantendrá la dirección también en el bloque de datos de Contacto, sin cambios (con su rótulo actual).
- RF-17: EL SISTEMA se verificará con variantes nuevas: solo horarios (es), solo ubicación con mapa (en), ubicación sin mapa (pt) y horarios + ubicación sin mapa (es); el caso completo lo cubren las variantes máximas existentes en es, en y pt. Las variantes existentes que ya traen horarios o ubicación pasan a dibujar la sección y deben seguir en verde.

## Requisitos no funcionales
- Visual: respeta `docs/design.md` (sin colores, fuentes ni animaciones nuevos); tarjetas como las del resto de la web; botón «Cómo llegar» de al menos 44 px de alto, con foco visible (`ring` 2 px).
- Accesibilidad: `h2` para el título de la sección y `h3` para los rótulos; orden de tabulación igual al visual (horarios, mapa, «Cómo llegar»); mapa con título descriptivo; contraste ≥ 4.5:1.
- Rendimiento: el mapa usa la carga diferida nativa del navegador; el template no añade JavaScript de cliente.
- Idioma: texto fijo en es/en/pt; los datos del cliente no se traducen.
- Contrato: sin cambios en la forma de los datos ni en su versión; la documentación generada del contrato no cambia.

## Casos límite
- Horarios con una fila «Cerrado», turnos partidos o hasta 7 filas: se muestran tal cual.
- Una sola fila de horarios: lista de una fila, sin tratamiento especial.
- Lista de horarios vacía: cuenta como sin horarios.
- Título o subtítulo de sección presentes sin horarios ni ubicación: no hay sección.
- Dirección de 150 caracteres o sin espacios: no desborda.
- Dirección con comillas, `&`, `#` o emoji: se muestra tal cual y la búsqueda por defecto la recibe codificada.
- Mapa que no carga (bloqueado, sin red, o una URL https que no se deja incrustar): el recuadro 4:3 queda vacío o con el aviso del tercero, y la tarjeta con dirección y «Cómo llegar» sigue siendo útil. El template no valida qué sitios se dejan incrustar.
- Enlace «Cómo llegar» ausente: se usa la búsqueda por defecto del contrato. Enlace «Cómo llegar» con http: se acepta tal cual (lo permite el contrato).
- Botón flotante de WhatsApp en móvil: puede pasar por encima de «Cómo llegar» al desplazarse, pero la sección no es la última de la página (sigue Contacto), así que el botón siempre puede quedar a la vista; no requiere tratamiento.
- Un idioma distinto del español: todos los textos fijos en ese idioma, incluido el título del mapa.

## Fuera de alcance
- Enlace «Ubicación» en el menú de la cabecera y el recálculo de su ancho (spec 005). Hasta entonces la sección se alcanza desplazándose o desde un botón del hero.
- Galería (spec 004); cambios en Hero, Nosotros, Contacto o cabecera (spec 005); Negocio+ (spec 006).
- «Abierto ahora», horarios estructurados, zona horaria o detección de festivos.
- Cambios en la forma del contrato o de su versión (p. ej. limitar el dominio del mapa o exigir https en «Cómo llegar»).
- Quitar o reubicar la dirección de Contacto, o cambiar su rótulo.
- Aviso de cookies o consentimiento para el mapa de terceros (decidido: no se trata en el template).

## Decisiones de la revisión (`/clarify`, 2026-12-14)
- Cookies del mapa: se acepta el mapa sin aviso ni consentimiento. El template no tiene aviso de cookies; si un cliente lo necesita, se decide aparte. Riesgo conocido para el dueño en jurisdicciones con normativa estricta.
- Título del mapa: texto fijo traducido, sin el nombre del negocio (evita textos con marcador).
- JavaScript: la constitución limita el JS del template. El iframe del mapa ejecuta el JS de su proveedor, fuera de nuestro código; se acepta como excepción porque el mapa embebido es un campo del contrato 1.0.
- El iframe no lleva `sandbox` (rompería los mapas habituales); se limita con permisos y referente (RF-8).
- La dirección aparece dos veces con rótulos distintos («Dirección» en la sección y el rótulo actual en Contacto): es deliberado y Contacto no se toca hasta la 005.
- `docs/design.md` se actualiza con la tarjeta de dirección, los rótulos y el caso de una sola parte (retoque sin colores, fuentes ni animaciones nuevos).

## Notas para el plan
- La comprobación del build busca hoy la sección por su primer cierre: la sección no anida otras secciones, o se ajusta esa búsqueda.
- Confirmar que ninguna variante enlaza a `#galeria` (sigue prohibido hasta la 004).
- Las claves nuevas de textos fijos no deben cambiar la documentación generada del contrato (`schema:export` sin diferencias); revisar si el título neutro de la sección ya existe.
- Añadir variantes cambia el recuento del test de CI.

## Criterios de finalización
- Todos los RF verificados: tests de datos y de tipos en verde, build sin errores y comprobación del build en verde en todas las variantes, incluidas las nuevas de la RF-17; `schema:export` sin diferencias.
- Revisión manual en navegador: escritorio (1280 px), 768 px, móvil a 375 px y 320 px, con y sin mapa, solo horarios y solo ubicación, en los tres idiomas, salto desde el hero a `#ubicacion`, foco con teclado, sin errores en consola.

## Dudas abiertas
- Ninguna.
