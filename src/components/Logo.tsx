import { CABEZA_D, CABEZA_VIEWBOX } from "./logoTrazos"

type Props = { className?: string }

/** Cabeza de Kecleon (marca corta). Toma el color de la edición (`--ed`) con `currentColor`. */
export default function Logo({ className }: Props) {
  return (
    <svg className={className} viewBox={CABEZA_VIEWBOX} aria-hidden="true">
      <path fill="currentColor" d={CABEZA_D} />
    </svg>
  )
}
