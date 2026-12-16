import { entradasPokedex } from "@/lib/pokedex"
import { esClaveJuego, juego, nombreJuego } from "@/lib/juegos"
import { tiposDeGen } from "@/lib/nombres"
import Pokedex from "./Pokedex"

type Props = { params: Promise<{ juego: string }> }

export const dynamicParams = false

export async function generateMetadata({ params }: Props) {
  const { juego: clave } = await params
  if (!esClaveJuego(clave)) return {}
  return { title: `Pokédex en ${nombreJuego(clave)}` }
}

export default async function PaginaPokedex({ params }: Props) {
  const { juego: clave } = await params
  if (!esClaveJuego(clave)) return null
  const { gen } = juego(clave)
  return <Pokedex juego={clave} entradas={entradasPokedex(clave)} tipos={tiposDeGen(gen)}
    region={juego(clave).region} gen={gen} />
}
