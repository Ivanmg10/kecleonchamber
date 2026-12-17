import Icono, { type NombreIcono } from "./Icono"
import s from "./Leyenda.module.css"

export default function Leyenda({ items }: { items: { icono: NombreIcono; texto: string }[] }) {
  if (!items.length) return null
  return (
    <p className={s.leyenda}>
      {items.map(({ icono, texto }) => <span key={texto}><Icono nombre={icono} />{texto}</span>)}
    </p>
  )
}
