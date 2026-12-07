import { useEffect, useId, useRef, useState } from "react"
import Icono from "../Icono"
import s from "./PanelClave.module.css"

type Props = { onAceptar: () => void; onCerrar: () => void }

export default function PanelClave({ onAceptar, onCerrar }: Props) {
  const titulo = useId()
  const aviso = useId()
  const campo = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  // Al abrir, el foco va al campo; al cerrar, vuelve a quien abrió el panel.
  useEffect(() => {
    const quienAbrio = document.activeElement instanceof HTMLElement ? document.activeElement : null
    campo.current?.focus()
    return () => quienAbrio?.focus()
  }, [])

  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => e.key === "Escape" && onCerrar()
    document.addEventListener("keydown", alTeclear)
    return () => document.removeEventListener("keydown", alTeclear)
  }, [onCerrar])

  async function enviar(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    if (enviando) return
    setEnviando(true)
    try {
      const r = await fetch("/api/clave", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clave: campo.current?.value.trim() ?? "" }),
      })
      if (r.status === 204) return onAceptar()
      setError(r.status === 503 ? "La clave no está configurada en el servidor." : r.status === 401 ? "Esa clave no es correcta." : "No se ha podido comprobar la clave.")
      campo.current?.select()
    } catch {
      setError("No se ha podido comprobar la clave.")
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className={s.keyp} role="dialog" aria-modal="false" aria-labelledby={titulo}>
      <button type="button" className={s.x} aria-label="Cerrar" onClick={onCerrar}>
        <Icono nombre="cerrar" />
      </button>
      <h2 id={titulo}>Escribe tu clave para guardar</h2>
      <p>Se recuerda en este dispositivo.</p>
      <form onSubmit={enviar}>
        <input
          ref={campo}
          type="password"
          aria-label="Clave"
          autoComplete="current-password"
          aria-invalid={error ? "true" : undefined}
          aria-describedby={error ? aviso : undefined}
        />
        <button type="submit" disabled={enviando}>
          Guardar
        </button>
      </form>
      {error && (
        <p id={aviso} className={s.err} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
