# C · Ronda 2 · Tanda 1: brief de construcción

Encargo del propietario en `RONDA-2.md`. Este documento es el diseño de la tanda 1, escrito por el líder. Quien construye lo sigue al pie de la letra; si algo no está aquí, **pregunta, no elijas**.

**Dónde está:** el líder la construyó en `design/propuestas/c2/` para no pisar la ronda 1 (`c/`); donde abajo dice `c/…` léase `c2/…`.

**Tanda 1:** el sistema nuevo (marca, zigzag, barra, buscador, cabecera de registro, chips de tipo) sobre **portada, Charmander y Ruta 104**. La tanda 2, con las pantallas nuevas, viene después de que el propietario revise esta.

## Decisiones del propietario para esta ronda (30-11-2026)

| Decisión | Detalle |
|---|---|
| Dos tandas | Tanda 1: sistema + 3 pantallas. Tanda 2: buscador, Pokédex, Lugares, objeto, MT, movimiento, eventos, Orre |
| Sprites de Pokémon | PokeAPI, **del juego elegido** (R/Z, E, RF/VH). En listas densas, los **iconos de menú de Gen III** (32 px) |
| Sprites de objetos | PokeAPI `items/gen5/` (no hay juego de Gen III). Se cita en el pie |
| Etiqueta clara `.label` | Fuera **en los dos temas**. Ningún bloque invertido |
| Colores de tipo | **Canónicos**, aunque Dragón, Veneno, Fantasma y Volador sean morados. El veto al morado sigue para la interfaz |

## Reglas que no cambian

- Solo español. Datos reales de WikiDex; nada inventado. Si un dato no existe, se dice con el estado «Sin datos en origen».
- Nada de morado en la interfaz (sí en los chips de tipo, que son datos).
- Sin antetítulos sobre títulos, sin barras laterales en cajas, sin glifos Unicode como iconos (flechas `←`/`→` incluidas): iconos SVG dibujados, trazo 2, extremos redondeados, `viewBox="0 0 24 24"`.
- Cuatro tamaños: 1440×900, 390×844, 832×412 y 537×412. Modo compañero con `@media (max-height: 480px)`.
- Objetivos táctiles de al menos 44×44 px. Foco visible. `prefers-reduced-motion` anula transiciones.
- No se tocan las propuestas A y B ni `design/propuestas/datos.js` (A y B lo usan). Los datos nuevos van en un archivo aparte.
- Sin commit ni push.

## Archivos

| Archivo | Acción |
|---|---|
| `design/propuestas/c/logo.svg` | **Ya existe** (lo dibujó el líder). No se toca. Se copia su `path` a `c.js` |
| `design/propuestas/c/datos-r2.js` | **Nuevo.** Datos de la ronda 2 en `window.KC.r2` |
| `design/propuestas/c/c.css` | Reescribir según «Sistema» |
| `design/propuestas/c/c.js` | Ampliar: barra compartida, sprites, recientes, popover, búsqueda en pantalla baja |
| `design/propuestas/c/index.html` | Reescribir |
| `design/propuestas/c/charmander.html` | Reescribir |
| `design/propuestas/c/ruta-104.html` | Reescribir |
| `PRODUCT.md` | Dos líneas (ver «Documentación») |

Cada HTML carga en este orden: fuentes de Google (las mismas tres de ahora), `c.css`, `../datos.js`, `datos-r2.js`, `c.js` y su script.

## Sistema

### Tokens (añadir a los de `c.css`, que se conservan)

```css
:root{ --kz:#e0524a; --r-sm:6px; --r:10px; --r-lg:14px; }      /* oscuro */
:root[data-theme="light"]{ --kz:#c0352d; }
```

`--kz` es el rojo del zigzag de la barriga de Kecleon. **Es el mismo en todas las ediciones**: el cuerpo de Kecleon cambia de color (aquí `--ed`, `--ed-wash`, `--ed-text`), su zigzag rojo no. Contraste comprobado: 4,88:1 sobre `--ground` oscuro y 4,84:1 sobre `--ground` claro.

Borrar `--label` y `--label-ink` y todo lo que los use.

### Tipografía

Igual que ahora: Epilogue (títulos), Albert Sans (texto), Fragment Mono (solo números de catálogo y cifras). Todas las tablas con `font-variant-numeric: tabular-nums`.

| Uso | Estilo |
|---|---|
| h1 de registro | Epilogue 800, 52px/1, `letter-spacing:-0.025em`. ≤760px de ancho: 36px. Compañero: 24px |
| Número de catálogo | Fragment Mono 400, 72px/0.9, `letter-spacing:-0.05em`, color `--ed-text`. ≤760px: 40px. Compañero: 26px |
| h2 de bloque | Epilogue 800, 26px/1.1, `letter-spacing:-0.015em`; 44px de margen arriba, 12px abajo |
| h3 de sub-bloque | Epilogue 700, 18px/1.2; 24px arriba, 8px abajo |
| Texto | Albert Sans 15px/1.5 |
| Secundario | 13px, color `--mut` |

### El zigzag (motivo de marca)

Dos usos, **y no más**:

1. **Franja bajo la barra superior**, en todas las páginas, a todo el ancho:
   ```css
   .zz{height:8px;background:var(--kz);
     -webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='8' viewBox='0 0 16 8'%3E%3Cpath d='M0 6 8 2 16 6' fill='none' stroke='%23000' stroke-width='2.5'/%3E%3C/svg%3E") repeat-x 0 0/16px 8px;
             mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='8' viewBox='0 0 16 8'%3E%3Cpath d='M0 6 8 2 16 6' fill='none' stroke='%23000' stroke-width='2.5'/%3E%3C/svg%3E") repeat-x 0 0/16px 8px}
   ```
   El mismo `.zz` sirve de **subrayado del buscador** (abajo), con `background:var(--mut)` en reposo y `var(--kz)` con `:focus-within`.
2. **Borde inferior dentado de la cabecera de registro**: la banda de la cabecera termina en dientes de su propio color (no rojo):
   ```css
   .head{ -webkit-mask: linear-gradient(#000 0 0) top/100% calc(100% - 10px) no-repeat,
          url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='10'%3E%3Cpath d='M0 0h20L10 10z'/%3E%3C/svg%3E") bottom/20px 10px repeat-x;
          mask: (lo mismo); padding-bottom: calc(24px + 10px); }
   ```

### Marca

- Símbolo: `logo.svg` en línea (`fill="currentColor"`), color `--ed`: la cola cambia de color con la edición, como Kecleon.
- Logotipo: «The Kecleon Chamber», Epilogue 800, 18px, una línea, color `--ink`. Se oculta por debajo de 760px de ancho y en modo compañero (queda el símbolo).
- El enlace de marca va a `index.html`, mide al menos 44×44 y tiene `aria-label="The Kecleon Chamber, portada"` cuando el texto está oculto.
- Títulos de pestaña: `Charmander · The Kecleon Chamber`, `Ruta 104 · The Kecleon Chamber`, `The Kecleon Chamber`. Ningún «La Cámara» visible.

### Iconos (SVG en línea, `fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`)

| Nombre | Contenido del SVG |
|---|---|
| buscar (lupa con pupila: el ojo de Kecleon) | `<circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.8-4.8"/><circle cx="11.6" cy="9.4" r="2" fill="currentColor" stroke="none"/>` |
| cerrar | `<path d="M6 6l12 12M18 6 6 18"/>` |
| chevron | `<path d="m6 9 6 6 6-6"/>` |
| volver | `<path d="M19 12H5m6-6-6 6 6 6"/>` |
| flecha de evolución (la de lucide `ArrowRight`, como la app) | `<path d="M5 12h14M12 5l7 7-7 7"/>` |
| luna | `<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/>` |
| sol | `<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>` |
| hierba | `<path d="M3 20h18M6 20c0-4-1-7-3-9M9 20c0-5 0-9 2-12M13 20c0-4 1-8 4-10M17 20c0-3 1-5 3-6"/>` |
| surf (olas) | `<path d="M2 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 20c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M7 10c0-3 2-5 5-5 2 0 3.5 1 4 3-1.5-.6-3.4 0-3.4 2"/>` |
| lugar (poste indicador) | `<path d="M12 3v18M12 5h7l2 2.5-2 2.5h-7M12 12H5l-2 2.5L5 17h7"/>` |
| marca de tick | la `C.TICK` actual |

Las cañas de pescar **no** se dibujan: son los sprites de objeto `old-rod`, `good-rod`, `super-rod`.

### Sprites (helpers en `c.js`)

```js
C.SPR = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites";
C.GAME = { rubi:"ruby-sapphire", zafiro:"ruby-sapphire", esmeralda:"emerald", rojofuego:"firered-leafgreen", verdehoja:"firered-leafgreen" };
C.sprite = (n, ed = C.ed) => `${C.SPR}/pokemon/versions/generation-iii/${C.GAME[ed]}/${n}.png`; // 64×64
C.icon   = (n) => `${C.SPR}/pokemon/versions/generation-iii/icons/${n}.png`;                    // 32×32
C.item   = (slug) => `${C.SPR}/items/gen5/${slug}.png`;                                          // ~30×30
C.img = (src, alt, size, cls = "") =>
  `<img class="px ${cls}" src="${src}" alt="${C.esc(alt)}" width="${size}" height="${size}" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'px-miss',style:'width:${size}px;height:${size}px',title:'Sin sprite'}))">`;
```

- `.px{image-rendering:pixelated;display:block}`. `.px-miss{display:inline-block;border:1.5px dashed var(--rule);border-radius:var(--r-sm)}`.
- Tamaños permitidos (enteros del original, nunca escalas fraccionarias): sprite 64 o 128; icono 32; objeto 30.
- `alt`: el nombre del Pokémon u objeto, salvo que el nombre ya esté escrito al lado, en cuyo caso `alt=""`.
- Al cambiar de edición, todo sprite de Pokémon se vuelve a pintar con el juego nuevo (los renders ya cuelgan de `C.onEd`).
- **Regla del sistema:** todo enlace o fila que nombra un Pokémon lleva su icono a la izquierda, y todo objeto, su sprite.

### Chip de tipo

```css
.type{display:inline-flex;align-items:center;height:24px;padding:0 10px;border-radius:var(--r-sm);font:600 12px/1 var(--text);background:var(--t);color:var(--t-ink);white-space:nowrap}
```

Helper `C.type(nombre)` → `<span class="type" style="--t:#…;--t-ink:#…">Nombre</span>`. Tabla (contraste del texto comprobado, todos ≥ 4,5:1):

| Tipo | `--t` | `--t-ink` |
|---|---|---|
| Normal | #A8A878 | #111511 |
| Fuego | #F08030 | #111511 |
| Agua | #6890F0 | #111511 |
| Planta | #78C850 | #111511 |
| Eléctrico | #F8D030 | #111511 |
| Hielo | #98D8D8 | #111511 |
| Lucha | #C03028 | #ffffff |
| Veneno | #A040A0 | #ffffff |
| Tierra | #E0C068 | #111511 |
| Volador | #A890F0 | #111511 |
| Psíquico | #F85888 | #111511 |
| Bicho | #A8B820 | #111511 |
| Roca | #B8A038 | #111511 |
| Fantasma | #705898 | #ffffff |
| Dragón | #7038F8 | #ffffff |
| Siniestro | #705848 | #ffffff |
| Acero | #B8B8D0 | #111511 |

El helper acepta el nombre en cualquier caja («fuego», «Fuego»).

### Barra superior (compartida: `C.mountBar(opts)`)

Cada página tiene `<header class="top" id="bar"></header>` y llama a `C.mountBar({ search: true|false, eds: [claves permitidas] | undefined })`. `mountBar` pinta la barra **y** el `<div class="zz" aria-hidden="true"></div>` justo después del header.

Escritorio (≥761px de ancho y >480px de alto), 64px de alto, fondo `--panel`:

```
[cola+logotipo] [ buscador (flexible, máx. 520px) ]            [Gen III ▾] [■R ■Z ■ Esmeralda ■RF ■VH] [☾]
```

- **Buscador sin caja** (encargo del propietario): sin borde ni fondo. Icono buscar 20px `--mut` + `<input type="search">` 16px + `<kbd>/</kbd>`; bajo todo el conjunto, el `.zz` de 6px de alto en `--mut` que pasa a `--kz` con `:focus-within` (transición de color 200ms). El `outline` de foco va en el conjunto (`.q:focus-within{outline:2px solid var(--ink);outline-offset:4px;border-radius:var(--r-sm)}`), no en el input. Pulsar `/` fuera de un campo enfoca el buscador. Placeholder: «Busca Pokémon, lugares u objetos». `aria-label="Buscar"`. Escribir no hace nada todavía (los resultados son de la tanda 2).
- **Selector de generación**: botón 44px de alto, texto «Gen III» + chevron, `aria-haspopup="menu"`, `aria-expanded`. Abre un menú (`role="menu"`) bajo el botón con I, II, III, IV y V; solo III activa (`aria-checked="true"`), las demás `aria-disabled="true"` con el texto «Gen I · fuera del prototipo». Se cierra con Esc, con clic fuera y al elegir.
- **Selector de edición** («cartucho»): grupo `role="group" aria-label="Edición"`, sin contenedor con borde. Cada botón: 44×44 mínimo, cuadradito de 10×10 con `border-radius:2px` en el color de la edición (`KC.ediciones[i].color`) + abreviatura (Fragment Mono 600 13px). El pulsado: fondo `--ed-wash`, borde 1px `--ed`, y en vez de la abreviatura el **nombre completo** («Esmeralda») a ≥1100px de ancho. Deshabilitado: `opacity:.4` y `title="No existe en Rojo Fuego"`. Usa `C.edsHTML` actual adaptado.
- **Tema**: botón 44×44, en oscuro muestra el sol con `aria-label="Cambiar a tema claro"`, en claro la luna con `aria-label="Cambiar a tema oscuro"`.
- `mountBar({search:false})` (portada) no pinta el buscador en la barra a >480px de alto.

Móvil (≤760px de ancho, alto >480): `padding:0 12px`, `gap:4px`. Fila 1: cola (44×44, sin logotipo), Gen (a ≤480px de ancho solo «III», `aria-label="Generación III"`, 44px), las 5 ediciones con abreviatura (44×44), tema. Fila 2: buscador a todo el ancho. Comprobado: cabe en 390px con esos márgenes; si desborda, reduce el `gap`, no el objetivo táctil.

Compañero (alto ≤480px): una fila de 48px. Cola sin logotipo. Con ancho ≥621px, el buscador en línea; con menos (Thor abajo), un botón buscar de 44×44 (`aria-label="Buscar"`) que al pulsarlo pone sobre la barra un campo a todo el ancho con botón cerrar (`aria-label="Cerrar búsqueda"`); Esc también cierra y devuelve el foco al botón. Los `.facets` se ocultan.

### Cabecera de registro (sustituye a `.label` y `.fields`)

Una banda `.head` con fondo `--ed-wash` (cambia con la edición: `transition: background-color .25s ease-out`), esquinas superiores `--r-lg`, borde inferior dentado (ver zigzag), `padding:24px 28px`. Rejilla de tres columnas:

```
[ escenario ]  [ h1 · línea · chips · datos (dl) ]  [ número de catálogo ]
```

- **Escenario** (160×160): Pokémon → sprite de la edición a 128px, centrado, sobre una elipse de 120×20 px con `background: color-mix(in srgb, var(--ed) 30%, transparent)` y `border-radius:50%` a sus pies. Lugar → rejilla 3 columnas de iconos de 32px (gap 8) con las especies de **tu edición** en ese lugar, `role="img"` y `aria-label="Pokémon de la Ruta 104 en Esmeralda"` (texto con la edición actual).
- **h1** + **línea secundaria** (15px `--mut`) + **chips de tipo** (si aplica) + **`<dl class="facts">`**: rejilla `repeat(auto-fit, minmax(160px, 1fr))`, `dt` 13px `--mut`, `dd` 600 15px. Sin cajas ni bordes entre datos.
- **Número de catálogo**: a la derecha, alineado arriba, con su rótulo debajo en 13px `--mut`.
- Todo el texto sobre `--ed-wash` cumple AA (comprobado: `--ink` 13:1, `--mut` 6,6:1, `--ed-text` 8,4:1 en oscuro; `--mut` 5,6:1 y `--ed-text` 6:1 en claro).
- ≤760px de ancho: escenario de 96px (sprite a 64), número debajo del h1 en línea con la línea secundaria.
- Compañero: `padding:8px 12px 18px`, escenario con sprite a 64 (lugar: sin escenario), sin `.facts`, sin línea secundaria. h1 24px y número 26px en la misma fila.

### Matriz de ediciones

Se conserva tal cual (`.mx`, celda `.me`, ocre `.diff` con punto, botón «Comparar las N ediciones»), con estos cambios: cabecera de columna de tu edición con `box-shadow: inset 0 -3px 0 var(--ed)` (como ahora); nada de filas de grupo `tr.grp`.

### Estado «Sin datos en origen»

```html
<p class="state"><b>Sin datos en origen</b> WikiDex no recoge revanchas de Esmeralda en esta ruta.</p>
```
`.state{border:1.5px dashed var(--rule);border-radius:var(--r);padding:12px 16px;color:var(--mut)} .state b{display:block;color:var(--ink);font-weight:700}`.

### Pie

En las tres páginas, al final del `main`: `<p class="foot">Datos: WikiDex (CC BY-SA 3.0). Sprites: PokeAPI; los de objetos son de la quinta generación.</p>` (13px `--mut`, 40px arriba). Sustituye a «Fuente: WikiDex».

### Movimiento

Solo dos transiciones: color de `.head` al cambiar de edición (250ms ease-out) y color del `.zz` del buscador (200ms). `@media (prefers-reduced-motion: reduce){*{transition:none!important}}` se mantiene.

### Recientes (`C.visit`)

`C.visit({href, name, kind, icon})` guarda en `localStorage["kc-recent"]` una lista de hasta 5 entradas, la más reciente primero y sin duplicados por `href`. `icon` es el número nacional (Pokémon) o se omite (lugar). Charmander llama `C.visit({href:"charmander.html", name:"Charmander", kind:"Pokémon", icon:4})`; Ruta 104, `C.visit({href:"ruta-104.html", name:"Ruta 104", kind:"Lugar"})`.

## Datos nuevos: `datos-r2.js`

`window.KC.r2 = { ... }`. Todo sale de los fixtures de `scripts/wikidex/fixtures/`; donde no, se dice la fuente.

### `KC.r2.entrenadores`

Fuente: `Ruta_104.wikitext`. Rubí y Zafiro: líneas 183–380; sus revanchas: 383–700; Esmeralda: 702–913. **Ignora todo desde la línea 915 (ROZA).** Forma:

```js
{ rz: [T], rzRevanchas: [T], e: [T] }
// T = { clase:"Joven", nombre:"Berto", dinero:"128", equipo:[ { p:"Seedot", n:273, sexo:"♂", nv:6, hab:"Clorofila", obj:"", mov:["Venganza","Fortaleza"] } ] }
```

- `clase` = `Entrenador`, `nombre` = `Nombre` con «-» cambiado por « y » (`Gina-Mía` → `Gina y Mía`), `dinero` = `Ganancias` formateado con punto de miles (`1400` → `1.400`, `128` → `128`).
- Por cada `Pn`: `p`, `sexo` = `GPn`, `nv` = `NvPn`, `hab` = `HabPn`, `obj` = `ObjPn` (recortado), `mov` = `M1Pn..M4Pn` no vacíos, en orden.
- `n` (nacional): Magikarp 129, Zigzagoon 263, Linoone 264, Lotad 270, Lombre 271, Seedot 273, Taillow 276, Swellow 277, Shroomish 285, Breloom 286. Si sale otra especie, para y pregunta.
- Esmeralda no tiene sección de revanchas en la fuente.

### `KC.r2.objetos`

Iguales en Rubí, Zafiro y Esmeralda (la fuente da una sola lista de Gen III, líneas 110–143). Forma `{ zona, n, slug, cant, donde, tag }`; `tag` ∈ `"" | "Oculto" | "Regalo" | "Corte" | "Surf"`. Exactamente:

| zona | n | slug | cant | donde | tag |
|---|---|---|---|---|---|
| Sur | Baya Aranja | oran-berry | 2 | Cerca de la entrada al Bosque Petalia. | |
| Sur | Baya Meloc | pecha-berry | 2 | Cerca de la entrada al Bosque Petalia. | |
| Sur | Poké Ball | poke-ball | 1 | Saliendo por la salida del sureste del Bosque Petalia. | |
| Sur | Poción | potion | 1 | Al noroeste de los pescadores, a un lado de las escaleras. | Oculto |
| Sur | Escama corazón | heart-scale | 1 | 1 casilla a la derecha y 5 abajo del Pescador Darian. | Oculto |
| Sur | Antídoto | antidote | 1 | Al lado del chico pisando la arena. | Oculto |
| Norte | MT09 Recurrente | tm-grass | 1 | La entrega un chico a la salida norte del bosque. | Regalo |
| Norte | Baya Aranja | oran-berry | 2 | Debajo de la floristería. | |
| Norte | Baya Zreza | cheri-berry | 2 | Debajo de la floristería. | |
| Norte | Poké Ball | poke-ball | 1 | Al norte de la Floristería Pitiminí. | Oculto |
| Norte | Poción | potion | 1 | Al norte de la Floristería Pitiminí. | |
| Norte | Superpoción | super-potion | 1 | Al norte de la Floristería Pitiminí. | Oculto |
| Norte | Precisión X | x-accuracy | 1 | Después de la Chica Herminia. | Corte |
| Norte | Más PP | pp-up | 1 | Al este del lago. | Surf |
| Norte | Baya Atania | chesto-berry | 1 | La regala una anciana al noreste del lago. | Regalo |
| Norte | Baya Zreza | cheri-berry | 2 | En el noreste, al lado de la anciana. | |
| Norte | Baya Zanama | leppa-berry | 2 | En el noreste, al lado de la anciana. | |
| Norte | Hierba blanca | white-herb | 1 | La entrega una chica junto a los árboles a la derecha de la floristería, tras conseguir la Wailmegadera y la Medalla Dinamo y hablar con la vendedora de flores. | Regalo |

Y aparte `KC.r2.bayaDelDia = { donde: "Una al día, de la chica más al este de la floristería.", bayas: [["Baya Zreza","cheri-berry"],["Baya Atania","chesto-berry"],["Baya Meloc","pecha-berry"],["Baya Safre","rawst-berry"],["Baya Perasi","aspear-berry"],["Baya Zanama","leppa-berry"],["Baya Aranja","oran-berry"],["Baya Caquic","persim-berry"]] }`.

Cañas: `KC.r2.canas = { "Caña vieja":"old-rod", "Caña buena":"good-rod", "Supercaña":"super-rod" }`.

### `KC.r2.charmander`

Nivel, obtención, stats, sexo, peso y altura siguen en `KC.charmander` (datos.js). Se añade (fuente: `Charmander.wikitext` y páginas de MT de la caché):

```js
mt: [["MT01","Puño Certero","Lucha"],["MT02","Garra Dragón","Dragón"],["MT06","Tóxico","Veneno"],["MT10","Poder Oculto","Normal"],["MT11","Día Soleado","Fuego"],["MT17","Protección","Normal"],["MT21","Frustración","Normal"],["MT23","Cola férrea","Acero"],["MT27","Retroceso","Normal"],["MT28","Excavar","Tierra"],["MT31","Demolición","Lucha"],["MT32","Doble equipo","Normal"],["MT35","Lanzallamas","Fuego"],["MT38","Llamarada","Fuego"],["MT40","Golpe aéreo","Volador"],["MT42","Imagen","Normal"],["MT43","Daño secreto","Normal"],["MT44","Descanso","Psíquico"],["MT45","Atracción","Normal"],["MT50","Sofoco","Fuego"],["MO01","Corte","Normal"],["MO04","Fuerza","Normal"],["MO06","Golpe roca","Lucha"]],
huevo: [["Tambor","Normal"],["Poder pasado","Roca"],["Avalancha","Roca"],["Mordisco","Siniestro"],["Paliza","Siniestro"],["Enfado","Dragón"],["Danza espada","Normal"],["Danza dragón","Dragón"]],
// [movimiento, tipo, ediciones donde lo enseña un tutor]
tutor: [["Avalancha","Roca","E RF VH"],["Contraataque","Lucha","E RF VH"],["Danza espada","Normal","E RF VH"],["Doble filo","Normal","E RF VH"],["Golpe cuerpo","Normal","E RF VH"],["Megapuño","Normal","E RF VH"],["Megapatada","Normal","E RF VH"],["Mimético","Normal","E RF VH"],["Sísmico","Lucha","E RF VH"],["Sustituto","Normal","E RF VH"],["Aguante","Normal","E"],["Bofetón lodo","Tierra","E"],["Contoneo","Normal","E"],["Corte furia","Bicho","E"],["Puño dinámico","Lucha","E"],["Puño fuego","Fuego","E"],["Rapidez","Normal","E"],["Rizo defensa","Normal","E"],["Ronquido","Normal","E"],["Sonámbulo","Normal","E"]],
evolucion: [{ p:"Charmander", n:4 }, { p:"Charmeleon", n:5, cond:"Nv. 16" }, { p:"Charizard", n:6, cond:"Nv. 36" }]
```

Las MT y MO son iguales en las cinco ediciones de Gen III (la fuente no distingue), igual que los de huevo.

## Pantallas

### Charmander (`charmander.html`)

`C.mountBar({ search:true })`, `.facets` como ahora, explorador lista | registro.

**Lista lateral** (Pokédex nacional, 001–009 como ahora): cada fila con icono 32px + `#004` + nombre.

**Registro, en este orden:**

1. Enlace «Pokédex nacional» con icono volver (solo ≤1100px, como `.backlist`).
2. **Cabecera** (`.head`): escenario con el sprite de la edición; h1 «Charmander»; línea «Pokémon Lagartija»; chip Fuego; `facts`: Habilidad «Mar Llamas», Grupos huevo «Monstruo · Dragón», Sexo «87,5 % ♂ · 12,5 % ♀», Peso «8,5 kg», Altura «0,6 m». Número «004», rótulo «Nacional». (Poder Solar es habilidad oculta de Gen V: no va.)
3. **Obtención** (h2 «Obtención», leyenda «Distinto a tu edición» a la derecha): la matriz actual, filas Método, Dónde, Nivel, En su Pokédex regional.
4. **Evolución** (h2 «Evolución»): réplica de `src/components/pokemon/EvolutionChain.tsx` (rama lineal):
   - Fila centrada (`display:flex;justify-content:center;align-items:center;gap:8px`), con `overflow-x:auto` en su contenedor.
   - Cada Pokémon es un enlace tarjeta: `display:flex;flex-direction:column;align-items:center;padding:8px;border:2px solid var(--rule);border-radius:12px;background:var(--panel)`, `:hover{border-color:var(--mut);box-shadow:0 4px 12px rgb(0 0 0 / .25)}` con transición. Dentro, el sprite de la edición a 128px a ≥640px de ancho y a 64px por debajo (la app usa 96/112px; aquí se redondea a múltiplos enteros del original para que el pixel art no se deforme). Debajo, el nombre en 12px 600, `margin-top:4px`.
   - Entre tarjetas, una columna de `padding:0 20px` con la flecha de evolución (20px, `--mut`) y debajo la condición («Nv. 16») en 11px `--mut`, `white-space:nowrap`, `margin-top:4px`.
   - Charmander enlaza a `charmander.html`; Charmeleon y Charizard a `#`.
5. **Características** (h2): solo las barras de stats (la caja actual), con la barra en `--ed` en vez de `--ink`. Sin «Total».
6. **Movimientos** (h2), con cuatro h3:
   - «Por nivel»: la matriz actual de 5 ediciones; añadir tras el nombre del movimiento su chip de tipo (de `KC.charmander.movimientos`, campo 2).
   - «MT y MO»: tabla de 3 columnas (MT, Movimiento, Tipo) con las 23 filas; columna MT en Fragment Mono.
   - «Huevo»: tabla de 2 columnas (Movimiento, Tipo), 8 filas.
   - «Tutor»: matriz de 5 ediciones (columnas R Z E RF VH) con el tick de `C.TICK` (16px, `--ed-text`, `aria-label="Sí"`) o «—» (`aria-label="No"`); misma lógica de `.me`, `.other` y `.diff` que las demás matrices; chip de tipo tras el nombre.
7. Pie.

**Quitar:** «3 movimientos cambian entre ediciones», «Total 309», la caja «MT y MO en Gen III: 23», «Fuente: WikiDex» de la cabecera, el marco `sprite`.

**Compañero:** pestañas «Obtención», «Movimientos», «Datos» (Datos = Evolución + Características). La de Obtención va primero y abierta.

### Ruta 104 (`ruta-104.html`)

`C.mountBar({ search:true, eds: KC.ruta104.ediciones })`, `.facets` como ahora, explorador lista | registro. La lista lateral queda igual.

1. «Lugares de Hoenn» con icono volver (≤1100px).
2. **Cabecera**: escenario con los iconos de las especies de tu edición en esta ruta (únicas, en orden de aparición en `KC.ruta104.encuentros`; en Esmeralda: Poochyena, Wurmple, Marill, Taillow, Wingull, Pelipper, Magikarp). h1 «Ruta 104»; línea «Ruta de Hoenn · terrestre y marítima»; un párrafo «Une Ciudad Petalia con Ciudad Férrica. El Bosque Petalia la parte en dos.» (15px, máx. 60ch); `facts`: Conecta con (Ciudad Férrica · Ciudad Petalia · Ruta 105, enlaces), Dentro (Bosque Petalia · Floristería Pitiminí · Casa del Sr. Arenque, enlaces), MO «Corte · Surf». Número «104», rótulo «Ruta».
3. **Encuentros** (h2, leyenda «Distinto a tu edición»): la matriz R Z E con estos cambios:
   - Un `<tbody>` por método, con una primera columna `<th scope="rowgroup" rowspan="N">` de 56px que lleva solo el icono, centrado arriba: hierba y surf, el SVG a 24px con `<title>` («En la hierba», «Surfeando») y `role="img"`. La pesca no es un grupo: cada caña es su propio `<tbody>` de una fila, con el sprite de la caña (30px, `alt="Caña vieja"` etc.) en esa columna.
   - Columna Especie: icono 32px + nombre (600) + `#263` debajo en 12px `--mut`. Sin la condición «Caña vieja» en el texto (ya está en el icono).
   - Cabeceras de columna: «Método» (visualmente oculta con `.vh`), «Especie», R, Z, E (`<abbr title="Rubí">R</abbr>`…).
4. **Entrenadores** (h2). A su derecha, botón «Comparar con Rubí y Zafiro» (en Esmeralda) o «Comparar con Esmeralda» (en Rubí o Zafiro), `aria-pressed`; pulsado pasa a «Solo {tu edición}».
   - Rejilla de fichas: `grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap:12px`. Ficha: `border:1px solid var(--rule); border-radius:var(--r-lg); background:var(--panel); padding:10px 14px 12px; position:relative`.
   - Fila superior de la ficha: casilla «vencido» (la `.box` actual de 44px, etiqueta `Vencido: Joven Berto`) · clase en 13px `--mut` y nombre en 600 16px, apilados · a la derecha el dinero en 13px `--mut` Fragment Mono («112 ₽»). Marcado → nombre tachado como ahora.
   - **El equipo es lo principal**: fila de botones `.mon`, uno por Pokémon: `min-width:72px;min-height:84px`, sin borde, fondo transparente, radio `--r`; dentro, sprite de la edición a 64px y debajo «Nv. 6» en Fragment Mono 12px con el sexo en `--mut`. `:hover` y `[aria-expanded=true]` → fondo `--panel2`. `aria-label="Seedot, nivel 6: ver movimientos"`, `aria-expanded`, `aria-controls`.
   - **Movimientos al pasar el ratón** (encargo del propietario): un panel `.pop` hermano del botón, posicionado respecto a la **ficha** (`position:absolute; left:12px; right:12px; top:calc(100% - 8px); z-index:5`), fondo `--panel2`, borde 1px `--rule`, radio `--r`, sombra `0 8px 24px rgb(0 0 0 / .35)`, padding 12px. Se muestra con `.mon:hover + .pop`, `.mon:focus-visible + .pop` y `.mon[aria-expanded=true] + .pop`. Un clic (o toque) alterna `aria-expanded` y cierra los demás; Esc y clic fuera cierran. Contenido: «Seedot ♂ · Nv. 6» (600), lista de movimientos (uno por línea, en el orden de la fuente), y en 13px `--mut` «Habilidad: Clorofila» y, si lleva objeto, «Lleva: Pepita» con el sprite `nugget` a 30px (los objetos que lleven: busca su slug en `src/data/item-data.json` por `nameEs`; si no aparece, para y pregunta).
   - Por defecto se ven los entrenadores de tu edición (`e` en Esmeralda, `rz` en Rubí y Zafiro) y debajo h3 «Revanchas»: en Rubí/Zafiro las fichas de `rzRevanchas`; en Esmeralda el estado «Sin datos en origen / WikiDex no recoge revanchas de Esmeralda en esta ruta.».
   - Con «Comparar» pulsado se añade, tras lo anterior, un h3 «En Rubí y Zafiro» (o «En Esmeralda») con las fichas de la otra lista y sus revanchas si las hay. Una ficha de la otra lista cuyo par por clase+nombre existe en tu edición con distinto equipo o dinero lleva, junto al nombre, el punto ocre (`--diff`, 8px) y el texto «Cambia en {tu edición}» (13px).
5. **Objetos** (h2). Dos h3, «Sur» y «Norte», cada uno con una **cuadrícula** `repeat(auto-fill, minmax(220px, 1fr)); gap:8px`.
   - Ficha de objeto: `display:grid; grid-template-columns:40px minmax(0,1fr) 44px; gap:8px; align-items:start; padding:10px 6px 10px 12px; border:1px solid var(--rule); border-radius:var(--r); background:var(--panel); min-height:72px`. Columna 1: sprite 30px centrado en 40×40. Columna 2: nombre 600 («Baya Aranja ×2» cuando `cant>1`), debajo `donde` en 13px `--mut`, y si hay `tag`, la píldora `.pill` actual debajo. Columna 3: la casilla `.box` («Recogido: Baya Aranja ×2»).
   - Al final de «Norte», una ficha que ocupa toda la fila (`grid-column:1 / -1`) para la **baya del día**: nombre «Baya del día», `donde`, y la fila de los 8 sprites de bayas a 30px con su `alt`. Sin casilla.
6. Pie.

**Quitar:** «6 en Rubí y Zafiro, 7 en Esmeralda», «15, iguales en las tres ediciones», el marco «mapa del juego», las filas de grupo «En la hierba / Surfeando / Pescando», «Ediciones» de los datos.

**Compañero** (pestañas «Encuentros», «Entrenadores», «Objetos»; Encuentros abierta): en vez de la matriz, la **vista rápida** de tu edición, que tiene que caber en 537×412 **sin desplazarse** (criterio de aceptación de la issue):
- Una fila por método: `display:grid; grid-template-columns:40px minmax(0,1fr); gap:6px 8px`. Columna 1: icono del método (24px) centrado en 40×40. Columna 2: chips en `flex-wrap:wrap; gap:6px`.
- Chip: alto 40px, `border:1px solid var(--rule); border-radius:var(--r-sm); padding:0 8px 0 2px; display:flex; align-items:center; gap:4px`; icono 32px + dos líneas: nombre (12px 600) y «40 % · nv. 4–5» (11px `--mut`, Fragment Mono para las cifras).
- La pesca es una sola fila: la columna 1 vacía y cada chip empieza por el sprite de su caña a 30px (`alt` con el nombre de la caña), antes del icono del Pokémon.
- Debajo, el botón «Comparar las 3 ediciones» que muestra la matriz (mecanismo `.mx-all` actual).
- En Thor arriba (832×412) igual, con la lista lateral de 240px.

### Portada (`index.html`)

`C.mountBar({ search:false })`. `<h1 class="vh">The Kecleon Chamber</h1>`.

1. **Fila principal** (`grid-template-columns: minmax(0,1.4fr) minmax(0,1fr); gap:48px; padding-top:40px`):
   - Izquierda: **buscador grande**, mismo lenguaje que el de la barra: icono buscar 28px, `<input type="search">` Epilogue 700 34px, placeholder «Charmander, Ruta 104, Piedra Trueno…», `aria-label="Buscar en Esmeralda"` (con la edición actual), y debajo el `.zz` de 10px de alto (`--mut` → `--kz` al enfocar). Debajo, los filtros actuales («En Esmeralda:» + 4 `.facet`).
   - Derecha: h2 «Abiertos hace poco» y la lista de `localStorage["kc-recent"]`: filas de 52px enlazadas, icono 32px (Pokémon) o el icono «lugar» a 24px en caja de 32 (lugar), nombre 600 y tipo («Pokémon», «Lugar») en 13px `--mut`. Vacía: «Todavía no has abierto ninguna ficha.» en 15px `--mut`.
2. **Registro de cajones**: el `ol.register` actual con estos cambios: fuera las descripciones `.what`; el recuento se queda; los enlaces rápidos llevan icono o sprite (Charmander 4, Poochyena 261, Marill 183; «MT y MO» `tm-normal`, «Bayas» `oran-berry`, «Piedras evolutivas» `thunder-stone`). Eventos: sin recuento (quitar «Lista pendiente de cargar»). Orre: «2» y «juegos: Colosseum y XD».
3. Pie.

**Quitar:** «La Cámara» como h1 visible, la intro, la sección «Lo que cambia en tu edición» y su script.

**Móvil 390:** buscador a todo el ancho, «Abiertos hace poco» debajo, luego el registro como ahora.

**Compañero:** buscador grande oculto (está el de la barra); primero «Abiertos hace poco» con un máximo de 3 filas de 44px y sin h2 visible (`aria-label` en la lista), después el registro compacto actual.

## Documentación

`PRODUCT.md`, sección Brand Commitments:
- «Nombre: **Kecleon Chamber** (…)» → «Nombre: **The Kecleon Chamber** (…)», el resto de la frase igual. En el resto del documento, «Kecleon Chamber» → «The Kecleon Chamber».
- «Logo: el sprite de Kecleon dibujado en línea (decisión del propietario). Tiene que leerse a 16 px.» → «Logo: la cola enroscada de Kecleon, en el color de la edición; motivo propio: el zigzag de su barriga, en rojo fijo (decisión del propietario, ronda 2 del rediseño). Tiene que leerse a 16 px.»

## Reparto y «hecho cuando»

Un solo `implementer`, tareas en este orden:

1. **Datos** (`datos-r2.js`). Hecho cuando: `node -e` que cargue `datos.js` y `datos-r2.js` en un `window` simulado imprime 6 entrenadores en `rz`, 12 en `rzRevanchas`, 7 en `e`, 18 objetos, 23 MT/MO, 8 de huevo y 20 de tutor; y cada Pokémon de entrenador tiene `n`.
2. **Sistema** (`c.css`, `c.js`). Hecho cuando: las tres páginas cargan sin errores de consola con la barra nueva.
3. **Charmander**, 4. **Ruta 104**, 5. **Portada**. Cada una hecha cuando: `node <scratchpad>/cap2.js <carpeta> <página>` no informa desbordamiento ni errores en ningún tamaño, y las capturas enseñan todo lo de su sección.
6. **PRODUCT.md**.

Script de capturas: `C:\Users\Ivan\AppData\Local\Temp\claude\9ff67665e3e5ca21\abaa22e5-4105-47ae-b1c9-5b841fbd86a7\scratchpad\cap2.js` (sin servidor: `file://`; nunca `next dev`). Guarda las capturas en `...\scratchpad\r2-t1\`. Comprueba además a mano: en 537×412 la pestaña Encuentros de Ruta 104 en Esmeralda se ve entera sin desplazar; el popover de movimientos se abre con ratón, teclado (Tab + Intro) y toque; el selector de Gen abre y cierra con Esc.
