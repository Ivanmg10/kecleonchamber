import bloque from "@/components/Bloque.module.css"
import CargandoRegistro from "@/components/CargandoRegistro"
import { EstadoCarga, Filas, Hueso } from "@/components/Esqueleto"
import e from "@/components/Esqueleto.module.css"
import s from "./page.module.css"

export default function CargandoObjeto() {
  return (
    <main className={s.page}>
      <EstadoCarga>
        <CargandoRegistro numero={false} />
        <div className={bloque.block}><Hueso ancho={260} className={e.subseccion} /><Filas n={4} /></div>
        <div className={bloque.block}><Hueso ancho={145} className={e.subseccion} /><Hueso className={e.parrafo} /></div>
      </EstadoCarga>
    </main>
  )
}
