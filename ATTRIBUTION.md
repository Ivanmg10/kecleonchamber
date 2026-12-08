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

## Sprites e imágenes de Pokémon

- Repositorio **PokeAPI/sprites** (github.com/PokeAPI/sprites), servido vía
  raw.githubusercontent.com: sprites por juego. Arte de Pokémon: © Nintendo/Creatures
  Inc./GAME FREAK.
- Los iconos de la pared de la portada (`public/pared/`) son láminas compuestas con `npm run pared:laminas` a partir de los iconos de PokeAPI/sprites (`generation-iii`, `-iv` y `-v/icons`) y se sirven desde la propia web. © Nintendo/Creatures Inc./GAME FREAK.
- **Pokémon Showdown** (github.com/smogon/pokemon-showdown-client): los símbolos de clase de movimiento (Físico, Especial, Estado), sacados de las insignias de Diamante y Perla. © Nintendo/Creatures Inc./GAME FREAK.
- Sprites de entrenador: **Pokémon Showdown** (play.pokemonshowdown.com/sprites/trainers),
  propiedad de sus autores y de The Pokémon Company.

## Datos de PokeAPI

- Repositorio **PokeAPI/pokeapi** (github.com/PokeAPI/pokeapi), tablas CSV de `data/v2/csv/`
  (licencia BSD-3-Clause): ids de los sprites de formas y variantes, nombres de las
  variantes, correspondencia de nombres de objetos con sus sprites, en qué juego aparece
  cada forma y el cruce de `data-report/conflictos.md`. Cuando PokeAPI y WikiDex no
  coinciden, manda WikiDex.

## Fuentes tipográficas

- **Epilogue**, **Albert Sans** y **Fragment Mono**, servidas con `next/font/google`
  (Google Fonts). Licencia **SIL Open Font License 1.1**.

## Criterio del proyecto

Nada se inventa. Si un dato no existe en un juego se dice, y si WikiDex no lo trae
se marca como «sin datos en origen».
