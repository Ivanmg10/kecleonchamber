import assert from "node:assert/strict"
import { test } from "node:test"
import { clavesSup } from "./comun"
import { marcaDeEdicion, quitarMarca } from "./ediciones"

for (const [texto, juegos, marca] of [
  ["Se puede canjear en el [[Frente Batalla (Hoenn)|Frente Batalla]] por 64 [[PB]].{{Sup/3|E}}", ["esmeralda"], "(Esmeralda)"],
  ["… a partir del combate 36 ganado{{sup/3|RZ}}.", ["rubi", "zafiro"], "(Rubí y Zafiro)"],
  ["… (objeto oculto).{{Sup/4|Pt}}", ["platino"], "(Platino)"],
  ["Premio.{{sup/3|R}}{{sup/3|E}}", ["rubi", "esmeralda"], "(Rubí) (Esmeralda)"],
  ["… {{sup/4|HG}}<ref>Nota</ref>", ["heartgold"], "(HeartGold)"],
  ["Premio{{Sup/3|E}}<ref name='a'/> <ref>Nota</ref>.", ["esmeralda"], "(Esmeralda)"],
  ["Recompensa (Esmeralda).", ["esmeralda"], "(Esmeralda)"],
  ["Al sur (objeto oculto). Premio (Esmeralda).", ["esmeralda"], "(Esmeralda)"],
  ["Recompensa ({{RZ}})", ["rubi", "zafiro"], "(Rubí y Zafiro)"],
  ["Recompensa (en [[Pokémon Esmeralda|Esmeralda]]).", ["esmeralda"], "(en Esmeralda)"],
  ["Recompensa (en Pokémon Rubí y Zafiro).", ["rubi", "zafiro"], "(en Pokémon Rubí y Zafiro)"],
  ["Recompensa (sólo Negro 2).", ["negro2"], "(sólo Negro 2)"],
  ["Recompensa (Solamente en NB)", ["negro", "blanco"], "(Solamente en NB)"],
  ["Recompensa (Sólo Diamante y Perla).", ["diamante", "perla"], "(Sólo Diamante y Perla)"],
  ["Recompensa (HeartGold y SoulSilver).", ["heartgold", "soulsilver"], "(HeartGold y SoulSilver)"],
] as const) {
  test(`reconoce la marca final de «${texto}»`, () => {
    assert.deepEqual(marcaDeEdicion(texto), { juegos, marca })
  })
}

for (const texto of [
  "Zonas 1-5 del [[Rascacielos Negro]]{{sup/5|N2}}/[[Cavernogal Blanco]]{{sup/5|B2}}. Al completar…",
  "[[Growlithe]]{{sup/4|HG}}/[[Vulpix]]{{sup/4|SS}}.",
  "Vencer a Lirio (Negro) o Iris (Blanco).",
  "En la Cueva Ancestral (en Rubí/Zafiro) o un regalo de Plubio{{sup/3|E}}.",
  "[[Growlithe]]{{sup/4|HG}} o [[Vulpix]] (SoulSilver).",
  "Al sur (objeto oculto).",
  "Canje (solo en una ocasión).",
  "En la academia{{Sup/9|E}}",
  "Sin marca.",
]) {
  test(`no restringe «${texto}»`, () => {
    assert.equal(marcaDeEdicion(texto), null)
  })
}

for (const [texto, marca, esperado] of [
  ["Se puede canjear en el Frente Batalla por 64 PB. (Esmeralda)", "(Esmeralda)", "Se puede canjear en el Frente Batalla por 64 PB."],
  ["… a partir del combate 36 ganado (Rubí y Zafiro).", "(Rubí y Zafiro)", "… a partir del combate 36 ganado."],
  ["Premio  especial .", "(Esmeralda)", "Premio  especial ."],
  ["(Rubí) (Esmeralda) y premio (Rubí)(Esmeralda).", "(Rubí) (Esmeralda)", "(Rubí) (Esmeralda) y premio."],
]) {
  test(`quitarMarca en «${texto}»`, () => {
    assert.equal(quitarMarca(texto, marca), esperado)
  })
}

for (const [codigo, gen, juegos] of [
  ["RZ", 3, ["rubi", "zafiro"]], ["Pt", 4, ["platino"]], ["R", 1, ["rojo"]],
  ["R", 3, ["rubi"]], ["X", 3, null], ["E", 9, null], ["B2N2B2", 5, ["negro2", "blanco2"]],
] as const) {
  test(`clavesSup de ${codigo} en la generación ${gen}`, () => {
    assert.deepEqual(clavesSup(codigo, gen), juegos)
  })
}
