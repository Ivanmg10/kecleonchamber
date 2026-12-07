"use client"

import Icono from "./Icono"
import PanelJuegos from "./PanelJuegos"
import { useDesplegable } from "./useDesplegable"
import { nombreJuego, PORTADA, type ClaveJuego } from "@/lib/juegos"
import { iconoMenu } from "@/lib/sprites"
import s from "./ControlJuego.module.css"

export default function ControlJuego({ juego }: { juego: ClaveJuego }) {
  const { abierto, caja, boton, cerrar, alternar } = useDesplegable("games-panel")
  const nombre = nombreJuego(juego)

  return (
    <div className={s.genw} ref={caja}>
      <button
        ref={boton}
        type="button"
        className={s.gen}
        aria-controls="games-panel"
        aria-expanded={abierto}
        aria-label={`Juego: ${nombre}. Cambiar de juego`}
        onClick={alternar}
      >
        <img className={`px ${s.icono}`} src={iconoMenu(PORTADA[juego], juego)} alt="" width={32} height={32} />
        <span className={s.gname}>{nombre}</span>
        <Icono nombre="chevron" className={s.chevron} />
      </button>
      <PanelJuegos juego={juego} abierto={abierto} onElegir={cerrar} />
    </div>
  )
}
