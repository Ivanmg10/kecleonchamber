const CLAVES_VIEJAS = ["pokewiki-caught", "pokewiki-pokedex-"]

/** Borra lo que guardaba la app vieja, una sola vez (`kc:limpio`). Devuelve cuántas claves borró. */
export function limpiarClavesViejas(s: Storage): number {
  if (s.getItem("kc:limpio") !== null) return 0
  const viejas: string[] = []
  for (let i = 0; i < s.length; i++) {
    const k = s.key(i)
    if (k !== null && (k === "theme" || CLAVES_VIEJAS.some((p) => k.startsWith(p)))) viejas.push(k)
  }
  viejas.forEach((k) => s.removeItem(k))
  s.setItem("kc:limpio", "1")
  return viejas.length
}
