import { EstadoCarga, Hueso, Titulo } from "@/components/Esqueleto"
import e from "@/components/Esqueleto.module.css"
import s from "./cria.module.css"

export default function CargandoCria() {
  return (
    <main className={s.page}>
      <EstadoCarga>
        <Titulo ancho="min(340px, 100%)" />
        <Hueso ancho={420} className={e.subtitulo} />
        <div className={s.steps}>
          <div><Hueso ancho={180} className={e.subseccion} /><Hueso alto={44} /></div>
        </div>
      </EstadoCarga>
    </main>
  )
}
