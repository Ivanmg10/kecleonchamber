/* Datos de las fichas de Pokémon (ronda 2). Fuente: WikiDex (CC BY-SA 3.0): fixtures Charmander/Pikachu, páginas de lugar y de movimiento de la caché.
   Tipos de la línea evolutiva: src/data/pokemon-search.json. */
(function () {
  const C4 = KC.charmander, R2 = KC.r2.charmander;
  /* Valores de Gen III: [potencia, precisión, PP, esEstado]. "Var." = depende de otros factores; "—" = no tiene;
     null en PP = la caché no da el valor de Gen III. Aplicadas las notas «antes de la X generación» de cada página. */
  window.MOVS = {
    "Arañazo": [40, 100, 35], "Gruñido": ["—", 100, 40, 1], "Ascuas": [40, 100, 25], "Pantalla de humo": ["—", 100, 20, 1],
    "Garra metal": [50, 95, 35], "Furia": [20, 100, 20], "Cara susto": ["—", 90, 10, 1], "Lanzallamas": [95, 100, 15],
    "Cuchillada": [70, 100, 20], "Furia dragón": ["—", 100, 10], "Giro fuego": [15, 70, 15],
    "Puño Certero": [150, 100, 20], "Garra Dragón": [80, 100, 15], "Tóxico": ["—", 85, 10, 1], "Poder Oculto": ["Var.", 100, 15],
    "Día Soleado": ["—", "—", 5, 1], "Protección": ["—", "—", 10, 1], "Frustración": ["Var.", 100, 20], "Cola férrea": [100, 75, 15],
    "Retroceso": ["Var.", 100, 20], "Excavar": [60, 100, 10], "Demolición": [75, 100, 15], "Doble equipo": ["—", "—", 15, 1],
    "Llamarada": [120, 85, 5], "Golpe aéreo": [60, "—", 20], "Daño secreto": [70, 100, 20], "Descanso": ["—", "—", null, 1],
    "Atracción": ["—", 100, 15, 1], "Sofoco": [140, 90, 5], "Corte": [50, 95, 30], "Fuerza": [80, 100, 15], "Golpe roca": [20, 100, 15],
    "Tambor": ["—", "—", 10, 1], "Poder pasado": [60, 100, 5], "Avalancha": [75, 90, 10], "Mordisco": [60, 100, 25], "Paliza": [10, 100, 10],
    "Enfado": [90, 100, 15], "Danza espada": ["—", "—", 30, 1], "Danza dragón": ["—", "—", 20, 1],
    "Contraataque": ["—", 100, 20], "Doble filo": [120, 100, 15], "Golpe cuerpo": [85, 100, 15], "Megapuño": [80, 85, 20],
    "Megapatada": [120, 75, 5], "Mimético": ["—", "—", 10, 1], "Sísmico": ["—", 100, 20], "Sustituto": ["—", "—", 10, 1],
    "Aguante": ["—", "—", 10, 1], "Bofetón lodo": [20, 100, 10], "Corte furia": [10, 95, 20], "Puño dinámico": [100, 50, 5],
    "Puño fuego": [75, 100, 15], "Rizo defensa": ["—", "—", 40, 1], "Ronquido": [40, 100, 15], "Sonámbulo": ["—", "—", 10, 1]
  };
  window.FICHAS = {
    charmander: {
      n: "Charmander", num: 4, cat: "Pokémon Lagartija", tipos: ["Fuego"],
      facts: [["Habilidad", "Mar Llamas"], ["Grupos huevo", "Monstruo · Dragón"], ["Sexo", "87,5 % ♂ · 12,5 % ♀"], ["Peso", "8,5 kg"], ["Altura", "0,6 m"]],
      stats: C4.stats,
      stages: [[{ p: "Charmander", n: 4, t: ["Fuego"] }], [{ p: "Charmeleon", n: 5, t: ["Fuego"], cond: "Nv. 16" }], [{ p: "Charizard", n: 6, t: ["Fuego", "Volador"], cond: "Nv. 36" }]],
      obt: [
        { m: "inicial", lugar: "Inicial", zona: "Laboratorio del Profesor Oak, Pueblo Paleta", per: { rojofuego: "nv. 5", verdehoja: "nv. 5" } },
        { m: "intercambio", lugar: "Intercambio", zona: "desde Rojo Fuego o Verde Hoja", per: { rubi: "si", zafiro: "si", esmeralda: "si" } }
      ],
      regional: { rojofuego: "#004", verdehoja: "#004" },
      mov: { nivel: C4.movimientos, mt: R2.mt, huevo: R2.huevo, tutor: R2.tutor }
    },
    pikachu: {
      n: "Pikachu", num: 25, cat: "Pokémon Ratón", tipos: ["Eléctrico"],
      facts: [["Habilidad", "Electricidad Estática"], ["Grupos huevo", "Campo · Hada"], ["Sexo", "50 % ♂ · 50 % ♀"], ["Peso", "6,0 kg"], ["Altura", "0,4 m"]],
      stats: [["PS", 35], ["Ataque", 55], ["Defensa", 30], ["At. esp.", 50], ["Def. esp.", 40], ["Velocidad", 90]],
      stages: [[{ p: "Pichu", n: 172, t: ["Eléctrico"] }], [{ p: "Pikachu", n: 25, t: ["Eléctrico"], cond: "Amistad" }], [{ p: "Raichu", n: 26, t: ["Eléctrico"], cond: "Piedra Trueno", item: "thunder-stone" }]],
      obt: [
        { m: "hierba", lugar: "Zona Safari", zona: "Sureste (entrada)", per: { rubi: { p: 5, lv: "25–27" }, zafiro: { p: 5, lv: "25–27" }, esmeralda: { p: 5, lv: "25–27" } } },
        { m: "hierba", lugar: "Zona Safari", zona: "Suroeste", per: { rubi: { p: 5, lv: "25–27" }, zafiro: { p: 5, lv: "25–27" }, esmeralda: { p: 5, lv: "25–27" } } },
        { m: "hierba", lugar: "Bosque Verde", zona: "", per: { rojofuego: { p: 5, lv: "3–5" }, verdehoja: { p: 5, lv: "3–5" } } },
        { m: "nd", lugar: "Central Energía", zona: "", per: { rojofuego: "nd", verdehoja: "nd" } }
      ],
      mov: null
    }
  };
  /* Ejemplos de ramas (WikiDex: páginas de Slowpoke y Eevee; solo las evoluciones que existen en Gen III). */
  window.EVO_DEMO = {
    slowpoke: [[{ p: "Slowpoke", n: 79, t: ["Agua", "Psíquico"] }], [{ p: "Slowbro", n: 80, t: ["Agua", "Psíquico"], cond: "Nv. 37" }, { p: "Slowking", n: 199, t: ["Agua", "Psíquico"], cond: "Intercambio con Roca del Rey", item: "kings-rock" }]],
    eevee: [[{ p: "Eevee", n: 133, t: ["Normal"] }], [{ p: "Vaporeon", n: 134, t: ["Agua"], cond: "Piedra Agua", item: "water-stone" }, { p: "Jolteon", n: 135, t: ["Eléctrico"], cond: "Piedra Trueno", item: "thunder-stone" }, { p: "Flareon", n: 136, t: ["Fuego"], cond: "Piedra Fuego", item: "fire-stone" }, { p: "Espeon", n: 196, t: ["Psíquico"], cond: "Amistad de día", time: "día" }, { p: "Umbreon", n: 197, t: ["Siniestro"], cond: "Amistad de noche", time: "noche" }]]
  };
})();
