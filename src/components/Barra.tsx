import Link from "next/link"
import BotonTema from "./BotonTema"
import Buscador from "./Buscador"
import ControlJuego from "./ControlJuego"
import Logo from "./Logo"
import LogoNombre from "./LogoNombre"
import Pendiente from "./marcas/Pendiente"
import Recientes from "./Recientes"
import type { ClaveJuego } from "@/lib/juegos"
import s from "./Barra.module.css"

/** Sin `juego` (la 404 de una ruta que no es de ningún juego) no hay control de juego. */
export default function Barra({ juego }: { juego?: ClaveJuego }) {
  return (
    <header className={s.top}>
      <Link className={s.brand} href={juego ? `/${juego}` : "/"} aria-label="The Kecleon Chamber, portada">
        <LogoNombre className={s.nombre} />
        <Logo className={s.cabeza} />
      </Link>
      {juego && <Recientes juego={juego} />}
      {juego && <Buscador juego={juego} variante="barra" />}
      <div className={s.right}>
        {juego && <ControlJuego juego={juego} />}
        {juego && <Pendiente />}
        <BotonTema />
      </div>
    </header>
  )
}
