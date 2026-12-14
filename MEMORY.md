# MEMORY.md — Template restaurante — Pylar Labs
Memoria del proyecto entre sesiones. Máximo ~50 líneas: resume o elimina lo que ya no aporte.

## Estado actual
- Template de restaurantes/bares clonado de `template-landing` (Astro 7.4, React 19, Tailwind 4.3, shadcn/ui, TS, Node ≥ 22.23.4). Repo git local en `master` (sin remoto).
- `docs/design.md` aprobado («Mercado fresco»; aún sin aplicar a la UI).
- **Spec 001 (contrato 1.0) TERMINADA** (T2-T18 hechas; 2026-12-14): `test:schema` 1044, compare/text/ci-verify 124, `test:typecheck` 14, build + check-dist y `verify:ci` (14 variantes) en verde; demo revisada en Chrome a 375 y 1280 px (sin errores de consola, sin scroll horizontal). Demo: «La Parrilla del Puerto» (4 categorías, 11 platos, modo `reservar`). Paquete `template-restaurante`.
- Docs de cierre de la 001 (`AGENTS.md`, `tasks.md`, esta memoria) pendientes de commit.
- Siguiente: spec 002 Menú (UI del menú por categorías según design.md: anclas sticky con `categoryAnchor`, tarjeta con/sin foto, fuentes `@fontsource`).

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
