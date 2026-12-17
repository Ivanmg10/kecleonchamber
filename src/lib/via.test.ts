import assert from "node:assert/strict"
import { test } from "node:test"
import { enJuego, esMarca } from "@data/enJuego"
import type { ViaObjeto } from "@data/tipos"
import { fichaObjeto, fichaPokemon, lugaresPorSlug } from "./datos"
import { METODOS_OBJETO } from "./nombres"
import { viasDeObjeto } from "./objeto"
import { detalleVia, rotuloVia } from "./via"

function vias(slug: string) {
  const resultado = viasDeObjeto(fichaObjeto(slug)!, "esmeralda")
  assert.ok(Array.isArray(resultado))
  return resultado
}

function detalle({ texto, condicion, lugares, metodo }: ViaObjeto) {
  const nombres = lugares.map(slug => lugaresPorSlug().get(slug)!.nombre)
  return detalleVia(texto, condicion, [...nombres, METODOS_OBJETO[metodo].texto])
}

test("omite lugares repetidos de Esmeralda y conserva las instrucciones de Casa Treta", () => {
  const caramelo = vias("caramelo-raro")
  assert.equal(caramelo[0].lugares.length, 15)
  assert.equal(detalle(caramelo[0]), null)
  assert.equal(detalle(caramelo.find(v => v.lugares.includes("casa-treta"))!),
    "En la Casa Treta, lo entrega el Maestro Treta al superar la primera prueba.")
  assert.equal(detalle(vias("mt30")[0]), null)
})

test("la Baya Baribá conserva la condición del Pokéwalker después del texto", () => {
  const resultado = viasDeObjeto(fichaObjeto("bariba")!, "heartgold")
  assert.ok(Array.isArray(resultado))
  const via = resultado.find(v => v.texto?.includes("Pokéwalker"))
  assert.ok(via?.texto && via.condicion)
  assert.equal(detalle(via), `${via.texto} · ${via.condicion}`)
})

test("no repite una condición que solo difiere en tildes, mayúsculas o espacios", () => {
  const texto = "En Pokéwalker, en Ultramar."
  assert.equal(detalleVia(texto, "POKEWALKER,   en Ultramar", []), texto)
})

test("distingue las dos vías de Kecleon en Esmeralda y conserva la condición del detector", () => {
  const obtencion = enJuego(fichaPokemon("kecleon")!.obtencion!, "esmeralda")
  assert.ok(!esMarca(obtencion))
  const [salvaje, oculto] = obtencion.vias
  assert.deepEqual(rotuloVia(salvaje), { texto: "Salvaje", icono: "hierba" })
  assert.deepEqual(rotuloVia(oculto), { texto: "Oculto · Detector Devon", icono: "oculto" })
  assert.deepEqual(obtencion.vias.map(v => detalleVia(v.texto, v.condicion, [...v.lugares, rotuloVia(v).texto])),
    [null, "Requiere el Detector Devon para revelar al Pokémon oculto"])
})
