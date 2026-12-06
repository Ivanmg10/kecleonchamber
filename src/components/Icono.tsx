const TRAZADOS = {
  cerrar: <path d="M6 6l12 12M18 6 6 18" />,
  chevron: <path d="m6 9 6 6 6-6" />,
  volver: <path d="M19 12H5m6-6-6 6 6 6" />,
  flecha: <path d="M5 12h14M12 5l7 7-7 7" />,
  hierba: <path d="M3 20h18M6 20c0-4-1-7-3-9M9 20c0-5 0-9 2-12M13 20c0-4 1-8 4-10M17 20c0-3 1-5 3-6" />,
  intercambio: <path d="M4 8h14m-4-4 4 4-4 4M20 16H6m4-4-4 4 4 4" />,
  luna: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />,
  sol: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  lugar: <path d="M12 3v18M12 5h7l2 2.5-2 2.5h-7M12 12H5l-2 2.5L5 17h7" />,
}

export type NombreIcono = keyof typeof TRAZADOS

/** Icono de 24×24 con trazo de 2 (`.ic`), decorativo. */
export default function Icono({ nombre, className }: { nombre: NombreIcono; className?: string }) {
  return (
    <svg className={className ? `ic ${className}` : "ic"} viewBox="0 0 24 24" aria-hidden="true">
      {TRAZADOS[nombre]}
    </svg>
  )
}
