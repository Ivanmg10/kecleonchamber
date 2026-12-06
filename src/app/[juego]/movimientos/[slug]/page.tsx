import Link from "next/link"
import { esMarca } from "@data/enJuego"
import type { Gen, Movimiento } from "@data/tipos"
import AnotarReciente from "@/components/AnotarReciente"
import CabeceraRegistro from "@/components/CabeceraRegistro"
import ChipTipo from "@/components/ChipTipo"
import { Disponible } from "@/components/Disponible"
import EstadoDato from "@/components/EstadoDato"
import Sprite from "@/components/Sprite"
import TextoOriginal from "@/components/TextoOriginal"
import { fichaMovimiento, indicePorSlug, tablaMt } from "@/lib/datos"
import { esClaveJuego, juego, nombreJuego, type ClaveJuego } from "@/lib/juegos"
import { aprendenEn, efectoEn, numeroMt, ppMax, type FilaAprende } from "@/lib/movimiento"
import { CLASES, numero3, ORDINALES, TIPOS } from "@/lib/nombres"
import { juegosDe } from "@/lib/pokemon"
import { iconoMenu, iconoMt } from "@/lib/sprites"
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

function ListaAprenden({ titulo, filas, clave }: { titulo: string; filas: FilaAprende[]; clave: ClaveJuego }) {
  if (!filas.length) return null
  return (
    <section className={s.block}>
      <div className={s.bh}>
        <h2>{titulo}</h2>
        <span className={s.count}>{filas.length} Pokémon</span>
      </div>
      <div className={s.mons}>
        {filas.map(({ slug, nacional, nombre, nivel }, i) => (
          <Link href={`/${clave}/pokemon/${slug}`} key={`${slug}-${i}`} prefetch={false}>
            <Sprite src={iconoMenu(nacional, clave)} tam={32} alt="" className={s.icono} />
            <span className={s.nombre}>{nombre}</span>
            <span className={s.numeros}>
              <span>{numero3(nacional)}</span>
              {nivel != null && <span>nv. {nivel}</span>}
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}

function Aprenden({ mov, nombre, clave, codigo }: {
  mov: Movimiento; nombre: string; clave: ClaveJuego; codigo: string | null
}) {
  const edicion = nombreJuego(clave)
  const faltanDatos = `WikiDex no recoge quién aprende ${nombre} en ${edicion}.`
  const vista = aprendenEn(mov, clave, indicePorSlug())
  if (esMarca(vista)) {
    return (
      <section className={s.block}>
        <h2>Quién lo aprende en {edicion}</h2>
        {vista.estado === "sin_estructurar"
          ? <TextoOriginal texto={vista.texto} entidad={nombre} juego={clave} titulo={mov.fuente.titulo} />
          : <EstadoDato marca={vista.estado} frase={vista.estado === "no_disponible"
            ? `${nombre} no está en ${edicion}.` : faltanDatos} />}
      </section>
    )
  }
  if (!Object.values(vista).some((filas) => filas.length)) {
    return <section className={s.block}><EstadoDato marca="sin_datos_en_origen" frase={faltanDatos} /></section>
  }
  return (
    <>
      <ListaAprenden titulo="Lo aprenden por nivel" filas={vista.nivel} clave={clave} />
      <ListaAprenden titulo={`Lo aprenden con la ${codigo ?? "MT"}`} filas={vista.mt} clave={clave} />
      <ListaAprenden titulo="Lo aprenden por huevo" filas={vista.huevo} clave={clave} />
      <ListaAprenden titulo="Lo aprenden por tutor" filas={vista.tutor} clave={clave} />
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
  const icono = datos && iconoMt(datos.tipo)
  const atributos = datos ? [
    { dt: "Clase", dd: CLASES[datos.clase] },
    { dt: "Potencia", dd: datos.potencia ?? "—" },
    { dt: "Precisión", dd: datos.precision ?? "—" },
    { dt: "PP", dd: datos.pp == null ? "—" : `${datos.pp} (máx. ${ppMax(datos.pp, gen)})` },
  ] : []
  if (codigo) atributos.push({ dt: codigo.startsWith("MO") ? "MO" : "MT", dd: codigo })

  return (
    <main className={s.page}>
      <Disponible juegos={juegosDe(mov.generacion)} />
      {icono && <AnotarReciente reciente={{ juego: clave, href: `/${clave}/movimientos/${slug}`, nombre, icono }} />}
      <CabeceraRegistro
        datosEnCompanero
        escenario={datos && icono && <Sprite src={icono} alt={`MT de tipo ${TIPOS[datos.tipo].nombre}`} tam={120} />}
        tipo={datos?.tipo} titulo={nombre} secundaria={`Movimiento · ${ORDINALES[mov.generacion]} generación`}
        chips={datos && <ChipTipo tipo={datos.tipo} />} descripcion={efectoEn(mov.efecto, gen) ?? undefined} datos={atributos}
      />
      <Aprenden mov={mov} nombre={nombre} clave={clave} codigo={codigo} />
      <p className="foot">Datos: WikiDex (CC BY-SA 3.0). Sprites: PokeAPI.</p>
    </main>
  )
}
