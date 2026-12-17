import { notFound } from "next/navigation"
import { Disponible } from "@/components/Disponible"
import RejillaPokemon from "@/components/RejillaPokemon"
import { nombreJuego } from "@/lib/juegos"
import { catalogoOscuros, esJuegoOscuros, JUEGOS_OSCUROS } from "@/lib/oscuros"
import lista from "./page.module.css"
import s from "./[slug]/page.module.css"

type Props = { params: Promise<{ juego: string }> }

export const dynamicParams = false

export async function generateMetadata({ params }: Props) {
  const { juego } = await params
  if (!esJuegoOscuros(juego)) return {}
  return { title: `Pokémon oscuros de ${nombreJuego(juego)}` }
}

export default async function PaginaOscuros({ params }: Props) {
  const { juego } = await params
  if (!esJuegoOscuros(juego)) notFound()
  const oscuros = catalogoOscuros(juego)
  const filas = oscuros.map(({ slug, nacional, nombre, apariciones }) => ({
    slug, nacional, nombre,
    href: `/${juego}/oscuros/${slug}`,
    nota: [...new Set(apariciones.map(({ lugarNombre }) => lugarNombre))].join(" · "),
  }))

  return (
    <main className={s.page}>
      <Disponible juegos={JUEGOS_OSCUROS} />
      <h1>Pokémon oscuros de {nombreJuego(juego)}</h1>
      <p className={s.sub}>{oscuros.length} Pokémon</p>
      <div className={s.rejilla}>
        <RejillaPokemon className={lista.oscuros} titulo="Pokémon oscuros" filas={filas} juego={juego} />
      </div>
    </main>
  )
}
