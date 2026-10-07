import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import { NextIntlClientProvider } from "next-intl"
import { getLocale } from "next-intl/server"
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

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  // Provider at the root so error/not-found boundaries (which render outside
  // [locale]/layout) still have intl context. Omitting `messages` inherits
  // them from the request config (same pattern as [locale]/layout).
  const locale = await getLocale()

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
          <NextIntlClientProvider locale={locale}>
            <HtmlLangSetter />
            {children}
          </NextIntlClientProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
