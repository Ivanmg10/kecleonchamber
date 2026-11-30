"use client"

import { useEffect, useRef, useSyncExternalStore } from "react"
import { useMarcas } from "./MarcasProvider"
import s from "./Pendiente.module.css"

function suscribir(aviso: () => void) {
  window.addEventListener("online", aviso)
  window.addEventListener("offline", aviso)
  return () => {
    window.removeEventListener("online", aviso)
    window.removeEventListener("offline", aviso)
  }
}

/** «Pendiente de guardar»: solo se ve si hay marcas en la cola. */
export default function Pendiente() {
  const { pendientes, reintentar } = useMarcas()
  const sinConexion = useSyncExternalStore(suscribir, () => navigator.onLine === false, () => false)
  const boton = useRef<HTMLButtonElement>(null)

  // Si desaparece con el foco dentro, el navegador lo suelta al ocultarlo: el foco pasa a la marca de la barra.
  // Se escucha el evento nativo porque React no entrega el foco perdido en pleno cambio del DOM.
  useEffect(() => {
    const b = boton.current
    const alPerderFoco = () => b?.hidden && b.closest("header")?.querySelector("a")?.focus()
    b?.addEventListener("focusout", alPerderFoco)
    return () => b?.removeEventListener("focusout", alPerderFoco)
  }, [])

  const marcas = pendientes === 1 ? "marca pendiente" : "marcas pendientes"
  return (
    <button
      ref={boton}
      type="button"
      className={s.pend}
      hidden={pendientes === 0}
      aria-label={`${pendientes} ${marcas} de guardar. ${sinConexion ? "Sin conexión" : "Reintentar ahora"}`}
      aria-disabled={sinConexion ? "true" : undefined}
      onClick={() => !sinConexion && reintentar()}
    >
      <i />
      <span className={s.pl}>Pendiente de guardar</span>
      <b>{pendientes}</b>
    </button>
  )
}
