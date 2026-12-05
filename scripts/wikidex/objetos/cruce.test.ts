import assert from "node:assert/strict"
import { test } from "node:test"
import type { Lugar } from "../../../data/tipos"
import { cruzarLugares } from "./cruce"

test("cruza filas de suelo y tienda, siguiendo igualQue y contando las que no resuelven", () => {
  const suelo = { slug: null, nombre: "Poción", oculto: true, cantidad: 2, recurrente: false, descripcion: "Al norte", movimientoMt: null }
  const articulo = { slug: null, nombre: "Poción", precio: 300, moneda: "pm", precioTexto: "300 ₽", categoria: "", movimientoMt: null } as const
  const lugares = [
    { slug: "ruta", objetos: { rojo: [suelo], azul: { igualQue: "rojo" } }, tiendas: {} },
    { slug: "ciudad", objetos: { rojo: [{ ...suelo, nombre: "Desconocido" }] },
      tiendas: { rojo: [{ nombre: "Tienda", articulos: [articulo] }], azul: { igualQue: "rojo" } } },
  ] as unknown as Lugar[]
  const { enLugares, tiendas, sinResolver } = cruzarLugares(lugares, ({ nombre }) => nombre === "Poción" ? "pocion" : null)
  for (const juego of ["rojo", "azul"] as const) {
    assert.deepEqual(enLugares.get("pocion")?.get(juego), [{
      lugar: "ruta", oculto: true, cantidad: 2, recurrente: false, descripcion: "Al norte",
    }])
    assert.deepEqual(tiendas.get("pocion")?.get(juego), [{
      lugar: "ciudad", tienda: "Tienda", precio: 300, moneda: "pm", precioTexto: "300 ₽",
    }])
  }
  assert.deepEqual([...sinResolver], [["Desconocido", 1]])
})
