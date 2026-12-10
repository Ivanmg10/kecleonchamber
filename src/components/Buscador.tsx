"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react"
import { flushSync } from "react-dom"
import { esTeclaDeBusqueda } from "@/lib/atajo-buscador"
import type { Resultado } from "@/lib/buscar"
import { nombreJuego, type ClaveJuego } from "@/lib/juegos"
import { empezarNavegacion } from "@/lib/navegacion"
import { consultaValida, normalizar } from "@/lib/texto"
import Icono from "./Icono"
import { etiquetaResultado, MiniaturaResultado, numeroResultado } from "./ResultadoBusqueda"
import s from "./Buscador.module.css"

type Props = { juego: ClaveJuego; variante: "barra" | "portada" | "pagina"; inicial?: string }
type Datos = { total: number; resultados: Resultado[] }
type Respuesta = { consulta: string; datos: Datos | null }

function Lupa() {
  return (
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="10.5" cy="11.5" r="6.5" /><path d="m20 21-4.8-4.8" />
      <circle cx="11.6" cy="10.4" r="2" fill="currentColor" stroke="none" />
    </svg>
  )
}

function resaltar(nombre: string, consulta: string) {
  const texto = normalizar(nombre)
  const q = normalizar(consulta)
  const inicio = texto.indexOf(q)
  if (!q || inicio < 0 || texto.length !== nombre.length) return nombre
  const fin = inicio + q.length
  return <>{nombre.slice(0, inicio)}<mark>{nombre.slice(inicio, fin)}</mark>{nombre.slice(fin)}</>
}

export default function Buscador(props: Props) {
  const pathname = usePathname()
  const base = `/${props.juego}`
  if (props.variante === "barra" && (pathname === base || pathname === `${base}/buscar`)) return null
  return <CampoBusqueda key={pathname} {...props} />
}

function CampoBusqueda({ juego, variante, inicial = "" }: Props) {
  const router = useRouter()
  const id = useId()
  const zigzagId = `zigzag-${id}`
  const formulario = useRef<HTMLFormElement>(null)
  const campo = useRef<HTMLInputElement>(null)
  const lupa = useRef<HTMLButtonElement>(null)
  const [q, setQ] = useState(inicial)
  const [peticion, setPeticion] = useState<string | null>(null)
  const [respuesta, setRespuesta] = useState<Respuesta | null>(null)
  const [abierto, setAbierto] = useState(false)
  const [superpuesto, setSuperpuesto] = useState(false)
  const [marcada, setMarcada] = useState(-1)
  const barra = variante === "barra"
  const destino = `/${juego}/buscar`
  const listaId = `${id}-resultados`
  const cargando = peticion !== null && peticion !== respuesta?.consulta
  const datos = respuesta?.datos
  const error = !cargando && respuesta !== null && datos === null
  const resultados = datos?.resultados ?? []
  const activa = abierto && resultados[marcada] ? `${listaId}-${marcada}` : undefined

  useEffect(() => {
    if (peticion === null) return
    const consulta = peticion
    const controlador = new AbortController()
    const { signal } = controlador
    const espera = window.setTimeout(async () => {
      try {
        const url = `/api/buscar?juego=${juego}&q=${encodeURIComponent(consulta)}`
        const res = await fetch(url, { signal })
        if (!res.ok) throw new Error("No se pudo buscar")
        const datos: Datos = await res.json()
        if (!signal.aborted) {
          setRespuesta({ consulta, datos })
          setMarcada(-1)
        }
      } catch {
        if (!signal.aborted) {
          setRespuesta({ consulta, datos: null })
          setMarcada(-1)
        }
      }
    }, 150)
    return () => {
      window.clearTimeout(espera)
      controlador.abort()
    }
  }, [juego, peticion])

  useEffect(() => {
    const atajo = (e: globalThis.KeyboardEvent) => {
      if (!esTeclaDeBusqueda(e)) return
      const foco = document.activeElement
      if (foco?.closest("input, textarea, select") || (foco instanceof HTMLElement && foco.isContentEditable)) return
      if (document.querySelector('dialog:modal, [role="dialog"][aria-modal="false"]')) return
      if (e.key === "/") e.preventDefault()
      if (lupa.current && getComputedStyle(lupa.current).display !== "none" && !superpuesto) {
        // Muestra el campo antes de que el navegador inserte el carácter.
        flushSync(() => setSuperpuesto(true))
      }
      const input = campo.current
      if (!input) return
      input.focus()
      input.setSelectionRange(input.value.length, input.value.length)
    }
    document.addEventListener("keydown", atajo)
    return () => document.removeEventListener("keydown", atajo)
  }, [superpuesto])

  useEffect(() => {
    if (superpuesto) campo.current?.focus()
  }, [superpuesto])

  useEffect(() => {
    if (!abierto) return
    const fuera = (e: PointerEvent) => {
      if (e.target instanceof Node && !formulario.current?.contains(e.target)) {
        setAbierto(false)
        setMarcada(-1)
      }
    }
    document.addEventListener("pointerdown", fuera)
    return () => document.removeEventListener("pointerdown", fuera)
  }, [abierto])

  useEffect(() => {
    if (activa) document.getElementById(activa)?.scrollIntoView({ block: "nearest" })
  }, [activa])

  function cerrarLista() {
    setAbierto(false)
    setMarcada(-1)
  }

  function cerrarCampo() {
    cerrarLista()
    setSuperpuesto(false)
    lupa.current?.focus()
  }

  function ir(href: string) {
    cerrarLista()
    setSuperpuesto(false)
    if (href !== window.location.pathname + window.location.search) empezarNavegacion()
    router.push(href)
  }

  function cambiarConsulta(valor: string) {
    setQ(valor)
    setMarcada(-1)
    const valida = consultaValida(valor)
    setAbierto(valida)
    setPeticion(valida ? valor.trim() : null)
    if (!valida) setRespuesta(null)
  }

  function teclas(e: KeyboardEvent<HTMLFormElement>) {
    if (e.nativeEvent.isComposing) return
    if (e.key === "Escape") {
      if (abierto || superpuesto) {
        e.preventDefault()
        e.stopPropagation()
        if (abierto) cerrarLista()
        else cerrarCampo()
      }
      return
    }
    if (e.target !== campo.current) return
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!abierto && (e.key !== "ArrowDown" || !consultaValida(q))) return
      e.preventDefault()
      if (!abierto) {
        setAbierto(true)
        setPeticion(q.trim())
      }
      const total = resultados.length
      if (total) {
        setMarcada(e.key === "ArrowDown" ? (marcada + 1) % total : (marcada <= 0 ? total - 1 : marcada - 1))
      }
    } else if (e.key === "Enter" && activa) {
      e.preventDefault()
      ir(resultados[marcada].href)
    }
  }

  return (
    <div className={`${s.buscador} ${s[variante]}`}>
      {barra && (
        <button ref={lupa} className={`${s.boton} ${s.lupa}`} type="button" aria-label="Buscar"
          aria-expanded={superpuesto} aria-controls={id} tabIndex={superpuesto ? -1 : undefined}
          onClick={() => setSuperpuesto(true)}>
          <Lupa />
        </button>
      )}
      <form ref={formulario} id={id} className={superpuesto ? s.superpuesto : undefined}
        role="search" action={destino} method="get" onKeyDown={teclas}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) cerrarLista() }}>
        <label className={s.campo}>
          <Lupa />
          <input ref={campo} type="search" name="q" autoComplete="off" value={q}
            autoFocus={variante === "pagina" && !consultaValida(inicial)}
            aria-label={barra ? "Buscar" : `Buscar en ${nombreJuego(juego)}`}
            role="combobox" aria-expanded={abierto} aria-controls={listaId}
            aria-autocomplete="list" aria-activedescendant={activa}
            onChange={(e) => cambiarConsulta(e.target.value)} />
          {barra && <kbd aria-hidden="true">/</kbd>}
          <span className="zz" aria-hidden="true">
            {variante === "portada" && (
              <svg aria-hidden="true" focusable="false" width="100%" height="10">
                <defs>
                  <pattern id={zigzagId} width="20" height="10" patternUnits="userSpaceOnUse">
                    <path d="M0 7.5 10 2.5 20 7.5" fill="none" strokeWidth="3.1" />
                  </pattern>
                </defs>
                <rect x="-20" width="110%" height="10" fill={`url("#${zigzagId}")`} />
              </svg>
            )}
          </span>
        </label>
        {barra && (
          <button type="button" className={`${s.boton} ${s.cerrar}`} aria-label="Cerrar búsqueda" onClick={cerrarCampo}>
            <Icono nombre="cerrar" />
          </button>
        )}
        <div className={s.panel} hidden={!abierto} aria-busy={cargando}>
          {cargando && <span className={s.carga} aria-hidden="true" />}
          <ul key={q.trim()} className="entra" data-filtrado id={listaId} role="listbox" aria-label="Resultados">
            {resultados.map((resultado, i) => (
              <li key={resultado.href} id={`${listaId}-${i}`} className={s.opcion} role="option"
                aria-selected={i === marcada} onMouseDown={(e) => e.preventDefault()} onClick={() => ir(resultado.href)}>
                <MiniaturaResultado resultado={resultado} tam={40} className={s.miniatura} />
                <span>
                  <span className={s.nombre}>
                    <span>{resaltar(resultado.nombre, q.trim())}</span>
                    {resultado.numero !== undefined && <small>{numeroResultado(resultado.numero)}</small>}
                  </span>
                  <span className={s.resumen}>
                    {resultado.resumen.join(" / ")}{resultado.mas ? ` · + ${resultado.mas} más` : ""}
                  </span>
                </span>
                <span className={s.etiqueta}>{etiquetaResultado(resultado)}</span>
              </li>
            ))}
          </ul>
          {error && <div className="state err" role="alert"><b>No se pudo buscar.</b>Pulsa Intro para abrir la página.</div>}
          {!cargando && datos?.total === 0 && <div className="state"><b>Sin resultados</b>Prueba con otro nombre.</div>}
          {!!datos?.total && (
            <Link className={s.mas} href={`${destino}?q=${encodeURIComponent(q)}`} onNavigate={cerrarLista}>
              {datos.total === 1 ? "Ver el resultado" : `Ver los ${datos.total} resultados`}
              <span aria-hidden="true"><kbd>↑</kbd><kbd>↓</kbd><kbd>Intro</kbd></span>
            </Link>
          )}
        </div>
        <p className="vh" aria-live="polite">
          {abierto && !cargando && datos && (datos.total === 0 ? "Sin resultados" :
            datos.total === 1 ? "1 resultado" : `${datos.total} resultados`)}
        </p>
      </form>
    </div>
  )
}
