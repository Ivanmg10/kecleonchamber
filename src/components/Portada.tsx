import Link from "next/link"
import Buscador from "./Buscador"
import LogoNombre from "./LogoNombre"
import { SECCIONES } from "@/lib/secciones"
import type { ClaveJuego } from "@/lib/juegos"
import s from "./Portada.module.css"

export default function Portada({ juego }: { juego: ClaveJuego }) {
  const secciones = SECCIONES.filter((seccion) => seccion.juegos(juego))
  return (
    <main className={s.main}>
      <div className={s.door}>
        <h1><LogoNombre className={s.logo} etiqueta="The Kecleon Chamber" /></h1>
        <Buscador juego={juego} variante="portada" />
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
