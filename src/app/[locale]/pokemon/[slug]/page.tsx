import { redirect } from "next/navigation"

export default async function PokemonRedirect({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}) {
  const { locale, slug } = await params
  redirect(`/${locale}/9/pokemon/${slug}`)
}
