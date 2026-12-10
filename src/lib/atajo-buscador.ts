type Tecla = Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey" | "altKey" | "isComposing" | "defaultPrevented">

export function esTeclaDeBusqueda(e: Tecla) {
  return !e.ctrlKey && !e.metaKey && !e.altKey && !e.isComposing && !e.defaultPrevented &&
    e.key !== " " && (e.key.length === 1 || e.key === "Dead")
}
