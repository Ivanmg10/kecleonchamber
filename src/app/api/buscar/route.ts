import { NextResponse, type NextRequest } from "next/server"
import { buscarApi, MAX_CONSULTA } from "@/lib/buscar"
import { esClaveJuego } from "@/lib/juegos"

export function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const juego = params.get("juego") ?? ""
  if (!esClaveJuego(juego)) return NextResponse.json({ error: "juego no válido" }, { status: 400 })
  const q = (params.get("q") ?? "").slice(0, MAX_CONSULTA)
  return NextResponse.json(buscarApi(juego, q), {
    headers: { "Cache-Control": "public, max-age=300, s-maxage=31536000" },
  })
}
