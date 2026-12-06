import Link from "next/link"
import type { ClaveJuego } from "@/lib/juegos"
import type { FilaDex } from "@/lib/pokemon"
import { numero3 } from "@/lib/nombres"
import { iconoMenu } from "@/lib/sprites"
import CentrarActual from "./CentrarActual"
import s from "./ListaLateral.module.css"

type Props = { juego: ClaveJuego; filas: FilaDex[]; actual: string }

export default function ListaLateral({ juego, filas, actual }: Props) {
  return (
    <nav className={s.lista} aria-label="Pokédex nacional">
      <CentrarActual actual={actual} juego={juego} />
      <h2>Pokédex nacional <span>{filas.length}</span></h2>
      <ul role="list">
        {filas.map(({ slug, especie, nacional, nombre }) => (
          <li key={especie}>
            <Link href={`/${juego}/pokemon/${slug}`} prefetch={false}
              aria-current={especie === actual ? "page" : undefined}>
              <img className="px" src={iconoMenu(nacional, juego)} width={32} height={32} alt="" loading="lazy" />
              <span className={s.numero}>{numero3(nacional)}</span>
              <span className={s.nombre}>{nombre}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
