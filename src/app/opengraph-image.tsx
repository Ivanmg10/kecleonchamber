import { ImageResponse } from "next/og"
import { LOGO_CABEZA_D, LOGO_NOMBRE_D, LOGO_VIEWBOX } from "@/components/logoTrazos"

export const alt = "The Kecleon Chamber"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0f1311" }}>
        <svg width={776} height={300} viewBox={LOGO_VIEWBOX}>
          <path fill="#2a9d68" d={LOGO_CABEZA_D} />
          <path fill="#eef1ee" fillRule="evenodd" d={LOGO_NOMBRE_D} />
        </svg>
      </div>
    ),
    size,
  )
}
