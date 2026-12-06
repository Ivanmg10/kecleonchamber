import CargandoRegistro from "@/components/CargandoRegistro"
import explorador from "@/components/ListaLateral.module.css"
import s from "./page.module.css"

export default function CargandoPokemon() {
  return (
    <main className={explorador.explorer}>
      <div className={`${explorador.record} ${s.carga}`}>
        <CargandoRegistro texto="Cargando ficha" />
      </div>
    </main>
  )
}
