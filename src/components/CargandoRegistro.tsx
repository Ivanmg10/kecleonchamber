import cabecera from "./CabeceraRegistro.module.css"
import { Hueso } from "./Esqueleto"
import s from "./Esqueleto.module.css"

export default function CargandoRegistro({ mapa = false, numero = true }: { mapa?: boolean; numero?: boolean }) {
  return (
    <div className={mapa ? `${cabecera.head} ${cabecera.place}` : cabecera.head} aria-hidden="true">
      <div className={mapa ? `${cabecera.stage} ${cabecera.map}` : cabecera.stage}>
        <Hueso className={mapa ? s.mapaRegistro : s.escenario} />
      </div>
      <div className={cabecera.main}>
        <Hueso className={s.tituloRegistro} />
        <Hueso className={s.subRegistro} />
        <Hueso className={s.chipRegistro} />
      </div>
      {numero && <Hueso className={`${cabecera.catno} ${s.numeroRegistro}`} />}
    </div>
  )
}
