import assert from "node:assert/strict"
import { test } from "node:test"
import { NextRequest } from "next/server"
import { GET } from "./route"

test("rechaza un juego desconocido", async () => {
  const respuesta = GET(new NextRequest("http://x/api/buscar?juego=pikachu&q=ab"))
  assert.equal(respuesta.status, 400)
  assert.deepEqual(await respuesta.json(), { error: "juego no válido" })
})

test("devuelve los resultados con la cabecera de caché", async () => {
  const respuesta = GET(new NextRequest("http://x/api/buscar?juego=rojofuego&q=charmander"))
  assert.equal(respuesta.status, 200)
  assert.equal(respuesta.headers.get("Cache-Control"), "public, max-age=300, s-maxage=31536000")
  const { resultados } = await respuesta.json()
  assert.equal(resultados[0].nombre, "Charmander")
})

test("recorta la consulta a 60 caracteres", async () => {
  const q = "charmander" + " ".repeat(50) + "zzzz"
  const respuesta = GET(new NextRequest(`http://x/api/buscar?juego=rojofuego&q=${encodeURIComponent(q)}`))
  const { resultados } = await respuesta.json()
  assert.equal(resultados[0].nombre, "Charmander")
})
