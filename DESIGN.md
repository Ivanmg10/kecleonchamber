---
name: The Kecleon Chamber
description: Referencia de Gen I–V y Orre organizada por el juego que juegas; la interfaz toma el color de esa edición.
colors:
  ground-oscuro: "#0f1311"
  panel-oscuro: "#161b18"
  panel2-oscuro: "#1c221f"
  ink-oscuro: "#eef1ee"
  mut-oscuro: "#a4ada7"
  rule-oscuro: "#2a322d"
  diff-oscuro: "#e3b04b"
  diff-wash-oscuro: "#2e2512"
  ground-claro: "#eef0ee"
  panel-claro: "#ffffff"
  panel2-claro: "#f6f7f5"
  ink-claro: "#141a16"
  mut-claro: "#56605a"
  rule-claro: "#d9ddd9"
  diff-claro: "#8a5a00"
  diff-wash-claro: "#fbedcd"
  esmeralda-ed-oscuro: "#2a9d68"
  esmeralda-ed-ink-oscuro: "#04140c"
  esmeralda-ed-text-oscuro: "#6fd3a4"
  esmeralda-ed-wash-oscuro: "#16291f"
  esmeralda-ed-claro: "#177a4f"
  esmeralda-ed-ink-claro: "#ffffff"
  esmeralda-ed-text-claro: "#11663f"
  esmeralda-ed-wash-claro: "#e3f0e8"
  tinta-tipo-oscura: "#111511"
  tinta-tipo-clara: "#ffffff"
typography:
  portada:
    fontFamily: "Epilogue, system-ui, sans-serif"
    fontSize: "clamp(34px, 5vw, 56px)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.03em"
  registro:
    fontFamily: "Epilogue, system-ui, sans-serif"
    fontSize: "52px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.025em"
  pagina:
    fontFamily: "Epilogue, system-ui, sans-serif"
    fontSize: "44px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.025em"
  bloque:
    fontFamily: "Epilogue, system-ui, sans-serif"
    fontSize: "26px"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.015em"
  subbloque:
    fontFamily: "Epilogue, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.2
  texto:
    fontFamily: "Albert Sans, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  secundario:
    fontFamily: "Albert Sans, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.5
  catalogo:
    fontFamily: "Fragment Mono, ui-monospace, monospace"
    fontSize: "72px"
    fontWeight: 400
    lineHeight: 0.9
    letterSpacing: "-0.05em"
  cifra:
    fontFamily: "Fragment Mono, ui-monospace, monospace"
    fontSize: "12px"
    fontWeight: 400
    fontFeature: "tnum"
rounded:
  sm: "6px"
  md: "10px"
  lg: "14px"
  pildora: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "24px"
  xl: "36px"
  bloque: "44px"
components:
  chip-tipo:
    backgroundColor: "{colors.tinta-tipo-oscura}"
    textColor: "{colors.tinta-tipo-clara}"
    rounded: "{rounded.sm}"
    padding: "0 10px"
    height: "24px"
  cabecera-registro:
    backgroundColor: "{colors.esmeralda-ed-wash-oscuro}"
    textColor: "{colors.ink-oscuro}"
    rounded: "{rounded.lg}"
    padding: "24px 28px 34px"
  tarjeta:
    backgroundColor: "{colors.panel-oscuro}"
    textColor: "{colors.ink-oscuro}"
    rounded: "{rounded.lg}"
    padding: "10px 14px"
  estado:
    textColor: "{colors.mut-oscuro}"
    rounded: "{rounded.md}"
    padding: "12px 16px"
  pestana-companero:
    backgroundColor: "{colors.esmeralda-ed-oscuro}"
    textColor: "{colors.esmeralda-ed-ink-oscuro}"
    rounded: "{rounded.sm}"
    height: "44px"
---

# Design System: The Kecleon Chamber

Este documento describe el sistema **tal como está construido** en los prototipos aprobados de `design/propuestas/c2/` (`c.css`, `c.js`, `catsym.js`, `ficha.js` y las páginas). Cuando el texto y los prototipos no coincidan, mandan los prototipos; avisa y se corrige este documento. Lo que no está construido se marca como **pendiente**: no se inventa aquí.

Los nombres de token (`--ground`, `--ed-wash`…) son los de `c.css`. La #2 los lleva a la app con los mismos nombres.

## Overview

**Creative North Star: «La piel de Kecleon»**

Kecleon cambia de color según dónde está. La web hace lo mismo: una base neutra y sobria, casi verde-negra, que toma el color de la edición que juegas (Esmeralda, Rubí, Rojo Fuego, Colosseum…). Cambias de juego en la barra y cambian a la vez la cabeza del logo, el fondo de las cabeceras, los números de catálogo, los sprites y todo dato que se enseña. Lo que no cambia es la forma: el zigzag de su barriga, usado como motivo gráfico en unos pocos sitios fijos.

Es una herramienta para consultar con el juego en marcha, así que la base es muy legible y densa donde hace falta (encuentros, objetos, entrenadores, movimientos) y con más aire en lo que se lee con calma (cabecera de ficha, evolución). El alma de juego la ponen los sprites pixelados del juego elegido, a tamaños enteros, y los símbolos oficiales; nunca una fuente pixel en el texto.

Todo se limita a la edición elegida. No hay tablas que comparen ediciones: si algo no existe en tu juego, se dice.

**Key Characteristics:**

- Base neutra en dos temas; el color lo pone la edición (`--ed`, `--ed-ink`, `--ed-text`, `--ed-wash`).
- Zigzag de Kecleon como motivo: borde dentado de cabeceras, subrayado del buscador, barras de características y de progreso.
- Sprites del juego elegido a escala entera (32, 64, 128) con `image-rendering: pixelated`.
- Tres familias con papeles fijos: Epilogue para títulos, Albert Sans para texto, Fragment Mono solo para cifras y números de catálogo.
- Datos a la vista. En la ficha de Pokémon, el selector de movimientos muestra un método cada vez. Las pestañas siempre están visibles, se quedan fijas arriba al bajar y recuerdan el método en el navegador. Lo que se recorta se ve entero al pasar el ratón o al enfocar.
- Modo compañero para pantallas de 480 px de alto o menos (AYN Thor, móvil en horizontal). Las pestañas de ficha y la cabecera de registro compacta también se activan a 760 px de ancho o menos.

## Colors

Neutros verdosos muy apagados en los dos temas; un solo acento, el de la edición, que cambia entero con ella. El oscuro es el tema por defecto.

### Neutral (por tema)

| Token | Oscuro | Claro | Uso |
|---|---|---|---|
| `--ground` | `#0f1311` | `#eef0ee` | Fondo de la página |
| `--panel` | `#161b18` | `#ffffff` | Tarjetas, tablas, barra (degradado del fondo bajo la barra) |
| `--panel2` | `#1c221f` | `#f6f7f5` | Hover de filas y botones, cabecera de tabla, popovers |
| `--ink` | `#eef1ee` | `#141a16` | Texto principal, anillo de foco |
| `--mut` | `#a4ada7` | `#56605a` | Texto secundario, iconos en reposo |
| `--rule` | `#2a322d` | `#d9ddd9` | Bordes y separadores (decorativos, no informativos) |
| `--diff` | `#e3b04b` | `#8a5a00` | Ocre de «distinto»: hoy solo lo usan restos de comparación y la nota «Movimiento oscuro» |
| `--diff-wash` | `#2e2512` | `#fbedcd` | Fondo del ocre |
| `--sesion` | `#3cba74` | `#1d8049` | Sesión iniciada, independiente de la edición |

Con sintaxis de color relativo, `--ground`, `--panel`, `--panel2` y `--rule` se tiñen con la edición (#17): conservan la luminosidad (L en oklab) de estos valores y toman el croma de `--ed` multiplicado por un factor. Los valores de la tabla son la base y lo que ve un navegador sin esa sintaxis.

| Token | Oscuro: L · factor | Claro: L · factor |
|---|---|---|
| `--ground` | 0,1816 · 0,12 | 0,9531 · 0,12 |
| `--panel` | 0,2157 · 0,13 | 1 · 0,04 |
| `--panel2` | 0,2448 · 0,14 | 0,9748 · 0,08 |
| `--rule` | 0,3077 · 0,2 | 0,8933 · 0,2 |

`body` lleva un degradado: `--panel` en los primeros 32 px que se funde con `--ground` a los 200 px. Es el «paso suave» de la barra a la página que pidió el propietario en lugar de una franja.

### Color de la edición

Cada edición define cuatro tokens. `--ed` es el color de la edición (relleno de barras, borde de lo actual, cabeza del logo); `--ed-ink` es el texto sobre `--ed`; `--ed-text` es `--ed` ajustado para texto (números de catálogo, enlaces); `--ed-wash` es el fondo tintado (cabeceras, elemento actual).

| Edición | Tema | `--ed` | `--ed-ink` | `--ed-text` | `--ed-wash` |
|---|---|---|---|---|---|
| **Esmeralda** (por defecto) | oscuro | `#2a9d68` | `#04140c` | `#6fd3a4` | `#1a2d23` |
| | claro | `#177a4f` | `#ffffff` | `#11663f` | `#e3f0e8` |
| **Rubí** | oscuro | `#dc555b` | `#1c0405` | `#ff9196` | `#301819` |
| | claro | `#b8282f` | `#ffffff` | `#a3222a` | `#f8e3e4` |
| **Zafiro** | oscuro | `#4a7fd6` | `#040a18` | `#93b6ff` | `#152237` |
| | claro | `#2756a6` | `#ffffff` | `#2756a6` | `#e2e9f6` |
| **Rojo Fuego** | oscuro | `#e0653f` | `#1a0803` | `#ff9e7e` | `#301c13` |
| | claro | `#c2401f` | `#ffffff` | `#a8361a` | `#fae6df` |
| **Verde Hoja** | oscuro | `#5fa83a` | `#081204` | `#a6dc83` | `#1c2a13` |
| | claro | `#3f7f22` | `#ffffff` | `#356b1c` | `#e6f1df` |
| **Colosseum** (Orre) | oscuro | `#c08a3e` | `#1a1004` | `#e8b86a` | `#2e2417` |
| | claro | `#8f5f17` | `#ffffff` | `#7a4f10` | `#f6ecdc` |
| **XD** (Orre) | oscuro | `#9a76d4` | `#120b1e` | `#cdb7f6` | `#292038` |
| | claro | `#7b50b9` | `#ffffff` | `#6941a1` | `#f1ebfd` |
| **Rojo** | oscuro | `#d95446` | `#210503` | `#feb5aa` | `#381d18` |
| | claro | `#b63328` | `#ffffff` | `#a52018` | `#ffebe8` |
| **Azul** | oscuro | `#288dd4` | `#001120` | `#9cd1fe` | `#11283a` |
| | claro | `#036eae` | `#ffffff` | `#015f98` | `#e4f2fe` |
| **Amarillo** | oscuro | `#e5c226` | `#140f00` | `#e1ca72` | `#2c2508` |
| | claro | `#7c6702` | `#ffffff` | `#6c5901` | `#f6f0da` |
| **Oro** | oscuro | `#dea645` | `#170d00` | `#ebc486` | `#312308` |
| | claro | `#8b6001` | `#ffffff` | `#785305` | `#fceeda` |
| **Plata** | oscuro | `#7b8895` | `#0b1015` | `#c2ccd6` | `#23262a` |
| | claro | `#5e6a77` | `#ffffff` | `#505c69` | `#edf0f4` |
| **Cristal** | oscuro | `#0a999f` | `#001314` | `#8cdade` | `#092b2d` |
| | claro | `#02787d` | `#ffffff` | `#08686c` | `#dcf6f7` |
| **Diamante** | oscuro | `#4790b3` | `#01121b` | `#a2d3ed` | `#152832` |
| | claro | `#267194` | `#ffffff` | `#116384` | `#e2f3fd` |
| **Perla** | oscuro | `#bd687d` | `#20050c` | `#f7b6c4` | `#351d23` |
| | claro | `#9c4b60` | `#ffffff` | `#8c3d52` | `#feebee` |
| **Platino** | oscuro | `#91856b` | `#130f06` | `#d3cab6` | `#29251e` |
| | claro | `#74674f` | `#ffffff` | `#655941` | `#f3f0e9` |
| **Oro HeartGold** | oscuro | `#e09036` | `#1a0b00` | `#f7be86` | `#34210c` |
| | claro | `#965802` | `#ffffff` | `#824c03` | `#ffeddc` |
| **Plata SoulSilver** | oscuro | `#698c9b` | `#051117` | `#b6cfda` | `#1e272b` |
| | claro | `#4c6f7d` | `#ffffff` | `#3e606e` | `#e9f2f6` |
| **Negro** | oscuro | `#81878d` | `#0e1012` | `#c7cbd0` | `#242628` |
| | claro | `#646970` | `#ffffff` | `#565b62` | `#eff0f2` |
| **Blanco** | oscuro | `#8c857f` | `#110f0d` | `#cfc9c5` | `#272524` |
| | claro | `#6e6762` | `#ffffff` | `#605954` | `#f2f0ee` |
| **Negro 2** | oscuro | `#5d8ea2` | `#011219` | `#aed1df` | `#1b282d` |
| | claro | `#407083` | `#ffffff` | `#326274` | `#e6f3f8` |
| **Blanco 2** | oscuro | `#ae785a` | `#1d0901` | `#eac1ab` | `#312218` |
| | claro | `#8e5b3d` | `#ffffff` | `#7f4d30` | `#fcede5` |
| **Battle Revolution (Orre)** | oscuro | `#6a88b0` | `#05101e` | `#b6cdeb` | `#1e2631` |
| | claro | `#4e6b91` | `#ffffff` | `#405c82` | `#e9f1fc` |

Se aplican en `<html>` con `:root[data-ed="…"]` y `:root[data-theme="light"][data-ed="…"]`; Esmeralda vive en `:root` sin selector. El script de inicio del layout raíz pone `data-ed` antes de pintar (con el juego de la ruta, si no el de la cookie `kc-juego`, si no Esmeralda), y `EdicionEnRaiz` lo actualiza al navegar.

Las 16 ediciones de Gen I, II, IV, V y Battle Revolution se aprobaron en la #2 (`c2/ediciones.html`): salen de un tono por juego y cumplen los mismos mínimos que las siete primeras (tinta sobre `--ed` ≥ 4,7; `--ed` sobre `--panel` ≥ 4,2; `--ed-text` sobre `--ed-wash` ≥ 5,4). Negro y Blanco son grises, como sus carátulas. XD es morado desde la #17, por decisión del propietario.

### Bandas por método de encuentro

Fondos de fila de la tabla de encuentros, mezclados con `--panel` en oklab, así que funcionan en los dos temas:

| Token | Mezcla | Método |
|---|---|---|
| `--m-hierba` | `#86a23e` al 14 % | Hierba (verde apagado) |
| `--m-surf` | `#2f80d6` al 22 % | Surf (azul) |
| `--m-buceo` | `#1c3f8f` al 38 % (18 % en claro) | Buceo (azul oscuro). Definido, aún sin usar en ninguna página |
| `--m-pesca` | `#57b2ec` al 13 % | Pesca (azul claro) |

### Tipos Pokémon

Colores canónicos, con la tinta comprobada para cada uno. Son **datos**, no interfaz: por eso Dragón, Veneno, Fantasma y Volador pueden ser morados aunque el morado esté prohibido en la interfaz.

| Tipo | `--t` | `--t-ink` | Contraste | | Tipo | `--t` | `--t-ink` | Contraste |
|---|---|---|---|---|---|---|---|---|
| Normal | `#A8A878` | `#111511` | 7,49 | | Volador | `#A890F0` | `#111511` | 6,95 |
| Fuego | `#F08030` | `#111511` | 6,88 | | Psíquico | `#F85888` | `#111511` | 5,92 |
| Agua | `#6890F0` | `#111511` | 6,00 | | Bicho | `#A8B820` | `#111511` | 8,38 |
| Planta | `#78C850` | `#111511` | 8,93 | | Roca | `#B8A038` | `#111511` | 7,13 |
| Eléctrico | `#F8D030` | `#111511` | 12,34 | | Fantasma | `#705898` | `#ffffff` | 5,94 |
| Hielo | `#98D8D8` | `#111511` | 11,54 | | Dragón | `#7038F8` | `#ffffff` | 5,82 |
| Lucha | `#C03028` | `#ffffff` | 5,68 | | Siniestro | `#705848` | `#ffffff` | 6,61 |
| Veneno | `#A040A0` | `#ffffff` | 5,62 | | Acero | `#B8B8D0` | `#111511` | 9,48 |
| Tierra | `#E0C068` | `#111511` | 10,45 | | | | | |

El helper `C.type(nombre)` (en `c.js`) acepta el nombre en cualquier caja y pinta `<span class="type" style="--t:…;--t-ink:…">`.

### Contraste comprobado

Peores casos entre las 23 ediciones, sobre las superficies teñidas. Lo comprueba `src/lib/contraste.test.ts` en `npm test`.

| Par | Oscuro | Claro |
|---|---|---|
| `--ink` sobre `--ground` | 16,41 (Cristal) | 15,26 (Rubí) |
| `--ink` sobre `--panel` | 15,27 (Cristal) | 17,41 (Rojo) |
| `--ink` sobre `--panel2` | 14,16 (Cristal) | 16,28 (Rubí) |
| `--ink` sobre `--ed-wash` | 12,78 (Esmeralda) | 14,38 (Rubí) |
| `--mut` sobre `--ground` | 8,11 (Cristal) | 5,64 (Rubí) |
| `--mut` sobre `--panel` | 7,54 (Cristal) | 6,44 (Rojo) |
| `--mut` sobre `--panel2` | 6,99 (Cristal) | 6,02 (Rubí) |
| `--mut` sobre `--ed-wash` | 6,31 (Esmeralda) | 5,32 (Rubí) |
| `--ed-text` sobre `--ground` | 8,75 (Rubí) | 5,61 (Verde Hoja) |
| `--ed-text` sobre `--panel` | 8,14 (Rubí) | 6,38 (Verde Hoja) |
| `--ed-text` sobre `--ed-wash` | 7,67 (Rubí) | 5,44 (Rojo Fuego) |
| `--ed-ink` sobre `--ed` | 4,88 (Rojo) | 4,92 (Verde Hoja) |
| `--ed` sobre `--panel`, como gráfico | 4,40 (Zafiro) | 4,89 (Verde Hoja) |
| `--mut` sobre las bandas hierba / surf / pesca | ≥ 5,91 | ≥ 5,02 |
| `--mut` sobre la banda de buceo | 6,27 | 4,71 |
| `--ink` sobre tarjeta de movimiento (peor tipo) | 10,83 | 13,57 |

Todo cumple AA.

### Named Rules

**La regla de la piel.** El único acento es el de la edición. Ningún componente tiene un color propio fuera de `--ed*`, los tipos, las bandas de método y las marcas de Orre.

**La regla del morado.** Nada de morado en la interfaz. Solo aparece en los chips y tarjetas de tipo, porque es el color canónico del dato. La otra excepción es el color de edición de XD (#17, decisión del propietario).

**La regla del rojo retirado.** El punto sin sesión es la única excepción de interfaz para `--kz` (`#e0524a` en oscuro y `#c0352d` en claro). El rojo de Orre (Pokémon oscuro y «Movimiento oscuro») es un dato.

**La regla sin etiqueta invertida.** Ningún bloque de fondo claro sobre el tema oscuro (la antigua `.label`), en ningún tema.

## Typography

**Títulos:** Epilogue 600–800 (respaldo `system-ui, sans-serif`)
**Texto:** Albert Sans 400–700 (respaldo `system-ui, sans-serif`)
**Cifras:** Fragment Mono 400 (respaldo `ui-monospace, monospace`)

**Carácter:** Epilogue, ancha y prieta, da a los títulos y los nombres un peso de catálogo. Albert Sans es neutra y clara a 13–15 px. Fragment Mono convierte cada número (nacional, de ruta, nivel, potencia) en un elemento de diseño.

### Hierarchy

| Papel | Estilo | Dónde | ≤ 760 px de ancho | Compañero |
|---|---|---|---|---|
| Portada | Logo con nombre (SVG en el `<h1>`, `aria-label` «The Kecleon Chamber»), 560px de ancho máx. | «The Kecleon Chamber» en la portada | igual | 96px de alto |
| Registro | Epilogue 800, 52px/1, −0,025em | h1 de ficha (Pokémon, lugar, objeto, movimiento) | 24px | 24px |
| Página | Epilogue 800, 44px/1, −0,025em | h1 de listados y herramientas (Pokédex, Lugares, Cría, Capturas) | 32px (Capturas 30) | 24px (Capturas 22) |
| Número de catálogo | Fragment Mono 400, 72px/0,9, −0,05em, `--ed-text` | 004, 104, contador de capturas (64px) | 26px en fichas, 40px en Capturas | 26px |
| Bloque | Epilogue 800, 26px/1,1, −0,015em; 44px arriba, 12 abajo | h2 de sección | oculto si lo sustituye una pestaña | igual que a ≤ 760px |
| Grupo | Epilogue 800, 22px/1,1 | h2 de grupos de lugares y categorías de objetos, nombre en resultado de búsqueda | igual | igual |
| Sub-bloque | Epilogue 700, 18px/1,2; 24px arriba, 8 abajo | h3 («Por nivel», «Revanchas», «Sur») | igual | 15px |
| Texto | Albert Sans 400, 15px/1,5 | Todo el texto corrido; párrafos a 60–70ch como máximo | igual | igual |
| Secundario | Albert Sans 13px, `--mut` | Rótulos de datos, «dónde», pies | igual | igual |
| Cifra | Fragment Mono 11–14px | Niveles, `#004`, Pot./Prec./PP, dinero, recuentos | igual | igual |
| Marca | Logo con nombre (SVG) a 80px de alto | «The Kecleon Chamber» en la barra | solo la cabeza, 28px | solo la cabeza, 28px |
| Buscador grande | Epilogue 700, 34px/1,2 | Campo de la portada | 24px | 20px |

### Named Rules

**La regla de la cifra.** Fragment Mono solo para números (catálogo, niveles, potencia, dinero, recuentos, numerales de generación). Nunca para palabras.

**La regla de la tabla.** Toda tabla lleva `font-variant-numeric: tabular-nums`.

**La regla sin pixel en el texto.** Lo pixelado son los sprites y los símbolos de clase. El texto, nunca.

**La regla sin antetítulo.** Ningún rótulo pequeño encima de un título. El número de catálogo va al lado, como elemento propio.

## Layout

- **Pokédex**. La rejilla ocupa todo el ancho y entra por filas como en Capturas. El panel empieza cerrado salvo al volver con un fragmento nacional válido. Un clic abre la ficha y otro en la misma tesela la cierra. Las flechas mueven el foco y solo cambian la ficha si ya está abierta. Esc y el botón de cierre devuelven el foco a la tesela. El cajón fijo de 340px (280px en compañero) flota a la derecha sobre la rejilla. A ≤ 700px aparece una hoja inferior con resumen, «Más» y cierre. Entran desde la derecha o desde abajo en 240ms y salen en 180ms. Al cambiar de Pokémon, las secciones entran escalonadas. El interruptor Sprite/Icono recuerda la vista en `kc:vista-pokedex`. Un zigzag vertical lo separa del desplegable de tipo, nuevo uso del zigzag pedido por el propietario. Un clic fuera del cajón (o de la hoja) lo cierra; el sprite de la escena es un enlace a la ficha y crece un 6 % al pasar el ratón. El botón cerrar es un círculo de 32px (área de 44px) sobre la escena, en `--mut` que pasa a `--ink`. En las estadísticas compactas el total va sin línea separadora.
- **Filtro de tipo de la Pokédex**. La fila «Todos los tipos» muestra el total de la base activa. Debajo, una rejilla de tres columnas muestra cada tipo con su chip, su recuento y el icono de menú del primer Pokémon de ese tipo en orden regional. Si el juego carece de Pokédex regional se usa el orden nacional. Al cambiar de base se actualizan los recuentos y se conservan los iconos.
  La rejilla usa `tabindex` móvil. La vuelta desde la ficha con `#<nacional>` centra su tesela.
- **Explorador** (fichas de Pokémon y de lugar): rejilla `300px | 1fr`. La lista lateral es `sticky`, con scroll propio (`max-height: calc(100vh - var(--barra-alto, 0px))`), filas de 44px con icono de 32px, número y nombre. A ≤ 1100px de ancho la lista se oculta y aparece encima del registro el enlace «Pokédex nacional» / «Lugares de Hoenn» con el icono volver.
- **Registro:** `padding: 24px 36px 48px`. Bloques separados 44px.
- **Página** (listados y herramientas): `max-width: 1360px`, centrada, `padding: 28px 36px 48px`.
- **Facetas:** una sola fila de pestañas en zigzag, con el mismo trazo y el mismo tramo deslizante que en Lugares. Si no cabe, se desplaza horizontalmente. La Pokédex la usa para elegir entre regional y nacional cuando hay regional. En compañero la mantienen la Pokédex, Capturas y Eventos. Las Formas la ocultan.
- **Ficha de Pokémon, de arriba abajo:** cabecera → evolución y características lado a lado (`2fr | 1fr` a ≥ 1301px; apiladas por debajo) → obtención en tu edición → movimientos en tu edición con selector de método (Por nivel, MT y MO, Huevo, Tutor, Especiales) → pie de fuentes.
- **Ficha de lugar.** Tras la cabecera van «Pokémon oscuros» (en Orre, si los hay), «Encuentros», «Entrenadores», «Objetos» por zonas, «Tiendas» si las hay y el pie. En edificios sin encuentros se omite «Encuentros». Con pestañas se abre la primera con datos del juego elegido o, si ninguna tiene datos, la primera visible.
- **Rejillas de tarjetas.** `repeat(auto-fill, minmax(min(N, 100%), 1fr))` con N = 520 (cadenas de «Hace evolucionar» en la página de objeto, 24px de hueco), 520 (filas de la página de Objetos, MT y MO incluidas, 28px de hueco), 330 (movimientos), 320 (obtención), 300 (entrenadores, grupos huevo), 280 (fichas de evento, apariciones de un oscuro), 260 (padres), 240 (tiendas), 180 (Pokémon que aprenden), 76 (capturas y Pokédex). Lugares y Objetos se rellenan por columnas de arriba abajo, con N=520 y 28px de hueco. Hueco de 6–8px en listas densas y 12px en tarjetas. Los encuentros y los oscuros del lugar fluyen en columnas de 340px mediante `columns`; si no llenan el ancho, el grupo se centra y el título sigue a la izquierda (`ColumnasCentradas`). Un método largo o una zona ancha ocupa todo el ancho y parte las columnas en tramos: las tarjetas de encima y de debajo se centran cada grupo por su cuenta.

### Espaciado

No hay escala con nombre en `c.css`; estos son los valores que se repiten: 4 y 6 (dentro de chips y filas densas), 8 (hueco de rejilla densa), 12 (hueco de tarjetas, padding de celdas), 16, 24 (padding de página en móvil y escritorio, separación de columnas), 28–36 (padding de cabecera y página), 44 (entre bloques). La #2 puede formalizarlos como escala sin cambiar los valores.

### Puntos de corte

| Condición | Qué cambia |
|---|---|
| ancho ≤ 1300 | Evolución y características se apilan |
| ancho ≤ 1100 | Fuera la lista lateral; aparece el enlace de vuelta |
| ancho ≤ 900 | Columnas dobles (`.two`) a una |
| ancho ≤ 760 | Barra en una fila con el buscador en un botón, solo la cabeza en la marca y padding 16/12 |
| **alto ≤ 480 o ancho ≤ 760** | **Pestañas de ficha y cabecera de registro compacta** con sprite pequeño y sin imagen de mapa. Por ancho se conservan la descripción y los datos salvo «Mapa» |
| ancho ≤ 620 | Encuentros compactos; el cruce de Cría pasa a vertical |
| ancho ≤ 480 | El control de juego enseña solo el Pokémon de portada |
| **alto ≤ 480** | **Modo compañero** completo. Se ocultan la descripción y los datos salvo en las fichas de movimiento |
| alto ≤ 480 y ancho ≥ 700 | Vuelve la lista lateral, a 240px |

Tamaños de referencia: 1440×900 (y 1280×800), 390×844, AYN Thor 832×412 (arriba) y 537×412 (abajo). Ninguno desborda en horizontal (comprobado en las 17 páginas, en los dos temas).

## Elevation & Depth

Plano por defecto. La profundidad la dan el tono (`--ground` → `--panel` → `--panel2`) y los bordes de 1px `--rule`. Las sombras aparecen solo en dos casos: lo que flota encima (panel de juegos, popovers) y la respuesta al pasar el ratón.

### Shadow Vocabulary

| Papel | Valor | Dónde |
|---|---|---|
| Panel flotante | `0 16px 40px rgb(0 0 0 / .4)` | Panel de juegos, Recientes, desplegable de sesión y panel del buscador |
| Popover | `0 8px 24px rgb(0 0 0 / .35)` | Movimientos del equipo de un entrenador, nota de objeto recortado |
| Elevación al pasar el ratón | `0 6px 18px rgb(0 0 0 / .22)` con `translateY(-2px)` | Ficha de entrenador, evento |
| Elevación de evolución | `0 8px 20px rgb(0 0 0 / .25)` con `translateY(-3px)` | Tarjeta de evolución |

### Named Rules

**La regla plana.** En reposo nada tiene sombra. Una sombra significa «esto flota» o «esto responde al ratón».

## Shapes

- **Radios:** `--r-sm` 6px (botones, chips de tipo, filas de lista), `--r` 10px (tarjetas de objeto y movimiento, tablas, popovers), `--r-lg` 14px (cabeceras, fichas de entrenador, resultados, paneles), 999px (píldoras: recientes, condiciones de evolución, etiquetas «Oculto»). Excepciones: 12px en la tarjeta de evolución y la imagen de lugar, 4px en `kbd` y etiquetas de juego.
- **El zigzag de Kecleon** es la forma de la marca. Hay dos piezas en `:root`:
  - `--zz`: trazo en zigzag de 16×8 (`M0 6 8 2 16 6`, trazo 2,5) que se usa como **máscara** repetida en horizontal; el color lo pone `background`.
  - `--teeth`: triángulo de 20×10 que se usa como máscara del **borde inferior dentado**.
- **Bordes discontinuos** (1,5px `--rule`) = hueco o ausencia: estados, sprite que falta (`.px-miss`), hueco del padre en Cría, «Sin datos en origen» dentro de tablas.
- **Píxel:** todo sprite y símbolo de clase con `image-rendering: pixelated` y a múltiplos enteros del original: Pokémon 64 o 128, iconos de menú 32, objetos 30 (MT de la ficha de movimiento a 120), entrenador 80, iconos del panel de juegos 40×30.
- **Sprites por juego** (PokeAPI/sprites): los del juego elegido. Iconos de menú de 32 px: los de Gen III, IV y V; en Gen I y II, que no tienen, los de Gen III. Colosseum y XD usan los sprites de Esmeralda y Battle Revolution los de Platino, porque PokeAPI no tiene los suyos. El pie de cada página dice de dónde salen.

### El zigzag: dónde sí y dónde no

| Sí | Cómo |
|---|---|
| Borde inferior de la cabecera de registro y de Capturas | `--teeth` en máscara; los dientes son del color de la propia cabecera (`--ed-wash` en oscuro, mezclado con un 14 % de `--ed` en claro) |
| Subrayado del buscador (barra, portada y página de búsqueda) | La barra usa una ficha con dientes de 12×6 px en el borde inferior, sin subrayado en zigzag. En la página de búsqueda la máscara `--zz` está oculta en reposo y visible al pasar el ratón o al enfocar. En portada, un canvas dibuja el zigzag bajo una máscara fija que difumina los extremos. En ambas, el periodo y la altura del zigzag son 12×6 en modo compañero y 20×10 fuera de ese modo |
| Barras de características | `.zb`: zigzag de 8px; pista `--ink` al 14 %, relleno `--ed` |
| Barra de progreso de Capturas | `.trk-bar`: zigzag de 10px con el mismo esquema |

| No | Por qué |
|---|---|
| Franja bajo la barra superior | La quitó el propietario: paso suave con el degradado del `body` |
| Control de juego de la barra | `.gen.game .zz{display:none}` |
| En rojo, solo el punto sin sesión | Ver «La regla del rojo retirado» |
| Como relleno o fondo de bloques | Es una línea o un borde, nunca una textura de fondo |

## Components

### Barra superior (`C.mountBar`)

La barra permanece fija arriba en toda la web. Al pasar de 24px de desplazamiento se compacta a 64px en 320ms: el logo con nombre se encoge y se desvanece hacia la izquierda mientras la cabeza de 28px aparece en su sitio, y el buscador se desliza a la par y marca el borde inferior con `--rule`. A ≤ 760px ya mide 64px. En compañero conserva su altura de 48px, se oculta al bajar más allá de su altura y reaparece al subir. `--barra-alto` indica la altura visible (0 al ocultarse) y sitúa el cajón, las pestañas y la lista lateral bajo la barra.

- **Escritorio:** una fila de 92px de alto como mínimo, `padding: 0 24px`, `gap: 16px`, fondo opaco `--ground`. En orden: marca, buscador (flexible, máx. 520px), y a la derecha el control de juego, Recientes y el botón de tema.
- **Marca:** El logo con nombre del propietario (`LogoNombre`, `design/logo/logo.svg`): cabeza maciza en `--ed` y letras en `--ink`, a 80px de alto. A ≤ 760px y en compañero, solo la cabeza (`Logo`) a 28px. Al pasar el ratón la cabeza pasa a `--ed-text` en 250 ms; no se mueve. Enlace a la portada, ≥ 44×44, `aria-label="The Kecleon Chamber, portada"`. No sale en la portada.
- **Favicon e imagen para compartir:** `src/app/icon.svg` es la cabeza, oscura (#141a16) en pestañas claras y clara (#eef1ee) en oscuras. `src/app/opengraph-image.tsx` genera 1200×630 con el logo sobre #0f1311.
- **Tema:** botón 44×44 sin borde; en oscuro, el sol con `aria-label="Cambiar a tema claro"`; en claro, la luna con «Cambiar a tema oscuro».
- **≤ 760px.** Una fila con un botón de lupa (`aria-label="Buscar"`) y, a la derecha, el control de juego, el icono de «Recientes» y el botón de tema. La lupa abre un campo sobre la barra con el botón «Cerrar búsqueda». Esc cierra el campo y devuelve el foco a la lupa.
- **Compañero.** Una fila de 48px. Por encima de 760px, el campo de búsqueda sigue visible en la barra.
- **Portada:** sin buscador en la barra en ningún tamaño; lo sustituye el grande, que en compañero baja a 20px. Sin marca en la barra en ningún tamaño (el logo con nombre ya está en la puerta); la barra mide 64px.

### Control de juego y su panel

Un solo control: **el juego que estás jugando**. Orre agrupa Colosseum, XD y Battle Revolution (Pokémon de portada: Empoleon). Sustituye al antiguo selector de generación + ediciones (decisión del propietario).

- **Botón:** sin caja. Icono de menú de Gen III del Pokémon de portada de la edición a 32px (Rubí → Groudon 383, Zafiro → Kyogre 382, Esmeralda → Rayquaza 384, Rojo Fuego → Charizard 6, Verde Hoja → Venusaur 3, Colosseum → Espeon 196, XD → Lugia 249) + nombre del juego en Epilogue 800 16px + chevron de 16px que gira 180° al abrir. Al pasar el ratón el sprite sube 2px. Es un botón de divulgación: `aria-expanded`, `aria-controls="games-panel"`, `aria-label="Juego: Esmeralda. Cambiar de juego"`. A ≤ 480px de ancho, solo el sprite.
- **Panel** (`.menu.games`, `#games-panel`, una lista sin `role` de menú): flota bajo el botón alineado a la derecha, `width: min(620px, 100vw − 24px)`, radio 14px, fondo `--panel2` al 92 % con desenfoque de 10px y la sombra de panel flotante. Agrupa los juegos por generación: una fila por grupo con el numeral (I, II, III, IV, V en Fragment Mono 20px; «Orre») y los juegos en línea. Cada grupo es `role="group"` con `aria-label="Generación III"` (el numeral lleva `aria-hidden`). Cada juego es un enlace de 44px de alto con el icono de Gen VII de su Pokémon de portada (40×30) y el nombre en 600 14px. El elegido lleva `aria-current`, fondo `--ed-wash` y borde interior 1px `--ed`. Los que no existen en el prototipo o no aplican en la página: `aria-disabled="true"`, gris y con el sprite desaturado al 35 %, con una línea visible que explica el motivo. El numeral de un grupo con juegos activos va en `--ink`; el de uno sin ninguno, en `--mut`.
- **≤ 760px y compañero:** el panel pasa a `position: fixed` a todo el ancho (12px de margen) desde `top: 54px`, con scroll propio.
- Se cierra con Esc, con clic fuera y al elegir; si el foco estaba dentro, vuelve al botón. Elegir un juego cambia `data-ed` en `<html>` y vuelve a pintar todo lo que depende de la edición (`C.onEd`).

### Recientes

- Botón de divulgación sin caja, como el del control de juego, con el icono `reloj` de 20px en `--mut` (pasa a `--ed-text` al pasar el ratón), «Recientes» en 700 14px y un chevron de 16px que gira 180° al abrir. Lleva `aria-expanded`, `aria-controls="recent-panel"` y `aria-label="Recientes: abiertos hace poco en {juego}"`. A ≤ 760px y en compañero se muestra solo el icono en un botón de 44 × 44.
- El panel (`#recent-panel`) flota bajo el botón, alineado a la derecha, con 300px de ancho, 6px de relleno y la misma superficie que el panel de juegos. Contiene una lista con `aria-label="Abiertos hace poco"` de los recientes del juego elegido (hasta 5, del más nuevo al más viejo). Cada fila es un enlace de 44px de alto mínimo, con el sprite de 32px (o el icono de lugar de 24px en `--mut`) y el nombre en 600 14px. Al pasar el ratón, el fondo es `--panel`. La ficha en la que estás lleva `aria-current="page"`, fondo `--ed-wash` y borde interior de 1px en `--ed`.
- Sin recientes se muestra «Aún no has abierto nada en {juego}» en 14px `--mut`.
- A ≤ 760px y en compañero, el panel usa `position: fixed` a todo el ancho (12px de margen) desde `top: 54px`, igual que el panel de juegos.
- Se cierra con Esc, con clic fuera y al elegir. Si el foco estaba dentro, vuelve al botón. En la 404 sin juego no aparece; en la 404 de una ficha dentro de un juego sí, como el control de juego.

### Buscador sin caja

- **Barra:** ficha con fondo `--ed-wash` y pinchos de 12×6 px en el borde inferior, siempre del color de la ficha. Al pasar el ratón, el tinte aumenta muy poco. Al enfocar, la ficha y sus pinchos pasan a una mezcla de `--ed` al 24 % con `--panel`. Lupa de 20px en `--ed-text` (su pupila es el ojo de Kecleon) y `<input type="search">` de 16px con `aria-label="Buscar"`.
- **Ayuda.** La barra, incluida la búsqueda superpuesta, la portada y la página de búsqueda muestran «Buscar en {juego}» en `--mut`.
- **Resultados.** Las MT y MO llevan el disco y el chip de tipo. La máquina aparece justo debajo del movimiento que enseña.
- **El subrayado es el zigzag.** En la página de búsqueda se dibuja al pasar el ratón o al enfocar. En portada está siempre visible. Usa `--mut` sin foco y `--ink` con el foco. Si hay lupa, también pasa a `--ink`.
- El panel del buscador es opaco, con fondo `--panel`, borde `--rule`, radio `--r-lg` y la sombra de panel flotante.
- **Portada y página de búsqueda:** campo de al menos 44px de alto en Epilogue 700 34px, con `aria-label="Buscar en {edición}"`. Ambos campos llevan lupa de 28px (22px en modo compañero).
- **Teclado.** Una tecla de un carácter o una tecla muerta para tildes enfoca el buscador y escribe al final de la consulta. En modo compacto también abre el panel si está cerrado. «/» solo lleva el foco. El atajo respeta Espacio, Ctrl, Meta y Alt, los controles de edición, el visor modal, el desplegable de sesión, la composición IME y los eventos ya cancelados.

### Cabecera de registro

La pieza que más identidad lleva: el cuerpo de Kecleon del color de la edición, con los dientes de su barriga.

- Banda con fondo `--ed-wash`, mezclado en tema claro con un 14 % de `--ed` en `oklab` (transición de color 250ms al cambiar de edición), esquinas superiores de 14px y **borde inferior dentado** (máscara: rectángulo hasta `100% − 10px` + `--teeth` de 20×10 en el borde). `padding: 24px 28px 34px`.
- Rejilla `escenario 160px | contenido | número de catálogo`.
- **Contenido:** h1 de registro, línea secundaria en `--mut` («Pokémon Lagartija», «Ruta de Hoenn · terrestre y marítima»), chips de tipo, una descripción opcional (máx. 60ch) y los datos en `<dl class="facts">` (rejilla `auto-fit, minmax(110px, 1fr)`; `dt` 13px `--mut`, `dd` 600). Sin cajas entre datos. En Pokémon, «Tamaño» reúne altura y peso en metros y kilos separados por « · ». Si falta una medida se muestra solo la otra. Si faltan ambas se omite el dato.
- **Número de catálogo:** Fragment Mono 72px en `--ed-text`, alineado arriba a la derecha, con su rótulo debajo («Nacional», «Ruta») en 13px `--mut`. Lleva `aria-label` («Número nacional 004»).
- **Escenarios:**
  - `dex` (Pokémon y objeto): una pantalla de Pokédex. Borde 1px `--ed` al 40 %, fondo liso de `--ground` al 55 % mezclado con `--ed-wash` y anillo interior, sin resplandor ni rejilla de puntos. Sprite de la edición a 128px.
  - `map` (lugar): en escritorio, la imagen pixelada de **WikiDex** solo se muestra en su juego. Mide 320px de ancho y hasta 360px de alto. Si es más alta, se recorta desde arriba para mostrar la parte superior. El borde inferior se funde con `--panel`. La pastilla «Ver completa» permanece visible, centrada al pie, con al menos 44px de alto.
  - `move` (movimiento): el icono de MT del color de su tipo (`tm-fire` para Lanzallamas) a 120px sobre la pantalla `dex`.
  - `shadow` (Pokémon oscuro de Orre): núcleo negro con halo rojo y el sprite con sombra roja. Es un dato del juego, no un color de interfaz.
- **Alto ≤ 480px o ancho ≤ 760px.** La cabecera compacta usa escenario de 64px, h1 de 24px y número de 26px sin rótulo, con `padding: 16px 16px 28px` y el contenido alineado arriba. En lugares, la fila «Ver completa · Ver en el mapa» sustituye a la imagen y al dato «Mapa». Cada acción aparece solo si tiene imagen. Si solo se cumple el límite de ancho, se mantienen la descripción y los demás datos.
- **Solo con alto ≤ 480px.** El padding baja a `12px 14px 22px` (también en Capturas) y el contenido se centra en vertical. Se ocultan la línea secundaria, la descripción y los datos. Las fichas de movimiento conservan la descripción y los datos. Las MT ocultan el número y muestran «enseña {movimiento}» con enlace al movimiento.
- A ≤ 760px y en compañero, los sprites del escenario miden 64×64px, o 60×60px en objetos y movimientos. En estos dos últimos, el icono de la silueta mide 32×32px.
- **Capturas** usa la misma banda con dientes (`.trk-head`) con su contador y la barra de progreso en zigzag.

### Visor de imágenes

«Ver completa» y «Ver en el mapa» abren un `<dialog>` modal con el nombre del lugar o «Mapa de {lugar}». La imagen usa ese mismo texto alternativo y se amplía entera y pixelada hasta 92vw × 86dvh, reservando espacio para «Cerrar» (44 × 44px como mínimo). La superficie usa `--panel2`, borde `--rule` y radio `--r-lg`. Se cierra con el botón, Escape o al pulsar el fondo. Al cerrar, el foco vuelve al botón que lo abrió. Mientras está abierto, la página queda fija.

### Chips de tipo

- `ChipTipo` lleva fondo sólido `--t`, texto `--t-ink` en Albert Sans 700 de 12px y radio de 6px a la izquierda. El borde derecho dentado es un nuevo uso del zigzag de Kecleon pedido por el propietario. Mide 24px de alto con `padding: 0 14px 0 10px`. La versión pequeña mide 20px, con texto de 11px y `padding: 0 11px 0 7px`.
- `Tipos` une los dos tipos de un Pokémon sin hueco ni salto de línea. Una sombra interior de 1px separa los colores y solo el extremo derecho del par lleva dientes.
- Las cabeceras de movimiento y MT usan `plano`, con radio de 6px en las cuatro esquinas, peso 600, relleno lateral de 10px (7px en pequeño) y sin máscara.
- Variantes de dato: punto de 10×10 del color del tipo con el nombre al lado en los movimientos huevo de Cría.
- `.tag-shadow` (Orre): fondo `#1b1111`, texto `#f3d6d3`, borde interior `#6b2a26`; marca «Pokémon oscuro».

### Tarjetas de movimiento

Un movimiento es una tarjeta teñida de su tipo con el símbolo de su clase en grande (propuesta D, la elegida).

- Lista `ol.mvd`, rejilla `minmax(330px, 1fr)`, hueco 8px.
- Tarjeta: fondo `color-mix(--t 17%, --panel)`, borde 1px `--t` al 32 %, radio 10px, `min-height:70px`, `padding:10px clamp(36px,10vw,92px) 10px 14px`.
- Columna izquierda (si hay) con rótulo de 12px sobre la cifra en Fragment Mono 22px. «Nv.» sobre «7», «MT» sobre «01» o «MO» sobre «04».
- Nombre en 600 15px; debajo «Fuego · Especial» en 12px; debajo «Pot. 95 · Prec. 100 · PP 15» con los valores en Fragment Mono 13px y los rótulos en 12px. Valor ausente: «—»; potencia variable: «Var.»; sin dato: «Sin datos en origen».
- **Símbolo de clase oficial sin fondo** (`catsym.js`): los tres símbolos (Físico, Especial, Estado) sacados píxel a píxel de las insignias de Diamante y Perla (vía Pokémon Showdown), en SVG `crispEdges`. Se pinta como máscara (`--sym`) en el `::after`: 104×80 en la esquina superior derecha (desplazado −10/−12px, se sale por el borde), color `color-mix(--t 55%, --ink)`, opacidad .3. Al pasar el ratón: opacidad .55 y escala 1,06; la tarjeta sube 2px y el borde pasa al 65 %.
- En Gen III la clase depende del tipo (los juegos no enseñaban insignia): Normal, Lucha, Volador, Tierra, Roca, Bicho, Fantasma, Veneno y Acero son físicos; el resto, especiales; los de estado, Estado. El pie de la ficha lo dice.

### Evolución

- Cada tarjeta enlaza a su ficha y lleva borde de 2px en `--rule`, radio de 12px, fondo `--panel`, nombre a 600 14px, número en Fragment Mono a 11px y chips de tipo pequeños. La ficha actual lleva borde `--ed`, fondo `--ed-wash` y `aria-current="page"`. Al pasar el ratón, la tarjeta sube 3px con la sombra de evolución y el sprite sube 4px más.
- **Bloque de 860px o más.** Las cadenas muestran una columna por etapa. Tarjetas y flechas tienen 216px de alto y los sprites miden 128px. La flecha de 22px en `--mut` lleva debajo la condición en `--ink`, a 12px y con un máximo de 150px de ancho. Cada rama tiene su flecha alineada con su tarjeta.
- **Bloque de 520px a menos de 860px.** Las cadenas de tres etapas usan tarjetas y flechas de 150px de alto, sprites de 64px, 10px de relleno lateral en las flechas y condiciones de hasta 90px a 11px. Las de dos etapas conservan el formato de escritorio cuando cabe.
- **Bloque de menos de 520px.** Las cadenas bajan en vertical, con flechas giradas 90° y condiciones justo encima de cada Pokémon. Las ramas se reparten en una rejilla con columnas de hasta 150px y 8px de separación. Las tarjetas de cada etapa se igualan en altura y los sprites miden 64px. Las cadenas se ajustan al ancho del bloque sin desplazamiento lateral.
- **Cinco ramas o más: estrella.** Con un bloque de 636px o más, las ramas rodean la forma base a 210px de radio en un lienzo de 620×600, con rayos punteados en `--rule` y las condiciones debajo de las tarjetas. Por debajo de 636px, la forma base ocupa toda la primera fila y las ramas forman una rejilla de dos columnas con las condiciones encima y las tarjetas alineadas abajo. Los sprites miden 64px en ambos formatos.
- **Página de objeto.** Cada línea que el objeto hace evolucionar es una cadena aparte en una rejilla de celdas de 520px como mínimo; `.evo` necesita que su padre le dé ancho (bloque o celda de grid), porque `container-type` anula su ancho natural.

### Características

Caja con borde `--rule`, radio 10px, fondo `--panel`. Una fila por estadística: rejilla `96px | 48px | 1fr`, nombre, valor en Fragment Mono 16px y la barra en zigzag `.zb` (8px de alto, ancho = valor / 160). Sin «Total».

### Obtención en tu edición

La obtención de Pokémon, objetos, MT y movimientos usa rejillas de tarjetas de 320px con un hueco de 6px. Los lugares se presentan como píldoras en 600. Debajo va una sola línea de detalle en 13px, sin repetir el método ni los lugares. En la ficha de Pokémon, cada tarjeta lleva el icono del método (44×44) y el nivel en Fragment Mono a la derecha cuando consta. Las tarjetas de hierba llevan su banda. Si el Pokémon no se consigue, aparece el estado «No está en este juego». Debajo, en 13px `--mut`, figura el número en la Pokédex regional o «Pokédex regional de Esmeralda: no aparece».

Al pasar el ratón por un enlace de lugar o enfocarlo con el teclado, `EnlaceLugar` muestra la imagen del lugar dentro de una pantalla de Pokédex (el escenario `dex` de la cabecera). Si no cabe debajo y hay más sitio encima, se abre encima; si tampoco cabe, la imagen se encoge para caber. La página no se mueve.

### Encuentros

- Los edificios sin datos de encuentros en el juego elegido no muestran el bloque ni la pestaña. En Orre también se omiten cuando la fuente no aporta datos.
- Si ninguna fila tiene zona, va un bloque por método en columnas de 340px. La cabecera muestra el icono, el nombre y el número de encuentros sobre la banda del método. Las filas siguen el orden de los datos y muestran las columnas «Especie», «Nivel», «Prob.».
- En pesca se quitan los subtítulos de caña. Si la fila tiene caña, su icono de 24px va delante del porcentaje y muestra su nombre al pasar el ratón.
- En especiales, las filas del mismo método y zona que solo difieren en la caña se reúnen en una. Deben coincidir especie, nivel, probabilidad, momento y condición. Se muestran las cañas sin repetir en el orden de la leyenda. La nota bajo el nombre reúne momento, condición y probabilidad textual si no hay porcentaje numérico, separados por « · ». El recuento usa las filas agrupadas.
- Justo debajo de la cabecera de cada método con cañas aparece una leyenda de 12px en `--mut`, con `padding: 4px 12px`, también en compacta. Muestra solo las cañas que aparecen en el bloque, en el orden «Caña vieja», «Caña buena», «Supercaña», con iconos de 20px y separadas por « · ».
- Si alguna fila del juego seleccionado tiene zona, va una tarjeta por zona, aunque solo haya una, con sus métodos como subtítulos con su banda. Las filas sin zona van primero, en una tarjeta con el nombre del lugar. El primer tramo se elimina si el lugar tiene al menos dos zonas distintas con « · » y todas comparten ese tramo, considerando todos los juegos. En los demás casos se muestran los nombres completos.
- Si la zona tiene foto, su nombre lleva un subrayado punteado. La foto, de hasta 240px, aparece dentro de una pantalla de Pokédex (el escenario `dex` de la cabecera) tras 500 ms con el ratón encima o al instante al enfocarlo con el teclado o tocarlo. Si no cabe debajo y hay más sitio encima, se abre encima; si tampoco cabe, la imagen se encoge para caber. La página no se mueve.
- Por defecto, cada tarjeta de zona va en una columna de 340px del lugar y apila sus métodos, todos con sus títulos de columna. Una zona ocupa todo el ancho si reúne más de 24 filas y más de la mitad de los encuentros del lugar en el juego seleccionado. En esa tarjeta, los métodos se reparten sin partirlos en columnas de 340px.
- Hay 20px entre las columnas y las tarjetas, también entre las columnas de una zona ancha. Dentro de cada zona, el fondo del panel queda visible en los 8px que separan la cabecera del primer método y los métodos entre sí, también en compacta.
- En las zonas anchas y en las fichas sin zonas, un método de más de 24 filas ocupa todo el ancho disponible y distribuye sus propias filas en columnas de 340px, con «nv.» en el nivel y sin los títulos de columna. Las listas permiten distribuir las filas en Firefox, que no parte tablas entre columnas.
- El mismo HTML se muestra como tarjetas compactas a 620px de ancho o menos, o a 480px de alto o menos. Cada tarjeta muestra el sprite cuando está disponible, el nombre, la probabilidad, el nivel y las notas de momento y condición cuando las hay. Los iconos de caña se muestran a 20px delante del porcentaje en la línea de datos.
- En los métodos largos y en las tarjetas compactas, el nivel numérico lleva delante «nv.».

### Oscuros del lugar

Usan la misma disposición que los bloques cortos de encuentros, con un bloque por entrenador y «Sin entrenador» al final. Cada fila muestra el sprite y el nombre, con «Nv. N · movimientos» debajo cuando hay datos. Las revanchas con el mismo Pokémon, nivel y movimientos se agrupan en una fila con «En N combates».

### Fichas de entrenador con popover

- Rejilla `minmax(300px, 1fr)`, hueco 12px. Ficha: borde `--rule`, radio 14px, fondo `--panel`, rejilla `80px | 1fr`. Al pasar el ratón sube 2px con sombra.
- A la izquierda el sprite del entrenador a 80px en una caja `--panel2` de radio 10px. **Fuente: Pokémon Showdown, solo en el prototipo**; la app lo sacará de donde decida la #1/#2.
- Arriba: clase en 13px `--mut` sobre el nombre en 600 16px; el dinero en Fragment Mono 13px `--mut` («1.400 ₽»), en segundo plano; la casilla «Vencido» de 44px (`aria-label="Vencido: Joven Berto"`). Marcado: nombre tachado y en `--mut`.
- **El equipo es lo principal:** un botón `.mon` por Pokémon, mínimo 72×84, sin borde: sprite de la edición a 64px y «Nv. 6 ♂» en Fragment Mono 12px con el sexo en `--mut`. Al pasar el ratón o abierto: fondo `--panel2` y el sprite sube 4px.
- **Popover de movimientos** (`.pop`): hermano del botón, anclado al equipo (`.team` con `position: relative`), 2px por debajo y a 12px de cada borde lateral de la ficha. Así conserva el ancho y sigue junto al equipo cuando la ficha se estira para igualar la altura de las demás de su fila. Tiene fondo `--panel2`, borde `--rule`, radio 10px, sombra de popover. Contiene «Seedot ♂ · Nv. 6» en 600, los movimientos a dos columnas, «Habilidad: …» y, si lleva objeto, «Lleva: …» con su sprite a 30px. Se abre al pasar el ratón (y sigue abierto si el ratón pasa al popover), con el foco de teclado y con clic o toque (alterna `aria-expanded` y cierra los demás); Esc y clic fuera lo cierran, también el abierto por foco. La ficha con el popover abierto sube de capa (`z-index:1`) para que la de debajo no lo tape. `aria-label="Seedot, nivel 6: ver movimientos"`.
- Debajo, h3 «Revanchas» con sus fichas, o el estado «Sin datos en origen» si la fuente no las trae.

### Objetos de altura fija con nota

- Por zonas (h3 «Sur», «Norte»), rejilla `minmax(220px, 1fr)`, hueco 8px, `align-items: start`.
- Tarjeta de **112px de alto fijo**: rejilla `40px | 1fr | 44px`, borde `--rule`, radio 10px, fondo `--panel`. Sprite del objeto a 30px; nombre en 600 en una línea con puntos suspensivos («Baya Aranja ×2»); «dónde» en 13px `--mut` cortado a dos líneas; etiqueta en píldora Fragment Mono 12px si la hay («Oculto», «Regalo», «Corte», «Surf»); casilla «Recogido» de 44px.
- **Nota:** si el texto está cortado (`.clamped`), la tarjeta se vuelve enfocable (`tabindex="0"`, `aria-describedby` hacia la nota) y al pasar el ratón o al enfocarla aparece debajo `.tip` (`role="tooltip"`) con el nombre y el «dónde» enteros, con la sombra de popover. Así se lee también en táctil sin marcar el objeto.
- Al pasar el ratón: borde `--mut`, fondo `--panel2`, sprite a escala 1,15.
- La **baya del día** ocupa toda la fila, sin altura fija ni casilla, con los 8 sprites de bayas.
- **Tiendas.** Rejilla de tarjetas de 240px con el precio junto al nombre del artículo.
- Tiendas solo aparece si el lugar tiene tiendas en el juego elegido.
- **«Dentro de la ciudad»** es un dato de cabecera de ciudades y pueblos. Enlaza edificios, gimnasios y lugares de tipo «otro» del juego elegido si el identificador termina en el nombre normalizado de la localidad o la descripción indica que están allí. Se admiten los nombres alternativos del título. Los enlaces van en orden alfabético, sin repetir la localidad al final y separados por « · ». Sin coincidencias se omite el dato.

### Capturas

Las marcas de Capturas, los entrenadores vencidos y los objetos recogidos se guardan por juego en el servidor con una clave por dispositivo. Se ven en todos los dispositivos con sesión y se actualizan al volver a la pestaña o recuperar la conexión.

- **Por defecto, la Pokédex regional del juego que juegas:** Hoenn (202) en Rubí, Zafiro y Esmeralda; Kanto (los 151 primeros) en Rojo Fuego y Verde Hoja. Con la faceta «Nacional» se ve la nacional. Lo que marcas cuenta en las dos.
- Cabecera con dientes y el mismo fondo que la de registro (`--ed-wash` con un 14 % de `--ed` en tema claro). Muestra «Capturas en Esmeralda», «Pokédex de Hoenn», contador en Fragment Mono 64px `--ed-text` («0» y «de 202» debajo, «0/202» en una línea en compañero) y la barra de progreso en zigzag de 10px.
- Barra de herramientas: facetas «Regional (Hoenn)» / «Nacional» y «Todos» / «Capturados» / «Faltan», el indicador «Guardado» (punto `--ed`) y el filtro «Filtrar por nombre o número» (buscador sin caja).
- Rejilla de casillas de `minmax(76px, 1fr)`, 84px de alto: el sprite de 64px **camuflado** (silueta: `brightness(0) invert(1)` al 16 % en oscuro, `brightness(0)` al 18 % en claro) y el número en Fragment Mono 11px. Al pasar el ratón se ve en color al 75 %. Capturado (`aria-pressed="true"`): fondo `--ed-wash`, borde `--ed` al 45 %, sprite en color y un punto `--ed` en la esquina.
- Pulsar marca o desmarca; arrastrar marca varios seguidos. Debajo: «Pulsa para marcar o desmarcar. Arrastra para marcar varios seguidos.»

### Cría

Rescatada de la app actual, en el mismo sistema.

- En `/<juego>/cria`, el buscador usa la misma ficha con dientes que el de la barra. El buscador y los grupos huevo se apilan en una columna a cualquier ancho.
- En una columna se eligen «Pokémon que quieres criar» (tarjeta elegida con borde `--ed` y fondo `--ed-wash`: sprite, nombre en Epilogue 800 22px, «Grupos huevo: Monstruo · Dragón» y un buscador sin caja «Cambiar») y el movimiento que aprende «por huevo» (píldoras de 44px con el punto del color del tipo; la elegida se tiñe de su tipo al 18 %).
- **El cruce** se presenta con «Cómo tener un…» y un panel con `Padre ♂ + Madre ♀ = cría`: el padre que sabe el movimiento (hueco discontinuo de 96px «Elige un padre abajo» si no hay), la madre de la línea evolutiva, y la cría con un halo del color del tipo y «nace con Danza dragón». A ≤ 620px va en vertical; en compañero se oculta.
- **Padres posibles:** rejilla `minmax(260px, 1fr)` de botones: sprite de 64px, nombre en 600, grupo en 13px `--mut` y el nivel al que lo aprende en Fragment Mono 22px `--ed-text`. Elegido: borde `--ed` y fondo `--ed-wash`.

### Portada «camuflaje»

La cámara de Kecleon: los Pokémon de la generación están escondidos en la pared y el cursor los descubre.

- **Pared:** los 386 iconos de Gen III (64px en celdas de 72; 48 en 56 a ≤ 760px), en un orden mezclado pero estable, en dos capas fijas a toda la pantalla (`pointer-events: none`, `aria-hidden`):
  - silueta (`ghost`): `brightness(0) invert(1)` al 5,5 % en oscuro, `brightness(0)` al 8 % en claro;
  - color (`seen`): enmascarada con un círculo de 150px que sigue al puntero (`--x`, `--y`).
  - Una máscara elíptica deja el centro limpio para el contenido.
- **Carga:** los iconos salen de una lámina por generación (`public/pared/v1/gen-N.png`, `npm run pared:laminas`) con caché de un año. La pared está oculta hasta que su lámina ha cargado y entonces entra entera con un fundido de 400 ms; sin fundido con `prefers-reduced-motion` y, sin JavaScript, sin pared. En pantallas de 480 px de alto o menos (sin pared) la lámina no se descarga.
- **Puerta** (centrada, máx. 760px): el logo con nombre en el `<h1>` (máx. 560px de ancho, la cabeza pasa a `--ed-text` al pasar el ratón), el buscador grande y la navegación: Pokédex, Lugares, Objetos, Movimientos, Eventos, Orre, Capturas, Cría, en 500 `--mut`; al pasar el ratón o con foco pasan a 800 `--ink` sin mover el resto (el ancho en negrita se reserva con un `::after` invisible). Al cargar, entra en escalera: logo, buscador y secciones (tabla de movimiento).
- La capa de color se apaga con el panel de juegos o el de Recientes abierto (`#games-panel`, `#recent-panel`) y con `prefers-reduced-motion`.
- **Compañero.** Sin pared. El logo con nombre mide 96px de alto y el buscador 20px. Los enlaces de sección tienen 12px de margen superior.
- **Fallo conocido para la #2:** comprobar en la app que el panel de juegos abierto también apaga la capa de color de la pared.

### Estados

Caja `.state`: borde discontinuo 1,5px `--rule`, radio 10px, `padding: 12px 16px`, texto en `--mut` y el título en negrita `--ink` en su propia línea. El título dice qué pasa y la frase, por qué o en qué juego:

| Estado | Título | Ejemplo de frase | Dónde |
|---|---|---|---|
| No existe en el juego | «No está en este juego» | «{Pokémon} no se puede conseguir en {edición}.» | Obtención, tutores, objeto, MT |
| La fuente no lo trae | «Sin datos en origen» | «WikiDex no recoge revanchas de Esmeralda en esta ruta.» | Revanchas, movimientos, MT |
| Búsqueda vacía | «Sin resultados» | «Prueba con otro nombre.» en el buscador. «Ningún objeto se llama así en {Juego}.» en Objetos. | Buscador, filtro de Objetos |

Dentro de tablas y tarjetas, «Sin datos en origen» va en línea: píldora discontinua `.nd` (12px `--mut`) o texto centrado `.nd-row`.

Las dos cajas comparten forma y se distinguen por el título. - **Texto original (sin estructurar)** (`.raw`): caja de borde **continuo** (hay dato, en bruto), fondo `--panel`, título «Texto original (sin estructurar)», el texto limpio en párrafos (máx. 70ch) y «{entidad} en {juego}, de WikiDex» con enlace. Prototipo: `c2/estados.html`.
- **Cargando**: la cabecera, filas y tarjetas conservan la forma de la página, con bloques `--panel2` y un brillo de izquierda a derecha cada 1,2 s. `role="status"`, `aria-busy="true"` y «Cargando…» para lectores de pantalla.
- **Error al cargar**: `.state` con borde continuo, «No se ha podido cargar esta página», «Comprueba la conexión y vuelve a intentarlo.» y el botón «Reintentar» (44 px).

### Eventos

Las regiones se escriben completas y «Europa» aparece seleccionada por defecto. La lista se divide en «Repartos» y «Tickets». Cuando coinciden «+N» y el nivel, se separan con « · ». Cada evento enlaza a su ficha con las fechas de reparto completas.

### Punto de sesión y «Pendiente de guardar»

- **Punto de sesión.** Entre «Pendiente de guardar» y el tema, botón de 44 × 44 px con un punto de 10 px y halo de 3 px al 25 %. Sin sesión usa `--kz` («Iniciar sesión»), con sesión usa `--sesion` («Sesión iniciada»). Al comprobar la cookie usa `--mut` sin halo. Al pasar el ratón el botón no cambia de fondo: el punto no cambia de tamaño, solo de color: se mezcla con un 30 % de `--ink` y el halo sube al 35 %, en 200 ms (sin transición si se pide movimiento reducido).
- **Desplegable de sesión.** Diálogo de 360 px alineado a la derecha, 8 px bajo el botón, con el fondo y la sombra del panel de juegos. En móvil y compañero se fija a 58 px de arriba con márgenes de 12 px. El título lleva un punto de 8 px del color del estado. El foco va al campo «Clave» o al primer botón. Esc o un clic fuera cierran el panel.
  - **Entrar.** «Iniciar sesión». «Tus marcas se guardan y se ven en todos tus dispositivos. Se recuerda en este dispositivo.» Campo de contraseña y «Entrar».
  - **Marcar.** «Escribe tu clave para guardar». «Se recuerda en este dispositivo.» Campo de contraseña y «Guardar». Si se cierra sin entrar, se descarta la marca.
  - **Sesión.** «Sesión iniciada». «Tus marcas se guardan en el servidor y se ven en todos tus dispositivos.» Botón secundario «Cerrar sesión».
  - **Aviso.** «Sesión iniciada». «Tienes 1 marca sin guardar. Si cierras sesión, se pierde.» o «Tienes N marcas sin guardar. Si cierras sesión, se pierden.» La acción principal «Cancelar» vuelve a la sesión. «Cerrar sesión igualmente» descarta la cola al cerrar con éxito.
- **Errores.** Se anuncian con `role="alert"`. «Esa clave no es correcta.» añade `aria-invalid` y borde `--diff`. Otros mensajes son «La clave no está configurada en el servidor.», «No se ha podido comprobar la clave.» y «No se ha podido cerrar la sesión.»
- **«Pendiente de guardar»** (`.pend`): botón de 44 px en la barra, antes del punto de sesión, solo si hay marcas sin guardar: punto `--diff` con halo, «Pendiente de guardar» y el número en Fragment Mono. En ≤ 620 px y compañero, solo punto y número. Pulsarlo reintenta; sin conexión lleva `aria-disabled`. Prototipo: `c2/estados.html`.

### Página 404

Centrada: la cabeza del logo a 80 px en `--ed`, «Esta página no existe» (Epilogue 800, `clamp(30px, 4.4vw, 48px)`), «Puede que la dirección esté mal escrita o que no exista en {juego}.» en `--mut` y el botón «Volver a la portada de {juego}» en `--ed`/`--ed-ink`. Prototipo: `c2/404.html`.

### Portada con pocas secciones

Sin buscador hasta la #3 y con la navegación limitada a las secciones construidas; sin ninguna, quedan el logo con nombre y la pared. En compañero, solo queda el logo con nombre (96px de alto). Prototipo: `c2/index.html?secciones=`.

### Grupos huevo

- **Lista** (`/<juego>/cria`). Rejilla de tarjetas de 300px con el nombre en Epilogue 800 de 18px y el total en Fragment Mono de 20px `--ed-text` arriba. Los primeros iconos de 32px se muestran debajo con un fundido a la derecha y se ocultan a 480px de alto o menos. «No pueden criar» va al final.
- **Grupo** (`/<juego>/cria/grupos/<grupo>`): rejilla `minmax(220px, 1fr)` de Pokémon (icono, nombre y su otro grupo a la derecha). Prototipos: `c2/grupos-huevo.html`, `c2/grupo-huevo.html`.

### Objetos

- En `/<juego>/objetos`, las filas llenan cada columna de arriba abajo antes de pasar a la siguiente. Cuando hay espacio, cada columna mide al menos 520px y deja 28px de separación. Cada fila lleva el sprite y el nombre enlazado a la ficha, los iconos de obtención, el primer lugar y el precio si consta. Con `EnlaceLugar`, la imagen del lugar aparece dentro de una pantalla de Pokédex (el escenario `dex` de la cabecera) al pasar el ratón o al enfocar su enlace con el teclado. En táctil, el enlace lleva directamente al lugar. Una leyenda explica los iconos de obtención. Las filas reservan cuatro huecos para los iconos y muestran «+N» para los métodos restantes. Junto al primer lugar, «+N» despliega los demás lugares.
- Si un bolsillo tiene varias categorías, cada una lleva un `h2` con su nombre y su recuento. Las categorías van en orden alfabético, con «Otros» al final. El filtro oculta los subgrupos vacíos.
- El filtro de la cabecera lleva un embudo, el rótulo «Filtrar» y un subrayado en zigzag siempre visible. El campo va sin texto de ayuda y filtra por nombre en todos los bolsillos. Las máquinas también se pueden buscar por código.
- Las pestañas de los bolsillos se muestran a cualquier altura y se desplazan horizontalmente cuando no caben. Muestran el recuento filtrado. Las que quedan a cero se apagan y se omiten al navegar con las flechas.
- Cuando el juego tiene una tabla de máquinas, «MT y MO» muestra primero «Máquinas ocultas» y luego «Máquinas técnicas», cada bloque con su recuento. Las filas enlazan el código y el movimiento cuando tiene ficha, muestran el chip de tipo y los lugares, y rematan con la medalla en MO o el precio en MT cuando consta. En compañero las filas de máquinas ocupan una línea y se omiten los lugares.
- Si el filtro deja todos los bolsillos a cero, aparece «Sin resultados» con «Ningún objeto se llama así en {Juego}.».

En la ficha de objeto, la cabecera muestra «Bolsillo» y «Precio» cuando constan. Los párrafos de la descripción y la lista de notas tienen un ancho máximo de 70ch.

### Lugares

- En `/<juego>/lugares` las filas llenan cada columna de arriba abajo antes de pasar a la siguiente. Solo aparecen las pestañas de los tipos con lugares en el juego, cada una con su recuento. El orden es Rutas · Ciudades y pueblos · Bosques · Cuevas · Islas · Edificios · Gimnasios · Otros.
- Si una pestaña reúne lugares de dos regiones, se divide en subgrupos por región (Johto y Kanto). La región principal del juego aparece primero y recoge los lugares que pertenecen a ambas.
- Las rutas se ordenan por número, incluidas las que se llaman «Ruta N (Kanto)».
- La leyenda explica los iconos de la lista. El nombre enlaza a la ficha. `EnlaceLugar` muestra la imagen del lugar dentro de una pantalla de Pokédex (el escenario `dex` de la cabecera) al pasar el ratón o enfocar el enlace. A la derecha, cada icono va seguido de su cifra. La hierba indica especies, la Poké Ball (`suelo`) indica objetos y el entrenador indica combates sin revanchas. La tienda aparece sin cifra.
- En los gimnasios con líder, los iconos se sustituyen por «Líder», el nombre y el chip de tipo si se conoce. Cuando faltan datos, la fila indica «Sin datos en origen» o «Detalle en la ficha», según corresponda.
- El filtro por nombre funciona como en Objetos. Si no hay resultados, aparece «Sin resultados» con «Ningún lugar se llama así en {juego}.».

### Movimiento y `prefers-reduced-motion`

| Qué | Duración y curva |
|---|---|
| Cambio de edición: la página entera (barra, contenido y fondo) se funde en la nueva; su lista entra en cascada dentro del fundido | 400ms `ease` (View Transitions; sin soporte, cambio instantáneo) |
| Hover de color y borde (filas, botones, tarjetas) | 150ms |
| Elevación al pasar el ratón (2–4px) | 200–250ms `cubic-bezier(.2,.8,.2,1)` o `(.22,1,.36,1)` |
| Cambio de color del zigzag del buscador al enfocar | 400ms |
| Dibujo del zigzag del buscador en barra y página de búsqueda | 1,1s `cubic-bezier(.22,1,.36,1)` |
| Barra de progreso de Capturas | 500ms, misma curva |
| Logo al pasar el ratón | 300ms (barra), 600ms (portada) |
| Entrada de listas y rejillas (todos los elementos) | 360ms, sube 6px, curva en S `cubic-bezier(.3,0,.2,1)` (`--entrada-suave`; la frenada `(.22,1,.36,1)` queda para respuestas: desplegables y pestañas); retraso de 30ms por fila + 14ms por columna, con tope de 560ms. En las rejillas, la columna sale de la anchura del contenedor (`container-type`, `--celda`, `--hueco`): todo lo visible entra en diagonal, sin bloques que salgan de golpe |
| Lista al filtrar | 240ms; 14ms por fila + 7ms por columna, tope de 280ms |
| Bloques de una ficha | 360ms; 80ms por bloque, tope de 480ms |
| Puerta de la portada | logo y buscador suben 10px en 420ms (el buscador, 90ms después) y las secciones en escalera: 360ms desde 180ms, 30ms entre enlaces; empieza al salir la página |
| Sprite de la cabecera de una ficha | 420ms tras 80ms, desde escala .94 |
| Cadena de evolución | 360ms desde 4px a la izquierda; 160ms + 70ms por paso |
| Movimientos de la ficha de Pokémon | cada tarjeta espera oculta y entra sola al aparecer en pantalla, en escalera: 440ms, sube 8px, 35ms entre las que llegan juntas (el paso se acorta para no pasar de 500ms). Al cargar, la escalera empieza cuando su bloque ya casi ha entrado (`AparecerAlVer`) |
| Pestañas y facetas | el tramo de color del zigzag se desliza en 260ms (sin animación en la primera carga); en las pestañas, el panel nuevo entra en 180ms |
| Desplegables (juego, Recientes, buscador, «+N», nota de objeto recortado y desplegable de sesión) | abrir 180ms, cerrar 130ms (`@starting-style`); generaciones del selector escalonadas 28ms |
| Vistas previas al pasar el ratón (imagen de lugar, foto de zona, equipo de entrenador y «+N») | Salen tras 500 ms con el ratón encima o al instante con el teclado, al hacer clic o al tocar. Tardan 180 ms en abrirse y 130 ms en cerrarse, con `visibility` y opacidad, para que la salida también se vea en Firefox. |
| Pieles de las vistas previas | La foto de zona y la foto de lugar usan la pantalla de Pokédex (`c.dex`). Los paneles de texto (equipo del entrenador, «+N» y nota de objeto) usan fondo `--panel2` y borde `--rule`. |
| Visor de imágenes | entrada CSS de 180ms, sin animación con `prefers-reduced-motion` |
| Marcar captura | rebote del sprite o de la pokéball 380ms `cubic-bezier(.34,1.56,.64,1)`; punto 260ms |
| Al cargar una página | la página (`<main>`) no sale hasta que han llegado las imágenes que se ven, las fuentes y, con clave, las marcas del juego si la página las enseña (casillas con `data-marca`; la portada y las páginas sin casillas no las esperan), con un tope de 3 s, y sale en un fotograma limpio (dos seguidos de menos de 24ms) para que la entrada no arranque a saltos; la entrada empieza entonces, con todo pintado. En una navegación, la barra de carga sigue hasta que sale (`src/lib/esperaPagina.ts`) |
| Sprite que llega tarde (tras el tope o al hacer scroll) | hueco quieto (círculo de `--ed` al 15%) y fundido de 240ms al cargar. En Capturas, sin hueco: la silueta se mantiene mientras carga |
| Navegación lenta | barra en zigzag de 5px arriba, solo si tarda más de 150ms; avanza al 82% en 2,4s y termina en 180ms |

El cambio de tema es instantáneo.

Casi nada se mueve solo: se mueve lo que entra en pantalla y lo que responde al ratón, al foco o a una acción. El propietario decidió una única excepción a la regla de evitar bucles. El zigzag del buscador de la portada se desplaza en bucle a velocidad constante, un periodo cada 4s (20px, 12px en modo compañero), con un difuminado fijo en los extremos. Es la única animación que se dibuja en canvas con `requestAnimationFrame`. Firefox ajustaba a píxel el desplazamiento del SVG y el zigzag avanzaba a saltos. El canvas rasteriza cada posición fraccionaria. El resto del movimiento es CSS (sin librerías). Dentro de un bloque no se anima nada por separado: las características entran con su bloque, sin rellenar las barras. No hay esqueletos de carga ni imágenes que aparecen después de la página: las páginas están precargadas, cada página espera a sus imágenes antes de salir y las navegaciones lentas tienen su barra. Con `prefers-reduced-motion: reduce`, el zigzag de portada queda quieto, `globals.css` anula todas las transiciones y animaciones CSS (también en `::before` y `::after`) y el fundido de página, y la portada apaga la capa de color de la pared. Los `transform` no se anulan: los estados de hover saltan sin animar y la estrella de evolución, que se coloca con `transform`, sigue en su sitio.

### Modo compañero (alto ≤ 480px)

Para la AYN Thor (832×412 y 537×412) y el móvil en horizontal. Lo útil en partida, primero y sin desplazarse. El modo completo se activa solo por altura. A ≤ 760px de ancho también se aplican las dos reglas siguientes, aunque la pantalla sea más alta.

- Cabecera de registro compacta con sprite pequeño y sin imagen de mapa (ver Cabecera de registro).
- **Pestañas** en lugar de bloques: botones de 44px de alto que reparten el ancho, Epilogue 700 14px, sin cajas, sobre un trazo en zigzag tenue (`--mut` 40 %). La elegida lleva texto `--ink`, recuento `--ed-text` y su tramo del zigzag en `--ed`. Se ve un bloque cada vez y su h2 se oculta.
  - Ficha de Pokémon: «Obtención» (abierta), «Movimientos», «Datos» (evolución y características).
  - Lugar: se respeta el orden de la ficha y se abre la primera pestaña con datos. Se omite «Encuentros» en edificios sin encuentros.

**Solo con alto ≤ 480px**

- Barra de una fila de 48px (ver Barra superior). La Pokédex, Capturas y Eventos conservan sus facetas.
- Lista lateral de 240px cuando el ancho es de 700px o más.
- Capturas: cabecera de una fila (h1 22px, contador «0/202» de 26px), sin filtro ni ayuda, casillas de 56px con sprite de 32.
- Eventos y Oscuros usan títulos de 24px y `padding: 8px 12px`.

### Accesibilidad

- **Contraste:** AA en los dos temas y en las 23 ediciones (tabla de Colors).
- **Foco:** botones, enlaces y casillas usan `:focus-visible` con contorno de 2px en `--ink` y separación de 2px. En las casillas, el contorno va en la caja dibujada. Los campos de texto no llevan contorno. El zigzag del buscador pasa a `--ink` al enfocar. El campo de la clave indica el foco con el borde en `--ed`.
- **Teclado:** todo es botón o enlace nativo. Esc cierra el panel de juegos, los popovers y la búsqueda superpuesta. «/» enfoca el buscador. El enlace «Ir a la ficha» permite saltar la lista lateral y llevar el foco al registro. Las flechas arriba y abajo recorren la lista lateral. Las pestañas de ficha usan `role="tablist"`/`tab` con `aria-selected` y `aria-controls`, y cada bloque es `role="tabpanel"`. El foco nunca se pierde al repintar: el botón de tema se actualiza en su sitio, los filtros devuelven el foco al botón pulsado y el panel de juegos lo devuelve a su botón. Las facetas que son enlaces marcan la actual con `aria-current`, no con `aria-pressed`.
- **Táctil:** objetivos de 44×44 como mínimo (botones de icono, control de juego, facetas, recientes, filas de lista, teselas de la Pokédex, casillas, pestañas). «+N» mide 44 × 44 px y el nombre de la foto de zona tiene un área de toque de 44 px de alto. Los Pokémon del equipo, 72×84.
- En pantallas táctiles, los nombres de las rejillas de Pokémon, las fechas de Eventos y los resúmenes del buscador saltan de línea si necesitan más espacio.
- **El color nunca va solo:** los tipos llevan su nombre; las ediciones, su nombre; los métodos, icono con título; los estados, su título.
- **Sprites:** `alt` con el nombre salvo que el nombre ya esté escrito al lado (`alt=""`). Si un sprite no carga, un hueco discontinuo del mismo tamaño con `title="Sin sprite"`.
- `lang="es"` y textos solo en español.

## Do's and Don'ts

### Do:

- **Do** filtrar todo por la edición elegida en la barra: sprites, encuentros, entrenadores, objetos, movimientos, obtención y búsqueda.
- **Do** sacar todo color de interfaz de `--ed`, `--ed-ink`, `--ed-text` y `--ed-wash`, y comprobar el contraste de cada edición nueva con la tabla de Colors.
- **Do** usar el zigzag solo en sus cuatro sitios: dientes de cabecera, subrayado del buscador, barras de características y barra de progreso de Capturas.
- **Do** poner a la izquierda de todo Pokémon nombrado su icono de 32px, y de todo objeto su sprite de 30px.
- **Do** escalar sprites a múltiplos enteros (32, 64, 128; objetos 30) con `image-rendering: pixelated`.
- **Do** decir lo que falta: «No está en este juego» si no existe; «Sin datos en origen» si la fuente no lo trae.
- **Do** citar las fuentes en el pie de cada página («Datos: WikiDex (CC BY-SA 3.0). Sprites: PokeAPI…»).
- **Do** recortar con nota: lo que se corta por altura fija se ve entero al pasar el ratón o al enfocar.
- **Do** probar cada pantalla en 1440×900, 390×844, 832×412 y 537×412, en los dos temas.

### Don't:

- **Don't** usar morado en la interfaz (sí en los chips y tarjetas de tipo y en el color de edición de XD).
- **Don't** usar el rojo del zigzag (`--kz`) en la interfaz salvo en el punto sin sesión. Tampoco se usa en hovers.
- **Don't** poner una franja en zigzag bajo la barra superior.
- **Don't** hacer tablas o matrices que comparen ediciones; tampoco botones «Comparar». (En `c.js` y `c.css` quedan restos de las rondas anteriores, como `.mx-all`, `C.cells`, `.eds` y las variantes de movimientos A, B y C: no se portan.)
- **Don't** usar bloques invertidos de fondo claro sobre el tema oscuro.
- **Don't** esconder datos de partida en desplegables. En la ficha de Pokémon, el selector de movimientos muestra un método cada vez.
- **Don't** usar fuente pixel en el texto, ni Fragment Mono para palabras.
- **Don't** poner antetítulos sobre los títulos ni barras laterales de color en las cajas.
- **Don't** usar glifos Unicode como iconos (flechas incluidas): iconos SVG de 24×24 con trazo 2 y extremos redondeados.
- **Don't** enseñar la imagen de un lugar fuera del juego al que pertenece.
- **Don't** añadir movimiento automático fuera de las excepciones de la sección de movimiento.
