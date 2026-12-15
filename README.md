# The Kecleon Chamber

Una referencia de Gen I–V organizada por juego (rutas, Pokémon, objetos, MT, entrenadores, eventos y Orre) con un tracker de capturas por partida. Uso personal. Ver [`PRODUCT.md`](PRODUCT.md).

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- CSS propio: tokens de [`DESIGN.md`](DESIGN.md) y CSS Modules, sin librerías de estilos
- Neon (Postgres) para las capturas y marcas, tras una clave privada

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

## Más

- [`DESIGN.md`](DESIGN.md): sistema visual.
- [`PRODUCT.md`](PRODUCT.md): qué es y para quién.
- [`ATTRIBUTION.md`](ATTRIBUTION.md): fuentes y licencias.
