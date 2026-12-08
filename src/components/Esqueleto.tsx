import type { CSSProperties, ReactNode } from "react"
import s from "./Esqueleto.module.css"

export function EstadoCarga({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div>
      <span role="status" className="vh">Cargando…</span>
      <div className={className} aria-busy="true">{children}</div>
    </div>
  )
}

export function Hueso({ ancho, alto, className }: { ancho?: number | string; alto?: number; className?: string }) {
  return (
    <span aria-hidden="true" className={className ? `${s.hueso} ${className}` : s.hueso}
      style={{ "--ancho-hueso": ancho === undefined || typeof ancho === "string" ? ancho : `${ancho}px`,
        "--alto-hueso": alto === undefined ? undefined : `${alto}px` } as CSSProperties} />
  )
}

export function Titulo({ ancho, className }: { ancho: string; className?: string }) {
  return <Hueso ancho={ancho} className={className ? `${s.titulo} ${className}` : s.titulo} />
}

export function Rejilla({ n, className, forma }: { n: number; className: string; forma: string }) {
  return (
    <div className={className} aria-hidden="true">
      {Array.from({ length: n }, (_, i) => <Hueso key={i} className={forma} />)}
    </div>
  )
}

export function Filas({ n, forma = s.fila }: { n: number; forma?: string }) {
  return <Rejilla n={n} className={s.filas} forma={forma} />
}
