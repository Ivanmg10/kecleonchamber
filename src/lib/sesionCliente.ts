export function tieneSesion(cookie: string): boolean {
  return /(?:^|;\s*)kc-con-clave=[^;]+/.test(cookie)
}

export function textoAviso(n: number): string {
  return n === 1
    ? "Tienes 1 marca sin guardar. Si cierras sesión, se pierde."
    : `Tienes ${n} marcas sin guardar. Si cierras sesión, se pierden.`
}
