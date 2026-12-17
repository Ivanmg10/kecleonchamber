import type { Metodo } from "@data/tipos"
import type { NombreIcono } from "@/components/Icono"
import { METODOS } from "./nombres"
import { normalizar } from "./texto"

export function rotuloVia({ metodo, condicion, texto }: {
  metodo: Metodo; condicion: string | null; texto: string
}): { texto: string; icono: NombreIcono } {
  if (/detector devon/i.test(condicion ?? "") || /detector devon/i.test(texto)) {
    return { texto: "Oculto · Detector Devon", icono: "oculto" }
  }
  const icono = metodo === "salvaje" ? "hierba" : metodo === "intercambio" ? "intercambio" : "lugar"
  return { texto: METODOS[metodo], icono }
}

function palabras(texto: string) {
  return normalizar(texto).split(/[^a-z0-9ñ]+/).filter(Boolean)
}

function normalizarFrase(texto: string) {
  return normalizar(texto).trim().replace(/\s+/g, " ")
}

export function detalleVia(texto: string | null, condicion: string | null, palabrasConocidas: string[]): string | null {
  if (!texto) return condicion
  const conocidas = new Set(palabrasConocidas.concat("en el la los las de del y al a").flatMap(palabras))
  if (palabras(texto).every(p => conocidas.has(p))) return condicion
  if (!condicion || normalizarFrase(texto).includes(normalizarFrase(condicion))) return texto
  return `${texto} · ${condicion}`
}
