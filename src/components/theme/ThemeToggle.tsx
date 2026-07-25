"use client"

import { useState, useEffect } from "react"
import { useTranslations } from "next-intl"
import { useTheme } from "./ThemeProvider"
import { Sun, Moon } from "lucide-react"
import { Button } from "@/components/ui/button"

export function ThemeToggle() {
  const { resolvedTheme, toggleTheme } = useTheme()
  const t = useTranslations("theme")
  const [mounted, setMounted] = useState(false)

  useEffect(() => setMounted(true), [])

  if (!mounted) {
    return (
      <Button
        variant="ghost"
        size="icon-sm"
        disabled
        aria-label={t("switchToDark")}
      >
        <span className="size-4" />
      </Button>
    )
  }

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      onClick={toggleTheme}
      aria-label={
        resolvedTheme === "dark" ? t("switchToLight") : t("switchToDark")
      }
    >
      {resolvedTheme === "dark" ? (
        <Sun className="size-4" />
      ) : (
        <Moon className="size-4" />
      )}
    </Button>
  )
}
