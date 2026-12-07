import CargandoRegistro from "@/components/CargandoRegistro"
import lista from "../ListaEventos.module.css"

export default function CargandoEvento() {
  return <main className={lista.page}><CargandoRegistro texto="Cargando ficha" /></main>
}
