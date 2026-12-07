"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Icono from "./Icono"
import PanelJuegos from "./PanelJuegos"
import { nombreJuego, PORTADA, type ClaveJuego } from "@/lib/juegos"
import { iconoMenu } from "@/lib/sprites"
import s from "./ControlJuego.module.css"

export default function ControlJuego({ juego }: { juego: ClaveJuego }) {
  const [abierto, setAbierto] = useState(false)
  const caja = useRef<HTMLDivElement>(null)
  const boton = useRef<HTMLButtonElement>(null)
  const nombre = nombreJuego(juego)

  const cerrar = useCallback(() => {
    // Si el foco estaba dentro del panel, vuelve al botón.
    const panel = document.getElementById("games-panel")
    if (panel?.contains(document.activeElement)) boton.current?.focus()
    setAbierto(false)
  }, [])

  useEffect(() => {
    if (!abierto) return
    const alTeclear = (e: KeyboardEvent) => e.key === "Escape" && cerrar()
    const alPulsar = (e: MouseEvent) => {
      if (!caja.current?.contains(e.target as Node)) cerrar()
    }
    document.addEventListener("keydown", alTeclear)
    document.addEventListener("click", alPulsar)
    return () => {
      document.removeEventListener("keydown", alTeclear)
      document.removeEventListener("click", alPulsar)
    }
  }, [abierto, cerrar])

  return (
    <div className={s.genw} ref={caja}>
      <button
        ref={boton}
        type="button"
        className={s.gen}
        aria-controls="games-panel"
        aria-expanded={abierto}
        aria-label={`Juego: ${nombre}. Cambiar de juego`}
        onClick={() => (abierto ? cerrar() : setAbierto(true))}
      >
        <img className={`px ${s.icono}`} src={iconoMenu(PORTADA[juego], juego)} alt="" width={32} height={32} />
        <span className={s.gname}>{nombre}</span>
        <Icono nombre="chevron" className={s.chevron} />
      </button>
      <PanelJuegos juego={juego} abierto={abierto} onElegir={cerrar} />
    </div>
  )
}
