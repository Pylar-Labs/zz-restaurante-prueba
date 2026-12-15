# Spec 004 — Galería
> Solo el QUÉ y el POR QUÉ. Nada de stack, arquitectura ni nombres de archivos (eso va en plan.md).
> Revisada con `/clarify` (2026-12-14): 15 hallazgos resueltos; ver «Decisiones de la revisión».

## Contexto y objetivo
El contrato 1.0 ya acepta una galería opcional de 1 a 12 fotos, cada una con su texto alternativo, pero la web no dibuja la sección correspondiente. En un restaurante las fotos del local, del ambiente y de los platos son lo que más ayuda al comensal a decidir si ir, y hoy esas fotos no se ven. Además, un botón del hero que apunte a `#galeria` valida pero hace fallar la comprobación del build. Esta spec dibuja la sección «Galería» como una grilla de fotos estáticas y retira esa limitación. No cambia la forma del contrato.

## Usuarios / actores
- Comensal (móvil o escritorio): mira las fotos del local y de los platos.
- Dueño del restaurante (indirecto): sus fotos aparecen en la web.
- Generador de webs: rellena los datos y espera que la sección aparezca solo si hay fotos.

## Historias de usuario
- H1: Como comensal quiero ver fotos del local y de los platos para hacerme una idea del lugar antes de ir.
- H2: Como comensal quiero que las fotos carguen rápido en el móvil y no muevan la página al aparecer.
- H3: Como comensal que usa lector de pantalla quiero que cada foto tenga su descripción.
- H4: Como generador quiero que la sección aparezca solo con fotos y se adapte a cuántas haya, sin huecos ni textos vacíos.

## Vocabulario
- **Título y subtítulo de sección**: los textos del cliente en los datos de la sección (`title`, `subtitle`), como en Menú, Ubicación y Contacto.
- **Hay fotos**: la lista de la galería existe y tiene al menos una foto (una lista vacía equivale a no tener galería).
- **Foto**: imagen con su dirección y su texto alternativo, ambos del cliente.

## Requisitos funcionales (criterios de aceptación en EARS)
- RF-1: CUANDO hay fotos, EL SISTEMA mostrará la sección «Galería» con el ancla `#galeria`, después de Menú y antes de Ubicación y horarios, con el título de los datos o, si no lo traen, el título neutro del idioma. Orden de la página: Inicio, Nosotros, Menú, Galería, Ubicación y horarios, Contacto (cada sección solo si existe).
- RF-2: SI no hay fotos (galería ausente o lista vacía), ENTONCES EL SISTEMA no mostrará la sección ni su ancla, aunque los datos traigan título o subtítulo para ella.
- RF-3: CUANDO los datos traen subtítulo de sección, EL SISTEMA lo mostrará bajo el título, con el mismo estilo que en Menú, Ubicación y Contacto; si no lo traen, no habrá hueco.
- RF-4: CUANDO hay fotos, EL SISTEMA las mostrará en una grilla, en el orden de los datos, de 2 columnas por debajo de 768 px y de 3 columnas desde 768 px, con los mismos huecos que la grilla del menú, dentro del mismo ancho de contenido que Menú y Ubicación y horarios. SI la última fila queda incompleta, ENTONCES las fotos quedarán alineadas a la izquierda con el mismo tamaño de columna que el resto, sin estirarse ni centrarse y sin celdas vacías visibles.
- RF-5: EL SISTEMA mostrará todas las fotos en proporción 1:1 (cuadradas), recortadas para llenar el recuadro sin deformarse, con su tamaño reservado antes de cargar para que la página no salte: cada foto declara un ancho y un alto cuadrados. SI una foto no carga (bloqueada, sin red o dirección rota), ENTONCES EL SISTEMA mostrará en su recuadro 1:1 el mismo fondo de imagen rota que en los platos (el color `secondary`): el propio recuadro lleva ese fondo y recorta su contenido, de modo que la imagen rota nunca cambia su tamaño ni el de las demás fotos. El navegador puede pintar el texto alternativo dentro del recuadro: se acepta, recortado y sin desbordar. Limitación aceptada: ese efecto está verificado solo en Chrome, no en Safari.
- RF-6: EL SISTEMA mostrará cada foto con el texto alternativo de los datos, tal cual, sin pie de foto visible.
- RF-7: EL SISTEMA mostrará cada foto como imagen estática: sin enlace, sin ampliación, sin visor y sin JavaScript de cliente. CUANDO el comensal pulsa o toca una foto, no ocurre nada.
- RF-8: EL SISTEMA cargará las fotos con la carga diferida nativa del navegador, porque la sección queda por debajo del primer pantallazo.
- RF-9: EL SISTEMA no añadirá enlace a «Galería» en el menú de la cabecera (los enlaces de la cabecera se rehacen en la spec 005). Hasta entonces la sección se alcanza desplazándose o desde un botón del hero.
- RF-10: CUANDO se salta a `#galeria` (desde el hero o la URL), EL SISTEMA dejará el título de la sección visible debajo de la cabecera fija.
- RF-11: EL SISTEMA mostrará los textos fijos de la sección (el título neutro) en el idioma de la web, con las mismas claves en español, inglés y portugués; los textos alternativos y el título y subtítulo de los datos no se traducen. No hay claves nuevas de texto fijo: el título neutro ya existe en los tres idiomas y se reutiliza (si el plan descubre que falta alguna, se añade la misma clave en es, en y pt).
- RF-12: CUANDO el título (80 caracteres) o el subtítulo (200) de los datos es largo o no tiene espacios, EL SISTEMA lo partirá sin desbordar ni tapar otros elementos. Se garantiza a 375 px y no habrá desborde horizontal a 320 px.
- RF-13: CUANDO hay fotos, la comprobación del build aceptará un botón del hero que apunte a `#galeria` y comprobará además: que la sección existe si y solo si hay fotos; el título `h2`; una imagen por foto de los datos, en su orden de posición (las direcciones repetidas se admiten), con `alt` igual al de los datos (comparado tras decodificar las entidades HTML), `width`/`height`, la carga diferida nativa (obligatoria; la decodificación asíncrona, como en los platos, se admite pero no se exige) y sin enlace ni `script` dentro de la sección; que la sección va después de Menú y antes de Ubicación y horarios; y el título neutro en el idioma de la web.
- RF-14: EL SISTEMA se verificará con exactamente dos variantes nuevas: una con una sola foto (es) y otra con 5 fotos (en) que además trae un botón del hero que apunta a `#galeria`; una de las dos incluye un `alt` con comillas y `&`. El caso de 12 fotos lo cubre la variante máxima existente en pt. Las variantes existentes que ya traen galería (demo, máximas en es, en y pt, imagen rota y mixta) pasan a dibujar la sección y deben seguir en verde. Las variantes de CI pasan de 20 a 22.

## Requisitos no funcionales
- Visual: respeta `docs/design.md` (sin colores, fuentes ni animaciones nuevos); cada foto solo con esquinas redondeadas del mismo radio que las tarjetas, sin borde ni sombra; sin hover ni transición en las fotos; mismo espaciado que Ubicación y horarios (sin relleno superior y con el relleno inferior de esa sección; el mayor relleno inferior del menú se mantiene por el botón flotante de WhatsApp).
- Accesibilidad: `h2` para el título de la sección; cada foto con su `alt` de los datos; título y subtítulo con el mismo estilo (y por tanto el mismo contraste) que en Menú, sin medición aparte.
- Rendimiento: carga diferida nativa, tamaño reservado y ningún JavaScript de cliente añadido.
- Idioma: texto fijo en es/en/pt; los datos del cliente no se traducen.
- Contrato: sin cambios en la forma de los datos ni en su versión; la documentación generada del contrato no cambia.

## Casos límite
- Una sola foto: la sección se dibuja con una foto cuadrada, sin tratamiento especial de contenido.
- 12 fotos (máximo): se muestran las 12, en el orden de los datos.
- Última fila incompleta (p. ej. 1, 2 o 5 fotos): las fotos quedan a la izquierda con el tamaño de columna de las demás; sin celdas vacías visibles ni huecos con texto.
- Galería vacía o ausente: no hay sección ni ancla; un botón del hero a `#galeria` lo rechaza el contrato (ya existente).
- Título o subtítulo de sección presentes sin fotos: no hay sección.
- Fotos de proporciones distintas a 1:1 (vertical, panorámica): se recortan al cuadrado, sin deformarse.
- `alt` de 120 caracteres o sin espacios: no se muestra a propósito; solo si la foto no carga el navegador puede pintarlo dentro del recuadro, recortado y sin desbordar.
- `alt` con comillas o `&`: se conserva tal cual en la imagen.
- Fotos con la misma dirección repetida: se muestran todas (el contrato lo permite).
- Foto que no carga (bloqueada, sin red o dirección rota): recuadro 1:1 con el fondo `secondary` de imagen rota, como en los platos; en Safari no está verificado (limitación aceptada).
- Un idioma distinto del español: el título neutro en ese idioma.
- Botón flotante de WhatsApp en móvil: la sección no es la última de la página (siguen Ubicación, si existe, y Contacto), así que no requiere margen propio.

## Fuera de alcance
- Enlace «Galería» en el menú de la cabecera (spec 005).
- Ampliar la foto al pulsarla, visor, carrusel, enlace a la imagen original o navegación con teclado entre fotos (decidido: foto estática).
- Pies de foto visibles, categorías o filtros de la galería, y proporciones mixtas (decidido: todas 1:1).
- Cambios en Hero, Nosotros, Contacto o cabecera (spec 005); Negocio+ (spec 006).
- Cambios en la forma del contrato o de su versión (p. ej. un campo de proporción o de pie de foto).
- Optimización, redimensionado o alojamiento de las imágenes del cliente (las URLs se usan tal cual).

## Decisiones de la revisión (`/clarify`, 2026-12-14)
Decisiones previas, tomadas por la persona:
- Posición: Menú, Galería, Ubicación y horarios, Contacto. Resuelve la nota de la RF-1 de la spec 003.
- Proporción: todas las fotos 1:1 en grilla uniforme. `docs/design.md` se actualiza (galería 1:1 uniforme, antes mezclaba 1:1 y 4:3).
- Interacción: foto estática, sin enlace ni visor ni JavaScript de cliente. `docs/design.md` deja de mencionar «un enlace a la original».
- Cabecera: sin enlace a Galería en esta spec; solo un botón del hero puede apuntar a `#galeria`.
- Foto rota: se reutiliza el fondo de imagen rota de los platos (capa `secondary`); verificado solo en Chrome, no en Safari (limitación aceptada).
- Última fila incompleta: fotos alineadas a la izquierda con el mismo tamaño de columna (recomendación del orquestador, aceptada por la persona).
Resoluciones de la revisión:
- Huecos: los de la grilla del menú (`gap-4`, `gap-6` desde `md`).
- Ancho de contenido: el mismo contenedor que Menú y Ubicación y horarios.
- Espaciado: el de Ubicación y horarios (sin relleno superior, relleno inferior igual); el mayor relleno inferior del menú se queda por el botón flotante de WhatsApp.
- Decisión de la persona: el recuadro de cada foto solo lleva esquinas redondeadas con el radio de las tarjetas, sin borde ni sombra.
- Carga diferida: la nativa del navegador; la comprobación del build la exige (la decodificación asíncrona de los platos se admite, no se exige).
- Tamaño reservado: cada foto declara un ancho y un alto cuadrados (1:1).
- Contraste: hereda el estilo del título de Menú; sin medición aparte.
- Variantes (decisión del orquestador, para no añadir una tercera): exactamente dos nuevas, 1 foto (es) y 5 fotos (en) con botón del hero a `#galeria` combinado; las 12 fotos las cubre la variante máxima en pt existente. CI: de 20 a 22 variantes.
- Variantes existentes con galería a revisar: demo, máximas (es, en, pt), imagen rota y mixta.
- Foto rota: el recuadro cuadrado lleva el fondo `secondary` y recorta su contenido; el texto alternativo que pinte el navegador se acepta recortado.
- Alt en la comprobación del build: se compara tras decodificar entidades HTML; el orden se comprueba por posición (direcciones repetidas permitidas); una variante nueva lleva un `alt` con comillas y `&`.
- Textos fijos: sin claves nuevas; se reutiliza el título neutro existente en es, en y pt.
- `docs/design.md` ya está actualizado (proporción 1:1 uniforme, foto estática, última fila, foto rota, sin borde ni sombra); no queda trabajo pendiente en él.
- Aceptado sin cambios: subtítulo largo a 320 px (RF-12 ya lo cubre), impresión y `prefers-reduced-motion` (la sección no tiene movimiento), recorte centrado de fotos verticales o panorámicas, y la diferencia «Galería» (es) frente a «Galeria» (pt), que confirma la variante pt.

## Notas para el plan
- Confirmar que la sección no anida otras secciones o ajustar la búsqueda de la comprobación del build, como en la 003.
- Retirar la prohibición de enlazar `#galeria` en datos de prueba y actualizar `AGENTS.md` y `MEMORY.md` al terminar: la limitación del hero desaparece y el recuento de variantes de CI pasa de 20 a 22.
- La comprobación del build necesita un bloque nuevo para la galería y una comprobación del orden de secciones (Menú, Galería, Ubicación, Contacto).
- Revisar si el título neutro de la sección ya existe en los textos fijos; las claves nuevas no deben cambiar la documentación generada del contrato (`schema:export` sin diferencias).
- Añadir variantes cambia el recuento del test de CI; revisar los tests que leen las fixtures que se toquen.
- La sección de Menú reserva margen inferior para el botón flotante de WhatsApp y la 003 no pone padding superior: fijar el espaciado entre Menú, Galería y Ubicación sin duplicar huecos.

## Criterios de finalización
- Todos los RF verificados: tests de datos y de tipos en verde, build sin errores y comprobación del build en verde en todas las variantes, incluidas las nuevas de la RF-14; `schema:export` sin diferencias.
- Revisión manual en navegador: escritorio (1280 px), 768 px, móvil a 375 px y 320 px, con 1, 5 y 12 fotos, en los tres idiomas, salto desde el hero a `#galeria`, pulsar una foto sin efecto, sin errores en consola.

## Dudas abiertas
- Ninguna.
