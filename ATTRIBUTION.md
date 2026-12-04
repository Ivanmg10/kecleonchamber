# Atribución y licencias

Proyecto de uso personal. El contenido derivado de terceros se lista aquí para
respetar sus condiciones. No es un proyecto oficial ni está afiliado a Nintendo,
Game Freak, Creatures Inc. ni The Pokémon Company.

## Fuente principal: WikiDex

- **WikiDex** (www.wikidex.net) — fuente del dataset de `data/` (Pokémon, movimientos,
  localizaciones, objetos, eventos y Orre, por juego), extraído con `scripts/wikidex/`
  desde la API de MediaWiki. Licencia **CC BY-SA 3.0** (Reconocimiento-CompartirIgual):
  el contenido derivado se comparte con la misma licencia. Cada entidad guarda el título
  de su página de origen y el id de revisión. Los archivos de `scripts/wikidex/fixtures/` y
  `scripts/wikidex/pokemon/fixtures/` (salvo `pokeapi/`) son copias literales de páginas de
  WikiDex, con la misma licencia.
- Las imágenes de localización de `public/wikidex/` se descargan de WikiDex.
  Su contenido se publica bajo **CC BY-SA 3.0**. Las capturas de pantalla son
  © Nintendo/Creatures Inc./GAME FREAK.

## Datos estructurados

- **PokeAPI** (pokeapi.co) — fuente principal de datos Pokémon, movimientos,
  habilidades, ítems, localizaciones. Los JSON de `src/data/*.json` generados por
  `scripts/generate-*.ts` son transformados/derivados de PokeAPI (licencia:
  datos de juegos y contenido con copyright de sus publishers; PokeAPI se sirve
  para uso no comercial). Sprites y arte: ver abajo.

## Sprites e imágenes de Pokémon

- Repositorio **PokeAPI/sprites** (github.com/PokeAPI/sprites), servido vía
  raw.githubusercontent.com: sprites por juego (`versions/generation-i..vi/...`)
  y arte "home"/oficial. Arte de Pokémon: © Nintendo/Creatures Inc./GAME FREAK.

## Datos de PokeAPI

- Repositorio **PokeAPI/pokeapi** (github.com/PokeAPI/pokeapi), tablas CSV de `data/v2/csv/`
  (licencia BSD-3-Clause): ids de los sprites de formas y variantes, nombres de las
  variantes, correspondencia de nombres de objetos con sus sprites, en qué juego aparece
  cada forma y el cruce de `data-report/conflictos.md`. Cuando PokeAPI y WikiDex no
  coinciden, manda WikiDex.

## Texto de localizaciones (descripciones/historia)

- **Bulbapedia** (bulbagarden.net) — los campos `description`/`text` de
  `src/data/location-details.json` se extrajeron de páginas de Bulbapedia vía
  `scripts/generate-location-details.ts`. Licencia: **CC BY-NC-SA**
  (reconocimiento, no comercial, compartir igual). Uso no comercial local.
- **Wikidex** (wiki-dex.com) — fuente de las notas ES curadas de
  `src/data/encounter-notes.ts` y de validación de datos.

## Imágenes/mapas de localizaciones

- **Serebii / Pokéarth** (serebii.net) y **Fandom** (es.pokemon.fandom.com) —
  mapa de la zona y arte de localizaciones descargados a `public/locations/<slug>/`
  vía `scripts/download-location-images.ts` y `scripts/generate-*-images.ts`.
  Son mapas oficiales de los juegos reproducidos por estas wikis fan; copyright
  último de Nintendo/Game Freak/Creatures. Uso no comercial local.
- Las imágenes que fallan la descarga no se incluyen; la UI muestra un
  placeholder "Sin imagen".

## Nombres en español

- Nombres de especies/movimientos/habilidades/ítems en ES: translations
  comunitarias expuestas por PokeAPI. Los nombres de localizaciones son un mapa
  manual (`MANUAL_ES` en `scripts/generate-location-names.ts`) contrastado con
  los juegos en español; fallback al inglés cuando no hay traducción fiable
  (nunca se inventa un nombre, se marca el fallback).

## Spin-offs (Orre)

- `src/data/spinoff-data.json` es **curado a mano** (no proviene de PokeAPI, que
  no tiene datos de Colosseum/XD/Battle Revolution). Cada entrada lleva su
  array `sources` (Bulbapedia, Serebii, pokemon.com, Wikipedia) con la
  verificación puntual hecha a mano. Lo no verificado se representa como
  "sin datos" en la UI, no como dato.

## Criterio del proyecto

Nada en `src/data` debe ser inventado. Si un dato no tiene fuente, se omite o
se marca explícitamente ("Sin datos de encuentros en PokeAPI", "Sin imagen",
"en sin traducir"). El gate `npm run validate:data` vigila las invariantes.
