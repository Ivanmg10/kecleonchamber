import Link from "next/link"
import Logo from "./Logo"
import Recientes from "./Recientes"
import { SECCIONES } from "@/lib/secciones"
import type { ClaveJuego } from "@/lib/juegos"
import s from "./Portada.module.css"

/** La puerta: marca, título y, cuando hay páginas construidas, la navegación por secciones. */
export default function Portada({ juego }: { juego: ClaveJuego }) {
  return (
    <main className={s.main}>
      <div className={s.door}>
        <Logo className={s.mark} />
        <h1>The Kecleon Chamber</h1>
        <Recientes juego={juego} />
        {SECCIONES.length > 0 && (
          <nav aria-label="Secciones">
            {SECCIONES.map((x) => (
              <Link key={x.ruta} href={`/${juego}/${x.ruta}`} data-t={x.etiqueta}>
                {x.etiqueta}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </main>
  )
}
