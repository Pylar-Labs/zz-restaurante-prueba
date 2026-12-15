---
name: design
description: "Define o revisa el diseño UX/UI: te propone alternativas de dirección estética, paleta, tipografías, espaciado y movimiento, y deja docs/design.md. En proyectos con UI ya hecha, audita lo actual y propone mejoras como spec"
---
<!-- Generado por scripts/sync-codex.mjs desde .claude/: edita la fuente y vuelve a ejecutarlo. -->
Uso: `$design [nuevo | revisar | contexto opcional]`

NO escribas código de la aplicación. Este comando solo produce decisiones de diseño (`docs/design.md`) y, en proyectos con UI existente, un documento de feature de mejora.

Lee `AGENTS.md`, `docs/constitution.md`, `@MEMORY.md` y, si existe, `docs/design.md`. Contexto: lo que la persona escribió junto a la invocación de esta skill (vacío si no escribió nada)

Si la skill `frontend-design` está disponible (plugin oficial de Anthropic), úsala: aplica su proceso de dos pasadas (plan de tokens → revisión contra el brief → recién entonces decidir) y su lista de patrones genéricos a evitar. Si no está, dilo y sigue con estas mismas reglas.

## 0. Detectar la plataforma (adapta todo lo demás)
Mira el repo antes de preguntar y dime qué detectaste:
- **Web** (por defecto): `package.json` con framework de UI, `index.html`, CSS.
- **Android móvil/tablet/plegable**: `build.gradle(.kts)` con `com.android.application` y Compose o vistas XML, `AndroidManifest.xml`.
- **Android TV**: lo anterior, más `android.software.leanback` o `LEANBACK_LAUNCHER` en el manifest, o dependencias `androidx.tv` / `androidx.leanback`.
- Si hay varias (p.ej. móvil + TV en el mismo repo), trátalas por separado: un bloque de `docs/design.md` por plataforma, compartiendo marca (paleta base y tipografía) y adaptando lo demás.
- Si dudas, pregúntame. Todo lo de las secciones 2 y 3 vale para cualquier plataforma; abajo van las reglas propias de Android (fuentes: [Material 3 en Compose](https://developer.android.com/develop/ui/compose/designsystems/material3), [Diseño para TV](https://developer.android.com/design/ui/tv/guides/foundations/design-for-tv), [Layouts de TV en Compose](https://developer.android.com/training/tv/playback/compose/layouts), [Window size classes](https://developer.android.com/develop/ui/compose/layouts/adaptive/window-size-classes)). Comprueba las cifras en la documentación vigente: las guías cambian.

### Reglas Android móvil / tablet / plegable
- En vez de CSS, el diseño se expresa como tema de Material 3: esquema de color (parte de 5 colores clave con paletas tonales; propón un color semilla y que se genere con Material Theme Builder), escala tipográfica (display, headline, title, body, label × large/medium/small), formas (extraSmall…extraLarge) y espaciado en `dp` (base 4 u 8). Tipografía en `sp`.
- Pregúntame y propón: ¿color dinámico (Android 12+, deriva del fondo de pantalla del usuario) o identidad de marca fija? Si dinámico, define un esquema de respaldo para versiones anteriores y dime que el color de marca dejará de ser constante.
- Tema claro y oscuro (`isSystemInDarkTheme()`), pares `primary`/`onPrimary` para contraste, áreas táctiles de 48 dp como mínimo, edge-to-edge.
- Adaptativo: decide por window size classes (compact/medium/expanded), no por `isTablet`. Propón qué pasa en cada clase (una columna, lista-detalle, navegación inferior vs. riel).
- Movimiento: duraciones y curvas del sistema de Material, un solo momento destacado, respetar la preferencia de animaciones del sistema.
- Verificación sin Chrome DevTools: capturas con emulador o dispositivo (`adb exec-out screencap -p`), previews de Compose, y revisa al menos teléfono, plegable/tablet y tema oscuro. Si no hay emulador, márcalo "no comprobado".

### Reglas Android TV (10 pies, mando a distancia)
- Principios de la guía oficial: el contenido manda, legible desde unos 3 m, navegación con D-pad con respuesta instantánea y clara, y dispositivo compartido (cuida la privacidad: nada personal a la vista por defecto).
- Zona segura (overscan): la guía de Compose sugiere ~5 % de margen (48 dp a los lados y 27 dp arriba y abajo) para lo que siempre debe verse; los fondos pueden llegar al borde.
- Foco: cada elemento interactivo alcanzable con el D-pad y con un estado de foco muy visible (no solo un cambio sutil de color: borde, escala o elevación), consistente en toda la app. Orden de foco lógico.
- Estructura: filas horizontales y rejillas verticales; evita barras de acción superiores, menús desplegables y gestos de deslizar como única vía.
- Texto grande y de alto contraste, poco texto, padding generoso en elementos interactivos. Propón escala tipográfica concreta y márcala "a validar en un televisor real": las cifras de la guía no son un mínimo oficial que yo haya verificado.
- Movimiento sobrio: el foco debe responder al instante; evita animaciones largas que retrasen la navegación.
- Verificación: emulador de Android TV con D-pad y, si se puede, un televisor real; la prueba de foco y de distancia no se sustituye con capturas. Si no pudiste, "no comprobado".
- Si migras de Leanback a Compose para TV, existe la skill oficial `tv/leanback-to-compose-tv-migration` en android/skills (ver README).

## 1. Elegir modo
- Sin código de UI en el repo (o `lo que la persona escribió junto a la invocación de esta skill (vacío si no escribió nada)` = `nuevo`): modo **nuevo** (sección 2).
- Con UI existente (componentes, CSS, Tailwind, plantillas) o `lo que la persona escribió junto a la invocación de esta skill (vacío si no escribió nada)` = `revisar`: modo **revisar** (sección 3).
- Si `docs/design.md` ya existe, pregunta si quiere reemplazarlo, ajustarlo o auditar la UI contra él.

## 2. Modo nuevo: tú propones, yo elijo
No me pidas que lo defina todo yo. Hazme como máximo 5 preguntas, de UNA en UNA, con opciones sugeridas en cada una (puedo contestar "tú decide"):
1. ¿Quién la usa y en qué situación (móvil/escritorio, uso largo o puntual)?
2. ¿Qué debe transmitir (confianza, rapidez, calidez, seriedad, juego…)? Ofrece 4-5 adjetivos para elegir.
3. ¿Hay marca, logo, colores o referencias que gusten o que no? (webs o apps que le gusten; se puede decir "ninguna"). Si cita un producto conocido, puedes usar su `DESIGN.md` de [awesome-design-md](https://github.com/VoltAgent/awesome-design-md) como inspiración (colección MIT de documentos extraídos de CSS público, sin garantía de precisión ni vínculo con las marcas): toma principios y tokens como referencia, no copies una identidad de marca ajena
4. ¿Claro, oscuro o ambos?
5. ¿Cuánta densidad de información (aireada o compacta)?

Con las respuestas, propón **3 direcciones alternativas** distintas entre sí (no variaciones de lo mismo). Cada una en una tabla corta:
- Nombre y una frase de concepto; por qué encaja con esta audiencia.
- Dirección estética (qué la hace reconocible, qué se evita).
- Paleta: 4-6 colores con nombre y hex (fondo, superficie, texto, acento principal, acento secundario, estados éxito/error). Comprueba contraste de texto ≥ 4.5:1.
- Tipografías: 1-2 familias claramente distintas (título/cuerpo), con alternativa gratuita (p.ej. Google Fonts) y escala de tamaños. Evita Inter/Roboto/Arial/system-ui como elección por defecto, salvo que el brief lo pida.
- Espaciado y forma: escala base (4 u 8 px), radios, bordes/sombras, densidad.
- Movimiento (web; valores de partida de la skill de Emil Kowalski, que son criterio suyo y se ajustan): `ease-out` para entradas y salidas (no `ease-in`), UI por debajo de ~300 ms, feedback de pulsación `scale(0.97)`, no animar desde `scale(0)` (partir de ~0.95 con opacidad), animar solo `transform` y `opacity`, hover solo bajo `@media (hover: hover)`, no animar acciones de teclado frecuentes. `prefers-reduced-motion` significa menos y más suave, no cero. UN momento orquestado (p.ej. carga de página); nada de fade-and-slide en cada sección ni hover en todas las tarjetas.
Cierra con tu recomendación y por qué, y deja que yo elija una, mezcle o pida otras. Itera hasta que apruebe.

## 3. Modo revisar: auditar el diseño actual
Solo lectura. Reúne evidencia, no opiniones:
1. Lee el código de UI: CSS/Tailwind config, tokens, componentes. Inventaría los valores reales: colores, fuentes, tamaños, espaciados, radios, animaciones y cuánto se repite o se contradice. En Android: `Color.kt`/`Theme.kt`/`Type.kt`/`Shape.kt` o `themes.xml`, colores y tamaños escritos a mano fuera del tema (`Color(0x…)`, `16.dp` sueltos), uso de `MaterialTheme` frente a valores crudos, áreas táctiles < 48 dp y, en TV, elementos sin estado de foco.
2. Si la app se puede abrir (web: MCP de Chrome DevTools; Android: emulador/dispositivo con `adb`): capturas en escritorio y móvil (375 px), consola, y revisa estados vacío/error/carga.
3. Evalúa contra: jerarquía visual, consistencia de tokens, contraste y legibilidad, tipografía, espaciado, responsive, accesibilidad (foco visible, `prefers-reduced-motion`, tamaño táctil), movimiento, textos de interfaz y patrones genéricos de "plantilla de IA".
4. Informe: hallazgos por gravedad (Alta/Media/Baja) con `archivo:línea` o captura, qué pasa y por qué importa. Marca "no comprobado" lo que no pudiste ver.
5. Propón **2-3 alternativas de dirección** (como en el modo nuevo) que partan de lo existente: una evolutiva (mantiene identidad, corrige lo roto), una más ambiciosa, y si aplica una conservadora. Pregúntame cuál prefiero.
6. Con la elegida, escribe `docs/design.md` (estado objetivo, anotando qué cambia respecto al actual).
7. Convierte las mejoras en un documento de feature adicional: `odd/tasks/mejora-diseno.md` (estructura de `odd/tasks/_template.md`, criterios EARS verificables: "los textos tienen contraste ≥ 4.5:1", "no hay desborde horizontal a 375 px"…). Solo el QUÉ; el CÓMO irá en `/plan`. Si es grande, propón dividirla (tokens → componentes base → pantallas) para migrar por etapas sin romper lo que funciona.

## 3b. Evaluar herramientas opcionales (lo evalúas tú y me lo propones)
Antes de presentar las direcciones, decide con evidencia del proyecto si alguna de estas herramientas opcionales aporta algo. Mira: plataforma y stack, cantidad de pantallas y si hay dashboard o gráficos, tipo de producto (landing, consumo, herramienta interna, backend), si ya hay marca o referencias, si ya hay UI hecha. Preséntalo en una línea al final de las direcciones («Recomiendo / No recomiendo X porque …», con las señales concretas que viste) y espera mi respuesta: no instales nada sin preguntar. Si dudas de que cubra mi stack, dilo y márcalo "no comprobado". Python no es un límite: si falta, se instala.

| Herramienta | Recomiéndala si… | No la recomiendes si… |
|---|---|---|
| `impeccable` (`/plugin marketplace add pbakaus/impeccable`) | Ya hay UI y quiero criticarla, auditarla o pulirla (`critique`, `audit`, `polish`, `typeset`, `animate`…). Cubre web y, con `## Platform` en `PRODUCT.md` (`android`, `ios`, `adaptive`), guías de Material 3 | Es Android TV (no figura como plataforma) o es un proyecto sin UI aún. Avísame antes de que tiene telemetría activa por defecto (se apaga con `npx impeccable telemetry off`) y que sus hooks se ejecutan en Claude Code |
| `emilkowalski/skills` (`/plugin marketplace add emilkowalski/skills`, `/plugin install emil@emilkowalski`) | Web con animaciones o gestos: reglas de movimiento (`animate`, `review-animations`, `remove-animations`); `animate-expo` si es React Native/Expo | Es Android nativo o TV (no cubre Android) |
| `ui-ux-pro-max` (`/plugin marketplace add nextlevelbuilder/ui-ux-pro-max-skill`) | Muchas pantallas o dashboard, producto de consumo o landing, varias plataformas, sin referencias de partida; su README lista Compose y Flutter | Backend/CLI, herramienta interna pequeña, marca ya definida, Android TV (no figura) |
| `taste-skill` (`/plugin marketplace add Leonxlnx/taste-skill`) | Landing o sitio de empresa nuevo en web; hace chequeos con Chrome headless (Node 22+) | App o dashboard, Android, o si `docs/design.md` ya fija reglas: sus reglas son estrictas y pueden chocar |
| `react-bits` (copiar con `npx shadcn@latest add @react-bits/<Componente>`) | Proyecto React/Next en web que necesita fondos o textos animados; respeta `docs/design.md` y el movimiento sobrio | No es React. Licencia MIT + Commons Clause: úsalos en tu app, no los redistribuyas ni los metas en una plantilla |
- `open-design` queda descartada: es un workspace con su propio daemon y app, no una skill reutilizable.
- Si una está instalada, úsala como fuente de ideas, pero `docs/design.md` sigue siendo la única fuente de verdad: no dejes que convivan dos sistemas de diseño.

## 4. Estructura de `docs/design.md` (≤ ~80 líneas)
Concepto y audiencia · Dirección estética (hacer / evitar) · Paleta (tabla nombre/hex/uso, modo claro y oscuro si aplica) · Tipografía (familias, escala, pesos, longitud de línea < 80 caracteres) · Espaciado y forma (escala, radios, bordes, sombras) · Movimiento (duraciones, curvas, el momento orquestado, reduced-motion) · Componentes clave y estados (vacío, error, carga) · Accesibilidad mínima · Decisiones descartadas y por qué. En Android, los tokens se escriben como tema (`ColorScheme`, `Typography`, `Shapes`, espaciado en dp) y, si hay varias plataformas, un bloque por cada una (móvil, TV) con la marca compartida.

## Reglas
- Propón, no impongas: toda decisión de diseño la aprueba el usuario.
- No escribas `docs/design.md` ni el documento de mejora sin mi aprobación de la dirección elegida.
- No instales fuentes, librerías ni herramientas sin preguntar.

Cierre: tras escribir `docs/design.md`, propón añadir a `docs/constitution.md` una regla de UI («Toda interfaz respeta docs/design.md; cualquier cambio visual se decide ahí primero») y avisa: «Diseño definido. Haz `/clear` y sigue con `/odd <funcionalidad>`» (o `/odd` sobre `odd/tasks/mejora-diseno.md` si creaste el documento de mejora).
