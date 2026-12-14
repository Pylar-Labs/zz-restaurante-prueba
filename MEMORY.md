# MEMORY.md — Template restaurante — Pylar Labs
Memoria del proyecto entre sesiones. Máximo ~50 líneas: resume o elimina lo que ya no aporte.

## Estado actual
- Proyecto recién creado como clon de `template-landing` (Astro 7.4, React 19, Tailwind 4.3, shadcn/ui, TS, Node ≥ 22.23.4). `init-project` hecho (check-setup en verde). Código, scripts, CI y docs generados copiados del landing tal cual (2026-12-14): `npm ci`, `test:schema` (856), `build`, `check-dist` en verde con Node 24.15. Sigue siendo la landing (contrato 2.3, demo Sabores del Norte, `package.json` name `template-landing`, secciones Services/Testimonials). `docs/design.md` aprobado. Spec 001 (`specs/001-contrato-restaurante/spec.md`, RF-1..14) escrita y aprobada; `/clarify` hecho y aplicado (todas las recomendaciones aprobadas): anclas `#inicio #nosotros #menu #contacto` fijas + `#galeria`/`#ubicacion` con datos; ancla de categoría derivada del nombre; hero/about con foto opcional; modo opcional («consultar») con mensaje WhatsApp por modo; descripción opcional; mapa solo https; horarios+ubicación en una sección; RF-14 con lista cerrada de lo que debe seguir funcionando. `plan.md` de la 001 aprobado (campos `menu{categories[{name,dishes[{id,name,description?,price?,image?}]}],buttonMode?,ctaLabel?,currency?}`, `schedule[{day,hours}]`, `location{address,mapEmbedUrl?,directionsUrl?}`, fotos `{url,alt}`; borra Services/Testimonials y fixtures `site.stats.*`; CI 16→14 variantes). Repo git creado en `master`, commit inicial 40122ce (sin remoto). `tasks.md` aprobado (T1 eliminada; tandas A-D + T18). Tanda A (T2, T3) hecha, revisada e integrada en master (733b71c); build en rojo a propósito hasta T4+T5. Tanda B (T4-T8) hecha, revisada e integrada (último d91effd): build y check-dist verdes con la demo «La Parrilla del Puerto» (modo `reservar`) y con variantes pt/en/mínima; tests de esquema y CI en rojo hasta tandas C/D. Tanda C (T9, T10) hecha: 13 fixtures 1.0 (min/max es-en-pt; price ars.en, ars.pt, clp.es, mxn.es, usd.es; mode.pedir.en, mode.reservar.pt), cada uno valida, construye y pasa check-dist; fuera `site.stats.*`. Siguiente: tanda D (T11, T13-T17, luego T12) y T18. Límite conocido hasta specs 003/004: el contrato acepta `#ubicacion`/`#galeria` en el hero con datos, pero esas secciones aún no se dibujan → check-dist falla (aceptado, opción A; la demo enlaza `#contacto`). `check-dist` 5c valida el mensaje de WhatsApp del modo configurado (un enlace de plato con el mensaje `general` pasaría). pt `aria.openMenu` = «Abrir navegação» (evita choque con «Menu» en). T3 añadió `location.directionsUrl` por defecto (búsqueda Google Maps) en `applyDefaults`; textos de botón «Reservar/Pedir/Consultar por WhatsApp». `npm audit`: 4 moderadas heredadas.
- Público: restaurantes y bares. Planes: «Catálogo» (1 página) o «Negocio+» (hasta 3). Secciones previstas: Hero, Sobre nosotros/historia, Menú (ProductGrid por categorías), Galería, Ubicación (mapa embebido) + horarios, Contacto + WhatsApp. Botón por plato: «Reservar» o «Pedir» según configuración.

## Decisiones (y por qué)
- Menú obligatorio y central: es el catálogo del negocio; ninguna web se genera sin él.
- Se mantienen ProductGrid, `theme.css`, configuración de shadcn/ui y la estructura de `site.config.ts`: ya están probados en el landing.
- Contrato propio desde 1.0, sin compatibilidad con 2.x del landing (aprobado por la persona): el nicho tiene campos distintos y las dos líneas de templates evolucionan por separado.
- Se conserva el CI de GitHub del landing (aprobado).
- Categorías del menú LIBRES: cada restaurante define las suyas (entradas/principales/postres/bebidas solo como ejemplo) (aprobado).
- `docs/design.md` aprobado (2026-12-14): dirección única «Mercado fresco», sin modo oscuro ni variantes de tono; Bricolage Grotesque + Nunito Sans vía `@fontsource` (se instala en una spec); menú con anclas sticky sin JS; sin «abierto ahora» (requeriría JS). Contrastes aún sin medir.
- Spec 001 (aprobada): quita services/testimonials/about.stats/products/productGridConfig/contact.address (rechazo con mensaje); `menu` = categorías libres ordenadas con platos anidados (1-12 cat., ≤120 platos, foto y precio opcionales, alt ≤120); modo de botón y moneda globales; horarios texto libre ≤7; ubicación opcional (dirección obligatoria, URLs mapa/«Cómo llegar» http(s) sin restringir dominio); galería 1-12; Negocio+ en 006 como 1.1 compatible. UI mínima: fuera Services/Testimonials, ProductGrid lee el menú sin rediseño.
- Roadmap aprobado: /design → 001 contrato 1.0 restaurante (platos con categoría, modo botón Reservar/Pedir/Consultar, horarios, galería, ubicación, demo, nombre del paquete) → 002 Menú por categorías → 003 Ubicación+horarios → 004 Galería → 005 Hero/About/Contacto + cabecera + quitar lo que no aplica → 006 Multipágina Negocio+.
- Los dos templates no se sincronizan automáticamente.

## Aprendizajes y errores a evitar (heredados del landing)
- GateGuard bloquea el primer Write/Edit de cada archivo y comandos "destructivos" (`rm`, `git reset --hard`): presentar los hechos con reversión en una línea y reintentar.
- Verificar mis propias consultas: `/tmp` de Bash no es el de Node en Windows; si una prueba "no falla", comprobar que el cambio se aplicó.
- `core.autocrlf=true` dejaba los documentos generados en CRLF; la política `.gitattributes` fuerza LF solo en los dos (ver AGENTS.md).
- `z.enum` informa todo valor inválido como `invalid_value`; el `.max()` de Zod 4 corta antes de validar elementos (por eso `validateSite` usa `LIST_LIMITS`).
- Astro no deja abrir un segundo `dev` o `preview`: no matar los de sesiones anteriores.
- Sin lockfile, npm falla con `EALLOWREMOTE` por un paquete wasm de Tailwind.
- Diseño: medir con iframes de cada ancho (barra de 15 px); `break-words` no reduce el ancho mínimo sin espacios en columna centrada: usar `wrap-anywhere`.
- Temporales (`dist`, worktrees) fuera del repo: `astro check` y Tailwind recorren todo el árbol.
- Agentes: verificar sus informes (rama, SHA, diff, test) antes de usarlos.

## Próximos pasos
- Spec propia: pasar `site.schema.ts` de 2.3 a 1.0 (contrato propio), reiniciar `CHANGELOG`, ejecutar `npm run schema:export` y reemplazar los datos demo (Sabores del Norte) por un restaurante ficticio.
- Después `/design` (paleta y tipografía gastronómicas) y una spec por sección (Menú primero).
- Un hablante nativo debería revisar las traducciones al inglés y al portugués. Pasos manuales: `git init`, `CONTEXT7_API_KEY`, skills opcionales (ver README).
