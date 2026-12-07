// Docs page: section tracking, drawer, copy buttons, highlighting and search.
(function () {
  const article = document.getElementById("docContent");
  const toc = document.querySelector(".toc");
  const onPage = document.getElementById("onPage");
  const barCurrent = document.getElementById("barCurrent");
  const side = document.getElementById("tocPanel");
  const scrim = document.getElementById("scrim");
  const tocBtn = document.getElementById("tocBtn");
  const label = h => h.firstChild ? Array.from(h.childNodes).filter(n => !(n.classList && n.classList.contains("anchor"))).map(n => n.textContent).join("").trim() : "";

  if (window.hljs) article.querySelectorAll("pre code").forEach(el => window.hljs.highlightElement(el));

  article.querySelectorAll("pre").forEach(pre => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "copy"; b.setAttribute("aria-label", "Copy code");
    b.innerHTML = '<span class="ms">content_copy</span>';
    b.addEventListener("click", () => {
      const text = pre.querySelector("code").innerText;
      const done = () => { b.classList.add("done"); b.firstChild.textContent = "check"; setTimeout(() => { b.classList.remove("done"); b.firstChild.textContent = "content_copy"; }, 1600); };
      const fallback = () => { const r = document.createRange(); r.selectNodeContents(pre.querySelector("code")); const s = getSelection(); s.removeAllRanges(); s.addRange(r); };
      try { navigator.clipboard.writeText(text).then(done, fallback); } catch (e) { fallback(); }
    });
    pre.appendChild(b);
  });

  // Section tracking
  const heads = Array.from(article.querySelectorAll("h2[id], h3[id], h4[id]"));
  const links = new Map(Array.from(toc.querySelectorAll("a[href^='#']")).map(a => [a.getAttribute("href").slice(1), a]));
  let currentH2 = null, currentId = null;

  function sectionOf(h) {
    const out = [];
    for (let n = h.nextElementSibling; n && n.tagName !== "H2"; n = n.nextElementSibling) if ((n.tagName === "H3" || n.tagName === "H4") && n.id) out.push(n);
    return out;
  }
  function buildOnPage(h2) {
    onPage.innerHTML = sectionOf(h2).map(h => `<a class="${h.tagName === "H4" ? "lv4" : ""}" href="#${h.id}" data-id="${h.id}">${label(h).replace(/[<&]/g, c => c === "<" ? "&lt;" : "&amp;")}</a>`).join("");
  }
  function setActive(h) {
    if (!h || h.id === currentId) return;
    currentId = h.id;
    let h2 = h;
    while (h2 && h2.tagName !== "H2") h2 = h2.previousElementSibling;
    if (h2 !== currentH2) { currentH2 = h2; if (h2) { buildOnPage(h2); barCurrent.textContent = label(h2); } }
    toc.querySelectorAll("a.active").forEach(a => a.classList.remove("active"));
    toc.querySelectorAll("li.open").forEach(li => li.classList.remove("open"));
    const a = links.get(h.id) || (h2 && links.get(h2.id));
    if (a) {
      a.classList.add("active");
      for (let li = a.closest("li"); li; li = li.parentElement.closest("li")) li.classList.add("open");
      const box = side.querySelector(".side-in"), r = a.getBoundingClientRect(), br = box.getBoundingClientRect();
      if (r.top < br.top + 40 || r.bottom > br.bottom - 40) box.scrollTop += r.top - br.top - br.height / 3;
    }
    onPage.querySelectorAll("a").forEach(x => x.classList.toggle("active", x.dataset.id === h.id));
  }
  let ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      let pick = heads[0];
      for (const h of heads) { if (h.getBoundingClientRect().top < 140) pick = h; else break; }
      setActive(pick);
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  // Drawer
  function drawer(open) {
    side.classList.toggle("open", open);
    if (open) { scrim.hidden = false; requestAnimationFrame(() => scrim.classList.add("shown")); }
    else { scrim.classList.remove("shown"); setTimeout(() => { if (!side.classList.contains("open")) scrim.hidden = true; }, 300); }
    tocBtn.setAttribute("aria-expanded", String(open));
  }
  tocBtn.addEventListener("click", () => drawer(!side.classList.contains("open")));
  scrim.addEventListener("click", () => drawer(false));
  side.addEventListener("click", e => { if (e.target.closest("a")) drawer(false); });

  // Search
  const search = document.getElementById("search"), input = document.getElementById("searchInput"), results = document.getElementById("searchResults");
  const index = heads.map(h => {
    let h2 = h; while (h2 && h2.tagName !== "H2") h2 = h2.previousElementSibling;
    let body = ""; for (let n = h.nextElementSibling; n && !/^H[234]$/.test(n.tagName) && body.length < 400; n = n.nextElementSibling) if (n.tagName === "P" || n.tagName === "UL") body += " " + n.textContent;
    return { id: h.id, title: label(h), section: h2 && h2 !== h ? label(h2) : "", body: body.trim() };
  });
  let sel = 0, hits = [];
  const escH = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const mark = (s, q) => { if (!q) return escH(s); const i = s.toLowerCase().indexOf(q); return i < 0 ? escH(s) : escH(s.slice(0, i)) + "<mark>" + escH(s.slice(i, i + q.length)) + "</mark>" + escH(s.slice(i + q.length)); };
  function render() {
    const q = input.value.trim().toLowerCase();
    if (!q) { hits = index.filter((x, i) => !x.section).slice(0, 12); }
    else {
      const terms = q.split(/\s+/);
      hits = index.map(x => {
        const t = x.title.toLowerCase(), all = (x.title + " " + x.section + " " + x.body).toLowerCase();
        if (!terms.every(w => all.includes(w))) return null;
        return { x, score: (t.startsWith(q) ? 0 : t.includes(q) ? 1 : terms.every(w => t.includes(w)) ? 2 : 3) };
      }).filter(Boolean).sort((a, b) => a.score - b.score).slice(0, 30).map(r => r.x);
    }
    sel = 0;
    results.innerHTML = hits.length ? hits.map((x, i) => `<li><a href="#${x.id}" class="${i === 0 ? "sel" : ""}" role="option"><b>${mark(x.title, q)}</b><small>${escH(x.section || "Section")}</small></a></li>`).join("") : `<li class="empty">No results for "${escH(input.value)}". Try a shorter word, such as "manifest" or "auth".</li>`;
  }
  function move(d) {
    const as = results.querySelectorAll("a"); if (!as.length) return;
    as[sel].classList.remove("sel"); sel = (sel + d + as.length) % as.length; as[sel].classList.add("sel"); as[sel].scrollIntoView({ block: "nearest" });
  }
  let searchTimer;
  function openSearch() {
    clearTimeout(searchTimer);
    search.classList.remove("closing");
    search.hidden = false;
    input.value = "";
    render();
    setTimeout(() => input.focus(), 0);
  }
  function closeSearch() {
    if (search.hidden || search.classList.contains("closing")) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { search.hidden = true; return; }
    search.classList.add("closing");
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      if (!search.classList.contains("closing")) return;
      search.hidden = true;
      search.classList.remove("closing");
    }, 180);
  }
  document.getElementById("searchBtn").addEventListener("click", openSearch);
  document.getElementById("searchClose").addEventListener("click", closeSearch);
  search.addEventListener("click", e => { if (e.target === search) closeSearch(); if (e.target.closest(".search-results a")) closeSearch(); });
  input.addEventListener("input", render);
  input.addEventListener("keydown", e => {
    if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
    else if (e.key === "Enter") { const a = results.querySelectorAll("a")[sel]; if (a) { closeSearch(); location.hash = a.getAttribute("href"); } }
  });
  if (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) document.getElementById("searchKey").textContent = "⌘ K";
  document.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); search.hidden ? openSearch() : closeSearch(); }
    else if (e.key === "/" && search.hidden && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); openSearch(); }
    else if (e.key === "Escape") { if (!search.hidden) closeSearch(); else if (side.classList.contains("open")) drawer(false); }
  });
})();
