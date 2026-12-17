import { NextResponse } from "next/server"
import { claveConfigurada, claveCorrecta, COOKIE_FLAG, COOKIE_SESION, firmaSesion } from "@/lib/sesion"

const CUATROCIENTOS_DIAS = 400 * 24 * 60 * 60

export async function POST(request: Request) {
  const clave = claveConfigurada()
  if (!clave) return NextResponse.json({ error: "clave sin configurar" }, { status: 503 })

  let intento: unknown
  try {
    intento = ((await request.json()) as { clave?: unknown } | null)?.clave
  } catch {
    return NextResponse.json({ error: "cuerpo no válido" }, { status: 400 })
  }
  if (typeof intento !== "string") return NextResponse.json({ error: "cuerpo no válido" }, { status: 400 })

  if (!claveCorrecta(intento, clave)) {
    await new Promise((r) => setTimeout(r, 500))
    return NextResponse.json({ error: "clave incorrecta" }, { status: 401 })
  }

  const respuesta = new NextResponse(null, { status: 204 })
  const opciones = { secure: true, sameSite: "lax", path: "/", maxAge: CUATROCIENTOS_DIAS } as const
  respuesta.cookies.set(COOKIE_SESION, firmaSesion(clave), { ...opciones, httpOnly: true })
  respuesta.cookies.set(COOKIE_FLAG, "1", opciones)
  return respuesta
}

export async function DELETE() {
  const respuesta = new NextResponse(null, { status: 204 })
  const opciones = { secure: true, sameSite: "lax", path: "/", maxAge: 0 } as const
  respuesta.cookies.set(COOKIE_SESION, "", { ...opciones, httpOnly: true })
  respuesta.cookies.set(COOKIE_FLAG, "", opciones)
  return respuesta
}
