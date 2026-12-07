> Plan de la app vieja, sustituido por las issues #1–#4 (2026-11).

# Plan de mejora — Pokewiki (Gen I–VI) — v2 post-revisión

> **Fecha:** 2026-10-08 · **Autor:** improvement-planner (subagente) · **Versión:** v2 (sustituye a v1 de 2026-10-07; v1 queda en el historial git)
> **Estado:** APROBADO (2026-10-08) — ejecución en cadena Q→G→D→P→F5→F6 con checkpoints en D/F5/F6. Confirmación del propietario: "el juego de la Wii" = **Pokémon Battle Revolution** (2006) → TN.3 lo trata como tercer spin-off.
> **Proyecto:** `C:\Users\Ivan\pokewiki` · **Stack verificado:** Next.js 16.2.7 (App Router) + React 19.2.4 + TS5 + Tailwind 4 + shadcn/@base-ui + next-intl 4 (es/en) + framer-motion 12 + fuse.js + pokedex-promise-v2 + cmdk (se elimina en TQ.1, decisión P3)
> **Skills cargadas para este plan:** performance-optimization, improve-animations, debugging-and-error-recovery, incremental-implementation, code-simplification, web-design-guidelines, design-taste-frontend, source-driven-development

---

## 0. Cómo leer este plan

### 0.1 Etiquetas de procedencia (qué es cada cosa)

- **[F5-F6]** — trabajo nuevo ya aprobado por el propietario (ítems, movimientos, spin-offs, landing, a11y, i18n).
- **[DEUDA]** — deuda nueva descubierta por la revisión integral del 2026-10-08; no estaba prevista en ninguna fase anterior.
- **[ARRASTRE]** — regresión o resto de fases anteriores (F1–F4) o del trabajo F5 en curso sin commitear.

### 0.2 Definición de "hecho" (todas las tareas)

`npm run lint` ✓ · `npx tsc --noEmit` ✓ · `npm run build` ✓ · `npm run validate:data` ✓ (desde la fase G) · criterio de aceptación específico de la tarea ✓ · commit atómico con mensaje descriptivo y cifras antes/después cuando sea una tarea de rendimiento ✓.

### 0.3 Convenciones de Next 16 — re-verificadas contra las docs LOCALES (AGENTS.md)

`node_modules/` ya está instalado (la v1 no pudo leerlas y citó context7; se corrige). Guías leídas en `node_modules/next/dist/docs/01-app/`:

1. **`01-getting-started/05-server-and-client-components.md`** — *"Once a file is marked with `'use client'`, all of its imports … are included in the client bundle"*. Patrón correcto (base de TP.2/TN.2/TN.4): la página servidor resuelve los datos y pasa **props serializables** al componente cliente. Plantilla interna ya existente: `src/app/[locale]/[gen]/location/[region]/[slug]/page.tsx:54-66`.
2. **`01-getting-started/10-error-handling.md`** — `notFound()` solo para ausencia real de datos; los fallos inesperados (red, 429, 5xx) se **lanzan** y los captura el boundary `error.tsx`, que en Next 16 recibe `{ error, unstable_retry }`. Base de TP.4.
3. **`02-guides/preventing-flash-before-hydration.md`** — script inline (`dangerouslySetInnerHTML`) + `suppressHydrationWarning` para corregir tema/lang antes del primer paint. Base de T6.D.
4. **`01-getting-started/16-proxy.md`** — F2 ya migró a `src/proxy.ts`; sin cambios pendientes.

Regla permanente: el ejecutor re-lee la guía concreta antes de tocar una API de Next. Nunca codificar Next de memoria.

### 0.4 Metodología

- **incremental-implementation:** rebanadas verticales, un commit por tarea, sistema compilando entre rebanadas, nada de "ya que estoy aquí".
- **debugging-and-error-recovery:** cada bug de datos sigue el ciclo: reproducir (evidencia) → arreglar la **causa raíz** (generador/API servidor, no el render) → **guardar** (check en `validate-data.ts` que falla sin el arreglo).
- **performance-optimization:** medir antes/después (Lighthouse, Network tab, salida de `next build`); lo que no supera la base se revierte; cifras en el commit.
- **source-driven-development:** campos reales de PokeAPI verificados antes de asumir (p. ej. versiones `colosseum`/`xd` en TN.1).

---

## 1. Historial — checkpoints ejecutados (F0–F4)

> Se conservan los registros de checkpoints. El bloque de desviaciones duplicado de la v1 (:38-51 vs :91-104, formato roto) queda deduplicado aquí → **B5 resuelto**. El detalle de tareas ejecutadas (T0.1–T4.4 de v1) vive en el historial git.

### ✅ Checkpoint F0+F1: EJECUTADOS (commits de baseline + fixes de build/runtime)

- F0: `npm install`, línea base lint/tsc/build registrada, docs de Next 16 leídas.
- F1: fugas servidor→cliente corregidas (helpers puros extraídos a `src/lib/location-helpers.ts`), `useState` dentro de `.map()` en `LocationContent.tsx` corregido, `require()` de JSON eliminado (imports estáticos ES).

### ✅ Checkpoint F2: APROBADO + EJECUTADO (2026-10-07)

Desviaciones documentadas (decisión P1 incluida):
1. **`proxy.ts` en `src/`** — con `app/` bajo `src/`, Next 16.2.7 solo detecta `src/proxy.ts` (verificado: en la raíz no aparecía `ƒ Proxy` en el build ni en `middleware-manifest.json`).
2. **`'use cache'` descartado → TTL cache propio** (`src/lib/api/ttl-cache.ts`, TTL 2h + dedupe de peticiones concurrentes). `cacheComponents` obligaría a reestructurar toda la app con Suspense sin beneficio para una wiki personal en local.
3. **`generateStaticParams` NO se añade**: fetch por petición + TTL; prerenderizar ~721 fichas × 2 locales alargaría el build y lo acoplaría a la red.
4. **Cookie "última gen" (P1)** escrita desde el proxy (Next prohíbe `cookies().set()` en render); `resolveLastGen` la lee con fallback Gen 6.
5. Error boundaries + `DEFAULT_GEN=6` en todos los defaults.

### ✅ Checkpoint F3: EJECUTADO (2026-10-08) — commit 3605e4a

- `GENERATIONS=[1..6]`, todo el modelo recortado, dropdown I–VI, 404 para `/es/7+`.
- **Hallazgo:** los 9 datasets regenerados revelaron que el índice viejo tenía 702 especies en vez de 721 (19 con slug de forma fallaban en silencio por 404 en `pokemon-species/{forma}`). Corregido → 721/721 exactas.
- `game-obtainable.json` incluye x-y y omega-ruby-alpha-sapphire; toggle "Obtenibles" funcional en Gen VI.
- `location-names.json` con campo `region` (647/738); `resolveLocationUrl` desambigua rutas por región.
- Gate reproducible: `npm run validate:data`.
- Sistema "deshabilitar gens" eliminado (decisión P2: código muerto).

### ✅ Checkpoint F4: EJECUTADO (2026-10-08) — commit de090a3 (+ imágenes)

- Notas sintéticas de trade/transfer eliminadas; juegos sin datos → estado honesto `obtain.noEncounterData`. Colosseum/XD fuera de `GEN_ALL_GAMES`.
- `capture_rate` visible (ratio N/255); dedupe de dexes en `/pokedex`; badges de tipo con `TYPE_COLORS`.
- `scripts/download-location-images.ts` (`npm run data:images`): 579 imágenes en `public/locations/`, fallos → `null` + placeholder honesto "Sin imagen" (Fandom requiere Referer de es.pokemon.fandom.com).
- Incidente: un `.Replace()` de PowerShell corrompió acentos en `location-helpers.ts`; reparado, **quedan 4 líneas con bytes residuales → B1, se cierra en TQ.2**.

### Trabajo en curso SIN commitear (F5 inicial, en el árbol de trabajo)

| Artefacto | Estado | Destino en este plan |
|---|---|---|
| `scripts/generate-move-data.ts` (emite `nameEs`) + `move-data.json` regenerado (699 moves, 100% nameEs) | ✓ hecho | TD.2 (falta campo `generation` + filtro version group) y TN.4 (consumo) |
| `scripts/generate-item-data.ts` | nuevo, **nunca ejecutado** (no existe `item-data.json` ni `public/items`) | TN.1 |
| `src/lib/item-labels.ts` | nuevo, **huérfano** (0 consumidores) | TN.2/TN.3 (+ errata B3 en TQ.2) |
| `src/data/spinoff-data.json` | nuevo, curado con `sources` (Colosseum, XD, Battle Revolution), **0 consumidores** | TN.3 |

**Decisión:** este material es la base de las fases D y F5; no se revierte. Primera acción de la fase Q: commitear este trabajo en curso tal cual (verificado por la revisión) para trabajar sobre árbol limpio.

---

## 2. Diagnóstico tras la revisión integral (2026-10-08)

Hallazgos: **4 críticos** (C1–C4), **8 altos** (A1–A8), **16 medios** (M1–M16), **14 bajos** (B1–B14). Verificados textualmente contra el código durante la planificación (muestra): C1 (`PersistentCollage.tsx:123-136`), C3 (`pokeapi.ts:198-228`), C4 (ausencia de `item-data.json`), A2 (`EncounterSection.tsx:221`), A3 (`PokemonContent.tsx:578`), A5 (`useCaughtPokemon.ts`), A7 (`generate-move-learners.ts:49-59,87`), M6 (`EncounterSection.tsx:179` ×257), M10 (`src/app/page.tsx`), M11 (ciegas de `validate-data.ts`), M12 (`Header.tsx:47-63`), B3 (`item-labels.ts:63`), B14 (`generate-item-data.ts:108,158`). B10: migración Next 16 correcta ✓ (sin acción).

**Top 5 de impacto (revisor):** 1) C1 preload masivo · 2) C3+M3+A7 movimientos de la ficha · 3) C2 bundle cliente 2,43MB · 4) C4+A6 terminar F5 · 5) A2+A3+A1 reabrir obtención + extender el gate (M11).

**Estado real de F5:** movimientos 70% · ítems 25% · spin-offs 60% datos / 0% UI.

**Cobertura:** los 42 hallazgos tienen tarea asignada (mapa finding→tarea en §9).

---

## 3. Orden de ejecución óptimo y dependencias

```
Q (quick wins) ─→ G (gate de datos) ─→ D (datos fiables II) ─→ P (rendimiento) ─→ F5 (contenido nuevo) ─→ F6 (UX) ─→ F7 (futuro)
```

**Por qué este orden (impacto ÷ esfuerzo):**
1. **Q primero** (todo S, riesgo ~0): elimina código muerto y ruido (menos superficie que refactorizar después), cierra deuda de docs (README/atribución) y commitea el trabajo en curso.
2. **G antes que D:** el gate extendido convierte los bugs de datos (A1, A7) en **fallos verificables** — nace ROJO en esas secciones como evidencia documentada y se pone verde al arreglarlas en D (debugging: guardar contra recurrencia).
3. **D antes que P y F5:** lo que más "chirría" al propietario son los datos (C3 es el bug sistémico más grave: 721 fichas × 6 gens con nivel/método falsos; A2/A3 ocultan obtención real; A1 rompe la navegación ruta→ruta, corazón del playthrough). No se construye contenido nuevo sobre datos no fiables.
4. **P antes que F5:** las páginas nuevas (ítems/movimientos) deben nacer ya con el patrón servidor+props (TP.2) en vez de heredar el bundle de 2,43MB. **Excepción:** TP.1 (preload C1) es independiente y puede adelantarse justo tras Q si se quiere la victoria inmediata de landing (top-1 del revisor, esfuerzo S).
5. **F5** (contenido aprobado) sobre datos corregidos y patrón establecido.
6. **F6** al final, salvo lo que bloquea a otros: i18n (T6.C) y Header (T6.D) tocan archivos que D/F5 modifican → hacerlos antes genera conflictos evitables. T6.A (capturas por juego) bloquea T6.B (landing) y F7.

**Dependencias clave (qué bloquea qué):**
- TG.1 → TD.2, TD.5 (checks que verifican el arreglo); TG.2 → todas las regeneraciones.
- TD.2 (campo `generation` en move-data) → sección movimientos de TG.1 exigible, TP.2 (filtro gen servidor), TN.4 (/moves por gen).
- TP.2 (patrón servidor+props) → TN.2, TN.4, TN.5.
- TN.1 → TN.2 → TN.5; TG.1 (sección spinoffs) → TN.3; TD.2 → TN.4.
- TP.1 + T6.A → T6.B (landing); D+F5 terminados → T6.C, T6.D, T6.F; TP.1+TP.3 → T6.E.
- T6.A → F7 (logros retro).

---

## 4. FASE Q — Quick wins mecánicos (lote barato · ~1 jornada · 4 commits)

### TQ.0 — Commitear el trabajo F5 en curso [ARRASTRE]
- **Problema:** 4 artefactos sin commitear (§1) mezclados con cualquier cambio nuevo → diffs imposibles de revisar.
- **Cambio:** commit único `wip(f5): move-data nameEs + scripts de items y spinoff-data (sin cablear)` con el estado actual verificado.
- **Archivos:** `scripts/generate-move-data.ts`, `scripts/generate-item-data.ts`, `src/data/move-data.json`, `src/lib/item-labels.ts`, `src/data/spinoff-data.json`.
- **Skills:** git-workflow-and-versioning.
- **Esfuerzo:** S · **Riesgo:** nulo.
- **Verificación:** `git status` limpio al empezar TQ.1.

### TQ.1 — Dead code + cmdk + 404 de grupo huevo [DEUDA] (P3 aprobado; M15-parcial, M10, B13, B4-parcial)
- **Problema:** componentes/dep con 0 consumidores: `src/components/search/SearchBar.tsx`, `PokemonCollage.tsx`, `Reveal.tsx`, `ui/command.tsx`+`dialog`+`input-group`+`input`+`textarea`, dep `cmdk` (P3 reconfirmado); `src/app/page.tsx:4-11` código muerto con lógica rota (`includes("en")` sobre accept-language — el proxy de next-intl intercepta "/" antes); imports sin uso (`EncounterSection.tsx:3-6` —incl. `useTranslations`—, `BreedingContent.tsx:8,11,21`, `PokemonContent.tsx:5-23`, páginas de breeding); `breeding/[eggGroup]/page.tsx:13` importa `notFound` sin usarlo → grupo huevo inventado renderiza vacío en vez de 404; `next.config.ts` `remotePatterns` muerto (0 usos de next/image).
- **Cambio:** borrar archivos precedido de `grep` = 0 por nombre; `npm uninstall cmdk`; quitar `remotePatterns`; efectivar `notFound()` en `[eggGroup]` (grupo inválido → 404).
- **Archivos:** los citados + `package.json`, `next.config.ts`.
- **Skills:** code-simplification, deprecation-and-migration.
- **Esfuerzo:** S · **Riesgo:** bajo (mecánico; tsc destapa consumidores ocultos).
- **Verificación:** lint+tsc+build verdes; `grep -rn "cmdk\|SearchBar\|PokemonCollage\|Reveal" src/` = 0; `/es/6/breeding/no-existe` → 404.

### TQ.2 — Cosmética de datos y UI [ARRASTRE] (B1, B2, B3, M6, B4-metadata)
- **Problema:** bytes corruptos en comentarios de `location-helpers.ts:6,27,50,157` (reparación del incidente F4 incompleta); comentarios obsoletos con tamaños/rangos en `pokeapi.ts:577`, `LocationContent.tsx:30-31`, `location/[region]/[slug]/page.tsx:55`, `proxy.ts:15` ("1-9"); `item-labels.ts:63` errata "Rosas/Azules" → "Rubí Omega/Zafiro Alpha"; `EncounterSection.tsx:179` número inventado `hatchCounter * 257` pasos (ni 255 ni 256 — viola la política de no-inventar de F4); `pokedex/page.tsx:92-100` `generateMetadata` con params sin usar + título fijo "Pokédex" sin i18n.
- **Cambio:** reescribir los 4 comentarios corruptos; actualizar obsoletos; errata; **eliminar** la conversión a pasos (mostrar solo "N ciclos" — si se quiere fórmula de pasos, verificarla contra fuente y documentarla, nunca estimarla); metadata con `getTranslations` y params consumidos.
- **Archivos:** `src/lib/location-helpers.ts`, `src/lib/api/pokeapi.ts`, `src/components/location/LocationContent.tsx`, `src/app/[locale]/[gen]/location/[region]/[slug]/page.tsx`, `src/proxy.ts`, `src/lib/item-labels.ts`, `src/components/pokemon/EncounterSection.tsx`, `src/app/[locale]/[gen]/pokedex/page.tsx`.
- **Skills:** code-simplification, source-driven-development (solo si se conserva una fórmula de pasos).
- **Esfuerzo:** S · **Riesgo:** bajo.
- **Verificación:** `grep "257" src/` = 0; sin bytes doble-codificados en location-helpers; `<title>` de `/en/6/pokedex` en inglés.

### TQ.3 — Documentación del repo [DEUDA] (B6, M14, B5)
- **Problema:** `README.md` sigue siendo boilerplate de create-next-app (no documenta alcance Gen I–VI + spin-offs, ni los 15 scripts, ni cómo regenerar datos); texto scrapeado de Bulbapedia (CC BY-NC-SA) y 579 imágenes Serebii/Fandom en el repo **sin archivo de atribución** (deuda R2 de v1); plan v1 con estado obsoleto y desviaciones duplicadas (B5).
- **Cambio:** README real: proyecto, alcance, arquitectura servidor/cliente, tabla de los 15 scripts con sus `npm run data:*` (TG.2), flujo de regeneración + gate `validate:data`, limitaciones conocidas (~56% de rutas sin foto, etc.). `ATTRIBUTION.md` nuevo: origen y licencia por familia de assets (PokeAPI/sprites, textos Bulbapedia CC BY-NC-SA, imágenes Serebii/Fandom — uso personal, procedimiento de retirada). B5 queda cerrado por esta reescritura v2.
- **Archivos:** `README.md`, `ATTRIBUTION.md` (nuevo), `docs/plans/improvement-plan.md` (este archivo).
- **Skills:** documentation-and-adrs.
- **Esfuerzo:** S · **Riesgo:** nulo.
- **Verificación:** README lista los 15 scripts y el alcance; ATTRIBUTION.md cubre las 3 familias de assets.

### ✅ Checkpoint Q
- [ ] Árbol limpio (TQ.0) · 4 commits · lint/tsc/build verdes · cmdk fuera · README+ATTRIBUTION en su sitio.

---

## 5. FASE G — Gate de datos vigía (M11 · 2 commits) [DEUDA]

### TG.1 — Extender `scripts/validate-data.ts` [DEUDA]
- **Problema:** el gate actual (155 líneas) valida alcance Gen I–VI pero es **ciego** a: conexiones que apuntan a slugs inexistentes (A1: 20 enlaces 404 seguro —"mt.-moon", "diglett's-cave" con apóstrofo, "victory-road-(hoenn)", "kanto-route-21"…— pasan porque `:115-119` solo filtra plantillas/entidades HTML, no existencia); generación de movimientos (A7: tera-blast/aurora-veil/thousand-arrows pasan); ítems (aún no existen); spin-offs; existencia de imágenes en disco; slugs de `location-names` sin `region` (B12: 91 caen en "kanto" vía `location-helpers.ts:240`) y slugs ruido (B11: regiones como slugs, `day-care-couple`, `link-trade-*`).
- **Cambio:** añadir checks: (1) toda `connection.slug` de `location-details` existe como clave en `location-names`; (2) todo slug de `location-names` tiene `region` ∈ prefijos Gen16 + denylist de slugs ruido; (3) movimientos: si `move-data` tiene campo `generation` (lo añade TD.2), exigir ≤ generation-vi en move-data y move-learners — hasta entonces, FAIL con mensaje "ejecuta npm run data:moves"; (4) imágenes: todo valor de `location-details.images` apunta a `/locations/...` **y el archivo existe** en `public/locations` (o es null); (5) ítems (condicional a que exista `item-data.json`): versions ⊆ GEN16_VERSIONS, `machines[].move` presente en move-data, sprite declarado → archivo en `public/items` o null; (6) spin-offs: `notableShadow[].slug` ⊆ slugs de pokemon-search, `sources` no vacío por juego, slugs de localizaciones únicos.
- **Archivos:** `scripts/validate-data.ts`.
- **Skills:** debugging-and-error-recovery (guard against recurrence), incremental-implementation.
- **Esfuerzo:** M · **Riesgo:** bajo (script, no toca la app).
- **Criterio de aceptación:** `npm run validate:data` sale con exit ≠ 0 listando ~20 conexiones rotas + movimientos Gen VII+ + slugs sin región. Ese ROJO es la evidencia documentada de la deuda; se pone verde en D/F5.
- **Verificación:** salida del gate guardada en el mensaje de commit.

### TG.2 — npm scripts para los 12 generadores [DEUDA]
- **Problema:** `package.json` solo expone `validate:data`, `data:gen6`, `data:images`; los 12 generadores se ejecutan de memoria con `npx tsx` (indescubribles, inconsistentes).
- **Cambio:** añadir `data:search`, `data:learners`, `data:moves`, `data:eggs`, `data:obtainable`, `data:base-forms`, `data:notes`, `data:loc-names`, `data:loc-details`, `data:items`, `data:fandom`, `data:all-images`; documentar orden de ejecución en README (TQ.3). Sin orquestador único: cada script contra PokeAPI con su propio ritmo (R3/R7).
- **Archivos:** `package.json`, `README.md`.
- **Skills:** ci-cd-and-automation.
- **Esfuerzo:** S · **Riesgo:** nulo.
- **Verificación:** `npm run` lista 15 scripts `data:*`/`validate:*`; cada uno apunta a un archivo existente.

### ✅ Checkpoint G
- [ ] Gate extendido (rojo en A1/A7 = evidencia esperada, guardada en commit) · 15 scripts · 2 commits.

---

## 6. FASE D — Datos fiables II: movimientos y obtención (~6 commits) [ARRASTRE+DEUDA]

El núcleo de lo que "chirría": nivel/método falsos en 721×6 fichas (C3), obtención oculta (A2/A3), conexiones rotas (A1). Causa raíz en generadores y API servidor, con el gate TG.1 de guardián.

### TD.1 — `extractMoves` consciente de la gen (C3) [ARRASTRE — F3 recortó el modelo pero no esta función]
- **Problema:** `src/lib/api/pokeapi.ts:198-228`: `level` toma el **primer** registro level-up de cualquier version group (gen antigua) con `.find()`, `method` toma el **último** (Gen IX) con `.at(-1)` — en Gen VI un movimiento de nivel 37 aparece como "MT/MO" o con nivel 1. `MovesSection.tsx:159` lo pinta; su filtro de gen (`:93-98`) solo decide disponibilidad, no nivel/método. El bug de "datos falsos" más sistémico: 721 fichas × 6 gens.
- **Cambio:** `extractMoves(pokemon, gen)`: filtrar `version_group_details` a los version groups de la gen activa (mapeo ya existente en `generations.ts`); `level`, `method` **y `pp`** (viven en el mismo registro) salen de un grupo coherente; sin registro en la gen → level/method null (la UI ya agrupa por método y filtra disponibilidad). El server page `pokemon/[slug]/page.tsx` pasa la gen. Ampliar `MoveInfo` (`MovesSection.tsx:11-16`) con `nameEs?`/`pp?` — coordinar con TN.4.
- **Archivos:** `src/lib/api/pokeapi.ts`, `src/app/[locale]/[gen]/pokemon/[slug]/page.tsx`, `src/components/pokemon/MovesSection.tsx`.
- **Skills:** debugging-and-error-recovery, source-driven-development (shape real de PokeAPI `/pokemon`).
- **Esfuerzo:** M · **Riesgo:** medio (721×6 páginas; mitigación: spot-check de 5 Pokémon × 2 gens contra Bulbapedia/Wikidex **antes** de commitear).
- **Criterio de aceptación:** Bulbasaur en `/es/1` muestra niveles/métodos de Rojo/Azul; el mismo en `/es/6` los de X/Y; ningún método de Gen VII+ visible en ninguna gen.
- **Verificación:** spot-check documentado en el commit + tsc/build.

### TD.2 — `move-learners`/`move-data` recortados por version group + campo `generation` (A7) [ARRASTRE — F3 regeneró sin filtro]
- **Problema:** `scripts/generate-move-learners.ts:49-59` recorre TODOS los `version_group_details` (entran movimientos/métodos VII–IX); `:87-91` `minLevel = Math.min` histórico, no de la gen activa. `generate-move-data.ts:95-107` filtra por especie pero no por version group. Resultado: `tera-blast` (IX), `thousand-arrows`, `aurora-veil` (VII) en datasets; la UI (`breeding/moves/page.tsx:71-74`) propone cualquier movimiento con lista egg sin filtro de gen.
- **Cambio:** crear `scripts/lib/scope.ts` compartido (NATIONAL_MAX=721, GEN16_GROUPS, GEN16_VERSIONS — hoy duplicados en varios generadores, p. ej. `generate-item-data.ts:24-35`); filtrar `d.version_group.name ∈ GEN16_GROUPS` en ambos generadores; `minLevel` calculado solo sobre grupos del ámbito; `move-data` emite `generation` ("generation-i"…"generation-vi", campo real de PokeAPI `/move`); regenerar con `npm run data:learners` + `data:moves`; commitear JSON.
- **Archivos:** `scripts/generate-move-learners.ts`, `scripts/generate-move-data.ts`, `scripts/lib/scope.ts` (nuevo), `src/data/move-learners.json`, `src/data/move-data.json`.
- **Skills:** source-driven-development, incremental-implementation.
- **Esfuerzo:** M · **Riesgo:** medio (regeneración larga, R3/R7: cache del script, fuera de pico, no paralelar ambos).
- **Criterio de aceptación:** `grep -c "tera-blast\|aurora-veil\|thousand-arrows" src/data/*.json` = 0; move-data 100% con `generation` ≤ VI y `nameEs`; sección movimientos del gate en verde.
- **Depende de:** TG.1 (check que lo verifica), TG.2 (scripts).

### TD.3 — Sección de obtención siempre visible (A3) [ARRASTRE]
- **Problema:** `PokemonContent.tsx:578` `encounters.length > 0 && ...` oculta TODO el contenedor de obtención (evolution/breeding/transfer/gameNotes que `obtain.ts:236` sí genera con encuentros vacíos). Bulbasaur en X/Y no dice cómo conseguirlo.
- **Cambio:** la puerta pasa a ser solo `obtainMethods` (eliminar `encounters.length > 0`); las secciones internas ya tienen sus propias condiciones.
- **Archivos:** `src/components/pokemon/PokemonContent.tsx`.
- **Skills:** debugging-and-error-recovery.
- **Esfuerzo:** S · **Riesgo:** bajo.
- **Criterio de aceptación:** `/es/6/pokemon/bulbasaur` muestra obtención (transferencia/cría/evolución) sin encuentros salvajes; legendario sin encuentros muestra estado honesto.

### TD.4 — La nota curada no oculta los encuentros (A2) [ARRASTRE — integración F4 de encounter-notes]
- **Problema:** `EncounterSection.tsx:221` `!specialNote && filteredLocations.length > 0` (y el `hr` de `:195`): la nota curada de `encounter-notes.json` (17 especies, sobreescrita en `pokemon/[slug]/page.tsx:212-216`) **borra la tabla de encuentros reales** — desaparece justo donde hay dato bueno.
- **Cambio:** la nota suma, no sustituye: eliminar `!specialNote` de `:221` (la nota ya se renderiza encima, `:207-211`); ajustar la condición del `hr`.
- **Archivos:** `src/components/pokemon/EncounterSection.tsx`.
- **Skills:** debugging-and-error-recovery.
- **Esfuerzo:** S · **Riesgo:** bajo.
- **Criterio de aceptación:** una de las 17 especies con nota muestra nota Y tabla de encuentros completa a la vez.
- **Nota:** TD.3+TD.4 pueden ir en un solo commit ("fix: obtención siempre visible").

### TD.5 — Conexiones validadas + location-names limpio (A1+B11+B12) [ARRASTRE — F4 filtró basura pero no existencia]
- **Problema:** `location-details.json` emite 20 conexiones a slugs inexistentes ("mt.-moon", "diglett's-cave", "victory-road-(hoenn)", "kanto-route-21"…) → 404 seguro al navegar ruta→ruta (`LocationContent.tsx:276-288` las enlaza); `pokeapi.ts:600-606` filtra basura pero no valida existencia; 91 slugs sin `region` caen en "kanto" por defecto (`location-helpers.ts:240`); slugs ruido (B11). Rompe el corazón del playthrough.
- **Cambio:** `generate-location-details.ts`: normalizar slugs (puntos/apóstrofos/paréntesis → slug canónico de PokeAPI) y **validar cada conexión contra location-names (o PokeAPI `/location`) antes de emitirla**; no resoluble → se descarta (nunca un enlace inventado). `generate-location-names.ts`: emitir `region` en el 100% de entradas (inferir de la cadena area→location→region de PokeAPI) y descartar ruido (B11). Regenerar ambos (`data:loc-names`, `data:loc-details`) + `data:images` para entradas nuevas (las existentes se conservan por cache).
- **Archivos:** `scripts/generate-location-details.ts`, `scripts/generate-location-names.ts`, `src/data/location-names.json`, `src/data/location-details.json`, `scripts/lib/scope.ts`.
- **Skills:** debugging-and-error-recovery, source-driven-development.
- **Esfuerzo:** M · **Riesgo:** medio (regeneración + descargas R3/R7; mitigación: caches, script a script).
- **Criterio de aceptación:** gate verde (0 conexiones rotas, 0 slugs sin región); muestreo de 10 conexiones en 3 regiones → todas navegan; `mt-moon` y `digletts-cave` alcanzables desde sus vecinas.
- **Depende de:** TG.1.

### TD.6 — Pre-evolución correcta en cadenas ramificadas (M5) [DEUDA]
- **Problema:** `obtain.ts:150-156` usa `evolutionStages[depth-1][0]` (primer Pokémon de la profundidad anterior): Dustox dice "evoluciona de Silcoon". Afecta a líneas Wurmple, Burmy y Tyrogue.
- **Cambio:** mapa padre real: el servidor ya recorre el árbol de evolución para construir `evolutionStages` — exponer la pre-evolución directa por nodo (arista from→to del árbol) y consumirla en `obtain.ts` en vez del índice por profundidad.
- **Archivos:** `src/lib/api/pokeapi.ts` (getEvolutionChain), `src/lib/obtain.ts`, `src/app/[locale]/[gen]/pokemon/[slug]/page.tsx`.
- **Skills:** debugging-and-error-recovery.
- **Esfuerzo:** S · **Riesgo:** bajo-medio (lógica de cadenas; verificar los 3 casos ramificados).
- **Criterio de aceptación:** Dustox ← Cascoon, Beautifly ← Silcoon, y las 3 ramas de Tyrogue (Hitmonlee/Hitmonchan/Hitmontop) correctas.

### TD.7 — Habilidades en español (M4) [DEUDA]
- **Problema:** `pokemon/[slug]/page.tsx:112-115` guarda solo `ability.name` (slug inglés); PokeAPI `/ability` tiene `names.es` sin usar.
- **Cambio:** resolver en servidor `names[es]` por habilidad (cache TTL — +1 petición cacheada por habilidad) y pasar `{name, nameEs}`; la UI muestra `nameEs` en `/es`.
- **Archivos:** `src/lib/api/pokeapi.ts`, `src/app/[locale]/[gen]/pokemon/[slug]/page.tsx`, `src/components/pokemon/PokemonContent.tsx`.
- **Skills:** source-driven-development.
- **Esfuerzo:** S · **Riesgo:** bajo.
- **Criterio de aceptación:** Pikachu en `/es` muestra "Estática"/"Pararrayos"; `/en` sin cambios.

### TD.8 — Estado de versión y sprites por gen en localizaciones (M8) [DEUDA]
- **Problema:** `LocationContent.tsx:117-118` no invalida `selectedVersion` al cambiar de área → `:320` muestra "No hay encuentros" falso; `:437` usa siempre sprites gen-v (`black-white`) ignorando la gen activa.
- **Cambio:** resetear `selectedVersion` al cambiar de área (o validar que la versión sigue en la lista del área); sprites vía `GEN_SPRITE_KEY` de la gen activa (helper ya existe en `generations.ts`).
- **Archivos:** `src/components/location/LocationContent.tsx`.
- **Skills:** debugging-and-error-recovery.
- **Esfuerzo:** S · **Riesgo:** bajo.
- **Criterio de aceptación:** cambiar entre áreas con listas de versión distintas no muestra vacío falso; área de Gen 3 muestra sprites de Gen 3.

### ✅ Checkpoint D
- [ ] `npm run validate:data` 100% verde (salvo sección ítems, aún inexistente) · spot-check 5 fichas × 2 gens vs Bulbapedia · ~6 commits.
- [ ] **Revisión con el propietario** (JSON regenerados = cambio destructivo de datos).

---

## 7. FASE P — Rendimiento cliente y resiliencia (4 commits) [DEUDA]

### TP.1 — Fin del preload de ~1.930 sprites (C1+B7) [ARRASTRE — previsto en T6.1 de v1, nunca ejecutado]
- **Problema:** `PersistentCollage.tsx:123-136`: efecto en el layout de `[gen]` que, tras 1s, pre-carga TODOS los sprites de las otras 5 gens (~1.930 peticiones a raw.githubusercontent.com) y corre en **todas** las páginas aunque el collage no se renderice (`:138` devuelve null fuera de home); `spriteUrl :19` usa `other/home` para gen 6 en vez de `x-y`; `imgCache :64` sin límite (B7: eslint-disable + flash). Principal causa de la landing no óptima (LCP, ancho de banda, rate-limit de GitHub).
- **Cambio:** eliminar el efecto `:123-136`; precargar solo los ~70 sprites visibles y solo cuando `isHome`, en el cambio de gen (el efecto `:110-121` ya lo hace — conservarlo) y con `requestIdleCallback`; gen 6 → `versions/generation-vi/x-y`; `imgCache` con tope LRU (~300 entradas).
- **Archivos:** `src/components/layout/PersistentCollage.tsx`.
- **Skills:** performance-optimization (measure→fix→verify→guard), improve-animations (crossfade de gen sin flash).
- **Esfuerzo:** S · **Riesgo:** bajo.
- **Criterio de aceptación:** Network tab en `/es/6`: <100 peticiones de sprites en la carga; navegar a `/pokedex` y fichas: 0 peticiones de preload; Lighthouse Performance de `/es/6` antes/después anotado en el commit.
- **Depende de:** nada — **puede adelantarse justo tras Q** (victoria inmediata, top-1 del revisor).

### TP.2 — JSON pesados fuera del bundle cliente (C2 + A7-UI) [DEUDA]
- **Problema:** páginas/componentes `"use client"` importan datasets completos (docs Next 16 §0.3.1: todo import de un módulo cliente va al bundle): `breeding/moves/page.tsx:11-15` (move-learners 2,43MB + move-data + egg-groups + pokemon-search + base-forms ≈ **2,76MB** a la ruta); `MovesSection.tsx:9` (move-data 106KB en **cada** ficha); `PokedexContent.tsx:19` (pokemon-search 204KB); `BreedingContent.tsx:13-15` (~325KB); location-names (74KB) vía `location-helpers` importado por 4 componentes cliente. Además la UI de breeding/moves (`:71-74`) no filtra movimientos por gen.
- **Cambio** (patrón de la docs + plantilla interna `location/[region]/[slug]/page.tsx:54-66`): (1) `breeding/moves` → página **servidor** que resuelve los 5 JSON y pasa props serializables mínimas, con **filtro de gen servidor** (movimientos con `generation` ≤ gen activa — cierra A7-UI) y componente cliente nuevo `MovesBrowser`; (2) ficha: el server page fusiona el subconjunto de move-data (nameEs/type/pp) en la prop `moves` — `MovesSection` deja de importar JSON; (3) `PokedexContent`: `import()` dinámico de fuse-search+pokemon-search al abrir el spotlight (code-splitting sin perder UX); (4) `BreedingContent`: egg-groups+índice resueltos en `breeding/page.tsx` servidor; (5) `location-helpers`: partir en módulo puro (sin JSON, cliente-seguro) y módulo con JSON (servidor) — los nombres ya resueltos viajan como props.
- **Archivos:** `src/app/[locale]/[gen]/breeding/moves/page.tsx` (+ `MovesBrowser.tsx` nuevo), `src/app/[locale]/[gen]/pokemon/[slug]/page.tsx`, `src/components/pokemon/MovesSection.tsx`, `src/components/pokedex/PokedexContent.tsx`, `src/components/search/SpotlightSearch.tsx`, `src/app/[locale]/[gen]/breeding/page.tsx`, `src/components/pokemon/BreedingContent.tsx`, `src/lib/location-helpers.ts` (partición), 4 componentes cliente consumidores.
- **Skills:** performance-optimization, source-driven-development (props serializables, docs citadas §0.3.1).
- **Esfuerzo:** L · **Riesgo:** medio (refactor servidor/cliente por página; mitigación: **una página por commit** + build intermedio + navegación manual).
- **Criterio de aceptación:** salida de `npm run build`: First Load JS de `/breeding/moves` baja de ~2,76MB a <300KB (cifras antes/después en commit); `grep` de `@/data/*.json` en módulos `"use client"` = 0 para JSON >100KB; breeding/moves solo ofrece movimientos de la gen; el spotlight abre sin latencia perceptible.
- **Depende de:** TD.2 (campo `generation` para el filtro servidor).

### TP.3 — Grid de Pokédex sin remontar 721 nodos por tecla (B8) [DEUDA]
- **Problema:** `PokedexContent.tsx:245` `gridKey` incluye `searchQuery` → cada tecla del filtro remonta hasta 721 `motion.div`; `:85-87` efecto sin efecto.
- **Cambio:** `gridKey` solo con dimensiones que cambian la estructura (gen/vista/filtros no-texto); el filtrado anima con `AnimatePresence`/`layout` sobre los ítems existentes; borrar el efecto muerto.
- **Archivos:** `src/components/pokedex/PokedexContent.tsx`.
- **Skills:** improve-animations, performance-optimization.
- **Esfuerzo:** S · **Riesgo:** bajo.
- **Criterio de aceptación:** teclear en el filtro de `/es/6/pokedex`: sin long tasks >200ms por tecla (Performance tab); el grid no parpadea; INP <200ms.

### TP.4 — Error upstream ≠ 404 + TTL con tope (M1) [DEUDA]
- **Problema:** los catch de `pokeapi.ts` devuelven `null`/`[]` ante fallo de red/429/5xx → las páginas lo convierten en `notFound()` (`pokemon/[slug]/page.tsx:59-61`, `location/[region]/[slug]/page.tsx:42`): un corte de PokeAPI se parece a "no existe". `ttl-cache.ts:18-34`: `Map` sin eviction (las entradas caducadas no se borran nunca) → crecimiento no acotado.
- **Cambio** (docs §0.3.2): distinguir en el fetch: HTTP 404 → `null` (→ `notFound()`, legítimo); red/5xx/429 → **throw** `UpstreamError` con contexto (qué se pedía) → lo captura el `error.tsx` existente (F2), que en Next 16 recibe `{ error, unstable_retry }` → mensaje i18n "Fallo al contactar con PokeAPI" + botón reintentar. `ttl-cache`: borrar entradas caducadas en cada `set` + tope ~5000 (LRU simple por orden de inserción). Los fallos no se cachean (ya es el caso — conservar).
- **Archivos:** `src/lib/api/pokeapi.ts`, `src/lib/api/ttl-cache.ts`, `src/app/[locale]/[gen]/pokemon/[slug]/page.tsx`, `src/app/[locale]/[gen]/location/[region]/[slug]/page.tsx`, `src/app/[locale]/error.tsx`.
- **Skills:** debugging-and-error-recovery, source-driven-development.
- **Esfuerzo:** M · **Riesgo:** medio (cambia la semántica de error de todas las páginas; probar ambos caminos).
- **Criterio de aceptación:** slug inexistente → 404; red apagada + caché fría → boundary de error con reintento (no 404); `console.error` con contexto en el servidor; sesión larga con navegación no hace crecer RSS sin límite (comprobación manual).

### ✅ Checkpoint P
- [ ] Cifras de First Load JS antes/después por ruta + Lighthouse `/es/6` registrados (commit o `docs/plans/perf-log.md`) · 4 commits.

---

## 8. FASE F5 — Contenido nuevo: ítems · movimientos · spin-offs (5 commits) [F5 aprobado]

### TN.1 — Pipeline de ítems: endurecer + primera ejecución (C4+B14) [F5 en curso]
- **Problema:** `scripts/generate-item-data.ts` existe pero **nunca se ejecutó** (no hay `src/data/item-data.json`, ni `public/items`, ni `.item-cache.json`); el gate no sabe de ítems. Debilidades del script (B14): `item-data.json` solo se escribe al final (`:158` — interrupción = trabajo perdido, aunque el cache `:133` sí es incremental); precio `Math.max` cross-gen sin documentar (`:108`); fallback ES→inglés silencioso (`:100-102`) sin marcar; asume versiones `colosseum`/`xd` en PokeAPI (`:34-35`) sin verificar; `sprite` siempre emite `/items/slug.png` (`:111`) aunque la descarga falle después (`:163-172`) → JSON apuntando a archivos inexistentes.
- **Cambio:** (1) verificar contra PokeAPI que `colosseum`/`xd` aparecen en `game_indices` (p. ej. `/item/poke-ball`) — si no, ajustar el filtro (source-driven); (2) escritura incremental de OUT (cada ~200 ítems); (3) `sprite` solo si la descarga se confirma, si no `null` (la UI ya prevé fallback, `:173`); (4) `nameEs === nameEn` → marcar `esFallback: true` (la UI muestra el nombre EN sin disfrazarlo); (5) precio: mantener `max` documentado en el tipo como "precio orientativo (máx. entre versiones)" o precio por gen si resulta trivial — decidir en ejecución, nunca inventar; (6) `npm run data:items`; (7) sección ítems del gate en verde; (8) commit de `item-data.json` + `public/items/**` + script.
- **Archivos:** `scripts/generate-item-data.ts`, `src/data/item-data.json` (nuevo), `public/items/**` (nuevo).
- **Skills:** source-driven-development, api-and-interface-design (contrato `ItemData` ya esbozado), incremental-implementation.
- **Esfuerzo:** M · **Riesgo:** medio (2400 ítems × fetch: R3/R7 — `.item-cache.json` lo hace idempotente; fuera de pico; R11 mitigado por el cambio 2).
- **Criterio de aceptación:** `item-data.json` con los ítems Gen I–VI, 100% `nameEn`, `nameEs` con flag cuando sea fallback; sprites en disco o `null`; gate verde; spot-check de 5 ítems contra Bulbapedia (Poké Ball, Superpoción, MT01, Master Ball, Baya Lum).
- **Depende de:** TG.1 (sección ítems), TG.2 (`data:items`).

### TN.2 — Páginas `/items` + primer consumidor de item-labels [F5] (v1 T5.1)
- **Problema:** no existe ninguna ruta de ítems (ausencia confirmada por el propietario); `src/lib/item-labels.ts` huérfano (0 consumidores); sin claves `items` en `es.json`/`en.json`.
- **Cambio:** (1) `[locale]/[gen]/items/page.tsx`: página **servidor** que resuelve `item-data` (filtro por categorías útiles para playthrough: balls, curación, machines, bayas, key-items, equipables — categorías REALES de PokeAPI, verificar nombres exactos) y pasa props a un cliente con filtros + búsqueda (patrón TP.2; si el JSON resultante < ~300KB es aceptable un `import()` dinámico cliente como en PokedexContent); (2) `items/[slug]/page.tsx` servidor: nameEs/nameEn, categoría, precio (etiqueta honesta), flavor, versiones por gen con `gameLabel()`, `machines` (MT → enlace a `/moves/[slug]` cuando TN.4 exista), sprite local `/items/*.png` con `<img>` (el proyecto no usa next/image; no añadir remotePatterns); (3) Header: nav item "header.items" + claves i18n es/en; (4) `item-labels.ts` consume `gameLabel`/`categoryLabel`; **deduplicar** `GAMES_BY_GEN` (`:85-92`) contra `generations.ts:139-146` — una sola fuente; (5) ficha Pokémon: enlazar MT/MO y piedras evolutivas a `/items/[slug]` cuando item-data lo permita (vía `machines` y categoría real — nunca inventar la relación).
- **Archivos:** 3-4 nuevos bajo `src/app/[locale]/[gen]/items/`, `src/lib/item-labels.ts`, `src/lib/generations.ts`, `Header.tsx`, `es.json`/`en.json`, `src/components/pokemon/MovesSection.tsx` (enlaces).
- **Skills:** frontend-ui-engineering, design-taste-frontend (consistencia con el sistema existente — dial "redesign-preserve", no inventar lenguaje visual), api-and-interface-design.
- **Esfuerzo:** L · **Riesgo:** bajo-medio (superficie nueva sin regresiones; vigilar serialización de props).
- **Criterio de aceptación:** `/es/6/items` lista con sprite, nombre ES y filtro por categoría; el detalle muestra disponibilidad por juego real; Header navega; 0 campos inventados; `item-labels` con ≥1 consumidor.
- **Depende de:** TN.1; patrón TP.2.

### TN.3 — Spin-offs visibles: Orre + bloque en ficha (A6) [F5 en curso]
- **Problema:** `src/data/spinoff-data.json` curado (Colosseum, XD, Battle Revolution; `sources` por entrada) con **0 consumidores**: `grep "spinoff"` = 0 en `src/`; `location/page.tsx:31` excluye `["hisui","orre"]`; `VERSION_GAME_LABEL` (`item-labels.ts:72-83`) sin `colosseum`/`xd`/`battle-revolution` → `gameLabel` devuelve el slug crudo. El deseo explícito del propietario es hoy 10KB invisibles.
- **Cambio:** (1) `location/page.tsx`: excluir solo "hisui" — Orre aparece en el índice de localizaciones alimentado por `spinoff-data.json` (página servidor: resumen es/en, juegos con plataforma/año/mecánicas, localizaciones por `kind`, `notableShadow` → enlaces a fichas, **sources citadas visiblemente**); (2) bloque spin-off en ficha: `pokemon/[slug]/page.tsx` (servidor) busca la especie en `notableShadow` por juego → prop; `EncounterSection` (o sección dedicada) renderiza "Spin-offs: Colosseum — Pokémon Sombra (Miror B.)" etc.; (3) `VERSION_GAME_LABEL` += colosseum/xd/battle-revolution; (4) Battle Revolution: declaración explícita "sin datos de encuentros (almacenamiento y minijuegos)" — nunca inventar; (5) sección spinoffs del gate en verde. (6) En el checkpoint, confirmar con el propietario que "el de la Wii" = Battle Revolution (los datos curados ya lo asumen; si no, se ajusta el JSON con sus fuentes).
- **Archivos:** `src/app/[locale]/[gen]/location/page.tsx` (+ RegionsIndex/RegionContent si filtran), componente nuevo de detalle Orre/spin-off, `src/app/[locale]/[gen]/pokemon/[slug]/page.tsx`, `src/components/pokemon/EncounterSection.tsx`, `src/lib/item-labels.ts`, `es.json`/`en.json`.
- **Skills:** frontend-ui-engineering, source-driven-development (las sources ya viven en el JSON).
- **Esfuerzo:** M · **Riesgo:** bajo (los datos existen; UI aditiva).
- **Criterio de aceptación:** Orre navegable desde `/es/6/location` con sus juegos y sources citadas; la ficha de Espeon muestra el bloque de Colosseum ("inicial"); BR sin datos inventados; `grep "spinoff" src/` > 0.
- **Depende de:** TG.1 (sección spinoffs).

### TN.4 — `/moves`: índice + detalle + consumo de nameEs (M3) [F5] (v1 T5.2)
- **Problema:** no hay índice de movimientos (hueco vs Bulbapedia/Wikidex); `nameEs` calculado al 100% en `move-data.json` y **sin usar**: `MovesSection.tsx:169` pinta el slug inglés; `MoveInfo :11-16` ni declara `nameEs`/`pp`; breeding/moves usa slugs.
- **Cambio:** (1) `[locale]/[gen]/moves/page.tsx`: servidor resuelve move-data (filtro `generation` ≤ gen, campo de TD.2) → cliente con filtros tipo/categoría/gen + búsqueda por nameEs; (2) `moves/[slug]/page.tsx`: detalle servidor (tipo, categoría, potencia, precisión, pp si existe, generación) + Pokémon que lo aprenden (**solo las listas de ese movimiento** desde move-learners — subconjunto pequeño como prop, nunca los 2,43MB); (3) `MovesSection`: pinta `nameEs` (locale es) y `pp` declarados en `MoveInfo`; (4) `MovesBrowser` (TP.2) y breeding/moves usan `nameEs`; (5) enlaces: movimientos de la ficha → `/moves/[slug]`; (6) Header nav "header.moves" + i18n.
- **Archivos:** 2-3 nuevos bajo `src/app/[locale]/[gen]/moves/`, `src/components/pokemon/MovesSection.tsx`, componente de breeding/moves, `Header.tsx`, `es.json`/`en.json`.
- **Skills:** frontend-ui-engineering, code-simplification.
- **Esfuerzo:** M · **Riesgo:** bajo (los datos existen; patrón TP.2).
- **Criterio de aceptación:** `/es/6/moves` lista SOLO movimientos Gen I–VI con nombre en español y filtros operativos; el detalle de "lanzallamas" muestra quiénes lo aprenden (subconjunto por método); los movimientos de una ficha enlazan y muestran `nameEs`.
- **Depende de:** TD.2 (`generation`), TP.2 (patrón).

### TN.5 — Búsqueda multi-índice + cría filtrada por gen (M7+M16) [DEUDA+F5]
- **Problema:** `fuse-search.ts:5-14` solo indexa Pokémon (3 claves) — no cubrirá ítems/movimientos; `BreedingContent.tsx:54-59` lista el grupo huevo con las 721 especies sin filtro `getPokemonGen <= gen`; `:15` importa move-data (106KB) sin usar.
- **Cambio:** fuse-search multi-índice (Pokémon + ítems + movimientos, con los índices ya existentes tras TN.1/TN.4), resultados tipados `{type: "pokemon"|"item"|"move"}` y secciones en `SpotlightSearch`; `BreedingContent`: filtro de gen en la lista + eliminar el import sin uso.
- **Archivos:** `src/lib/fuse-search.ts`, `src/components/search/SpotlightSearch.tsx`, `src/components/pokemon/BreedingContent.tsx`.
- **Skills:** frontend-ui-engineering, code-simplification.
- **Esfuerzo:** M · **Riesgo:** bajo.
- **Criterio de aceptación:** buscar "poción"/"lanzallamas"/"pikachu" en el spotlight devuelve los 3 tipos con secciones; `/es/3/breeding/monster` no lista especies de Gen IV+.
- **Depende de:** TN.1, TN.4, TP.2 (import dinámico de índices).

### ✅ Checkpoint F5
- [ ] `/items`, `/moves` y Orre navegables · `validate:data` verde con ítems+spinoffs · build/lint/tsc verdes · 5 commits.
- [ ] **Revisión con el propietario:** contenidos curados de spin-offs + confirmación "el de la Wii" = Battle Revolution.

---

## 9. FASE F6 — UX, landing, a11y, i18n, animación (8 commits) [F6 aprobado + DEUDA]

### T6.A — Esquema de capturas por juego + botones de tarjeta (A5+A4+B9) [DEUDA] — antesala de T6.B y F7
- **Problema:** `useCaughtPokemon.ts:5` clave global única `pokewiki-caught` (sin dimensión juego/gen) → `PokedexContent.tsx:266-279` muestra `caught.size` global sobre la lista filtrada de la gen ("312 / 151"); `:32` escribe `localStorage` **dentro del updater** de `setState` (doble escritura en StrictMode); `:24-35` sin protección de cuota; sin sync entre pestañas (B9); sin reset/export. A4: `PokedexContent.tsx:455` botón (marcar capturado) **contiene** botón `:472` (navegar a la ficha) — anidamiento inválido; `:508-530` sin `aria-pressed`/`role="switch"`.
- **Cambio:** (1) esquema por dimensión: `pokewiki-caught:v1:<gameKey>` (gameKey = juego activo del selector de versión, fallback clave de gen); migración **no destructiva** de la clave global antigua (leer una vez → ofrecer importar al juego activo → conservarla como legacy sin borrar); (2) `setItem` fuera del updater + try/catch de cuota con `console.warn`; (3) sync entre pestañas con evento `storage`; (4) reset + export/import JSON (base de F7); (5) contador = |caught ∩ filteredList|; (6) A4: reestructurar la tarjeta a `article` con `Link` a la ficha + botón de captura **hermano** con `aria-pressed` (o `role="switch"`) y label accesible ("Marcar Pikachu como capturado").
- **Archivos:** `src/hooks/useCaughtPokemon.ts`, `src/components/pokedex/PokedexContent.tsx`.
- **Skills:** frontend-ui-engineering, web-design-guidelines (a11y), incremental-implementation.
- **Esfuerzo:** M · **Riesgo:** medio (datos de usuario existentes: migración con backup, nunca borrado; probar en StrictMode).
- **Criterio de aceptación:** marcar capturados en `/es/6` con juego X: contador ≤ 721 y coherente; cambiar a gen 3 muestra otro contador; sin doble escritura en consola; DOM: 0 botones anidados; `aria-pressed` cambia al pulsar; cerrar/reabrir pestaña conserva; export descarga JSON válido; importar en otra pestaña sincroniza.

### T6.B — Landing = panel de playthrough (v1 T6.1) [F5-F6]
- **Problema:** `src/app/[locale]/[gen]/page.tsx` es una página cliente de 12 líneas (h1+p); el propietario: "la landing no es la más óptima".
- **Cambio:** página **servidor** con islas cliente: panel de la gen activa (progreso de capturas con el esquema de T6.A, % de dex de la gen), accesos rápidos a TODAS las secciones (Pokédex, Localizaciones, Ítems, Movimientos, Cría, Spin-offs), y `PersistentCollage` como fondo solo en home (ya acotado por TP.1). Dirección estética: design-taste-frontend dial **"redesign-preserve"** (VARIANCE=match, MOTION=match+1, DENSITY=match) — al propietario le gusta lo que tiene; mejorar jerarquía/densidad, no reinventar; sin datos inventados ni números fake.
- **Archivos:** `src/app/[locale]/[gen]/page.tsx` (+ islas cliente nuevas), `PersistentCollage.tsx` (ajustes), `es.json`/`en.json`.
- **Skills:** design-taste-frontend, frontend-ui-engineering, performance-optimization.
- **Esfuerzo:** M · **Riesgo:** bajo.
- **Criterio de aceptación:** Lighthouse `/es/6` ≥ baseline de P (cifras en commit); la landing muestra progreso real de capturas y accesos a las 6 secciones; <100 peticiones de sprites en carga.
- **Depende de:** TP.1, T6.A, F5 (secciones que enlazar).

### T6.C — i18n completo (A8, v1 T6.2) [DEUDA]
- **Problema:** 58 ocurrencias `locale === "es" ?` en 13 archivos (EncounterSection:162-269, breeding/moves ≈16 sitios, RegionContent, RegionsIndex, LocationContent, PokedexContent, PokemonContent:348,540,553, Header:157…); `obtain.ts:215-217` genera español hardcodeado **en servidor** ("Recibir como regalo…") visible en `/en`; catálogo OK (119 claves es/en) — falta uso.
- **Cambio:** migrar todos los ternarios a `useTranslations`/`getTranslations` (servidor: `obtain.ts` y page.tsx) con claves nuevas es/en; metadata traducida; eliminar imports de i18n sin uso que queden.
- **Archivos:** los 13 componentes/lib + `es.json`/`en.json` + `src/lib/obtain.ts`.
- **Skills:** code-simplification, incremental-implementation.
- **Esfuerzo:** M · **Riesgo:** bajo (mecánico pero extenso; un commit por grupo de archivos).
- **Criterio de aceptación:** `grep -rn 'locale === "es"' src/` = 0 (salvo utilidades legítimas); recorrido manual por 8 páginas en `/en` sin cadenas en español.
- **Depende de:** D y F5 terminados (EncounterSection/obtain/Header en flujo) — hacerlo antes genera conflictos.

### T6.D — lang correcto, tema sin flash, Header accesible (M9+M12, v1 T6.3) [DEUDA]
- **Problema:** `<html lang="es">` fijo en root layout + parche cliente (`HtmlLangSetter`) → lang erróneo en `/en`; `ThemeProvider` lee localStorage en el initializer → flash (docs §0.3.3: script inline + `suppressHydrationWarning`); `Header.tsx:47-63` abre el buscador con **cualquier tecla imprimible** + preventDefault (lo correcto: "/" y/o Ctrl+K); dropdowns sin `aria-expanded`/Escape/gestión de foco; `NAV_ITEMS :14-18` sin Ítems/Movimientos/Spin-offs; `:157` hardcodeado.
- **Cambio:** `lang` servidor desde `[locale]/layout` (borrar `HtmlLangSetter`); tema unificado en un único script inline (`theme-script.tsx` ya existe — una sola fuente con `ThemeProvider`) + `suppressHydrationWarning` en `<html>`; Header: atajo solo "/" y Ctrl/Cmd+K ignorando inputs enfocados; dropdowns con `aria-expanded`/`aria-haspopup`, cierre con Escape y foco gestionado; `NAV_ITEMS` con las secciones nuevas + labels i18n (coordinar con T6.C).
- **Archivos:** `src/app/layout.tsx`, `src/app/[locale]/layout.tsx`, `HtmlLangSetter.tsx` (borrar), `theme-script.tsx`, `ThemeProvider.tsx`, `Header.tsx`, `es.json`/`en.json`.
- **Skills:** web-design-guidelines, source-driven-development (docs locales citadas §0.3.3).
- **Esfuerzo:** M · **Riesgo:** bajo-medio (tema/hidratación; probar recarga en oscuro sin flash).
- **Criterio de aceptación:** view-source de `/en` → `lang="en"`; recarga en dark sin flash; escribir en un input no abre el buscador; "/" y Ctrl+K sí; Escape cierra dropdowns; nav con las 6 secciones.
- **Depende de:** F5 (nav items existen).

### T6.E — reduced-motion + auditoría de animación (M13, v1 T6.4) [DEUDA]
- **Problema:** 0 soporte de `prefers-reduced-motion` en todo el sitio (`animations.ts` 8 variantes, 721 nodos motion en PokedexContent, collage, reveals) — requisito WCAG 2.3.3 y de la v1 T6.4, nunca ejecutado.
- **Cambio:** (1) base global: `useReducedMotion` (framer-motion 12, ya instalado — **no migrar a `motion`** sin pedirlo) en los consumidores de las variantes de `animations.ts` → degradar a estático (`initial={false}`); CSS: bloque `@media (prefers-reduced-motion: reduce)` que desactiva transiciones/animaciones de tailwind/tw-animate-css; (2) auditoría **improve-animations** (esfuerzo `standard`) sobre componentes de alta frecuencia (Header/spotlight, tarjetas de Pokédex, transiciones de ficha, collage) → hallazgos en tabla + planes `plans/NNN-*.md` autocontenidos según la skill; ejecutar los 3-5 de mayor leverage. Reglas: solo animar transform/opacity, nada de `window.addEventListener("scroll")`, nada de animación en acciones de teclado.
- **Archivos:** `src/lib/animations.ts`, componentes con motion (PokedexContent, PersistentCollage, PokemonContent, EncounterSection…), `globals.css`, `plans/` (nuevo).
- **Skills:** improve-animations (flujo completo), performance-optimization.
- **Esfuerzo:** M · **Riesgo:** bajo.
- **Criterio de aceptación:** con reduced-motion activado (OS o DevTools): Pokédex y landing estáticas sin reveals; `grep "useReducedMotion\|prefers-reduced-motion" src/` > 0; informe de auditoría + planes ejecutados en `plans/`.
- **Depende de:** TP.1, TP.3 (no re-animar dos veces collage/grid).

### T6.F — Deduplicación de etiquetas y mapas (M15 resto) [DEUDA]
- **Problema:** mapa de métodos de encuentro ×3 (`pokeapi.ts:557-574`, `obtain.ts:33-50`, `LocationContent.tsx:48-65`); `EGG_GROUP_LABELS` ×3 (`PokemonContent:40-56`, `EncounterSection:13-29`, `BreedingContent:23-39`); `item-labels.ts:85-92` duplica `generations.ts:139-146`; `PokemonContent.tsx:65-67` entradas Gen VII-IX residuales; `pokemon/[slug]/page.tsx:177-178` claves i18n inexistentes.
- **Cambio:** módulo único cliente-seguro `src/lib/labels.ts` (o extender existente) con `ENCOUNTER_METHODS` y `EGG_GROUP_LABELS`; fuente única de `GAMES_BY_GEN`; eliminar restos VII-IX; arreglar/quitar claves inexistentes.
- **Archivos:** los citados.
- **Skills:** code-simplification (preservar comportamiento exacto).
- **Esfuerzo:** M · **Riesgo:** bajo (refactor puro; tsc de guardián).
- **Criterio de aceptación:** `grep -c "EGG_GROUP_LABELS = " src/` = 1; sin cambio de comportamiento (navegación por breeding/ficha/localizaciones idéntica).

### T6.G — Pase visual final (v1 T6.6) [F5-F6]
- **Problema:** "visualmente no me parece la más óptima" (propietario), sin detalle específico.
- **Cambio:** auditoría **web-design-guidelines** (fetch de las guías antes, según skill) sobre las 6 vistas (landing, Pokédex, ficha, localizaciones, ítems, movimientos): contraste WCAG AA, estados vacío/carga/error consistentes (esqueletos con la forma final, nunca spinner genérico), jerarquía tipográfica, consistencia de radios/sombras, dark mode completo. Corregir en rebanadas pequeñas.
- **Archivos:** transversal (componentes de las 6 vistas).
- **Skills:** web-design-guidelines, design-taste-frontend, frontend-design.
- **Esfuerzo:** M · **Riesgo:** bajo.
- **Criterio de aceptación:** checklist de la auditoría resuelto o con excepciones justificadas; 6 vistas × 2 temas revisadas.

### T6.H — Cobertura de fotos de localizaciones (M2) — OPCIONAL [ARRASTRE]
- **Problema:** ~56% sin imagen: 225 slugs de `location-names` sin entrada en `location-details` + 191 con `image:null` (~415/738 páginas con placeholder honesto). 0 rutas rotas (garantizado por F4+TG.1). `"maps"` vacío en las 514 → bloque de mapas muerto (`LocationContent.tsx:242-264`).
- **Cambio:** (1) eliminar el bloque muerto de mapas (o alimentarlo SOLO si existe fuente real licenciada — nunca inventar); (2) intento de mejora de cobertura: re-ejecutar `data:images` con Referer de Fandom (nota F4) sobre los slugs pendientes; fuentes adicionales solo con licencia compatible y entrada en ATTRIBUTION.md (TQ.3). Sin fuente → el placeholder honesto se queda (ya es correcto).
- **Archivos:** `src/components/location/LocationContent.tsx`, `scripts/download-location-images.ts`.
- **Skills:** performance-optimization (imágenes), source-driven-development (licencias).
- **Esfuerzo:** L · **Riesgo:** medio (R2 licencias, R3 rate limits). **OPCIONAL:** no bloquea ningún checkpoint ni F7.
- **Criterio de aceptación:** bloque de mapas muerto fuera; cifra de cobertura antes/después en el commit o "sin fuentes licenciadas disponibles" documentado.

### ✅ Checkpoint F6
- [ ] Lighthouse `/es/6` antes/después documentado · i18n completo (grep = 0) · a11y (botones, lang, reduced-motion, atajos) · capturas por juego · 8 commits.
- [ ] **Revisión final con el propietario.**

**Estado de ejecución F6 (2026-10-14, commit `7a190bd`):**
- ✅ **T6.A** capturas: buckets `pokewiki-caught:v2:<gen>` (por **generación**, no por juego — desviación documentada; un playthrough ≈ una era y la UI ya filtra por gen), migración legacy no destructiva, persistencia fuera del updater, sync entre pestañas, `exportAllCaught/importAllCaught` (base F7). A5: contador = capturas **visibles** (verificado 2/151 Kanto con ids fuera de gen excluidos). A4: tarjetas sin `button` anidado, toggle con `aria-pressed`.
- ✅ **T6.B** landing SSR de playthrough: región por gen, tagline, isla de progreso de captura (verificado 3/721), 6 accesos directos.
- ✅ **T6.D** (parcial): spotlight solo `/` y Ctrl/Cmd+K (verificado: "a" ya no secuestra), Escape cierra dropdowns, `aria-expanded/haspopup`, `<html lang={locale}>` nativo (HtmlLangSetter borrado), SpotlightSearch dynamic-import (saca el índice de búsqueda del chunk base). ⏳ pendiente: ThemeToggle setState-in-effect.
- ✅ **T6.E** reduced-motion: `MotionConfig reducedMotion="user"` + `@media (prefers-reduced-motion)` global.
- ✅ **M7** grupos huevo filtrados por gen (monster: 19 en gen I vs 160 en gen VI) + sprites gen6 en spotlight.
- ⏳ **Diferidos (deuda consciente, no bloquean):** T6.C i18n completo (58 ternarios `locale === "es"` → mensajes), T6.F dedupe de mapas de etiquetas, T6.G pase visual, TN.5 multi-índice objetos/movimientos en spotlight (requiere índice slim precomputado), P.2b extraer move-learners del chunk de `/breeding/moves`, Lighthouse.
- Gate `validate:data` verde; build verde; runtime 0 errores de consola.

**Ronda extra post-F6 (2026-10-14) — TN.5 + P.2b: ✅ EJECUTADAS**
- **TN.5**: `spotlight-index.json` (138 KB, offline desde datasets, `npm run data:spotlight`) + `searchSpotlight(q, gen)` en fuse-search. El spotlight `/` busca ahora **Pokémon + objetos + movimientos** por secciones, filtrado por gen, con navegación a la ficha del objeto y a `/moves?q=<slug>`. Gate cubre el índice (sección 8). Verificado: "caramelo" → Caramelo Raro → `/es/6/items/rare-candy`; "llamarada" → `/es/6/moves?q=fire-blast` filtrado.
- **P.2b**: `/breeding/moves` ya NO importa `move-learners.json` (2.43 MB) ni move-data en cliente: página servidor + componente `EggMoveChain` que pide la rebanada visible a `/api/move-chain` (cálculo servidor, mismo gate de datos). HTML de la página: 35 KB; cadena verificada end-to-end (Gastly+Anulación → 7 padres, 0 errores consola).

---

## 10. FASE F7 — Logros retro / retro-achievements (FUTURO, no planificado en detalle)

Opcional/futuro según el propietario. Semilla actualizada:
- **Base lista tras T6.A:** esquema de capturas por juego + export/import JSON + sync entre pestañas — este es el motivo por el que T6.A es antesala obligatoria.
- Cuando se aborde: catálogo de logros por juego Gen I–VI (completar dex real del juego, capturas específicas, gimnasios si hay datos con fuente), apoyo en `capture_rate` (visible desde F4) y datos de spin-offs (TN.3). Decidir persistencia (solo local vs. export ya existe).

---

## 11. Fuera de alcance explícito

- **Gens 7–9:** eliminadas en F3; el gate TG.1 impide regresiones.
- **Páginas índice /types, /abilities, /natures, líderes, stats:** TD.7 arregla los nombres de habilidades en la ficha; las páginas índice quedan para una siguiente ronda (el patrón TN.2/TN.4 las hace baratas).
- **Migrar framer-motion → paquete `motion`, añadir GSAP o cualquier dependencia nueva:** no sin pedirlo (regla global).
- **Tests automatizados (Vitest/Playwright):** P4 resuelto — `validate:data` es el gate de datos; UI se verifica con lint/tsc/build + muestreo manual. Añadir suite sigue siendo candidata a fase propia si el propietario lo pide.
- **`generateStaticParams`:** desviación F2 documentada y mantenida.
- **sitemap/robots/SEO avanzado:** wiki de uso personal.

---

## 12. Riesgos globales y mitigaciones

| # | Riesgo | Impacto | Mitigación |
|---|---|---|---|
| R2 | Licencias de imágenes/textos de terceros (M14, T6.H) | Medio | ATTRIBUTION.md (TQ.3); uso personal; no añadir fuentes sin licencia compatible |
| R3/R7 | Rate limits de PokeAPI en regeneraciones (TD.2, TD.5, TN.1) | Medio | Caches por script (`.item-cache`, caches de learners); un script cada vez; fuera de pico; JSON commiteados (no se regeneran en build) |
| R4 | Datos curados de spin-offs con errores (TN.3) | Medio | `sources` por entrada (ya existen); gate cruza con pokemon-search; revisión del propietario en checkpoint F5 |
| R8 | Migración de capturas existentes del usuario (T6.A) | Medio | No destructiva: leer legacy + backup + importar al juego activo; probar en StrictMode |
| R9 | Refactor servidor/cliente rompe interactividad (TP.2) | Medio | Una página por commit; build intermedio; navegación manual por ruta; props serializables (docs §0.3.1) |
| R10 | TD.1 (extractMoves) altera 721×6 fichas | Medio | Spot-check 5×2 contra Bulbapedia antes de commitear; el filtro de disponibilidad de la UI ya existe y no cambia |
| R11 | Regeneración larga interrumpida (TN.1) | Bajo | Escritura incremental de OUT (cambio 2 de TN.1) + caches idempotentes |

(R1, R5, R6 de la v1: cerrados — build verde, `'use cache'` descartado con criterio documentado, next-intl+proxy funcionando.)

## 13. Preguntas abiertas

Ninguna nueva: **P1** (cookie última gen) ✓ F2 · **P2** (deshabilitar gens) eliminado ✓ F3 · **P3** (cmdk) → TQ.1 · **P4** (tests) → `validate:data` como gate.
Única confirmación pendiente, en el checkpoint F5: **"el de la Wii" = Battle Revolution** (los datos curados ya lo asumen; si el propietario se refería a otro, se ajusta `spinoff-data.json` con sus fuentes).

---

## 14. Tabla resumen

| Fase | Contenido [etiqueta] | Tareas | Esfuerzo total | Commits que debe producir |
|---|---|---|---|---|
| **Q** | Quick wins mecánicos: commit del WIP, dead code+cmdk (P3), cosmética (B1-B4, M6), README+ATTRIBUTION (B5, B6, M14) [DEUDA/ARRASTRE] | 4 (4×S) | **S** | 4: `wip(f5): material en curso verificado` · `chore: dead code + cmdk (P3, M10, M15-parcial, B13)` · `fix: cosmética de datos y UI (B1, B2, B3, M6, B4)` · `docs: README, ATTRIBUTION, plan v2 (B5, B6, M14)` |
| **G** | Gate de datos vigía + npm scripts (M11) [DEUDA] | 2 (1×M, 1×S) | **M** | 2: `feat(data): extender gate validate-data (nace rojo = evidencia A1/A7)` · `build: npm scripts data:* para los 12 generadores` |
| **D** | Datos fiables II: movimientos (C3, A7) y obtención (A1, A2, A3, M4, M5, M8) [ARRASTRE+DEUDA] | 8 (3×M, 5×S) | **L** | ~6: `fix(moves): extractMoves por gen (C3)` · `fix(data): move-learners/move-data Gen I-VI + generation (A7)` · `fix(pokemon): obtención siempre visible (A2, A3)` · `fix(data): conexiones validadas + regiones (A1, B11, B12)` · `fix(evolution): pre-evolución ramificada (M5)` · `fix(ui): habilidades ES + estado de versión/sprites (M4, M8)` → **validate:data verde** |
| **P** | Rendimiento cliente y resiliencia (C1, C2, M1, B7, B8) [DEUDA] | 4 (1×L, 1×M, 2×S) | **L** | 4: `perf(collage): fin del preload de ~1930 sprites (C1, B7)` · `perf(bundle): JSON pesados al servidor (C2, A7-UI)` · `perf(pokedex): gridKey sin remount por tecla (B8)` · `fix(resiliencia): error upstream ≠ 404 + TTL LRU (M1)` |
| **F5** | Contenido nuevo: ítems (C4), spin-offs (A6), /moves (M3), búsqueda+cría (M7, M16) [F5 aprobado + en curso] | 5 (1×L, 4×M) | **L-XL** | 5: `feat(items): pipeline endurecido + item-data.json (C4, B14)` · `feat(items): páginas /items + nav + item-labels` · `feat(spinoffs): Orre + bloque en ficha (A6)` · `feat(moves): índice + detalle + nameEs (M3)` · `feat(search): multi-índice + cría por gen (M7, M16)` |
| **F6** | Capturas por juego (A5, A4, B9), landing (T6.1 v1), i18n (A8), lang/tema/Header (M9, M12), reduced-motion (M13), dedupe (M15), pase visual, fotos (M2, opcional) [F6 aprobado+DEUDA] | 8 (7×M, 1×L opcional) | **L** | 8: uno por tarea (T6.A … T6.H) |
| **F7** | Logros retro | — | No planificado | — (depende de T6.A) |

**Estimación global:** ~31 tareas · 2 L + 1 L-opcional, ~16 M, ~13 S. Orden estricto Q→G→D→P→F5→F6 con revisiones del propietario en los checkpoints D (datos regenerados), F5 (contenido curado) y F6 (final). TP.1 adelantable tras Q.

---

## 15. Mapa hallazgo → tarea (cobertura completa de la revisión)

| Hallazgo | Tarea | | Hallazgo | Tarea | | Hallazgo | Tarea |
|---|---|---|---|---|---|---|---|
| C1 | TP.1 | | A1 | TD.5 | | M9 | T6.D |
| C2 | TP.2 | | A2 | TD.4 | | M10 | TQ.1 |
| C3 | TD.1 | | A3 | TD.3 | | M11 | TG.1 |
| C4 | TN.1+TN.2 | | A4 | T6.A | | M12 | T6.D |
| A5 | T6.A | | A6 | TN.3 | | M13 | T6.E |
| A7 | TD.2 (+TP.2 UI, TN.4) | | A8 | T6.C | | M14 | TQ.3 |
| M1 | TP.4 | | B1 | TQ.2 | | M15 | TQ.1+T6.F |
| M2 | T6.H (opcional) | | B2 | TQ.2 | | M16 | TN.5 |
| M3 | TN.4 | | B3 | TQ.2 | | B9 | T6.A |
| M4 | TD.7 | | B4 | TQ.1+TQ.2 | | B11, B12 | TD.5 (+TG.1) |
| M5 | TD.6 | | B5 | esta v2 | | B14 | TN.1 |
| M6 | TQ.2 | | B6 | TQ.3 | | B7 | TP.1 |
| M7 | TN.5 | | B8 | TP.3 | | B10 | ✓ sin acción |
| M8 | TD.8 | | B13 | TQ.1 | | | |

**Verificación estándar de cada tarea (definición de "hecho"):** `npm run lint` ✓ · `npx tsc --noEmit` ✓ · `npm run build` ✓ · `npm run validate:data` ✓ (desde G) · criterio de aceptación específico ✓ · commit atómico con cifras antes/después si es de rendimiento ✓.
