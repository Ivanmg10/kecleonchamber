import assert from "node:assert/strict"
import { test } from "node:test"
import {
  eventoPorId, eventos, fichaLugar, fichaMovimiento, fichaObjeto, fichaPokemon, indiceLugares, indiceMovimientos,
  indiceObjetos, indicePokemon, indicePorSlug, lugaresPorSlug, objetosPorSlug, pokedexConFormas, slugDeLugar,
} from "./datos"

test("los índices y las fichas se reutilizan en memoria", () => {
  const charmander = fichaPokemon("charmander")
  const lanzallamas = fichaMovimiento("lanzallamas")
  assert.equal(charmander?.nacional, 4)
  assert.equal(lanzallamas?.slug, "lanzallamas")
  assert.equal(indicePokemon().length, 668)
  assert.equal(indiceMovimientos().size, 559)
  assert.equal(indicePorSlug().get("charmander")?.nacional, 4)
  assert.equal(fichaPokemon("charmander"), charmander)
  assert.equal(fichaMovimiento("lanzallamas"), lanzallamas)
})

test("las fichas rechazan slugs ajenos a sus índices", () => {
  for (const slug of ["../package", "nada"]) {
    assert.equal(fichaPokemon(slug), null)
    assert.equal(fichaMovimiento(slug), null)
    assert.equal(fichaLugar(slug), null)
    assert.equal(fichaObjeto(slug), null)
    assert.equal(eventoPorId(slug), null)
  }
})

test("los lectores de lugares, objetos y eventos reutilizan los datos y sus mapas", () => {
  const lugar = fichaLugar("cueva-granito")
  const objeto = fichaObjeto("pocion")
  const id = "pokemon-10-aniversario-g3"
  const evento = eventoPorId(id)
  assert.equal(lugar?.nombre, "Cueva Granito")
  assert.equal(objeto?.nombre, "Poción")
  assert.ok(evento)
  assert.equal(fichaLugar("cueva-granito"), lugar)
  assert.equal(fichaObjeto("pocion"), objeto)
  assert.equal(evento, eventos().find((e) => e.id === id))
  assert.equal(eventoPorId(id), evento)
  assert.equal(indiceLugares(), indiceLugares())
  assert.equal(indiceObjetos(), indiceObjetos())
  assert.equal(eventos(), eventos())
  assert.equal(lugaresPorSlug(), lugaresPorSlug())
  assert.equal(objetosPorSlug(), objetosPorSlug())
  assert.equal(lugaresPorSlug().get("cueva-granito"), indiceLugares().find((l) => l.slug === "cueva-granito"))
  assert.equal(objetosPorSlug().get("pocion"), indiceObjetos().find((o) => o.slug === "pocion"))
  assert.equal(slugDeLugar("Monte Luna/Monte Moon", "rojo"), "monte-luna-monte-moon")
  assert.equal(slugDeLugar("Cueva Cambiante", "rojofuego"), null)
})

test("la Pokédex conserva la especie y enlaza a la forma de cada juego", () => {
  for (const [juego, slug] of [
    ["esmeralda", "deoxys-velocidad"], ["rojofuego", "deoxys-ataque"],
    ["verdehoja", "deoxys-defensa"], ["rubi", "deoxys"], ["diamante", "deoxys"],
  ] as const) {
    const fila = pokedexConFormas(juego).find(({ nacional }) => nacional === 386)
    assert.equal(fila?.slug, slug, juego)
    assert.equal(fila.especie, "deoxys")
  }
  const platino = pokedexConFormas("platino")
  assert.equal(platino.find(({ especie }) => especie === "rotom")?.slug, "rotom")
  assert.equal(platino.find(({ especie }) => especie === "giratina")?.slug, "giratina")
  assert.equal(pokedexConFormas("platino"), platino)
})
