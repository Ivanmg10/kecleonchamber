import Entrada from "@/components/Entrada"
import type { ClaveJuego } from "@/lib/juegos"
import { numero3 } from "@/lib/nombres"
import { iconoMenu } from "@/lib/sprites"
import Bloque from "./Bloque"
import Sprite from "./Sprite"
import s from "./RejillaPokemon.module.css"

export type FilaRejilla = {
  slug: string
  nacional: number
  nombre: string
  nivel?: number
  nota?: string
  href?: string
}

type Props = { titulo: string; filas: FilaRejilla[]; juego: ClaveJuego }

export default function RejillaPokemon({ titulo, filas, juego }: Props) {
  if (!filas.length) return null
  return (
    <Bloque titulo={titulo} cuenta={`${filas.length} Pokémon`}>
      <div className={s.mons}>
        {filas.map(({ slug, nacional, nombre, nivel, nota, href }, i) => (
          <Entrada como="enlace" indice={i} href={href ?? `/${juego}/pokemon/${slug}`} key={`${slug}-${i}`} prefetch={false}>
            <Sprite src={iconoMenu(nacional, juego)} tam={32} alt="" className={s.icono} />
            {nota ? (
              <span className={s.texto}>
                <span className={s.nombre}>{nombre}</span>
                <span className={s.nota}>{nota}</span>
              </span>
            ) : <span className={s.nombre}>{nombre}</span>}
            <span className={s.numeros}>
              <span>{numero3(nacional)}</span>
              {nivel != null && <span>nv. {nivel}</span>}
            </span>
          </Entrada>
        ))}
      </div>
    </Bloque>
  )
}
