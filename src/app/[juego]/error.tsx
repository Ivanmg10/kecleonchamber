"use client"

import Estado from "@/components/Estado"
import s from "./error.module.css"

export default function ErrorDeCarga({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className={s.main}>
      <Estado error titulo="No se ha podido cargar esta página" onReintentar={retry}>
        Comprueba la conexión y vuelve a intentarlo.
      </Estado>
    </main>
  )
}
