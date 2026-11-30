/* Ficha de Pokémon (ronda 2): plantilla común. La página define <body data-poke="charmander|pikachu">.
   Todo lo que enseña es de la edición elegida arriba. */
(function () {
  const M = window.MOVS;
  const $ = (id) => document.getElementById(id);
  const num3 = (n) => String(n).padStart(3, "0");
  const grp = (k) => (k === "rojofuego" || k === "verdehoja" ? "rfvh" : "rze");
  const PHYS = ["Normal", "Lucha", "Volador", "Tierra", "Roca", "Bicho", "Fantasma", "Veneno", "Acero"];
  const clsOf = (name, type) => { const m = M[name]; if (!m) return ""; return m[3] ? "Estado" : PHYS.includes(type) ? "Físico" : "Especial"; };
  const tcol = (t) => { const s = document.createElement("span"); s.innerHTML = C.type(t); return s.firstChild.style.getPropertyValue("--t"); };
  const PAGE = { 4: "charmander.html", 25: "pikachu.html" };
  const href = (n) => PAGE[n] || "#";

  /* ── Evolución: etapas como en la app (columnas, una tarjeta por rama); 5 ramas o más en estrella ── */
  const card = (s, ed, here) => `<a class="evo-card${s.n === here ? " here" : ""}" href="${href(s.n)}" ${s.n === here ? 'aria-current="page"' : ""}>${C.img(C.sprite(s.n, ed), "", window.innerWidth >= 640 ? 128 : 64)}<span class="evo-n"><b>${s.p}</b><small>#${num3(s.n)}</small></span><span class="evo-t">${s.t.map(C.type).join("")}</span></a>`;
  const cond = (s) => `<small>${s.item ? C.img(C.item(s.item), "", 30) : ""}${s.time ? C.svg(s.time === "día" ? C.I.sol : C.I.luna, "ic tod", s.time) : ""}${s.cond}</small>`;
  window.evoTree = function (stages, ed, here) {
    if (stages.length === 2 && stages[1].length >= 5) {
      const R = 210, n = stages[1].length;
      return `<div class="evo-star" style="--r:${R}px">${stages[1].map((s, i) => { const a = (i / n) * 2 * Math.PI - Math.PI / 2; return `<div class="evo-sat" style="--x:${Math.cos(a) * R}px;--y:${Math.sin(a) * R}px;--a:${a}rad">${card(s, ed, here)}${cond(s)}</div>`; }).join("")}<svg class="evo-rays" viewBox="-260 -260 520 520" aria-hidden="true">${stages[1].map((_, i) => { const a = (i / n) * 2 * Math.PI - Math.PI / 2; return `<line x1="${Math.cos(a) * 70}" y1="${Math.sin(a) * 70}" x2="${Math.cos(a) * (R - 80)}" y2="${Math.sin(a) * (R - 80)}"/>`; }).join("")}</svg><div class="evo-hub">${card(stages[0][0], ed, here)}</div></div>`;
    }
    return `<div class="evo-row">` + stages.map((stage, d) => {
      const next = stages[d + 1];
      return `<div class="evo-col">${stage.map((s) => card(s, ed, here)).join("")}</div>`
        + (next ? `<div class="evo-col arrows">${next.map((s) => `<div class="evo-arrow">${C.svg(C.I.flecha)}${cond(s)}</div>`).join("")}</div>` : "");
    }).join("") + `</div>`;
  };
  if (!document.body.dataset.poke) return;
  const P = FICHAS[document.body.dataset.poke];

  /* ── Cabecera ── */
  document.title = `${P.n} · The Kecleon Chamber`;
  $("nm").textContent = P.n;
  $("cat").textContent = P.cat;
  $("chips").innerHTML = P.tipos.map(C.type).join("");
  $("facts").innerHTML = P.facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
  $("catno").innerHTML = `${num3(P.num)}<small>Nacional</small>`;
  $("catno").setAttribute("aria-label", `Número nacional ${num3(P.num)}`);

  /* ── Características: la barra es el zigzag de Kecleon ── */
  $("stats").innerHTML = P.stats.map(([k, v]) => `<div class="st"><span>${k}</span><span class="v">${v}</span><span class="zb" aria-hidden="true"><i style="--w:${Math.round(v / 160 * 100)}%"></i></span></div>`).join("");

  /* ── Lista lateral ── */
  const DEX = [[1, "Bulbasaur"], [2, "Ivysaur"], [3, "Venusaur"], [4, "Charmander"], [5, "Charmeleon"], [6, "Charizard"], [7, "Squirtle"], [8, "Wartortle"], [9, "Blastoise"], [25, "Pikachu"], [26, "Raichu"]];
  $("list").innerHTML = `<h2>Pokédex nacional <span class="mono">386</span></h2><ul>`
    + DEX.map(([n, nm]) => `<li><a href="${href(n)}" ${n === P.num ? 'aria-current="page"' : ""}>${C.img(C.icon(n), "", 32)}<span class="no">#${num3(n)}</span><span class="nm">${nm}</span></a></li>`).join("") + `</ul>`;
  $("back").innerHTML = C.svg(C.I.volver) + "Pokédex nacional";

  /* ── Obtención en la edición elegida ── */
  const TRADE = '<path d="M4 8h14m-4-4 4 4-4 4M20 16H6m4-4-4 4 4 4"/>';
  function obtIcon(r) {
    if (r.m === "hierba") return C.svg(C.I.hierba, "ic", "En la hierba");
    if (r.m === "inicial") return C.img(C.item("poke-ball"), "Pokémon inicial", 30);
    if (r.m === "intercambio") return C.svg(TRADE, "ic", "Intercambio");
    return C.svg(C.I.lugar, "ic", "Lugar");
  }
  function renderObt(ed) {
    const rows = P.obt.filter((r) => r.per[ed] != null);
    const val = (v) => (v === "si" ? "" : v === "nd" ? '<span class="nd">Sin datos en origen</span>' : typeof v === "string" ? `<span class="mono">${v}</span>`
      : `<span class="rate"><b>${v.p} %</b><i style="--w:${v.p}%"></i></span><span class="mono lvl">nv. ${v.lv}</span>`);
    $("obt").innerHTML = rows.length
      ? `<ul class="obt-list">` + rows.map((r) => `<li class="${r.m === "hierba" ? "m-hierba" : ""}"><span class="oi">${obtIcon(r)}</span><span><b>${r.lugar}</b>${r.zona ? `<small>${r.zona}</small>` : ""}</span><span class="ov">${val(r.per[ed])}</span></li>`).join("") + `</ul>`
      : `<p class="state"><b>No está en este juego</b>${P.n} no se puede conseguir en ${C.ED[ed].n}.</p>`;
    if (P.regional) $("obt").insertAdjacentHTML("beforeend", `<p class="also">Pokédex regional de ${C.ED[ed].n}: ${P.regional[ed] || "no aparece"}.</p>`);
  }

  /* ── Movimientos: tarjeta con el color del tipo y el símbolo de clase grande ── */
  function cards(rows, preLabel) {
    return `<ol class="mvd">` + rows.map((r) => {
      const c = clsOf(r.name, r.type), m = M[r.name];
      const nums = m ? [["Pot.", m[0]], ["Prec.", m[1]], ["PP", m[2] == null ? "?" : m[2]]].map(([k, v]) => `<span><small>${k}</small> ${v}</span>`).join("") : `<span class="nd-row">Sin datos en origen</span>`;
      return `<li style="--t:${tcol(r.type)}${c ? `;--sym:url('${CATSYM[c]}')` : ""}">${preLabel ? `<span class="pre"><small>${preLabel}</small>${r.pre}</span>` : ""}<span class="nm"><b>${r.name}</b><small>${r.type}${c ? " · " + c : ""}</small></span><span class="nums">${nums}</span></li>`;
    }).join("") + `</ol>`;
  }
  function renderMoves(ed) {
    if (!P.mov) {
      $("moves").innerHTML = `<p class="state"><b>Sin datos en origen</b>La caché de WikiDex aún no tiene los movimientos de ${P.n} en la tercera generación (el anexo «Movimientos por nivel/G3»).</p>`;
      return;
    }
    const mv = P.mov;
    const tut = mv.tutor.filter(([, , eds]) => eds.split(" ").includes(C.ED[ed].ab)).map(([name, type]) => ({ name, type }));
    $("moves").innerHTML =
      `<h3>Por nivel</h3>${cards(mv.nivel[grp(ed)].map(([pre, name, type]) => ({ pre, name, type })), "Nv.")}`
      + `<h3>MT y MO</h3>${cards(mv.mt.map(([pre, name, type]) => ({ pre, name, type })), "MT")}`
      + `<h3>Huevo</h3>${cards(mv.huevo.map(([name, type]) => ({ name, type })), "")}`
      + `<h3>Tutor</h3>` + (tut.length ? cards(tut, "") : `<p class="state"><b>No está en este juego</b>En ${C.ED[ed].n} no hay tutores de movimientos para ${P.n}.</p>`);
  }

  C.mountBar({ search: true });
  C.visit({ href: `${document.body.dataset.poke}.html`, name: P.n, kind: "Pokémon", icon: P.num });
  C.onEd((ed) => {
    $("stage").innerHTML = C.img(C.sprite(P.num, ed), `${P.n} en ${C.ED[ed].n}`, 128);
    $("evo").innerHTML = evoTree(P.stages, ed, P.num);
    renderObt(ed); renderMoves(ed); C.paint();
  });
})();
