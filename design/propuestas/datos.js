/* Datos reales para los prototipos (WikiDex, CC BY-SA 3.0), extraídos de la caché local.
   Lo que no es dato de WikiDex va marcado: EJEMPLO = estado de partida inventado para enseñar el tracker.
   Nombres de lugar: WikiDex guarda nombre antiguo/actual ("Pueblo Raíz Chica/Villa Raíz");
   aquí se usa el actual y el nombre exacto de Gen III queda para el dataset (#7). */
window.KC = {
  ediciones: [
    { k: "rubi", n: "Rubí", ab: "R", color: "#b8282f", deep: "#7d1519", gen: 3 },
    { k: "zafiro", n: "Zafiro", ab: "Z", color: "#2756a6", deep: "#173a76", gen: 3 },
    { k: "esmeralda", n: "Esmeralda", ab: "E", color: "#177a4f", deep: "#0f5537", gen: 3 },
    { k: "rojofuego", n: "Rojo Fuego", ab: "RF", color: "#c2401f", deep: "#86290f", gen: 3 },
    { k: "verdehoja", n: "Verde Hoja", ab: "VH", color: "#3f7f22", deep: "#2a5916", gen: 3 }
  ],
  hoenn: {
    pokedex: 202,
    gimnasios: [
      { n: 1, ciudad: "Ciudad Férrica", lider: "Petra", medalla: "Medalla Piedra", tipo: "Roca" },
      { n: 2, ciudad: "Pueblo Azuliza", lider: "Marcial", medalla: "Medalla Puño", tipo: "Lucha" },
      { n: 3, ciudad: "Ciudad Malvalona", lider: "Erico", medalla: "Medalla Dinamo", tipo: "Eléctrico" },
      { n: 4, ciudad: "Pueblo Lavacalda", lider: "Candela", medalla: "Medalla Calor", tipo: "Fuego" },
      { n: 5, ciudad: "Ciudad Petalia", lider: "Norman", medalla: "Medalla Equilibrio", tipo: "Normal" },
      { n: 6, ciudad: "Ciudad Arborada", lider: "Alana", medalla: "Medalla Pluma", tipo: "Volador" },
      { n: 7, ciudad: "Ciudad Algaria", lider: "Vito y Leti", medalla: "Medalla Mente", tipo: "Psíquico" },
      { n: 8, ciudad: "Arrecípolis", lider: { rubi: "Plubio", zafiro: "Plubio", esmeralda: "Galano" }, medalla: "Medalla Lluvia", tipo: "Agua" }
    ],
    // Primer tramo de la partida, en orden de juego (hacia la Medalla Piedra).
    capitulo1: ["Villa Raíz", "Ruta 101", "Pueblo Escaso", "Ruta 103", "Ruta 102", "Ciudad Petalia", "Ruta 104 (sur)", "Bosque Petalia", "Ruta 104 (norte)", "Ciudad Férrica"],
    capitulo2: ["Ruta 116", "Túnel Fervergal", "Ruta 104 (Casa del Sr. Arenque)", "Pueblo Azuliza", "Cueva Granito"],
    rutas: ["Ruta 101", "Ruta 102", "Ruta 103", "Ruta 104", "Ruta 105", "Ruta 106", "Ruta 107", "Ruta 108", "Ruta 109", "Ruta 110", "Ruta 111", "Ruta 112", "Ruta 113", "Ruta 114", "Ruta 115", "Ruta 116", "Ruta 117", "Ruta 118", "Ruta 119", "Ruta 120", "Ruta 121", "Ruta 122", "Ruta 123", "Ruta 124", "Ruta 125", "Ruta 126", "Ruta 127", "Ruta 128", "Ruta 129", "Ruta 130", "Ruta 131", "Ruta 132", "Ruta 133", "Ruta 134"]
  },
  ruta104: {
    nombre: "Ruta 104",
    region: "Hoenn",
    tipo: "Ruta terrestre y marítima",
    ediciones: ["rubi", "zafiro", "esmeralda"],
    resumen: "Une Ciudad Petalia con Ciudad Férrica. El Bosque Petalia la parte en dos.",
    conexiones: [
      { dir: "Norte", a: "Ciudad Férrica" },
      { dir: "Este", a: "Ciudad Petalia" },
      { dir: "Sur", a: "Ruta 105", nota: "por mar, con Surf" }
    ],
    dentro: [
      { a: "Bosque Petalia", nota: "divide la ruta en sur y norte" },
      { a: "Floristería Pitiminí", nota: "bayas y plantas" },
      { a: "Casa del Sr. Arenque", nota: "barco a Pueblo Azuliza y Ciudad Portual" }
    ],
    // [método, especie, nº nacional, [R,Z,E], niveles, %, condición]
    encuentros: [
      ["hierba", "Zigzagoon", 263, [1, 1, 0], "4–5", 50, ""],
      ["hierba", "Poochyena", 261, [0, 0, 1], "4–5", 40, ""],
      ["hierba", "Wurmple", 265, [1, 1, 0], "4–5", 30, ""],
      ["hierba", "Wurmple", 265, [0, 0, 1], "4–5", 20, ""],
      ["hierba", "Marill", 183, [0, 0, 1], "4–5", 20, ""],
      ["hierba", "Taillow", 276, [1, 1, 1], "4–5", 10, ""],
      ["hierba", "Wingull", 278, [1, 1, 1], "3–5", 10, ""],
      ["surf", "Wingull", 278, [1, 1, 1], "10–30", 95, ""],
      ["surf", "Pelipper", 279, [1, 1, 1], "25–30", 5, ""],
      ["pesca", "Magikarp", 129, [1, 1, 1], "5–10", 100, "Caña vieja"],
      ["pesca", "Magikarp", 129, [1, 1, 1], "10–30", 100, "Caña buena"],
      ["pesca", "Magikarp", 129, [1, 1, 1], "20–45", 100, "Supercaña"]
    ],
    objetos: [
      ["Sur", "Baya Aranja ×2", "Cerca de la entrada al Bosque Petalia", ""],
      ["Sur", "Baya Meloc ×2", "Cerca de la entrada al Bosque Petalia", ""],
      ["Sur", "Poké Ball", "Al salir por la salida sureste del Bosque Petalia", ""],
      ["Sur", "Poción", "Al noroeste de los pescadores, junto a las escaleras", "Oculto"],
      ["Sur", "Escama corazón", "Una casilla a la derecha y cinco abajo del Pescador Darian", "Oculto"],
      ["Sur", "Antídoto", "Al lado del chico que pisa la arena", "Oculto"],
      ["Norte", "MT09 Recurrente", "Te la da un chico a la salida norte del bosque", "Regalo"],
      ["Norte", "Baya Aranja ×2", "Debajo de la floristería", ""],
      ["Norte", "Baya Zreza ×2", "Debajo de la floristería", ""],
      ["Norte", "Poké Ball", "Al norte de la Floristería Pitiminí", "Oculto"],
      ["Norte", "Poción", "Al norte de la Floristería Pitiminí", ""],
      ["Norte", "Superpoción", "Al norte de la Floristería Pitiminí", "Oculto"],
      ["Norte", "Precisión X", "Pasada la Chica Herminia", "Corte"],
      ["Norte", "Más PP", "Al este del lago", "Surf"],
      ["Norte", "Baya Atania", "Te la da una anciana al noreste del lago", "Regalo"]
    ],
    entrenadores: {
      rz: [["Joven", "Berto", "128", [["Seedot", 6], ["Taillow", 8]]], ["Niño bien", "Gustavo", "1.400", [["Zigzagoon", 7]]], ["Damisela", "Cintia", "1.400", [["Zigzagoon", 7]]], ["Chica", "Herminia", "112", [["Lotad", 7], ["Shroomish", 7]]], ["Gemelas", "Gina y Mía", "192", [["Lotad", 8], ["Seedot", 8]]], ["Pescador", "Iván", "240", [["Magikarp", 6], ["Magikarp", 6], ["Magikarp", 6]]]],
      e: [["Joven", "Berto", "112", [["Zigzagoon", 5], ["Seedot", 7]]], ["Damisela", "Cintia", "1.400", [["Zigzagoon", 7]]], ["Pescador", "Darian", "360", [["Magikarp", 9]]], ["Niño bien", "Dani", "1.400", [["Zigzagoon", 7]]], ["Chica", "Herminia", "96", [["Lotad", 6], ["Shroomish", 6]]], ["Gemelas", "Gina y Mini", "144", [["Lotad", 6], ["Seedot", 6]]], ["Pescador", "Ivano", "280", [["Magikarp", 5], ["Magikarp", 6], ["Magikarp", 7]]]]
    }
  },
  charmander: {
    n: "Charmander", num: 4, tipos: ["Fuego"], categoria: "Pokémon Lagartija", habilidad: "Mar Llamas",
    grupos: ["Monstruo", "Dragón"], sexo: "87,5 % macho · 12,5 % hembra", peso: "8,5 kg", altura: "0,6 m",
    stats: [["PS", 39], ["Ataque", 52], ["Defensa", 43], ["At. esp.", 60], ["Def. esp.", 50], ["Velocidad", 65]],
    evolucion: [["Charmander", 4, ""], ["Charmeleon", 5, "nv. 16"], ["Charizard", 6, "nv. 36"]],
    obtencion: {
      rubi: { metodo: "Intercambio", donde: "Desde Rojo Fuego o Verde Hoja", nivel: "", esta: false },
      zafiro: { metodo: "Intercambio", donde: "Desde Rojo Fuego o Verde Hoja", nivel: "", esta: false },
      esmeralda: { metodo: "Intercambio", donde: "Desde Rojo Fuego o Verde Hoja", nivel: "", esta: false },
      rojofuego: { metodo: "Inicial", donde: "Laboratorio del Profesor Oak, Pueblo Paleta. Solo uno.", nivel: "5", esta: true },
      verdehoja: { metodo: "Inicial", donde: "Laboratorio del Profesor Oak, Pueblo Paleta. Solo uno.", nivel: "5", esta: true }
    },
    mtGen3: ["MT01", "MT02", "MT06", "MT10", "MT11", "MT17", "MT21", "MT23", "MT27", "MT28", "MT31", "MT32", "MT35", "MT38", "MT40", "MT42", "MT43", "MT44", "MT45", "MT50", "MO01", "MO04", "MO06"],
    // [nivel, movimiento, tipo, clase]
    movimientos: {
      rze: [[1, "Arañazo", "Normal", "Físico"], [1, "Gruñido", "Normal", "Estado"], [7, "Ascuas", "Fuego", "Especial"], [13, "Pantalla de humo", "Normal", "Estado"], [19, "Furia", "Normal", "Físico"], [25, "Cara susto", "Normal", "Estado"], [31, "Lanzallamas", "Fuego", "Especial"], [37, "Cuchillada", "Normal", "Físico"], [43, "Furia dragón", "Dragón", "Especial"], [49, "Giro fuego", "Fuego", "Especial"]],
      rfvh: [[1, "Arañazo", "Normal", "Físico"], [1, "Gruñido", "Normal", "Estado"], [7, "Ascuas", "Fuego", "Especial"], [13, "Garra metal", "Acero", "Físico"], [19, "Pantalla de humo", "Normal", "Estado"], [25, "Cara susto", "Normal", "Estado"], [31, "Lanzallamas", "Fuego", "Especial"], [37, "Cuchillada", "Normal", "Físico"], [43, "Furia dragón", "Dragón", "Especial"], [49, "Giro fuego", "Fuego", "Especial"]]
    }
  },
  // Categorías de WikiDex (caché local). Nombre actual cuando WikiDex guarda "antiguo/actual".
  hoennLugares: {
    ciudades: ["Ciudad Algaria", "Ciudad Arborada", "Arrecípolis", "Ciudad Calagua", "Ciudad Férrica", "Ciudad Colosalia", "Ciudad Malvalona", "Ciudad Petalia", "Ciudad Portual"],
    pueblos: ["Pueblo Azuliza", "Pueblo Escaso", "Pueblo Lavacalda", "Pueblo Oromar", "Pueblo Pardal", "Villa Raíz", "Pueblo Verdegal"],
    cuevas: ["Cueva Ancestral", "Cámara Sellada", "Cueva Cambiante", "Cascada Meteoro", "Caverna Abisal", "Cueva Cardumen", "Cueva Insular", "Cueva Granito", "Gruta Desértica", "Gruta Solar", "Cueva Marina", "Monte Pírico", "Ruinas del Desierto", "Calle Victoria", "Senda Ígnea", "Cueva Taller", "Cueva Terrena", "Tumba Antigua", "Túnel Fervergal"],
    bosquesIslas: ["Bosque Petalia", "Isla Espejismo", "Isla del Sur", "Isla Origen", "Isla Suprema"]
  },
  // EJEMPLO: estado de una partida para enseñar el tracker (no es dato de WikiDex).
  ejemploPartida: { edicion: "esmeralda", medallas: 0, capturados: 31, paradaActual: "Ruta 104 (norte)" }
};
