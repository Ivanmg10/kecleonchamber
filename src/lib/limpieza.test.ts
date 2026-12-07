import assert from "node:assert/strict"
import { test } from "node:test"
import { limpiarClavesViejas } from "./limpieza"

function almacen(inicial: Record<string, string>): Storage {
  const m = new Map(Object.entries(inicial))
  return {
    get length() {
      return m.size
    },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
    clear: () => m.clear(),
  }
}

test("borra las claves viejas, deja las kc:* y marca kc:limpio", () => {
  const s = almacen({
    "pokewiki-caught:v2:3": "1",
    "pokewiki-caught": "1",
    "pokewiki-pokedex-gen3": "x",
    theme: "dark",
    "kc:tema": "light",
    "kc:cola": "[]",
    otra: "1",
  })
  assert.equal(limpiarClavesViejas(s), 4)
  assert.equal(s.getItem("pokewiki-caught:v2:3"), null)
  assert.equal(s.getItem("theme"), null)
  assert.equal(s.getItem("kc:tema"), "light")
  assert.equal(s.getItem("kc:cola"), "[]")
  assert.equal(s.getItem("otra"), "1")
  assert.equal(s.getItem("kc:limpio"), "1")
})

test("no se repite una vez hecha la limpieza", () => {
  const s = almacen({ theme: "dark" })
  assert.equal(limpiarClavesViejas(s), 1)
  s.setItem("theme", "light")
  assert.equal(limpiarClavesViejas(s), 0)
  assert.equal(s.getItem("theme"), "light")
})

test("sin claves viejas devuelve 0 y deja kc:limpio", () => {
  const s = almacen({})
  assert.equal(limpiarClavesViejas(s), 0)
  assert.equal(s.getItem("kc:limpio"), "1")
})
