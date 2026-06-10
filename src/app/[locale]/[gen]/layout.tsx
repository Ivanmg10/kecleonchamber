import { notFound } from "next/navigation"
import { GenProvider } from "@/components/context/GenContext"
import { Header } from "@/components/layout/Header"
import { PersistentCollage } from "@/components/layout/PersistentCollage"

export default async function GenLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string; gen: string }>
}) {
  const { locale, gen: genStr } = await params
  const gen = parseInt(genStr)
  if (isNaN(gen) || gen < 1 || gen > 9) {
    notFound()
  }

  return (
    <GenProvider gen={gen}>
      <PersistentCollage gen={gen} locale={locale} />
      <Header />
      {children}
    </GenProvider>
  )
}
