import { Suspense } from "react"
import { esMarca } from "@data/enJuego"
import AnotarReciente from "@/components/AnotarReciente"
import { Disponible } from "@/components/Disponible"
import EnlaceVolver from "@/components/EnlaceVolver"
import Estado from "@/components/Estado"
import EstadoDato from "@/components/EstadoDato"
import { clavesCria, padresPosibles, restriccion, tieneMovimientoHuevo } from "@/lib/cria"
import { fichaMovimiento, fichaPokemon, indiceMovimientos, indicePokemon, indicePorSlug, tablaMt } from "@/lib/datos"
import { esClaveJuego, juego, nombreJuego } from "@/lib/juegos"
import { aprendizajeEn, existeEn, pokedexDe } from "@/lib/pokemon"
import { iconoMenu } from "@/lib/sprites"
import comun from "../../cria.module.css"
import Cadena from "./Cadena"
import Cruce from "./Cruce"
import s from "./page.module.css"

type Props = { params: Promise<{ juego: string; pokemon: string; movimiento: string }> }

export async function generateMetadata({ params }: Props) {
  const { juego: clave, pokemon, movimiento } = await params
  if (!esClaveJuego(clave)) return {}
  const ficha = fichaPokemon(pokemon)
  const mov = indiceMovimientos().get(movimiento)
  if (!ficha || !mov) return {}
  const nombre = mov.nombrePorGen[juego(clave).gen]
  return { title: `${ficha.nombre} con ${typeof nombre === "string" ? nombre : mov.nombre} en ${nombreJuego(clave)}` }
}

export default async function PaginaCruce({ params }: Props) {
  const { juego: clave, pokemon, movimiento } = await params
  if (!esClaveJuego(clave)) return null
  const ficha = fichaPokemon(pokemon)
  const mov = fichaMovimiento(movimiento)
  if (!ficha || !mov) return null
  const aprendizaje = aprendizajeEn(ficha, clave, indiceMovimientos())
  if (esMarca(aprendizaje) || !Array.isArray(aprendizaje.huevo)) return null
  const fila = aprendizaje.huevo.find(({ slug }) => slug === movimiento)
  if (!fila) return null

  const bloqueo = restriccion(ficha, juego(clave).gen, fichaPokemon)
  const padres = bloqueo ? [] : padresPosibles(
    ficha, mov, clave, indicePorSlug(), fichaPokemon, tablaMt(),
  )
  const nombres = Object.fromEntries(pokedexDe(indicePokemon(), clave).map(({ slug, nombre }) => [slug, nombre]))
  const ruta = `/${clave}/cria/${pokemon}`
  const titulo = `${ficha.nombre} con ${fila.nombre}`
  return (
    <main className={`${comun.page} entra-bloques`}>
      <Disponible juegos={clavesCria.filter((k) => existeEn(ficha.generacion, k) && tieneMovimientoHuevo(ficha, k, movimiento))} />
      <AnotarReciente reciente={{ juego: clave, href: `${ruta}/${movimiento}`, nombre: titulo, icono: iconoMenu(ficha.nacional, clave) }} />
      <div className={comun.volver}><EnlaceVolver href={ruta} texto={`Cría de ${ficha.nombre}`} /></div>
      <h1>{titulo}</h1>
      <Suspense>
        <Cadena juego={clave} actual={ficha.nombre} movimiento={movimiento} nombres={nombres} />
      </Suspense>
      <div className={s.resultado}>
        {bloqueo === "no-hereda" ? (
          <Estado titulo="No puede heredar movimientos huevo">Solo cría con Ditto o no cría.</Estado>
        ) : bloqueo === "solo-macho" ? (
          <Estado titulo="Solo cría con Ditto">El padre tiene que ser otro {ficha.nombre} que ya sepa el movimiento.</Estado>
        ) : padres.length === 0 ? (
          <EstadoDato marca="sin_datos_en_origen" frase={`Ningún Pokémon de ${nombreJuego(clave)} le puede pasar ${fila.nombre}.`} />
        ) : (
          <Cruce key={`${pokemon}/${movimiento}`} juego={clave} mov={fila} nombres={nombres} padres={padres}
            pokemon={{ slug: pokemon, nombre: ficha.nombre, sprite: ficha.sprite }} />
        )}
      </div>
    </main>
  )
}
