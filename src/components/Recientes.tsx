"use client"

import { useId, useSyncExternalStore } from "react"
import Link from "next/link"
import type { ClaveJuego } from "@/lib/juegos"
import { CLAVE_RECIENTES, delJuego, leerRecientes } from "@/lib/recientes"
import Icono from "./Icono"
import Sprite from "./Sprite"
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
  const id = useId()
  const guardados = useSyncExternalStore(suscribir, leerGuardados, () => null)
  const recientes = delJuego(leerRecientes({ getItem: () => guardados }), juego)
    .filter(({ href }) => href.startsWith(`/${juego}/`))

  if (!recientes.length) return null

  return (
    <div className={s.recent}>
      <p className={s.rotulo} id={id}>Abiertos hace poco</p>
      <ul className={s.lista} aria-labelledby={id} role="list">
        {recientes.map(({ href, nombre, icono }) => (
          <li key={href}>
            <Link href={href}>
              {icono === "lugar" ? <Icono nombre="lugar" /> : <Sprite src={icono} alt="" tam={32} />}
              <b>{nombre}</b>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
