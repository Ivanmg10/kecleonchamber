import { indicePokemon } from "@/lib/datos"
import { esClaveJuego, juego, MAX_NACIONAL, nombreJuego } from "@/lib/juegos"
import { tiposDeGen } from "@/lib/nombres"
import { pokedexDe } from "@/lib/pokemon"
import Pokedex from "./Pokedex"

type Props = { params: Promise<{ juego: string }> }

export const dynamicParams = false

export async function generateMetadata({ params }: Props) {
  const { juego: clave } = await params
  if (!esClaveJuego(clave)) return {}
  return { title: `Pokédex nacional en ${nombreJuego(clave)}` }
}

export default async function PaginaPokedex({ params }: Props) {
  const { juego: clave } = await params
  if (!esClaveJuego(clave)) return null
  const { gen } = juego(clave)
  return <Pokedex juego={clave} filas={pokedexDe(indicePokemon(), clave)} tipos={tiposDeGen(gen)}
    maximo={MAX_NACIONAL[gen]} gen={gen} />
}
