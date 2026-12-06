import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  agentRules: false,
  allowedDevOrigins: ["192.168.1.43", "localhost"],
  outputFileTracingIncludes: {
    "/[juego]/pokemon/[slug]": ["./data/pokemon/**/*", "./data/*.json"],
    "/[juego]/movimientos/[slug]": ["./data/movimientos/**/*", "./data/*.json"],
  },
}

export default nextConfig
