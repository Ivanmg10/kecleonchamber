import type { ReactNode } from "react"
import Link from "next/link"
import { esMarca, genDe } from "@data/enJuego"
import type { Movimiento } from "@data/tipos"
import AnotarReciente from "@/components/AnotarReciente"
import Bloque from "@/components/Bloque"
import CabeceraRegistro from "@/components/CabeceraRegistro"
import ChipTipo from "@/components/ChipTipo"
import { Disponible } from "@/components/Disponible"
import EstadoDato from "@/components/EstadoDato"
import ObtencionObjeto from "@/components/ObtencionObjeto"
import RejillaPokemon from "@/components/RejillaPokemon"
import Sprite from "@/components/Sprite"
import TextoOriginal from "@/components/TextoOriginal"
import { fichaMovimiento, fichaObjeto, indiceMovimientos, indicePorSlug, tablaMt } from "@/lib/datos"
import { esClaveJuego, JUEGOS, nombreJuego, type ClaveJuego } from "@/lib/juegos"
import { aprendenEn } from "@/lib/movimiento"
import { cifra, CLASES, precio } from "@/lib/nombres"
import { codigoEnJuego } from "@/lib/objeto"
import { iconoMt } from "@/lib/sprites"
import s from "../../objetos/page.module.css"

type Props = { params: Promise<{ juego: string; slug: string }> }

export async function generateMetadata({ params }: Props) {
  const { juego, slug } = await params
  if (!esClaveJuego(juego)) return {}
  const maquina = codigoEnJuego(slug, juego, tablaMt())
  return maquina ? { title: `${maquina.codigo} en ${nombreJuego(juego)}` } : {}
}

function Aprenden({ movimiento, juego, codigo }: { movimiento: Movimiento | null; juego: ClaveJuego; codigo: string }) {
  const titulo = "Quién la aprende"
  const edicion = nombreJuego(juego)
  const vista = movimiento && aprendenEn(movimiento, juego, indicePorSlug())
  if (vista && !esMarca(vista) && vista.mt.length > 0) {
    return <RejillaPokemon titulo={titulo} filas={vista.mt} juego={juego} />
  }
  if (vista && esMarca(vista) && vista.estado === "sin_estructurar" && movimiento) {
    return (
      <Bloque titulo={titulo}>
        <TextoOriginal texto={vista.texto} entidad={codigo} juego={juego} titulo={movimiento.fuente.titulo} />
      </Bloque>
    )
  }
  const marca = esMarca(vista) && vista.estado === "no_disponible" ? vista.estado : "sin_datos_en_origen"
  const frase = marca === "no_disponible" ? `No se puede aprender en ${edicion}.`
    : !vista || esMarca(vista) ? `WikiDex no recoge quién la aprende en ${edicion}.`
    : `Ningún Pokémon la aprende en ${edicion} según WikiDex.`
  return <Bloque titulo={titulo}><EstadoDato marca={marca} frase={frase} /></Bloque>
}

export default async function PaginaMaquina({ params }: Props) {
  const { juego, slug } = await params
  if (!esClaveJuego(juego)) return null
  const mt = tablaMt()
  const maquina = codigoEnJuego(slug, juego, mt)
  if (!maquina) return null

  const { codigo, movimiento } = maquina
  const gen = genDe(juego)
  const edicion = nombreJuego(juego)
  const mov = indiceMovimientos().get(movimiento)
  const nombrePorGen = mov?.nombrePorGen[gen]
  const nombre = typeof nombrePorGen === "string" ? nombrePorGen : mov?.nombre ?? movimiento
  const porGen = mov?.porGen[gen]
  const stats = esMarca(porGen) ? undefined : porGen
  const tipo = stats?.tipo
  const icono = tipo && iconoMt(tipo)
  const rotulo = codigo.slice(0, 2)
  const numero = codigo.slice(2)
  const objeto = fichaObjeto(slug)
  const importe = objeto?.mt?.precio[gen]
  const medalla = objeto?.mt?.medalla[juego]
  const datos: { dt: string; dd: ReactNode }[] = [
    { dt: "Movimiento", dd: mov
      ? <Link className={s.datoEnlace} href={`/${juego}/movimientos/${movimiento}`}>{nombre}</Link> : nombre },
  ]
  if (stats) {
    datos.push(
      { dt: "Clase", dd: CLASES[stats.clase] },
      { dt: "Potencia", dd: stats.potencia == null ? "—" : cifra(stats.potencia) },
      { dt: "Precisión", dd: stats.precision == null ? "—" : cifra(stats.precision) },
      { dt: "PP", dd: stats.pp == null ? "—" : cifra(stats.pp) },
    )
  } else {
    datos.push({ dt: "Potencia · precisión · PP", dd: <span className={s.sinDatos}>Sin datos en origen</span> })
  }
  if (importe?.compra != null) datos.push({ dt: "Compra", dd: precio(importe.compra, "pm") })
  if (importe?.venta != null) datos.push({ dt: "Venta", dd: precio(importe.venta, "pm") })
  if (medalla) datos.push({ dt: "Medalla", dd: medalla })

  return (
    <main className={`${s.page} entra-bloques`}>
      <Disponible juegos={JUEGOS.map(({ clave }) => clave).filter((clave) => codigoEnJuego(slug, clave, mt))} />
      {icono && <AnotarReciente reciente={{ juego, href: `/${juego}/mt/${slug}`, nombre: codigo, icono }} />}
      <CabeceraRegistro variante="item" tipo={tipo} titulo={codigo}
        secundaria={`Máquina ${rotulo === "MT" ? "técnica" : "oculta"} · enseña ${nombre}`}
        escenario={<Sprite src={icono ?? null} silueta="objeto" alt="" tam={120} />}
        chips={tipo && <ChipTipo tipo={tipo} plano />} datos={datos}
        companero={<p>enseña <Link href={`/${juego}/movimientos/${movimiento}`}>{nombre}</Link></p>}
        numeroEnCompanero={false} numero={numero} rotuloNumero={rotulo} ariaNumero={`${rotulo} ${numero}`} />
      <Bloque titulo={`Dónde se consigue en ${edicion}`}>
        {objeto ? <ObtencionObjeto objeto={objeto} juego={juego} /> : (
          <EstadoDato marca="sin_datos_en_origen" frase={`WikiDex no dice dónde se consigue en ${edicion}.`} />
        )}
      </Bloque>
      <Aprenden movimiento={fichaMovimiento(movimiento)} juego={juego} codigo={codigo} />
      <p className="foot">Datos: WikiDex (CC BY-SA 3.0). Sprites: PokeAPI.</p>
    </main>
  )
}
