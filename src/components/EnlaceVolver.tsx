import Link from "next/link"
import Icono from "./Icono"
import s from "./EnlaceVolver.module.css"

export default function EnlaceVolver({ href, texto }: { href: string; texto: string }) {
  return <Link href={href} className={s.enlace}><Icono nombre="volver" />{texto}</Link>
}
