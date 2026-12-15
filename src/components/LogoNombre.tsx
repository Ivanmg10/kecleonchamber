import { LOGO_CABEZA_D, LOGO_NOMBRE_D, LOGO_VIEWBOX } from "./logoTrazos"
import s from "./LogoNombre.module.css"

type Props = { className?: string; etiqueta?: string }

/** Logo con nombre: cabeza en `currentColor` (--ed del contenedor), letras en --ink. */
export default function LogoNombre({ className, etiqueta }: Props) {
  return (
    <svg
      className={className}
      viewBox={LOGO_VIEWBOX}
      {...(etiqueta ? { role: "img", "aria-label": etiqueta } : { "aria-hidden": true })}
    >
      <path fill="currentColor" d={LOGO_CABEZA_D} />
      <path className={s.nombre} fillRule="evenodd" d={LOGO_NOMBRE_D} />
    </svg>
  )
}
