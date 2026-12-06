import { createHash } from "node:crypto"
import type { MetodoObjeto, Moneda } from "../../../data/tipos"
import type { Validacion } from "../llm"

export interface EntradaBloque {
  objeto: string
  juegos: string
  vinetas: { i: number; texto: string; candidatos: string[] }[]
}

export interface RespuestaVineta {
  i: number
  metodo: MetodoObjeto
  lugares: string[]
  precio: number | null
  moneda: Moneda | null
  condicion: string | null
}

const METODOS: Record<MetodoObjeto, string> = {
  suelo: "está en el suelo a la vista",
  oculto: "está escondido",
  tienda: "se compra con ₽",
  canje: "se cambia por fichas, Pokévales o PB",
  regalo: "te lo da alguien",
  premio: "casino, concurso, minijuego o lotería",
  salvaje: "lo lleva equipado un Pokémon salvaje",
  recogida: "habilidad Recogida",
  evento: "distribución",
  otro: "ninguno de los anteriores",
}
const MONEDAS: ReadonlySet<unknown> = new Set<Moneda>(["pm", "pb", "pv", "fichas"])

export const INSTRUCCIONES_OBTENCION = [
  'Devuelve un array JSON con un objeto { "id": "...", "vias": [...] } por tarea.',
  'En "vias" devuelve una respuesta por viñeta con i, metodo, lugares, precio, moneda y condicion. Conserva su i.',
  ...Object.entries(METODOS).map(([metodo, significado]) => `${metodo} = ${significado}.`),
  "lugares solo puede contener títulos de candidatos de esa viñeta. Usa [] si no corresponde ninguno.",
  "Incluye precio numérico y moneda (pm, pb, pv o fichas) solo si la viñeta da un precio. Si no, ambos null.",
  "condicion debe ser un requisito en pocas palabras (hasta 120 caracteres) o null.",
].join("\n")

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor)
}

export function validarBloque(entrada: EntradaBloque): (salida: unknown) => Validacion<RespuestaVineta[]> {
  const pendientes = new Map(entrada.vinetas.map((vineta) => [vineta.i, vineta]))
  return (salida) => {
    if (!esObjeto(salida) || !Array.isArray(salida.vias) || salida.vias.length !== pendientes.size) {
      return { ok: false, motivo: "Se esperaba un objeto con una vía por viñeta" }
    }
    const vistas = new Set<number>()
    const valor: RespuestaVineta[] = []
    for (const via of salida.vias as unknown[]) {
      if (!esObjeto(via)) return { ok: false, motivo: "Vía inválida" }
      const { i, metodo, lugares, precio, moneda, condicion } = via
      const vineta = typeof i === "number" ? pendientes.get(i) : undefined
      if (typeof i !== "number" || !vineta || vistas.has(i)) return { ok: false, motivo: "Índice de viñeta inválido o repetido" }
      if (typeof metodo !== "string" || !Object.hasOwn(METODOS, metodo)) return { ok: false, motivo: "Método inválido" }
      if (!Array.isArray(lugares) || !lugares.every((lugar: unknown) => typeof lugar === "string" && vineta.candidatos.includes(lugar))) {
        return { ok: false, motivo: "Lugar fuera de los candidatos" }
      }
      if (precio !== null && (typeof precio !== "number" || !Number.isSafeInteger(precio) || precio < 0
        || !vineta.texto.replace(/(?<=\d)\.(?=\d{3}\b)/g, "").match(new RegExp(`\\b${precio}\\b`)))) {
        return { ok: false, motivo: "Precio ausente de la viñeta" }
      }
      if ((precio === null) !== (moneda === null) || (moneda !== null && !MONEDAS.has(moneda))) {
        return { ok: false, motivo: "Moneda inválida para el precio" }
      }
      if (condicion !== null && (typeof condicion !== "string" || condicion.length > 120)) {
        return { ok: false, motivo: "Condición inválida" }
      }
      vistas.add(i)
      valor.push({ i, metodo: metodo as MetodoObjeto, lugares, precio, moneda: moneda as Moneda | null, condicion })
    }
    return { ok: true, valor }
  }
}

export function idDe(entrada: EntradaBloque): string {
  return "objeto:" + createHash("sha1").update(JSON.stringify(entrada)).digest("hex").slice(0, 16)
}
