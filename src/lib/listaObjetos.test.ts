import assert from "node:assert/strict"
import { test } from "node:test"
import { coincideConsulta, gruposPorCategoria } from "./listaObjetos"

test("busca por código o nombre sin distinguir mayúsculas ni tildes", () => {
  assert.equal(coincideConsulta(["MT26", "Terremoto"], "mt26"), true)
  assert.equal(coincideConsulta(["MT26", "Terremoto"], "TERREMOTO"), true)
  assert.equal(coincideConsulta(["Piedra Día"], "dia"), true)
  assert.equal(coincideConsulta(["Restos"], "baya"), false)
})

test("una consulta vacía o con espacios coincide con cualquier nombre", () => {
  assert.equal(coincideConsulta(["Restos"], ""), true)
  assert.equal(coincideConsulta(["Restos"], "  "), true)
})

const filas = [
  { categoria: "Tablas", nombre: "Tabla 1" },
  { categoria: null, nombre: "Restos" },
  { categoria: "Abonos", nombre: "Abono Brote" },
  { categoria: "Tablas", nombre: "Tabla 2" },
]

test("ordena las categorías en español con Otros al final y conserva el orden de las filas", () => {
  assert.deepEqual(gruposPorCategoria(filas, filas), [
    { categoria: "Abonos", filas: [filas[2]] },
    { categoria: "Tablas", filas: [filas[0], filas[3]] },
    { categoria: "Otros", filas: [filas[1]] },
  ])
})

test("omite los encabezados cuando el bolsillo solo tiene una categoría", () => {
  const otros = [{ categoria: null }, { categoria: null }]
  const tablas = [filas[0], filas[3]]
  assert.equal(gruposPorCategoria(otros, otros), null)
  assert.equal(gruposPorCategoria(tablas, tablas), null)
})

test("usa el bolsillo completo para decidir los encabezados y omite los grupos vacíos", () => {
  assert.deepEqual(gruposPorCategoria(filas, [filas[1], filas[2]]), [
    { categoria: "Abonos", filas: [filas[2]] },
    { categoria: "Otros", filas: [filas[1]] },
  ])
  assert.deepEqual(gruposPorCategoria(filas, [filas[2]]), [
    { categoria: "Abonos", filas: [filas[2]] },
  ])
})
