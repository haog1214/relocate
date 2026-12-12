/* =========================================================
   pm.js — 專案管理計畫書（整合版）內容頁
   - 內容在 data/pm-data.js（照最終版簡報原文），這裡只負責版面與動畫
   - render.js 遇到 type: "pm" 時呼叫 PMPage.head() / PMPage.body()
   - 桌機：內容區以 1400×760 設計，畫面較矮時由 PMPage.fit() 等比縮小
   - 手機：內容改成直向堆疊、可上下捲動（css/pm.css 的 .is-mobile 規則）
   - 資料載入動畫：PMPage.fx() 由 js/motion.js 的進場動畫呼叫
   ========================================================= */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const BODY_W = 1400;
  const BODY_H = 760;
  const TOP = 236;   // 內容區上緣（標題、績效領域下方）
  const BOTTOM = 46; // 內容區下方保留
  const FA = ["起始", "規劃", "執行", "監視與管制", "結束"];

  /* ---------- 標題區：焦點領域、章節、標題、必備／加分與績效領域 ---------- */
  /* 簡報大綱的標示（取代焦點領域列）：OUTLINE｜簡報大綱｜01 / 03 */
  const outline = (o) =>
    `<p class="pm-outline fx"><b>OUTLINE</b><span>簡報大綱</span><span class="num">${String(o.step).padStart(2, "0")} / ${String(o.total).padStart(2, "0")}</span></p>`;

  function head(d, intro) {
    if (intro && d.kind === "overview") return `<header class="head head--pm head--intro">${outline(intro)}</header>`;
    if (intro)
      return `
      <header class="head head--pm head--intro">
        ${outline(intro)}
        <h1 class="pm-title split">${esc(d.title)}</h1>
      </header>`;
    return `
      <header class="head head--pm">
        <ol class="fa-bar fx" aria-label="焦點領域${d.fa != null ? "：" + FA[d.fa] : ""}">
          ${FA.map((f, k) => `<li class="${k === d.fa ? "is-on" : ""}"${k === d.fa ? ' aria-current="true"' : ""}><i aria-hidden="true"></i><span>${f}</span></li>`).join("")}
        </ol>
        ${d.sec ? `<p class="pm-sec fx">${esc(d.sec)}<span aria-hidden="true">｜</span></p>` : ""}
        <h1 class="pm-title split">${esc(d.title)}</h1>
        ${d.tag || d.sub ? `<p class="pm-sub fx">${d.tag ? `<span class="pm-tag pm-tag--${d.tag === "必備" ? "must" : "plus"}">${esc(d.tag)}</span>` : ""}${esc(d.sub || "")}</p>` : ""}
      </header>`;
  }

  /* ---------- 區塊 ---------- */
  const B = {};

  // 手機欄寬：固定欄縮為一半，彈性欄至少 150px，避免文字被擠成一字一行
  const mobileCols = (w) =>
    w.split(/\s+/).map((c) => (/px$/.test(c) ? Math.max(44, Math.round(parseFloat(c) * 0.5)) + "px" : /fr$/.test(c) ? `minmax(150px, ${c})` : c)).join(" ");
  let JUMP = null; // 由 body() 設定：議程列對應的頁碼
  B.table = (b) => {
    const o = b;
    const has = (arr, k) => Array.isArray(arr) && arr.includes(k);
    const cls = ["pm-table", o.dark && "is-dark", o.tall && "is-tall", o.compact && "is-compact", o.dual && "is-dual", o.agenda && "is-agenda"].filter(Boolean).join(" ");
    const cell = (v, c, r) => {
      let inner = esc(v);
      let k = "pm-td";
      if (has(o.num, c)) k += " is-num";
      if (has(o.bold, c)) k += " is-b";
      if (has(o.center, c)) k += " is-c";
      if (o.strong === c) k += " is-strong";
      if (o.freq === c) k += " is-freq";
      if (o.code === c) inner = `<span class="pm-code">${inner}</span>`;
      if (o.pill === c) inner = `<span class="pm-tag pm-tag--${v === "必備" ? "must" : "plus"}">${inner}</span>`;
      if (o.level === c) inner = `<span class="pm-lv pm-lv--${{ 正常: 1, 預警: 2, 異常: 3, 重大: 4 }[v] || 1}">${inner}</span>`;
      if (o.prio === c) inner = `<span class="pm-lv pm-lv--${{ 最高: 4, 高: 3, 中: 1 }[v] || 1}">${inner}</span>`;
      if (o.risk === c) inner = `<span class="pm-lv pm-lv--${v === "高" ? 4 : 2}">${inner}</span>`;
      if (o.src === c) inner = `<span class="pm-src">${inner}</span>`;
      if (o.mile && c === 0) inner = `<span class="pm-mile"><i aria-hidden="true"></i>${inner}</span>`;
      if (o.agenda && c === 1) inner = inner.replace(/（(必備|加分)）/, (m, t) => `<span class="pm-agenda-tag pm-agenda-tag--${t === "必備" ? "must" : "plus"}">（${t}）</span>`);
      return `<div class="${k}" role="cell">${inner}</div>`;
    };
    const rowCls = (r) =>
      ["pm-tr", has(o.hi, r) && "is-hi", o.total === r && "is-total", has(o.warn, r) && "is-warn", has(o.alert, r) && "is-alert"].filter(Boolean).join(" ");
    return `
      <div class="pm-tw"><div class="${cls}" role="table" style="--cols:${o.w};--cols-m:${mobileCols(o.w || "")}">
        <div class="pm-tr pm-tr--head" role="row">${o.head.map((h, c) => `<div class="pm-th${has(o.center, c) || has(o.num, c) && c > 0 ? " is-c" : ""}${o.dual && c === 2 ? " is-alt" : ""}" role="columnheader">${esc(h)}</div>`).join("")}</div>
        ${o.rows.map((r, ri) => {
          const go = o.agenda && JUMP ? JUMP(ri + (o.offset || 0)) : -1; // 簡報大綱：點議程列跳到該單元
          const link = go > 0 ? ` is-link" data-go="${go}" tabindex="0" aria-label="前往：${esc(r[1])}` : "";
          return `<div class="${rowCls(ri)}${link}" role="row"><i class="pm-tr__glow" aria-hidden="true"></i>${r.map((v, c) => cell(v, c, ri)).join("")}${go > 0 ? `<i class="pm-go" aria-hidden="true">→</i>` : ""}</div>`;
        }).join("")}
      </div></div>`;
  };

  B.card = (b) => {
    let inner = "";
    if (b.ms) {
      inner = `<ol class="pm-ms">${b.ms.map(([d, t]) => `<li class="pm-li"><b class="num">${esc(d)}</b><span>${esc(t)}</span></li>`).join("")}</ol>`;
    } else {
      if (b.rbs) inner += `<ul class="pm-rbs">${b.rbs.map(([k, v]) => `<li class="pm-li"><b>${esc(k)}</b><span>：${esc(v)}</span></li>`).join("")}</ul>`;
      if (b.list) inner += `<ul class="pm-list">${b.list.map((t) => `<li class="pm-li">${esc(t)}</li>`).join("")}</ul>`;
    }
    return `
      <section class="pm-card pm-card--${b.tone || "n"}">
        <h3 class="pm-card__h"><i class="pm-card__bar" aria-hidden="true"></i><span>${esc(b.h)}</span></h3>
        <div class="pm-card__body">${inner}</div>
      </section>`;
  };

  B.stat = (b) => `
      <div class="pm-stat pm-stat--${b.tone || "n"}${b.small ? " is-small" : ""}">
        <p class="pm-stat__v num">${b.pre ? `<small>${esc(b.pre.trim())}</small>` : ""}<span class="count" data-to="${b.v}">0</span><small>${esc(b.unit || "")}</small></p>
        <p class="pm-stat__l">${esc(b.label)}</p>
      </div>`;

  B.note = (b) => `<p class="pm-note${b.tone === "box" ? " pm-note--box" : ""}">${esc(b.text)}</p>`;
  B.lines = (b) =>
    `<p class="pm-note pm-note--box pm-note--lines">${esc(b.text).replace(/(IQC|IPQC|FQC|OQC)/g, '<b class="pm-code">$1</b>')}</p>`;
  B.lead = (b) => `<p class="pm-lead">${esc(b.text)}</p>`;
  B.banner = (b) => `<p class="pm-banner"><span>${esc(b.text)}</span></p>`;

  /* WBS：第一層六項，各自往下列出第二層工作包 */
  B.wbs = (b) => `
      <div class="wbs">
        <div class="wbs__root">${esc(b.root)}</div>
        <div class="wbs__bus" aria-hidden="true"><i class="wbs-line wbs-line--v"></i><i class="wbs-line wbs-line--h"></i></div>
        <div class="wbs__cols">
          ${b.l1
            .map(
              ([h, items]) => `
          <div class="wbs__col">
            <i class="wbs-line wbs-line--drop" aria-hidden="true"></i>
            <div class="wbs__l1">${esc(h)}</div>
            <ul class="wbs__l2">${items.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
          </div>`
            )
            .join("")}
        </div>
      </div>`;

  /* 範疇基準等式：範疇說明書＋WBS＋WBS 字典＝範疇基準 */
  B.eq = (b) => `
      <div class="pm-eq">
        ${b.parts
          .map(
            ([h, t], k) => `${k ? `<span class="pm-eq__op" aria-hidden="true">＋</span>` : ""}
        <div class="pm-eq__box${k === b.hi ? " is-hi" : ""}"><b>${esc(h)}</b><span>${esc(t)}</span></div>`
          )
          .join("")}
        <span class="pm-eq__op pm-eq__op--eq">＝ ${esc(b.result)}</span>
      </div>`;

  /* 預算結構：工作包目標成本＋應變＋管理 的比例條與等式 */
  B.budget = (b) => {
    const total = b.segs.reduce((a, s) => a + s[1], 0);
    return `
      <div class="pm-budget">
        <div class="pm-budget__bar">
          ${b.segs.map(([t, v, tone]) => `<div class="pm-budget__seg pm-budget__seg--${tone}" style="width:${((v / total) * 100).toFixed(2)}%"><span>${esc(t)}</span></div>`).join("")}
        </div>
        <p class="pm-budget__eq">
          ${b.eq
            .map(([t, v], k) => `${k === 1 ? `<i>＋</i>` : k === 2 ? `<i>＝</i>` : ""}<span>${esc(t)} <b class="num count" data-to="${v}" data-comma="1">0</b></span>`)
            .join("")}
        </p>
      </div>`;
  };

  /* 甘特圖：依日期換算位置；要徑紅色、有浮時藍色 */
  B.gantt = (b) => {
    const t0 = Date.parse(b.start);
    const t1 = Date.parse(b.end);
    const pct = (d) => (((Date.parse(d) - t0) / (t1 - t0)) * 100).toFixed(3);
    const monthStarts = b.months.map((_, k) => {
      const d = new Date(Date.UTC(2026, 11 + k, 1));
      return pct(d.toISOString().slice(0, 10));
    });
    const join = pct("2027-05-16");
    return `
      <div class="gantt">
        <div class="gantt__head">
          <span></span>
          <div class="gantt__months">${b.months.map((m, k) => `<span style="left:${monthStarts[k]}%">${esc(m)}</span>`).join("")}</div>
        </div>
        <div class="gantt__rows">
          <div class="gantt__grid" aria-hidden="true">
            ${monthStarts.map((p) => `<i style="left:${p}%"></i>`).join("")}
            <i class="gantt__join" style="left:${join}%"></i>
          </div>
          ${b.bars
            .map(
              ([name, s, e, label, crit]) => `
          <div class="gantt__row">
            <span class="gantt__name">${esc(name)}</span>
            <div class="gantt__track">
              <i class="gantt__bar${crit ? " is-crit" : ""}" style="left:${pct(s)}%;width:${(pct(e) - pct(s)).toFixed(3)}%"></i>
              <span class="gantt__date num" style="${pct(e) > 88 ? `right:calc(${(100 - pct(s)).toFixed(3)}% + 12px)` : `left:calc(${pct(e)}% + 12px)`}">${esc(label)}</span>
            </div>
          </div>`
            )
            .join("")}
        </div>
        <p class="gantt__legend"><span class="is-crit">${esc(b.legend[0])}</span><span>${esc(b.legend[1])}</span></p>
      </div>`;
  };

  /* 溝通橋梁：專案經理居中，四個方向 */
  B.hub = (b) => {
    const pos = { tl: [24, 20], tr: [76, 20], bl: [24, 80], br: [76, 80] };
    return `
      <div class="hub">
        <svg class="hub__lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          ${b.nodes.map(([, , , p]) => `<path class="draw" d="M50 50 L${pos[p][0]} ${pos[p][1]}" vector-effect="non-scaling-stroke"/>`).join("")}
        </svg>
        <div class="hub__center"><span class="hub__ring" aria-hidden="true"></span><b>${esc(b.center)}</b></div>
        ${b.nodes
          .map(
            ([h, t, tone, p]) => `
        <section class="hub__node hub__node--${p} pm-card--${tone}" data-pos="${p}">
          <h3 class="pm-card__h"><i class="pm-card__bar" aria-hidden="true"></i><span>${esc(h)}</span></h3>
          <p>${esc(t)}</p>
        </section>`
          )
          .join("")}
      </div>`;
  };

  /* 溝通節奏：六個時間點 */
  B.cadence = (b) => `
      <ol class="cadence">
        ${b.items
          .map(
            ([when, h, t, tone]) => `
        <li class="cadence__item cadence__item--${tone}">
          <span class="cadence__when">${esc(when)}</span>
          <b>${esc(h)}</b>
          <span class="cadence__txt">${esc(t)}</span>
        </li>`
          )
          .join("")}
      </ol>`;

  /* 風險矩陣：P（橫）× I（縱），依風險值上色 */
  B.matrix = (b) => {
    let cells = "";
    for (let i = 5; i >= 1; i--) {
      for (let p = 1; p <= 5; p++) {
        const v = p * i;
        const lv = v >= 15 ? "hi" : v >= 8 ? "mid" : "lo";
        const txt = b.cells[`${p},${i}`];
        cells += `<div class="mx__cell mx__cell--${lv}">${txt ? txt.split(" ").map((r) => `<span class="mx__chip">${esc(r)}</span>`).join("") : ""}</div>`;
      }
    }
    return `
      <div class="mx">
        <span class="mx__y">${esc(b.yLabel)}</span>
        <div class="mx__yt num" aria-hidden="true">${[5, 4, 3, 2, 1].map((n) => `<span>${n}</span>`).join("")}</div>
        <div class="mx__grid">${cells}</div>
        <div class="mx__xt num" aria-hidden="true">${[1, 2, 3, 4, 5].map((n) => `<span>${n}</span>`).join("")}</div>
        <span class="mx__x">${esc(b.xLabel)}</span>
      </div>`;
  };

  function block(b) {
    if (Array.isArray(b)) return `<div class="pm-stack">${b.map(block).join("")}</div>`;
    return B[b.t] ? B[b.t](b) : "";
  }

  /* 開場第 1 頁：專案概要（深色） */
  /* 專案概要頁下方的議程：取第 2 頁議程表，1～6 放左欄、7～11 放右欄 */
  function ovAgenda() {
    const t = (((window.PM || {})[2] || {}).body || []).flatMap((r) => r.items).find((b) => b && b.agenda);
    if (!t) return "";
    const half = (rows, offset) => B.table({ ...t, rows, offset, dark: true, compact: false });
    return `<div class="pm-ov__agenda">${half(t.rows.slice(0, 6), 0)}${half(t.rows.slice(6), 6)}</div>`;
  }

  function overview(d) {
    return `
      <div class="pm pm--overview">
        <p class="t-label pm-ov__label">${esc(d.label)}</p>
        <h1 class="pm-ov__title split">${esc(d.title)}</h1>
        <p class="pm-ov__lead fx">${esc(d.lead)}</p>
        <div class="pm-ov__stats">
          ${d.stats
            .map(
              (s) => `
          <div class="pm-ov__stat${s.long ? " is-long" : ""}${s.word ? " is-word" : ""}">
            <p class="pm-ov__v num">${s.count != null ? `<span class="count" data-to="${s.count}"${s.comma ? ' data-comma="1"' : ""}>0</span>` : esc(s.v)}${s.unit ? `<small>${esc(s.unit)}</small>` : ""}</p>
            <p class="pm-ov__sub">${esc(s.sub)}</p>
          </div>`
            )
            .join("")}
        </div>
        ${ovAgenda()}
      </div>`;
  }

  function body(d, intro) {
    JUMP = intro && intro.jump;
    if (d.kind === "overview") {
      const h = overview(d);
      JUMP = null;
      return h;
    }
    // 撐滿剩餘高度的列：最後一個不是「只有備註／橫幅」的列
    const light = (r) => r.items.every((it) => !Array.isArray(it) && ["note", "lines", "banner", "lead"].includes(it.t));
    let grow = d.body.length - 1;
    while (grow > 0 && light(d.body[grow])) grow--;
    const html = `
      <div class="pm">
        <i class="pm-scan" aria-hidden="true"></i>
        ${d.body.map((r, k) => `<div class="pm-row${k === grow ? " is-grow" : ""}" style="--cols:${r.cols}">${r.items.map((it) => `<div class="pm-col">${block(it)}</div>`).join("")}</div>`).join("")}
      </div>`;
    JUMP = null;
    return html;
  }

  /* 資料載入指示（右下角）：LOADING 0→100%，完成後淡出 */
  const loader = () => `
      <div class="pm-load" aria-hidden="true">
        <span class="pm-load__dot"></span>
        <span class="pm-load__txt">LOADING DATA</span>
        <span class="pm-load__pct num">0%</span>
        <span class="pm-load__bar"><i></i></span>
      </div>`;

  /* ---------- 桌機：依畫布高度等比縮放內容區 ---------- */
  function fit() {
    const st = window.Stage || {};
    document.querySelectorAll(".pm").forEach((el) => {
      if (st.mobile) {
        el.style.transform = "";
        el.style.top = "";
        el.style.left = "";
        return;
      }
      if (el.classList.contains("pm--overview")) return;
      const avail = st.H - TOP - BOTTOM;
      const s = Math.min(1, avail / BODY_H);
      el.style.transform = `scale(${s.toFixed(4)})`;
      el.style.top = `${Math.round(TOP + Math.max(0, (avail - BODY_H * s) / 2) * 0.35)}px`;
      el.style.left = `calc(var(--pad-x) + ${Math.round((BODY_W * (1 - s)) / 2)}px)`;
    });
  }
  let raf = 0;
  window.addEventListener("resize", () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => requestAnimationFrame(fit));
  });

  /* ---------- 資料載入動畫 ---------- */
  const $$ = (s, r) => [...r.querySelectorAll(s)];
  const DIG = "0123456789";

  // 數字解碼：文字中的數字先亂跳，再依序定格成正確數值
  function scramble(tl, nodes, at) {
    const step = Math.min(0.018, 1 / Math.max(1, nodes.length));
    nodes.forEach((n, k) => {
      const orig = n.nodeValue;
      if (!/\d/.test(orig)) return;
      const o = { p: 0 };
      tl.to(
        o,
        {
          p: 1,
          duration: 0.7,
          ease: "none",
          onStart: () => (n.nodeValue = orig.replace(/\d/g, () => DIG[(Math.random() * 10) | 0])),
          onUpdate: () => {
            if (o.p >= 1) return (n.nodeValue = orig);
            const cut = Math.floor(orig.length * o.p);
            n.nodeValue = orig.slice(0, cut) + orig.slice(cut).replace(/\d/g, () => DIG[(Math.random() * 10) | 0]);
          },
          onComplete: () => (n.nodeValue = orig),
        },
        at + k * step
      );
    });
  }
  function textNodes(root) {
    const out = [];
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) if (w.currentNode.nodeValue.trim()) out.push(w.currentNode);
    return out;
  }

  function fx(el, tl) {
    const pm = el.querySelector(".pm");
    if (!pm) return;
    const E = "expo.out";
    const mobile = window.Stage && Stage.mobile;

    // 焦點領域：目前階段的紅色填滿
    const on = el.querySelector(".fa-bar li.is-on i");
    if (on) tl.from(on, { scaleX: 0, transformOrigin: "0 50%", duration: 0.8, ease: E }, 0.35);

    // 右下角載入指示
    const load = el.querySelector(".pm-load");
    if (load) {
      const pct = load.querySelector(".pm-load__pct");
      const txt = load.querySelector(".pm-load__txt");
      const o = { v: 0 };
      gsap.set(load, { opacity: 1 });
      txt.textContent = "LOADING DATA";
      tl.fromTo(load, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.3 }, 0.1)
        .fromTo(load.querySelector(".pm-load__bar i"), { scaleX: 0 }, { scaleX: 1, duration: 1.5, ease: "power2.inOut" }, 0.15)
        .to(o, { v: 100, duration: 1.5, ease: "power2.inOut", onUpdate: () => (pct.textContent = `${Math.round(o.v)}%`) }, 0.15)
        .add(() => (txt.textContent = "DATA READY"), 1.65)
        .to(load, { opacity: 0, duration: 0.6 }, 2.4);
    }

    // 掃描線由左往右掃過，內容跟著顯影
    const scan = pm.querySelector(".pm-scan");
    if (scan && !mobile) {
      tl.fromTo(pm, { clipPath: "inset(-40px 100% -40px 0)" }, { clipPath: "inset(-40px 0% -40px 0)", duration: 1.1, ease: "power3.inOut", clearProps: "clipPath" }, 0.2);
      tl.fromTo(scan, { left: "0%", opacity: 1 }, { left: "100%", duration: 1.1, ease: "power3.inOut" }, 0.2).to(scan, { opacity: 0, duration: 0.25 }, 1.3);
    }

    // 表格：表頭展開 → 各列依序滑入並閃一下
    $$(".pm-table", pm).forEach((t, ti) => {
      const at = 0.3 + ti * 0.15;
      tl.from(t.querySelector(".pm-tr--head"), { scaleX: 0, transformOrigin: "0 50%", duration: 0.7, ease: E }, at);
      const rows = $$(".pm-tr:not(.pm-tr--head)", t);
      tl.from(rows, { x: -36, opacity: 0, duration: 0.6, ease: E, stagger: 0.045 }, at + 0.2);
      tl.fromTo($$(".pm-tr__glow", t), { opacity: 0.9 }, { opacity: 0, duration: 0.7, ease: "power2.out", stagger: 0.045 }, at + 0.3);
    });

    // 卡片：翻起 → 標題色條展開 → 條列逐項出現
    const cards = $$(".pm-card, .hub__node", pm);
    if (cards.length) {
      tl.from(cards, { y: 46, opacity: 0, rotationX: -18, transformPerspective: 1200, transformOrigin: "50% 0", duration: 0.9, ease: E, stagger: 0.12 }, 0.35);
      tl.from($$(".pm-card__bar", pm), { scaleX: 0, transformOrigin: "0 50%", duration: 0.7, ease: E, stagger: 0.12 }, 0.45);
      tl.from($$(".pm-li", pm), { x: -18, opacity: 0, duration: 0.5, ease: E, stagger: 0.035 }, 0.7);
    }

    // 大數字卡
    const stats = $$(".pm-stat, .pm-ov__stat", el);
    if (stats.length) tl.from(stats, { y: 40, opacity: 0, scale: 0.94, duration: 0.9, ease: E, stagger: 0.12 }, 0.45);

    // 備註、引言、結語
    const misc = $$(".pm-note, .pm-lead, .pm-banner, .pm-eq__box, .pm-eq__op, .pm-budget__eq", pm);
    if (misc.length) tl.from(misc, { y: 18, opacity: 0, duration: 0.7, ease: E, stagger: 0.08 }, 0.8);
    const banner = pm.querySelector(".pm-banner span");
    if (banner) tl.from(banner, { clipPath: "inset(0 100% 0 0)", duration: 1.2, ease: "power3.inOut" }, 1.1);

    // 預算條：三段依序長出
    const segs = $$(".pm-budget__seg", pm);
    if (segs.length) tl.from(segs, { scaleX: 0, transformOrigin: "0 50%", duration: 0.7, ease: "power3.out", stagger: 0.25 }, 0.4);

    // WBS：根節點 → 連接線 → 第一層 → 第二層
    const wbs = pm.querySelector(".wbs");
    if (wbs) {
      tl.from(wbs.querySelector(".wbs__root"), { scale: 0.6, opacity: 0, duration: 0.8, ease: "back.out(1.7)" }, 0.3)
        .from(wbs.querySelector(".wbs-line--v"), { scaleY: 0, transformOrigin: "50% 0", duration: 0.3 }, 0.7)
        .from(wbs.querySelector(".wbs-line--h"), { scaleX: 0, duration: 0.5, ease: "power2.out" }, 0.9)
        .from($$(".wbs-line--drop", wbs), { scaleY: 0, transformOrigin: "50% 0", duration: 0.25, stagger: 0.05 }, 1.2)
        .from($$(".wbs__l1", wbs), { y: -16, opacity: 0, scale: 0.9, duration: 0.6, ease: "back.out(1.6)", stagger: 0.07 }, 1.3);
      $$(".wbs__l2", wbs).forEach((ul, k) => tl.from(ul.children, { y: -10, opacity: 0, duration: 0.45, ease: E, stagger: 0.06 }, 1.6 + k * 0.08));
    }

    // 甘特圖：月份格線 → 各列長條依序長出 → 日期
    const g = pm.querySelector(".gantt");
    if (g) {
      tl.from($$(".gantt__months span, .gantt__grid i", g), { opacity: 0, duration: 0.5, stagger: 0.03 }, 0.3)
        .from($$(".gantt__name", g), { x: -20, opacity: 0, duration: 0.5, ease: E, stagger: 0.05 }, 0.4)
        .from($$(".gantt__bar", g), { scaleX: 0, transformOrigin: "0 50%", duration: 0.7, ease: "power3.out", stagger: 0.08 }, 0.6)
        .from($$(".gantt__date", g), { opacity: 0, x: -10, duration: 0.4, stagger: 0.08 }, 0.9)
        .from($$(".gantt__legend span", g), { opacity: 0, y: 10, duration: 0.5, stagger: 0.1 }, 1.6);
      tl.fromTo($$(".gantt__bar.is-crit", g), { boxShadow: "0 0 0 0 rgba(179,25,66,0.55)" }, { boxShadow: "0 0 0 8px rgba(179,25,66,0)", duration: 0.9, ease: "power2.out", stagger: 0.05 }, 1.9);
    }

    // 風險矩陣：格子隨機亮起 → 風險編號彈出
    const mx = pm.querySelector(".mx");
    if (mx) {
      tl.from($$(".mx__cell", mx), { scale: 0.3, opacity: 0, duration: 0.45, ease: "back.out(1.6)", stagger: { amount: 0.7, from: "random" } }, 0.35)
        .from($$(".mx__chip", mx), { y: -24, opacity: 0, scale: 0.6, duration: 0.6, ease: "back.out(2)", stagger: 0.07 }, 1.1);
    }

    // 溝通橋梁：中心彈出，四個方向由外往內聚合（連線由 motion.js 的 .draw 繪製）
    const hub = pm.querySelector(".hub");
    if (hub) {
      tl.from(hub.querySelector(".hub__center"), { scale: 0.4, opacity: 0, duration: 0.9, ease: "back.out(1.8)" }, 0.3);
      tl.fromTo(hub.querySelector(".hub__ring"), { scale: 0.9, opacity: 0.8 }, { scale: 1.8, opacity: 0, duration: 1.4, ease: "power2.out", repeat: 1 }, 0.8);
    }

    // 溝通節奏
    const cad = $$(".cadence__item", pm);
    if (cad.length) tl.from(cad, { y: 50, opacity: 0, rotationY: -30, transformPerspective: 1000, duration: 0.8, ease: E, stagger: 0.09 }, 0.35);

    // 數字解碼（表格、條列、甘特日期）
    if (!mobile) {
      const nodes = $$(".pm-td, .pm-li, .gantt__date, .wbs__l2 li, .cadence__txt", pm).flatMap(textNodes);
      scramble(tl, nodes, 0.45);
    }
  }

  window.PMPage = { head, body, loader, fit, fx };
})();
