import bloque from "@/components/Bloque.module.css"
import CargandoRegistro from "@/components/CargandoRegistro"
import { EstadoCarga, Filas, Hueso } from "@/components/Esqueleto"
import e from "@/components/Esqueleto.module.css"
import explorador from "@/components/ListaLateral.module.css"
import s from "./page.module.css"

export default function CargandoLugar() {
  return (
    <main>
      <EstadoCarga className={explorador.explorer}>
        <div className={explorador.lista}><div className={e.lateral}><Filas n={12} forma={e.filaDex} /></div></div>
        <div className={`${explorador.record} ${s.carga}`}>
          <Hueso ancho={144} className={e.volver} />
          <CargandoRegistro mapa numero={false} />
          <div className={e.pestanas}><Hueso ancho={100} /><Hueso ancho={110} /><Hueso ancho={75} /></div>
          <div className={bloque.block}><Hueso ancho={200} className={e.subseccion} /><Filas n={5} /></div>
        </div>
      </EstadoCarga>
    </main>
  )
}
