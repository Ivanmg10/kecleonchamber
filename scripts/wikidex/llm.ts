import { createHash } from "node:crypto"
import { spawn } from "node:child_process"
import { access, mkdir, readFile, rename, writeFile } from "node:fs/promises"
import path from "node:path"

export type Validacion<T> = { ok: true; valor: T } | { ok: false; motivo: string }
export interface TareaLlm<T> {
  id: string
  entrada: unknown
  validar(salida: unknown): Validacion<T>
}
export type ResultadoLlm<T> =
  | { ok: true; valor: T; modelo: string }
  | { ok: false; errores: string[] }

export const MODELOS_POR_DEFECTO = ["opencode-go/qwen3.8-flash", "opencode-go/qwen3.8-max"] as const
export const MAX_PROMPT = 30000

export interface OpcionesLlm {
  lote?: number
  modelos?: readonly string[]
  ejecutar?: (modelo: string, prompt: string) => Promise<string>
  dirCache?: string
}

const MAX_SALIDA = 10 * 1024 * 1024

function claveLlm(modelo: string, instrucciones: string, entrada: unknown): string {
  return createHash("sha1")
    .update(modelo + "\n" + instrucciones + "\n" + JSON.stringify(entrada))
    .digest("hex")
}

async function leerCache(archivo: string): Promise<unknown | undefined> {
  try {
    return JSON.parse(await readFile(archivo, "utf8"))
  } catch {
    return undefined
  }
}

async function guardarCache(archivo: string, valor: unknown): Promise<void> {
  await mkdir(path.dirname(archivo), { recursive: true })
  const tmp = archivo + ".tmp"
  await writeFile(tmp, JSON.stringify(valor), "utf8")
  await rename(tmp, archivo)
}

function parsearArray(respuesta: string): unknown[] | null {
  const a = respuesta.indexOf("[")
  const b = respuesta.lastIndexOf("]")
  if (a === -1 || b < a) return null
  try {
    const v: unknown = JSON.parse(respuesta.slice(a, b + 1))
    return Array.isArray(v) ? v : null
  } catch {
    return null
  }
}

function idDe(elemento: unknown): string | null {
  if (typeof elemento === "object" && elemento !== null && "id" in elemento) {
    const id = (elemento as { id: unknown }).id
    return typeof id === "string" ? id : null
  }
  return null
}

function informarLoteFallido(modelo: string, numero: number, motivo: string): void {
  console.error(`[${modelo}] lote ${numero} fallido: ${motivo.replace(/\s+/g, " ").trim().slice(0, 240)}`)
}

export async function ejecutarLlm<T>(
  instrucciones: string,
  tareas: TareaLlm<T>[],
  op: OpcionesLlm = {},
): Promise<Map<string, ResultadoLlm<T>>> {
  const tamLote = op.lote ?? 5
  const modelos = op.modelos ?? MODELOS_POR_DEFECTO
  const ejecutar = op.ejecutar ?? ejecutarOpencode
  const dirLlm = path.join(op.dirCache ?? path.resolve(process.cwd(), ".wikidex-cache"), "llm")

  const resultados = new Map<string, ResultadoLlm<T>>()
  const errores = new Map<string, string[]>(tareas.map((t) => [t.id, []]))
  let pendientes = tareas

  for (const modelo of modelos) {
    if (pendientes.length === 0) break
    const rechazadas: TareaLlm<T>[] = []

    // Valida el elemento crudo de una tarea: la acepta o la deja para el siguiente modelo.
    const evaluar = (t: TareaLlm<T>, elemento: unknown) => {
      const r = t.validar(elemento)
      if (r.ok) {
        resultados.set(t.id, { ok: true, valor: r.valor, modelo })
      } else {
        errores.get(t.id)!.push(`${r.motivo} (${modelo})`)
        rechazadas.push(t)
        return r.motivo
      }
    }

    const sinCache: TareaLlm<T>[] = []
    for (const t of pendientes) {
      const crudo = await leerCache(path.join(dirLlm, claveLlm(modelo, instrucciones, t.entrada) + ".json"))
      if (crudo === undefined) sinCache.push(t)
      else evaluar(t, crudo)
    }

    for (let i = 0; i < sinCache.length; i += tamLote) {
      const lote = sinCache.slice(i, i + tamLote)
      const prompt = [
        'No uses herramientas. Devuelve SOLO un array JSON, sin texto alrededor. Cada elemento lleva el "id" de su entrada.',
        instrucciones,
        "Entradas:",
        JSON.stringify(lote.map((t) => ({ id: t.id, entrada: t.entrada }))),
      ].join("\n")
      if (prompt.length > MAX_PROMPT) {
        throw new Error(`Prompt demasiado largo (${prompt.length} caracteres); reduce el lote`)
      }

      let array: unknown[] | null = null
      let ultimoError: string | undefined
      for (let intento = 0; intento < 2 && !array; intento++) {
        try {
          array = parsearArray(await ejecutar(modelo, prompt))
          ultimoError = undefined
        } catch (error) {
          ultimoError = error instanceof Error ? error.message : String(error)
          for (const t of lote) errores.get(t.id)!.push(`${ultimoError} (${modelo})`)
        }
      }
      const numeroLote = i / tamLote + 1
      if (!array) {
        for (const t of lote) {
          if (ultimoError === undefined) errores.get(t.id)!.push(`JSON inválido (${modelo})`)
          rechazadas.push(t)
        }
        informarLoteFallido(modelo, numeroLote, ultimoError ?? "JSON inválido")
        continue
      }

      const porId = new Map<string, unknown>()
      for (const el of array) {
        const id = idDe(el)
        if (id !== null && !porId.has(id)) porId.set(id, el)
      }
      let motivoLote: string | undefined
      for (const t of lote) {
        if (!porId.has(t.id)) {
          errores.get(t.id)!.push(`sin respuesta (${modelo})`)
          rechazadas.push(t)
          motivoLote ??= "sin respuesta"
          continue
        }
        const crudo = porId.get(t.id)
        await guardarCache(path.join(dirLlm, claveLlm(modelo, instrucciones, t.entrada) + ".json"), crudo)
        const motivo = evaluar(t, crudo)
        motivoLote ??= motivo
      }
      if (motivoLote !== undefined) informarLoteFallido(modelo, numeroLote, motivoLote)
    }
    pendientes = rechazadas
  }

  for (const t of pendientes) resultados.set(t.id, { ok: false, errores: errores.get(t.id)! })
  return resultados
}

export async function ejecutarOpencode(modelo: string, prompt: string): Promise<string> {
  const bin =
    process.env.OPENCODE_BIN ??
    path.join(process.env.APPDATA ?? "", "npm", "node_modules", "@opencode", "cli", "bin", "opencode.exe")
  try {
    await access(bin)
  } catch {
    throw new Error(`No encuentro opencode en ${bin}. Define OPENCODE_BIN.`)
  }
  const cwd = path.resolve(process.cwd(), ".wikidex-cache", "llm-workdir")
  await mkdir(cwd, { recursive: true })
  return new Promise((resolve, reject) => {
    const child = spawn(bin, ["run", "--model", modelo, prompt], {
      cwd,
      windowsHide: true,
      // Opencode espera el fin de stdin antes de responder.
      stdio: ["ignore", "pipe", "pipe"],
    })
    const stdout: Buffer[] = []
    const stderr: Buffer[] = []
    let terminado = false

    const fallar = (error: Error) => {
      if (terminado) return
      terminado = true
      clearTimeout(timer)
      reject(error)
      if (child.pid !== undefined) {
        if (process.platform === "win32") {
          const taskkill = spawn("taskkill", ["/PID", String(child.pid), "/T", "/F"], {
            stdio: "ignore",
            windowsHide: true,
          })
          taskkill.on("error", () => child.kill("SIGKILL"))
          taskkill.once("exit", (codigo) => {
            if (codigo !== 0) child.kill("SIGKILL")
          })
          taskkill.unref()
        } else {
          child.kill("SIGKILL")
        }
      }
      child.stdout.destroy()
      child.stderr.destroy()
      child.unref()
    }
    const timer = setTimeout(() => fallar(new Error("opencode no respondió en 300 s")), 300000)

    for (const [nombre, stream, chunks] of [
      ["stdout", child.stdout, stdout],
      ["stderr", child.stderr, stderr],
    ] as const) {
      let bytes = 0
      stream.on("data", (chunk: Buffer) => {
        if (terminado) return
        bytes += chunk.length
        if (bytes > MAX_SALIDA) {
          fallar(new Error(`opencode superó el límite de 10 MB en ${nombre}`))
          return
        }
        chunks.push(chunk)
      })
    }

    child.on("error", fallar)
    child.once("close", (codigo, senal) => {
      if (terminado) return
      terminado = true
      clearTimeout(timer)
      if (codigo === 0) {
        resolve(Buffer.concat(stdout).toString("utf8"))
      } else {
        const ultimasLineas = Buffer.concat(stderr).toString("utf8").trimEnd().split(/\r?\n/).slice(-5).join("\n")
        const motivo = senal ? `señal ${senal}` : `código ${codigo}`
        reject(new Error([`opencode terminó con ${motivo}`, ultimasLineas].filter(Boolean).join("\n")))
      }
    })
  })
}
