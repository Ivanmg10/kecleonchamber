"use client"

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { tieneSesion } from "@/lib/sesionCliente"
import { aplicar, CLAVE_COLA, confirmar, encolar, leerCola } from "@/lib/cola"
import type { ClaveJuego } from "@/lib/juegos"
import { limpiarClavesViejas } from "@/lib/limpieza"
import type { Op, TipoMarca } from "@/lib/ops"

type Modo = "entrar" | "marcar" | "sesion" | "aviso"

interface Marcas {
  conSesion: boolean | null
  panel: Modo | null
  abrirPanel(modo: Modo): void
  cerrarPanel(): void
  entrar(clave: string): Promise<"ok" | "mala" | "sin-clave" | "red">
  salir(forzar: boolean): Promise<"ok" | "aviso" | "red">
  tiene(tipo: TipoMarca, clave: string): boolean
  marcar(tipo: TipoMarca, clave: string, valor: boolean): void
  pendientes: number
  reintentar(): void
}

const Contexto = createContext<Marcas | null>(null)

export function useMarcas(): Marcas {
  const m = useContext(Contexto)
  if (!m) throw new Error("useMarcas se usa dentro de MarcasProvider")
  return m
}

type Base = Record<TipoMarca, string[]>
const VACIA: Base = { captura: [], vencido: [], recogido: [] }
const EVENTO_COLA = "kc:cola"
const POR_ENVIO = 200 // máximo de operaciones que acepta /api/marcas

function guardarCola(cola: ReturnType<typeof leerCola>) {
  try {
    localStorage.setItem(CLAVE_COLA, JSON.stringify(cola))
  } catch {}
  window.dispatchEvent(new Event(EVENTO_COLA))
}

// La cola vive en localStorage; otra pestaña la cambia con el evento `storage` y esta, con EVENTO_COLA.
function suscribirCola(aviso: () => void) {
  window.addEventListener("storage", aviso)
  window.addEventListener(EVENTO_COLA, aviso)
  return () => {
    window.removeEventListener("storage", aviso)
    window.removeEventListener(EVENTO_COLA, aviso)
  }
}
function colaEnBruto() {
  try {
    return localStorage.getItem(CLAVE_COLA) ?? ""
  } catch {
    return ""
  }
}

export function MarcasProvider({ juego, children }: { juego: ClaveJuego; children: React.ReactNode }) {
  const [base, setBase] = useState<Base>(VACIA)
  const [conSesion, setConSesion] = useState<boolean | null>(null)
  const [panel, setPanel] = useState<Modo | null>(null)
  const espera = useRef<Op | null>(null)
  const enviando = useRef<Promise<void> | null>(null)
  const version = useRef(0)
  const sesion = useRef(0)
  const lectura = useRef(0)

  const bruto = useSyncExternalStore(suscribirCola, colaEnBruto, () => "")
  const cola = useMemo(() => leerCola({ getItem: () => bruto || null }), [bruto])
  const marcas = useMemo(() => conSesion ? aplicar(base, cola, juego) : aplicar(VACIA, [], juego), [base, cola, juego, conSesion])

  const abrirPanel = setPanel
  const cerrarPanel = useCallback(() => {
    espera.current = null
    setPanel(null)
  }, [])

  // Las respuestas de una sesión anterior no pueden repoblar la base.
  const caducar = useCallback(() => {
    sesion.current++
    document.cookie = "kc-con-clave=; Max-Age=0; path=/"
    setConSesion(false)
    setBase(VACIA)
    cerrarPanel()
  }, [cerrarPanel])

  const enviarCola = useCallback(async () => {
    const actual = sesion.current
    try {
      for (let lote = leerCola(localStorage).slice(0, POR_ENVIO); lote.length > 0; lote = leerCola(localStorage).slice(0, POR_ENVIO)) {
        const r = await fetch("/api/marcas", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ops: lote.map(({ juego, tipo, clave, valor }) => ({ juego, tipo, clave, valor })) }),
        })
        if (actual !== sesion.current) return
        if (r.status === 401) return caducar()
        if (r.status !== 204) return
        version.current++
        setBase((b) => {
          const m = aplicar(b, lote, juego)
          return { captura: [...m.captura], vencido: [...m.vencido], recogido: [...m.recogido] }
        })
        guardarCola(confirmar(leerCola(localStorage), lote.map((o) => o.id)))
      }
    } catch {
      // Sin red, la cola se conserva para el siguiente intento.
    }
  }, [juego, caducar])

  const flush = useCallback(async (manual = false) => {
    if (conSesion !== true) {
      if (manual) abrirPanel("entrar")
      return
    }
    const actual = sesion.current
    enviando.current ??= enviarCola().finally(() => { enviando.current = null })
    await enviando.current
    if (manual && actual !== sesion.current) abrirPanel("entrar")
  }, [conSesion, enviarCola, abrirPanel])

  const leer = useCallback(async function leer(intentos = 3): Promise<void> {
    if (conSesion !== true) return
    const actual = sesion.current
    const turno = ++lectura.current
    try {
      await flush()
      if (actual !== sesion.current || turno !== lectura.current) return
      const v = version.current
      const r = await fetch(`/api/marcas?juego=${juego}`, { cache: "no-store" })
      if (actual !== sesion.current) return
      if (r.status === 401) return caducar()
      if (!r.ok) return
      const json: Base = await r.json()
      if (actual !== sesion.current || turno !== lectura.current) return
      if (v !== version.current && intentos > 0) return await leer(intentos - 1)
      setBase(json)
      if (v !== version.current) await flush()
    } catch {
      // Sin red se mantiene la última lectura.
    } finally {
      if (turno === lectura.current) delete document.documentElement.dataset.marcas
    }
  }, [conSesion, flush, juego, caducar])

  const invalidarLectura = useCallback(() => { lectura.current++ }, [])
  useLayoutEffect(() => {
    if (!tieneSesion(document.cookie)) return
    const raiz = document.documentElement
    raiz.dataset.marcas = ""
    return () => {
      invalidarLectura()
      delete raiz.dataset.marcas
    }
  }, [juego, invalidarLectura])

  useEffect(() => {
    try {
      limpiarClavesViejas(localStorage)
    } catch {}
    setConSesion(tieneSesion(document.cookie))
  }, [])

  // Al entrar, leer ya ve la sesión nueva y envía primero la marca en espera.
  useEffect(() => {
    void leer()
    const sincronizar = () => {
      const activa = tieneSesion(document.cookie)
      if (activa === conSesion) return void leer()
      setConSesion(activa)
      if (!activa) {
        sesion.current++
        setBase(VACIA)
        cerrarPanel()
      }
    }
    const alVolver = () => document.visibilityState === "visible" && sincronizar()
    window.addEventListener("online", sincronizar)
    document.addEventListener("visibilitychange", alVolver)
    return () => {
      window.removeEventListener("online", sincronizar)
      document.removeEventListener("visibilitychange", alVolver)
    }
  }, [leer, conSesion, cerrarPanel])

  const hayCola = cola.length > 0
  useEffect(() => {
    if (!hayCola) return
    const t = setInterval(() => void flush(), 30_000)
    return () => clearInterval(t)
  }, [hayCola, flush])

  const valor = useMemo<Marcas>(
    () => ({
      conSesion, panel, abrirPanel, cerrarPanel,
      async entrar(clave) {
        try {
          const r = await fetch("/api/clave", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ clave: clave.trim() }),
          })
          if (r.status !== 204) return r.status === 401 ? "mala" : r.status === 503 ? "sin-clave" : "red"
          if (espera.current) guardarCola(encolar(leerCola(localStorage), espera.current))
          cerrarPanel()
          setConSesion(true)
          return "ok"
        } catch {
          return "red"
        }
      },
      async salir(forzar) {
        if (!forzar && leerCola(localStorage).length) {
          abrirPanel("aviso")
          return "aviso"
        }
        try {
          const r = await fetch("/api/clave", { method: "DELETE" })
          if (r.status !== 204) return "red"
          guardarCola([])
          caducar()
          return "ok"
        } catch {
          return "red"
        }
      },
      tiene: (tipo, clave) => marcas[tipo].has(clave),
      marcar(tipo, clave, v) {
        const op: Op = { juego, tipo, clave, valor: v }
        if (conSesion !== true) {
          espera.current = op
          abrirPanel("marcar")
          return
        }
        guardarCola(encolar(leerCola(localStorage), op))
        void flush()
      },
      pendientes: cola.length,
      reintentar: () => void flush(true),
    }),
    [conSesion, panel, abrirPanel, cerrarPanel, caducar, marcas, cola.length, juego, flush],
  )

  return <Contexto value={valor}>{children}</Contexto>
}
