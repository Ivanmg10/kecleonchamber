import assert from "node:assert/strict"
import { test } from "node:test"
import { DELETE, POST } from "./route"

test("DELETE borra las dos cookies de sesión", async () => {
  const respuesta = await DELETE()
  assert.equal(respuesta.status, 204)
  const cookies = respuesta.headers.getSetCookie()
  assert.equal(cookies.length, 2)
  for (const nombre of ["kc-sesion", "kc-con-clave"]) {
    const cookie = cookies.find((c) => c.startsWith(nombre + "="))
    assert.ok(cookie)
    assert.match(cookie, /Max-Age=0(;|$)/)
    assert.match(cookie, /Path=\/(;|$)/)
    assert.equal(cookie.includes("HttpOnly"), nombre === "kc-sesion")
  }
})

test("POST comprueba la clave y solo inicia sesión si es correcta", async (t) => {
  const anterior = process.env.KC_CLAVE
  t.after(() => {
    if (anterior === undefined) delete process.env.KC_CLAVE
    else process.env.KC_CLAVE = anterior
  })
  process.env.KC_CLAVE = "clave-de-prueba"
  const enviar = (clave: string) => POST(new Request("http://x/api/clave", {
    method: "POST", body: JSON.stringify({ clave }),
  }))
  const correcta = await enviar("clave-de-prueba")
  assert.equal(correcta.status, 204)
  assert.ok(correcta.headers.getSetCookie().some((c) => /^kc-sesion=.+/.test(c)))
  const mala = await enviar("otra")
  assert.equal(mala.status, 401)
  assert.deepEqual(await mala.json(), { error: "clave incorrecta" })
})
