import Link from "next/link"
import BotonTema from "./BotonTema"
import ControlJuego from "./ControlJuego"
import Logo from "./Logo"
import type { ClaveJuego } from "@/lib/juegos"
import s from "./Barra.module.css"

export default function Barra({ juego }: { juego: ClaveJuego }) {
  return (
    <header className={s.top}>
      <Link className={s.brand} href={`/${juego}`} aria-label="The Kecleon Chamber, portada">
        <Logo />
        <span>The Kecleon Chamber</span>
      </Link>
      <div className={s.right}>
        <ControlJuego juego={juego} />
        {/* Aquí irá «Pendiente de guardar» (tarea 3). */}
        <BotonTema />
      </div>
    </header>
  )
}
