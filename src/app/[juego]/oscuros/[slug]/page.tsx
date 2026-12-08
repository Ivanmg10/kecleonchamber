import Link from "next/link"
import { esMarca } from "@data/enJuego"
import type { MovimientoIndice } from "@data/tipos"
import AnotarReciente from "@/components/AnotarReciente"
import Bloque from "@/components/Bloque"
import CabeceraRegistro from "@/components/CabeceraRegistro"
import cabecera from "@/components/CabeceraRegistro.module.css"
import ChipTipo from "@/components/ChipTipo"
import { Disponible } from "@/components/Disponible"
import EnlaceVolver from "@/components/EnlaceVolver"
import EstadoDato from "@/components/EstadoDato"
import Sprite from "@/components/Sprite"
import TarjetaMovimiento, { TarjetaMovimientoSinEnlace } from "@/components/TarjetaMovimiento"
import tarjetas from "@/components/TarjetaMovimiento.module.css"
import { FichaEntrenador } from "@/components/lugar/FichaEntrenador"
import equipo from "@/components/lugar/FichaEntrenador.module.css"
import { fichaPokemon, indiceMovimientos } from "@/lib/datos"
import { nombreJuego } from "@/lib/juegos"
import { claveMarca } from "@/lib/lugar"
import { numero3 } from "@/lib/nombres"
import { catalogoOscuros, esJuegoOscuros, JUEGOS_OSCUROS, nombreEntrenador, type Aparicion, type JuegoOscuros } from "@/lib/oscuros"
import { especialesEn } from "@/lib/pokemon"
import { iconoMenu, spriteGenerico, spriteJuego } from "@/lib/sprites"
import s from "./page.module.css"

type Props = { params: Promise<{ juego: string; slug: string }> }

export async function generateMetadata({ params }: Props) {
  const { juego, slug } = await params
  const oscuro = esJuegoOscuros(juego) && catalogoOscuros(juego).find((p) => p.slug === slug)
  return oscuro ? { title: `${oscuro.nombre} oscuro en ${nombreJuego(juego)}` } : {}
}

function MovimientosCaptura({ movimientos, juego, indice }: {
  movimientos: Aparicion["movimientos"]; juego: JuegoOscuros; indice: Map<string, MovimientoIndice>
}) {
  if (!movimientos.length) {
    return <EstadoDato marca="sin_datos_en_origen" frase="WikiDex no dice qué movimientos tiene al capturarlo." />
  }
  return (
    <ol className={tarjetas.lista} role="list">
      {movimientos.map(({ slug, nombre }, i) => {
        const mov = slug ? indice.get(slug) : undefined
        const datos = mov?.porGen[3]
        const nombreGen = mov?.nombrePorGen[3]
        return mov && datos && !esMarca(datos)
          ? <TarjetaMovimiento indice={i} key={i} juego={juego}
            mov={{ ...datos, slug: mov.slug, nombre: typeof nombreGen === "string" ? nombreGen : nombre }} />
          : <TarjetaMovimientoSinEnlace indice={i} key={i} nombre={nombre} oscuro={!slug}
            nota={slug ? "Sin datos en origen" : "Movimiento oscuro · Sin datos en origen"} />
      })}
    </ol>
  )
}

export default async function PaginaOscuro({ params }: Props) {
  const { juego, slug } = await params
  if (!esJuegoOscuros(juego)) return null
  const oscuro = catalogoOscuros(juego).find((p) => p.slug === slug)
  const ficha = fichaPokemon(slug)
  if (!oscuro || !ficha) return null

  const { apariciones, nacional, nombre } = oscuro
  const edicion = nombreJuego(juego)
  const ruta = `/${juego}/oscuros`
  const datos = ficha.porGen[3]
  const numero = numero3(nacional)
  const indice = indiceMovimientos()
  const especiales = especialesEn(ficha, juego, indice)
  const combates = apariciones.flatMap(({ entrenador, lugar, lugarNombre, n, revancha, movimientos }) =>
    entrenador && lugar && n !== null ? [{ entrenador, clave: claveMarca(lugar, n), lugarNombre, revancha, movimientos }] : [])
  const primeros = combates[0]?.movimientos ?? []
  const mismos = combates.every(({ movimientos }) => movimientos.length === primeros.length &&
    movimientos.every(({ slug, nombre }, i) => slug === primeros[i].slug && nombre === primeros[i].nombre))

  return (
    <main className={s.page}>
      <Disponible juegos={JUEGOS_OSCUROS.filter((k) => catalogoOscuros(k).some((p) => p.slug === slug))} />
      <AnotarReciente reciente={{ juego, href: `${ruta}/${slug}`, nombre: `${nombre} oscuro en ${edicion}`,
        icono: iconoMenu(nacional, juego) }} />
      <div className={s.volver}><EnlaceVolver href={ruta} texto={`Pokémon oscuros de ${edicion}`} /></div>
      <CabeceraRegistro variante="shadow" datos={[]}
        escenario={<Sprite src={spriteJuego(ficha.sprite, juego)} respaldo={spriteGenerico(ficha.sprite)} tam={128} alt="" />}
        titulo={nombre} secundaria={`Pokémon oscuro de ${edicion}`}
        chips={<>
          <span className={cabecera["tag-shadow"]}>Pokémon oscuro</span>
          {!esMarca(datos) && datos.tipos.map((tipo) => <ChipTipo key={tipo} tipo={tipo} />)}
        </>}
        numero={numero} rotuloNumero="Nacional" ariaNumero={`Número nacional ${numero}`} />
      <Bloque titulo="Dónde se arrebata">
        <ul className={s.apariciones} role="list">
          {apariciones.map(({ lugar, lugarNombre, entrenador, nivel, revancha, texto }, i) => (
            <li key={i}>
              {lugar ? <Link href={`/${juego}/lugares/${lugar}`}>{lugarNombre}</Link> : <strong>{lugarNombre}</strong>}
              {entrenador && <span>{nombreEntrenador(entrenador)}</span>}
              {nivel !== null && <span className={s.nivel}>Nv. {nivel}</span>}
              {revancha && <span className={s.revancha}>Revancha</span>}
              {!entrenador && texto && <small>{texto}</small>}
            </li>
          ))}
        </ul>
      </Bloque>
      <Bloque titulo="Movimientos al capturarlo">
        {mismos ? <MovimientosCaptura movimientos={primeros} juego={juego} indice={indice} />
          : combates.map(({ entrenador, clave, lugarNombre, revancha, movimientos }, i) => (
            <section className={s.movimientos} key={`${clave}-${i}`}>
              <h3>{nombreEntrenador(entrenador)} · {lugarNombre}{revancha && " · Revancha"}</h3>
              <MovimientosCaptura movimientos={movimientos} juego={juego} indice={indice} />
            </section>
          ))}
      </Bloque>
      {especiales.length > 0 && (
        <Bloque titulo="Al purificarlo">
          <ol className={tarjetas.lista} role="list">
            {especiales.map(({ mov, nombre, texto }, i) => mov
              ? <TarjetaMovimiento indice={i} key={i} mov={mov} juego={juego} nota={texto} />
              : <TarjetaMovimientoSinEnlace indice={i} key={i} nombre={nombre} nota={texto} />)}
          </ol>
        </Bloque>
      )}
      {combates.map(({ entrenador, clave }, i) => (
        <Bloque key={`${clave}-${i}`} titulo={`Equipo de ${nombreEntrenador(entrenador)}`}>
          <div className={equipo.trs}>
            <FichaEntrenador entrenador={entrenador} clave={clave} juego={juego} />
          </div>
        </Bloque>
      ))}
    </main>
  )
}
