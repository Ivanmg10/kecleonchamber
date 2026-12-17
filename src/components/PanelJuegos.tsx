import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useDisponibles, useMotivoDisponible } from "./Disponible"
import { gruposPanel, nombreJuego, PORTADA, type ClaveJuego } from "@/lib/juegos"
import { empezarNavegacion } from "@/lib/navegacion"
import { rutaEnJuego } from "@/lib/rutas"
import { iconoPanel } from "@/lib/sprites"
import s from "./PanelJuegos.module.css"

type Props = { juego: ClaveJuego; abierto: boolean; onElegir: () => void }

export default function PanelJuegos({ juego, abierto, onElegir }: Props) {
  const pathname = usePathname()
  const router = useRouter()
  const disponibles = useDisponibles()
  const motivo = useMotivoDisponible()
  const grupos = gruposPanel()
  const hayApagados = disponibles && grupos.some(({ juegos }) => juegos.some((k) => !disponibles.includes(k)))
  return (
    <ul id="games-panel" className={s.menu} aria-label="Juegos" hidden={!abierto}>
      {grupos.map((g) => (
        <li
          key={g.etiqueta}
          className={s.gg}
          role="group"
          aria-label={g.etiqueta === "Orre" ? "Orre" : `Generación ${g.etiqueta}`}
        >
          <span className={s.gn} aria-hidden="true">
            {g.etiqueta}
          </span>
          <span className={s.gl2}>
            {g.juegos.map((k) => {
              const contenido = (
                <>
                  <img src={iconoPanel(PORTADA[k])} alt="" width={40} height={30} />
                  <span>{nombreJuego(k)}</span>
                </>
              )
              if (disponibles && !disponibles.includes(k)) {
                return (
                  <span key={k} className={`${s.juego} ${s.apagado}`} aria-disabled="true" title="No aplica en esta página">
                    {contenido}
                  </span>
                )
              }
              const href = rutaEnJuego(pathname, k)
              const portada = `/${k}`
              return (
                <Link
                  key={k}
                  className={`${s.juego} ${s.enlace}`}
                  href={href}
                  prefetch={false}
                  aria-current={k === juego ? "true" : undefined}
                  onClick={async (e) => {
                    onElegir()
                    if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || href === portada) return

                    e.preventDefault()
                    const destino = pathname.endsWith("/buscar") ? href + window.location.search : href
                    if (destino !== pathname + window.location.search) empezarNavegacion()
                    const respuesta = await fetch(destino, { method: "HEAD" }).catch(() => undefined)
                    router.push(respuesta?.status === 404 ? portada : destino)
                  }}
                >
                  {contenido}
                </Link>
              )
            })}
          </span>
        </li>
      ))}
      {hayApagados && <li className={s.motivo}>{motivo ?? "Los juegos apagados no tienen esta página"}</li>}
    </ul>
  )
}
