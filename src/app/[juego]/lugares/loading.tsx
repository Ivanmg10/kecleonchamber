import { EstadoCarga, Hueso, Rejilla, Titulo } from "@/components/Esqueleto"
import e from "@/components/Esqueleto.module.css"
import s from "./page.module.css"

export default function CargandoLugares() {
  return (
    <main className={s.page}>
      <EstadoCarga>
        <Titulo ancho="min(370px, 100%)" />
        <Hueso ancho={210} className={e.subtitulo} />
        <div className={s.placegroup}>
          <Hueso ancho={130} className={e.subseccion} />
          <Rejilla n={12} className={s.places} forma={e.lugar} />
        </div>
        <div className={s.placegroup}>
          <Hueso ancho={100} className={e.subseccion} />
          <Rejilla n={24} className={`${s.places} ${s.routes}`} forma={e.lugar} />
        </div>
      </EstadoCarga>
    </main>
  )
}
