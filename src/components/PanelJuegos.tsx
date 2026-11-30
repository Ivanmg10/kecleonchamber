"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useDisponibles } from "./Disponible"
import { gruposPanel, nombreJuego, PORTADA, type ClaveJuego } from "@/lib/juegos"
import { rutaEnJuego } from "@/lib/rutas"
import { iconoPanel } from "@/lib/sprites"
import s from "./PanelJuegos.module.css"

type Props = { juego: ClaveJuego; abierto: boolean; onElegir: () => void }

export default function PanelJuegos({ juego, abierto, onElegir }: Props) {
  const pathname = usePathname()
  const disponibles = useDisponibles()
  return (
    <ul id="games-panel" className={s.menu} aria-label="Juegos" hidden={!abierto}>
      {gruposPanel().map((g) => (
        <li
          key={g.etiqueta}
          className={s.gg}
          role="group"
          aria-label={g.etiqueta === "Orre" ? "Orre" : `Generación ${g.etiqueta}`}
        >
          <span className={s.gn} aria-hidden="true">
            {g.etiqueta}
          </span>
          <span className={s.gl2}>
            {g.juegos.map((k) => {
              const contenido = (
                <>
                  <img src={iconoPanel(PORTADA[k])} alt="" width={40} height={30} />
                  <span>{nombreJuego(k)}</span>
                </>
              )
              if (disponibles && !disponibles.includes(k)) {
                return (
                  <span key={k} className={`${s.juego} ${s.apagado}`} aria-disabled="true" title="No aplica en esta página">
                    {contenido}
                  </span>
                )
              }
              return (
                <Link
                  key={k}
                  className={`${s.juego} ${s.enlace}`}
                  href={rutaEnJuego(pathname, k)}
                  prefetch={false}
                  aria-current={k === juego ? "true" : undefined}
                  onClick={onElegir}
                >
                  {contenido}
                </Link>
              )
            })}
          </span>
        </li>
      ))}
    </ul>
  )
}
