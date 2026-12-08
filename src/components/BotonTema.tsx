"use client"

import { useSyncExternalStore } from "react"
import Icono from "./Icono"
import s from "./BotonTema.module.css"

const raiz = () => document.documentElement

function suscribir(aviso: () => void) {
  const observador = new MutationObserver(aviso)
  observador.observe(raiz(), { attributes: true, attributeFilter: ["data-theme"] })
  return () => observador.disconnect()
}

export default function BotonTema() {
  const claro = useSyncExternalStore(
    suscribir,
    () => raiz().dataset.theme === "light",
    () => false,
  )
  function alternar() {
    const tema = claro ? "dark" : "light"
    raiz().dataset.theme = tema
    try {
      localStorage.setItem("kc:tema", tema)
    } catch {}
  }
  return (
    <button
      type="button"
      className={s.ib}
      onClick={alternar}
      aria-label={claro ? "Cambiar a tema oscuro" : "Cambiar a tema claro"}
    >
      <Icono nombre={claro ? "luna" : "sol"} />
    </button>
  )
}
