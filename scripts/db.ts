import { readFileSync } from "node:fs"
import { join } from "node:path"
import { neon } from "@neondatabase/serverless"

async function main() {
  const url = process.env.DATABASE_URL_UNPOOLED
  if (!url) throw new Error("Falta DATABASE_URL_UNPOOLED (se lee de .env.local)")
  const esquema = readFileSync(join(__dirname, "..", "db", "esquema.sql"), "utf8")
  await neon(url).query(esquema)
  console.log("Tabla marcas lista.")
}

main().catch((e) => {
  console.error("No se pudo crear la tabla:", e instanceof Error ? e.message : "error desconocido")
  process.exit(1)
})
