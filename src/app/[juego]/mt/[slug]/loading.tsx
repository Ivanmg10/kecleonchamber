import bloque from "@/components/Bloque.module.css"
import CargandoRegistro from "@/components/CargandoRegistro"
import { EstadoCarga, Filas, Hueso, Rejilla } from "@/components/Esqueleto"
import e from "@/components/Esqueleto.module.css"
import pokemon from "@/components/RejillaPokemon.module.css"
import s from "../page.module.css"

export default function CargandoMaquina() {
  return (
    <main className={s.page}>
      <EstadoCarga>
        <CargandoRegistro numero={false} />
        <div className={bloque.block}><Hueso ancho={270} className={e.subseccion} /><Filas n={3} /></div>
        <div className={bloque.block}><Hueso ancho={230} className={e.subseccion} /><Rejilla n={12} className={pokemon.mons} forma={e.filaDex} /></div>
      </EstadoCarga>
    </main>
  )
}
