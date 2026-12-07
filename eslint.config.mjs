import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "design/**",
    ".wikidex-cache/**",
    "data-report/**",
  ]),
  // Sprites pixel art a tamaño entero desde PokeAPI/sprites: <img> nativo, sin optimizar (decisión #2).
  { rules: { "@next/next/no-img-element": "off" } },
]);

export default eslintConfig;
