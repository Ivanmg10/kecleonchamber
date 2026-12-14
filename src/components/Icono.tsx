const TRAZADOS = {
  cerrar: <path d="M6 6l12 12M18 6 6 18" />,
  filtro: <path d="M4 5h16l-6 7.5V19l-4 1.5v-8Z" />,
  chevron: <path d="m6 9 6 6 6-6" />,
  reloj: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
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
  objeto: <><path d="M6 8h12l-1 12H7z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>,
  entrenador: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" /></>,
  mt: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="2.5" /></>,
  movimiento: <path d="M13 3 5 14h6l-1 7 8-11h-6z" />,
  hierbaOscura: <path d="M2 20h20M4.5 20c0-5-1-9-2.5-12M8 20c0-6 0-11 2-15M11.5 20c0-5 1-9 3-12M15 20c0-6 1-11 4-14M18.5 20c0-4 1-7 3-9M6.5 20c.5-3 1.5-5 3-6.5M13.5 20c.3-3 1.3-5.5 3-7" />,
  hierbaMovimiento: <path d="M3 20h18M7 20c0-4-1-7-3-9M11 20c0-5 0-8 2-11M15 20c0-4 1-7 4-9M4 5l1.5 2M11.5 2.5V5M19 4.5l-1.5 2" />,
  caminando: <path d="M8 3c1.7 0 2.8 1.8 2.8 4.3S9.7 12 8 12 5.2 9.8 5.2 7.3 6.3 3 8 3ZM6 14.5h4V16a2 2 0 0 1-4 0ZM16 7c1.7 0 2.8 1.8 2.8 4.3S17.7 16 16 16s-2.8-2.2-2.8-4.7S14.3 7 16 7ZM14 18.5h4V20a2 2 0 0 1-4 0Z" />,
  surf: <path d="M2 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 20c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M7 10c0-3 2-5 5-5 2 0 3.5 1 4 3-1.5-.6-3.4 0-3.4 2" />,
  surfSombra: (
    <>
      <path d="M2 20c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2" />
      <ellipse cx="12" cy="10" rx="8.5" ry="3.8" />
      <ellipse cx="12" cy="10" rx="3.5" ry="1.4" />
    </>
  ),
  cana: (
    <>
      <path d="M3 21 18 4M18 4c1.5 2.5 2 5.5 2 9v2.5a2 2 0 0 1-4 0" />
      <circle cx="7.5" cy="16.5" r="1.6" />
    </>
  ),
  canaSombra: (
    <>
      <path d="M3 15 15 3M15 3c1.5 2 2 5 2 9v5" />
      <ellipse cx="17" cy="18" rx="5" ry="2.4" />
      <circle cx="6" cy="12" r="1.4" />
    </>
  ),
  buceo: (
    <>
      <path d="M2 6c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M12 9v11m-4-4 4 4 4-4" />
      <circle cx="6" cy="13" r="1.5" />
      <circle cx="18" cy="11.5" r="1" />
    </>
  ),
  polvo: <path d="M3 19h18M5.5 19a3 3 0 0 1 .8-5.8 4.2 4.2 0 0 1 8-1.7 3.5 3.5 0 0 1 5.2 3.3A2.2 2.2 0 0 1 19 19M7 6h.01M11.5 4h.01M16 6.5h.01" />,
  charco: (
    <>
      <ellipse cx="12" cy="18.5" rx="9" ry="2.8" />
      <path d="M12 3c2.5 3.4 4 5.5 4 7.6a4 4 0 0 1-8 0C8 8.5 9.5 6.4 12 3Z" />
    </>
  ),
  aire: (
    <>
      <path d="M2 9c3.5-2.5 6.5-2 10 2 3.5-4 6.5-4.5 10-2" />
      <ellipse cx="12" cy="19" rx="5" ry="1.6" />
    </>
  ),
  claro: <path d="M2 20h20M4 20a8 8 0 0 1 16 0M9.5 20v-2.5a2.5 2.5 0 0 1 5 0V20M8 9.5 7 7.5M12 8V5.5M16 9.5l1-2" />,
  arbol: (
    <>
      <circle cx="10" cy="9" r="6" />
      <path d="M10 15v6M7 21h6M19 5l2-1M19 9h3M19 13l2 1" />
    </>
  ),
  roca: <path d="M3 19l3-8 5-4 6 2 4 10ZM11 7l1 4-2 3 2 5" />,
  radar: (
    <>
      <circle cx="6" cy="18" r="2" />
      <path d="M6 11a7 7 0 0 1 7 7M6 6a12 12 0 0 1 12 12" />
    </>
  ),
  manada: (
    <>
      <circle cx="5.5" cy="8" r="2.3" />
      <circle cx="12" cy="5.5" r="2.3" />
      <circle cx="18.5" cy="8" r="2.3" />
      <circle cx="8.5" cy="15.5" r="2.3" />
      <circle cx="15.5" cy="15.5" r="2.3" />
    </>
  ),
  especial: <path d="M11 4c.8 4.5 2.5 6.3 7 7-4.5.8-6.2 2.5-7 9-.8-6.5-2.5-8.2-7-9 4.5-.7 6.2-2.5 7-7ZM19 2.5v4M17 4.5h4" />,
  regalo: <path d="M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-2-4-6-3-5 0M12 7c2-4 6-3 5 0" />,
  fosil: <path d="M12 20a8 8 0 1 1 8-8c0 3.5-2.5 6-6 6a5 5 0 0 1-5-5c0-2.5 2-4 4-4a3 3 0 0 1 3 3c0 1.2-.8 2-2 2" />,
  corona: <path d="M4 17 3 7l5 4 4-6 4 6 5-4-1 10ZM4 21h16" />,
  gimnasio: (
    <>
      <path d="M2.5 10 12 4l9.5 6M5 10v10M19 10v10M3 20h18M9 14h6" />
      <circle cx="12" cy="14" r="3" />
    </>
  ),
  pokeEspacio: (
    <>
      <path d="M3 12h18c0 4.5-4 8-9 8s-9-3.5-9-8Z" />
      <circle cx="9" cy="8.5" r="1.6" />
      <circle cx="13" cy="7" r="1.6" />
      <circle cx="16.5" cy="9.5" r="1.2" />
    </>
  ),
  suelo: (
    <>
      <circle cx="12" cy="11" r="7" />
      <circle cx="12" cy="11" r="2.4" />
      <path d="M5 11h4.6m4.8 0H19M3 21h18" />
    </>
  ),
  oculto: (
    <>
      <circle cx="12" cy="11" r="7" strokeDasharray="3.2 2.7" />
      <circle cx="12" cy="11" r="2.4" />
      <path d="M3 21h18" />
    </>
  ),
  tienda: (
    <>
      <path d="M5 8h14l-1 12H6L5 8Z" />
      <path d="M9 8V6a3 3 0 0 1 6 0v2" />
    </>
  ),
  canje: <path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4ZM14 8v1.5M14 11.25v1.5M14 14.5V16" />,
  premio: (
    <>
      <circle cx="12" cy="15.5" r="5" />
      <path d="M8.5 11.8 6 3h4l2 5 2-5h4l-2.5 8.8" />
    </>
  ),
  recogida: (
    <>
      <ellipse cx="12" cy="16" rx="4.5" ry="3.8" />
      <circle cx="5.8" cy="10" r="1.8" />
      <circle cx="9.8" cy="6.3" r="1.8" />
      <circle cx="14.2" cy="6.3" r="1.8" />
      <circle cx="18.2" cy="10" r="1.8" />
    </>
  ),
  evento: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4M12 12.6l1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5 2.2-.3Z" />
    </>
  ),
}

export type NombreIcono = keyof typeof TRAZADOS

/** Icono de 24×24 con trazo de 2 (`.ic`), decorativo salvo que lleve título. */
export default function Icono({ nombre, className, titulo }: { nombre: NombreIcono; className?: string; titulo?: string }) {
  return (
    <svg className={className ? `ic ${className}` : "ic"} viewBox="0 0 24 24" fill="none"
      role={titulo ? "img" : undefined} aria-label={titulo} aria-hidden={titulo ? undefined : true}>
      {TRAZADOS[nombre]}
    </svg>
  )
}
