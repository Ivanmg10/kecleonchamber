import bloque from "@/components/Bloque.module.css"
import CargandoRegistro from "@/components/CargandoRegistro"
import { EstadoCarga, Hueso, Rejilla } from "@/components/Esqueleto"
import e from "@/components/Esqueleto.module.css"
import pokemon from "@/components/RejillaPokemon.module.css"
import s from "./page.module.css"

export default function CargandoMovimiento() {
  return (
    <main className={s.page}>
      <EstadoCarga>
        <CargandoRegistro numero={false} />
        <div className={bloque.block}>
          <Hueso ancho={250} className={e.subseccion} />
          <Rejilla n={14} className={pokemon.mons} forma={e.filaDex} />
        </div>
      </EstadoCarga>
    </main>
  )
}
