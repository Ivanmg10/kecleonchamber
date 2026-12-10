"use client"

import { useId, useState } from "react"
import { useRouter } from "next/navigation"
import { nombreJuego, type ClaveJuego } from "@/lib/juegos"
import { empezarNavegacion } from "@/lib/navegacion"
import { normalizar } from "@/lib/texto"
import s from "./cria.module.css"

type Props = {
  juego: ClaveJuego
  opciones: readonly { slug: string; nombre: string }[]
  placeholder?: string
}

export default function ElegirPokemon({ juego, opciones, placeholder = "Busca un Pokémon" }: Props) {
  const id = useId()
  const router = useRouter()
  const [texto, escribir] = useState("")
  const [error, mostrarError] = useState(false)

  function navegar(valor: string) {
    const nombre = normalizar(valor.trim())
    const opcion = opciones.find((p) => normalizar(p.nombre) === nombre)
    if (!opcion) return false
    escribir("")
    empezarNavegacion()
    router.push(`/${juego}/cria/${opcion.slug}`)
    return true
  }

  return (
    <form className={s.elegir} onSubmit={(e) => {
      e.preventDefault()
      mostrarError(!navegar(texto))
    }}>
      <label className={s.q}>
        <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="10.5" cy="11.5" r="6.5" /><path d="m20 21-4.8-4.8" />
          <circle cx="11.6" cy="10.4" r="2" fill="currentColor" stroke="none" />
        </svg>
        <input type="search" list={id} placeholder={placeholder} aria-label="Pokémon que quieres criar"
          value={texto} onChange={(e) => {
            const valor = e.target.value
            mostrarError(false)
            const componiendo = "isComposing" in e.nativeEvent && e.nativeEvent.isComposing
            if (!componiendo && navegar(valor)) return
            escribir(valor)
          }} />
        <span className="zz" aria-hidden="true" />
      </label>
      <datalist id={id}>{opciones.map(({ slug, nombre }) => <option key={slug} value={nombre} />)}</datalist>
      {error && <p className={s.error} role="status">No hay ningún Pokémon con ese nombre que tenga movimientos huevo en {nombreJuego(juego)}.</p>}
    </form>
  )
}
