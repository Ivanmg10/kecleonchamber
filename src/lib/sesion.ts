import { createHash, createHmac, timingSafeEqual } from "node:crypto"

export const COOKIE_SESION = "kc-sesion"
export const COOKIE_FLAG = "kc-con-clave"

/** `KC_CLAVE` si tiene al menos 8 caracteres; si no, `null`. */
export function claveConfigurada(): string | null {
  const clave = process.env.KC_CLAVE
  return clave && clave.length >= 8 ? clave : null
}

/** Valor de la cookie de sesión: HMAC-SHA256 de una constante con la clave. */
export function firmaSesion(clave: string): string {
  return createHmac("sha256", clave).update("kc-sesion-v1").digest("base64url")
}

const sha256 = (s: string) => createHash("sha256").update(s).digest()

/** Compara los hashes, para que la longitud del intento no importe. */
export function claveCorrecta(intento: string, clave: string): boolean {
  return timingSafeEqual(sha256(intento), sha256(clave))
}

export function sesionValida(cookie: string | undefined, clave: string): boolean {
  if (!cookie) return false
  const a = Buffer.from(cookie)
  const b = Buffer.from(firmaSesion(clave))
  return a.length === b.length && timingSafeEqual(a, b)
}
