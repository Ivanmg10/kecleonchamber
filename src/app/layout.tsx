import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import { ThemeScript } from "@/components/theme/theme-script"
import { ThemeProvider } from "@/components/theme/ThemeProvider"
import { HtmlLangSetter } from "@/components/layout/HtmlLangSetter"
import "./globals.css"

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
})

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})

export const metadata: Metadata = {
  title: {
    template: "%s — PokéWiki",
    default: "PokéWiki",
  },
  description: "Complete Pokémon wiki",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
      </head>
      <body className="min-h-dvh bg-background text-foreground">
        <ThemeProvider>
          <HtmlLangSetter />
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}
