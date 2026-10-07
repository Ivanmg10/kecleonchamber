---
description: Revisa pokewiki y produce un plan de mejora (2 fases)
agent: build
model: opencode-go/qwen3.8-flash#xhigh
---

Contexto que te doy sobre el proyecto/página (si está vacío, ignóralo):

$ARGUMENTS

Ejecuta el pipeline para el proyecto pokewiki con los subagentes configurados.

FASE 1: lanza el subagente `project-reviewer` pidiéndole revisar TODO el proyecto.
Incluye en su prompt el contexto de arriba. Espera su resultado.

FASE 2: cuando termine, lanza el subagente `improvement-planner` pasándole los
hallazgos completos del revisor MÁS el contexto de arriba.

Al terminar, muéstrame el plan y usa la herramienta `question` para pedirme
aprobación. NO implementes nada todavía.
