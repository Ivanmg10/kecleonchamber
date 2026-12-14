import { notFound } from "next/navigation"
import { esMarca, genDe } from "@data/enJuego"
import { Disponible } from "@/components/Disponible"
import { fichaObjeto, indiceMovimientos, indiceObjetos, lugaresPorSlug, tablaMt } from "@/lib/datos"
import { esClaveJuego, JUEGOS, nombreJuego } from "@/lib/juegos"
import type { BolsilloObjetos, FilaMaquina } from "@/lib/listaObjetos"
import { BOLSILLOS, imagenObjeto, maquinasDe, objetosPorBolsillo, precioYMedallaMt, resumenObjeto } from "@/lib/objeto"
import Objetos from "./Objetos"
import s from "./page.module.css"

type Props = { params: Promise<{ juego: string }> }
export const dynamicParams = false

export async function generateMetadata({ params }: Props) {
  const { juego } = await params
  if (!esClaveJuego(juego)) return {}
  return { title: `Objetos en ${nombreJuego(juego)}` }
}

export default async function PaginaObjetos({ params }: Props) {
  const { juego } = await params
  if (!esClaveJuego(juego)) notFound()
  const indice = indiceObjetos()
  const juegos = JUEGOS.map(({ clave }) => clave).filter((clave) => indice.some((objeto) => objeto.juegos.includes(clave)))
  if (!juegos.includes(juego)) notFound()

  const gen = genDe(juego)
  const lugares = lugaresPorSlug()
  const maquinas = maquinasDe(juego, tablaMt())
  const porBolsillo = objetosPorBolsillo(indice, juego)
  const bolsillos = BOLSILLOS.flatMap<BolsilloObjetos>(([id, etiqueta]) => {
    if (id === "mt" && maquinas && (maquinas.tecnicas.length || maquinas.ocultas.length)) {
      const movimientos = indiceMovimientos()
      const filaMaquina = ([codigo, slugMovimiento]: [string, string]): FilaMaquina => {
        const slug = codigo.toLowerCase()
        const mov = movimientos.get(slugMovimiento)
        const nombre = mov?.nombrePorGen[gen]
        const datos = mov?.porGen[gen]
        const ficha = fichaObjeto(slug)
        const resumen = ficha && resumenObjeto(ficha, juego, lugares)
        return {
          codigo,
          slug,
          movimiento: { slug: slugMovimiento, nombre: typeof nombre === "string" ? nombre : mov?.nombre ?? null },
          tipo: datos && !esMarca(datos) ? datos.tipo : null,
          lugares: resumen?.tipo === "vias" ? resumen.lugares : null,
          ...precioYMedallaMt(ficha, juego),
        }
      }

      return [{
        id, etiqueta, tipo: "maquinas",
        ocultas: maquinas.ocultas.map(filaMaquina),
        tecnicas: maquinas.tecnicas.map(filaMaquina),
      }]
    }

    const objetos = porBolsillo.get(id)
    if (!objetos) return []
    return [{
      id, etiqueta, tipo: "objetos",
      objetos: objetos.map((objeto) => {
        const { slug, nombre, categoria } = objeto
        const ficha = fichaObjeto(slug)
        return {
          slug, nombre, categoria,
          imagen: imagenObjeto(objeto, juego),
          resumen: ficha ? resumenObjeto(ficha, juego, lugares) : { tipo: "sin_datos" },
        }
      }),
    }]
  })

  return (
    <main className={s.page}>
      <Disponible juegos={juegos} />
      <Objetos juego={juego} nombreJuego={nombreJuego(juego)} bolsillos={bolsillos} />
      <p className="foot">Datos: WikiDex (CC BY-SA 3.0). Sprites: PokeAPI.</p>
    </main>
  )
}
