import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getTranslations } from "next-intl/server"
import { getRegionByName } from "@/lib/api/pokeapi"
import { RegionContent } from "@/components/location/RegionContent"

interface PageParams {
  locale: string
  gen: string
  region: string
}

export async function generateMetadata({
  params,
}: {
  params: Promise<PageParams>
}): Promise<Metadata> {
  const { locale, region } = await params
  const t = await getTranslations({ locale, namespace: "location" })
  const regionData = await getRegionByName(region)
  if (!regionData) return { title: t("notFound") }
  return { title: regionData.names[locale as "es" | "en"] ?? regionData.names.en }
}

export default async function RegionPage({
  params,
}: {
  params: Promise<PageParams>
}) {
  const { locale, gen: genStr, region } = await params
  const selectedGen = parseInt(genStr)
  const regionData = await getRegionByName(region)

  if (!regionData) notFound()

  return (
    <RegionContent
      region={regionData}
      locale={locale}
      selectedGen={selectedGen}
    />
  )
}
