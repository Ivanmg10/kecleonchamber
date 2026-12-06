import assert from "node:assert/strict"
import { mkdtemp } from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import { test } from "node:test"
import { ejecutarLlm, MAX_PROMPT, MODELOS_POR_DEFECTO, type TareaLlm } from "./llm"

const [FLASH, MAX] = MODELOS_POR_DEFECTO

async function dirTemporal() {
  return mkdtemp(path.join(os.tmpdir(), "wikidex-llm-"))
}

function tarea(id: string, aceptar: (s: unknown) => boolean = () => true): TareaLlm<string> {
  return {
    id,
    entrada: { n: id },
    validar: (s) => (aceptar(s) ? { ok: true, valor: `v-${id}` } : { ok: false, motivo: "rechazada" }),
  }
}

// Responde con un elemento por cada id presente en las entradas del prompt.
function respuestaOk(prompt: string): string {
  const entradas = JSON.parse(prompt.slice(prompt.indexOf("Entradas:\n") + "Entradas:\n".length)) as { id: string }[]
  return JSON.stringify(entradas.map((e) => ({ id: e.id, ok: true })))
}

function falso(respuesta: (modelo: string, prompt: string, n: number) => string) {
  const llamadas: { modelo: string; prompt: string }[] = []
  const ejecutar = async (modelo: string, prompt: string) => {
    llamadas.push({ modelo, prompt })
    return respuesta(modelo, prompt, llamadas.length)
  }
  return { llamadas, ejecutar }
}

test("3 tareas válidas en flash: 1 llamada, max no se llama", async () => {
  const f = falso((_m, p) => respuestaOk(p))
  const r = await ejecutarLlm("instr", [tarea("a"), tarea("b"), tarea("c")], {
    ejecutar: f.ejecutar,
    dirCache: await dirTemporal(),
  })
  assert.equal(f.llamadas.length, 1)
  assert.equal(f.llamadas[0].modelo, FLASH)
  assert.match(f.llamadas[0].prompt, /^No uses herramientas\. Devuelve SOLO un array JSON/)
  for (const id of ["a", "b", "c"]) {
    assert.deepEqual(r.get(id), { ok: true, valor: `v-${id}`, modelo: FLASH })
  }
})

test("rechazada por flash y aceptada por max: modelo = max", async () => {
  const f = falso((_m, p) => respuestaOk(p))
  const t: TareaLlm<string> = {
    id: "a",
    entrada: 1,
    validar: (s) =>
      (s as { modelo?: string }).modelo === MAX ? { ok: true, valor: "bien" } : { ok: false, motivo: "mal" },
  }
  const ejecutar = async (modelo: string, prompt: string) => {
    const arr = JSON.parse(await f.ejecutar(modelo, prompt)) as object[]
    return JSON.stringify(arr.map((e) => ({ ...e, modelo })))
  }
  const r = await ejecutarLlm("instr", [t], { ejecutar, dirCache: await dirTemporal() })
  assert.deepEqual(r.get("a"), { ok: true, valor: "bien", modelo: MAX })
  assert.deepEqual(
    f.llamadas.map((l) => l.modelo),
    [FLASH, MAX],
  )
})

test("rechazada por ambos: ok:false con 2 errores", async () => {
  const f = falso((_m, p) => respuestaOk(p))
  const r = await ejecutarLlm("instr", [tarea("a", () => false)], {
    ejecutar: f.ejecutar,
    dirCache: await dirTemporal(),
  })
  const res = r.get("a")
  assert.ok(res && !res.ok)
  assert.equal(res.errores.length, 2)
  assert.ok(res.errores[0].endsWith(`(${FLASH})`))
  assert.ok(res.errores[1].endsWith(`(${MAX})`))
})

test("texto sin JSON y luego JSON válido: 2 llamadas a flash", async () => {
  const f = falso((_m, p, n) => (n === 1 ? "lo siento, no puedo" : respuestaOk(p)))
  const r = await ejecutarLlm("instr", [tarea("a")], { ejecutar: f.ejecutar, dirCache: await dirTemporal() })
  assert.deepEqual(
    f.llamadas.map((l) => l.modelo),
    [FLASH, FLASH],
  )
  assert.equal(r.get("a")?.ok, true)
})

test("JSON inválido dos veces: rechaza el lote con JSON inválido", async () => {
  const f = falso(() => "nada")
  const r = await ejecutarLlm("instr", [tarea("a")], {
    ejecutar: f.ejecutar,
    modelos: [FLASH],
    dirCache: await dirTemporal(),
  })
  assert.equal(f.llamadas.length, 2)
  assert.deepEqual(r.get("a"), { ok: false, errores: [`JSON inválido (${FLASH})`] })
})

test("error de ejecución y luego JSON válido: recupera el lote en flash", async () => {
  const f = falso((_m, p, n) => {
    if (n === 1) throw new Error("opencode no respondió en 300 s")
    return respuestaOk(p)
  })
  const r = await ejecutarLlm("instr", [tarea("a"), tarea("b")], {
    ejecutar: f.ejecutar,
    dirCache: await dirTemporal(),
  })
  assert.deepEqual(f.llamadas.map((l) => l.modelo), [FLASH, FLASH])
  for (const id of ["a", "b"]) {
    assert.deepEqual(r.get(id), { ok: true, valor: `v-${id}`, modelo: FLASH })
  }
})

test("errores de ejecución persistentes: agota la cascada y conserva los motivos por tarea", async () => {
  const f = falso((_m, _p, n) => {
    throw new Error(`fallo en el intento ${n}`)
  })
  const r = await ejecutarLlm("instr", [tarea("a"), tarea("b")], {
    ejecutar: f.ejecutar,
    dirCache: await dirTemporal(),
  })
  assert.deepEqual(f.llamadas.map((l) => l.modelo), [FLASH, FLASH, MAX, MAX])
  for (const id of ["a", "b"]) {
    assert.deepEqual(r.get(id), {
      ok: false,
      errores: [
        `fallo en el intento 1 (${FLASH})`,
        `fallo en el intento 2 (${FLASH})`,
        `fallo en el intento 3 (${MAX})`,
        `fallo en el intento 4 (${MAX})`,
      ],
    })
  }
})

test("segunda ejecución idéntica: 0 llamadas (caché)", async () => {
  const dirCache = await dirTemporal()
  const f = falso((_m, p) => respuestaOk(p))
  await ejecutarLlm("instr", [tarea("a"), tarea("b")], { ejecutar: f.ejecutar, dirCache })
  assert.equal(f.llamadas.length, 1)
  const r = await ejecutarLlm("instr", [tarea("a"), tarea("b")], { ejecutar: f.ejecutar, dirCache })
  assert.equal(f.llamadas.length, 1)
  assert.equal(r.get("b")?.ok, true)
})

test("12 tareas con lote 5: 3 llamadas", async () => {
  const f = falso((_m, p) => respuestaOk(p))
  const tareas = Array.from({ length: 12 }, (_, i) => tarea(`t${i}`))
  const r = await ejecutarLlm("instr", tareas, { lote: 5, ejecutar: f.ejecutar, dirCache: await dirTemporal() })
  assert.equal(f.llamadas.length, 3)
  assert.equal(r.size, 12)
})

test("tarea sin elemento en la respuesta: sin respuesta", async () => {
  const f = falso(() => "[]")
  const r = await ejecutarLlm("instr", [tarea("a")], {
    ejecutar: f.ejecutar,
    modelos: [FLASH],
    dirCache: await dirTemporal(),
  })
  assert.deepEqual(r.get("a"), { ok: false, errores: [`sin respuesta (${FLASH})`] })
})

test("prompt de más de MAX_PROMPT: rechaza", async () => {
  const f = falso((_m, p) => respuestaOk(p))
  const t: TareaLlm<string> = { id: "a", entrada: "x".repeat(MAX_PROMPT), validar: () => ({ ok: false, motivo: "ok" }) }
  await assert.rejects(
    ejecutarLlm("instr", [t], { ejecutar: f.ejecutar, dirCache: await dirTemporal() }),
    /Prompt demasiado largo/,
  )
  assert.equal(f.llamadas.length, 0)
})
