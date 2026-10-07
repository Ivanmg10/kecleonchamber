import createMiddleware from "next-intl/middleware"
import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"
import { routing } from "@/i18n/routing"

const intlMiddleware = createMiddleware(routing)

// P1: remember the last generation the user browsed so "/" and locale roots
// redirect to it. Cookies can only be written from proxy/route handlers, so
// this lives here instead of the [gen] layout.
export default function proxy(request: NextRequest) {
  const response: NextResponse = intlMiddleware(request)

  const segments = request.nextUrl.pathname.split("/")
  // Expected shapes: /:locale/:gen/... (gen is 1-9 for now; trimmed in F3)
  const gen = /^\d$/.test(segments[2] ?? "") ? segments[2] : null
  if (gen) {
    response.cookies.set("pokewiki-last-gen", gen, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    })
  }

  return response
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
}
