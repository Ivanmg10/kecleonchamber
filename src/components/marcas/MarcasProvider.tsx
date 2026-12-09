"use client"

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import PanelClave from "./PanelClave"
import { aplicar, CLAVE_COLA, confirmar, encolar, leerCola } from "@/lib/cola"
import type { ClaveJuego } from "@/lib/juegos"
import { limpiarClavesViejas } from "@/lib/limpieza"
import type { Op, TipoMarca } from "@/lib/ops"

interface Marcas {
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

const tieneClave = () => document.cookie.split("; ").some((c) => c.startsWith("kc-con-clave="))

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
  const [panel, setPanel] = useState(false)
  const espera = useRef<Op | null>(null)
  const enviando = useRef(false)

  const bruto = useSyncExternalStore(suscribirCola, colaEnBruto, () => "")
  const cola = useMemo(() => leerCola({ getItem: () => bruto || null }), [bruto])
  const marcas = useMemo(() => aplicar(base, cola, juego), [base, cola, juego])

  const flush = useCallback(async (manual = false) => {
    if (enviando.current || leerCola(localStorage).length === 0) return
    if (!tieneClave()) {
      if (manual) setPanel(true)
      return
    }
    enviando.current = true
    try {
      for (let lote = leerCola(localStorage).slice(0, POR_ENVIO); lote.length > 0; lote = leerCola(localStorage).slice(0, POR_ENVIO)) {
        const r = await fetch("/api/marcas", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ops: lote.map(({ juego, tipo, clave, valor }) => ({ juego, tipo, clave, valor })) }),
        })
        if (r.status === 401) {
          setPanel(true)
          return
        }
        if (r.status !== 204) return
        // Primero lo enviado pasa a la base y después sale de la cola, para que la casilla no parpadee.
        setBase((b) => {
          const m = aplicar(b, lote, juego)
          return { captura: [...m.captura], vencido: [...m.vencido], recogido: [...m.recogido] }
        })
        guardarCola(confirmar(leerCola(localStorage), lote.map((o) => o.id)))
      }
    } catch {
      // Sin red: la cola se queda y se reintenta.
    } finally {
      enviando.current = false
    }
  }, [juego])

  const aplicarYEnviar = useCallback((op: Op) => {
    guardarCola(encolar(leerCola(localStorage), op))
    void flush()
  }, [flush])

  // Con clave, la página espera a las capturas antes de salir (src/lib/esperaPagina.ts): `data-marcas` mientras se piden.
  // En el commit, para que la espera de una navegación lo vea ya en su primer fotograma.
  useLayoutEffect(() => {
    if (!tieneClave()) return
    const raiz = document.documentElement
    raiz.dataset.marcas = ""
    return () => {
      delete raiz.dataset.marcas
    }
  }, [juego])

  // Al montar: limpieza de lo viejo y, con clave, lo que hay en el servidor.
  useEffect(() => {
    try {
      limpiarClavesViejas(localStorage)
    } catch {}
    if (!tieneClave()) return
    let vivo = true
    fetch(`/api/marcas?juego=${juego}`)
      .then((r) => (r.ok ? (r.json() as Promise<Base>) : null))
      .then((b) => {
        if (vivo && b) setBase(b)
      })
      .catch(() => {})
      .finally(() => {
        if (vivo) delete document.documentElement.dataset.marcas
        void flush()
      })
    return () => {
      vivo = false
    }
  }, [juego, flush])

  // Reintentos: al volver la red, al volver a la pestaña y cada 30 s mientras haya algo en la cola.
  useEffect(() => {
    const alVolver = () => document.visibilityState === "visible" && void flush()
    const alConectar = () => void flush()
    window.addEventListener("online", alConectar)
    document.addEventListener("visibilitychange", alVolver)
    return () => {
      window.removeEventListener("online", alConectar)
      document.removeEventListener("visibilitychange", alVolver)
    }
  }, [flush])
  const hayCola = cola.length > 0
  useEffect(() => {
    if (!hayCola) return
    const t = setInterval(() => void flush(), 30_000)
    return () => clearInterval(t)
  }, [hayCola, flush])

  const valor = useMemo<Marcas>(
    () => ({
      tiene: (tipo, clave) => marcas[tipo].has(clave),
      marcar(tipo, clave, v) {
        const op: Op = { juego, tipo, clave, valor: v }
        if (!tieneClave()) {
          espera.current = op
          setPanel(true)
          return
        }
        aplicarYEnviar(op)
      },
      pendientes: cola.length,
      reintentar: () => void flush(true),
    }),
    [marcas, cola.length, juego, aplicarYEnviar, flush],
  )

  return (
    <Contexto value={valor}>
      {children}
      {panel && (
        <PanelClave
          onCerrar={() => {
            espera.current = null
            setPanel(false)
          }}
          onAceptar={() => {
            const op = espera.current
            espera.current = null
            setPanel(false)
            if (op) aplicarYEnviar(op)
            else void flush()
          }}
        />
      )}
    </Contexto>
  )
}
