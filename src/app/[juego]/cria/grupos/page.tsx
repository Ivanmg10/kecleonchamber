import Entrada from "@/components/Entrada"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Disponible } from "@/components/Disponible"
import Sprite from "@/components/Sprite"
import { clavesCria, gruposDeGen, JUEGOS_CRIA } from "@/lib/cria"
import { indicePokemon } from "@/lib/datos"
import { esClaveJuego, juego } from "@/lib/juegos"
import { nombreGrupoHuevo } from "@/lib/nombres"
import { iconoMenu } from "@/lib/sprites"
import comun from "../cria.module.css"
import s from "./grupos.module.css"

type Props = { params: Promise<{ juego: string }> }
export const dynamicParams = false
export const metadata = { title: "Grupos huevo" }

export default async function PaginaGrupos({ params }: Props) {
  const { juego: clave } = await params
  if (!esClaveJuego(clave) || !JUEGOS_CRIA(clave)) notFound()
  const grupos = gruposDeGen(indicePokemon(), juego(clave).gen)
  return (
    <main className={comun.page}>
      <Disponible juegos={clavesCria} />
      <h1>Grupos huevo</h1>
      <p className={comun.sub}>Dos Pokémon pueden criar si comparten grupo. Ditto cría con cualquiera que pueda criar, salvo con otro Ditto.</p>
      <ul className={s.egl} role="list">
        {[...grupos].map(([grupo, miembros], indice) => (
          <Entrada como="li" indice={indice} key={grupo}>
            <Link href={`/${clave}/cria/grupos/${grupo}`}>
              <span className={s.egn}>{grupo === "desconocido" ? "No pueden criar" : nombreGrupoHuevo(grupo)}</span>
              <span className={s.egc}>{miembros.length}<span className="vh"> Pokémon</span></span>
              <span className={s.egi}>
                {miembros.slice(0, 10).map(({ slug, nacional }) =>
                  <Sprite key={slug} src={iconoMenu(nacional, clave)} tam={32} alt="" />,
                )}
              </span>
            </Link>
          </Entrada>
        ))}
      </ul>
    </main>
  )
}
