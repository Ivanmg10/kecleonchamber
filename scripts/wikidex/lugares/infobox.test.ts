import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import path from "node:path"
import { test } from "node:test"
import { generacionesDeEncabezados, leerInfobox } from "./infobox"

const fixture = (nombre: string) => readFileSync(path.join(__dirname, "..", "fixtures", nombre + ".wikitext"), "utf8")

test("Ruta 104 extrae sus cuatro conexiones, imagen RZE y mapa, y descarta ROZA", () => {
  const datos = leerInfobox("Ruta 104", fixture("Ruta_104"))
  assert.deepEqual(datos.conexiones, [
    { nombre: "Ciudad Petalia", slug: "ciudad-petalia", direccion: "este" },
    { nombre: "Bosque Petalia", slug: "bosque-petalia", direccion: "centro" },
    { nombre: "Ciudad Férrica", slug: "ciudad-ferrica", direccion: "norte" },
    { nombre: "Ruta 105", slug: "ruta-105", direccion: "sur" },
  ])
  assert.deepEqual(datos.imagenes, [{ archivo: "Ruta 104.png", juegos: ["rubi", "zafiro", "esmeralda"] }])
  assert.equal(datos.mapa, "Ruta 104 mapa.gif")
  assert.deepEqual(datos.descartadas, ["imagen ROZA"])
})

test("Ruta 1 de Teselia conserva el título, la imagen sin sigla y los textos de enlace", () => {
  const datos = leerInfobox("Ruta 1 (Teselia)", fixture("Ruta_1_Teselia_"))
  assert.equal(datos.nombre, "Ruta 1 (Teselia)")
  assert.equal(datos.nombreHispano, null)
  assert.deepEqual(datos.imagenes, [{ archivo: "Ruta 1 Teselia.png", juegos: null }])
  assert.deepEqual(datos.conexiones, [
    { nombre: "Pueblo Arcilla", slug: "pueblo-arcilla", direccion: "sur" },
    { nombre: "Pueblo Terracota", slug: "pueblo-terracota", direccion: "norte" },
    { nombre: "Ruta 17", slug: "ruta-17-teselia", direccion: "suroeste" },
  ])
})

test("el Gimnasio de Ciudad Plateada descarta los tres campos de imagen", () => {
  const datos = leerInfobox("Gimnasio de Ciudad Plateada", fixture("Gimnasio_de_Ciudad_Plateada"))
  assert.deepEqual(datos.imagenes, [])
  assert.deepEqual(datos.descartadas, ["imagen anime", "imagen videojuego", "imagenmedalla"])
})

test("Cueva Granito encuentra su infobox después de Otros usos", () => {
  const datos = leerInfobox("Cueva Granito", fixture("Cueva_Granito"))
  assert.deepEqual(datos.imagenes, [
    { archivo: "Cueva Granito en Pokemon Esmeralda.png", juegos: ["esmeralda"] },
    { archivo: "Cueva Granito 2.png", juegos: ["rubi", "zafiro"] },
  ])
})

test("Ruta 1 de Kanto acepta las cuatro marcas principales y descarta LGPE", () => {
  const datos = leerInfobox("Ruta 1 (Kanto)", fixture("Ruta_1_Kanto_"))
  assert.deepEqual(datos.imagenes, [
    { archivo: "Ruta 1 HGSS.png", juegos: ["heartgold", "soulsilver"] },
    { archivo: "Ruta 1 RFVH.png", juegos: ["rojofuego", "verdehoja"] },
    { archivo: "Ruta 1 (OPC).png", juegos: ["oro", "plata", "cristal"] },
    { archivo: "Ruta 1 (RAAm).png", juegos: ["rojo", "azul", "amarillo"] },
  ])
  assert.deepEqual(datos.descartadas, ["imagen LGPE"])
})

test("resuelve las marcas de imagen de Negro 2 y Blanco 2", () => {
  const datos = leerInfobox("Ciudad Loza", "{{ciudad|imagen N2 = X.png|imagen B2 = Y.png}}")
  assert.deepEqual(datos.imagenes, [
    { archivo: "X.png", juegos: ["negro2"] },
    { archivo: "Y.png", juegos: ["blanco2"] },
  ])
  assert.deepEqual(datos.descartadas, [])
})

test("el selector de Cueva Ancestral conserva solo la imagen de tercera generación", () => {
  const datos = leerInfobox("Cueva Ancestral", `{{cueva
| imagen especial = Sí
| imagen = <div class="imageswitch_section imageswitch_image imageswitch_scale" style="font-size:90%;">[[Archivo:Entrada a la Cueva Ancestral RO.png|center|300x500px|Imagen de Cueva Ancestral]]
<div class="imageswitch_links" style="clear:both;">[[:Archivo:Entrada a la Cueva Ancestral RO.png|Rubí Omega]] • [[:Archivo:Entrada a la Cueva Ancestral ZA.png|Zafiro Alfa]] • [[:Archivo:Entrada_Cueva_Ancestral.png|Rubí, Zafiro y Esmeralda]]</div></div>
}}`)
  assert.deepEqual(datos.imagenes, [
    { archivo: "Entrada_Cueva_Ancestral.png", juegos: ["rubi", "zafiro", "esmeralda"] },
  ])
  assert.deepEqual(datos.descartadas, [])
})

test("el selector admite enlaces sin dos puntos y descarta el archivo si la etiqueta no dice juegos", () => {
  const datos = leerInfobox("Cueva Ancestral", `{{cueva
| imagen = <div class="imageswitch_links">[[Archivo:X.png|Tercera generación]] • [[Archivo:Y.png|Entrada]]</div>
}}`, ["rubi", "esmeralda"])
  assert.deepEqual(datos.imagenes, [{ archivo: "X.png", juegos: ["rubi", "esmeralda"] }])
  assert.deepEqual(datos.descartadas, ["Y.png"])
})

test("lee generaciones de plantillas y ordinales en texto o enlaces", () => {
  const generaciones = (campos: string) => leerInfobox("Cueva Granito", "{{cueva" + campos + "}}").generaciones
  assert.deepEqual(generaciones("|generaciones={{gen|3}} y {{gen|6}}"), [3, 6])
  assert.deepEqual(generaciones("|generaciones={{Gen|5}}"), [5])
  assert.deepEqual(generaciones("|generación=[[Cuarta generación|Cuarta]]"), [4])
  assert.deepEqual(generaciones("|generaciones=Séptima, {{gen|3}}, [[Tercera generación|Tercera]] y cuarta"), [3, 4, 7])
  assert.equal(generaciones("|generaciones=Desconocidas"), null)
  assert.equal(generaciones(""), null)
})

test("lee las generaciones de Mina Pirita después de la tabla de imágenes", () => {
  const datos = leerInfobox("Mina de Pirita/Mina Pirita", `{{Cueva
| nombre ha = Mina de Pirita
| nombre es = Mina Pirita
| nombreinglés = Oreburgh Mine
| imagen especial = Sí
| imagen = <nowiki />
{{{!}} style="text-align:center;"
{{!}} colspan="2" {{!}} [[Archivo:Mina Pirita (exterior).png|Mina Pirita|280px|border]]<br/><small>Acceso a la {{n|Mina de Pirita|Mina Pirita}} desde Ciudad Pirita</small>
{{!}}}
| región = Sinnoh
| lugares = [[Ciudad Pirita]] (norte)
| pisos = 2
| generaciones = {{gen|4}} {{gen|8}}
| mos = Ninguna
| mapa = Ciudad Pirita mapa.png
}}`)
  assert.deepEqual(datos.generaciones, [4, 8])
  assert.deepEqual(datos.imagenes, [])
})

test("una página sin infobox conserva los nombres del título y deja un aviso", () => {
  const datos = leerInfobox("Comparque/Parque Compi", "")
  assert.equal(datos.nombre, "Parque Compi")
  assert.equal(datos.nombreHispano, "Comparque")
  assert.deepEqual(datos.conexiones, [])
  assert.deepEqual(datos.imagenes, [])
  assert.equal(datos.mapa, null)
  assert.equal(datos.descartadas.length, 1)
})

test("las generaciones de los encabezados cuentan todos los ordinales del título", () => {
  const texto = "==== Primera, tercera y séptima generación ====\n=== Segunda y cuarta generación ===\n=== [[Quinta generación]] ===\n=== Personajes ==="
  assert.deepEqual(generacionesDeEncabezados(texto), [1, 2, 3, 4, 5, 7])
  assert.equal(generacionesDeEncabezados("== Pokémon =="), null)
})
