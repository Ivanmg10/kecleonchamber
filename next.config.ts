import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  agentRules: false,
  allowedDevOrigins: ["192.168.1.43", "localhost"],
  async redirects() {
    return [
      { source: "/:juego/capturas", destination: "/:juego/tracker", permanent: true },
      { source: "/:juego/mt", destination: "/:juego/objetos#mt", permanent: true },
      { source: "/:juego/cria/grupos", destination: "/:juego/cria", permanent: true },
    ]
  },
  // Las láminas llevan la versión en la ruta y por eso pueden ser immutable.
  async headers() {
    return [{ source: "/pared/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] }]
  },
  outputFileTracingIncludes: {
    "/api/buscar": ["./data/pokemon/**/*", "./data/lugares/**/*", "./data/*.json"],
    "/[juego]/buscar": ["./data/pokemon/**/*", "./data/lugares/**/*", "./data/*.json"],
    "/[juego]/pokemon/[slug]": ["./data/pokemon/**/*", "./data/*.json"],
    "/[juego]/movimientos/[slug]": ["./data/movimientos/**/*", "./data/objetos/**/*", "./data/*.json"],
    "/[juego]/lugares/[slug]": ["./data/lugares/**/*", "./data/*.json"],
    "/[juego]/objetos/[slug]": ["./data/objetos/**/*", "./data/pokemon/**/*", "./data/*.json"],
    "/[juego]/mt/[slug]": ["./data/objetos/**/*", "./data/movimientos/**/*", "./data/*.json"],
    "/[juego]/eventos/[id]": ["./data/*.json"],
    "/[juego]/cria/[pokemon]": ["./data/pokemon/**/*", "./data/*.json"],
    "/[juego]/cria/[pokemon]/[movimiento]": ["./data/pokemon/**/*", "./data/movimientos/**/*", "./data/*.json"],
    "/[juego]/oscuros/[slug]": ["./data/pokemon/**/*", "./data/lugares/**/*", "./data/*.json"],
  },
}

export default nextConfig
