// Downloads page: live releases from GitHub, with a bundled snapshot as fallback.
(function () {
  const REPO = "iissannaik/Mornye-Neo";
  const latestEl = document.getElementById("latest");
  const olderSection = document.getElementById("older");
  const olderList = document.getElementById("olderList");

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtDate = iso => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const fmtSize = b => b >= 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB";
  const fmtCount = n => n.toLocaleString("en-US");

  function inline(s) {
    return esc(s)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>')
      .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2">$2</a>');
  }
  // Small Markdown subset used by the release notes: headings, bullet lists, paragraphs.
  function md(src) {
    const out = [];
    let list = false;
    for (const raw of src.replace(/\r/g, "").split("\n")) {
      const line = raw.trim();
      const h = line.match(/^(#{1,6})\s+(.*)$/);
      const li = line.match(/^[-*]\s+(.*)$/);
      if (!li && list) { out.push("</ul>"); list = false; }
      if (!line) continue;
      if (h) { out.push(`<h${h[1].length <= 2 ? 3 : 4}>${inline(h[2])}</h${h[1].length <= 2 ? 3 : 4}>`); continue; }
      if (li) {
        if (!list) { out.push("<ul>"); list = true; }
        const sc = li[1].match(/^\*\*([\w./-]+)\*\*:\s*(.*)$/);
        out.push(sc ? `<li><span class="scope">${esc(sc[1])}</span>${inline(sc[2])}</li>` : `<li>${inline(li[1])}</li>`);
        continue;
      }
      out.push(`<p>${inline(line)}</p>`);
    }
    if (list) out.push("</ul>");
    return out.join("");
  }

  function describe(name) {
    if (/arm64.*\.apk$/i.test(name)) return { key: "arm64", os: "Android", icon: "android", short: "arm64 APK", title: "Android, arm64", note: "Most Android phones" };
    if (/arm32.*\.apk$/i.test(name)) return { key: "arm32", os: "Android", icon: "android", short: "arm32 APK", title: "Android, arm32", note: "Older 32-bit devices" };
    if (/universal.*\.apk$/i.test(name)) return { key: "universal", os: "Android", icon: "android", short: "Universal APK", title: "Android, universal", note: "Works on any Android device" };
    if (/\.apk$/i.test(name)) return { key: "", os: "Android", icon: "android", short: "APK", title: "Android", note: name };
    return { key: "", os: "Other", icon: "description", short: name, title: name, note: "" };
  }
  const isMain = a => /\.apk$/i.test(a.name);
  // Most phones need arm64, so list it first; GitHub returns assets alphabetically.
  const rank = a => [/arm64.*\.apk$/i, /arm32.*\.apk$/i, /universal.*\.apk$/i, /\.apk$/i].findIndex(re => re.test(a.name));
  const isVerify = a => /(\.idsig|\.sha256|SHA256SUMS\.txt)$/i.test(a.name);

  // One labelled group per platform, in the order the files are ranked.
  function groups(files) {
    const by = [];
    files.forEach(a => {
      const d = describe(a.name);
      let g = by.find(x => x.os === d.os);
      if (!g) by.push(g = { os: d.os, rows: [] });
      g.rows.push(`<li${d.key && d.key === window.mornyeNeoOS ? ' class="mine"' : ""}><a href="${esc(a.browser_download_url)}"><span class="ms fill">${d.icon}</span><span><b>${esc(d.short)}</b><small>${fmtSize(a.size)} · ${fmtCount(a.download_count)} downloads · ${esc(d.note)}</small></span><span class="ms go">download</span></a></li>`);
    });
    return by.map(g => `<li class="os"><span class="os-name">${esc(g.os)}</span><ul>${g.rows.join("")}</ul></li>`).join("");
  }

  function renderLatest(r) {
    const main = r.assets.filter(isMain).sort((x, y) => rank(x) - rank(y)), verify = r.assets.filter(isVerify);
    latestEl.innerHTML = `
      <div class="latest">
        <svg class="deco" data-shape="burst" viewBox="0 0 100 100" aria-hidden="true"></svg>
        <div class="latest-top">
          <h2>${esc(r.tag_name)}</h2>
          <span class="pill${r.prerelease ? " pre" : ""}">${r.prerelease ? "Pre-release" : "Latest release"}</span>
          <time datetime="${esc(r.published_at)}">${fmtDate(r.published_at)}</time>
        </div>
        <ul class="dl grouped">${groups(main)}</ul>
        ${verify.length ? `<p class="verify"><span>Verify your download:</span>${verify.map(a => `<a href="${esc(a.browser_download_url)}">${esc(a.name)}</a>`).join("")}</p>` : ""}
        ${r.body ? `<div class="log">
          <button class="btn tonal small" type="button" id="logBtn" aria-expanded="false" aria-controls="logBody"><span class="ms">notes</span>Show changelog</button>
          <div class="log-body md" id="logBody" hidden>${md(r.body)}</div>
        </div>` : ""}
      </div>`;
    const btn = document.getElementById("logBtn");
    if (btn) btn.addEventListener("click", () => {
      const body = document.getElementById("logBody");
      const show = body.hidden;
      if (window.sfToggleBlock) window.sfToggleBlock(body, show); else body.hidden = !show;
      btn.setAttribute("aria-expanded", String(show));
      btn.lastChild.textContent = show ? "Hide changelog" : "Show changelog";
    });
  }

  function renderOlder(list) {
    if (!list.length) return;
    olderSection.hidden = false;
    olderList.innerHTML = list.map(r => `
      <details>
        <summary><b>${esc(r.tag_name)}</b>${r.prerelease ? '<span class="pill pre">Pre-release</span>' : ""}<time datetime="${esc(r.published_at)}">${fmtDate(r.published_at)}</time><span class="ms">expand_more</span></summary>
        <div class="inner">
          <div class="files">${r.assets.filter(isMain).sort((x, y) => rank(x) - rank(y)).map(a => `<a href="${esc(a.browser_download_url)}"><span class="ms">download</span>${esc(describe(a.name).title)} <small>${fmtSize(a.size)}</small></a>`).join("")}</div>
          ${r.body ? `<div class="md">${md(r.body)}</div>` : ""}
        </div>
      </details>`).join("");
  }

  function shapes() {
    // Reuse the shape painter from site.js for the decoration added after load.
    if (window.sfPaintShapes) window.sfPaintShapes();
  }

  async function load() {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 5000);
    try {
      const res = await fetch(`https://api.github.com/repos/${REPO}/releases?per_page=10`, { signal: ctl.signal });
      if (!res.ok) throw new Error(res.status);
      return await res.json();
    } catch (e) {
      const res = await fetch("/assets/releases.json");
      return await res.json();
    } finally { clearTimeout(timer); }
  }

  load().then(releases => {
    if (!releases.length) { latestEl.innerHTML = '<p class="loading">No releases found.</p>'; return; }
    renderLatest(releases[0]);
    renderOlder(releases.slice(1));
    shapes();
    if (window.sfSmoothDetails) window.sfSmoothDetails(document);
  }).catch(() => {
    latestEl.innerHTML = '<p class="loading">Could not load releases. Open the <a href="https://github.com/iissannaik/Mornye-Neo/releases">releases page on GitHub</a> instead.</p>';
  });
})();
