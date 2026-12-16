"use client"

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent } from "react"
import type { Gen, Tipo } from "@data/tipos"
import ChipTipo from "@/components/ChipTipo"
import Facetas from "@/components/Facetas"
import Icono from "@/components/Icono"
import Sprite from "@/components/Sprite"
import { useDesplegable } from "@/components/useDesplegable"
import { filtrar } from "@/lib/capturas"
import { nombreJuego, type ClaveJuego } from "@/lib/juegos"
import { numero3, ORDINALES, TIPOS } from "@/lib/nombres"
import type { EntradaPokedex } from "@/lib/pokedex"
import { iconoMenu, spriteGenerico, spriteJuego } from "@/lib/sprites"
import PanelPokemon from "./PanelPokemon"
import s from "./Pokedex.module.css"

type Props = { juego: ClaveJuego; entradas: EntradaPokedex[]; tipos: Tipo[]; region: string | null; gen: Gen }
type Vista = "sprite" | "icono"
const claveVista = "kc:vista-pokedex"
const mediaHoja = "(max-width:700px)"

function suscribirHash(avisar: () => void) {
  window.addEventListener("hashchange", avisar)
  return () => window.removeEventListener("hashchange", avisar)
}

function suscribirHoja(avisar: () => void) {
  const medio = window.matchMedia(mediaHoja)
  medio.addEventListener("change", avisar)
  return () => medio.removeEventListener("change", avisar)
}

function suscribirVista(avisar: () => void) {
  window.addEventListener("storage", avisar)
  window.addEventListener(claveVista, avisar)
  return () => {
    window.removeEventListener("storage", avisar)
    window.removeEventListener(claveVista, avisar)
  }
}

function leerVista(): Vista {
  try {
    return localStorage.getItem(claveVista) === "icono" ? "icono" : "sprite"
  } catch {
    return "sprite"
  }
}

type Representantes = Record<Tipo, number | undefined>

function FiltroTipo({ juego, representantes, tipos, base, tipo, elegir }: {
  juego: ClaveJuego; representantes: Representantes
  tipos: Tipo[]; base: EntradaPokedex[]; tipo: Tipo | null; elegir: (tipo: Tipo | null) => void
}) {
  const id = useId()
  const { caja, boton, abierto, alternar, cerrar } = useDesplegable(id)
  const cuentas = useMemo(() => tipos.map(t => ({
    t, total: base.filter(e => e.tipos.includes(t)).length,
  })), [base, tipos])

  function aplicar(t: Tipo | null) {
    elegir(t)
    cerrar()
    boton.current?.focus()
  }

  return (
    <div ref={caja} className={s.filtro}>
      <button type="button" ref={boton} className={s.selector} onClick={alternar}
        aria-expanded={abierto} aria-controls={id}
        aria-label={tipo ? `Filtrar por tipo: ${TIPOS[tipo].nombre}` : "Filtrar por tipo"}>
        {tipo ? <ChipTipo tipo={tipo} pequeno /> : "Tipo"}
        <Icono nombre="chevron" className={s.chevron} />
      </button>
      <div id={id} className={s.tipos} hidden={!abierto} inert={!abierto}>
        <button type="button" className={s.todos} aria-pressed={tipo === null} onClick={() => aplicar(null)}>
          Todos los tipos <b>{base.length}</b>
        </button>
        {cuentas.map(({ t, total }) => {
          const n = representantes[t]
          return (
            <button type="button" key={t} className={s.tipo} style={{ "--t": TIPOS[t].color } as CSSProperties}
              aria-pressed={tipo === t} disabled={!total} onClick={() => aplicar(t)}>
              {n === undefined ? <span className={s.hueco} /> : <Sprite src={iconoMenu(n, juego)} tam={32} alt="" />}
              <ChipTipo tipo={t} pequeno /><b>{total}</b>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default function Pokedex({ juego, entradas, tipos, region, gen }: Props) {
  const regional = useMemo(() => entradas.flatMap(e => e.regional === null ? [] : [{ ...e, numero: e.regional }])
    .sort((a, b) => a.numero - b.numero), [entradas])
  const nacional = useMemo(() => entradas.map(e => ({ ...e, numero: e.nacional })), [entradas])
  const representantes = useMemo(() => {
    const primeros = {} as Representantes
    for (const entrada of regional.length ? regional : nacional) {
      for (const t of entrada.tipos) primeros[t] ??= entrada.nacional
    }
    return primeros
  }, [regional, nacional])
  const hash = useSyncExternalStore(suscribirHash, () => window.location.hash, () => "")
  const numeroHash = Number(hash.slice(1))
  const entradaHash = /^#\d+$/.test(hash) ? entradas.find(e => e.nacional === numeroHash) : undefined
  const n = entradaHash?.nacional
  const [dexElegido, setDex] = useState<"regional" | "nacional" | null>(null)
  const dex = dexElegido ?? (regional.length && entradaHash?.regional !== null ? "regional" : "nacional")
  const [tipo, setTipo] = useState<Tipo | null>(null)
  const [consulta, setConsulta] = useState("")
  const base = dex === "regional" ? regional : nacional
  const [ultimoHash, setUltimoHash] = useState(hash)
  const [abierto, setAbierto] = useState<number | null>(n ?? null)
  const [enfocado, setEnfocado] = useState<number | null>(n ?? null)
  const [filtrado, setFiltrado] = useState(false)
  const hoja = useSyncExternalStore(suscribirHoja, () => window.matchMedia(mediaHoja).matches, () => false)
  const guardada = useSyncExternalStore(suscribirVista, leerVista, () => "sprite" as const)
  const [temporal, setTemporal] = useState<Vista | null>(null)
  const vista = temporal ?? guardada
  const visibles = useMemo(() => filtrar(tipo ? base.filter(e => e.tipos.includes(tipo)) : base, consulta),
    [base, tipo, consulta])
  const abierta = visibles.find(e => e.nacional === abierto) ?? null
  const foco = visibles.find(e => e.nacional === enfocado) ?? visibles[0]
  const teselaActiva = useRef<HTMLButtonElement>(null)

  if (hash !== ultimoHash) {
    setUltimoHash(hash)
    setAbierto(n ?? null)
    setEnfocado(n ?? null)
    if (n) {
      setDex(null)
      setTipo(null)
      setConsulta("")
    }
  } else if (abierto !== null && !abierta) {
    setAbierto(null)
  }

  useEffect(() => {
    if (n) teselaActiva.current?.scrollIntoView({ block: "center" })
  }, [n])

  useEffect(() => {
    if (abierto === null) return
    const fuera = (e: PointerEvent) => {
      const destino = e.target as Element | null
      if (!destino?.closest("[data-panel-pokedex], [data-teselas]")) setAbierto(null)
    }
    document.addEventListener("pointerdown", fuera)
    return () => document.removeEventListener("pointerdown", fuera)
  }, [abierto])

  function cerrar() {
    setAbierto(null)
    teselaActiva.current?.focus()
  }

  function escapar(evento: KeyboardEvent) {
    if (evento.key === "Escape" && abierta) {
      evento.preventDefault()
      cerrar()
    }
  }

  function navegar(evento: KeyboardEvent<HTMLDivElement>) {
    const rejilla = evento.currentTarget
    escapar(evento)
    const indice = visibles.indexOf(foco)
    let destino: number
    switch (evento.key) {
      case "ArrowLeft": destino = indice - 1; break
      case "ArrowRight": destino = indice + 1; break
      case "ArrowUp":
      case "ArrowDown": {
        const columnas = getComputedStyle(rejilla).gridTemplateColumns.split(" ").length
        destino = indice + (evento.key === "ArrowUp" ? -columnas : columnas)
        break
      }
      case "Home": destino = 0; break
      case "End": destino = visibles.length - 1; break
      default: return
    }
    evento.preventDefault()
    const tesela = rejilla.children[destino]
    if (!(tesela instanceof HTMLButtonElement)) return
    if (abierta) setAbierto(visibles[destino].nacional)
    tesela.focus({ preventScroll: true })
    tesela.scrollIntoView({ block: "nearest" })
  }

  function cambiarVista(valor: Vista) {
    if (valor !== vista) setFiltrado(true)
    try {
      localStorage.setItem(claveVista, valor)
      setTemporal(null)
      window.dispatchEvent(new Event(claveVista))
    } catch {
      setTemporal(valor)
    }
  }

  function elegir(numero: number) {
    setAbierto(numero)
    setEnfocado(numero)
    if (!visibles.some(e => e.nacional === numero)) {
      setFiltrado(true)
      setConsulta("")
      setTipo(null)
      if (!base.some(e => e.nacional === numero)) setDex("nacional")
    }
  }

  return (
    <main className={s.page}>
      <header className={s.cabecera}>
        <div>
          <h1>{dex === "regional" ? `Pokédex de ${region}` : "Pokédex nacional"}</h1>
          <p className={s.sub}>{nombreJuego(juego)} · {base.length} Pokémon</p>
        </div>
        <label className={s.q}>
          <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="10.5" cy="11.5" r="6.5" /><path d="m20 21-4.8-4.8" />
            <circle cx="11.6" cy="10.4" r="2" fill="currentColor" stroke="none" />
          </svg>
          <input type="search" placeholder="Nombre o número" aria-label="Buscar en la Pokédex"
            value={consulta} onChange={e => { setFiltrado(true); setConsulta(e.target.value) }} />
          <span className="zz" aria-hidden="true" />
        </label>
      </header>
      <div className={s.fila}>
        {regional.length > 0 && (
          <Facetas grupo etiqueta="Pokédex">
            <button type="button" aria-pressed={dex === "regional"} onClick={() => { setFiltrado(true); setDex("regional") }}>
              {region} <b>{regional.length}</b>
            </button>
            <button type="button" aria-pressed={dex === "nacional"} onClick={() => { setFiltrado(true); setDex("nacional") }}>
              Nacional <b>{nacional.length}</b>
            </button>
          </Facetas>
        )}
        <div className={s.mandos}>
          <div className={s.vista} role="group" aria-label="Imagen">
            <button type="button" aria-label="Sprite" aria-pressed={vista === "sprite"} onClick={() => cambiarVista("sprite")}>
              <Sprite src={spriteJuego("25", juego)} respaldo={spriteGenerico("25")} tam={24} alt="" /><span>Sprite</span>
            </button>
            <button type="button" aria-label="Icono" aria-pressed={vista === "icono"} onClick={() => cambiarVista("icono")}>
              <Sprite src={iconoMenu(25, juego)} tam={24} alt="" /><span>Icono</span>
            </button>
          </div>
          <span className={s.sep} aria-hidden="true" />
          <FiltroTipo juego={juego} representantes={representantes} base={base} tipos={tipos} tipo={tipo}
            elegir={t => { setFiltrado(true); setTipo(t) }} />
        </div>
      </div>
      {visibles.length ? (
        <div data-teselas className={`${s.teselas} entra`} key={`${dex}:${tipo ?? ""}:${consulta.trim()}:${vista}`}
          data-filtrado={filtrado || undefined} data-vista={vista} role="group" aria-label="Pokémon"
          onKeyDown={navegar}>
          {visibles.map(({ nacional, nombre, numero, sprite, ausente }) => (
            <button type="button" key={nacional} aria-label={`${nombre}, número ${numero}`}
              ref={nacional === abierta?.nacional ? teselaActiva : null} tabIndex={nacional === foco.nacional ? 0 : -1}
              aria-pressed={nacional === abierta?.nacional} className={ausente ? s.ausente : undefined}
              onFocus={() => setEnfocado(nacional)}
              onClick={() => { setEnfocado(nacional); setAbierto(abierto === nacional ? null : nacional) }}>
              {vista === "sprite"
                ? <Sprite src={spriteJuego(sprite, juego)} respaldo={spriteGenerico(sprite)} tam={64} alt="" />
                : <Sprite src={iconoMenu(nacional, juego)} tam={32} alt="" />}
              {numero3(numero)}
            </button>
          ))}
        </div>
      ) : <div className="state" role="status"><b>Sin resultados</b>Ningún Pokémon coincide.</div>}
      <PanelPokemon entrada={abierta} dex={dex} juego={juego} hoja={hoja} elegir={elegir}
        cerrar={cerrar} escapar={escapar} />
      <p className="foot">Datos: WikiDex (CC BY-SA 3.0). Nombres y tipos de la {ORDINALES[gen]} generación. Sprites e iconos: PokeAPI.</p>
    </main>
  )
}
