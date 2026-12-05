import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import path from "node:path"
import { test } from "node:test"
import { limpiar } from "../comun"
import { bloquesObtencion, SPINOFFS_FUERA, viaPorCodigo } from "./obtencion"

function fixture(archivo: string): string {
  return readFileSync(path.join(__dirname, "../fixtures", archivo + ".wikitext"), "utf8").replace(/\r/g, "")
}

test("agrupa las viñetas de MT001 por juego y descarta los bloques fuera de alcance", () => {
  const { bloques, sinJuego, desconocidas } = bloquesObtencion(fixture("MT001"))
  assert.deepEqual(bloques.map((bloque) => bloque.juegos), [
    ["rojo", "azul", "amarillo"],
    ["oro", "plata", "cristal"],
    ["rubi", "zafiro", "esmeralda"],
    ["rojofuego", "verdehoja"],
    ["diamante", "perla", "platino"],
    ["heartgold", "soulsilver"],
    ["negro", "blanco"],
    ["negro2", "blanco2"],
  ])
  assert.equal(bloques[0].vinetas.length, 2)
  assert.equal(sinJuego.length, 0)
  assert.equal(bloques.at(-1)?.linea, "; [[Pokémon Negro 2 y Pokémon Blanco 2]]")
  assert(!desconocidas.includes("; [[Pokémon X y Pokémon Y]]"))
})

test("conserva las ocho viñetas sin juego de Baya Frambu", () => {
  const { bloques, sinJuego } = bloquesObtencion(fixture("Baya_Frambu"))
  assert.deepEqual(bloques, [])
  assert.equal(sinJuego.length, 8)
  assert.equal(limpiar(sinJuego[0]), "Subiendo el nivel de entrenador.")
  assert.equal(limpiar(sinJuego[7]), "En algunos Pases de GO.")
})

test("Piedra Agua descarta Mundo Misterioso antes de resolver Rojo y Azul", () => {
  const { bloques, sinJuego, desconocidas } = bloquesObtencion(fixture("Piedra_Agua"))
  assert(SPINOFFS_FUERA.includes("mundo misterioso"))
  const rojoAzul = bloques.filter(({ juegos }) => juegos.includes("rojo") || juegos.includes("azul"))
  assert.equal(rojoAzul.length, 1)
  assert.deepEqual(rojoAzul[0].juegos, ["rojo", "azul", "amarillo"])
  assert.equal(rojoAzul[0].vinetas.length, 1)
  assert(![...bloques.flatMap(({ vinetas }) => vinetas), ...sinJuego].some((vineta) => vineta.includes("Campo Ventoso")))
  assert(!desconocidas.some((linea) => /Mundo misterioso/i.test(linea)))
})

test("las cabeceras abren y cierran bloques y las líneas desconocidas descartan sus viñetas", () => {
  const { bloques, sinJuego, desconocidas } = bloquesObtencion([
    "== Obtención ==",
    "=== [[Pokémon Rojo]] ===",
    "* Rojo",
    "=== [[Pokémon Colosseum]] ===",
    "* Descartada",
    "=== [[Pokémon X y Pokémon Y]] ===",
    "* Descartada de sexta generación",
    "=== En otros videojuegos ===",
    "** Sin juego",
    "; [[Juego desconocido]]",
    "* Descartada",
  ].join("\n"))
  assert.deepEqual(bloques.map(({ juegos, vinetas }) => ({ juegos, vinetas })), [
    { juegos: ["rojo"], vinetas: ["Rojo"] },
  ])
  assert.deepEqual(sinJuego, ["Sin juego"])
  assert.equal(desconocidas.length, 1)
  assert.match(desconocidas[0], /Juego desconocido/)
})

test("reconoce tiendas, recogida y canjes y deja las demás viñetas sin resolver", () => {
  const lugares = new Map([["centro comercial de azulona", "centro-comercial-de-azulona"]])
  const tienda = viaPorCodigo("A la venta en el [[Centro Comercial de Azulona]] por 3000{{PM}}.", lugares)
  assert.equal(tienda?.metodo, "tienda")
  assert.equal(tienda.precio, 3000)
  assert.equal(tienda.moneda, "pm")
  assert.deepEqual(tienda.lugares, ["centro-comercial-de-azulona"])

  const recogida = bloquesObtencion(fixture("MT001")).bloques
    .flatMap((bloque) => bloque.vinetas)
    .find((vineta) => vineta.includes("habilidad [[recogida]]"))
  assert(recogida)
  assert.equal(viaPorCodigo(recogida, lugares)?.metodo, "recogida")
  assert.equal(viaPorCodigo("En el [[Monte Moon]] al norte…", lugares), null)

  const canje = viaPorCodigo("MT32 … 1500 [[Pokévale]]s", lugares)
  assert.equal(canje?.metodo, "canje")
  assert.equal(canje.precio, 1500)
  assert.equal(canje.moneda, "pv")
  assert.equal(viaPorCodigo("10.000 [[Pokévale]]s", lugares)?.precio, 10000)
})
