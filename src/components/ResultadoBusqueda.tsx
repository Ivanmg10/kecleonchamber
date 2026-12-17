import type { CSSProperties } from "react"
import type { Resultado } from "@/lib/buscar"
import { TIPOS } from "@/lib/nombres"
import ChipTipo from "./ChipTipo"
import s from "./ResultadoBusqueda.module.css"
import Icono from "./Icono"
import Sprite from "./Sprite"

const ETIQUETAS = {
  pokemon: "Pokémon",
  lugar: "Lugar",
  objeto: "Objeto",
  mt: "MT",
  movimiento: "Movimiento",
  evento: "Evento",
  oscuro: "Oscuro",
}

export function etiquetaResultado({ tipo, nombre }: Resultado) {
  return tipo === "mt" && nombre.startsWith("MO") ? "MO" : ETIQUETAS[tipo]
}

export function numeroResultado(numero: number) {
  return `#${String(numero).padStart(3, "0")}`
}

export function ResumenResultado({ resultado }: { resultado: Resultado }) {
  return (
    <>
      {resultado.tipoMov && <span className={s.tipo}><ChipTipo tipo={resultado.tipoMov} plano /></span>}
      {resultado.resumen.join(" / ")}
    </>
  )
}

export function MiniaturaResultado({ resultado, tam, className }: {
  resultado: Resultado
  tam: number
  className: string
}) {
  const { tipo, tipoMov, imagen, respaldo } = resultado
  return (
    <span className={className} aria-hidden="true">
      {tipo === "movimiento" && tipoMov
        ? <span className={s.disco} style={{ "--t": TIPOS[tipoMov].color } as CSSProperties} />
        : imagen
          ? <Sprite src={imagen} respaldo={respaldo} silueta={tipo === "objeto" ? "objeto" : undefined} alt="" tam={tam} />
          : tipo !== "pokemon" && tipo !== "oscuro" && <Icono nombre={tipo} />}
    </span>
  )
}
