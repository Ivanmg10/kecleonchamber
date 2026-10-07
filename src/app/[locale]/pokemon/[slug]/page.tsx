import { redirect } from "next/navigation"
import { resolveLastGen } from "@/lib/last-gen"

export default async function PokemonRedirect({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}) {
  const { locale, slug } = await params
  const gen = await resolveLastGen()
  redirect(`/${locale}/${gen}/pokemon/${slug}`)
}
