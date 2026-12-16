"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import type { ClaveJuego } from "@/lib/juegos"
import Logo from "./Logo"
import LogoNombre from "./LogoNombre"
import s from "./Barra.module.css"

/** Marca de la barra; en la portada no sale porque el logo grande ya está debajo. */
export default function MarcaBarra({ juego }: { juego?: ClaveJuego }) {
  const pathname = usePathname()
  if (juego && pathname === `/${juego}`) return null
  return (
    <Link className={s.brand} href={juego ? `/${juego}` : "/"} aria-label="The Kecleon Chamber, portada">
      <LogoNombre className={s.nombre} />
      <Logo className={s.cabeza} />
    </Link>
  )
}
