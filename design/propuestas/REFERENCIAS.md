# Referencias para las tres propuestas

Qué se toma de cada referencia y por qué. Se toma **organización y mecanismos**, nunca el aspecto ni contenido de otros sitios.

## Wikis y enciclopedias

| Referencia | Qué hace bien | Qué tomamos |
|---|---|---|
| **Wikipedia, Vector 2022** ([documentación de diseño](https://www.mediawiki.org/wiki/Skin:Vector/2022/Design_documentation), [Desktop Improvements](https://www.mediawiki.org/wiki/Reading/Web/Desktop_Improvements)) | Ancho de línea limitado, porque la gente lee más rápido y con más precisión. Índice fijo a un lado, que lleva a explorar más el artículo. Cabecera fija, con un 15 % menos de desplazamiento | Índice lateral fijo en artículos largos (ficha de Pokémon), texto a un ancho cómodo y cabecera compacta fija |
| **Old School RuneScape Wiki** ([infobox con versiones](https://oldschool.runescape.wiki/w/Template:Standard_infobox_parameters), [switch sincronizado](https://runescape.wiki/w/Template:Synced_switch/doc)) | La infobox tiene botones de versión. Al cambiar de versión cambia también el resto de la página ("synced switch"), y si un dato no existe en esa versión cae a la versión por defecto. Con muchas versiones, los botones pasan a desplegable | **La edición como interruptor sincronizado de todo el artículo**: es exactamente nuestro caso por juego. Con más de seis ediciones, desplegable |
| **Bulbapedia / WikiDex** | Tablas de encuentros con una columna por edición y navboxes de región al pie | Una sola tabla por lugar, con presencia por edición visible. Navbox de región al final de cada lugar (Rutas de Hoenn en orden) |
| **PokémonDB** ([guía de localizaciones](https://pokemondb.net/news/24/new-location-guide-now-online-plus-quick-search)) | Cada Pokémon una vez por tabla, con las condiciones (edición, hora, estación) como columnas | Filas por especie y método, no por tasa. Lo mismo que arregló el bug de Wurmple |
| **Manuales y buenas prácticas de wiki.gg y Fandom** ([portadas](https://support.wiki.gg/wiki/Main_Pages), [barra lateral](https://support.wiki.gg/wiki/About), [navboxes](https://help.fandom.com/wiki/Main_page_and_navigation)) | La portada es la raíz y la barra lateral la navegación principal. Navboxes al pie para lo relacionado | Portada con portales y barra lateral de secciones en escritorio |
| **StrategyWiki** ([guía de página de juego](https://strategywiki.org/wiki/StrategyWiki:Guide/Main_game_page)) | Guías organizadas por capítulos en el orden del juego | El orden de la partida como columna vertebral (propuesta B) |

## Seguimiento y mapas

| Referencia | Qué hace bien | Qué tomamos |
|---|---|---|
| **Map Genie** ([fichas de app](https://apps.apple.com/app/id1618843254)) | Marcas lo encontrado, se cuenta el progreso por región hacia el 100 %, categorías filtrables, búsqueda rápida, notas | Progreso por lugar y por región en la propuesta B; marcar objetos y entrenadores |
| **Trackers de nuzlocke** (PokeTools, nuzlocke.netlify.app) | Rutas en orden con su encuentro, filtro de lo que falta | "Lo que te falta en esta ruta" como filtro |

## Catálogos y bases de datos

| Referencia | Qué hace bien | Qué tomamos |
|---|---|---|
| **Fichas de colección de museo** (registro con número de catálogo, campos fijos y piezas relacionadas) | Todo objeto tiene la misma anatomía; se compara por campos | Ficha como registro y **matriz comparativa por edición**: filas = datos, columnas = ediciones (propuesta C) |
| **Navegadores facetados** (búsqueda + filtros + lista/detalle) | Llegas a cualquier cosa en dos pasos y ves el detalle sin perder la lista | Vista lista/detalle a dos paneles, ideal para la Thor de arriba (propuesta C) |

## Descartado a propósito

- Copiar la piel de WikiDex, Bulbapedia o Wikipedia: el encargo pide no clonar.
- Interfaces de los propios juegos (marcos de menú, fuentes de consola): en una herramienta de consulta acaban siendo un disfraz.
- Morado, por petición expresa del propietario.
