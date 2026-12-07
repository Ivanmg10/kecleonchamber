"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import type { ClaveJuego } from "@/lib/juegos"
import s from "./page.module.css"

type Props = { juego: ClaveJuego; actual: string; movimiento: string; nombres: Record<string, string> }

export const MAX_CADENA = 8

export function useCadena(nombres: Record<string, string>): string[] {
  const cadena = useSearchParams().get("cadena")
  return cadena?.split(",").filter((slug) => /^[a-z0-9-]+$/.test(slug) && Object.hasOwn(nombres, slug))
    .slice(0, MAX_CADENA) ?? []
}

export function rutaDeEtapa(juego: ClaveJuego, pokemon: string, movimiento: string, previos: string[]): string {
  return `/${juego}/cria/${pokemon}/${movimiento}${previos.length ? `?cadena=${previos.join(",")}` : ""}`
}

export default function Cadena({ juego, actual, movimiento, nombres }: Props) {
  const cadena = useCadena(nombres)
  if (!cadena.length) return null
  return (
    <p className={s.cadena}>
      Cadena:
      {cadena.map((slug, i) => (
        <span key={`${slug}-${i}`}>
          <Link href={rutaDeEtapa(juego, slug, movimiento, cadena.slice(0, i))}>{nombres[slug]}</Link>
          <span aria-hidden="true"> ← </span>
        </span>
      ))}
      <span>{actual}</span>
    </p>
  )
}
