# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Una sola persona: el propietario, jugador de los Pokémon de Gen I–V (y los spin-offs de Orre). La usa en dos situaciones:

- **En partida**, con el juego abierto: en el móvil, o en la pantalla de abajo de una AYN Thor mientras juega en la de arriba. Necesita la respuesta en segundos: qué hay en esta ruta, dónde está este objeto, cómo consigo este Pokémon en mi juego.
- **Planificando**, en escritorio o en la pantalla de arriba de la Thor: repasar una ruta entera, preparar la cría.

Uso personal, no comercial. No hay más usuarios ni cuentas.

## Product Purpose

Una referencia de Gen I–V organizada **por juego**: rutas, Pokémon, objetos, MT, entrenadores, eventos y Orre, con lo que hace falta y sin el ruido de una wiki general. Lleva además un tracker de capturas por partida.

Funciona si lo que enseña es completo y cierto para el juego elegido. Un dato a medias o de otro juego vale menos que no enseñar nada.

## Positioning

Coge el contenido de WikiDex y lo reorganiza alrededor de **la partida que estás jugando**: el control de juego de la barra filtra todo, desde los sprites hasta la búsqueda. Una wiki general te da todas las ediciones juntas; esta te da la tuya.

## Operating Context

- Se consulta con el juego en marcha, a menudo con una mano o con los controles de una consola portátil, en pantallas bajas: la AYN Thor tiene 832 × 412 px arriba y 537 × 412 px abajo.
- El flujo típico es buscar algo concreto (un Pokémon, un objeto, una ruta) o recorrer las rutas en el orden de la partida.
- Se marcan capturas por partida; se guardan en el navegador.

## Capabilities and Constraints

- Generaciones I–V cerradas, más Colosseum, XD y Battle Revolution. Nada de Gen VI en adelante.
- Solo en español.
- Los datos salen de WikiDex (CC BY-SA 3.0), extraídos a un dataset propio por juego (`data/`). La web no depende de la red en runtime. Ver issue #1.
- Nunca se inventa un dato. Lo que no existe en un juego se dice ("no está en este juego"); lo que WikiDex no trae se dice ("sin datos en origen"); lo que no se pudo estructurar se muestra con su texto original.
- La imagen de un lugar es el mapa de la zona en el juego elegido. Si tiene varias plantas, se pueden recorrer en el visor. Si el mapa es de otro juego, se indica de cuál. Si no hay mapa, se muestra una imagen del lugar o su icono.
- Sprites por juego de PokeAPI/sprites.
- Stack: Next.js 16.4 (App Router) + React 19 + TypeScript, con CSS propio (tokens de `DESIGN.md` y CSS Modules). Capturas y marcas en Neon (Postgres) vía Vercel, tras una clave privada. La app se rehace desde cero en este repo (issue #2).

## Brand Commitments

- Nombre: **The Kecleon Chamber** (sustituye a "PokéWiki", que era provisional). Elegido por el propietario el 2026-11-30: Kecleon cambia de color según el entorno, como la web según la edición que se juega.
- Logo: la cola enroscada de Kecleon, en el color de la edición (`design/propuestas/c/logo.svg`; decisión del propietario, ronda 2 del rediseño). Tiene que leerse a 16 px.
- Se quedan, por decisión del propietario: los sprites del juego en que estás, en todas partes, y el control de juego arriba (un solo control que sustituye al selector de generación y ediciones; ronda 2 del rediseño).
- No es un clon de WikiDex.
- Proyecto personal sin afiliación con Nintendo, Game Freak, Creatures ni The Pokémon Company (`ATTRIBUTION.md`).

## Evidence on Hand

- Caché local de WikiDex con 2.729 páginas (`.wikidex-cache/`, fuera de git) y 22 páginas de muestra en `scripts/wikidex/fixtures/`: Ruta 104, Charmander, Gimnasio de Ciudad Plateada, eventos de Gen III–V y más.
- Auditoría de la app actual con capturas (comentario "Auditoría" de la issue #4).
- No hay logotipo, ilustraciones propias ni otros recursos de marca.

## Product Principles

1. **El juego elegido manda.** Todo lo que se enseña es de ese juego; nunca se mezcla con otra edición sin decirlo.
2. **Cierto antes que completo.** Un hueco declarado vale más que un dato dudoso.
3. **La respuesta, a la vista.** Lo que se busca en partida se ve sin abrir desplegables ni desplazarse en una pantalla baja.
4. **Sin ruido.** Fuera lo que no sirve para jugar: anime, manga, cartas, curiosidades.

## Accessibility & Inclusion

- WCAG 2.2 AA: contraste en los temas claro y oscuro, foco visible, todo usable con teclado.
- Táctil cómodo, con objetivos de al menos 44 × 44 px, porque se usa en móvil y en consola portátil.
- Respeta `prefers-reduced-motion`.
