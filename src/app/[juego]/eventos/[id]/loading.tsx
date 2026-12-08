import bloque from "@/components/Bloque.module.css"
import CargandoRegistro from "@/components/CargandoRegistro"
import { EstadoCarga, Hueso } from "@/components/Esqueleto"
import e from "@/components/Esqueleto.module.css"
import lista from "../ListaEventos.module.css"

export default function CargandoEvento() {
  return (
    <main className={lista.page}>
      <EstadoCarga>
        <Hueso ancho={150} className={e.volver} />
        <CargandoRegistro numero={false} />
        <div className={bloque.block}><Hueso ancho={180} className={e.subseccion} /><Hueso className={e.parrafo} /></div>
      </EstadoCarga>
    </main>
  )
}
