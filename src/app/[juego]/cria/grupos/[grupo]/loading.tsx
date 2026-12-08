import { EstadoCarga, Hueso, Rejilla, Titulo } from "@/components/Esqueleto"
import e from "@/components/Esqueleto.module.css"
import comun from "../../cria.module.css"
import s from "../grupos.module.css"

export default function CargandoGrupo() {
  return (
    <main className={comun.page}>
      <EstadoCarga>
        <Hueso ancho={105} className={e.volver} />
        <Titulo ancho="min(335px, 100%)" />
        <Hueso ancho={440} className={e.subtitulo} />
        <Rejilla n={20} className={s.egm} forma={e.miembro} />
      </EstadoCarga>
    </main>
  )
}
