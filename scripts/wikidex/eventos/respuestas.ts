import { createHash } from "node:crypto"
import type { PokemonDeEvento } from "../../../data/tipos"
import { normalizar } from "../comun"
import type { TareaLlm, Validacion } from "../llm"

export interface Candidatos { pokemon: string[]; movimientos: string[]; objetos: string[] }
export interface EntradaEvento { nombre: string; descripcion: string; candidatos: Candidatos }
export type RespuestaPokemon = Omit<PokemonDeEvento, "slug" | "movimientos" | "origen" | "regiones" | "nivelTexto">
  & { movimientos: string[] }

export const INSTRUCCIONES_EVENTO = [
  "La descripción de cada entrada cuenta un evento de distribución. Devuelve un objeto por tarea con su id y un array pokemon.",
  "Incluye un objeto por Pokémon repartido. Usa pokemon: [] si no se reparte ninguno (por ejemplo, si solo se reparte un ticket).",
  "Campos de cada Pokémon: nombre (de candidatos.pokemon), variocolor (booleano), nivel (número o null), sexo (macho/hembra/ambos/null),",
  "ball y objeto (de candidatos.objetos o null), eo e id (listas de cadenas copiadas tal cual de la descripción),",
  "naturaleza (texto o null), habilidad (lista), movimientos (hasta cuatro de candidatos.movimientos) y cinta (texto o null).",
  "Copia los valores de los candidatos tal cual. Si la descripción no da un dato, usa null, una lista vacía o false en variocolor. No lo deduzcas.",
].join("\n")

function objeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor)
}

function cadenas(valor: unknown, admite: (s: string) => boolean): valor is string[] {
  return Array.isArray(valor) && valor.every((s) => typeof s === "string" && admite(s))
}

function cadenaONulo(valor: unknown, admite: (s: string) => boolean): valor is string | null {
  return valor === null || (typeof valor === "string" && admite(valor))
}

export function validarEvento(entrada: EntradaEvento): (salida: unknown) => Validacion<RespuestaPokemon[]> {
  const { candidatos } = entrada
  const descripcion = normalizar(entrada.descripcion)
  const aparece = (s: string) => normalizar(s) !== "" && descripcion.includes(normalizar(s))
  const esObjeto = (s: string) => candidatos.objetos.includes(s)
  const esMovimiento = (s: string) => candidatos.movimientos.includes(s)
  const numeros = new Set(entrada.descripcion.match(/(?<![\p{L}\p{N}_])[-+]?\d+(?:[.,]\d+)*(?![\p{L}\p{N}_])/gu))
  const mal = (motivo: string): Validacion<RespuestaPokemon[]> => ({ ok: false, motivo })

  return (salida) => {
    if (!objeto(salida) || !Array.isArray(salida.pokemon)) return mal("Se esperaba un objeto de tarea con un array pokemon")
    const valor: RespuestaPokemon[] = []
    for (const p of salida.pokemon as unknown[]) {
      if (!objeto(p)) return mal("El Pokémon debe ser un objeto")
      const { nombre, variocolor, nivel, sexo, ball, objeto: portado, eo, id, naturaleza, habilidad, movimientos, cinta } = p
      if (typeof nombre !== "string" || !candidatos.pokemon.includes(nombre)) return mal("Pokémon fuera de los candidatos")
      if (typeof variocolor !== "boolean") return mal("variocolor debe ser booleano")
      if (nivel !== null && (typeof nivel !== "number" || !Number.isFinite(nivel) || !numeros.has(String(nivel)))) {
        return mal("Nivel fuera de la descripción")
      }
      if (sexo !== null && sexo !== "macho" && sexo !== "hembra" && sexo !== "ambos") return mal("Sexo inválido")
      if (!cadenaONulo(ball, esObjeto) || !cadenaONulo(portado, esObjeto)) return mal("Ball u objeto fuera de los candidatos")
      if (!cadenas(eo, aparece) || !cadenas(id, aparece)) return mal("EO o ID fuera de la descripción")
      if (!cadenaONulo(naturaleza, aparece) || !cadenas(habilidad, aparece) || !cadenaONulo(cinta, aparece)) {
        return mal("Naturaleza, habilidad o cinta fuera de la descripción")
      }
      if (!cadenas(movimientos, esMovimiento) || movimientos.length > 4) return mal("Movimientos inválidos o fuera de los candidatos")
      valor.push({ nombre, variocolor, nivel, sexo, ball, objeto: portado, eo, id, naturaleza, habilidad, movimientos, cinta })
    }
    return { ok: true, valor }
  }
}

export function idDe(entrada: EntradaEvento): string {
  return "evento:" + createHash("sha1").update(JSON.stringify(entrada)).digest("hex").slice(0, 16)
}

export function tareaDe(entrada: EntradaEvento): TareaLlm<RespuestaPokemon[]> {
  const id = idDe(entrada)
  return { id, entrada: { id, ...entrada }, validar: validarEvento(entrada) }
}
