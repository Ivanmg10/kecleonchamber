import { notFound } from "next/navigation"
import { GenProvider } from "@/components/context/GenContext"
import { Header } from "@/components/layout/Header"
import { PersistentCollage } from "@/components/layout/PersistentCollage"
import { GENERATIONS } from "@/lib/generations"

export default async function GenLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string; gen: string }>
}) {
  const { locale, gen: genStr } = await params
  const gen = parseInt(genStr)
  if (isNaN(gen) || !(GENERATIONS as readonly number[]).includes(gen)) {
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
