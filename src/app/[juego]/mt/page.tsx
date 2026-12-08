import Entrada from "@/components/Entrada"
import Link from "next/link"
import { notFound } from "next/navigation"
import { enJuego, esMarca, genDe, grupoMt } from "@data/enJuego"
import Bloque from "@/components/Bloque"
import ChipTipo from "@/components/ChipTipo"
import { Disponible } from "@/components/Disponible"
import { fichaObjeto, indiceMovimientos, lugaresPorSlug, tablaMt } from "@/lib/datos"
import { esClaveJuego, JUEGOS, nombreJuego, type ClaveJuego } from "@/lib/juegos"
import { cifra } from "@/lib/nombres"
import { maquinasDe } from "@/lib/objeto"
import s from "./page.module.css"

type Props = { params: Promise<{ juego: string }> }
const juegos = JUEGOS.map(({ clave }) => clave).filter(grupoMt)

export const dynamicParams = false

export async function generateMetadata({ params }: Props) {
  const { juego } = await params
  if (!esClaveJuego(juego)) return {}
  return { title: `MT y MO en ${nombreJuego(juego)}` }
}

function ListaMaquinas({ maquinas, juego }: { maquinas: [string, string][]; juego: ClaveJuego }) {
  const gen = genDe(juego)
  const movimientos = indiceMovimientos()
  const lugares = lugaresPorSlug()
  return (
    <ul className={s.mtl}>
      {maquinas.map(([codigo, slugMovimiento], indice) => {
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
          <Entrada como="li" indice={indice} key={codigo}>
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
          </Entrada>
        )
      })}
    </ul>
  )
}

export default async function PaginaMaquinas({ params }: Props) {
  const { juego } = await params
  if (!esClaveJuego(juego)) notFound()
  const maquinas = maquinasDe(juego, tablaMt())
  if (!maquinas) notFound()

  return (
    <main className={s.page}>
      <Disponible juegos={juegos} />
      <h1>MT y MO en {nombreJuego(juego)}</h1>
      <Bloque titulo="Máquinas técnicas" cuenta={cifra(maquinas.tecnicas.length)}>
        <ListaMaquinas maquinas={maquinas.tecnicas} juego={juego} />
      </Bloque>
      <Bloque titulo="Máquinas ocultas" cuenta={cifra(maquinas.ocultas.length)}>
        <ListaMaquinas maquinas={maquinas.ocultas} juego={juego} />
      </Bloque>
      <p className="foot">Datos: WikiDex (CC BY-SA 3.0).</p>
    </main>
  )
}
