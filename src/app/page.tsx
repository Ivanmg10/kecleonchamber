import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { esClaveJuego, JUEGO_POR_DEFECTO } from "@/lib/juegos"

export default async function Inicio() {
  const valor = (await cookies()).get("kc-juego")?.value
  redirect("/" + (valor && esClaveJuego(valor) ? valor : JUEGO_POR_DEFECTO))
}
