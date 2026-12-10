/* =========================================================
   dataroom.js — 第 10 章採購「DATA ROOM」補充資料面板
   - 採購頁右上角的按鈕（.dr-chip）點擊後，從按鈕位置以圓形展開
   - 四份資料：九項採購條件／RACI／共同合約條款／規劃假設 PA-01～33
   - 開啟時暫停簡報換頁；Esc 或 ✕ 關閉，← → 切換資料
   - 資料在 data/proc-data.js，樣式在 css/dataroom.css
   ========================================================= */
(function () {
  const D = window.PROC_DATA;
  const stage = document.getElementById("stage");
  if (!D || !stage) return;

  const RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (q, el = document) => el.querySelector(q);
  const $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const pad = (n) => String(n).padStart(2, "0");

  const DOSSIERS = [
    { k: "conditions", zh: "九項採購條件", en: "PROCUREMENT TERMS", meta: "9 條件 × 3 類採購", src: "書面報告 3.6 執行採購・採購條件" },
    { k: "raci", zh: "採購權責分工", en: "RACI MATRIX", meta: "10 項活動 × 8 個角色", src: "書面報告 3.6 執行採購・採購 RACI" },
    { k: "clauses", zh: "共同合約條款", en: "CONTRACT CLAUSES", meta: "7 項條款", src: "書面報告 2.9.3 合約類型・共同合約條款" },
    { k: "pa", zh: "規劃假設", en: "PLANNING ASSUMPTIONS", meta: "PA-01～PA-33", src: "書面報告 附錄：採購規劃假設" },
  ];
  const idx = (k) => Math.max(0, DOSSIERS.findIndex((d) => d.k === k));

  let root, body, ind;
  let isOpen = false;
  let cur = -1;
  let origin = { x: 0, y: 0 };
  let lastFocus = null;
  let tw = null; // 目前的開／關動畫（快速連點時先停掉，避免互相覆蓋）

  /* ---------- 外框 ---------- */
  function build() {
    root = document.createElement("div");
    root.className = "dr";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-labelledby", "dr-h");
    root.hidden = true;
    root.innerHTML = `
      <div class="dr__bg" aria-hidden="true"><i class="dr__orb dr__orb--a"></i><i class="dr__orb dr__orb--b"></i><i class="dr__grid-lines"></i></div>
      <div class="dr__wrap">
        <aside class="dr__rail">
          <p class="t-label dr__eyebrow dr-rail-in">CH.10 PROCUREMENT · 梁家豪</p>
          <p class="dr__title dr-rail-in" aria-hidden="true">DATA<br> ROOM</p>
          <p class="dr__sub dr-rail-in">簡報沒放、留在書面報告的補充資料</p>
          <div class="dr__tabs" role="tablist" aria-label="補充資料">
            <i class="dr__ind" aria-hidden="true"></i>
            ${DOSSIERS.map(
              (d, i) => `
            <button type="button" class="dr__tab dr-rail-in" role="tab" data-i="${i}" aria-selected="false">
              <span class="dr__tab-no num">${pad(i + 1)}</span>
              <span class="dr__tab-txt"><b>${d.zh}</b><small>${d.en}</small></span>
              <span class="dr__tab-meta">${d.meta}</span>
            </button>`
            ).join("")}
          </div>
          <p class="t-label dr__hint dr-rail-in">ESC 關閉　·　← → 切換</p>
        </aside>
        <section class="dr__main" role="tabpanel" aria-labelledby="dr-h">
          <header class="dr__head">
            <p class="t-label dr__no"></p>
            <h2 class="dr__h" id="dr-h"></h2>
            <p class="dr__src"></p>
          </header>
          <div class="dr__body" tabindex="0"></div>
        </section>
      </div>
      <button type="button" class="dr__close" aria-label="關閉補充資料"><span aria-hidden="true">✕</span><small>ESC</small></button>`;
    stage.appendChild(root);
    body = $(".dr__body", root);
    ind = $(".dr__ind", root);

    $(".dr__close", root).addEventListener("click", close);
    $$(".dr__tab", root).forEach((t) => t.addEventListener("click", () => show(+t.dataset.i)));
    root.addEventListener("click", onBodyClick);
    root.addEventListener("input", onInput);
  }

  /* ---------- 四份資料的內容 ---------- */
  const R = {
    conditions() {
      const c = D.conditions;
      const chips = [{ zh: "全部比較", code: "ALL" }, ...c.cols]
        .map((x, i) => `<button type="button" class="dr-chipf${i === 0 ? " is-on" : ""}" data-col="${i - 1}">${x.zh}<small>${x.code}</small></button>`)
        .join("");
      return `
        <div class="dr-tools dr-in"><span class="t-label">FOCUS</span>${chips}</div>
        <div class="drc" data-col="-1">
          <div class="drc__row drc__row--head dr-in">
            <span>採購條件</span>${c.cols.map((x, i) => `<span data-c="${i}">${x.zh}<small>${x.code}</small></span>`).join("")}
          </div>
          ${c.rows
            .map(
              (r, i) => `
          <div class="drc__row dr-in">
            <span class="drc__k"><b class="num">${pad(i + 1)}</b>${r.k}</span>
            ${
              r.all
                ? `<span class="drc__all"><em class="t-label">CONFIDENTIAL</em>${esc(r.all)}</span>`
                : r.v.map((v, j) => `<span data-c="${j}" data-h="${c.cols[j].zh}">${esc(v)}</span>`).join("")
            }
          </div>`
            )
            .join("")}
        </div>`;
    },

    raci() {
      const x = D.raci;
      const legend = [
        ["R", "執行", "Responsible"],
        ["A", "負責", "Accountable"],
        ["C", "諮詢", "Consulted"],
        ["I", "告知", "Informed"],
      ]
        .map(([l, zh, en]) => `<button type="button" class="drr-lg drr-lg--${l.toLowerCase()}" data-letter="${l}"><b>${l}</b>${zh}<small>${en}</small></button>`)
        .join("");
      const cell = (v, ci) => {
        if (v === "—") return `<span class="drr__c is-empty" data-c="${ci}"><i></i></span>`;
        const letters = (v.replace(/（.*?）/g, "").match(/[RACI]/g) || []);
        const note = (v.match(/（(.*?)）/) || [])[1];
        return `<span class="drr__c" data-c="${ci}" data-l="${letters.join("")}">${letters
          .map((l) => `<b class="drr-b drr-b--${l.toLowerCase()}">${l}</b>`)
          .join("")}${note ? `<small>${esc(note)}</small>` : ""}</span>`;
      };
      return `
        <div class="dr-tools dr-in"><span class="t-label">LEGEND</span>${legend}<span class="dr-tools__tip">點角色或字母，看誰負責什麼</span></div>
        <div class="drr" style="--n:${x.roles.length}">
          <div class="drr__row drr__row--head dr-in">
            <span class="drr__act">採購活動</span>
            ${x.roles.map((r, i) => `<button type="button" class="drr__role" data-c="${i}">${r}</button>`).join("")}
          </div>
          ${x.rows
            .map(
              ([act, cells]) => `
          <div class="drr__row dr-in">
            <span class="drr__act">${act}</span>
            ${cells.map(cell).join("")}
          </div>`
            )
            .join("")}
        </div>
        <p class="dr-note dr-in">${esc(x.note)}</p>`;
    },

    clauses(focus) {
      return `
        <div class="drk">
          ${D.clauses
            .map(
              (c, i) => `
          <article class="drk__card dr-in${focus.includes(c.k) ? " is-focus" : ""}">
            <span class="drk__no num">${pad(i + 1)}</span>
            <p class="drk__fig num${[...c.fig].length > 5 ? " is-long" : ""}">${esc(c.fig)}</p>
            <span class="t-label drk__figl">${esc(c.figl)}</span>
            <h3 class="drk__k">${esc(c.k)}</h3>
            <p class="drk__body">${esc(c.body)}</p>
          </article>`
            )
            .join("")}
        </div>`;
    },

    pa(focus) {
      const n = (k) => D.pa.filter((p) => p[1] === k).length;
      const cats = [{ k: "all", zh: "全部", n: D.pa.length }, ...D.paCats.map((c) => ({ ...c, n: n(c.k) }))];
      const catZh = Object.fromEntries(D.paCats.map((c) => [c.k, c.zh]));
      return `
        <div class="dr-tools dr-in">
          <label class="drp-search"><span class="sr-only">搜尋規劃假設</span>
            <input type="search" placeholder="搜尋，例如 FPIF、檢具、匯率" autocomplete="off"></label>
          ${cats.map((c, i) => `<button type="button" class="dr-chipf drp-cat${i === 0 ? " is-on" : ""}" data-cat="${c.k}">${c.zh}<small>${c.n}</small></button>`).join("")}
          <span class="drp-count"><b class="num">${D.pa.length}</b> / ${D.pa.length}</span>
        </div>
        <div class="drp">
          ${D.pa
            .map(
              ([id, cat, t]) => `
          <article class="drp__card dr-in${focus.includes(id) ? " is-focus" : ""}" data-cat="${cat}" data-id="${id}">
            <header><b class="num">${id}</b><span>${catZh[cat]}</span></header>
            <p>${esc(t)}</p>
          </article>`
            )
            .join("")}
          <p class="drp__empty">找不到符合的假設</p>
        </div>`;
    },
  };

  /* ---------- 互動：篩選、聚焦 ---------- */
  function onBodyClick(e) {
    if (e.target === root || e.target.classList.contains("dr__wrap")) return close();

    const colBtn = e.target.closest("[data-col]");
    if (colBtn && colBtn.classList.contains("dr-chipf")) {
      $$(".dr-chipf", body).forEach((b) => b.classList.toggle("is-on", b === colBtn));
      $(".drc", body).dataset.col = colBtn.dataset.col;
      return;
    }

    const role = e.target.closest(".drr__role");
    const letter = e.target.closest(".drr-lg");
    if (role || letter) {
      const grid = $(".drr", body);
      if (role) {
        const same = grid.dataset.c === role.dataset.c;
        grid.dataset.c = same ? "" : role.dataset.c;
        grid.dataset.l = "";
      } else {
        const same = grid.dataset.l === letter.dataset.letter;
        grid.dataset.l = same ? "" : letter.dataset.letter;
        grid.dataset.c = "";
      }
      $$(".drr__role", grid).forEach((b) => b.classList.toggle("is-on", b.dataset.c === grid.dataset.c));
      $$(".drr-lg", body).forEach((b) => b.classList.toggle("is-on", b.dataset.letter === grid.dataset.l));
      $$(".drr__c", grid).forEach((c) => {
        const hit = grid.dataset.c ? c.dataset.c === grid.dataset.c : grid.dataset.l ? (c.dataset.l || "").includes(grid.dataset.l) : true;
        c.classList.toggle("is-dim", !hit);
        c.classList.toggle("is-hit", hit && !!(grid.dataset.c || grid.dataset.l) && !c.classList.contains("is-empty"));
      });
      if (!RM && window.gsap) gsap.fromTo($$(".drr__c.is-hit .drr-b", grid), { scale: 0.6 }, { scale: 1, duration: 0.45, ease: "back.out(2.4)", stagger: 0.02 });
      return;
    }

    const cat = e.target.closest(".drp-cat");
    if (cat) {
      $$(".drp-cat", body).forEach((b) => b.classList.toggle("is-on", b === cat));
      filterPA();
    }
  }

  function onInput(e) {
    if (e.target.matches(".drp-search input")) filterPA();
  }

  function filterPA() {
    const q = ($(".drp-search input", body)?.value || "").trim().toLowerCase();
    const cat = $(".drp-cat.is-on", body)?.dataset.cat || "all";
    let n = 0;
    const shown = [];
    $$(".drp__card", body).forEach((c) => {
      const ok = (cat === "all" || c.dataset.cat === cat) && (!q || c.textContent.toLowerCase().includes(q));
      c.hidden = !ok;
      if (ok) { n++; shown.push(c); }
    });
    $(".drp-count b", body).textContent = n;
    $(".drp__empty", body).style.display = n ? "none" : "block";
    if (!RM && window.gsap && shown.length) gsap.fromTo(shown.slice(0, 18), { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: "power3.out", stagger: 0.02 });
  }

  /* ---------- 切換資料 ---------- */
  function show(i, focus = [], first = false) {
    i = (i + DOSSIERS.length) % DOSSIERS.length;
    const d = DOSSIERS[i];
    const same = i === cur && !focus.length;
    if (same && !first) return;
    cur = i;

    $$(".dr__tab", root).forEach((t, k) => {
      t.classList.toggle("is-on", k === i);
      t.setAttribute("aria-selected", k === i ? "true" : "false");
    });
    const tab = $$(".dr__tab", root)[i];
    const mobile = window.Stage && Stage.mobile;
    const indTo = mobile
      ? { x: tab.offsetLeft, y: 0, width: tab.offsetWidth, height: 3 }
      : { x: 0, y: tab.offsetTop, width: 4, height: tab.offsetHeight };
    if (window.gsap) gsap.to(ind, { ...indTo, duration: RM || first ? 0 : 0.55, ease: "power3.out" });
    else Object.assign(ind.style, { transform: `translate(${indTo.x}px,${indTo.y}px)`, width: `${indTo.width}px`, height: `${indTo.height}px` });
    if (mobile) {
      // 只捲動分頁列本身（scrollIntoView 會連整個畫布一起捲動）
      const bar = tab.parentElement;
      bar.scrollTo({ left: Math.max(0, tab.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2), behavior: RM ? "auto" : "smooth" });
    }

    const render = () => {
      $(".dr__no", root).textContent = `${pad(i + 1)} / ${pad(DOSSIERS.length)}　${d.en}`;
      $(".dr__h", root).textContent = d.zh;
      $(".dr__src", root).textContent = `資料：${d.src}`;
      body.innerHTML = R[d.k](focus);
      body.scrollTop = 0;
      enterBody(focus);
    };

    if (!first && !RM && window.gsap && body.children.length) {
      gsap.to([body, $(".dr__head", root)], { opacity: 0, y: -10, duration: 0.18, ease: "power2.in", onComplete: () => {
        gsap.set([body, $(".dr__head", root)], { opacity: 1, y: 0 });
        render();
      } });
    } else render();
  }

  function enterBody(focus) {
    const focusEl = $(".is-focus", body);
    if (focusEl) {
      setTimeout(() => {
        // 只捲動面板內容區，讓第一個重點項目置中
        const s = (window.Stage && Stage.scale) || 1;
        const y = (focusEl.getBoundingClientRect().top - body.getBoundingClientRect().top) / s + body.scrollTop;
        body.scrollTo({ top: Math.max(0, y - (body.clientHeight - focusEl.offsetHeight) / 2), behavior: RM ? "auto" : "smooth" });
      }, RM ? 0 : 450);
    }
    if (RM || !window.gsap) return;
    const tl = gsap.timeline();
    tl.from($$(".dr__head > *", root), { y: 22, opacity: 0, duration: 0.6, ease: "power3.out", stagger: 0.06 }, 0)
      .from($$(".dr-in", body).slice(0, 40), { y: 22, opacity: 0, duration: 0.55, ease: "power3.out", stagger: 0.03 }, 0.08);
    const badges = $$(".drr-b", body);
    if (badges.length) tl.from(badges, { scale: 0, opacity: 0, duration: 0.5, ease: "back.out(2.2)", stagger: { amount: 0.6, from: "random" } }, 0.3);
    const figs = $$(".drk__fig", body);
    if (figs.length) tl.from(figs, { scale: 0.7, opacity: 0, duration: 0.7, ease: "back.out(1.8)", stagger: 0.06, transformOrigin: "0 100%" }, 0.25);
    const cnt = $(".drp-count b", body);
    if (cnt) {
      const o = { v: 0 };
      tl.to(o, { v: D.pa.length, duration: 1.1, ease: "power2.out", onUpdate: () => (cnt.textContent = Math.round(o.v)) }, 0.2);
    }
    if (focus.length) tl.fromTo($$(".is-focus", body), { boxShadow: "0 0 0 0 rgba(255,143,168,0.9)" }, { boxShadow: "0 0 0 14px rgba(255,143,168,0)", duration: 1.2, repeat: 2, ease: "power2.out" }, 0.6);
  }

  /* ---------- 開啟／關閉 ---------- */
  function stagePoint(el) {
    const s = (window.Stage && Stage.scale) || 1;
    const sr = stage.getBoundingClientRect();
    if (!el) return { x: sr.width / s / 2, y: sr.height / s / 2 };
    const r = el.getBoundingClientRect();
    return { x: (r.left + r.width / 2 - sr.left) / s, y: (r.top + r.height / 2 - sr.top) / s };
  }

  function open(k, focus = [], fromEl = null) {
    if (!root) build();
    lastFocus = document.activeElement;
    origin = stagePoint(fromEl);
    const W = (window.Stage && Stage.W) || 1920;
    const H = (window.Stage && Stage.H) || 1080;
    const rad = Math.hypot(Math.max(origin.x, W - origin.x), Math.max(origin.y, H - origin.y)) + 40;

    if (tw) tw.kill();
    root.hidden = false;
    isOpen = true;
    document.documentElement.classList.add("dr-open");
    cur = -1;
    show(idx(k), focus, true);
    $(".dr__close", root).focus({ preventScroll: true });

    if (RM || !window.gsap) return;
    const tl = (tw = gsap.timeline());
    tl.fromTo(root, { clipPath: `circle(0px at ${origin.x}px ${origin.y}px)` }, { clipPath: `circle(${rad}px at ${origin.x}px ${origin.y}px)`, duration: 0.9, ease: "power4.inOut", onComplete: () => gsap.set(root, { clearProps: "clipPath" }) }, 0)
      .from($$(".dr__orb", root), { scale: 0.3, opacity: 0, duration: 1.4, ease: "power3.out", stagger: 0.1 }, 0.2)
      .from($(".dr__title", root), { yPercent: 60, opacity: 0, duration: 0.9, ease: "power4.out" }, 0.35)
      .from($$(".dr-rail-in", root).filter((n) => !n.classList.contains("dr__title")), { x: -36, opacity: 0, duration: 0.6, ease: "power3.out", stagger: 0.05 }, 0.4)
      .from($(".dr__close", root), { rotate: -90, scale: 0.4, opacity: 0, duration: 0.6, ease: "back.out(2)" }, 0.55);
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    const done = () => {
      if (isOpen) return;
      root.hidden = true;
      gsap && gsap.set(root, { clearProps: "clipPath" });
      document.documentElement.classList.remove("dr-open");
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    };
    if (RM || !window.gsap) return done();
    if (tw) tw.kill();
    tw = gsap.fromTo(root, { clipPath: `circle(${Math.hypot(Stage.W, Stage.H)}px at ${origin.x}px ${origin.y}px)` }, { clipPath: `circle(0px at ${origin.x}px ${origin.y}px)`, duration: 0.6, ease: "power3.inOut", onComplete: done });
  }

  /* ---------- 觸發按鈕與鍵盤 ---------- */
  document.addEventListener("click", (e) => {
    const chip = e.target.closest(".dr-chip");
    if (!chip) return;
    e.preventDefault();
    const focus = (chip.dataset.focus || "").split(",").filter(Boolean);
    open(chip.dataset.dr, focus, chip);
  });

  window.addEventListener("keydown", (e) => {
    if (!isOpen) return;
    if (e.key === "Escape") { e.preventDefault(); close(); return; }
    const typing = e.target.matches && e.target.matches("input, textarea");
    if (typing) return;
    if (e.key === "ArrowRight") { e.preventDefault(); show(cur + 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); show(cur - 1); }
    else if (e.key === "Tab") {
      // 焦點留在面板內
      const f = $$("button, input, [tabindex='0']", root).filter((n) => !n.hidden && n.offsetParent !== null);
      if (!f.length) return;
      const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  }, true);

  window.DataRoom = { open, close, isOpen: () => isOpen };
})();
