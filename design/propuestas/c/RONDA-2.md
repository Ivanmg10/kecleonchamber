# C · La Cámara: ronda 2 (encargo del propietario, 30-11-2026)

Se elige **C** como base. La estructura gusta; el diseño sigue siendo simple. La forma de mostrar los datos del Pokémon es lo que más gusta.

## Cambios generales

- **Nombre:** «The Kecleon Chamber» en la marca, los títulos y PRODUCT.md.
- **Logo:** la espiral gusta como punto de partida, pero es genérica. Tiene que leerse como la cola enroscada de Kecleon.
- **Barra superior:** rediseñarla.
- **Buscador:** fuera la caja cuadrada; hay que darle un diseño propio.
- **Motivo:** un motivo propio con el zigzag de la barriga de Kecleon, como patrón o como recurso gráfico.
- **Portada:**
  - Quitar «Lo que cambia en tu edición».
  - Poner «Abiertos hace poco» al lado del buscador.
- **Textos:** pasar antislop (`antislop-copywriting`) a todo. Quitar lo que no aporta, por ejemplo «3 movimientos cambian entre ediciones», «Total 309», intros y coletillas.
- **El fondo blanco** (la etiqueta clara `.label` sobre fondo oscuro) no gusta nada, en ninguna pantalla.
- **Diseño en general:** sigue pareciendo muy simple. Hace falta más oficio visual, no más estructura.

## Ficha de Pokémon (charmander.html)

- Los datos de abajo (tipo, habilidad, grupos huevo…) entran **dentro de la cabecera**, que se rediseña sin el blanco.
- **Evolución:** tiene que ser exactamente como en la app actual. Referencia: `src/components/pokemon/EvolutionChain.tsx`. Hay que leerla y reproducirla.
- **Orden:** Características va **encima** de Movimientos por nivel.
- **Faltan movimientos:** añadir los de MT/MO y los de huevo (y los de tutor si los hay en Gen III), con datos reales de la caché de WikiDex.

## Lugar (ruta-104.html)

- **Fondo:** quitar el blanco, igual que en la ficha de Pokémon.
- **Encuentros:** en lugar de los rótulos de texto («En la hierba», «Surfeando», «Pescando») hay que dar señal visual. La pesca lleva el icono de la caña que corresponde (Caña vieja, Caña buena, Supercaña), y lo mismo para la hierba y el surf.
- **Entrenadores:** rediseñar la tabla.
  - Prioridad: los **sprites** de los Pokémon de su equipo.
  - Al pasar el ratón por un Pokémon del equipo se ven **sus movimientos**.
  - El dinero pasa a segundo plano.
- **Objetos:** dejar la lista con hueco vacío a la derecha y pasar a una **cuadrícula**.

## Imágenes: cambio respecto a la ronda 1

El propietario ahora **pide** sprites de Pokémon y de objetos. La regla «ninguna imagen del juego» de la ronda 1 queda superada para esto.
- **Fuente:** PokeAPI/sprites, como se decidió en la #1, y por generación (sprites de Gen III para Hoenn).
- **Fuera de los sprites:** sin mapas ni ilustraciones oficiales salvo que el propietario lo pida.

## Pantallas que faltan (mock para revisarlas)

El propietario quiere ver también el resto de pantallas, en el mismo sistema:
- buscador con sus resultados;
- listados: la Pokédex y los Lugares;
- ficha de objeto (y de MT);
- ficha de movimiento;
- eventos (lista y ficha);
- Orre (un lugar y un Pokémon oscuro).

## Lo que no cambia

- No hay morado.
- Los datos son reales de WikiDex; lo que sea de ejemplo va rotulado como tal.
- Solo español.
- Se diseña para cuatro tamaños: 1440×900, 390×844, Thor 832×412 y Thor 537×412, con el modo compañero cuando el alto es de 480 px o menos.
- Los prototipos son HTML local abierto con Playwright y se trabaja sin `next dev`.
- El bucle es: construir → capturar → mirar → crítico independiente → arreglar.
- Un `implementer` cada vez.
- No se hace commit ni push salvo que lo pida el propietario.
