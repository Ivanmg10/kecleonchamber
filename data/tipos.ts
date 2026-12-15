import type { ClaveJuego } from "./juegos"
export type { ClaveJuego, Juego } from "./juegos"
/** ok = dato estructurado; no_disponible = no está en ese juego; sin_datos_en_origen = WikiDex no lo trae;
 *  sin_estructurar = solo se guarda el texto original. */
export type Estado = "ok" | "no_disponible" | "sin_datos_en_origen" | "sin_estructurar"
export interface Fuente { titulo: string; revid: number }

// Las Islas Sete se incluyen en Kanto.
export type Region = "kanto" | "johto" | "hoenn" | "sinnoh" | "teselia" | "aura"
export type TipoLugar = "ruta" | "ciudad" | "pueblo" | "bosque" | "cueva" | "edificio" | "isla" | "gimnasio" | "otro"
export type Momento = "manana" | "dia" | "noche"
export type Cana = "vieja" | "buena" | "super"
export type MetodoEncuentro =
  | "hierba" | "hierba-oscura" | "hierba-movimiento" | "caminando" | "surfeando" | "surfeando-sombra"
  | "pescando" | "pescando-sombra" | "buceando" | "nube-polvo" | "charcos" | "aire" | "claro-oculto"
  | "golpe-cabeza" | "golpe-roca" | "pokeradar" | "manada" | "especial" | "regalo" | "intercambio"
  | "fosil" | "pokemon-de-n" | "interior-gimnasio" | "poke-espacio"

export interface Encuentro {
  slug: string | null
  nombre: string
  metodo: MetodoEncuentro
  momento: Momento | null
  cana: Cana | null
  nivel: { min: number; max: number } | null
  nivelTexto: string
  porcentaje: number | null
  porcentajeTexto: string
  condicion: string | null
  zona?: string
}

export interface ObjetoEnLugar {
  slug: string | null
  nombre: string
  sprite: string | null
  descripcion: string
  oculto: boolean
  cantidad: number | null
  recurrente: boolean
  movimientoMt: string | null
}

export type Moneda = "pm" | "pb" | "pv" | "fichas"

export interface ArticuloTienda {
  slug: string | null
  nombre: string
  sprite: string | null
  precio: number | null
  moneda: Moneda | null
  precioTexto: string
  categoria: string
  movimientoMt: string | null
}

export interface Tienda { nombre: string; articulos: ArticuloTienda[] }

export interface PokemonDeEntrenador {
  slug: string | null
  nombre: string
  nivel: number | null
  sexo: "macho" | "hembra" | null
  objeto: string | null
  habilidad: string | null
  oscuro: boolean
  movimientos: { slug: string | null; nombre: string }[]
}

export interface Entrenador {
  clase: string
  nombre: string | null
  especialidad: string | null
  lider: boolean
  revancha: boolean
  dinero: number | null
  equipo: PokemonDeEntrenador[]
}

export interface Conexion { slug: string | null; nombre: string; direccion: string | null }

export interface PlantaMapa { ruta: string; planta: string | null }

export interface MapaLugar {
  origen: "juego" | "generico" | "otro_juego"
  juego: ClaveJuego
  plantas: PlantaMapa[]
}

export interface Lugar {
  slug: string
  titulo: string
  nombre: string
  nombreHispano: string | null
  tipo: TipoLugar
  regiones: Region[]
  descripcion: string
  conexiones: Conexion[]
  mapa: string | null
  mapas?: Partial<Record<ClaveJuego, MapaLugar>>
  imagen: PorJuego<string>
  imagenesZona?: Record<string, string>
  encuentros: PorJuego<Encuentro[]>
  objetos: PorJuego<ObjetoEnLugar[]>
  tiendas: PorJuego<Tienda[]>
  entrenadores: PorJuego<Entrenador[]>
  fuente: Fuente
}

export interface LugarIndice {
  slug: string
  nombre: string
  titulo: string
  nombreHispano: string | null
  tipo: TipoLugar
  regiones: Region[]
  juegos: ClaveJuego[]
  imagen: PorJuego<string>
}

export type Gen = 1 | 2 | 3 | 4 | 5
export type ClaveGen = "1" | "2" | "3" | "4" | "5"
export type Tipo = "normal" | "lucha" | "volador" | "veneno" | "tierra" | "roca" | "bicho" | "fantasma" | "acero"
  | "fuego" | "agua" | "planta" | "electrico" | "psiquico" | "hielo" | "dragon" | "siniestro" | "desconocido"
export type Clase = "fisico" | "especial" | "estado"
export type Marca =
  | { estado: "no_disponible" }
  | { estado: "sin_datos_en_origen" }
  | { estado: "sin_estructurar"; texto: string }
export type IgualQue = { igualQue: ClaveJuego }
export type PorJuego<T> = Record<ClaveJuego, T | Marca | IgualQue>
export type PorGen<T> = Record<ClaveGen, T | Marca>
export type GrupoMt = "1" | "2" | "3-rze" | "3-rfvh" | "4-dppt" | "4-hgss" | "5"

export interface Stats {
  ps: number
  ataque: number
  defensa: number
  velocidad: number
  especial?: number // Gen I
  ataqueEsp?: number // Gen II+
  defensaEsp?: number // Gen II+
}
export interface Habilidad { nombre: string; oculta: boolean }
export interface DatosGen {
  tipos: Tipo[]
  stats: Stats | Marca
  habilidades: Habilidad[] | null
  gruposHuevo: string[] | null
}
export interface Condicion {
  texto: string
  objeto?: { nombre: string; sprite: string | null }
  momento?: "dia" | "noche"
}
export interface Rama { slug: string; nacional: number; condicion: PorGen<Condicion> | null }
export type Metodo = "salvaje" | "inicial" | "regalo" | "intercambio" | "evento" | "evolucion" | "cria" | "estatico" | "otro" | "oscuro"
export interface Via { metodo: Metodo; lugares: string[]; nivel: string | null; condicion: string | null; texto: string }
export interface Obtencion { vias: Via[]; texto: string }
export interface Aprendizaje {
  nivel: [number, string][] | Marca
  mt: [string, string][] | Marca
  huevo: string[] | Marca | null
  tutor: string[]
}
export interface Pokemon {
  slug: string
  nacional: number
  nombre: string
  forma: string | null
  especie: string
  formas: { slug: string; forma: string }[]
  categoria: string
  generacion: Gen
  sprite: string
  variantes: { nombre: string; sprite: string }[]
  sexo: { macho: number; hembra: number } | null
  peso: number
  altura: number
  porGen: PorGen<DatosGen>
  regional: Partial<Record<ClaveJuego, number>>
  evolucion: Rama[][]
  obtencion: PorJuego<Obtencion> | null
  movimientos: PorJuego<Aprendizaje>
  especiales: { juego: ClaveJuego; movimiento: string | null; nombre: string; texto: string }[]
  fuente: Fuente
}
export interface DatosMov { tipo: Tipo; clase: Clase; potencia: number | null; precision: number | null; pp: number }
export interface Aprenden { nivel: [string, number][]; mt: string[]; huevo: string[]; tutor: string[] }
export interface Movimiento {
  slug: string
  nombre: string // nombre en Gen V (o en la última gen ≤ 5 en que existe); de él sale el slug
  nombreActual: string
  nombreHispano: string | null
  nombrePorGen: PorGen<string>
  nombreIngles: string
  generacion: Gen
  porGen: PorGen<DatosMov>
  efecto: { desde: Gen; hasta: Gen | null; texto: string }[]
  aprenden: PorJuego<Aprenden>
  fuente: Fuente
}
export interface PokemonIndice {
  slug: string
  nacional: number
  nombre: string
  forma: string | null
  especie: string
  sprite: string
  regional: Partial<Record<ClaveJuego, number>>
  porGen: PorGen<{ tipos: Tipo[]; gruposHuevo: string[] | null }>
}
export interface MovimientoIndice { slug: string; nombre: string; nombrePorGen: PorGen<string>; porGen: PorGen<DatosMov> }
export type MtJson = Record<GrupoMt, [string, string][]> // [código, slug del movimiento]

export type RegionEvento = "japon" | "europa" | "america"
export type FechaEvento = { texto: string } | { estado: "no_realizado" } | { estado: "sin_datos_en_origen" }

export interface PokemonDeEvento {
  slug: string | null
  nombre: string
  regiones: RegionEvento[]
  variocolor: boolean
  nivel: number | null
  nivelTexto: string
  sexo: "macho" | "hembra" | "ambos" | null
  ball: string | null
  objeto: string | null
  eo: string[]
  id: string[]
  naturaleza: string | null
  habilidad: string[]
  movimientos: { slug: string | null; nombre: string }[]
  cinta: string | null
  origen: "ficha" | "pagina" | "modelo"
}

export interface Evento {
  id: string
  gen: 3 | 4 | 5
  nombre: string
  año: number | null
  juegos: ClaveJuego[] | { estado: "sin_datos_en_origen" }
  fechas: Record<RegionEvento, FechaEvento>
  descripcion: string
  pokemon: PokemonDeEvento[] | { estado: "sin_estructurar"; texto: string }
  paginaDedicada: string | null
  fuente: Fuente
  fuentePagina: Fuente | null
}

export type MetodoObjeto =
  | "suelo" | "oculto" | "tienda" | "regalo" | "canje" | "premio"
  | "salvaje" | "recogida" | "evento" | "otro"

export interface ViaObjeto {
  metodo: MetodoObjeto
  lugares: string[]
  precio: number | null
  moneda: Moneda | null
  condicion: string | null
  texto: string
}

export interface ObtencionObjeto { vias: ViaObjeto[]; texto: string }

export interface ObjetoEnLugarRef { lugar: string; oculto: boolean; cantidad: number | null; recurrente: boolean; descripcion: string }
export interface ObjetoEnTiendaRef { lugar: string; tienda: string; precio: number | null; moneda: Moneda | null; precioTexto: string }

export interface MtObjeto {
  codigo: string
  movimiento: Partial<Record<GrupoMt, string>>
  precio: Partial<Record<ClaveGen, { compra: number | null; venta: number | null }>>
  medalla: Partial<Record<ClaveJuego, string>>
}

export interface Objeto {
  slug: string
  titulo: string
  nombre: string
  nombreHispano: string | null
  nombreIngles: string | null
  generacion: Gen
  categoria: string | null
  descripcion: string
  sprite: string | null
  alias: string[]
  mt: MtObjeto | null
  obtencion: PorJuego<ObtencionObjeto>
  enLugares: PorJuego<ObjetoEnLugarRef[]>
  tiendas: PorJuego<ObjetoEnTiendaRef[]>
  notas: string[]
  fuente: Fuente
}

export type Bolsillo = "objetos" | "medicinas" | "balls" | "mt" | "bayas" | "cartas" | "batalla" | "clave"

export interface ObjetoIndice {
  slug: string
  nombre: string
  categoria: string | null
  sprite: string | null
  generacion: Gen
  mt: string | null
  bolsillo: Bolsillo
  juegos: ClaveJuego[]
}
