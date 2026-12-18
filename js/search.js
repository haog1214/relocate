/* =========================================================
   search.js — 全站文字搜尋（放大鏡）＋左下角手機瀏覽 QR code
   - 左側選單底部：QR code（手機掃描開啟網站）＋搜尋按鈕
   - 搜尋視窗：輸入即搜尋全部頁面文字，點選或 Enter 跳到該頁並標示關鍵字
   - 快捷鍵：⌘K / Ctrl+K 或「/」開啟，Esc 關閉，↑↓ 選擇
   ========================================================= */
(function () {
  const D = window.DECK;
  const SITE = "https://haog1214.github.io/relocate/";
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const norm = (s) => s.replace(/\s+/g, " ").trim();
  const pad2 = (n) => String(n).padStart(2, "0");

  let index = null; // [{ i, page, title, chapter, text }]
  let box, input, list, count, results = [], sel = 0, lastQuery = "";

  /* ---------- 左側選單底部：QR＋搜尋按鈕 ---------- */
  function mountSidebar() {
    const side = document.getElementById("sidebar");
    if (!side || side.querySelector(".sidebar__extra")) return;
    const wrap = document.createElement("div");
    wrap.className = "sidebar__extra";
    wrap.innerHTML = `
      <figure class="side-qr">
        <img src="assets/qr-site.svg" width="132" height="132" alt="網站 QR code：${SITE}">
        <figcaption><b>手機掃描也能瀏覽</b><span>haog1214.github.io/relocate</span></figcaption>
      </figure>
      <button class="side-search" type="button" aria-label="搜尋全部頁面文字">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>
        <span>搜尋頁面</span>
        <kbd>${/Mac/.test(navigator.platform) ? "⌘K" : "Ctrl K"}</kbd>
      </button>`;
    side.appendChild(wrap);
    wrap.querySelector(".side-search").addEventListener("click", (e) => { e.stopPropagation(); open(); });
  }

  /* ---------- 建立索引（第一次開啟時） ---------- */
  // 只收可讀的內容文字：略過裝飾（背景大字、載入條、aria-hidden 的刻度等）
  const SKIP = '[aria-hidden="true"], .pm-load, .ghost-word, .ghost, script, style, svg title';
  function readable(sec) {
    const out = [], w = document.createTreeWalker(sec, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.parentElement && n.parentElement.closest(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    while (w.nextNode()) out.push(w.currentNode.data);
    return norm(out.join(" "));
  }
  const slidesEls = () => [...document.querySelectorAll("[data-index]")].filter((e) => e.matches("section"));
  function buildIndex() {
    index = slidesEls().map((sec) => {
      const i = Number(sec.dataset.index);
      const s = D.slides[i] || {};
      const ch = D.chapters[s.ch];
      const h = sec.querySelector(".pm-title, h1, h2");
      return {
        i,
        page: i + 1,
        title: norm(h ? h.textContent : "") || (i === 0 ? "封面" : ch ? ch.zh : `第 ${i + 1} 頁`),
        chapter: ch && i > 0 ? ch.zh : "",
        text: readable(sec),
      };
    }).map((it) => ({ ...it, text: it.text.includes(it.title) ? it.text : `${it.title} ${it.text}` })).sort((a, b) => a.i - b.i);
  }

  /* ---------- 搜尋視窗 ---------- */
  function mountBox() {
    box = document.createElement("div");
    box.className = "search";
    box.hidden = true;
    box.innerHTML = `
      <div class="search__scrim" data-close></div>
      <div class="search__panel" role="dialog" aria-modal="true" aria-label="搜尋全部頁面">
        <label class="search__bar">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>
          <input type="search" placeholder="輸入關鍵字，例如：CPI、FAI、5/16、管理儲備" autocomplete="off" spellcheck="false">
          <span class="search__count num"></span>
          <button type="button" class="search__close" data-close aria-label="關閉搜尋">Esc</button>
        </label>
        <ol class="search__list" role="listbox"></ol>
        <p class="search__hint"><span>↑↓ 選擇</span><span>Enter 前往</span><span>Esc 關閉</span></p>
      </div>`;
    document.body.appendChild(box);
    input = box.querySelector("input");
    list = box.querySelector(".search__list");
    count = box.querySelector(".search__count");

    // 搜尋視窗內的操作不要觸發換頁（點擊、滾輪、按鍵）
    ["click", "wheel", "touchstart", "touchend", "pointerdown"].forEach((t) => box.addEventListener(t, (e) => e.stopPropagation(), { passive: true }));
    box.addEventListener("click", (e) => {
      if (e.target.closest("[data-close]")) return close();
      const li = e.target.closest("[data-i]");
      if (li) jump(Number(li.dataset.i));
    });
    box.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Escape") { e.preventDefault(); close(); }
      else if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
      else if (e.key === "Enter") { e.preventDefault(); if (results[sel]) jump(results[sel].i); }
    });
    input.addEventListener("input", () => run(input.value));
  }

  function open() {
    if (!index) buildIndex();
    box.hidden = false;
    document.documentElement.classList.add("is-searching");
    requestAnimationFrame(() => box.classList.add("is-open"));
    input.value = lastQuery;
    run(lastQuery);
    setTimeout(() => { input.focus(); input.select(); }, 30);
  }
  function close() {
    box.classList.remove("is-open");
    document.documentElement.classList.remove("is-searching");
    setTimeout(() => { if (!box.classList.contains("is-open")) box.hidden = true; }, 200);
  }
  const isOpen = () => box && !box.hidden;

  function run(q) {
    lastQuery = q;
    const k = q.trim().toLowerCase();
    results = [];
    if (k) {
      for (const it of index) {
        const low = it.text.toLowerCase();
        let at = low.indexOf(k), n = 0, first = at;
        while (at >= 0) { n++; at = low.indexOf(k, at + k.length); }
        if (n) results.push({ ...it, n, at: first, inTitle: it.title.toLowerCase().includes(k) });
      }
      results.sort((a, b) => (b.inTitle - a.inTitle) || (a.i - b.i));
    }
    sel = 0;
    count.textContent = k ? (results.length ? `${results.length} 頁` : "找不到") : "";
    list.innerHTML = k
      ? results.map((r, j) => `
        <li class="search__item${j === 0 ? " is-sel" : ""}" data-i="${r.i}" role="option">
          <span class="search__page num">P.${pad2(r.page)}</span>
          <span class="search__body">
            <b>${mark(r.title, k)}</b>
            <em>${r.chapter ? esc(r.chapter) + "｜" : ""}${r.n} 處</em>
            <span>${snippet(r.text, r.at, k)}</span>
          </span>
        </li>`).join("")
      : `<li class="search__empty">可搜尋全部 ${index.length} 頁的標題、內文、表格與圖表文字</li>`;
  }

  function snippet(text, at, k) {
    const s = Math.max(0, at - 26), e = Math.min(text.length, at + k.length + 46);
    return (s > 0 ? "…" : "") + mark(text.slice(s, e), k) + (e < text.length ? "…" : "");
  }
  function mark(t, k) {
    if (!k) return esc(t);
    const low = t.toLowerCase();
    let out = "", p = 0, at = low.indexOf(k);
    while (at >= 0) { out += esc(t.slice(p, at)) + "<mark>" + esc(t.slice(at, at + k.length)) + "</mark>"; p = at + k.length; at = low.indexOf(k, p); }
    return out + esc(t.slice(p));
  }

  function move(d) {
    if (!results.length) return;
    const items = list.querySelectorAll(".search__item");
    items[sel]?.classList.remove("is-sel");
    sel = (sel + d + results.length) % results.length;
    items[sel].classList.add("is-sel");
    items[sel].scrollIntoView({ block: "nearest" });
  }

  /* ---------- 前往該頁＋在頁面上標示關鍵字 ---------- */
  let hlTimer;
  function jump(i) {
    const k = lastQuery.trim().toLowerCase();
    close();
    window.Nav.go(i);
    clearTimeout(hlTimer);
    // 等進場動畫跑完再標示（文字可能被拆成單字動畫）
    hlTimer = setTimeout(() => highlight(i, k), 900);
  }
  function highlight(i, k) {
    if (!k || !window.CSS || !CSS.highlights || typeof Highlight === "undefined") return;
    const sec = slidesEls().find((e) => Number(e.dataset.index) === i);
    if (!sec) return;
    const nodes = [], walker = document.createTreeWalker(sec, NodeFilter.SHOW_TEXT);
    let full = "";
    while (walker.nextNode()) { const n = walker.currentNode; nodes.push([n, full.length]); full += n.data; }
    const low = full.toLowerCase(), ranges = [];
    const locate = (pos) => { let j = nodes.length - 1; while (j > 0 && nodes[j][1] > pos) j--; return [nodes[j][0], pos - nodes[j][1]]; };
    let at = low.indexOf(k);
    while (at >= 0) {
      const r = new Range();
      const [sn, so] = locate(at), [en, eo] = locate(at + k.length - 1);
      r.setStart(sn, so); r.setEnd(en, eo + 1);
      ranges.push(r);
      at = low.indexOf(k, at + k.length);
    }
    CSS.highlights.set("search-hit", new Highlight(...ranges));
    hlTimer = setTimeout(() => CSS.highlights.delete("search-hit"), 6000);
  }

  /* ---------- 快捷鍵 ---------- */
  window.addEventListener("keydown", (e) => {
    if (isOpen()) return;
    const tag = (e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea") return;
    if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") || (e.key === "/" && !e.metaKey && !e.ctrlKey)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      open();
    }
  }, true);

  function init() { mountSidebar(); mountBox(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  window.Search = { open, close };
})();
