type Comprobar = () => string[] | Promise<string[]>

let registro: { nombre: string; comprobar: Comprobar }[] = []

export function registrar(nombre: string, comprobar: Comprobar): void {
  registro.push({ nombre, comprobar })
}

export function limpiarRegistro(): void {
  registro = []
}

export async function ejecutarGate(): Promise<number> {
  let errores = 0
  for (const { nombre, comprobar } of registro) {
    const fallos = await comprobar()
    if (fallos.length === 0) {
      continue
    }
    errores += fallos.length
    console.log(`✗ ${nombre}`)
    for (const f of fallos) {
      console.log(`  - ${f}`)
    }
  }
  if (errores === 0) {
    console.log(`Gate OK (${registro.length} comprobaciones)`)
  } else {
    console.log(`Gate: ${errores} errores en ${registro.length} comprobaciones`)
  }
  return errores
}
