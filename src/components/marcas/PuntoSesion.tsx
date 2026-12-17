"use client"

import { useEffect, useRef, useState } from "react"
import { textoAviso } from "@/lib/sesionCliente"
import { useDesplegable } from "../useDesplegable"
import { useMarcas } from "./MarcasProvider"
import s from "./PuntoSesion.module.css"

export default function PuntoSesion() {
  const { conSesion, panel, abrirPanel, cerrarPanel } = useMarcas()
  const { abierto, caja, boton, alternar } = useDesplegable("sesion-panel", {
    abierto: panel !== null,
    fijar: v => v ? abrirPanel(conSesion ? "sesion" : "entrar") : cerrarPanel(),
  })
  const nombre = conSesion ? "Sesión iniciada" : "Iniciar sesión"
  const dialogo = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (panel) dialogo.current?.querySelector<HTMLElement>("input, button")?.focus()
  }, [panel])

  return (
    <div className={s.ses} ref={caja}>
      <button ref={boton} type="button" className={s.b} aria-label={nombre} title={nombre}
        aria-expanded={abierto} aria-haspopup="dialog" aria-controls="sesion-panel"
        onClick={alternar} data-estado={conSesion === null ? "?" : conSesion ? "on" : "off"}>
        <i aria-hidden="true" />
      </button>
      <div ref={dialogo} id="sesion-panel" role="dialog" aria-labelledby="sesion-titulo"
        className={s.p} hidden={!abierto} inert={!abierto}>
        {panel && <Contenido key={panel} modo={panel} alTerminar={() => boton.current?.focus()} />}
      </div>
    </div>
  )
}

const errores = {
  mala: "Esa clave no es correcta.",
  "sin-clave": "La clave no está configurada en el servidor.",
  red: "No se ha podido comprobar la clave.",
  salida: "No se ha podido cerrar la sesión.",
}

function Contenido({ modo, alTerminar }: { modo: NonNullable<ReturnType<typeof useMarcas>["panel"]>; alTerminar: () => void }) {
  const { entrar, salir, pendientes, abrirPanel } = useMarcas()
  const [error, setError] = useState<keyof typeof errores | null>(null)
  const [enviando, setEnviando] = useState(false)
  const campo = useRef<HTMLInputElement>(null)
  const marcar = modo === "marcar"
  const aviso = modo === "aviso"
  const formulario = marcar || modo === "entrar"
  const ocupado = { disabled: enviando, "aria-busy": enviando || undefined }

  async function enviar(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    if (enviando) return
    setEnviando(true)
    const resultado = await entrar(campo.current?.value ?? "")
    setEnviando(false)
    if (resultado === "ok") return alTerminar()
    setError(resultado)
    campo.current?.select()
  }

  async function cerrarSesion() {
    setEnviando(true)
    const resultado = await salir(aviso)
    setEnviando(false)
    if (resultado === "red") setError("salida")
    else if (resultado === "ok") alTerminar()
  }

  return (
    <>
      <h2 id="sesion-titulo">
        <i aria-hidden="true" />
        {marcar ? "Escribe tu clave para guardar" : formulario ? "Iniciar sesión" : "Sesión iniciada"}
      </h2>
      {formulario ? (
        <>
          <p>{marcar ? "Se recuerda en este dispositivo." : "Tus marcas se guardan y se ven en todos tus dispositivos. Se recuerda en este dispositivo."}</p>
          <form onSubmit={enviar}>
            <input ref={campo} type="password" aria-label="Clave" autoComplete="current-password"
              aria-invalid={error === "mala" || undefined} aria-describedby={error ? "sesion-error" : undefined} />
            <button type="submit" className={s.principal} {...ocupado}>{marcar ? "Guardar" : "Entrar"}</button>
          </form>
        </>
      ) : (
        <>
          {aviso ? <p className={s.av}>{textoAviso(pendientes)}</p> : <p>Tus marcas se guardan en el servidor y se ven en todos tus dispositivos.</p>}
          <div className={s.acc}>
            {aviso && <button type="button" className={s.principal} disabled={enviando} onClick={() => abrirPanel("sesion")}>Cancelar</button>}
            <button type="button" className={s.sec} onClick={cerrarSesion} {...ocupado}>
              {aviso ? "Cerrar sesión igualmente" : "Cerrar sesión"}
            </button>
          </div>
        </>
      )}
      {error && <p id="sesion-error" className={s.err} role="alert">{errores[error]}</p>}
    </>
  )
}
