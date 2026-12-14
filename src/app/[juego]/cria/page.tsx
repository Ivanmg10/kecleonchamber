import Link from "next/link"
import { notFound } from "next/navigation"
import { Disponible } from "@/components/Disponible"
import Sprite from "@/components/Sprite"
import { clavesCria, elegiblesCria, gruposDeGen, JUEGOS_CRIA } from "@/lib/cria"
import { fichaPokemon, indiceMovimientos, indicePokemon } from "@/lib/datos"
import { esClaveJuego, juego } from "@/lib/juegos"
import { nombreGrupoHuevo } from "@/lib/nombres"
import { iconoMenu } from "@/lib/sprites"
import ElegirPokemon from "./ElegirPokemon"
import s from "./cria.module.css"
import g from "./grupos/grupos.module.css"

type Props = { params: Promise<{ juego: string }> }
export const dynamicParams = false
export const metadata = { title: "Cría" }

export default async function PaginaCria({ params }: Props) {
  const { juego: clave } = await params
  if (!esClaveJuego(clave) || !JUEGOS_CRIA(clave)) notFound()
  const indice = indicePokemon()
  const grupos = gruposDeGen(indice, juego(clave).gen)
  return (
    <main className={s.page}>
      <Disponible juegos={clavesCria} />
      <h1>Cría</h1>
      <p className={s.sub}>El padre enseña el movimiento huevo; la madre decide la especie.</p>
      <div className={s.steps}>
        <section className={s.step} aria-labelledby="elegir-pokemon">
          <h2 id="elegir-pokemon">Pokémon que quieres criar</h2>
          <ElegirPokemon juego={clave} opciones={elegiblesCria(indice, clave, fichaPokemon, indiceMovimientos())} />
        </section>
        <section className={s.step} aria-labelledby="grupos-huevo">
          <h2 id="grupos-huevo">Grupos huevo</h2>
          <p className={s.sub}>Dos Pokémon pueden criar si comparten grupo. Ditto cría con cualquiera que pueda criar, salvo con otro Ditto.</p>
          <ul className={`${g.egl} entra`} role="list">
            {[...grupos].map(([grupo, miembros]) => (
              <li key={grupo}>
                <Link href={`/${clave}/cria/grupos/${grupo}`}>
                  <span className={g.egn}>{grupo === "desconocido" ? "No pueden criar" : nombreGrupoHuevo(grupo)}</span>
                  <span className={g.egc}>{miembros.length}<span className="vh"> Pokémon</span></span>
                  <span className={g.egi}>
                    {miembros.slice(0, 10).map(({ slug, nacional }) =>
                      <Sprite key={slug} src={iconoMenu(nacional, clave)} tam={32} alt="" />,
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  )
}
