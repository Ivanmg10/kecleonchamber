/* A · Enciclopedia — runtime compartido: edición sincronizada, tema, pestañas de pantalla baja. */
(function () {
  const KC = window.KC;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  };
  const listeners = [];
  const A = {
    ed: store.get("kc-ed", "esmeralda"),
    ED: Object.fromEntries(KC.ediciones.map((e) => [e.k, e])),
    esc: (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])),
    onEd(fn) { listeners.push(fn); fn(A.ed); },
    setEd(k) {
      A.ed = k; store.set("kc-ed", k);
      document.documentElement.dataset.ed = k;
      listeners.forEach((fn) => fn(k));
    },
    /* Edition switch: every switch on the page reflects and drives the same state. */
    switchHTML(allowed) {
      return KC.ediciones.map((e) => {
        const ok = !allowed || allowed.includes(e.k);
        return `<button type="button" data-set-ed="${e.k}" aria-pressed="${e.k === A.ed}" ${ok ? "" : `disabled title="No existe en ${e.n}"`}><span class="ab">${e.ab}</span><span class="vh"> ${e.n}</span></button>`;
      }).join("");
    },
    paintSwitches() {
      document.querySelectorAll("[data-set-ed]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.setEd === A.ed)));
      document.querySelectorAll("[data-ed-name]").forEach((n) => { n.textContent = A.ED[A.ed].n; });
      const kanto = A.ed === "rojofuego" || A.ed === "verdehoja";
      document.querySelectorAll("[data-region]").forEach((n) => { n.textContent = kanto ? "Kanto" : "Hoenn"; });
      document.querySelectorAll("[data-dexcount]").forEach((n) => { n.textContent = kanto ? "151" : "202"; });
    }
  };
  document.documentElement.dataset.ed = A.ed;
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-set-ed]");
    if (b && !b.disabled) { A.setEd(b.dataset.setEd); A.paintSwitches(); }
    if (e.target.closest("[data-theme-toggle]")) {
      const r = document.documentElement;
      const dark = r.dataset.theme ? r.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
      r.dataset.theme = dark ? "light" : "dark";
    }
    const t = e.target.closest("[data-tab]");
    if (t) {
      const group = t.closest("[data-tabs]");
      group.querySelectorAll("[data-tab]").forEach((x) => x.setAttribute("aria-selected", String(x === t)));
      document.querySelectorAll(".panel").forEach((p) => p.classList.toggle("on", p.dataset.panel === t.dataset.tab));
    }
  });
  /* Contents rail marks the section in view (Vector 2022). */
  window.addEventListener("load", () => {
    const links = [...document.querySelectorAll(".toc a[href^='#']")];
    const targets = links.map((a) => document.getElementById(a.getAttribute("href").slice(1))).filter(Boolean);
    if (!targets.length || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) links.forEach((a) => a.setAttribute("aria-current", String(a.getAttribute("href") === "#" + e.target.id))); });
    }, { rootMargin: "-80px 0px -70% 0px" });
    targets.forEach((t) => io.observe(t));
  });
  window.A = A;
})();
