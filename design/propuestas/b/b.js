/* B / Recorrido — runtime compartido: edición, tema, pestañas, itinerario y marcas. */
(function () {
  const KC = window.KC;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  };
  const subs = [];
  const B = {
    ed: store.get("kc-ed", "esmeralda"),
    ED: Object.fromEntries(KC.ediciones.map((e) => [e.k, e])),
    marks: store.get("kc-b-marks", {}),
    esc: (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])),
    onEd(fn) { subs.push(fn); fn(B.ed); },
    setEd(k) { B.ed = k; store.set("kc-ed", k); document.documentElement.dataset.ed = k; subs.forEach((f) => f(k)); B.paint(); },
    edsHTML(allowed) {
      return KC.ediciones.map((e) => {
        const ok = !allowed || allowed.includes(e.k);
        return `<button type="button" data-set-ed="${e.k}" aria-pressed="${e.k === B.ed}" ${ok ? "" : `disabled title="No existe en ${e.n}"`} aria-label="${e.n}">${e.ab}</button>`;
      }).join("");
    },
    paint() {
      document.querySelectorAll("[data-set-ed]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.setEd === B.ed)));
      document.querySelectorAll("[data-ed-name]").forEach((n) => { n.textContent = B.ED[B.ed].n; });
    },
    leader(g, ed) { return typeof g.lider === "string" ? g.lider : g.lider[ed] || g.lider.esmeralda; },
    /* Itinerary rail: chapters by badge, stops joined by a line. "here" = the example save. */
    railHTML(current) {
      const ed = B.ed, gyms = KC.hoenn.gimnasios, here = KC.ejemploPartida.paradaActual;
      const c1 = KC.hoenn.capitulo1, hi = c1.indexOf(here);
      const stop = (name, i, idx, gym) => {
        const cls = [idx < hi ? "done" : "", idx === hi ? "here" : "", gym ? "gym" : ""].join(" ");
        const href = name.startsWith("Ruta 104") ? "ruta-104.html" : "#";
        const cur = current && name.startsWith(current) ? ' aria-current="page"' : "";
        const k = idx === hi ? "estás aquí" : B.stopCount(name);
        const link = href === "#" ? `<span class="nolink">${B.esc(name)}</span>` : `<a href="${href}"${cur}>${B.esc(name)}</a>`;
        return `<li class="${cls}"><span class="dot" aria-hidden="true"></span>${link}<span class="k">${k}</span></li>`;
      };
      let html = `<h2>Itinerario de <span data-ed-name>${B.ED[ed].n}</span></h2>`;
      html += `<details class="chap" open><summary><span class="cn">1</span><span class="ct">Hacia la ${gyms[0].medalla}</span><span class="cs">${hi}/${c1.length + 1}</span><span class="lead">${gyms[0].lider}, tipo ${gyms[0].tipo}</span></summary><ol class="trail">`;
      html += c1.map((s, i) => stop(s, i, i, false)).join("") + stop("Gimnasio de " + gyms[0].ciudad, 0, c1.length, true) + `</ol></details>`;
      html += `<details class="chap"><summary><span class="cn">2</span><span class="ct">Hacia la ${gyms[1].medalla}</span><span class="cs">0/${KC.hoenn.capitulo2.length + 1}</span><span class="lead">${gyms[1].lider}, tipo ${gyms[1].tipo}</span></summary><ol class="trail">`;
      html += KC.hoenn.capitulo2.map((s) => `<li><span class="dot" aria-hidden="true"></span><a href="#">${B.esc(s)}</a><span class="k"></span></li>`).join("") + `<li class="gym"><span class="dot" aria-hidden="true"></span><a href="#">Gimnasio de ${gyms[1].ciudad}</a><span class="k"></span></li></ol></details>`;
      html += gyms.slice(2).map((g) => `<details class="chap"><summary><span class="cn">${g.n}</span><span class="ct">Hacia la ${g.medalla}</span><span class="cs"></span><span class="lead">${B.leader(g, ed)}, tipo ${g.tipo}</span></summary><p class="note">Paradas de este capítulo: llegan con el itinerario completo del dataset.</p></details>`).join("");
      return html;
    },
    stopCount(name) {
      const O = KC.ruta104.objetos;
      if (name === "Ruta 104 (sur)") return O.filter((o, i) => o[0] === "Sur" && B.marks["r104-o" + i]).length + "/" + O.filter((o) => o[0] === "Sur").length + " obj.";
      if (name === "Ruta 104 (norte)") return O.filter((o, i) => o[0] === "Norte" && B.marks["r104-o" + i]).length + "/" + O.filter((o) => o[0] === "Norte").length + " obj.";
      return "";
    },
    fillItin(current) { document.querySelectorAll("[data-itin]").forEach((n) => { n.innerHTML = B.railHTML(current); }); },
    mark(key, on) { B.marks[key] = on; store.set("kc-b-marks", B.marks); }
  };
  document.documentElement.dataset.ed = B.ed;
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-set-ed]");
    if (b && !b.disabled) B.setEd(b.dataset.setEd);
    if (e.target.closest("[data-theme-toggle]")) {
      const r = document.documentElement;
      const dark = r.dataset.theme ? r.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
      r.dataset.theme = dark ? "light" : "dark";
    }
    const t = e.target.closest("[data-tab]");
    if (t) {
      t.closest("[data-tabs]").querySelectorAll("[data-tab]").forEach((x) => x.setAttribute("aria-selected", String(x === t)));
      document.querySelectorAll(".panel").forEach((p) => p.classList.toggle("on", p.dataset.panel === t.dataset.tab));
    }
  });
  document.addEventListener("change", (e) => {
    const k = e.target.dataset.mark;
    if (k) { B.mark(k, e.target.checked); e.target.closest("li").classList.toggle("done", e.target.checked); document.dispatchEvent(new CustomEvent("marks")); }
  });
  const sv = (d) => `<span class="pic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg></span>`;
  B.PIC = {
    hierba: sv('<path d="M5 20c0-5 1.5-8.5 4-11M12 20V5M19 20c0-5-1.5-8.5-4-11"/>'),
    surf: sv('<path d="M3 10c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 16c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>'),
    pesca: sv('<path d="M4 20 16 4v9.5a2.5 2.5 0 1 1-2.5-2.5"/>'),
    Corte: sv('<circle cx="6" cy="7" r="2.5"/><circle cx="6" cy="17" r="2.5"/><path d="M8.2 8.4 20 18M8.2 15.6 20 6"/>'),
    Surf: sv('<path d="M3 10c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 16c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>'),
    Regalo: sv('<path d="M4 11h16v9H4zM12 11v9M3 8h18v3H3zM12 8c-1.5-3.5-5.5-3-3.5 0M12 8c1.5-3.5 5.5-3 3.5 0"/>'),
    Oculto: sv('<path d="M3 12s3.5-5.5 9-5.5S21 12 21 12s-3.5 5.5-9 5.5S3 12 3 12z"/><circle cx="12" cy="12" r="2.5"/><path d="M4 4l16 16"/>'),
    ruta: sv('<path d="M5 20c3-4 3-8 0-12M19 20c-3-4-3-8 0-12M9 4h6"/>')
  };
  B.TICK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3"/></svg>`;
  window.B = B;
})();
