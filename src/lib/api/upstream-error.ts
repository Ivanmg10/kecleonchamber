// Error thrown when an upstream (PokeAPI) fetch fails for a reason that is
// NOT a clean 404: network error, timeout, 429/5xx. Distinguishing these lets
// the route render the error boundary (with retry) instead of masking the
// failure as a 404 / "no data".

export class UpstreamError extends Error {
  readonly status: number | null
  constructor(message: string, status: number | null = null) {
    super(message)
    this.name = "UpstreamError"
    this.status = status
  }
}

// PokeAPI (via fetch/pokedex-promise-v2) surfaces HTTP status in the message.
export function isNotFound(err: unknown): boolean {
  const msg = (err as { message?: string } | undefined)?.message ?? ""
  return /404|not found/i.test(msg)
}

export function statusOf(err: unknown): number | null {
  const msg = (err as { message?: string } | undefined)?.message ?? ""
  const m = msg.match(/status code (\d{3})/)
  return m ? Number(m[1]) : null
}
