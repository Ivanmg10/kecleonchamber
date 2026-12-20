"use client"

import { memo, useEffect, useMemo, useRef, useState, useSyncExternalStore, type MouseEvent, type PointerEvent } from "react"
import Facetas from "@/components/Facetas"
import Sprite from "@/components/Sprite"
import { useMarcas } from "@/components/marcas/MarcasProvider"
import { filtrar, type FilaCaptura } from "@/lib/capturas"
import { nombreJuego, type ClaveJuego } from "@/lib/juegos"
import { numero3 } from "@/lib/nombres"
import { spriteGenerico, spriteJuego } from "@/lib/sprites"
import s from "./Capturas.module.css"

type Props = { juego: ClaveJuego; region: string | null; nacional: FilaCaptura[]; regional: FilaCaptura[] | null }
type Arrastre = { id: number; marcar: boolean; primera: string; visitadas: Set<string> }
const MOSTRAR = [["todos", "Todos"], ["capturados", "Capturados"], ["faltan", "Faltan"]] as const
const hayClave = () => document.cookie.split("; ").some((c) => c.startsWith("kc-con-clave="))
const sinClave = () => false
// El proveedor actualiza su contexto al aceptar la clave y encolar la primera marca.
const sinSuscripcion = () => () => {}

const CasillaCaptura = memo(function CasillaCaptura({ fila, juego, capturado, recien }: {
  fila: FilaCaptura; juego: ClaveJuego; capturado: boolean; recien: boolean
}) {
  return (
    <button type="button" className={s.cell} data-captura={fila.nacional} aria-pressed={capturado}
      data-recien={(recien && capturado) || undefined} aria-label={`${fila.nombre}, número ${fila.numero}`} title={fila.nombre}>
      <Sprite src={spriteJuego(fila.sprite, juego)} respaldo={spriteGenerico(fila.sprite)} alt="" tam={64} className={s.sprite} />
      <span>{numero3(fila.numero)}</span>
    </button>
  )
})

function casillaEn(elemento: EventTarget | null, rejilla: HTMLDivElement | null) {
  const casilla = elemento instanceof Element ? elemento.closest<HTMLButtonElement>("button[data-captura]") : null
  return casilla && rejilla?.contains(casilla) ? casilla : null
}

export default function Capturas({ juego, region, nacional, regional }: Props) {
  const { tiene, marcar, pendientes } = useMarcas()
  const conClave = useSyncExternalStore(sinSuscripcion, hayClave, sinClave)
  const [dex, elegirDex] = useState<"regional" | "nacional">(regional ? "regional" : "nacional")
  const [mostrar, elegirMostrar] = useState<(typeof MOSTRAR)[number][0]>("todos")
  const [consulta, buscar] = useState("")
  const [filtrado, setFiltrado] = useState(false)
  const [editado, editar] = useState(false)
  const [recien, setRecien] = useState<string | null>(null)
  const rejilla = useRef<HTMLDivElement>(null)
  const arrastre = useRef<Arrastre | null>(null)
  const omitirClic = useRef(false)
  const filas = dex === "regional" && regional ? regional : nacional
  const capturas = useMemo(() => new Set(conClave
    ? filas.filter(({ nacional }) => tiene("captura", String(nacional))).map(({ nacional }) => nacional)
    : []), [conClave, filas, tiene])
  const total = capturas.size
  const filtradas = useMemo(() => filtrar(filas, consulta), [filas, consulta])
  const visibles = useMemo(() => mostrar === "todos" ? filtradas : filtradas.filter(
    ({ nacional }) => capturas.has(nacional) === (mostrar === "capturados"),
  ), [capturas, filtradas, mostrar])

  function filtrarDex(valor: typeof dex) {
    if (valor === dex) return
    elegirDex(valor)
    setFiltrado(true)
    setRecien(null)
  }

  function filtrarMarcas(valor: typeof mostrar) {
    if (valor === mostrar) return
    elegirMostrar(valor)
    setFiltrado(true)
    setRecien(null)
  }

  function filtrarConsulta(valor: string) {
    buscar(valor)
    if (valor.trim() !== consulta.trim()) {
      setFiltrado(true)
      setRecien(null)
    }
  }

  function iniciar(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || e.button !== 0) return
    omitirClic.current = false
    if (e.pointerType === "touch" || !hayClave()) return
    const casilla = casillaEn(e.target, rejilla.current)
    const primera = casilla?.dataset.captura
    if (!primera) return
    arrastre.current = { id: e.pointerId, marcar: casilla.getAttribute("aria-pressed") !== "true", primera, visitadas: new Set() }
  }

  useEffect(() => {
    function terminar(e: globalThis.PointerEvent) {
      if (arrastre.current?.id === e.pointerId) arrastre.current = null
    }

    function mover(e: globalThis.PointerEvent) {
      const gesto = arrastre.current
      if (!gesto || gesto.id !== e.pointerId || !(e.buttons & 1)) return
      const casilla = casillaEn(document.elementFromPoint(e.clientX, e.clientY), rejilla.current)
      const clave = casilla?.dataset.captura
      if (!clave || clave === gesto.primera || gesto.visitadas.has(clave) || !hayClave()) return
      if (!omitirClic.current) {
        omitirClic.current = true
        marcar("captura", gesto.primera, gesto.marcar)
        setRecien(gesto.marcar ? gesto.primera : null)
        editar(true)
      }
      gesto.visitadas.add(clave)
      if (tiene("captura", clave) !== gesto.marcar) {
        marcar("captura", clave, gesto.marcar)
        setRecien(gesto.marcar ? clave : null)
      }
    }

    window.addEventListener("pointermove", mover)
    window.addEventListener("pointerup", terminar)
    window.addEventListener("pointercancel", terminar)
    return () => {
      window.removeEventListener("pointermove", mover)
      window.removeEventListener("pointerup", terminar)
      window.removeEventListener("pointercancel", terminar)
    }
  }, [marcar, tiene])

  function pulsar(e: MouseEvent<HTMLDivElement>) {
    if (e.detail > 0 && omitirClic.current) {
      omitirClic.current = false
      return
    }
    const casilla = casillaEn(e.target, rejilla.current)
    const clave = casilla?.dataset.captura
    if (!clave) return
    const capturar = casilla.getAttribute("aria-pressed") !== "true"
    marcar("captura", clave, capturar)
    setRecien(capturar ? clave : null)
    editar(true)
  }

  return (
    <main className={s.page}>
      <section className={s["trk-head"]} aria-labelledby="titulo-capturas">
        <div>
          <h1 id="titulo-capturas">Capturas en {nombreJuego(juego)}</h1>
          <p className={s.sub}>{dex === "regional" ? `Pokédex de ${region}` : "Pokédex nacional"}</p>
        </div>
        <p className={s["trk-n"]} aria-live="polite" aria-atomic="true"><span key={total} className="entra-uno">{total}</span><small><span className={s.de}>de </span><span className={s.barra}>/</span>{filas.length}</small></p>
        <span className={s["trk-bar"]} aria-hidden="true">
          <i style={{ width: `${filas.length ? total / filas.length * 100 : 0}%` }} />
        </span>
      </section>
      <div className={s["trk-tools"]}>
        <Facetas grupo etiqueta="Pokédex" className={s.grupo}>
          {regional && <button type="button" aria-pressed={dex === "regional"} onClick={() => filtrarDex("regional")}>Regional ({region})</button>}
          <button type="button" aria-pressed={dex === "nacional"} onClick={() => filtrarDex("nacional")}>Nacional</button>
        </Facetas>
        <Facetas grupo etiqueta="Mostrar" className={s.grupo}>
          {MOSTRAR.map(([valor, texto]) => (
            <button type="button" key={valor} aria-pressed={mostrar === valor} onClick={() => filtrarMarcas(valor)}>{texto}</button>
          ))}
        </Facetas>
        {editado && conClave && pendientes === 0 && <span className={s.saved}><i aria-hidden="true" />Guardado</span>}
        <label className={s.q}>
          <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="10.5" cy="11.5" r="6.5" /><path d="m20 21-4.8-4.8" />
            <circle cx="11.6" cy="10.4" r="2" fill="currentColor" stroke="none" />
          </svg>
          <input type="search" placeholder="Filtrar por nombre o número" aria-label="Filtrar capturas"
            value={consulta} onChange={(e) => filtrarConsulta(e.target.value)} />
          <span className="zz" aria-hidden="true" />
        </label>
      </div>
      <div className={`${s.cells} entra`} data-marca="" key={`${dex}:${mostrar}:${consulta.trim()}`} data-filtrado={filtrado || undefined}
        ref={rejilla} onPointerDown={iniciar} onClick={pulsar} onDragStart={(e) => e.preventDefault()}>
        {visibles.map((fila) => (
          <CasillaCaptura key={fila.nacional} fila={fila} juego={juego} capturado={capturas.has(fila.nacional)}
            recien={recien === String(fila.nacional)} />
        ))}
      </div>
      <p className={s.hint}>Pulsa para marcar o desmarcar. Arrastra para marcar varios seguidos.</p>
    </main>
  )
}
