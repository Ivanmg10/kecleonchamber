import assert from "node:assert/strict"
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { test } from "node:test"
import { ejecutarGate, limpiarRegistro } from "../gate"
import { registrarLugares } from "./gate-lugares"

test("el gate detecta una imagen fuera de región, una cadena y un Pokémon inexistente", async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "wikidex-gate-lugares-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  limpiarRegistro()
  t.after(limpiarRegistro)
  const log = t.mock.method(console, "log", () => {})
  const data = path.join(dir, "data")
  const publico = path.join(dir, "public")
  registrarLugares(data, publico)

  const imagen = "/wikidex/lugares/ejemplo.png"
  const lugar = {
    slug: "ejemplo", regiones: ["hoenn"], juegos: ["rubi", "zafiro"],
    imagen: { rojo: imagen, rubi: imagen }, mapa: null,
    mapas: {
      rubi: { juego: "rubi", origen: "juego", plantas: [
        { ruta: "/otra.png", planta: "Entrada" }, { ruta: "/ausente.png", planta: "Sótano 1" },
      ] },
      esmeralda: { juego: "esmeralda", origen: "juego", plantas: [{ ruta: imagen, planta: null }] },
    },
    imagenesZona: { Entrada: "/wikidex/lugares/foto-ausente.png", Salida: imagen },
    encuentros: {
      rojo: { estado: "no_disponible" },
      rubi: [{ slug: "pokemon-inexistente" }],
      zafiro: { igualQue: "rubi" },
      esmeralda: { igualQue: "zafiro" },
    },
    objetos: { rubi: [{ slug: "objeto-inexistente" }, { slug: "pocion" }, { slug: null }] },
    tiendas: { rubi: [{ articulos: [{ slug: "articulo-inexistente" }] }] },
    entrenadores: { esmeralda: { estado: "sin_datos_en_origen" } },
  }
  await mkdir(path.join(data, "lugares"), { recursive: true })
  await mkdir(path.join(publico, "wikidex/lugares"), { recursive: true })
  await writeFile(path.join(publico, imagen), "")
  await writeFile(path.join(publico, "otra.png"), "")
  await writeFile(path.join(data, "lugares.json"), JSON.stringify([lugar]))
  await writeFile(path.join(data, "lugares/ejemplo.json"), JSON.stringify(lugar))
  await writeFile(path.join(data, "pokemon.json"), "[]")
  await writeFile(path.join(data, "movimientos.json"), "[]")

  assert(await ejecutarGate() > 0)
  assert.match(log.mock.calls.map(({ arguments: args }) => args.join(" ")).join("\n"),
    /Falta .*objetos\.json/)
  await writeFile(path.join(data, "objetos.json"), '[{"slug":"pocion"}]')
  limpiarRegistro()
  registrarLugares(data, publico)
  assert(await ejecutarGate() > 0)
  const salida = log.mock.calls.map(({ arguments: args }) => args.join(" ")).join("\n")
  assert.match(salida, /lugares · imágenes[\s\S]*imagen\.rojo.*no_disponible/)
  assert.match(salida, /imagenesZona\.Entrada no existe bajo/)
  assert.doesNotMatch(salida, /imagenesZona\.Salida/)
  assert.match(salida, /mapas\.rubi.*no existe bajo.*ausente\.png/)
  assert.match(salida, /imagen\.rubi.*primera planta/)
  assert.match(salida, /mapas\.esmeralda.*fuera/)
  assert.match(salida, /entrenadores\.esmeralda.*no_disponible/)
  assert.match(salida, /objetos\.esmeralda.*no_disponible/)
  assert.match(salida, /lugares · igualQue[\s\S]*encuentros\.esmeralda.*encadenado/)
  assert.match(salida, /lugares · referencias[\s\S]*pokemon-inexistente/)
  assert.match(salida, /objeto de lugar inexistente: objeto-inexistente/)
  assert.match(salida, /artículo de tienda inexistente: articulo-inexistente/)
  assert.doesNotMatch(salida, /inexistente: (?:pocion|null)/)
})
