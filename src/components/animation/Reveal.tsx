"use client"

import { motion, type Variants } from "framer-motion"
import { fadeUp } from "@/lib/animations"

interface RevealProps {
  children: React.ReactNode
  className?: string
  variants?: Variants
  delay?: number
  once?: boolean
}

export function Reveal({
  children,
  className,
  variants = fadeUp,
  delay,
  once = true,
}: RevealProps) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={{ once, margin: "-40px" }}
      variants={variants}
      transition={delay != null ? { delay } : undefined}
    >
      {children}
    </motion.div>
  )
}
