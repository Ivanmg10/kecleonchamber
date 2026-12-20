import assert from "node:assert/strict"
import { test, type Mock, type TestContext } from "node:test"
import { setTimeout as esperar } from "node:timers/promises"
import { esperarPagina } from "./esperaPagina"

function simularPagina(t: TestContext, conCasillas: boolean) {
  const dataset: DOMStringMap = {}
  const pagina = {
    querySelector: (sel: string) => sel === "[data-marca]" && conCasillas ? {} : null,
    querySelectorAll: () => [],
  }
  const documento = {
    documentElement: { dataset },
    fonts: { status: "loaded" },
    querySelector: (sel: string) => sel === "main" ? pagina : null,
  }
  let ahora = 0
  let pendiente: NodeJS.Timeout
  const ventana = {
    innerHeight: 800,
    requestAnimationFrame(cb: FrameRequestCallback) {
      pendiente = setTimeout(() => cb(ahora += 16), 0)
    },
  }
  for (const [nombre, valor] of Object.entries({ document: documento, window: ventana })) {
    const anterior = Object.getOwnPropertyDescriptor(globalThis, nombre)
    Object.defineProperty(globalThis, nombre, { configurable: true, value: valor })
    t.after(() => {
      if (anterior) Object.defineProperty(globalThis, nombre, anterior)
      else Reflect.deleteProperty(globalThis, nombre)
    })
  }
  t.after(() => clearTimeout(pendiente))
  return dataset
}

async function comprobarSalida(dataset: DOMStringMap, alTerminar: Mock<() => void>) {
  for (let i = 0; i < 5 && !alTerminar.mock.callCount(); i++) await esperar(0)
  assert.equal(alTerminar.mock.callCount(), 1)
  assert.equal(dataset.esperando, undefined)
}

test("sin casillas la página sale aunque sigan pendientes las marcas", async (t) => {
  const dataset = simularPagina(t, false)
  dataset.marcas = ""
  const alTerminar = t.mock.fn()
  esperarPagina(3000, alTerminar)
  await comprobarSalida(dataset, alTerminar)
  assert.equal(dataset.marcas, "")
})

test("con casillas la página espera hasta que llegan las marcas", async (t) => {
  const dataset = simularPagina(t, true)
  dataset.marcas = ""
  const alTerminar = t.mock.fn()
  esperarPagina(3000, alTerminar)
  await esperar(100)
  assert.equal(alTerminar.mock.callCount(), 0)
  assert.equal(dataset.esperando, "")
  delete dataset.marcas
  await comprobarSalida(dataset, alTerminar)
})

test("con casillas y sin marcas pendientes la página sale enseguida", async (t) => {
  const dataset = simularPagina(t, true)
  const alTerminar = t.mock.fn()
  esperarPagina(3000, alTerminar)
  await comprobarSalida(dataset, alTerminar)
})
