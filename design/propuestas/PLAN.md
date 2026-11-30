# Issue #4 · Tres propuestas de diseño — plan de trabajo nocturno

Encargo del propietario (2026-11-30, 01:20): **3 propuestas de diseño completas** para Kecleon Chamber, cada una con su planteamiento de **organización y estructura** (no solo estilo): portada, ficha de Pokémon, ruta y lo que haga falta. Inspiradas en referencias reales de wikis y enciclopedias de juegos, investigadas en internet. Teniendo en cuenta el nombre (Kecleon Chamber) y el tipo de página: **una enciclopedia de Pokémon** (Gen I–V, por juego). Varias vueltas de trabajo, constructivas y sin simplismo. Si se acaba la sesión, retomar a las 5:00.

## Reglas que no se negocian

- **Nada de morado.** El propietario lo rechazó expresamente.
- **Nada de imágenes del juego en los prototipos**: ni sprites oficiales, ni mapas, ni iconos, ni dibujos de Pokémon (tampoco de Kecleon). En su lugar, marcos de sprite rotulados que se lean como hueco intencionado. La app real usará los sprites de PokeAPI.
- Datos **reales** de WikiDex (caché en `.wikidex-cache/`, fixtures en `scripts/wikidex/fixtures/`). Nada inventado.
- Solo español. Gen I–V + Orre. Tamaños: escritorio 1440×900, móvil 390×844, AYN Thor 832×412 (arriba) y 537×412 (abajo, modo compañero).
- Base de calidad de impeccable (`~/.claude/skills/impeccable/reference/craft-floor.md`): sin antetítulos sobre títulos, sin barras laterales en cajas, iconos dibujados, superficies del navegador tematizadas, sin tipografías por defecto prohibidas.
- **Bucle obligatorio por pantalla**: construir → capturar con Playwright (archivo local, sin servidor Next: Turbopack colgó el equipo) → mirar yo → crítico independiente (`impeccable-finish-reviewer`, sin contexto) → arreglar en lote → recapturar. Nada llega al propietario sin pasar por ahí.
- Prototipos como HTML local en `design/propuestas/<propuesta>/`. No se publican.

## Lo aprendido (no repetir)

- Rondas 1 y 2: el propietario las vio "planas, IA, nada originales". Fallo de fondo: misma estructura de app de datos (barra + tabla + tarjetas) con distinta piel. **Esta vez cambia la organización entre propuestas**, no solo la piel.
- Prototipo Orientación (`design/prototipos/ruta-104.html`): mejor, pero "muy IA" en estructura, y el morado no gusta.

## Pasos

- [x] 1. Investigación de referencias (wikis de juegos y enciclopedias): qué estructura usan, qué funciona, qué se toma de cada una → `design/propuestas/REFERENCIAS.md`
- [x] 2. Tres planteamientos de organización distintos, con mapa de navegación y lista de pantallas → `design/propuestas/PROPUESTAS.md` (A Enciclopedia, B Recorrido, C La Cámara)
- [x] 3. Datos compartidos de los prototipos (`design/propuestas/datos.js`): Ruta 104, Charmander, gimnasios de Hoenn (de la caché), primer tramo de la partida
- [x] 4. Propuesta A: portada, ruta, Pokémon (+ extra) → bucle de calidad
- [x] 5. Propuesta B: ídem
- [x] 6. Propuesta C: ídem
- [x] 7. Índice comparativo `design/propuestas/index.html` con enlaces a cada pantalla y su razonamiento
- [x] 8. Resumen para el propietario: qué es cada propuesta, qué resolvió el crítico, qué queda abierto

## Estado

- A (Enciclopedia): construida (a/index.html, a/ruta-104.html, a/charmander.html). Crítico → fix (8 puntos); aplicados todos salvo el registro FORM del contrato. Pendiente: ronda de veredicto.
- B (Recorrido): construida (b/…). Crítico → fix (8 puntos); aplicados 1–4 y 6–8 (itinerario en todos los tamaños, tablero de capítulo, Ruta 104 como dos paradas, pie de parada, pictogramas, paneles de señal, línea evolutiva, nowrap). Pendiente: ronda de veredicto.
- Verdad corregida en A y B: Charmander tiene 3 diferencias de movimientos entre R/Z/E y RF/VH (Garra metal solo en RF/VH).
- C (La Cámara): construida (c/…). Crítico → fix (8 puntos), aplicados los 8: portada como registro numerado (01–06) con filtros de tu edición; ocre solo en las celdas distintas a tu edición (sin franja de fila ni contorno); número de catálogo como elemento de display (004, 104) y sin antetítulo; mono solo para cifras; matriz de entrenadores por edición (filas compartidas, Darian/Dani/Ivano/Gina y Mini solo en E); oscuro por defecto de verdad (claro solo con el botón); cifras derivadas de datos.js. Recapturada: sin desbordamientos ni errores en los 4 tamaños.
- Capturas de trabajo: scratchpad/prop/ (no se commitean).

- Índice comparativo: design/propuestas/index.html.
- Hecho (30-11-2026, mañana). Abierto para el propietario: elegir propuesta (o mezcla), logo a línea de Kecleon, nombres dobles de Gen III (#7), tutor/huevo sin cargar, orden de la partida para B (#7). Sin commit ni push.

## Ronda 2

Elegida C. Encargo completo en `c/RONDA-2.md`.

Decisiones del propietario (30-11-2026): dos tandas; sprites de Pokémon de PokeAPI por edición + iconos de menú de Gen III; objetos con `items/gen5` de PokeAPI; fuera la etiqueta invertida en los dos temas; chips de tipo con colores canónicos (el veto al morado es para la interfaz).

- [x] Tanda 1: sistema (cola de Kecleon `c/logo.svg`, zigzag, barra, buscador, cabecera, chips) + portada, Charmander y Ruta 104. Diseño: `c/RONDA-2-TANDA-1.md`. Construida por el líder en `c2/` (la ronda 1 queda en `c/` para comparar). Capturada en los 4 tamaños y 2 temas: sin desbordes ni errores; en 537×412 los encuentros de Esmeralda caben sin desplazar. Pendiente: crítico independiente y cambio de PRODUCT.md (nombre y logo).
- [x] Revisión del propietario de la tanda 1 (30-11-2026): fuera el zigzag rojo bajo la barra (paso suave a la página); sprite en pantalla de Pokédex; evolución encima de obtención y con más personalidad; obtención con varios sitios (Pikachu); características al lado de la evolución; tres propuestas de tabla de movimientos (A tabla, B color en el nivel, C por tipo); imagen del lugar en la cabecera de ruta (WikiDex); encuentros con banda de color por método (hierba verde apagado, surf azul, buceo azul oscuro, pesca azul claro) y barra de probabilidad; sprite del entrenador (Showdown, solo en el mock); cuadrícula de objetos sin estirarse; más respuesta al pasar el ratón.
- [x] Tanda 2 construida en `c2/`: buscar, pokedex, lugares, objeto (Piedra Trueno), mt (MT09), movimiento (Lanzallamas), eventos, evento (Mew del aura), orre-pirita, oscuro-furret; más pikachu. Capturadas en 4 tamaños: sin desbordes ni errores.
- [x] Revisión del propietario (30-11-2026, iteración 3): todo limitado a la edición de arriba (sin matrices de comparación); evolución con flecha normal y sin recorte al pasar el ratón; zigzag en las barras de características; propuesta D de movimientos (fondo por tipo + insignia de clase oficial grande, vía Showdown); objetos de altura fija con nota al pasar el ratón; imagen de la ruta entera; buscador sin línea en reposo (zigzag que se dibuja al pasar el ratón, rojo al escribir, sin borde de foco blanco); portada minimalista «camuflaje» (pared de los 386 en silueta que el cursor descubre); nuevas: capturas.html (tracker por edición; en la app, base de datos local sin cuentas) y cria.html (cadena de cría rescatada de la app actual).
- [x] Iteración 4 (30-11-2026): portada con los enlaces dentro de la zona oscura y hover solo de peso y color; zigzag del buscador más lento y sin rojo (fuera el rojo de todos los hovers); Pokémon de portada de cada edición en la barra (Groudon, Kyogre, Rayquaza, Charizard, Venusaur; Espeon y Lugia en Orre); selector de generación con juegos e iconos; movimientos solo D, con el símbolo oficial de clase sin fondo (extraído de las insignias de DP) grande en la esquina; evolución con más aire y ramas (evoluciones.html: línea, dos ramas, estrella para 5+); Lanzallamas con el icono de MT de su tipo; capturas con Pokédex regional del juego (Hoenn o Kanto) y opción nacional.
- [x] Barra (decisión del propietario): un solo control «juego que juegas» (Pokémon de portada + nombre) en lugar de selector de generación + ediciones; el panel agrupa los juegos por generación (I–V y Orre). Diseño dado por finalizado por el propietario.
- [ ] Cierre de la fase 3 → documentar el sistema (DESIGN.md), PRODUCT.md, crítico, antislop y `## Design` en la issue para cerrar la fase 3.
- [ ] Crítico independiente, antislop de textos, PRODUCT.md (nombre y logo) y documentar el sistema (cierre de fase 3).

### Notas para implementar (propietario, 30-11-2026)
- Imagen de la ficha de movimiento: el icono de MT del color de su tipo (como hace WikiDex), no la clase.
- Capturas: por defecto la Pokédex regional del juego que se juega, con opción de ver la nacional; una lista por edición en una base de datos local propia, sin cuentas.
- Todo se limita a la edición elegida en la barra; nada de tablas que comparen ediciones.
