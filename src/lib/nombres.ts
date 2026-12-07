import type { Cana, Clase, Gen, Metodo, MetodoEncuentro, MetodoObjeto, Momento, Moneda, Region, Tipo, TipoLugar } from "@data/tipos"
import type { NombreIcono } from "@/components/Icono"

export const TIPOS: Record<Tipo, { nombre: string; color: string; tinta: string }> = {
  normal: { nombre: "Normal", color: "#A8A878", tinta: "#111511" },
  fuego: { nombre: "Fuego", color: "#F08030", tinta: "#111511" },
  agua: { nombre: "Agua", color: "#6890F0", tinta: "#111511" },
  planta: { nombre: "Planta", color: "#78C850", tinta: "#111511" },
  electrico: { nombre: "Eléctrico", color: "#F8D030", tinta: "#111511" },
  hielo: { nombre: "Hielo", color: "#98D8D8", tinta: "#111511" },
  lucha: { nombre: "Lucha", color: "#C03028", tinta: "#ffffff" },
  veneno: { nombre: "Veneno", color: "#A040A0", tinta: "#ffffff" },
  tierra: { nombre: "Tierra", color: "#E0C068", tinta: "#111511" },
  volador: { nombre: "Volador", color: "#A890F0", tinta: "#111511" },
  psiquico: { nombre: "Psíquico", color: "#F85888", tinta: "#111511" },
  bicho: { nombre: "Bicho", color: "#A8B820", tinta: "#111511" },
  roca: { nombre: "Roca", color: "#B8A038", tinta: "#111511" },
  fantasma: { nombre: "Fantasma", color: "#705898", tinta: "#ffffff" },
  dragon: { nombre: "Dragón", color: "#7038F8", tinta: "#ffffff" },
  siniestro: { nombre: "Siniestro", color: "#705848", tinta: "#ffffff" },
  acero: { nombre: "Acero", color: "#B8B8D0", tinta: "#111511" },
  desconocido: { nombre: "???", color: "#68A090", tinta: "#111511" },
}

export const ORDEN_TIPOS = (Object.keys(TIPOS) as Tipo[]).filter((tipo) => tipo !== "desconocido")

export function tiposDeGen(gen: Gen): Tipo[] {
  return gen === 1
    ? ORDEN_TIPOS.filter((tipo) => tipo !== "acero" && tipo !== "siniestro")
    : [...ORDEN_TIPOS]
}

export const CLASES: Record<Clase, string> = { fisico: "Físico", especial: "Especial", estado: "Estado" }

export const GRUPOS_HUEVO: Readonly<Partial<Record<string, string>>> = {
  monstruo: "Monstruo",
  "agua-1": "Agua 1",
  "agua-2": "Agua 2",
  "agua-3": "Agua 3",
  bicho: "Bicho",
  volador: "Volador",
  planta: "Planta",
  campo: "Campo",
  hada: "Hada",
  humanoide: "Humanoide",
  mineral: "Mineral",
  amorfo: "Amorfo",
  ditto: "Ditto",
  dragon: "Dragón",
  desconocido: "Desconocido",
}

export function nombreGrupoHuevo(clave: string): string {
  return Object.hasOwn(GRUPOS_HUEVO, clave) ? GRUPOS_HUEVO[clave] ?? clave : clave
}

export const METODOS: Record<Metodo, string> = {
  salvaje: "Salvaje",
  inicial: "Inicial",
  regalo: "Regalo",
  intercambio: "Intercambio",
  evento: "Evento",
  evolucion: "Evolución",
  cria: "Cría",
  estatico: "Estático",
  otro: "Otro",
  oscuro: "Pokémon oscuro",
}

export const ORDINALES: Record<Gen, string> = {
  1: "primera", 2: "segunda", 3: "tercera", 4: "cuarta", 5: "quinta",
}

export const numero3 = (n: number): string => `#${String(n).padStart(3, "0")}`

export const METODOS_ENCUENTRO: Record<MetodoEncuentro, { texto: string; icono: NombreIcono }> = {
  hierba: { texto: "En la hierba", icono: "hierba" },
  "hierba-oscura": { texto: "En la hierba oscura", icono: "hierbaOscura" },
  "hierba-movimiento": { texto: "Cuando la hierba se mueve", icono: "hierbaMovimiento" },
  caminando: { texto: "Caminando", icono: "caminando" },
  surfeando: { texto: "Surfeando", icono: "surf" },
  "surfeando-sombra": { texto: "Surfeando en la sombra del agua", icono: "surfSombra" },
  pescando: { texto: "Pescando", icono: "cana" },
  "pescando-sombra": { texto: "Pescando en la sombra del agua", icono: "canaSombra" },
  buceando: { texto: "Buceando", icono: "buceo" },
  "nube-polvo": { texto: "En nube de polvo", icono: "polvo" },
  charcos: { texto: "En los charcos", icono: "charco" },
  aire: { texto: "Por el aire", icono: "aire" },
  "claro-oculto": { texto: "Claro oculto", icono: "claro" },
  "golpe-cabeza": { texto: "Con Golpe Cabeza", icono: "arbol" },
  "golpe-roca": { texto: "Con Golpe Roca", icono: "roca" },
  pokeradar: { texto: "Pokéradar", icono: "radar" },
  manada: { texto: "En manada", icono: "manada" },
  especial: { texto: "Pokémon especiales", icono: "especial" },
  regalo: { texto: "Regalado", icono: "regalo" },
  intercambio: { texto: "Intercambiando", icono: "intercambio" },
  fosil: { texto: "Reviviendo un fósil", icono: "fosil" },
  "pokemon-de-n": { texto: "Pokémon de N", icono: "corona" },
  "interior-gimnasio": { texto: "En el gimnasio", icono: "gimnasio" },
  "poke-espacio": { texto: "Poké espacio", icono: "pokeEspacio" },
}

export const METODOS_OBJETO: Record<MetodoObjeto, { texto: string; icono: NombreIcono }> = {
  suelo: { texto: "En el suelo", icono: "suelo" },
  oculto: { texto: "Oculto", icono: "oculto" },
  tienda: { texto: "Tienda", icono: "tienda" },
  regalo: { texto: "Regalo", icono: "regalo" },
  canje: { texto: "Canje", icono: "canje" },
  premio: { texto: "Premio", icono: "premio" },
  salvaje: { texto: "Lo lleva un Pokémon salvaje", icono: "hierba" },
  recogida: { texto: "Recogida", icono: "recogida" },
  evento: { texto: "Evento", icono: "evento" },
  otro: { texto: "Otro", icono: "lugar" },
}

export const CANAS: Record<Cana, { texto: string; sprite: string }> = {
  vieja: { texto: "Caña vieja", sprite: "old-rod" },
  buena: { texto: "Caña buena", sprite: "good-rod" },
  super: { texto: "Supercaña", sprite: "super-rod" },
}

export const MOMENTOS: Record<Momento, string> = { manana: "Mañana", dia: "Día", noche: "Noche" }

export const REGIONES_LUGAR: Record<Region, string> = {
  kanto: "Kanto", johto: "Johto", hoenn: "Hoenn", sinnoh: "Sinnoh", teselia: "Teselia", aura: "Aura",
}

export const TIPOS_LUGAR: Record<TipoLugar, { singular: string; plural: string }> = {
  ruta: { singular: "Ruta", plural: "Rutas" },
  ciudad: { singular: "Ciudad", plural: "Ciudades" },
  pueblo: { singular: "Pueblo", plural: "Pueblos" },
  bosque: { singular: "Bosque", plural: "Bosques" },
  cueva: { singular: "Cueva", plural: "Cuevas" },
  isla: { singular: "Isla", plural: "Islas" },
  edificio: { singular: "Edificio", plural: "Edificios" },
  gimnasio: { singular: "Gimnasio", plural: "Gimnasios" },
  otro: { singular: "Lugar", plural: "Otros" },
}

const formatoCifra = new Intl.NumberFormat("es-ES", { useGrouping: "always" })
const SIMBOLOS_MONEDA: Record<Moneda, string> = { pm: "₽", pb: "PB", pv: "PV", fichas: "fichas" }

export function cifra(n: number): string {
  return formatoCifra.format(n)
}

export function precio(n: number, moneda: Moneda): string {
  return `${cifra(n)} ${SIMBOLOS_MONEDA[moneda]}`
}
