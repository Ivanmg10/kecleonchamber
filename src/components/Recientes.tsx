"use client"

import { useSyncExternalStore } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { nombreJuego, type ClaveJuego } from "@/lib/juegos"
import { CLAVE_RECIENTES, delJuego, leerRecientes } from "@/lib/recientes"
import Icono from "./Icono"
import Sprite from "./Sprite"
import { useDesplegable } from "./useDesplegable"
import s from "./Recientes.module.css"

function suscribir(actualizar: () => void) {
  window.addEventListener("storage", actualizar)
  window.addEventListener(CLAVE_RECIENTES, actualizar)
  return () => {
    window.removeEventListener("storage", actualizar)
    window.removeEventListener(CLAVE_RECIENTES, actualizar)
  }
}

function leerGuardados() {
  try {
    return window.localStorage.getItem(CLAVE_RECIENTES)
  } catch {
    return null
  }
}

export default function Recientes({ juego }: { juego: ClaveJuego }) {
  const { abierto, caja, boton, cerrar, alternar } = useDesplegable("recent-panel")
  const pathname = usePathname()
  const guardados = useSyncExternalStore(suscribir, leerGuardados, () => null)
  const recientes = delJuego(leerRecientes({ getItem: () => guardados }), juego)
    .filter(({ href }) => href.startsWith(`/${juego}/`))

  const edicion = nombreJuego(juego)

  return (
    <div className={s.recw} ref={caja}>
      <button
        ref={boton}
        type="button"
        className={s.rec}
        aria-controls="recent-panel"
        aria-expanded={abierto}
        aria-label={`Recientes: abiertos hace poco en ${edicion}`}
        onClick={alternar}
      >
        <Icono nombre="reloj" className={s.reloj} />
        <span className={s.texto}>Recientes</span>
        <Icono nombre="chevron" className={s.chevron} />
      </button>
      <div id="recent-panel" className={s.panel} hidden={!abierto}>
        {recientes.length ? (
          <ul className={s.lista} aria-label="Abiertos hace poco">
            {recientes.map(({ href, nombre, icono }) => (
              <li key={href}>
                <Link href={href} aria-current={href === pathname ? "page" : undefined} onClick={cerrar}>
                  {icono === "lugar" ? <Icono nombre="lugar" /> : <Sprite src={icono} alt="" tam={32} />}
                  <span>{nombre}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className={s.vacio}>Aún no has abierto nada en {edicion}</p>
        )}
      </div>
    </div>
  )
}
