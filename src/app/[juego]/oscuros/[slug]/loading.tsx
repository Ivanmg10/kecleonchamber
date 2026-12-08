import bloque from "@/components/Bloque.module.css"
import CargandoRegistro from "@/components/CargandoRegistro"
import { EstadoCarga, Filas, Hueso, Rejilla } from "@/components/Esqueleto"
import e from "@/components/Esqueleto.module.css"
import tarjetas from "@/components/TarjetaMovimiento.module.css"
import s from "./page.module.css"

export default function CargandoOscuro() {
  return (
    <main className={s.page}>
      <EstadoCarga>
        <CargandoRegistro />
        <div className={bloque.block}><Hueso ancho={220} className={e.subseccion} /><Filas n={3} /></div>
        <div className={bloque.block}><Hueso ancho={240} className={e.subseccion} /><Rejilla n={4} className={tarjetas.lista} forma={e.movimiento} /></div>
      </EstadoCarga>
    </main>
  )
}
