import { NextResponse, type NextRequest } from "next/server"
import { esClaveJuego } from "@/lib/juegos"

/** Recuerda en la cookie `kc-juego` el último juego visitado. */
export function proxy(request: NextRequest) {
  const respuesta = NextResponse.next()
  // Una precarga no es una visita: no debe cambiar el juego recordado.
  if (request.headers.has("next-router-prefetch")) return respuesta
  const juego = request.nextUrl.pathname.split("/")[1]
  if (esClaveJuego(juego) && request.cookies.get("kc-juego")?.value !== juego) {
    respuesta.cookies.set("kc-juego", juego, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" })
  }
  return respuesta
}

export const config = { matcher: ["/((?!api|_next|.*\\..*).*)"] }
