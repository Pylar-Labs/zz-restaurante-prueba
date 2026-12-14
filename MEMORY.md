# MEMORY.md — Template restaurante — Pylar Labs
Memoria del proyecto entre sesiones. Máximo ~50 líneas: resume o elimina lo que ya no aporte.

## Estado actual
- Template de restaurantes/bares clonado de `template-landing` (Astro 7.4, React 19, Tailwind 4.3, shadcn/ui, TS, Node ≥ 22.23.4). Repo git local en `master` (sin remoto).
- `docs/design.md` aprobado («Mercado fresco»; aún sin aplicar a la UI).
- **Spec 001 (contrato 1.0) TERMINADA** (T2-T18 hechas; 2026-12-14): `test:schema` 1044, compare/text/ci-verify 124, `test:typecheck` 14, build + check-dist y `verify:ci` (14 variantes) en verde; demo revisada en Chrome a 375 y 1280 px (sin errores de consola, sin scroll horizontal). Demo: «La Parrilla del Puerto» (4 categorías, 11 platos, modo `reservar`). Paquete `template-restaurante`.
- Docs de cierre de la 001 (`AGENTS.md`, `tasks.md`, esta memoria) pendientes de commit.
- Spec 002 Menú escrita y aprobada (`specs/002-menu-por-categorias/spec.md`, RF-1..16): barra sticky de anclas (sin barra con 1 categoría, solo scroll horizontal, sin JS), tarjetas con/sin foto/precio, botón WhatsApp en pestaña nueva, fuentes `@fontsource` y tokens de design.md GLOBALES (hero/about/contacto heredan, rediseño en 005), clave nueva `aria.menuCategories`, contrato sin cambios. `/clarify` aplicado (todas las recomendadas): altura cabecera+barra en un token; botón siempre relleno `primary` y `button.tsx` global (`rounded-full`, ≥44 px); precio/botón se apilan; `line-clamp-3` y descripción completa sin foto; hasta 12 chips sin partir con pista de «hay más»; banda sin foto `primary`, foto rota `secondary` (CSS, sin JS); tokens derivados (`muted` 40 30% 95%, `ring`=primary, foregrounds); tarjetas `rounded-2xl`, `--radius` 0.75rem; `@fontsource` aprobado (variables, latin, presupuesto ≤120 KB a confirmar en el plan); check-dist ampliado (nav, chips, img width/height, h1/jerarquía, sin fuentes remotas); fixture mixto y de imagen rota; 320 px mínimo. Títulos de hero/about/contacto tapados por la cabecera → 005.
- **Plan 002 aprobado** (2026-12-14, `plan.md`): T1-T7; CI pasa a 16 variantes (fixtures `site.mixed` e `site.image-broken`); cabecera de altura fija `--header-h` 4.25rem + `--menu-bar-h` 3.5rem; `pb-24` y `scroll-mt` en `#menu`; `@font-face` propio solo latin (no `index.css` de fontsource); `check-dist.test.mjs` nuevo con `DIST_DIR`; imagen rota con `img::after` (solo Chrome verificado); bordes `border`/`input` sin oscurecer (RF-14 reformulado: texto y foco). Presupuesto de fuentes 120 KB provisional: lo mide T1; si se pasa, preguntar.
- **Tasks 002 aprobadas** (2026-12-14, `tasks.md`, T1-T13): T1 sola → tanda A [P] T2-T6 → tanda B [P] T7-T9 → T10-T13 en serie; [haiku] T3, T5, T9. Contraste que falle en T10: parar y preguntar (no tocar la paleta). T1 hecha (fuentes 5.3.x, 72,3 KB de `.woff2` latin, `FONT_BUDGET_KB` 120).
- **Tanda A + T9 en `master`** (c4f7e77): T1-T6 y T9 hechas, revisadas por reviewer; `test:schema` 1077 y build verdes. `check-dist` falla SOLO por menú viejo y precarga (esperado hasta T7/T8). T2 creó `.menu-bar-scroll` y `.dish-img` (T8 debe usarlas); fuentes con `url(../../node_modules/...)` en `global.css` (funciona, algo frágil). T6: «tarjeta» = todo el menú salvo `nav` y `<a>` (sin hover/transition). Siguiente: tanda B = T7 ∥ T8 (en T8 solo se tolera el fallo de precarga; tras fusionar ambas, check-dist entero).
- Worktrees y ramas de la tanda A borrados (f32dcdd). Quedan a mano: carpeta vacía `.claude/worktrees/agent-a763664e20bd1831a` y restos `servicio-webs/scratch-build.log` y `scratch-nm-old` fuera del repo.

## Decisiones (y por qué)
- Menú obligatorio y central; categorías LIBRES, en el orden de los datos.
- Se mantienen ProductGrid, `theme.css`, shadcn/ui y la estructura de `site.config.ts` (probados en el landing). Los dos templates no se sincronizan.
- Contrato propio 1.0 sin compatibilidad con 2.x. Negocio+ (multipágina) en la 006 como 1.1 compatible. CI de GitHub conservado.
- Contrato 1.0: `menu{categories[{name,dishes[{id,name,description?,price?,image?}]}],buttonMode?,ctaLabel?,currency?}`; modo («consultar» por defecto) y moneda globales; un mensaje de WhatsApp por modo con `{dish}`; `schedule` texto libre ≤7; `location` (mapa solo https; sin `directionsUrl` → búsqueda Google Maps en `applyDefaults`); `gallery` 1-12; fotos `{url,alt}` (alt ≤120) también en hero/about; anclas fijas `#inicio #nosotros #menu #contacto`, `#galeria`/`#ubicacion` solo con datos. Fuera services/testimonials/about.stats/products/productGridConfig/contact.address (rechazo con sustituto).
- Hasta las specs 003/004: enlazar `#galeria`/`#ubicacion` desde el hero valida pero falla check-dist (aceptado; demo y fixtures enlazan `#contacto`).
- Textos: botón «Reservar/Pedir/Consultar por WhatsApp» (es; equivalentes en/pt); pt `aria.openMenu` «Abrir navegação» (evita falso positivo con «Menu» en).
- T5: botón del plato `outline` si tiene precio y `default` si no; sin foto no hay hueco. «Smørrebrød» → ancla `sm-rrebr-d` (aceptado, cumple la spec).
- Roadmap: 002 Menú → 003 Ubicación+horarios → 004 Galería → 005 Hero/About/Contacto + cabecera → 006 Negocio+.

## Aprendizajes y errores a evitar
- GateGuard bloquea el primer Write/Edit de cada archivo: presentar los hechos y reintentar. `guard.mjs` exige `git add` y `git commit` en llamadas separadas.
- Worktrees de agentes: arrancan desde `master` (commitear cada tanda antes de la siguiente); no tienen `node_modules` → junction con `mklink /J` y quitarlo SOLO con `cmd /c rmdir`; no correr `astro check` mientras existan. El agente `tester` no sirve aquí (su hook solo deja escribir en `tests/`; los tests están en `scripts/*.test.mjs`): usar `implementer` limitado al archivo de test.
- Un agente que deja trabajo en segundo plano puede bloquear su worktree: quedó una carpeta vacía `.claude/worktrees/agent-a763664e20bd1831a` (borrar a mano).
- `z.enum` informa todo valor inválido como `invalid_value`; el `.max()` de Zod 4 corta antes de validar elementos (por eso `LIST_LIMITS`). Spread condicional no estrecha tipos opcionales: construir el objeto resuelto aparte.
- Astro no deja abrir un segundo `dev`/`preview`. Sin lockfile, npm falla con `EALLOWREMOTE`. Temporales fuera del repo.
- Agentes: verificar sus informes antes de usarlos (los planner/task-planner pueden escribir antes de la aprobación).

## Próximos pasos
- Commit de los docs de cierre de la 001; `/review-parallel` opcional de la 001.
- Spec 002 Menú. Pendientes: hablante nativo para en/pt; instalar `gitleaks`; `npm audit` 4 moderadas heredadas; `AGENTS.md` sigue largo (~73 líneas).
