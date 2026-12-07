import cabecera from "./CabeceraRegistro.module.css"
import s from "./CargandoRegistro.module.css"

export default function CargandoRegistro({ texto }: { texto: string }) {
  return (
    <section className={`${cabecera.head} ${s.loading}`} role="status" aria-busy="true">
      <span className="vh">{texto}</span>
      <div className={`${cabecera.stage} ${s.stage}`} aria-hidden="true" />
      <div className={cabecera.main} aria-hidden="true">
        <span className={`${s.skel} ${s.titulo}`} />
        <span className={`${s.skel} ${s.sub}`} />
        <span className={`${s.skel} ${s.chip}`} />
      </div>
      <span className={`${s.skel} ${cabecera.catno} ${s.numero}`} aria-hidden="true" />
    </section>
  )
}
