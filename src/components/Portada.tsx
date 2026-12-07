import Link from "next/link"
import Buscador from "./Buscador"
import Logo from "./Logo"
import Recientes from "./Recientes"
import { SECCIONES } from "@/lib/secciones"
import type { ClaveJuego } from "@/lib/juegos"
import s from "./Portada.module.css"

export default function Portada({ juego }: { juego: ClaveJuego }) {
  const secciones = SECCIONES.filter((seccion) => seccion.juegos(juego))
  return (
    <main className={s.main}>
      <div className={s.door}>
        <Logo className={s.mark} />
        <h1>The Kecleon Chamber</h1>
        <Buscador juego={juego} variante="portada" />
        <Recientes juego={juego} />
        <nav aria-label="Secciones">
          {secciones.map(({ ruta, etiqueta }) => (
            <Link key={ruta} href={`/${juego}/${ruta}`} data-t={etiqueta}>
              {etiqueta}
            </Link>
          ))}
        </nav>
      </div>
    </main>
  )
}
