"use client"

// Global error boundary: rendered INSTEAD of the root layout, so it cannot
// rely on next-intl's provider or app styles. Kept self-contained and
// bilingual on purpose.

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="es">
      <body style={{ margin: 0, minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", background: "#0b0b0f", color: "#e5e5e5", fontFamily: "system-ui, sans-serif" }}>
        <main style={{ textAlign: "center", maxWidth: "28rem", padding: "1rem" }}>
          <h1 style={{ fontSize: "1.5rem", margin: "0 0 0.5rem" }}>Algo ha ido mal · Something went wrong</h1>
          <p style={{ fontSize: "0.875rem", opacity: 0.7, margin: "0 0 1rem" }}>
            Un error inesperado impidió cargar la aplicación · An unexpected error prevented the app from loading.
          </p>
          {error.digest && (
            <p style={{ fontSize: "0.75rem", opacity: 0.5, marginBottom: "1rem" }}>ref: {error.digest}</p>
          )}
          <button
            onClick={reset}
            style={{ cursor: "pointer", borderRadius: 8, border: "1px solid #444", background: "#222", color: "#eee", padding: "0.5rem 1rem", fontSize: "0.875rem" }}
          >
            Reintentar · Retry
          </button>
        </main>
      </body>
    </html>
  )
}
