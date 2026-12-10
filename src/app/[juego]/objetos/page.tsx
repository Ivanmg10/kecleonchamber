import Link from "next/link"
import { notFound } from "next/navigation"
import { enJuego, esMarca, genDe } from "@data/enJuego"
import type { ObjetoIndice } from "@data/tipos"
import Bloque from "@/components/Bloque"
import ChipTipo from "@/components/ChipTipo"
import { Disponible } from "@/components/Disponible"
import Pestanas from "@/components/Pestanas"
import Sprite from "@/components/Sprite"
import { fichaObjeto, indiceMovimientos, indiceObjetos, lugaresPorSlug, tablaMt } from "@/lib/datos"
import { esClaveJuego, JUEGOS, nombreJuego, type ClaveJuego } from "@/lib/juegos"
import { cifra } from "@/lib/nombres"
import { BOLSILLOS, imagenObjeto, maquinasDe, objetosPorBolsillo } from "@/lib/objeto"
import s from "./page.module.css"

type Props = { params: Promise<{ juego: string }> }
export const dynamicParams = false

export async function generateMetadata({ params }: Props) {
  const { juego } = await params
  if (!esClaveJuego(juego)) return {}
  return { title: `Objetos en ${nombreJuego(juego)}` }
}

function ListaMaquinas({ maquinas, juego }: { maquinas: [string, string][]; juego: ClaveJuego }) {
  const gen = genDe(juego)
  const movimientos = indiceMovimientos()
  const lugares = lugaresPorSlug()
  return (
    <ul className={`${s.mtl} entra`}>
      {maquinas.map(([codigo, slugMovimiento]) => {
        const slug = codigo.toLowerCase()
        const movimiento = movimientos.get(slugMovimiento)
        const nombre = movimiento?.nombrePorGen[gen]
        const datos = movimiento?.porGen[gen]
        const objeto = fichaObjeto(slug)
        const obtencion = objeto && enJuego(objeto.obtencion, juego)
        const donde = obtencion && !esMarca(obtencion)
          ? [...new Set(obtencion.vias.flatMap(({ lugares }) => lugares))]
          : null
        return (
          <li key={codigo}>
            <Link className={s.no} href={`/${juego}/mt/${slug}`}>{codigo}</Link>
            <div className={s.mv}>
              {movimiento ? (
                <Link href={`/${juego}/movimientos/${slugMovimiento}`}>
                  {typeof nombre === "string" ? nombre : movimiento.nombre}
                </Link>
              ) : <b>{slugMovimiento}</b>}
              {datos && !esMarca(datos) && <ChipTipo tipo={datos.tipo} pequeno />}
            </div>
            {donde ? (
              donde.length > 0 && (
                <ul className={s.dn}>{donde.map((slug) => <li key={slug}>{lugares.get(slug)?.nombre ?? slug}</li>)}</ul>
              )
            ) : <span className={s.dn}>Sin datos en origen</span>}
          </li>
        )
      })}
    </ul>
  )
}

function ListaObjetos({ objetos, juego }: { objetos: ObjetoIndice[]; juego: ClaveJuego }) {
  return (
    <ul className={`${s.objetos} entra`} role="list">
      {objetos.map((objeto) => {
        const img = imagenObjeto(objeto, juego)
        return (
          <li key={objeto.slug}>
            <Link href={`/${juego}/objetos/${objeto.slug}`}>
              <Sprite src={img?.src ?? null} respaldo={img?.respaldo} silueta="objeto" alt="" tam={32} />
              <span>{objeto.nombre}</span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

export default async function PaginaObjetos({ params }: Props) {
  const { juego } = await params
  if (!esClaveJuego(juego)) notFound()
  const indice = indiceObjetos()
  const juegos = JUEGOS.map(({ clave }) => clave).filter((clave) => indice.some((objeto) => objeto.juegos.includes(clave)))
  if (!juegos.includes(juego)) notFound()

  const maquinas = maquinasDe(juego, tablaMt())
  const bolsillos = objetosPorBolsillo(indice, juego)
  const paneles = BOLSILLOS.flatMap(([id, etiqueta]) => {
    if (id === "mt" && maquinas && (maquinas.tecnicas.length || maquinas.ocultas.length)) {
      return [{ id, etiqueta, contenido: (
        <div className={s.maquinas}>
          <Bloque titulo="Máquinas técnicas" cuenta={cifra(maquinas.tecnicas.length)}>
            <ListaMaquinas maquinas={maquinas.tecnicas} juego={juego} />
          </Bloque>
          <Bloque titulo="Máquinas ocultas" cuenta={cifra(maquinas.ocultas.length)}>
            <ListaMaquinas maquinas={maquinas.ocultas} juego={juego} />
          </Bloque>
        </div>
      ) }]
    }
    const objetos = bolsillos.get(id)
    return objetos ? [{ id, etiqueta, contenido: <ListaObjetos objetos={objetos} juego={juego} /> }] : []
  })

  return (
    <main className={s.page}>
      <Disponible juegos={juegos} />
      <h1>Objetos en {nombreJuego(juego)}</h1>
      <Pestanas paneles={paneles} inicial={paneles[0].id} siempre />
      <p className="foot">Datos: WikiDex (CC BY-SA 3.0).</p>
    </main>
  )
}
