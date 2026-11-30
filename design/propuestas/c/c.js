/* C · La Cámara — runtime compartido: edición, tema, pestañas, marcas. */
(function () {
  const KC = window.KC;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  };
  const subs = [];
  const C = {
    ed: store.get("kc-ed", "esmeralda"),
    ED: Object.fromEntries(KC.ediciones.map((e) => [e.k, e])),
    marks: store.get("kc-c-marks", {}),
    esc: (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])),
    onEd(fn) { subs.push(fn); fn(C.ed); },
    setEd(k) { C.ed = k; store.set("kc-ed", k); document.documentElement.dataset.ed = k; subs.forEach((f) => f(k)); C.paint(); },
    edsHTML(allowed) {
      return KC.ediciones.map((e) => {
        const ok = !allowed || allowed.includes(e.k);
        return `<button type="button" data-set-ed="${e.k}" aria-pressed="${e.k === C.ed}" aria-label="${e.n}" ${ok ? "" : `disabled title="No existe en ${e.n}"`}>${e.ab}</button>`;
      }).join("");
    },
    paint() {
      document.querySelectorAll("[data-set-ed]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.setEd === C.ed)));
      document.querySelectorAll("[data-ed-name]").forEach((n) => { n.textContent = C.ED[C.ed].n; });
    },
    /* Encounters grouped by species + method + condition, one slot per edition (R, Z, E). */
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
    /* A cell is marked when its value differs from the reader's own edition. */
    cells(vals, i, fmt) {
      return vals.map((v, k) => `<td class="${k === i ? "me" : "other"}${v === "—" ? " off" : ""}${k !== i && v !== vals[i] ? " diff" : ""}">${fmt ? fmt(v, k) : v}</td>`).join("");
    },
    TICK: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3"/></svg>`
  };
  document.documentElement.dataset.ed = C.ed;
  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".mx-wrap").forEach((w) => {
      const n = w.querySelectorAll("thead th").length - 1;
      w.insertAdjacentHTML("beforebegin", `<button type="button" class="mx-all" aria-pressed="false">Comparar las ${n} ediciones</button>`);
    });
  });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-set-ed]");
    if (b && !b.disabled) C.setEd(b.dataset.setEd);
    if (e.target.closest("[data-theme-toggle]")) {
      const r = document.documentElement;
      r.dataset.theme = r.dataset.theme === "light" ? "dark" : "light";
    }
    const all = e.target.closest(".mx-all");
    if (all) {
      const on = all.getAttribute("aria-pressed") !== "true";
      all.setAttribute("aria-pressed", String(on));
      const w = all.nextElementSibling;
      w.classList.toggle("all", on);
      all.textContent = on ? "Solo mi edición" : `Comparar las ${w.querySelectorAll("thead th").length - 1} ediciones`;
    }
    const t = e.target.closest("[data-tab]");
    if (t) {
      t.closest("[data-tabs]").querySelectorAll("[data-tab]").forEach((x) => x.setAttribute("aria-selected", String(x === t)));
      document.querySelectorAll(".block").forEach((p) => p.classList.toggle("on", p.dataset.panel === t.dataset.tab));
    }
  });
  document.addEventListener("change", (e) => {
    const k = e.target.dataset.mark;
    if (k) { C.marks[k] = e.target.checked; store.set("kc-c-marks", C.marks); e.target.closest("li,tr").classList.toggle("done", e.target.checked); }
  });
  window.C = C;
})();
