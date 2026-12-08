// Genera las láminas PNG de la pared de la portada. Las láminas se guardan en Git.
// Si cambia su contenido al regenerarlas, sube VERSION_LAMINAS en src/lib/pared.ts.
import { mkdir, writeFile } from "node:fs/promises"
import path from "node:path"
import sharp from "sharp"
import { MAX_NACIONAL } from "../src/lib/juegos"
import { celdaEnLamina, COLUMNAS_LAMINA, LADO_ICONO, laminaPared } from "../src/lib/pared"
import { iconoDeGen } from "../src/lib/sprites"

async function descargarIcono(url: string): Promise<Buffer | null> {
  for (let intento = 0; intento < 2; intento++) {
    try {
      const respuesta = await fetch(url)
      if (respuesta.ok) return Buffer.from(await respuesta.arrayBuffer())
      await respuesta.body?.cancel()
    } catch {
      // Reintenta si falla la petición o la lectura de la respuesta.
    }
  }
  console.warn(`No se pudo descargar el icono: ${url}`)
  return null
}

async function main(): Promise<void> {
  const descargas = new Map<string, Buffer | null>()
  const laminas: string[] = []

  for (const gen of [1, 2, 3, 4, 5] as const) {
    const max = MAX_NACIONAL[gen]
    const width = COLUMNAS_LAMINA * LADO_ICONO
    const height = Math.ceil(max / COLUMNAS_LAMINA) * LADO_ICONO
    const iconos: { input: Buffer; left: number; top: number }[] = []
    let siguiente = 1

    await Promise.all(Array.from({ length: 8 }, async () => {
      while (siguiente <= max) {
        const n = siguiente++
        const url = iconoDeGen(n, gen)
        let input = descargas.get(url)
        if (input === undefined) {
          input = await descargarIcono(url)
          if (input !== null) {
            const { width, height } = await sharp(input).metadata()
            if (width !== LADO_ICONO || height !== LADO_ICONO) {
              throw new Error(`El icono ${url} mide ${width}×${height}; se esperaba ${LADO_ICONO}×${LADO_ICONO}`)
            }
          }
          descargas.set(url, input)
        }
        if (input === null) continue
        const { c, f } = celdaEnLamina(n)
        iconos.push({ input, left: c * LADO_ICONO, top: f * LADO_ICONO })
      }
    }))

    const png = await sharp({
      create: { width, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
    }).composite(iconos).png({ compressionLevel: 9 }).toBuffer()
    const ruta = `public${laminaPared(gen)}`
    await mkdir(path.dirname(ruta), { recursive: true })
    await writeFile(ruta, png)
    laminas.push(`${ruta} · ${width}×${height} · ${(png.length / 1024).toFixed(1)} KB`)
  }

  for (const lamina of laminas) console.log(lamina)
  const fallidos = [...descargas.values()].filter((icono) => icono === null).length
  console.log(`Iconos que fallaron: ${fallidos}`)
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
})
