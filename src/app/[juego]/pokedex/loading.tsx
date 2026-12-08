import { EstadoCarga, Hueso, Rejilla, Titulo } from "@/components/Esqueleto"
import e from "@/components/Esqueleto.module.css"
import facetas from "@/components/Facetas.module.css"
import s from "./Pokedex.module.css"

export default function CargandoPokedex() {
  return (
    <main className={s.page}>
      <EstadoCarga>
        <Titulo ancho="14ch" className={e.tituloPokedex} />
        <Hueso ancho={170} className={e.subtitulo} />
        <div className={s.filtros}><Rejilla n={18} className={facetas.facetas} forma={e.faceta} /></div>
        <Rejilla n={32} className={s.dexgrid} forma={e.filaDex} />
      </EstadoCarga>
    </main>
  )
}
