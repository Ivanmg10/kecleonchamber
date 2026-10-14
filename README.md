# PokéWiki (Gen I–VI)

Wiki personal de Pokémon centrada en **Generaciones I–VI** (Kanto → Kalos) y en los
**spin-offs de GameCube/Wii** (Colosseum, XD: Gale of Darkness, Battle Revolution).
Pensada como referencia para playthroughs retro: seguimiento de capturas por juego,
obtenibles por título, localizaciones de Orre, niveles/movimientos de tu generación.

Fuera de alcance por decisión del proyecto: Gen VII–IX (los datasets y el gate las
excluyen activamente), SEO/sitemap, y soporte multi-usuario. Ver
[`docs/plans/improvement-plan.md`](docs/plans/improvement-plan.md) para el plan vigente.

## Stack

- Next.js 16 (App Router, Turbopack) + React 19 + TypeScript + Tailwind 4
- next-intl 4 (es/en, `src/proxy.ts` escribe la cookie `pokewiki-last-gen`)
- Caché de datos: `src/lib/api/ttl-cache.ts` (TTL en memoria, reemplazo del
  `unstable_cache` deprecado; no se activa `cacheComponents` a propósito)
- Fuentes de datos: PokeAPI (`pokedex-promise-v2` + fetch) para runtime; JSON
  estáticos generados offline (ver abajo)

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` / `build` / `start` | Ciclo Next estándar |
| `npm run lint` | ESLint (flat config; `no-unused-vars` = advertencias) |
| `npx tsc --noEmit` | Typecheck (debe salir 0) |
| `npm run validate:data` | **Gate de datos**: las invariantes Gen I–VI (721 especies exactas, sin Gen VII+, conexiones válidas, imágenes locales, ítems/spin-offs cuando existan). Debe salir OK. |
| `npm run data:gen6` | Re-aplica el recorte Gen I–VI sobre los JSON existentes (offline, idempotente) |
| `npm run data:spotlight` | Regenera `spotlight-index.json` (búsqueda ligera de objetos+movimientos para el spotlight `/`), offline desde los datasets |
| `npm run data:images` | Descarga imágenes de localizaciones (Serebii/Bulbapedia/Fandom) a `public/locations/` y reescribe `location-details.json` a rutas locales |
| `npx tsx scripts/generate-search-index.ts` | pokemon-search.json (721 especies, slugs=SPECIE) |
| `npx tsx scripts/generate-obtainable.ts` | game-obtainable.json (obtenibles por juego, cache en `.obtainable-cache.json`) |
| `npx tsx scripts/generate-egg-group-data.ts` | egg-groups.json |
| `npx tsx scripts/generate-base-forms.ts` | species-base-form.json |
| `npx tsx scripts/generate-move-learners.ts` | move-learners.json (solo version groups ≤ Gen VI) |
| `npx tsx scripts/generate-move-data.ts` | move-data.json (nameEs + filtro por move-learners) |
| `npx tsx scripts/generate-item-data.ts` | item-data.json + sprites a `public/items/` |
| `npx tsx scripts/generate-location-names.ts` | location-names.json (ES manual + `region` desde PokeAPI) |
| `npx tsx scripts/generate-location-details.ts` | location-details.json (scrape Bulbapedia/Serebii/Fandom) |
| `npx tsx scripts/generate-encounter-notes.ts` | encounter-notes.json (notas curadas ES; fuente: Wikidex) |

Flujo de regeneración tras cambiar el alcance: correr generadores → `data:gen6` →
`validate:data`. Los JSON generados se **commitean** (el sitio no necesita red para
funcionar; PokeAPI runtime alimenta fichas locales con TTL cache).

## Arquitectura de datos (resumen)

- **Runtime por petición** (servidor, TTL cache): fichas de Pokémon, evolución,
  encuentros, pokedex regionales, regiones/localizaciones — vía PokeAPI.
- **Datasets estáticos commiteados** (`src/data/*.json`): lo que PokeAPI no da
  (nombres ES de localizaciones, notas de obtención curadas, grupos huevo,
  aprendices de movimientos, obtenibles por juego) y los **spin-offs**
  (`spinoff-data.json`, 100% curado con `sources` por entrada — nunca se inventa:
  lo que no tiene fuente se marca como "sin datos").
- **Assets locales**: sprites remotos estables de GitHub (PokeAPI/sprites);
  imágenes de localizaciones descargadas a `public/locations/`; ítems a
  `public/items/`. Sin hotlinks frágiles en producción.
- **Tracking del usuario**: `localStorage` (`pokewiki-caught`, clave global por
  species-id). El rediseño a **por-juego (v2)** con migración llega en la tarea
  T6.A del plan (es prerequisito de la sección de logros F7).

## Notas

- Los spin-offs de Orre no tienen datos de encuentros en PokeAPI: la UI muestra
  el estado curado de `spinoff-data.json` y declara "sin datos" donde no lo hay.
- Ver `ATTRIBUTION.md` para fuentes y licencias del contenido derivado.
- Idiomas: español por defecto, inglés disponible (`/en/...`).
