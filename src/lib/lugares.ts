import type { LugarIndice } from "@data/tipos"
import type { ClaveJuego } from "./juegos"

export function resolutorLugares(indice: LugarIndice[]): (nombre: string, k: ClaveJuego) => string | null {
  const porNombre = new Map<string, LugarIndice[]>()
  for (const lugar of indice) {
    for (const nombre of new Set([lugar.titulo, lugar.nombre, lugar.nombreHispano])) {
      if (!nombre) continue
      const candidatos = porNombre.get(nombre)
      if (candidatos) candidatos.push(lugar)
      else porNombre.set(nombre, [lugar])
    }
  }

  return (nombre, k) => {
    const candidatos = porNombre.get(nombre)?.filter((lugar) => lugar.juegos.includes(k))
    return candidatos?.length === 1 ? candidatos[0].slug : null
  }
}
