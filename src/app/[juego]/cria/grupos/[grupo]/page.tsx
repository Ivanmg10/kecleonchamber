import Entrada from "@/components/Entrada"
import Link from "next/link"
import { notFound } from "next/navigation"
import AnotarReciente from "@/components/AnotarReciente"
import { Disponible } from "@/components/Disponible"
import EnlaceVolver from "@/components/EnlaceVolver"
import Sprite from "@/components/Sprite"
import { clavesCria, gruposDeGen, gruposHuevo, JUEGOS_CRIA } from "@/lib/cria"
import { indicePokemon } from "@/lib/datos"
import { esClaveJuego, juego } from "@/lib/juegos"
import { nombreGrupoHuevo, ORDINALES } from "@/lib/nombres"
import { iconoMenu } from "@/lib/sprites"
import comun from "../../cria.module.css"
import s from "../grupos.module.css"

type Props = { params: Promise<{ juego: string; grupo: string }> }
export const dynamicParams = false

export function generateStaticParams() {
  const indice = indicePokemon()
  return clavesCria.flatMap((clave) =>
    [...gruposDeGen(indice, juego(clave).gen).keys()].map((grupo) => ({ juego: clave, grupo })),
  )
}

const tituloGrupo = (grupo: string) => grupo === "desconocido" ? "No pueden criar" : `Grupo ${nombreGrupoHuevo(grupo)}`

export async function generateMetadata({ params }: Props) {
  const { grupo } = await params
  return { title: tituloGrupo(grupo) }
}

export default async function PaginaGrupo({ params }: Props) {
  const { juego: clave, grupo } = await params
  if (!esClaveJuego(clave) || !JUEGOS_CRIA(clave)) notFound()
  const { gen } = juego(clave)
  const indice = indicePokemon()
  const miembros = gruposDeGen(indice, gen).get(grupo)
  if (!miembros?.length) notFound()
  const juegos = clavesCria.filter((k) => gruposDeGen(indice, juego(k).gen).has(grupo))
  const ruta = `/${clave}/cria/grupos`
  const titulo = tituloGrupo(grupo)
  return (
    <main className={comun.page}>
      <Disponible juegos={juegos} />
      <AnotarReciente reciente={{ juego: clave, href: `${ruta}/${grupo}`, nombre: titulo, icono: iconoMenu(miembros[0].nacional, clave) }} />
      <div className={comun.volver}><EnlaceVolver href={ruta} texto="Grupos huevo" /></div>
      <h1>{titulo}</h1>
      <p className={comun.sub}>{miembros.length} Pokémon hasta la {ORDINALES[gen]} generación. A la derecha, su otro grupo si tiene dos.</p>
      <ul className={s.egm} role="list">
        {miembros.map((p, indice) => {
          const otro = gruposHuevo(p, gen).find((g) => g !== grupo)
          return (
            <Entrada como="li" indice={indice} key={p.slug}>
              <Link className={s.pokemon} href={`/${clave}/pokemon/${p.slug}`}>
                <Sprite src={iconoMenu(p.nacional, clave)} alt="" tam={32} />
                <span>{p.nombre}</span>
              </Link>
              {otro && <small className={s.ego}><Link href={`${ruta}/${otro}`}>{nombreGrupoHuevo(otro)}</Link></small>}
            </Entrada>
          )
        })}
      </ul>
    </main>
  )
}
