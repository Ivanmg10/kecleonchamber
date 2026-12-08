import { EstadoCarga, Hueso, Rejilla, Titulo } from "@/components/Esqueleto"
import e from "@/components/Esqueleto.module.css"
import s from "./ListaEventos.module.css"

export default function CargandoEventos() {
  return (
    <main className={s.page}>
      <EstadoCarga>
        <Titulo ancho="min(410px, 100%)" className={e.tituloSinCompanero} />
        <Hueso ancho={90} className={e.subtitulo} />
        <Rejilla n={4} className={s.toolbar} forma={e.faceta} />
        <Rejilla n={5} className={s.evlist} forma={e.evento} />
      </EstadoCarga>
    </main>
  )
}
