import type { Clase, Gen, Metodo, Tipo } from "@data/tipos"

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
