import { neon } from "@neondatabase/serverless"
import { cookies } from "next/headers"
import { NextResponse } from "next/server"
import { esClaveJuego } from "@/lib/juegos"
import { validarOps, type TipoMarca } from "@/lib/ops"
import { claveConfigurada, COOKIE_SESION, sesionValida } from "@/lib/sesion"

/** 503 sin clave configurada, 401 sin sesión válida; si no, `null`. */
async function rechazo() {
  const clave = claveConfigurada()
  if (!clave) return NextResponse.json({ error: "clave sin configurar" }, { status: 503 })
  if (!sesionValida((await cookies()).get(COOKIE_SESION)?.value, clave)) {
    return NextResponse.json({ error: "sin clave" }, { status: 401 })
  }
  return null
}

const baseDeDatos = () => neon(process.env.DATABASE_URL!)
const falloDelServidor = () => NextResponse.json({ error: "error del servidor" }, { status: 500 })

export async function GET(request: Request) {
  const no = await rechazo()
  if (no) return no
  const juego = new URL(request.url).searchParams.get("juego")
  if (!juego || !esClaveJuego(juego)) return NextResponse.json({ error: "juego no válido" }, { status: 400 })

  try {
    const sql = baseDeDatos()
    const filas = (await sql`select tipo, clave from marcas where juego = ${juego} order by clave`) as { tipo: TipoMarca; clave: string }[]
    const marcas: Record<TipoMarca, string[]> = { captura: [], vencido: [], recogido: [] }
    for (const f of filas) marcas[f.tipo].push(f.clave)
    return NextResponse.json(marcas, { headers: { "Cache-Control": "no-store" } })
  } catch (e) {
    console.error("marcas GET:", e instanceof Error ? e.message : "error")
    return falloDelServidor()
  }
}

export async function POST(request: Request) {
  const no = await rechazo()
  if (no) return no

  let cuerpo: unknown
  try {
    cuerpo = await request.json()
  } catch {
    return NextResponse.json({ error: "cuerpo no válido" }, { status: 400 })
  }
  const r = validarOps((cuerpo as { ops?: unknown } | null)?.ops)
  if (!r.ok) return NextResponse.json({ error: r.motivo }, { status: 400 })

  try {
    const sql = baseDeDatos()
    await sql.transaction(
      r.ops.map((o) =>
        o.valor
          ? sql`insert into marcas (juego, tipo, clave) values (${o.juego}, ${o.tipo}, ${o.clave}) on conflict do nothing`
          : sql`delete from marcas where juego = ${o.juego} and tipo = ${o.tipo} and clave = ${o.clave}`,
      ),
    )
    return new NextResponse(null, { status: 204 })
  } catch (e) {
    console.error("marcas POST:", e instanceof Error ? e.message : "error")
    return falloDelServidor()
  }
}
