import { notFound } from "next/navigation"
import { Disponible } from "@/components/Disponible"
import { clavesCria, elegiblesCria, JUEGOS_CRIA } from "@/lib/cria"
import { fichaPokemon, indiceMovimientos, indicePokemon } from "@/lib/datos"
import { esClaveJuego } from "@/lib/juegos"
import ElegirPokemon from "./ElegirPokemon"
import s from "./cria.module.css"

type Props = { params: Promise<{ juego: string }> }
export const dynamicParams = false
export const metadata = { title: "Cadena de cría" }

export default async function PaginaCria({ params }: Props) {
  const { juego } = await params
  if (!esClaveJuego(juego) || !JUEGOS_CRIA(juego)) notFound()
  return (
    <main className={s.page}>
      <Disponible juegos={clavesCria} />
      <h1>Cadena de cría</h1>
      <p className={s.sub}>El padre enseña el movimiento huevo; la madre decide la especie.</p>
      <div className={s.steps}>
        <section className={s.step} aria-labelledby="elegir-pokemon">
          <h2 id="elegir-pokemon">Pokémon que quieres criar</h2>
          <ElegirPokemon juego={juego} opciones={elegiblesCria(indicePokemon(), juego, fichaPokemon, indiceMovimientos())} />
        </section>
      </div>
    </main>
  )
}
