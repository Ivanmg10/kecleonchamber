import { EstadoCarga, Hueso, Rejilla, Titulo } from "@/components/Esqueleto"
import e from "@/components/Esqueleto.module.css"
import s from "./Capturas.module.css"

export default function CargandoCapturas() {
  return (
    <main className={s.page}>
      <EstadoCarga>
        <div className={s["trk-head"]}>
          <div>
            <Titulo ancho="min(420px, 100%)" className={e.capturasTitulo} />
            <Hueso ancho={160} className={`${s.sub} ${e.subtitulo}`} />
          </div>
          <Hueso ancho={104} className={e.capturasContador} />
          <span className={s["trk-bar"]}><Hueso alto={10} /></span>
        </div>
        <Rejilla n={5} className={s["trk-tools"]} forma={e.faceta} />
        <Rejilla n={60} className={s.cells} forma={e.capturasCelda} />
      </EstadoCarga>
    </main>
  )
}
