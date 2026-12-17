import type { ReactNode } from "react"
import Link from "next/link"
import { esMarca } from "@data/enJuego"
import type { Gen, Movimiento } from "@data/tipos"
import AnotarReciente from "@/components/AnotarReciente"
import Bloque from "@/components/Bloque"
import bloque from "@/components/Bloque.module.css"
import CabeceraRegistro from "@/components/CabeceraRegistro"
import ChipTipo from "@/components/ChipTipo"
import { Disponible } from "@/components/Disponible"
import EstadoDato from "@/components/EstadoDato"
import ObtencionObjeto from "@/components/ObtencionObjeto"
import RejillaPokemon from "@/components/RejillaPokemon"
import Sprite from "@/components/Sprite"
import TextoOriginal from "@/components/TextoOriginal"
import { fichaMovimiento, fichaObjeto, indicePorSlug, tablaMt } from "@/lib/datos"
import { esClaveJuego, juego, nombreJuego, type ClaveJuego } from "@/lib/juegos"
import { aprendenEn, efectoEn, numeroMt, ppMax } from "@/lib/movimiento"
import { CLASES, ORDINALES, TIPOS } from "@/lib/nombres"
import { juegosDe } from "@/lib/pokemon"
import { iconoMt } from "@/lib/sprites"
import s from "./page.module.css"

type Props = { params: Promise<{ juego: string; slug: string }> }

function nombreEn(mov: Movimiento, gen: Gen) {
  const nombre = mov.nombrePorGen[gen]
  return typeof nombre === "string" ? nombre : mov.nombre
}

export async function generateMetadata({ params }: Props) {
  const { juego: clave, slug } = await params
  const mov = fichaMovimiento(slug)
  if (!mov || !esClaveJuego(clave)) return {}
  return { title: `${nombreEn(mov, juego(clave).gen)} en ${nombreJuego(clave)}` }
}

function Aprenden({ mov, nombre, clave, codigo }: {
  mov: Movimiento; nombre: string; clave: ClaveJuego; codigo: string | null
}) {
  const edicion = nombreJuego(clave)
  const faltanDatos = `WikiDex no recoge quién aprende ${nombre} en ${edicion}.`
  const vista = aprendenEn(mov, clave, indicePorSlug())
  if (esMarca(vista)) {
    return (
      <Bloque titulo={`Quién lo aprende en ${edicion}`}>
        {vista.estado === "sin_estructurar"
          ? <TextoOriginal texto={vista.texto} entidad={nombre} juego={clave} titulo={mov.fuente.titulo} />
          : <EstadoDato marca={vista.estado} frase={vista.estado === "no_disponible"
            ? `${nombre} no está en ${edicion}.` : faltanDatos} />}
      </Bloque>
    )
  }
  if (!Object.values(vista).some((filas) => filas.length)) {
    return <section className={bloque.block}><EstadoDato marca="sin_datos_en_origen" frase={faltanDatos} /></section>
  }
  return (
    <>
      <RejillaPokemon titulo="Lo aprenden por nivel" filas={vista.nivel} juego={clave} />
      <RejillaPokemon titulo={`Lo aprenden con la ${codigo ?? "MT"}`} filas={vista.mt} juego={clave} />
      <RejillaPokemon titulo="Lo aprenden por huevo" filas={vista.huevo} juego={clave} />
      <RejillaPokemon titulo="Lo aprenden por tutor" filas={vista.tutor} juego={clave} />
    </>
  )
}

export default async function PaginaMovimiento({ params }: Props) {
  const { juego: clave, slug } = await params
  const mov = fichaMovimiento(slug)
  if (!mov || !esClaveJuego(clave)) return null

  const { gen } = juego(clave)
  const nombre = nombreEn(mov, gen)
  const porGen = mov.porGen[gen]
  const datos = esMarca(porGen) ? undefined : porGen
  const codigo = numeroMt(slug, clave, tablaMt())
  const slugMt = codigo?.toLowerCase()
  const objeto = slugMt ? fichaObjeto(slugMt) : null
  const icono = datos && iconoMt(datos.tipo)
  const atributos: { dt: string; dd: ReactNode }[] = datos ? [
    { dt: "Clase", dd: CLASES[datos.clase] },
    { dt: "Potencia", dd: datos.potencia ?? "—" },
    { dt: "Precisión", dd: datos.precision ?? "—" },
    { dt: "PP", dd: datos.pp == null ? "—" : `${datos.pp} (máx. ${ppMax(datos.pp, gen)})` },
  ] : []
  if (codigo && slugMt) {
    atributos.push({
      dt: codigo.startsWith("MO") ? "MO" : "MT",
      dd: <Link className={s.enlaceMt} href={`/${clave}/mt/${slugMt}`}>{codigo}</Link>,
    })
  }

  return (
    <main className={`${s.page} entra-bloques`}>
      <Disponible juegos={juegosDe(mov.generacion)} motivo={`${nombre} llega en la ${mov.generacion}.ª generación`} />
      {icono && <AnotarReciente reciente={{ juego: clave, href: `/${clave}/movimientos/${slug}`, nombre, icono }} />}
      <CabeceraRegistro
        datosEnCompanero
        escenario={datos && icono && <Sprite src={icono} alt={`MT de tipo ${TIPOS[datos.tipo].nombre}`} tam={120} />}
        tipo={datos?.tipo} titulo={nombre} secundaria={`Movimiento · ${ORDINALES[mov.generacion]} generación`}
        chips={datos && <ChipTipo tipo={datos.tipo} plano />} descripcion={efectoEn(mov.efecto, gen) ?? undefined} datos={atributos}
      />
      {objeto && (
        <Bloque titulo={`${codigo} en ${nombreJuego(clave)}`}>
          <ObtencionObjeto objeto={objeto} juego={clave} />
        </Bloque>
      )}
      <Aprenden mov={mov} nombre={nombre} clave={clave} codigo={codigo} />
      <p className="foot">Datos: WikiDex (CC BY-SA 3.0). Sprites: PokeAPI.</p>
    </main>
  )
}
