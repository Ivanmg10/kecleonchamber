"use client"

import { usePathname } from "next/navigation"
import { useEffect } from "react"

export function HtmlLangSetter() {
  const pathname = usePathname()

  useEffect(() => {
    const locale = pathname.split("/")[1]
    if (locale && locale.length === 2) {
      document.documentElement.lang = locale
    }
  }, [pathname])

  return null
}
