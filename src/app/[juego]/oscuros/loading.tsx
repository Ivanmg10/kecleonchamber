import { EstadoCarga, Hueso, Rejilla, Titulo } from "@/components/Esqueleto"
import e from "@/components/Esqueleto.module.css"
import pokemon from "@/components/RejillaPokemon.module.css"
import s from "./[slug]/page.module.css"

export default function CargandoCatalogoOscuro() {
  return (
    <main className={s.page}>
      <EstadoCarga>
        <Titulo ancho="min(570px, 100%)" className={e.tituloSinCompanero} />
        <Hueso ancho={110} className={e.subtitulo} />
        <Rejilla n={24} className={`${s.rejilla} ${pokemon.mons}`} forma={e.filaDex} />
      </EstadoCarga>
    </main>
  )
}
