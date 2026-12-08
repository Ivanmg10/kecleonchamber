import { EstadoCarga, Hueso, Rejilla } from "@/components/Esqueleto"
import e from "@/components/Esqueleto.module.css"
import tarjetas from "@/components/TarjetaMovimiento.module.css"
import s from "../cria.module.css"

export default function CargandoCriaPokemon() {
  return (
    <main className={s.page}>
      <EstadoCarga>
        <Hueso ancho={140} className={e.volver} />
        <div className={s.steps}>
          <div><Hueso ancho={180} className={e.subseccion} /><Hueso className={e.eleccion} /></div>
          <div>
            <Hueso ancho={200} className={e.subseccion} />
            <Rejilla n={6} className={tarjetas.lista} forma={e.movimiento} />
          </div>
        </div>
      </EstadoCarga>
    </main>
  )
}
