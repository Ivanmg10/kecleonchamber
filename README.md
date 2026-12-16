<p align="center">
  <img src="docs/readme/logo.svg" alt="The Kecleon Chamber" width="440">
</p>

<p align="center">
  Mi referencia de Pokémon de Gen I–V, organizada <strong>por juego</strong>.<br>
  Rutas, Pokémon, objetos, MT, entrenadores, eventos y Orre, con datos de WikiDex, y un tracker de capturas por partida.
</p>

<p align="center">
  <img src="docs/readme/portada.png" alt="Portada en Esmeralda" width="49%">
  <img src="docs/readme/ficha.png" alt="Ficha de Kecleon en Esmeralda" width="49%">
</p>

## Qué tiene

- **Todo por juego.** Eliges la edición en la barra y se filtra todo: sprites, encuentros, objetos y búsqueda.
- **Lugares** con encuentros, objetos, entrenadores, tiendas y el mapa de la zona.
- **Pokémon** con cómo conseguirlo en tu juego, movimientos, evoluciones y cría.
- **Objetos, MT, eventos** de distribución y los **Pokémon oscuros** de Colosseum y XD.
- **Tracker** de capturas, una lista por partida, guardada tras una clave privada.

Es de uso personal; qué es y para qué está en [`PRODUCT.md`](PRODUCT.md).

## Arrancar

```sh
npm ci
npm run dev
```

Para guardar capturas hace falta un `.env.local` con las [variables](#variables).

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo. Es el único modo en que existe `/<juego>/prueba-marcas` |
| `npm run build` | Compila la app |
| `npm run start` | Sirve lo compilado |
| `npm run lint` | ESLint |
| `npm test` | Tests de `src/` y de `scripts/wikidex/` |
| `npm run db:migrar` | Crea la tabla `marcas` en Neon (lee `.env.local`) |
| `npm run data:wikidex` | Extractor de WikiDex (`scripts/wikidex/`) |
| `npm run data:wikidex -- sprites` | Baja el listado de sprites de PokeAPI y Showdown para el gate |
| `npm run pared:laminas` | Genera las láminas de iconos de la pared de la portada en `public/pared/` (si cambian, sube `VERSION_LAMINAS` en `src/lib/pared.ts`) |

La comprobación de tipos es `npx tsc --noEmit`.

## Variables

Van en `.env.local` (fuera de git) y no se documentan con valores aquí.

- `DATABASE_URL`: conexión de Neon que usa la app.
- `DATABASE_URL_UNPOOLED`: conexión directa que usa `npm run db:migrar`.
- `KC_CLAVE`: clave privada para guardar marcas (mínimo 8 caracteres). Va en `.env.local` y en Vercel, en los entornos Production y Development.

La página `/<juego>/prueba-marcas` solo existe con `npm run dev`; en producción da 404.

## Estructura

- `src/`: la app (rutas por juego en `src/app/`, componentes, utilidades en `src/lib/`).
- `data/`: catálogo de juegos y tipos del dataset por juego.
- `scripts/wikidex/`: extractor de WikiDex y sus pruebas; `scripts/db.ts` crea la tabla de marcas.
  - `lugares/mapas-revisados.json`: mapas que WikiDex no categoriza, lugares sin mapa y correcciones de juegos; revisado a mano.
- `db/`: esquema SQL de Neon.
- `design/`: propuestas y prototipos del diseño.
- `docs/archivo/`: documentos de la app anterior, solo de consulta.

## Créditos

Datos de [WikiDex](https://www.wikidex.net) (CC BY-SA 3.0); sprites de PokeAPI. Pokémon es © Nintendo, Creatures y GAME FREAK. Detalle de fuentes y licencias en [`ATTRIBUTION.md`](ATTRIBUTION.md).

Más: [`DESIGN.md`](DESIGN.md), sistema visual.
