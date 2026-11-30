/* The Kecleon Chamber · C ronda 2: runtime compartido (barra, edición, tema, sprites, recientes, pestañas, marcas, popovers). */
(function () {
  const KC = window.KC;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  };
  const svg = (inner, cls = "ic", label) => `<svg class="${cls}" viewBox="0 0 24 24" ${label ? `role="img" aria-label="${label}"><title>${label}</title>` : 'aria-hidden="true">'}${inner}</svg>`;
  const I = {
    buscar: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.8-4.8"/><circle cx="11.6" cy="9.4" r="2" fill="currentColor" stroke="none"/>',
    cerrar: '<path d="M6 6l12 12M18 6 6 18"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    volver: '<path d="M19 12H5m6-6-6 6 6 6"/>',
    flecha: '<path d="M5 12h14M12 5l7 7-7 7"/>',
    luna: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/>',
    sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    hierba: '<path d="M3 20h18M6 20c0-4-1-7-3-9M9 20c0-5 0-9 2-12M13 20c0-4 1-8 4-10M17 20c0-3 1-5 3-6"/>',
    surf: '<path d="M2 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 20c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M7 10c0-3 2-5 5-5 2 0 3.5 1 4 3-1.5-.6-3.4 0-3.4 2"/>',
    lugar: '<path d="M12 3v18M12 5h7l2 2.5-2 2.5h-7M12 12H5l-2 2.5L5 17h7"/>'
  };
  const LOGO = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7.1 8.3L7.2 8.4L7.2 8.6L7.3 8.7L7.4 8.8L7.6 8.9L7.8 8.9L7.9 8.9L8.1 8.9L8.3 8.9L8.5 8.8L8.7 8.7L8.8 8.6L8.9 8.4L9.0 8.2L9.1 8.0L9.1 7.7L9.1 7.5L9.0 7.2L8.9 7.0L8.7 6.8L8.5 6.6L8.3 6.4L8.0 6.3L7.7 6.3L7.4 6.3L7.0 6.3L6.7 6.4L6.4 6.6L6.2 6.8L5.9 7.1L5.8 7.5L5.6 7.8L5.6 8.3L5.6 8.7L5.7 9.1L5.9 9.5L6.2 9.8L6.5 10.2L6.9 10.4L7.3 10.7L7.8 10.8L8.4 10.8L8.9 10.7L9.4 10.6L9.9 10.3L10.4 9.9L10.8 9.5L11.1 8.9L11.3 8.3L11.4 7.7L11.4 7.0L11.3 6.3L11.1 5.6L10.7 5.0L10.1 4.4L9.5 3.9L8.8 3.5L8.0 3.3L7.1 3.2L6.2 3.3L5.3 3.5L4.4 3.9L3.6 4.5L2.9 5.2L2.3 6.1L1.9 7.0L1.7 8.1L1.6 9.2L1.7 10.4L2.0 11.6L2.4 12.8L3.1 13.9L4.0 15.2L5.1 16.3L6.6 17.5L8.4 18.6L10.6 19.6L13.4 20.3L16.8 20.8L21.0 20.8L20.9 17.9L18.2 18.0L14.9 17.7L12.3 17.1L10.3 16.3L8.7 15.4L7.4 14.5L6.5 13.6L5.7 12.7L5.2 11.8L4.8 11.0L4.6 10.2L4.5 9.4L4.5 8.8L4.6 8.1L4.8 7.6L5.1 7.1L5.4 6.7L5.8 6.4L6.2 6.2L6.6 6.0L7.0 5.9L7.3 5.9L7.7 6.0L8.0 6.1L8.3 6.3L8.6 6.5L8.8 6.7L8.9 7.0L9.0 7.2L9.0 7.4L9.0 7.7L9.0 7.9L8.9 8.1L8.8 8.2L8.7 8.4L8.5 8.5L8.4 8.6L8.3 8.6L8.1 8.6L8.0 8.6L7.9 8.6L7.8 8.6L7.7 8.5L7.6 8.5L7.5 8.4L7.5 8.3L7.5 8.3L7.5 8.2L7.5 8.1L7.5 8.1L7.5 8.0L7.5 8.0L7.5 7.9L7.5 7.9L7.6 7.9L7.6 7.8L7.6 7.8L7.7 7.8L7.7 7.8L7.7 7.8L7.7 7.8L7.7 7.8L7.8 7.8L7.8 7.8L7.8 7.8L7.8 7.8L7.8 7.8L7.8 7.8L7.8 7.8L7.9 7.9L7.9 7.9L7.9 7.9L7.9 7.9L7.9 7.9L7.9 7.9L7.9 8.0L7.9 8.0L7.9 8.0L7.9 8.0L7.9 8.0L7.8 8.0ZM22.40 19.38a1.45 1.45 0 1 0 -2.90 0a1.45 1.45 0 1 0 2.90 0ZM7.92 8.15a0.44 0.44 0 1 0 -0.88 0a0.44 0.44 0 1 0 0.88 0Z"/></svg>`;
  const TYPES = {
    normal: ["#A8A878", "#111511"], fuego: ["#F08030", "#111511"], agua: ["#6890F0", "#111511"], planta: ["#78C850", "#111511"],
    "eléctrico": ["#F8D030", "#111511"], hielo: ["#98D8D8", "#111511"], lucha: ["#C03028", "#ffffff"], veneno: ["#A040A0", "#ffffff"],
    tierra: ["#E0C068", "#111511"], volador: ["#A890F0", "#111511"], "psíquico": ["#F85888", "#111511"], bicho: ["#A8B820", "#111511"],
    roca: ["#B8A038", "#111511"], fantasma: ["#705898", "#ffffff"], "dragón": ["#7038F8", "#ffffff"], siniestro: ["#705848", "#ffffff"], acero: ["#B8B8D0", "#111511"]
  };
  const subs = [];
  const C = {
    I, svg, ed: store.get("kc-ed", "esmeralda"),
    MASCOT: { rubi: 383, zafiro: 382, esmeralda: 384, rojofuego: 6, verdehoja: 3, colosseum: 196, xd: 249 },
    GAMES: [["I", [["rojo", "Rojo", 6], ["azul", "Azul", 9], ["amarillo", "Amarillo", 25]]], ["II", [["oro", "Oro", 250], ["plata", "Plata", 249], ["cristal", "Cristal", 245]]], ["III", [["rubi", "Rubí", 383], ["zafiro", "Zafiro", 382], ["esmeralda", "Esmeralda", 384], ["rojofuego", "Rojo Fuego", 6], ["verdehoja", "Verde Hoja", 3]]], ["IV", [["diamante", "Diamante", 483], ["perla", "Perla", 484], ["platino", "Platino", 487], ["heartgold", "Oro HeartGold", 250], ["soulsilver", "Plata SoulSilver", 249]]], ["V", [["negro", "Negro", 643], ["blanco", "Blanco", 644], ["negro2", "Negro 2", 646], ["blanco2", "Blanco 2", 646]]], ["Orre", [["colosseum", "Colosseum", 196], ["xd", "XD", 249], ["battle-revolution", "Battle Revolution", 395]]]],
    GENS: [["I", "Rojo, Azul y Amarillo", [6, 9, 25]], ["II", "Oro, Plata y Cristal", [250, 249, 245]], ["III", "Rubí, Zafiro, Esmeralda, Rojo Fuego y Verde Hoja", [383, 382, 384]], ["IV", "Diamante, Perla, Platino, Oro HeartGold y Plata SoulSilver", [483, 484, 487]], ["V", "Negro, Blanco, Negro 2 y Blanco 2", [643, 644, 646]]],
    ORRE: [{ k: "colosseum", n: "Colosseum", ab: "C", color: "#c08a3e" }, { k: "xd", n: "XD", ab: "XD", color: "#4f7fb8" }],
    ED: Object.fromEntries([...KC.ediciones, { k: "colosseum", n: "Colosseum", ab: "C", color: "#c08a3e" }, { k: "xd", n: "XD", ab: "XD", color: "#4f7fb8" }].map((e) => [e.k, e])),
    marks: store.get("kc-c-marks", {}),
    esc: (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])),
    SPR: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites",
    GAME: { rubi: "ruby-sapphire", zafiro: "ruby-sapphire", esmeralda: "emerald", rojofuego: "firered-leafgreen", verdehoja: "firered-leafgreen" },
    sprite(n, ed = C.ed) { return `${C.SPR}/pokemon/versions/generation-iii/${C.GAME[ed]}/${n}.png`; },
    icon: (n) => `${C.SPR}/pokemon/versions/generation-iii/icons/${n}.png`,
    item: (slug) => `${C.SPR}/items/gen5/${slug}.png`,
    img(src, alt, size, cls = "") {
      return `<img class="px ${cls}" src="${src}" alt="${C.esc(alt)}" width="${size}" height="${size}" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'px-miss',title:'Sin sprite'},{style:'width:${size}px;height:${size}px'}))">`;
    },
    type(name) { const t = TYPES[String(name).toLowerCase()]; return `<span class="type" style="--t:${t[0]};--t-ink:${t[1]}">${C.esc(name)}</span>`; },
    TICK: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3"/></svg>`,
    onEd(fn) { subs.push(fn); fn(C.ed); },
    setEd(k, keep) { C.ed = k; if (!keep && KC.ediciones.some((e) => e.k === k)) store.set("kc-ed", k); document.documentElement.dataset.ed = k; subs.forEach((f) => f(k)); C.paint(); },
    paint() {
      document.querySelectorAll("[data-set-ed]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.setEd === C.ed)));
      document.querySelectorAll("[data-ed-name]").forEach((n) => { n.textContent = C.ED[C.ed].n; });
      document.querySelectorAll("[data-ed-label]").forEach((n) => { n.setAttribute("aria-label", n.dataset.edLabel.replace("{ed}", C.ED[C.ed].n)); });
      document.querySelectorAll("[data-ed-icon]").forEach((i) => { i.src = C.icon(C.MASCOT[C.ed]); });
      document.querySelectorAll(".games button").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.setEd === C.ed)));
    },
    visit(entry) {
      const list = store.get("kc-recent", []).filter((x) => x.href !== entry.href);
      list.unshift(entry); store.set("kc-recent", list.slice(0, 5));
    },
    recent: () => store.get("kc-recent", []),
    themeBtn() {
      const light = document.documentElement.dataset.theme === "light";
      return `<button class="ib" type="button" data-theme-toggle aria-label="${light ? "Cambiar a tema oscuro" : "Cambiar a tema claro"}">${svg(light ? I.luna : I.sol)}</button>`;
    },
    searchHTML() {
      return `<label class="q">${svg(I.buscar)}<input type="search" placeholder="Busca Pokémon, lugares u objetos" aria-label="Buscar"><kbd>/</kbd><span class="zz" aria-hidden="true"></span></label>`;
    },
    mountBar(opts = {}) {
      const bar = document.getElementById("bar");
      /* Un solo control: el juego que estás jugando. Los juegos se agrupan por generación dentro del panel. */
      const allowed = opts.eds || (opts.list || KC.ediciones).map((e) => e.k);
      const vii = (n) => `${C.SPR}/pokemon/versions/generation-vii/icons/${n}.png`;
      const groups = C.GAMES.map(([g, games]) => `<li class="gg" role="group" aria-label="${g === "Orre" ? "Orre" : "Generación " + g}"><span class="gn" aria-hidden="true">${g}</span><span class="gl2">${games.map(([k, name, mon]) => {
        const live = !!C.ED[k], ok = live && allowed.includes(k);
        return `<button type="button" ${ok ? `data-set-ed="${k}"` : `aria-disabled="true" title="${live ? "No aplica en esta página" : "Fuera del prototipo"}"`} aria-pressed="${k === C.ed}"><img src="${vii(mon)}" alt="" width="40" height="30"><span>${name}</span></button>`;
      }).join("")}</span></li>`).join("");
      bar.innerHTML = `<a class="brand" href="index.html" aria-label="The Kecleon Chamber, portada">${LOGO}<span>The Kecleon Chamber</span></a>`
        + (opts.search === false ? "" : C.searchHTML())
        + `<div class="right">`
        + (opts.search === false ? "" : `<button class="ib sopen" type="button" aria-label="Buscar" aria-expanded="false">${svg(I.buscar)}</button>`)
        + `<div class="genw"><button class="gen game" type="button" aria-controls="games-panel" aria-expanded="false" data-ed-label="Juego: {ed}. Cambiar de juego"><img class="px" data-ed-icon src="${C.icon(C.MASCOT[C.ed])}" alt="" width="32" height="32"><span class="gname" data-ed-name>${C.ED[C.ed].n}</span>${svg(I.chevron)}<span class="zz" aria-hidden="true"></span></button><ul class="menu games" id="games-panel" aria-label="Juegos" hidden>${groups}</ul></div>`
        + C.themeBtn() + `</div>`
        + (opts.search === false ? "" : `<div class="sover" hidden>${C.searchHTML()}<button class="ib sclose" type="button" aria-label="Cerrar búsqueda">${svg(I.cerrar)}</button></div>`);
    },
    /* Encuentros agrupados por especie + método + condición, una casilla por edición (R, Z, E). */
    groupEnc(list) {
      const out = [];
      for (const r of list) {
        const key = r[0] + r[1] + r[6];
        let g = out.find((x) => x.key === key);
        if (!g) { g = { key, m: r[0], name: r[1], num: r[2], cond: r[6], per: [null, null, null] }; out.push(g); }
        r[3].forEach((on, i) => { if (on) g.per[i] = { lv: r[4], p: r[5] }; });
      }
      return out;
    },
    /* Una celda se marca cuando su valor difiere del de la edición del lector. */
    cells(vals, i, fmt) {
      return vals.map((v, k) => `<td class="${k === i ? "me" : "other"}${v === "—" ? " off" : ""}${k !== i && v !== vals[i] ? " diff" : ""}">${fmt ? fmt(v, k) : v}</td>`).join("");
    },
    check(key, label) {
      const done = !!C.marks[key];
      return `<input class="chk" type="checkbox" id="${key}" data-mark="${key}" ${done ? "checked" : ""}><label class="box" for="${key}" aria-label="${C.esc(label)}"><i>${C.TICK}</i></label>`;
    }
  };
  document.documentElement.dataset.ed = C.ed;
  const closeMenus = () => document.querySelectorAll(".gen[aria-expanded=true]").forEach((b) => { const panel = b.nextElementSibling, back = panel.contains(document.activeElement); b.setAttribute("aria-expanded", "false"); panel.hidden = true; if (back) b.focus(); });
  const closePops = (except) => document.querySelectorAll(".mon[aria-expanded=true]").forEach((b) => { if (b !== except) b.setAttribute("aria-expanded", "false"); });
  const closeSearch = () => { const o = document.querySelector(".sover"); if (o && !o.hidden) { o.hidden = true; const b = document.querySelector(".sopen"); b.setAttribute("aria-expanded", "false"); b.focus(); } };
  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".mx-wrap[data-compare]").forEach((w) => {
      const n = w.querySelectorAll("thead th:not(.l):not(:first-child)").length;
      w.insertAdjacentHTML("beforebegin", `<button type="button" class="mx-all" aria-pressed="false" data-n="${n}">Comparar las ${n} ediciones</button>`);
    });
  });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-set-ed]");
    if (b && !b.disabled) { C.setEd(b.dataset.setEd); if (b.closest(".menu")) closeMenus(); }
    const th = e.target.closest("[data-theme-toggle]");
    if (th) {
      const r = document.documentElement;
      r.dataset.theme = r.dataset.theme === "light" ? "dark" : "light";
      const light = r.dataset.theme === "light";
      th.setAttribute("aria-label", light ? "Cambiar a tema oscuro" : "Cambiar a tema claro");
      th.innerHTML = svg(light ? I.luna : I.sol);
    }
    const g = e.target.closest(".gen");
    if (g) { const open = g.getAttribute("aria-expanded") !== "true"; closeMenus(); if (open) { g.setAttribute("aria-expanded", "true"); g.nextElementSibling.hidden = false; } }
    else if (!e.target.closest(".menu")) closeMenus();
    else if (e.target.closest('.menu [aria-pressed="true"]')) closeMenus();
    const all = e.target.closest(".mx-all");
    if (all) {
      const on = all.getAttribute("aria-pressed") !== "true";
      all.setAttribute("aria-pressed", String(on));
      const w = all.dataset.target ? document.getElementById(all.dataset.target) : all.nextElementSibling;
      w.classList.toggle("all", on);
      all.textContent = on ? `Solo ${C.ED[C.ed].n}` : `Comparar las ${all.dataset.n} ediciones`;
    }
    const t = e.target.closest("[data-tab]");
    if (t) {
      t.closest("[data-tabs]").querySelectorAll("[data-tab]").forEach((x) => x.setAttribute("aria-selected", String(x === t)));
      document.querySelectorAll(".block").forEach((p) => p.classList.toggle("on", p.dataset.panel === t.dataset.tab));
    }
    const mon = e.target.closest(".mon");
    if (mon) { const open = mon.getAttribute("aria-expanded") !== "true"; closePops(mon); mon.setAttribute("aria-expanded", String(open)); }
    else if (!e.target.closest(".pop")) closePops();
    if (e.target.closest(".sopen")) { const o = document.querySelector(".sover"); o.hidden = false; e.target.closest(".sopen").setAttribute("aria-expanded", "true"); o.querySelector("input").focus(); }
    if (e.target.closest(".sclose")) closeSearch();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { closeMenus(); closePops(); closeSearch(); if (document.activeElement.matches(".mon")) document.activeElement.dataset.off = ""; }
    if (e.key === "Enter" && e.target.matches(".q input:not([data-local]), .bigq input:not([data-local])") && e.target.value.trim()) location.href = "buscar.html?q=" + encodeURIComponent(e.target.value.trim());
    if (e.key === "/" && !e.target.closest("input,textarea")) {
      const q = [...document.querySelectorAll(".q input, .bigq input")].find((i) => i.offsetParent);
      if (q) { e.preventDefault(); q.focus(); }
    }
  });
  document.addEventListener("focusout", (e) => { if (e.target.matches?.(".mon")) delete e.target.dataset.off; });
  document.addEventListener("change", (e) => {
    const k = e.target.dataset.mark;
    if (k) { C.marks[k] = e.target.checked; store.set("kc-c-marks", C.marks); e.target.closest("[data-row]").classList.toggle("done", e.target.checked); }
  });
  window.C = C;
})();
