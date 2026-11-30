import type { Metadata } from "next"
import { Albert_Sans, Epilogue, Fragment_Mono } from "next/font/google"
import "./globals.css"

const epilogue = Epilogue({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-epilogue", display: "swap" })
const albert = Albert_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-albert", display: "swap" })
const fragment = Fragment_Mono({ subsets: ["latin"], weight: "400", variable: "--font-fragment", display: "swap" })

export const metadata: Metadata = {
  title: { default: "The Kecleon Chamber", template: "%s · The Kecleon Chamber" },
}

/** Aplica el tema guardado antes de pintar, para que no parpadee. */
const SCRIPT_TEMA = `try{var t=localStorage.getItem("kc:tema");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="es"
      data-theme="dark"
      className={`${epilogue.variable} ${albert.variable} ${fragment.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
