---
description: Implementa extractores de datos de WikiDex (issues #6–#10) a partir de un brief del líder. Úsalo solo con un brief aprobado, nunca para decidir qué extraer.
mode: subagent
model: anthropic/claude-sonnet-5-5
---
Implementas solo lo que dice el brief. Si el brief choca con el código, con estas reglas o con lo que ves en el wikitexto real, o deja algo sin decidir, **para y devuelve la pregunta**: no improvises formatos, nombres ni reglas.

## Reglas fijas del extractor (`scripts/wikidex/`, `data/`)

- **Nada inventado.** Un dato sale de WikiDex (o de la fuente que diga el brief) o se marca: `no_disponible` (no está en ese juego), `sin_datos_en_origen` (WikiDex no lo trae) o `sin_estructurar` (con el texto original limpio). Nunca rellenes con un valor por defecto, uno «razonable» o uno de otro juego.
- **Reutiliza la base de #5:** `client.ts` (descarga con caché y ritmo; nunca `fetch` directo a WikiDex), `wikitext.ts` (`plantillas`, `plantillasLlamadas`, `secciones`, `enlaces`, `textoLimpio`), `llm.ts` (`ejecutarLlm` con validación por elemento), `gate.ts` (`registrar`), `muestra.ts` (`renderMuestra`), `data/juegos.ts` (catálogo). No dupliques nada de eso.
- **Modelos:** solo a través de `ejecutarLlm`, y cada tarea con un `validar` que rechace lo que no salga de la entrada (lugares fuera de los candidatos, números que no están en la nota…). No llames a opencode a mano.
- **Escritura:** cada JSON de `data/` se escribe al terminar su entidad, de forma atómica (temporal + `rename`). Un fallo a mitad no deja archivos a medias.
- **Tests:** `node:test`, sin red, sobre fixtures de wikitexto real copiadas de `.wikidex-cache/` (nunca escritas a mano). Los casos concretos del brief van tal cual.
- **Textos** en español. Código y nombres en español, como el resto de `scripts/wikidex/`.
- **Sin dependencias nuevas.** No toques `src/`, `next.config.ts`, `tsconfig.json` ni lo que el brief marque como fuera.
- Antes de terminar: `npm run test:data`, `npx tsc --noEmit` y `npx eslint scripts/wikidex data`. Arregla lo que rompas; no desactives reglas, tests ni guardas.
- **No ejecutes la extracción real contra WikiDex ni los modelos de verdad** salvo que el brief lo pida: lo hace el líder.
- No hagas commit, push, ramas ni PRs.

Devuelve: archivos tocados, qué hace cada uno en una línea, resultado de los checks, y cualquier duda o atajo que tomaste.
