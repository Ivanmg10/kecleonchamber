import type { ClaveJuego } from "./juegos"
export type { ClaveJuego, Juego } from "./juegos"
/** ok = dato estructurado; no_disponible = no está en ese juego; sin_datos_en_origen = WikiDex no lo trae;
 *  sin_estructurar = solo se guarda el texto original. */
export type Estado = "ok" | "no_disponible" | "sin_datos_en_origen" | "sin_estructurar"
export interface Fuente { titulo: string; revid: number }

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
export type Metodo = "salvaje" | "inicial" | "regalo" | "intercambio" | "evento" | "evolucion" | "cria" | "estatico" | "otro"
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
