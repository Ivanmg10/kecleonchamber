import { esMarca } from "@data/enJuego"
import AnotarReciente from "@/components/AnotarReciente"
import { Disponible } from "@/components/Disponible"
import EnlaceVolver from "@/components/EnlaceVolver"
import Estado from "@/components/Estado"
import EstadoDato from "@/components/EstadoDato"
import Sprite from "@/components/Sprite"
import TarjetaMovimiento from "@/components/TarjetaMovimiento"
import tarjetas from "@/components/TarjetaMovimiento.module.css"
import TextoOriginal from "@/components/TextoOriginal"
import { clavesCria, elegiblesCria, gruposHuevo, restriccion } from "@/lib/cria"
import { fichaPokemon, indiceMovimientos, indicePokemon } from "@/lib/datos"
import { esClaveJuego, juego, nombreJuego } from "@/lib/juegos"
import { nombreGrupoHuevo } from "@/lib/nombres"
import { aprendizajeEn, existeEn } from "@/lib/pokemon"
import { iconoMenu, spriteGenerico, spriteJuego } from "@/lib/sprites"
import ElegirPokemon from "../ElegirPokemon"
import comun from "../cria.module.css"
import s from "./page.module.css"

type Props = { params: Promise<{ juego: string; pokemon: string }> }

export async function generateMetadata({ params }: Props) {
  const { juego: clave, pokemon } = await params
  const ficha = fichaPokemon(pokemon)
  return esClaveJuego(clave) && ficha ? { title: `Cría de ${ficha.nombre} en ${nombreJuego(clave)}` } : {}
}

export default async function PaginaCriaPokemon({ params }: Props) {
  const { juego: clave, pokemon } = await params
  const ficha = fichaPokemon(pokemon)
  if (!esClaveJuego(clave) || !ficha) return null

  const { gen } = juego(clave)
  const edicion = nombreJuego(clave)
  const bloqueo = restriccion(ficha, gen, fichaPokemon)
  const grupos = gruposHuevo(ficha, gen)
  const movs = indiceMovimientos()
  const aprendizaje = aprendizajeEn(ficha, clave, movs)
  const huevo = esMarca(aprendizaje) ? aprendizaje : aprendizaje.huevo
  const ruta = `/${clave}/cria/${pokemon}`

  let movimientos
  if (esMarca(huevo)) {
    movimientos = huevo.estado === "sin_estructurar"
      ? <TextoOriginal texto={huevo.texto} entidad={ficha.nombre} juego={clave} titulo={ficha.fuente.titulo} />
      : <EstadoDato marca={huevo.estado} frase={huevo.estado === "no_disponible"
        ? `${ficha.nombre} no está en ${edicion}.`
        : `WikiDex no recoge los movimientos de ${ficha.nombre} en ${edicion}.`} />
  } else if (!huevo?.length) {
    movimientos = <EstadoDato marca="sin_datos_en_origen" frase={`${ficha.nombre} no tiene movimientos huevo en ${edicion}.`} />
  } else {
    movimientos = (
      <ul className={`${tarjetas.lista} entra`} role="list">
        {huevo.map((mov) => <TarjetaMovimiento key={mov.slug} mov={mov} juego={clave} href={`${ruta}/${mov.slug}`} />)}
      </ul>
    )
  }

  return (
    <main className={`${comun.page} entra-bloques`}>
      <Disponible juegos={clavesCria.filter((k) => existeEn(ficha.generacion, k))} />
      <AnotarReciente reciente={{ juego: clave, href: ruta, nombre: ficha.nombre, icono: iconoMenu(ficha.nacional, clave) }} />
      <div className={comun.volver}><EnlaceVolver href={`/${clave}/cria`} texto="Cadena de cría" /></div>
      <h1 className="vh">Cría de {ficha.nombre} en {edicion}</h1>
      <div className={comun.steps}>
        <section className={comun.step} aria-labelledby="elegir-pokemon">
          <h2 id="elegir-pokemon">Pokémon que quieres criar</h2>
          <div className={s.pick}>
            <Sprite src={spriteJuego(ficha.sprite, clave)} respaldo={spriteGenerico(ficha.sprite)} tam={64} alt="" />
            <span className={s.nombre}>
              <b>{ficha.nombre}</b>
              {grupos.length > 0 && <small>Grupos huevo: {grupos.map(nombreGrupoHuevo).join(" · ")}</small>}
            </span>
            <div className={s.cambiar}>
              <ElegirPokemon juego={clave} opciones={elegiblesCria(indicePokemon(), clave, fichaPokemon, movs)} placeholder="Cambiar" />
            </div>
          </div>
        </section>
        <section className={comun.step} aria-labelledby="movimiento-huevo">
          <h2 id="movimiento-huevo">Movimiento huevo en {edicion}</h2>
          <div className={s.movimientos}>
            {bloqueo === "no-hereda" ? (
              <Estado titulo="No puede heredar movimientos huevo">Solo cría con Ditto o no cría.</Estado>
            ) : (
              <>
                {bloqueo === "solo-macho" && (
                  <Estado titulo="Solo cría con Ditto">El padre tiene que ser otro {ficha.nombre} que ya sepa el movimiento.</Estado>
                )}
                {movimientos}
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  )
}
