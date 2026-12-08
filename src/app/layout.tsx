import type { Metadata, Viewport } from "next"
import { Albert_Sans, Epilogue, Fragment_Mono } from "next/font/google"
import InicioCliente from "@/components/InicioCliente"
import { ConfiguracionMovimiento } from "@/components/EntradaAnimada"
import { SCRIPT_INICIO } from "@/lib/inicio"
import "./globals.css"

const epilogue = Epilogue({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-epilogue", display: "swap" })
const albert = Albert_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-albert", display: "swap" })
const fragment = Fragment_Mono({ subsets: ["latin"], weight: "400", variable: "--font-fragment", display: "swap" })

export const metadata: Metadata = {
  title: { default: "The Kecleon Chamber", template: "%s · The Kecleon Chamber" },
}

export const viewport: Viewport = { themeColor: "#0f1311" }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="es"
      data-theme="dark"
      className={`${epilogue.variable} ${albert.variable} ${fragment.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_INICIO }} />
      </head>
      <body><InicioCliente /><ConfiguracionMovimiento>{children}</ConfiguracionMovimiento></body>
    </html>
  )
}
