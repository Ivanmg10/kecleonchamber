import s from "./EstadoDato.module.css"

type Props = { marca: "no_disponible" | "sin_datos_en_origen"; frase: string }

export default function EstadoDato({ marca, frase }: Props) {
  return (
    <p className={`state ${s.estado}`}>
      <b>{marca === "no_disponible" ? "No está en este juego" : "Sin datos en origen"}</b>
      {frase}
    </p>
  )
}
