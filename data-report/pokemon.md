# Informe de Pokémon y movimientos

## Recuentos

- Pokémon: 649 formas base o sin formas, 668 entradas
- Movimientos: 559
- Modelos: activados
- Notas resueltas por regex: 306
- nota: 43 consultas, 43 resueltas por el modelo, 0 sin respuesta
- evolucion: 171 consultas, 169 resueltas por el modelo, 2 sin respuesta
- obtencion: 549 consultas, 522 resueltas por el modelo, 27 sin respuesta

## Por campo

### Obtención por juego (formas base)

| | ok | igualQue | no_disponible | sin_datos_en_origen | sin_estructurar | total |
|---|---:|---:|---:|---:|---:|---:|
| rojo | 149 (23.0%) | 0 (0.0%) | 498 (76.7%) | 0 (0.0%) | 2 (0.3%) | 649 |
| azul | 41 (6.3%) | 108 (16.6%) | 498 (76.7%) | 0 (0.0%) | 2 (0.3%) | 649 |
| amarillo | 90 (13.9%) | 57 (8.8%) | 498 (76.7%) | 0 (0.0%) | 4 (0.6%) | 649 |
| oro | 223 (34.4%) | 27 (4.2%) | 398 (61.3%) | 0 (0.0%) | 1 (0.2%) | 649 |
| plata | 30 (4.6%) | 220 (33.9%) | 398 (61.3%) | 0 (0.0%) | 1 (0.2%) | 649 |
| cristal | 120 (18.5%) | 130 (20.0%) | 398 (61.3%) | 0 (0.0%) | 1 (0.2%) | 649 |
| rubi | 369 (56.9%) | 16 (2.5%) | 263 (40.5%) | 0 (0.0%) | 1 (0.2%) | 649 |
| zafiro | 21 (3.2%) | 365 (56.2%) | 263 (40.5%) | 0 (0.0%) | 0 (0.0%) | 649 |
| esmeralda | 75 (11.6%) | 311 (47.9%) | 263 (40.5%) | 0 (0.0%) | 0 (0.0%) | 649 |
| rojofuego | 263 (40.5%) | 122 (18.8%) | 263 (40.5%) | 0 (0.0%) | 1 (0.2%) | 649 |
| verdehoja | 30 (4.6%) | 355 (54.7%) | 263 (40.5%) | 0 (0.0%) | 1 (0.2%) | 649 |
| diamante | 485 (74.7%) | 5 (0.8%) | 156 (24.0%) | 0 (0.0%) | 3 (0.5%) | 649 |
| perla | 49 (7.6%) | 443 (68.3%) | 156 (24.0%) | 0 (0.0%) | 1 (0.2%) | 649 |
| platino | 158 (24.3%) | 333 (51.3%) | 156 (24.0%) | 0 (0.0%) | 2 (0.3%) | 649 |
| heartgold | 376 (57.9%) | 110 (16.9%) | 156 (24.0%) | 0 (0.0%) | 7 (1.1%) | 649 |
| soulsilver | 57 (8.8%) | 434 (66.9%) | 156 (24.0%) | 0 (0.0%) | 2 (0.3%) | 649 |
| negro | 591 (91.1%) | 58 (8.9%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 649 |
| blanco | 125 (19.3%) | 524 (80.7%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 649 |
| negro2 | 382 (58.9%) | 261 (40.2%) | 0 (0.0%) | 0 (0.0%) | 6 (0.9%) | 649 |
| blanco2 | 47 (7.2%) | 602 (92.8%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 649 |
| colosseum | 144 (22.2%) | 26 (4.0%) | 476 (73.3%) | 0 (0.0%) | 3 (0.5%) | 649 |
| xd | 198 (30.5%) | 43 (6.6%) | 408 (62.9%) | 0 (0.0%) | 0 (0.0%) | 649 |
| battle-revolution | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 649 (100.0%) | 0 (0.0%) | 649 |

### Condición de evolución por generación (formas base, ramas con condición)

| | ok | igualQue | no_disponible | sin_datos_en_origen | sin_estructurar | total |
|---|---:|---:|---:|---:|---:|---:|
| 1 | 206 (23.5%) | 0 (0.0%) | 670 (76.5%) | 0 (0.0%) | 0 (0.0%) | 876 |
| 2 | 353 (40.3%) | 0 (0.0%) | 523 (59.7%) | 0 (0.0%) | 0 (0.0%) | 876 |
| 3 | 522 (59.6%) | 0 (0.0%) | 352 (40.2%) | 0 (0.0%) | 2 (0.2%) | 876 |
| 4 | 688 (78.5%) | 0 (0.0%) | 186 (21.2%) | 0 (0.0%) | 2 (0.2%) | 876 |
| 5 | 874 (99.8%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 2 (0.2%) | 876 |

### Nivel por juego (todas las entradas)

| | ok | igualQue | no_disponible | sin_datos_en_origen | sin_estructurar | total |
|---|---:|---:|---:|---:|---:|---:|
| rojo | 151 (22.6%) | 0 (0.0%) | 517 (77.4%) | 0 (0.0%) | 0 (0.0%) | 668 |
| azul | 0 (0.0%) | 151 (22.6%) | 517 (77.4%) | 0 (0.0%) | 0 (0.0%) | 668 |
| amarillo | 32 (4.8%) | 119 (17.8%) | 517 (77.4%) | 0 (0.0%) | 0 (0.0%) | 668 |
| oro | 251 (37.6%) | 0 (0.0%) | 417 (62.4%) | 0 (0.0%) | 0 (0.0%) | 668 |
| plata | 0 (0.0%) | 251 (37.6%) | 417 (62.4%) | 0 (0.0%) | 0 (0.0%) | 668 |
| cristal | 163 (24.4%) | 88 (13.2%) | 417 (62.4%) | 0 (0.0%) | 0 (0.0%) | 668 |
| rubi | 377 (56.4%) | 9 (1.3%) | 282 (42.2%) | 0 (0.0%) | 0 (0.0%) | 668 |
| zafiro | 0 (0.0%) | 386 (57.8%) | 282 (42.2%) | 0 (0.0%) | 0 (0.0%) | 668 |
| esmeralda | 372 (55.7%) | 14 (2.1%) | 282 (42.2%) | 0 (0.0%) | 0 (0.0%) | 668 |
| rojofuego | 372 (55.7%) | 14 (2.1%) | 282 (42.2%) | 0 (0.0%) | 0 (0.0%) | 668 |
| verdehoja | 1 (0.1%) | 385 (57.6%) | 282 (42.2%) | 0 (0.0%) | 0 (0.0%) | 668 |
| diamante | 484 (72.5%) | 14 (2.1%) | 170 (25.4%) | 0 (0.0%) | 0 (0.0%) | 668 |
| perla | 0 (0.0%) | 498 (74.6%) | 170 (25.4%) | 0 (0.0%) | 0 (0.0%) | 668 |
| platino | 500 (74.9%) | 5 (0.7%) | 163 (24.4%) | 0 (0.0%) | 0 (0.0%) | 668 |
| heartgold | 487 (72.9%) | 18 (2.7%) | 163 (24.4%) | 0 (0.0%) | 0 (0.0%) | 668 |
| soulsilver | 0 (0.0%) | 505 (75.6%) | 163 (24.4%) | 0 (0.0%) | 0 (0.0%) | 668 |
| negro | 651 (97.5%) | 12 (1.8%) | 5 (0.7%) | 0 (0.0%) | 0 (0.0%) | 668 |
| blanco | 0 (0.0%) | 663 (99.3%) | 5 (0.7%) | 0 (0.0%) | 0 (0.0%) | 668 |
| negro2 | 660 (98.8%) | 8 (1.2%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 668 |
| blanco2 | 0 (0.0%) | 668 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 668 |
| colosseum | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 668 (100.0%) | 0 (0.0%) | 668 |
| xd | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 668 (100.0%) | 0 (0.0%) | 668 |
| battle-revolution | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 668 (100.0%) | 0 (0.0%) | 668 |

### Stats por generación (todas las entradas)

| | ok | igualQue | no_disponible | sin_datos_en_origen | sin_estructurar | total |
|---|---:|---:|---:|---:|---:|---:|
| 1 | 151 (22.6%) | 0 (0.0%) | 517 (77.4%) | 0 (0.0%) | 0 (0.0%) | 668 |
| 2 | 251 (37.6%) | 0 (0.0%) | 417 (62.4%) | 0 (0.0%) | 0 (0.0%) | 668 |
| 3 | 389 (58.2%) | 0 (0.0%) | 279 (41.8%) | 0 (0.0%) | 0 (0.0%) | 668 |
| 4 | 505 (75.6%) | 0 (0.0%) | 163 (24.4%) | 0 (0.0%) | 0 (0.0%) | 668 |
| 5 | 668 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 668 |

## Listas

### Lo sin_estructurar (página · campo: juego o generación) (23)

- bulbasaur · obtención: amarillo, heartgold
- charmander · obtención: heartgold
- squirtle · obtención: heartgold
- spearow · obtención: heartgold
- psyduck · obtención: rojo, azul, amarillo
- jynx · obtención: rojo, azul, rojofuego, verdehoja
- magmar · obtención: amarillo
- snorlax · obtención: oro, plata, cristal, heartgold, soulsilver
- dratini · obtención: amarillo
- togepi · obtención: negro2, colosseum
- mareep · obtención: colosseum
- scizor · obtención: colosseum
- lugia · obtención: negro2
- ho-oh · obtención: negro2
- zigzagoon · obtención: rubi
- nincada→shedinja · evolución: Gen 3, Gen 4, Gen 5
- ninjask→shedinja · evolución: Gen 3, Gen 4, Gen 5
- electivire · obtención: diamante, perla, platino, heartgold, soulsilver
- dialga · obtención: negro2
- heatran · obtención: diamante, heartgold
- manaphy · obtención: diamante, platino
- thundurus · obtención: negro2
- landorus · obtención: negro2

### Nombres de movimiento sin resolver en las listas de MT y MO (0)


### Subpáginas que no existen (0)


### Páginas de las listas que no existen (0)


### Páginas de movimientos sin Cuadro Movimiento (omitidas) (21)

- Brío oscuro
- Bruma oscura
- Carga oscura
- Cielo oscuro
- Cortaviento
- Fin oscuro
- Fuego oscuro
- Hielo oscuro
- Miedo oscuro
- Mitad oscura
- Muda oscura
- Ocaso oscuro
- Onda oscura
- Rabia oscura
- Rayo oscuro
- Sablazo
- Salpicón
- Soplo oscuro
- Tifón oscuro
- Traba oscura
- Vigor oscuro

### Avisos (6)

- Clave de lugar ambigua: «ruta de la victoria»
- Clave de lugar ambigua: «torre de batalla»
- Ariados · mt gen5: MT81 con nota ignorada «Ariados solo puede aprender la MT81 en Pokémon Negro 2 y Pokémon Blanco 2.»
- Cabeza de Hierro · efecto: 2 bloques sin rango de generaciones
- Pulso Nocturno/Pulso Noche · efecto: 2 bloques sin rango de generaciones
- Teletransporte · efecto: 3 bloques sin rango de generaciones

### Objetos sin sprite (0)


### Pokédex regional corregida con PokeAPI (detalle en conflictos.md) (26)

- arbok · heartgold: sin número → 51
- nidorina · heartgold: sin número → 96
- poliwrath · heartgold: sin número → 74
- victreebel · heartgold: sin número → 66
- slowbro · heartgold: sin número → 81
- flaaffy · heartgold: sin número → 54
- skiploom · heartgold: sin número → 68
- slowking · heartgold: sin número → 82
- pineco · heartgold: sin número → 93
- dunsparce · heartgold: sin número → 52
- steelix · heartgold: sin número → 63
- arbok · soulsilver: sin número → 51
- nidorina · soulsilver: sin número → 96
- poliwrath · soulsilver: sin número → 74
- victreebel · soulsilver: sin número → 66
- slowbro · soulsilver: sin número → 81
- flaaffy · soulsilver: sin número → 54
- skiploom · soulsilver: sin número → 68
- slowking · soulsilver: sin número → 82
- pineco · soulsilver: sin número → 93
- dunsparce · soulsilver: sin número → 52
- steelix · soulsilver: sin número → 63
- drifblim · negro2: 208 → 209
- victini · negro2: sin número → 0
- drifblim · blanco2: 208 → 209
- victini · blanco2: sin número → 0
