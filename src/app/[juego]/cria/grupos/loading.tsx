import { EstadoCarga, Hueso, Rejilla, Titulo } from "@/components/Esqueleto"
import e from "@/components/Esqueleto.module.css"
import comun from "../cria.module.css"
import s from "./grupos.module.css"

export default function CargandoGrupos() {
  return (
    <main className={comun.page}>
      <EstadoCarga>
        <Titulo ancho="min(300px, 100%)" />
        <Hueso ancho={620} className={e.subtitulo} />
        <Rejilla n={8} className={s.egl} forma={e.grupoHuevo} />
      </EstadoCarga>
    </main>
  )
}
