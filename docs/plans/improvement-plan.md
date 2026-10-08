# Plan de mejora — Pokewiki (Gen I–VI)

> **Fecha:** 2026-10-07 · **Autor:** improvement-planner (subagente) · **Estado:** PENDIENTE DE APROBACIÓN
> **Proyecto:** `C:\Users\Ivan\pokewiki` · **Stack verificado:** Next.js 16.2.7 (App Router) + React 19.2.4 + TS5 + Tailwind 4 + shadcn/@base-ui + next-intl 4 (es/en) + framer-motion 12 + fuse.js + pokedex-promise-v2 + cmdk (sin usar)
> **Skills cargadas para este plan:** planning-and-task-breakdown, incremental-implementation, deprecation-and-migration, source-driven-development, design-taste-frontend, improve-animations, performance-optimization

---

## 1. Resumen y objetivos

Wiki Pokémon personal para trackear playthroughs de **Gen I–VI** (incluidos spin-offs: Colosseum, XD y Battle Revolution). La revisión detectó 4 problemas sistémicos, confirmados por verificación directa sobre el código:

1. **Fugas servidor→cliente que rompen build/páginas** (`src/lib/api/pokeapi.ts:1-14` importa `Pokedex` y `unstable_cache` a nivel de módulo y componentes `"use client"` importan helpers de ese módulo; `useState` dentro de `.map()` en `LocationContent.tsx:394`).
2. **Contaminación de gens 7–9** en código y datos, cuando el usuario solo juega hasta Gen 6.
3. **Datos falsos/inventados** (notas de intercambio para Colosseum/XD en `obtain.ts:232-251`) y **rutas sin fotos** (hotlinks remotos en `location-details.json`, `public/` casi vacío).
4. **Huecos de wiki** (no existe página de Ítems ni de movimientos/tipos) **y de UX** (landing vacía con preload de ~1000 sprites, sin error boundaries, redirecciones forzadas a Gen 9).

**Prioridad fijada por el propietario (en su propio orden):**
(a) datos fiables / obtención de datos → (b) recorte a Gen I–VI → (c) páginas que faltan (Ítems primero) + spin-offs → (d) pulida visual/landing/UX → (e) logros retro (**futuro, fuera de este plan**).

### Convenciones de Next 16 (verificadas contra documentación oficial)

`node_modules/` **no está instalado** en el repo, por lo que las guías de `node_modules/next/dist/docs/` no se pudieron leer directamente; se verificó contra la documentación oficial de Next.js v16.2.x vía context7:

- **`middleware.ts` está deprecado → `proxy.ts`.** Renombrar archivo y export (`export default function proxy` / `export function proxy`). Existe codemod oficial: `npx @next/codemod@latest middleware-to-proxy .`
  Fuente: `https://github.com/vercel/next.js/blob/v16.2.9/docs/01-app/02-guides/upgrading/version-16.mdx` y `.../upgrading/codemods.mdx`
- **`unstable_cache` está reemplazado por la directiva `'use cache'` + `cacheLife()`** (importadas las funciones de configuración de `next/cache`; el flag `cacheComponents` en `next.config.ts` habilita el modelo completo de Cache Components).
  Fuente: `https://github.com/vercel/next.js/blob/v16.2.9/docs/01-app/01-getting-started/08-caching.mdx` y `.../03-api-reference/04-functions/unstable_cache.mdx` ("This API has been replaced by `use cache` in Next.js 16")
- ⚠️ **Obligatorio (AGENTS.md del proyecto):** antes de escribir código que toque Next, el ejecutor debe re-leer la guía correspondiente en `node_modules/next/dist/docs/` (disponible tras la Fase 0) y confirmar estas convenciones para 16.2.7. **NUNCA editar código de memoria sobre APIs de Next.**

### Metodología

- **incremental-implementation:** cada tarea es una rebanada vertical que deja el sistema compilando (`npm run lint` + `npx tsc --noEmit` + `npm run build` verdes al final de cada tarea). Un commit por tarea.
- **planning-and-task-breakdown:** cada tarea tiene criterio de aceptación verificable; checkpoints entre fases.
- **deprecation-and-migration:** para `middleware→proxy` y `unstable_cache→use cache` (construir el reemplazo, migrar, eliminar el viejo en el mismo PR).
- **Regla de alcance:** nada de "ya que estoy aquí" — si una tarea revela otro problema, se anota, no se arregla.

### Checkpoint F2: APROBADO (2026-10-07, cadena F2→F4 autorizada por el propietario)

Desviaciones documentadas durante la ejecución:
1. **proxy.ts en `src/`** — con `app/` bajo `src/`, Next 16.2.7 solo detecta
   `src/proxy.ts` (en la raíz del proyecto no se detecta; el `middleware.ts`
   legacy sí).
2. **`use cache` descartado → TTL cache propio** (`src/lib/api/ttl-cache.ts`,
   mismo TTL 2h que `revalidate: 7200` + dedupe concurrente). `cacheComponents`
   implicaría Suspense en toda la app (riesgo R5) sin beneficio para uso local.
3. **`generateStaticParams` NO se añade** (T3.4): con datos vía fetch por
   petición, prerenderizar ~721 fichas × 2 locales alargaría el build y lo haría
   dependiente de red. El TTL cache ya resuelve el coste en local.
4. **Cookie "última gen" (P1) se escribe desde el proxy**, no desde render
   (Next prohíbe `cookies().set` en render).

### Checkpoint F3: EJECUTADO (2026-10-08) — commit 3605e4a

- GENERATIONS=[1..6] y TODO el modelo recortado; dropdown I-VI; validación de
  ruta con 404 para `/es/7+`.
- **Hallazgo importante**: los 9 datasets se regeneraron y revelaron que el
  índice viejo tenía **702 en vez de 721 especies** (19 con slug de forma —
  Deoxys, Basculin, Aegislash, Wormadam… — fallaban en silencio por 404 en
  `pokemon-species/{forma}`). Corregido: `generate-search-index` ahora resuelve
  pokemon→species y `getPokemonSpeciesByName`, y la ficha usa
  `getPokemonBundle` (tolera ambos slugs). Ahora 721/721 exactas.
- game-obtainable incluye **x-y y omega-ruby-alpha-sapphire** (A8): toggle
  Obtenibles funcional en Gen VI.
- `location-names.json` regenerado desde PokeAPI con campo `region` (647/738):
  `resolveLocationUrl` desambigua rutas por la región de la gen activa
  (kalos-route-2 en Gen VI) y slugs sin prefijo (santalune-forest→kalos).
- Validación de datos como script reproducible: `npm run validate:data` (OK).
- Desviación: NO se añadió `generateStaticParams` (fetch por petición + TTL;
  prerenderizar 721 fichas alargaría el build y lo acoplaría a la red).

### Checkpoint F4: EJECUTADO (2026-10-08) — commits de090a3 (+ imágenes)

- A1/T4.1: eliminadas las notas sintéticas; juegos sin datos → estado honesto
  `obtain.noEncounterData` (es+en). Colosseum/XD fuera de GEN_ALL_GAMES.
- M5: `capture_rate` visible en la ficha (ratio N/255, ej. Bulbasaur 45/255).
- B1: dedupe de dexes en `/pokedex`. B2: badge de tipo con `TYPE_COLORS`.
- M2: detalle de localización usa `getLocationDetails` (conexiones basura y
  entidades HTML filtradas/decodificadas también en el propio JSON).
- A2: `scripts/download-location-images.ts` (`npm run data:images`) descarga
  las imágenes a `public/locations/` y reescribe el JSON a rutas locales; lo que
  falla (Fandom 403 sin navegador-referer, rotos) queda null → placeholder
  "Sin imagen" en la UI. Nota de ejecución: Fandom requiere Referer de
  es.pokemon.fandom.com (los reintentos con ese header recuperan más imágenes).
- Incidente menor durante la fase: un `.Replace()` de PowerShell sobre
  location-helpers.ts corrompió acentos (doble-codificación); reparado
  byte-reversible y verificado (tsc + validate + runtime).



1. **`proxy.ts` debe vivir en `src/proxy.ts`**, no en la raíz. Con `app/` dentro
   de `src/`, Next 16.2.7 solo detecta el proxy en el directorio hermano de
   `app/` (verificado: con `proxy.ts` en raíz el resumen del build no mostraba
   `ƒ Proxy` y `middleware-manifest.json` salía vacío).
2. **`'use cache'` → descartado; TTL cache propio** (`src/lib/api/ttl-cache.ts`,
   mismo TTL 2h + dedupe de peticiones concurrentes). Habilitar
   `cacheComponents` obligaría a reestructurar toda la app con Suspense (R5) sin
   beneficio real para una wiki personal servida en local.
3. **`generateStaticParams` NO se añade** (T3.4): con fetch por petición,
   prerenderizar ~721 fichas × 2 locales alargaría el build y lo acoplaría a la
   red. El TTL cache cubre el caso local.
4. **Cookie "última gen" (P1) se escribe desde el proxy** — Next prohíbe
   `cookies().set()` durante render.

### Grafo de dependencias

```
F0 (línea base)
 └─→ F1 (críticos de build/runtime: C1, C2, A3)
      └─→ F2 (migración Next 16 + defaults: A5, A4, A6-parcial, M8)
           └─→ F3 (recorte Gen I–VI: A7, A8, M3, B7 + regenerar JSON)
                └─→ F4 (datos fiables: A1, A2, M1, M2, M5, B1, B2)
                     └─→ F5 (páginas nuevas: Ítems, movimientos, spin-offs)
                          └─→ F6 (UX/landing/visual/i18n/a11y/animación)
                               └─→ F7 (logros retro — FUTURO, no planificado aquí)
```

F2 y F3 son parcialmente paralelizables (F3 no depende del caché de F2), pero comparten `pokeapi.ts` y `generations.ts`; se recomienda secuencial para evitar conflictos.

---

## FASE 0 — Línea base (DEBE · bloquea todo)

El revisor no pudo ejecutar nada porque falta `node_modules/`. Sin línea base no se puede distinguir "lo rompí yo" de "ya estaba roto".

### T0.1 — Instalar dependencias y capturar el estado actual
- **Problema:** `node_modules/` ausente; se desconoce si `next build` pasa hoy (sospecha: NO, por C1).
- **Cambio:** `npm install` (usar el `package-lock.json` existente, Node ≥ 20). Ejecutar y **guardar la salida** de: `npm run lint`, `npx tsc --noEmit`, `npm run build`. Crear tag/rama git `baseline-pre-mejoras` antes de tocar nada.
- **Archivos:** ninguno (solo comandos). Leer `node_modules/next/dist/docs/` (guías de `proxy`, caching/`use cache`, App Router) y anotar diferencias con lo citado en este plan.
- **Skills:** source-driven-development, debugging-and-error-recovery.
- **Esfuerzo:** S · **Riesgo:** bajo (salvo que el build falle por C1 → queda documentado como "roto de partida", no se arregla aquí).
- **Criterio de aceptación:** existe un registro escrito (p. ej. `docs/plans/baseline.md` o en el commit) con el resultado exacto de los 3 comandos; las docs de Next 16 locales están leídas.
- **Bloquea a:** todas las fases.

### ✅ Checkpoint F0
- [ ] `npm install` OK · salida de lint/tsc/build registrada · docs de Next leídas.

---

## FASE 1 — Críticos que rompen build y render (DEBE · prioridad absoluta)

Sin esto, nada más se puede verificar. Son los hallazgos C1, C2 y A3 del revisor, confirmados textualmente en el código.

### T1.1 — Extraer helpers puros de localización fuera del módulo servidor (C1)
- **Problema:** `src/lib/api/pokeapi.ts:1-4` ejecuta `new Pokedex()` y `unstable_cache(...)` a nivel de módulo; componentes `"use client"` importan funciones de valor de ese archivo → `next/cache` y `pokedex-promise-v2` entran en el grafo cliente: `EncounterSection.tsx:9` (`resolveLocationUrl`), `EvolutionChain.tsx:9`, `location/RegionsIndex.tsx:7` (`getLocationGen`), `location/RegionContent.tsx:9-13` (`categorizeLocation`, `getLocationSpanishName`, `getLocationGen`), `location/LocationContent.tsx:9-14` (`getLocationEnglishName`, `getLocationSpanishName`, `categorizeLocation`, `LOCATION_CATEGORY_LABELS`).
- **Cambio:** crear `src/lib/location-helpers.ts` **sin ninguna dependencia de servidor** (solo tipos + JSON de `src/data/` con `import` estático, nunca `require`) y mover allí todos los helpers puros. Los componentes cliente importan SOLO de `location-helpers.ts`. `pokeapi.ts` queda como módulo estrictamente servidor (añadir `import "server-only"` si la dep está disponible, o comentario + convención).
- **Archivos:** `src/lib/api/pokeapi.ts`, `src/lib/location-helpers.ts` (nuevo), los 5 componentes cliente listados.
- **Skills:** debugging-and-error-recovery, incremental-implementation.
- **Esfuerzo:** M · **Riesgo:** medio (mover código entre módulos; mitigación: cambio mecánico, build tras cada archivo migrado).
- **Criterio de aceptación:** `npm run build` pasa (o mejora respecto a la línea base); `grep -r "from \"@/lib/api/pokeapi\"" src/components/` devuelve 0 resultados en componentes `"use client"`; las páginas `/es/6/location/kanto` y un detalle de ruta renderizan con sus enlaces y nombres ES correctos.
- **Verificación:** `npm run build` + `npx tsc --noEmit` + navegación manual por localizaciones.
- **Bloquea a:** T1.3, T2.2 (ambas tocan `pokeapi.ts`).

### T1.2 — Arreglar `useState` dentro de `.map()` (C2)
- **Problema:** `src/components/location/LocationContent.tsx:394`: hook dentro del callback de `encountersByMethod.map(...)` → viola Rules of Hooks; crashea ("Rendered more hooks than during the previous render") al cambiar de área o versión.
- **Cambio:** subir a UN único `useState<Record<string, boolean>>` declarado en el componente padre, con clave por `group.method` (el código ya usa `groupKey = group.method`, solo hay que mover la declaración del hook fuera del map, ~línea 380).
- **Archivos:** `src/components/location/LocationContent.tsx`.
- **Skills:** debugging-and-error-recovery.
- **Esfuerzo:** S · **Riesgo:** bajo.
- **Criterio de aceptación:** cambiar de versión/área en una página de localización con varios métodos de encuentro no produce error de React; expandir/colapsar un grupo no resetea los demás.
- **Verificación:** `npm run lint` (regla react-hooks limpia) + prueba manual en `/es/3/location/hoenn/<ruta>`.

### T1.3 — Eliminar `require()` de JSON en código cliente/servidor (A3)
- **Problema:** `LocationContent.tsx:24` usa `require("@/data/pokemon-search.json")` en `"use client"`; `pokeapi.ts:398-404, 723-727` usa `require(...)` de `location-names.json`. En ESM/navegador `require` no existe → el try/catch devuelve `{}` en silencio → `idFromSlug` null (tabla de encuentros sin sprites, `LocationContent.tsx:443-466`) y `areaNameToLocationSlug` (`pokeapi.ts:743-757`) no resuelve → enlaces de localización rotos.
- **Cambio:** sustituir por `import` estático ES (`import pokemonSearch from "@/data/pokemon-search.json"`), que Next/turbopack empaqueta correctamente en ambos entornos. Quitar los try/catch que enmascaraban el fallo.
- **Archivos:** `src/components/location/LocationContent.tsx`, `src/lib/api/pokeapi.ts`.
- **Skills:** debugging-and-error-recovery, source-driven-development.
- **Esfuerzo:** S · **Riesgo:** bajo (los JSON ya existen; vigilar tamaño del bundle cliente de `pokemon-search.json` — si pesa >100 KB, mover la resolución id↔slug al servidor y pasarla como prop).
- **Criterio de aceptación:** la tabla de encuentros de una ruta muestra sprites; los enlaces "ver localización" de la sección de encuentros navegan a una página existente (no 404); ningún `require(` queda en `src/`.
- **Verificación:** `npx tsc --noEmit`, `npm run build`, comprobación manual de una ruta de Gen 3.

### ✅ Checkpoint F1
- [ ] `npm run lint` + `npx tsc --noEmit` + `npm run build` verdes.
- [ ] Flujo clave manual: home → Pokédex → ficha Pokémon → encuentros → localización → detalle de ruta, sin errores de consola.
- [ ] **Revisión con el propietario antes de continuar.**

---

## FASE 2 — Migración a convenciones de Next 16 + resiliencia (DEBE)

### T2.1 — `middleware.ts` → `proxy.ts` (A5)
- **Problema:** `middleware.ts:1` usa `createMiddleware` de next-intl sobre la convención deprecada en Next 16.
- **Cambio:** ejecutar `npx @next/codemod@latest middleware-to-proxy .` (codemod oficial) o renombrar manualmente `middleware.ts` → `proxy.ts` ajustando el export. Verificar en `node_modules/next/dist/docs/` la forma soportada de integrar next-intl 4 con `proxy.ts` (next-intl puede requerir `export default` adaptado; comprobar su doc oficial — source-driven-development).
- **Archivos:** `middleware.ts` → `proxy.ts`, posiblemente `src/i18n/routing.ts`.
- **Skills:** deprecation-and-migration, source-driven-development.
- **Esfuerzo:** S · **Riesgo:** medio (i18n routing; mitigación: probar `/`, `/es`, `/en` y un deep-link con y sin prefijo de locale).
- **Criterio de aceptación:** el i18n sigue redirigiendo correctamente (`/` → locale por defecto), no queda `middleware.ts`, el build no emite warning de convención deprecada.
- **Verificación:** `npm run build` + pruebas de navegación de locales.

### T2.2 — `unstable_cache` → `'use cache'` + trazabilidad de errores (A4)
- **Problema:** 10 usos de `unstable_cache` en `pokeapi.ts` (líneas 10, 28, 46, 300, 334, 443, 465, 500, 519, 567) con `{ revalidate: 7200 }` sin tags; los try/catch devuelven `null`/`[]` en silencio (`pokeapi.ts:17-22, 34-40`…) → datos "que fallan sin avisar", parte del "chirrido" de obtención de datos que reporta el usuario.
- **Cambio:** reescribir las funciones de fetch con la directiva `'use cache'` + `cacheLife` según la guía de caching de Next 16 (leer antes `node_modules/next/dist/docs/`; decidir si se activa `cacheComponents` en `next.config.ts`). Añadir `cacheTag` donde haya invalidación futura. En los catch: log con `console.error` (contexto: qué se pedía) y devolver `null` tipado — nunca tragar el error en silencio.
- **Archivos:** `src/lib/api/pokeapi.ts`, `next.config.ts`.
- **Skills:** deprecation-and-migration, source-driven-development, debugging-and-error-recovery.
- **Esfuerzo:** M · **Riesgo:** medio (semántica de caché distinta; mitigación: migrar función a función con build intermedio, comparar renders antes/después en 3 fichas de Pokémon).
- **Criterio de aceptación:** `grep -c unstable_cache src/` = 0; el build pasa; una petición fallida a PokeAPI produce un log visible en el servidor; las páginas siguen renderizando con datos cacheados en la segunda visita.
- **Depende de:** T1.1, T1.3 (mismo archivo).

### T2.3 — Error boundaries, not-found y metadata base (M8, parcial)
- **Problema:** cero `error.tsx` / `not-found.tsx` / `global-error.tsx` en todo el App Router → cualquier fallo de PokeAPI o ruta inexistente revienta la página en blanco.
- **Cambio:** añadir `src/app/[locale]/error.tsx`, `src/app/[locale]/not-found.tsx` y `src/app/global-error.tsx` (client components mínimos, con estilo consistente y mensaje en ambos idiomas vía next-intl). No añadir aún `generateStaticParams`/`sitemap` (ver T3.4 y fuera-de-alcance).
- **Archivos:** 3 archivos nuevos bajo `src/app/`.
- **Skills:** frontend-ui-engineering, incremental-implementation.
- **Esfuerzo:** S · **Riesgo:** bajo.
- **Criterio de aceptación:** visitar `/es/9/pokemon/no-existe` muestra el not-found con navegación de vuelta; forzar un error (p. ej. desconectar red + caché fría) muestra el boundary, no una página en blanco.

### T2.4 — Defaults y redirecciones: fuera Gen 9 (A6, primera parte)
- **Problema:** `src/app/[locale]/page.tsx:9` redirige a `/9`; `src/app/[locale]/pokemon/[slug]/page.tsx:9` a `/9/pokemon/...`; defaults `= 9` en `Header.tsx:28`, `SpotlightSearch.tsx:36`, `EncounterSection.tsx:63,159,169`, `EvolutionChain.tsx:19,141`, `BreedingContent.tsx:49`, `breeding/page.tsx:33`, `breeding/moves/page.tsx:42`. El usuario juega hasta Gen 6.
- **Cambio:** crear una constante única `DEFAULT_GEN` (valor **6**, o mejor: "última gen seleccionada por el usuario en localStorage con fallback 6") en `src/lib/generations.ts` y usarla en todos los sitios anteriores. Validar `[gen]` ∈ 1..6 en los layouts/páginas (fuera de rango → not-found o redirect a DEFAULT_GEN).
- **Archivos:** los 9 archivos citados + `src/lib/generations.ts`.
- **Skills:** code-simplification, incremental-implementation.
- **Esfuerzo:** S · **Riesgo:** bajo.
- **Criterio de aceptación:** entrar en `/es` aterriza en `/es/6`; ningún default `= 9` queda en el código; `/es/9/...` responde redirect/not-found coherente (la eliminación completa de rutas 7-9 llega en F3).
- **Nota:** la decisión "gen 6 fija vs. recordar última selección" es **pregunta abierta P1** — por defecto se implementa "recordar última selección con fallback 6".

### ✅ Checkpoint F2
- [ ] Build/lint/tsc verdes · i18n OK · error boundaries visibles · `/es` → `/es/6`.

---

## FASE 3 — Recorte a Gen I–VI (DEBE · intención (b) del usuario)

### T3.1 — Recortar el modelo de generaciones en código (A7)
- **Problema:** `src/lib/generations.ts:53` `GENERATIONS=[1..9]`, `:56-102` gradientes/etiquetas hasta IX; `GEN_ALL_GAMES`/`VERSION_GEN`/`GEN_SPRITE_KEY` con entradas 7–9; `src/lib/pokedex-data.ts:7-24` dexes Alola/Galar/Paldea y `NATIONAL_MAX:47-48`; `src/lib/pokemon-types.ts:20,42` tipo `stellar`; dropdown `[1..9]` en `Header.tsx:119`.
- **Cambio:** limitar `GENERATIONS` a `[1..6]`, `NATIONAL_MAX` a 721, eliminar gradientes/etiquetas/dexes/keys 7–9 y el tipo `stellar` (no existe en Gen 1–6), dropdown del Header con `[1..6]`. Añadir `GEN_GAMES[6]` (x/y/omega-ruby/alpha-sapphire) — esto además resuelve **M6** (Gen 6 sin selector de sprites por juego, `generations.ts:204-229`, `PokemonContent.tsx:172-175`, `PokedexContent.tsx:152`).
- **Archivos:** `src/lib/generations.ts`, `src/lib/pokedex-data.ts`, `src/lib/pokemon-types.ts`, `src/components/layout/Header.tsx`, `src/components/pokemon/PokemonContent.tsx`, `src/components/pokedex/PokedexContent.tsx`.
- **Skills:** code-simplification, incremental-implementation.
- **Esfuerzo:** M · **Riesgo:** medio (muchos consumidores de estas constantes; mitigación: `npx tsc --noEmit` tras cada archivo — los tipos destaparán usos restantes).
- **Criterio de aceptación:** `grep -rn "\b[789]\b" src/lib/generations.ts` sin referencias a gens 7-9; el selector del Header solo ofrece I–VI; una ficha en `/es/6/pokemon/...` muestra selector de sprites por juego X/Y/OR/AS.
- **Bloquea a:** T3.2, T3.3, T5.x.

### T3.2 — Regenerar TODOS los datasets acotados a id ≤ 721 (A7 datos)
- **Problema:** todos los `src/data/*.json` indexan hasta id 1025+ y formas de gens 7-9 (poltchageist, wo-chien, appletun en egg-groups/move-learners); el buscador indexa 1302 especies.
- **Cambio:** parametrizar los 11 scripts de `scripts/generate-*.ts` con un `NATIONAL_MAX = 721` compartido (importar de un módulo común, no duplicar la constante) y regenerar: `pokemon-search.json`, `move-learners.json`, `move-data.json`, `egg-groups.json`, `game-obtainable.json`, `species-base-form.json`, `encounter-notes.json`, `location-names.json`, `location-details.json`. Commit de los JSON regenerados.
- **Archivos:** `scripts/generate-*.ts` (11) + `src/data/*.json` (9).
- **Skills:** incremental-implementation, source-driven-development.
- **Esfuerzo:** M · **Riesgo:** medio (los scripts pegan contra PokeAPI: rate limits y tiempo; mitigación: ejecutar script a script con validación de salida — tamaño, id máximo, muestreo manual — y commit por dataset).
- **Criterio de aceptación:** ningún JSON contiene id > 721 ni slugs de especies gens 7-9 (script de verificación ad-hoc o `grep` de nombres sonda: `poltchageist`, `wo-chien`, `miraidon`); el buscador (`SpotlightSearch`) no devuelve resultados de gens 7-9 (resuelve también **B7**).
- **Depende de:** T3.1.

### T3.3 — Extender el filtro "obtenibles" a Gen 6 (A8)
- **Problema:** `scripts/generate-obtainable.ts:29-31` solo calcula hasta gen 5; `:33-48` `GAME_VERSIONS` sin x/y/oras; `:50-56` `GAME_GEN` sin gen 6; `[gen]/pokedex/page.tsx:74-77` corta claves 1–5 → el toggle "Obtenibles" NO aparece en Gen 6, la gen que el usuario está jugando.
- **Cambio:** añadir versiones y mapeo de gen 6 al script, regenerar `game-obtainable.json` (ya parametrizado por T3.2) y quitar el corte 1–5 en la página de Pokédex.
- **Archivos:** `scripts/generate-obtainable.ts`, `src/data/game-obtainable.json`, `src/app/[locale]/[gen]/pokedex/page.tsx`.
- **Skills:** debugging-and-error-recovery, incremental-implementation.
- **Esfuerzo:** S · **Riesgo:** bajo.
- **Criterio de aceptación:** en `/es/6/pokedex` aparece el toggle "Obtenibles" y filtra correctamente (verificar con 3 Pokémon conocidos: uno capturable en X, uno solo por transferencia, uno de evento).
- **Depende de:** T3.1, T3.2.

### T3.4 — Arreglar o eliminar el estado de "gens deshabilitadas" (M3) + `generateStaticParams`
- **Problema:** `src/lib/gen-store.ts` es un mutable global no reactivo; `Header.tsx:33` lo lee una vez; `PokemonContent.tsx:162-167` lo actualiza sin efecto visible; `GenContext.tsx`/`useSelectedGen()` es contexto muerto; `GenProvider` en `[gen]/layout.tsx:20` nunca recibe `disabledGens`.
- **Cambio (decisión propuesta):** **eliminar** el sistema de gens deshabilitadas (dead code + UX confusa): borrar `gen-store.ts`, `GenContext.tsx`, el provider de `[gen]/layout.tsx` y las lecturas/escrituras asociadas. La "restricción" real ya la da el recorte a 1–6 (T3.1/T2.4). Alternativamente, si el usuario quiere la feature, rehacerla con el contexto existente consumido de verdad — **pregunta abierta P2**; por defecto: eliminar (deprecation-and-migration: sin consumidores → se quita). Aprovechar para añadir `generateStaticParams` de `[gen]` (1..6) y `[locale]` (es/en) en los layouts correspondientes, reduciendo SSR por petición.
- **Archivos:** `src/lib/gen-store.ts` (borrar), `src/components/context/GenContext.tsx` (borrar), `src/app/[locale]/[gen]/layout.tsx`, `src/components/layout/Header.tsx`, `src/components/pokemon/PokemonContent.tsx`.
- **Skills:** deprecation-and-migration, code-simplification.
- **Esfuerzo:** S · **Riesgo:** bajo.
- **Criterio de aceptación:** `grep -rn "gen-store\|GenContext" src/` = 0; build con rutas `[gen]` pre-renderizadas (salida de `next build` muestra los 6×2 params estáticos).
- **Depende de:** T3.1.

### ✅ Checkpoint F3
- [ ] Solo gens 1–6 navegables en toda la UI · "Obtenibles" funciona en Gen 6 · build/lint/tsc verdes · datasets regenerados commiteados.
- [ ] **Revisión con el propietario** (el recorte es destructivo en datos: confirmar antes de seguir).

---

## FASE 4 — Datos fiables: obtención, notas, imágenes y nombres (DEBE · intención (a), la que más "chirría")

### T4.1 — Eliminar las notas falsas de intercambio/transferencia (A1)
- **Problema:** `src/lib/obtain.ts:232-251` inventa notas "intercambia desde X / transfiere de Gen N" para todo juego de `GEN_ALL_GAMES[selectedGen]` sin encuentros en PokeAPI — incluidos `colosseum` y `xd` (`generations.ts:169`), que **no tienen Pokémon salvajes** (se purifican). Consejo erróneo visible para el usuario.
- **Cambio:** eliminar el generador de notas sintéticas. Regla nueva: si un juego no tiene datos de encuentros, mostrar un estado explícito y honesto — "Sin datos de encuentros en PokeAPI" — o, para spin-offs, un texto curado (ver T5.3). Las notas reales ya existentes en `encounter-notes.json` se conservan.
- **Archivos:** `src/lib/obtain.ts`, `src/components/pokemon/EncounterSection.tsx` (render del estado vacío).
- **Skills:** debugging-and-error-recovery, source-driven-development (contrastar 3-4 casos contra PokeAPI/Bulbapedia antes de fijar la regla).
- **Esfuerzo:** S · **Riesgo:** bajo.
- **Criterio de aceptación:** ninguna ficha muestra notas de trade/transfer generadas sintéticamente; los juegos sin datos muestran el estado honesto; verificado en un Pokémon de Colosseum/XD y uno de gen 6 con transferencia.
- **Bloquea a:** T5.3 (los textos curados de spin-off reemplazan a estos).

### T4.2 — Imágenes de localización: de hotlinks remotos a assets locales (A2)
- **Problema:** `location-details.json` guarda URLs de Serebii/Bulbapedia/Fandom (p. ej. líneas 5, 20, 1425-1430) sin descargar; `public/` casi vacío; `<img>` crudo en todo el proyecto (nunca `next/image`); `remotePatterns` de `next.config.ts:8-14` es config muerta. **Causa directa de "muchas rutas no tienen fotos"** y riesgo de pudrición de enlaces + problema de licencias por hotlinking.
- **Cambio:** (1) Auditar `scripts/generate-fandom-images.ts` y `generate-all-images.ts` (ya existen) y completarlos para **descargar** las imágenes a `public/locations/…` durante la generación, con fallback declarado cuando la licencia/origen no lo permita. (2) Sustituir `<img>` por `next/image` con `width/height` (o `fill` + contenedor) en las vistas de localización; configurar `remotePatterns` solo si queda algún origen remoto legítimo (sprites de PokeAPI en raw.githubusercontent.com). (3) Para rutas sin imagen: placeholder digno (patrón SVG del terreno/categoría), no hueco roto.
- **Archivos:** `scripts/generate-fandom-images.ts`, `scripts/generate-all-images.ts`, `scripts/generate-location-details.ts`, `src/data/location-details.json`, componentes de localización (`LocationContent.tsx`, `RegionContent.tsx`, `[slug]/page.tsx`), `next.config.ts`.
- **Skills:** performance-optimization (imágenes/LCP), source-driven-development, frontend-ui-engineering.
- **Esfuerzo:** L · **Riesgo:** medio-alto (volumen de descargas, licencias de imágenes de terceros — **ver riesgo R2**; mitigación: descargar solo orígenes con licencia permisiva/uso personal, documentar atribución, y el placeholder cubre el resto).
- **Criterio de aceptación:** ninguna URL de Serebii/Bulbapedia/Fandom queda en `location-details.json`; las imágenes de ruta sirven desde `/locations/...` vía `next/image`; ≥ X% (medir y fijar en la tarea) de rutas de Gen 1–6 con foto o placeholder explícito; Lighthouse de una página de ruta no regresa.
- **Depende de:** F3 (datasets ya acotados a 1–6: menos descargas).

### T4.3 — Unificar nombres ES y limpiar datos de localizaciones (M1 + M2)
- **Problema:** dos fuentes contradictorias de nombres ES: `scripts/generate-location-names.ts:8-79` vs `scripts/generate-encounter-notes.ts:12-79` (`littleroot` "Pueblo Raíz" vs "Villa Raíz", `ever-grande`, `verdanturf`, `fortree` difieren); duplicados que rompen la búsqueda inversa (`opelucid-city`/`humilau-city` → ambas "Ciudad Marga", líneas 170/175; colisión "Pueblo Arena"). Además `location-details.json` trae basura (`{"direction":"south","name":"Location","slug":"region"}`, líneas 1438-1442) y slugs con entidades HTML (`diglett&#39;s-cave`, línea 1496); la página de detalle `[gen]/location/[region]/[slug]/page.tsx:51` lee el JSON crudo saltándose el filtro existente en `pokeapi.ts:733-735` → enlaces a `/location/kanto/region` (404).
- **Cambio:** (1) Una única fuente de verdad de nombres ES: un mapa compartido (o la API oficial de PokeAPI `names[es]` como primaria y el mapa manual solo como override documentado, contrastado con Wikidex). Regenerar ambos datasets con ella. (2) Sanear `generate-location-details.ts`: filtrar conexiones `slug==="region"`/`name==="Location"`, decodificar entidades HTML de slugs, y hacer que la página de detalle use el helper filtrado (T1.1) en vez del JSON crudo. (3) Para colisiones legítimas de nombre ES (dos ciudades = "Ciudad Marga"), la búsqueda inversa debe ir por slug, no por nombre.
- **Archivos:** `scripts/generate-location-names.ts`, `scripts/generate-encounter-notes.ts`, `scripts/generate-location-details.ts`, `src/data/location-names.json`, `src/data/location-details.json`, `src/app/[locale]/[gen]/location/[region]/[slug]/page.tsx`, `src/lib/location-helpers.ts`, `src/lib/api/pokeapi.ts` (`areaNameToLocationSlug`).
- **Skills:** debugging-and-error-recovery, code-simplification, source-driven-development.
- **Esfuerzo:** M · **Riesgo:** medio (datos; mitigación: script de validación que liste duplicados/entidades HTML/slugs inválidos y se ejecuta al final de la generación).
- **Criterio de aceptación:** 0 discrepancias de nombre ES entre `location-names.json` y `encounter-notes.json`; 0 conexiones con `slug:"region"`; 0 entidades HTML en slugs; ningún enlace de "conexiones" da 404 (muestrear 10 rutas de Kanto/Hoenn/Sinnoh).
- **Depende de:** T1.1 (helpers), T3.2 (regeneración).

### T4.4 — Aprovechar `capture_rate` + arreglos menores de datos (M5, B1, B2, B8)
- **Problema:** `[gen]/pokemon/[slug]/page.tsx:190` calcula `capture_rate` y lo descarta (útil para wiki y logros retro); `pokedex/page.tsx:28-33` calcula `filtered` con dedupe pero usa `pokedexNames` → peticiones duplicadas; `breeding/moves/page.tsx:241` usa el nombre del tipo como `className` de Tailwind → badge roto; `pokeapi.ts:112` `baseExp` nullable sin manejar y casts `locale as "es"|"en"` sin validar.
- **Cambio:** mostrar `capture_rate` en la ficha (sección de datos base, con su % de probabilidad o etiqueta cualitativa); usar `filtered` en la página de Pokédex; badge de movimiento con `TYPE_COLORS[type]`; tipado estricto de locale (helper `asLocale()` que valida y cae a "es").
- **Archivos:** `src/app/[locale]/[gen]/pokemon/[slug]/page.tsx`, `src/app/[locale]/[gen]/pokedex/page.tsx`, `src/app/[locale]/[gen]/breeding/moves/page.tsx`, `src/lib/api/pokeapi.ts`, `src/components/pokemon/PokemonContent.tsx`.
- **Skills:** code-simplification, frontend-ui-engineering.
- **Esfuerzo:** S · **Riesgo:** bajo.
- **Criterio de aceptación:** la ficha muestra ratio de captura coherente con PokeAPI (spot-check Pikachu=190, Mewtwo=3); la Pokédex no duplica peticiones (Network tab); los badges de tipo en cría/movimientos se ven con su color.

### ✅ Checkpoint F4
- [ ] Cero notas falsas · imágenes locales o placeholder · nombres ES únicos y coherentes · build/lint/tsc verdes.
- [ ] Muestreo de calidad de datos: 10 Pokémon y 10 rutas revisados contra Bulbapedia/Wikidex sin discrepancias.

---

## FASE 5 — Páginas que faltan: Ítems, movimientos y spin-offs (DEBE · intención (c))

### T5.1 — Sección de Ítems/Objetos (la ausencia confirmada)
- **Problema:** no existe ninguna ruta de ítems (inventario de rutas del revisor). El usuario la echa en falta explícitamente.
- **Cambio:** pipeline nuevo siguiendo el patrón existente (script `tsx` → JSON seed + PokeAPI runtime):
  1. `scripts/generate-item-data.ts`: categorías relevantes para playthrough (Poké Balls, curación, MT/MO gen 1-6, objetos clave, bayas, objetos equipables), nombres es/en, sprites (`raw.githubusercontent.com/PokeAPI/sprites` — mismo origen que los sprites actuales), y **disponibilidad por juego gen 1–6** cuando PokeAPI la exponga (`version_groups`); lo que no exista, se omite con estado honesto (lección de T4.1: nada de datos inventados).
  2. Rutas `src/app/[locale]/[gen]/items/page.tsx` (lista con filtros por categoría + buscador fuse.js reutilizando el patrón de Pokédex) e `[slug]/page.tsx` (detalle: descripción, categoría, disponibilidad por juego, Pokémon que lo pueden llevar si aplica).
  3. Entrada en el Header/nav y en la landing.
- **Archivos:** `scripts/generate-item-data.ts` (nuevo), `src/data/item-data.json` (nuevo), 2-3 páginas nuevas, `Header.tsx`, i18n `es.json`/`en.json`.
- **Skills:** planning-and-task-breakdown (descomponer en 3 rebanadas: script+seed → lista → detalle), frontend-ui-engineering, api-and-interface-design (contrato del JSON), source-driven-development (campos reales de PokeAPI `/item`).
- **Esfuerzo:** L · **Riesgo:** medio (alcance: acotar a categorías útiles para playthrough, no los ~2000 ítems de PokeAPI; mitigación: filtro de categorías desde el script).
- **Criterio de aceptación:** `/es/6/items` lista ítems con sprite, nombre ES y filtro por categoría; el detalle muestra disponibilidad por juego cuando existe; cero campos inventados (spot-check de 5 ítems contra Bulbapedia).
- **Depende de:** F3 (alcance gen 1–6), F4 (patrón de datos fiables).

### T5.2 — Lista general de movimientos `/moves` (nice-to-have fuerte)
- **Problema:** solo existe `/breeding/moves`; no hay índice general de movimientos (hueco vs. Bulbapedia/Wikidex).
- **Cambio:** página `[gen]/moves/page.tsx` reutilizando `move-data.json` (ya generado) + filtros por tipo/categoría (físico/especial/estado)/gen de introducción; enlazar desde fichas de Pokémon y desde `breeding/moves`. Corregir de paso el badge roto (ya en T4.4).
- **Archivos:** `src/app/[locale]/[gen]/moves/page.tsx` (nuevo), `MovesSection.tsx` (enlaces), `Header.tsx`.
- **Skills:** frontend-ui-engineering, code-simplification.
- **Esfuerzo:** M · **Riesgo:** bajo (los datos ya existen).
- **Criterio de aceptación:** lista filtrable de movimientos de gen 1–6 con tipo, potencia, precisión; los movimientos de una ficha enlazan a su entrada.

### T5.3 — Estructura para spin-offs: Colosseum, XD y Battle Revolution (DEBE, alcance acotado)
- **Problema:** `location/page.tsx:31` excluye explícitamente "orre" (región de Colosseum/XD); no hay claves de juego para spin-offs en `GAME_POKEDEX`; PokeAPI tiene datos muy limitados de estos juegos (sin encuentros salvajes; Battle Revolution ni aparece) → no se puede depender solo del pipeline automático.
- **Cambio (por capas, de menos a más):**
  1. **Datos curados:** crear `src/data/spinoff-data.json` (fuente: Wikidex/Bulbapedia, referenciada en el archivo) con: zonas de Orre (Colosseum/XD) y sus Pokémon purificables/salvajes de XD, objetos clave, y el rol de Battle Revolution (almacenamiento/minijuegos, sin encuentros). Estructura revisable, con `source` por entrada.
  2. **UI:** las regiones de spin-off aparecen en el índice de localizaciones (quitar la exclusión de "orre"), con plantilla de detalle que soporta "sin encuentros: Pokémon por purificación" en vez del estado genérico.
  3. **Fichas de Pokémon:** bloque "Spin-offs" en `EncounterSection` cuando haya datos curados (p. ej. Espeon/Umbreon de Colosseum, Pokémon oscuros de XD).
- **Archivos:** `src/data/spinoff-data.json` (nuevo), `src/app/[locale]/[gen]/location/page.tsx`, `src/lib/location-helpers.ts`, `src/components/pokemon/EncounterSection.tsx`, i18n.
- **Skills:** api-and-interface-design (esquema del JSON curado), source-driven-development (contrastar con Wikidex), frontend-ui-engineering.
- **Esfuerzo:** L · **Riesgo:** alto en contenido (curar datos a mano es propenso a errores; mitigación: cada entrada lleva `source`, y la primera iteración cubre SOLO lo esencial —zonas + cómo obtener a los Pokémon iniciales/legendarios— dejando el long-tail para después).
- **Criterio de aceptación:** "Orre" navegable en localizaciones con sus zonas; una ficha con datos de spin-off (p. ej. Espeon de Colosseum) muestra el bloque correcto; nada de Battle Revolution inventado (solo lo verificable).
- **Depende de:** T4.1 (eliminar notas falsas primero), T4.3 (helpers de localización saneados).

### ✅ Checkpoint F5
- [ ] Ítems, movimientos y spin-offs navegables · build/lint/tsc verdes · spot-check de datos contra Wikidex.
- [ ] **Revisión con el propietario** (validar contenidos curados de spin-offs).

---

## FASE 6 — Pulida visual, landing y UX para playthroughs (intención (d) · mezcla DEBE/nice-to-have)

### T6.1 — Landing útil + fin del preload masivo (M4) (DEBE)
- **Problema:** `src/app/[locale]/[gen]/page.tsx:7-31` es un `<h1>`+`<p>` en cliente; `PersistentCollage.tsx:123-136` pre-carga ~1000 sprites tras 1s (bucle `g=1..9` × todas las ids) → desastre de LCP/ancho de banda.
- **Cambio:** (1) Eliminar el preload global; si se conserva el collage, precargar solo los sprites visibles (~30-60) y del gen actual, con `requestIdleCallback`. (2) Rediseñar la landing como **panel de playthrough**: acceso rápido a Pokédex/Localizaciones/Ítems/Movimientos/Cría de la gen activa, estado de "capturados" (localStorage ya existe en `useCaughtPokemon`), y progreso de la dex de la gen. Dirección estética: rediseño "preserve" (al usuario le gusta más o menos lo que tiene) — respetar tokens actuales, mejorar jerarquía y densidad, no reinventar.
- **Archivos:** `src/app/[locale]/[gen]/page.tsx`, `src/components/layout/PersistentCollage.tsx`, `src/hooks/useCaughtPokemon.ts`.
- **Skills:** design-taste-frontend (dial "redesign-preserve": VARIANCE=match, MOTION=match+1), performance-optimization (medir LCP antes/después con Lighthouse), frontend-ui-engineering.
- **Esfuerzo:** M · **Riesgo:** bajo-medio.
- **Criterio de aceptación:** Lighthouse Performance de `/es/6` mejora vs. medición de F0 (documentar números antes/después); < 100 requests de sprites en carga inicial; la landing muestra progreso de captura real y accesos a todas las secciones.
- **Depende de:** F3 (gens 1–6), F5 (secciones nuevas que enlazar).

### T6.2 — Completar i18n (M7) (DEBE)
- **Problema:** ternarios `locale==="es"` y español hardcodeado en `obtain.ts:219-221`, `EncounterSection.tsx`, `breeding/page.tsx`, `breeding/moves/page.tsx`, `RegionsIndex.tsx`, `RegionContent.tsx`, `LocationContent.tsx`; `generateMetadata` de `breeding/[eggGroup]/page.tsx:18` fijo "Cría Pokémon".
- **Cambio:** mover todas las cadenas a `es.json`/`en.json` (que ya son coherentes) y consumir con `useTranslations`/`getTranslations`. Metadata traducida.
- **Archivos:** los 7 componentes + 2 archivos de mensajes.
- **Skills:** code-simplification, incremental-implementation.
- **Esfuerzo:** M · **Riesgo:** bajo.
- **Criterio de aceptación:** `grep -rn 'locale === "es"\|locale==="es"' src/` = 0 (salvo utilidades legítimas); cambiar a `/en/...` no muestra cadenas en español (recorrido manual por 6 páginas).

### T6.3 — Accesibilidad y detalles de interacción (B4, B3, B6) (DEBE, barato)
- **Problema:** `PokedexContent.tsx:454` button dentro de button (`:471`); `Header.tsx:49-65` captura cualquier tecla imprimible global para abrir el buscador; `HtmlLangSetter.tsx:9-14` muta `<html lang>` en cliente con root `layout.tsx:33` fijo en `lang="es"` → flash; `app/page.tsx:4-11` reimplementa detección de locale ignorando next-intl; `theme-script.tsx:3-6` duplica `ThemeProvider.tsx:17-23`.
- **Cambio:** restructuring del botón anidado (div + enlace, o botón hermano); el atajo del buscador solo con teclas seguras (p. ej. `/` o `Ctrl+K`, ignorando inputs enfocados); `lang` correcto desde el servidor en el layout de `[locale]` (eliminar `HtmlLangSetter`); redirect de raíz usando el routing de next-intl; unificar lógica de tema.
- **Archivos:** `PokedexContent.tsx`, `Header.tsx`, `HtmlLangSetter.tsx` (borrar), `src/app/[locale]/layout.tsx`, `src/app/page.tsx`, `theme-script.tsx`, `ThemeProvider.tsx`.
- **Skills:** web-design-guidelines (auditoría de interfaz), frontend-ui-engineering.
- **Esfuerzo:** S · **Riesgo:** bajo.
- **Criterio de aceptación:** 0 botones anidados (inspección DOM); escribir en cualquier input no abre el buscador; `<html lang>` correcto sin flash (ver en vista fuente); `/` redirige vía next-intl.

### T6.4 — Auditoría y mejora de animaciones (nice-to-have)
- **Problema:** el proyecto usa framer-motion 12 con `src/lib/animations.ts`; no hay auditoría de motion (easings, duraciones, reduced-motion, interrupciones).
- **Cambio:** ejecutar el flujo completo de la skill **improve-animations** (recon → audit → planes en `plans/NNN-*.md`), priorizando componentes de alta frecuencia (Header/buscador, tarjetas de Pokédex, transiciones de ficha). Reglas mínimas obligatorias: honrar `prefers-reduced-motion`, animar solo `transform`/`opacity`, nada de `window.addEventListener("scroll")`. Considerar migrar imports a `motion/react` solo si se decide adoptar el paquete `motion` (hoy framer-motion 12 funciona — no cambiar dependencias sin pedirlo).
- **Archivos:** componentes con motion, `src/lib/animations.ts`.
- **Skills:** improve-animations, design-taste-frontend (sección motion), performance-optimization.
- **Esfuerzo:** M · **Riesgo:** bajo.
- **Criterio de aceptación:** informe de auditoría con tabla de hallazgos + planes ejecutados de los 3-5 de mayor leverage; reduced-motion respetado en todo el sitio.
- **Depende de:** T6.1 (para no animar dos veces la landing).

### T6.5 — Limpieza de dead code y dependencias (M9) (nice-to-have, barato)
- **Problema:** `SearchBar.tsx`, `PokemonCollage.tsx`, `Reveal.tsx` sin usar; cadena `ui/command.tsx`+`input-group`+`input`+`textarea`+`dialog` huérfana → dep `cmdk` sin usar; `remotePatterns` muerto si T4.2 localiza todo.
- **Cambio (decisión):** borrar componentes muertos y la cadena de `command.tsx`, y **desinstalar `cmdk`** — salvo que el propietario quiera un command palette `Ctrl+K` (sinergia con T6.3), en cuyo caso se mantiene y se implementa sobre `SpotlightSearch`. **Pregunta abierta P3.** Limpiar `next.config.ts` según resultado de T4.2.
- **Archivos:** los citados + `package.json`, `next.config.ts`.
- **Skills:** deprecation-and-migration, code-simplification.
- **Esfuerzo:** S · **Riesgo:** bajo (verificar cero imports antes de borrar).
- **Criterio de aceptación:** `npm run build` verde sin los archivos; `package.json` sin `cmdk` (o con palette funcional); `grep` de cada nombre borrado = 0.

### T6.6 — Pase final de calidad visual (nice-to-have)
- **Problema:** "visualmente no me parece la más óptima" (usuario), sin detalle específico.
- **Cambio:** pase de auditoría con **web-design-guidelines** sobre las 5 vistas principales (landing, Pokédex, ficha, localizaciones, ítems): contraste WCAG AA, estados vacíos/error/carga consistentes (esqueletos en vez de spinners genéricos), jerarquía tipográfica, consistencia de radios/sombras, dark mode completo. Corregir lo encontrado en rebanadas pequeñas.
- **Archivos:** transversal (componentes de las 5 vistas).
- **Skills:** web-design-guidelines, design-taste-frontend, frontend-design.
- **Esfuerzo:** M · **Riesgo:** bajo.
- **Criterio de aceptación:** checklist de la auditoría resuelto o con excepciones justificadas; ambas temas (claro/oscuro) revisados en las 5 vistas.

### ✅ Checkpoint F6
- [ ] Lighthouse de `/es/6` documentado antes/después · i18n completo · a11y básica pasada · dead code fuera · build/lint/tsc verdes.
- [ ] **Revisión final con el propietario.**

---

## FASE 7 — Sección de logros/retro-achievements (FUERA DE ALCANCE AHORA)

El usuario la marca como opcional/futura. **No se planifica en detalle.** Se deja anotada la semilla para no bloquearla después:
- La infraestructura de "capturados" en localStorage (`useCaughtPokemon`) y el progreso de dex de T6.1 son la base natural.
- Cuando se aborde: decidir persistencia (solo local vs. export/import JSON), catálogo de logros por juego gen 1–6, y si se apoya en `capture_rate` (T4.4) y en datos de spin-offs (T5.3).

---

## Fuera de alcance explícito

- **Gens 7–9:** se eliminan, no se mantienen "por si acaso" (deprecation-and-migration: sin consumidores, fuera).
- **Páginas de /types, /abilities, /natures, líderes de gimnasio, estadísticas:** huecos señalados por el revisor, pero el usuario priorizó Ítems; se proponen para una siguiente ronda (el patrón de T5.1/T5.2 las hace baratas de añadir después).
- **Logros retro (F7):** futuro.
- **`sitemap.ts`/`robots.ts`/SEO avanzado:** wiki de uso personal; sin valor ahora.
- **Migrar framer-motion → paquete `motion`, o añadir GSAP:** no se cambian dependencias sin pedirlo (regla global del usuario).
- **Tests automatizados (Vitest/Playwright):** el repo no tiene suite; se propone verificar con lint/tsc/build + muestreo manual. Añadir tests es candidata a fase propia si el propietario lo desea (**pregunta abierta P4**).

## Marcado DEBE vs nice-to-have

| Debe | Nice-to-have | Futuro |
|---|---|---|
| F0 completa, F1 completa, F2 completa, F3 completa, F4 completa, T5.1, T5.3, T6.1, T6.2, T6.3 | T5.2 (muy recomendado), T6.4, T6.5, T6.6 | F7 (logros), /types, /abilities, /natures, tests |

---

## Riesgos globales y mitigaciones

| # | Riesgo | Impacto | Mitigación |
|---|---|---|---|
| R1 | El build de partida ya falla (C1) y enmascara otros errores | Alto | F0 documenta el estado real; F1 se verifica incrementalmente con build tras cada archivo |
| R2 | Licencias de imágenes de Serebii/Bulbapedia/Fandom al descargarlas (T4.2) | Medio | Uso personal; atribución en el repo; preferir sprites oficiales de PokeAPI; placeholder para lo no permitido |
| R3 | Rate limits de PokeAPI al regenerar 9 datasets (T3.2) | Medio | Ejecutar script a script con pausas; commitear JSON para no regenerar en cada build; reintentos con backoff en los scripts |
| R4 | Datos curados de spin-offs con errores (T5.3) | Medio | Campo `source` por entrada; primera iteración mínima; revisión del propietario en el checkpoint F5 |
| R5 | `'use cache'`/Cache Components cambia semántica de renderizado (T2.2) | Medio | Leer `node_modules/next/dist/docs/` antes; migrar función a función; comparar 3 fichas antes/después |
| R6 | next-intl 4 + `proxy.ts`: integración no documentada igual que con middleware (T2.1) | Bajo-medio | Verificar docs de next-intl para Next 16; fallback: mantener compatibilidad hasta confirmar |

## Preguntas abiertas (para el propietario)

- **P1 (T2.4):** ¿La página raíz debe caer siempre en Gen 6, o recordar la última gen visitada (fallback 6)? *Propuesta: recordar última, fallback 6.*
- **P2 (T3.4):** ¿Quieres conservar la feature de "deshabilitar gens" (rehaciéndola bien) o la eliminamos? *Propuesta: eliminar.*
- **P3 (T6.5):** ¿Command palette `Ctrl+K` con cmdk (mantener la dep) o se borra? *Propuesta: borrar ahora; añadirla después si se echa en falta.*
- **P4:** ¿Te interesa añadir tests automatizados (Vitest/Playwright) como fase propia, o seguimos con verificación manual? *Propuesta: manual por ahora.*

---

## Tabla resumen de esfuerzo por fase

| Fase | Contenido | Tareas | Esfuerzo total | Riesgo | Prioridad |
|---|---|---|---|---|---|
| **F0** | Línea base (install, build, docs Next) | 1 | **S** | Bajo | 🔴 Bloqueante |
| **F1** | Críticos de build/runtime (C1, C2, A3) | 3 | **M** (1×M + 2×S) | Medio | 🔴 Máxima |
| **F2** | Migración Next 16 + boundaries + defaults | 4 | **M** (2×M + 2×S) | Medio | 🔴 Alta |
| **F3** | Recorte Gen I–VI + obtenibles + static params | 4 | **M-L** (2×M + 2×S) | Medio | 🔴 Alta (intención b) |
| **F4** | Datos fiables (notas, imágenes, nombres) | 4 | **L** (1×L + 1×M + 2×S) | Medio-alto | 🔴 Máxima (intención a) |
| **F5** | Ítems + movimientos + spin-offs | 3 | **L-XL** (2×L + 1×M) | Medio-alto | 🟠 Alta (intención c) |
| **F6** | Landing/UX/i18n/a11y/animación/limpieza | 6 | **L** (4×M + 2×S) | Bajo | 🟡 Media (intención d) |
| **F7** | Logros retro | — | No planificado | — | ⚪ Futuro (intención e) |

**Estimación global:** ~30 tareas · 2 L-XL, 8-9 M, resto S. Orden de ejecución estricto F0→F6 con checkpoints y revisión del propietario al final de F1, F3 y F5 (puntos destructivos o de contenido curado).

**Verificación estándar de cada tarea (definición de "hecho"):** `npm run lint` ✓ · `npx tsc --noEmit` ✓ · `npm run build` ✓ · criterio de aceptación específico de la tarea ✓ · commit atómico con mensaje descriptivo ✓.
