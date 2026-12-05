import { readFileSync } from "node:fs"
import path from "node:path"
import { enJuego, esMarca } from "../../../data/enJuego"
import { JUEGOS } from "../../../data/juegos"
import type { ClaveJuego } from "../../../data/juegos"
import type { LugarIndice, MovimientoIndice, Objeto, ObjetoIndice } from "../../../data/tipos"
import { registrar } from "../gate"

const CAMPOS = ["obtencion", "enLugares", "tiendas"] as const

function cargar(dir: string) {
  function leer<T>(...partes: string[]): T {
    return JSON.parse(readFileSync(path.join(dir, ...partes), "utf8")) as T
  }
  const indice = leer<ObjetoIndice[]>("objetos.json")
  return {
    indice,
    objetos: indice.map(({ slug }) => leer<Objeto>("objetos", `${slug}.json`)),
    lugares: new Set(leer<LugarIndice[]>("lugares.json").map(({ slug }) => slug)),
    movimientos: new Set(leer<MovimientoIndice[]>("movimientos.json").map(({ slug }) => slug)),
  }
}

type Datos = ReturnType<typeof cargar>

function recuentos({ indice, objetos }: Datos): string[] {
  const errores: string[] = []
  if (indice.length !== 723) errores.push(`${indice.length} objetos, esperados 723`)
  for (const filas of [indice, objetos]) {
    const slugs = new Set<string>()
    for (const { slug } of filas) {
      if (slugs.has(slug)) errores.push(`slug repetido: ${slug}`)
      slugs.add(slug)
    }
  }
  const codigos = objetos.flatMap(({ mt }) => mt ? [mt.codigo] : [])
  const mt = codigos.filter((codigo) => /^MT\d+$/.test(codigo))
  const mo = codigos.filter((codigo) => /^MO\d+$/.test(codigo))
  if (codigos.length !== 103 || mt.length !== 95 || mo.length !== 8) {
    errores.push(`${codigos.length} códigos (${mt.length} MT y ${mo.length} MO), esperados 103 (95 MT y 8 MO)`)
  }
  for (const codigo of mt) if (Number(codigo.slice(2)) >= 96) errores.push(`MT fuera de alcance: ${codigo}`)
  return errores
}

function referencias({ objetos, lugares, movimientos }: Datos): string[] {
  const errores: string[] = []
  for (const objeto of objetos) {
    for (const { clave: juego } of JUEGOS) {
      const obtencion = objeto.obtencion[juego]
      const suelo = objeto.enLugares[juego]
      const tiendas = objeto.tiendas[juego]
      const slugs = [
        ...(obtencion && "vias" in obtencion ? obtencion.vias.flatMap((via) => via.lugares) : []),
        ...(Array.isArray(suelo) ? suelo.map((fila) => fila.lugar) : []),
        ...(Array.isArray(tiendas) ? tiendas.map((fila) => fila.lugar) : []),
      ]
      for (const slug of new Set(slugs)) {
        if (!lugares.has(slug)) errores.push(`${objeto.slug} en ${juego}: lugar inexistente ${slug}`)
      }
    }
    for (const slug of Object.values(objeto.mt?.movimiento ?? {})) {
      if (!movimientos.has(slug)) errores.push(`${objeto.slug}: movimiento inexistente ${slug}`)
    }
  }
  return errores
}

function igualQue({ objetos }: Datos): string[] {
  const errores: string[] = []
  for (const objeto of objetos) {
    for (const campo of CAMPOS) {
      const valores = objeto[campo]
      for (const { clave: juego } of JUEGOS) {
        const valor = valores[juego]
        if (!valor || !("igualQue" in valor)) continue
        const otro = valores[valor.igualQue]
        if (valor.igualQue === juego || !otro || "igualQue" in otro) {
          errores.push(`${objeto.slug} · ${campo} · ${juego}: igualQue inválido → ${valor.igualQue}`)
        }
      }
    }
  }
  return errores
}

function casosFijos({ objetos }: Datos): string[] {
  const errores: string[] = []
  const mt01 = objetos.find((objeto) => objeto.slug === "mt01")
  if (mt01?.mt?.movimiento["1"] !== "megapuno" || mt01.mt.precio["1"]?.compra !== 3000) {
    errores.push("mt01: se esperaba Megapuño y precio de compra 3000 en Gen I")
  }
  const rojo = mt01?.obtencion.rojo
  if (!rojo || !("vias" in rojo) || !rojo.vias.some((via) => via.metodo === "tienda" && via.precio === 3000
    && via.moneda === "pm" && via.lugares.includes("centro-comercial-azulona"))) {
    errores.push("mt01 en rojo: se esperaba una vía de tienda por 3000 pm en centro-comercial-azulona")
  }
  for (const juego of ["azul", "amarillo"] as const) {
    const valor = mt01?.obtencion[juego]
    if (!valor || !("igualQue" in valor) || valor.igualQue !== "rojo") errores.push(`mt01 en ${juego}: se esperaba igualQue rojo`)
  }
  if (objetos.find((objeto) => objeto.slug === "mo03")?.mt?.medalla.platino !== "Medalla Ciénaga") {
    errores.push("mo03 en platino: se esperaba Medalla Ciénaga")
  }
  const pocion = objetos.find((objeto) => objeto.slug === "pocion")
  const viaEn = (objeto: Objeto | undefined, juego: ClaveJuego) => {
    try {
      return objeto ? enJuego(objeto.obtencion, juego) : undefined
    } catch {
      return undefined
    }
  }
  const oro = viaEn(pocion, "oro")
  if (!oro || esMarca(oro) || !oro.vias.some((via) => via.metodo === "tienda" && via.precio === 300 && via.moneda === "pm")) {
    errores.push("Poción en oro: se esperaba una vía de tienda por 300 pm")
  }
  if (!objetos.find((objeto) => objeto.titulo === "Pepita de Oro")?.alias.includes("Pepita")) {
    errores.push("Pepita de Oro: se esperaba el alias Pepita")
  }
  return errores
}

export function registrarObjetos(dirData = "data"): void {
  let datos: Datos | undefined
  let fallo: string | undefined
  const con = (comprobar: (datos: Datos) => string[]) => () => {
    if (!datos && fallo === undefined) {
      try {
        datos = cargar(dirData)
      } catch (error) {
        fallo = `no se pueden leer los datos: ${(error as Error).message}`
      }
    }
    return datos ? comprobar(datos) : [fallo!]
  }
  registrar("objetos · recuentos", con(recuentos))
  registrar("objetos · referencias", con(referencias))
  registrar("objetos · igualQue", con(igualQue))
  registrar("objetos · casos fijos", con(casosFijos))
}
