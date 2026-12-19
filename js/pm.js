/* =========================================================
   pm.js — 內容頁（五大流程整編版）
   - 內容在 data/pm-data.js（照最新版簡報原文），這裡只負責版面與動畫
   - render.js 遇到 type: "pm" 時呼叫 PMPage.head() / PMPage.body()
   - 桌機：內容區以 1400×760 設計，畫面較矮時由 PMPage.fit() 等比縮小
   - 手機：內容改成直向堆疊、可上下捲動（css/pm.css 的 .is-mobile 規則）
   - 資料載入動畫：PMPage.fx() 由 js/motion.js 的進場動畫呼叫；只動位移、縮放與透明度，結尾不改版面
   ========================================================= */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const pad2 = (n) => String(n).padStart(2, "0");
  const BODY_W = 1400;
  const BODY_H = 760;
  const TOP = 236;   // 內容區上緣（標題下方）
  const BOTTOM = 40; // 內容區下方保留
  let CTX = {}; // 由 body() 設定：jump(章) / page(原簡報頁碼) → 網頁頁碼

  // 可點選前往：data-go 交給 navigator.js
  const go = (n, label) => (n > 0 ? ` is-link" data-go="${n}" tabindex="0" aria-label="前往：${esc(label)}` : "");
  // 「輸出 → …」：箭頭前為標籤、後為內容
  const outLine = (t) => {
    const k = t.indexOf("→");
    return k < 0 ? esc(t) : `<span>${esc(t.slice(0, k).trim())}</span><i aria-hidden="true">→</i><b>${esc(t.slice(k + 1).trim())}</b>`;
  };

  /* ---------- 標題區 ---------- */
  /* 簡報大綱的標示（取代五大流程列）：OUTLINE｜簡報大綱｜01 / 04 */
  const outline = (o) => `<p class="pm-outline fx"><b>OUTLINE</b><span>簡報大綱</span><span class="num">${pad2(o.step)} / ${pad2(o.total)}</span></p>`;

  function head(d, ctx) {
    const intro = ctx && ctx.intro;
    if (d.kind === "overview") return intro ? `<header class="head head--pm head--intro">${outline(ctx)}</header>` : "";
    const top = intro ? outline(ctx) : "";
    return `
      <header class="head head--pm${intro ? " head--intro" : ""}">
        ${top}
        <h1 class="pm-title split">${esc(d.title)}</h1>
        ${d.sub ? `<p class="pm-sub${d.subWrap ? " is-wrap" : ""} fx">${esc(d.sub)}</p>` : ""}
      </header>`;
  }

  /* ---------- 數據視覺：共用漸層（每個色調一組，由亮到深）＋環形圖 ---------- */
  const GRAD = { n: ["#4C7BEA", "#0A3161"], t: ["#3CCBBE", "#12807C"], o: ["#F6B26B", "#E07A34"], r: ["#F08A7E", "#C8443F"], g: ["#8FD19C", "#4C8A5C"], y: ["#F0D17A", "#C4952F"] };
  if (!document.getElementById("pm-defs")) {
    const defs = `<svg id="pm-defs" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${Object.entries(GRAD)
      .map(([k, [a, b]]) => `<linearGradient id="pmg-${k}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`)
      .join("")}<pattern id="pm-dotland" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="2.2" fill="#BFE0FF"/></pattern></defs></svg>`;
    document.body.insertAdjacentHTML("afterbegin", defs);
  }
  // 環形圖：pct 為弧長百分比（0–100），進場時由 0 畫到 pct
  const ring = (pct, tone, cls = "") => `
        <svg class="pm-ring ${cls}" viewBox="0 0 120 120" aria-hidden="true">
          <circle class="pm-ring__track" cx="60" cy="60" r="52"/>
          <circle class="pm-ring__arc" cx="60" cy="60" r="52" pathLength="100" stroke="url(#pmg-${tone})" data-p="${pct}" style="stroke-dasharray:${pct} 100" transform="rotate(-90 60 60)"/>
        </svg>`;

  /* ---------- 區塊 ---------- */
  const B = {};

  // 手機欄寬：固定欄縮為一半，彈性欄至少 120px
  const mobileCols = (w) =>
    w.split(/\s+/).map((c) => (/px$/.test(c) ? Math.max(44, Math.round(parseFloat(c) * 0.5)) + "px" : /fr$/.test(c) ? `minmax(120px, ${c})` : c)).join(" ");

  B.table = (o) => {
    const has = (arr, k) => Array.isArray(arr) && arr.includes(k);
    const cell = (v, c) => {
      let k = "pm-td";
      if (has(o.bold, c)) k += " is-b";
      if (has(o.center, c)) k += " is-c";
      if (o.strong === c) k += ` is-strong${o.strongTone ? " is-" + o.strongTone : ""}`;
      return `<div class="${k}" role="cell">${esc(v)}</div>`;
    };
    // hot：[欄位, 值]，該欄等於該值的列整列標色（例：要徑＝是）；dense：列高壓縮，給列數多的表
    const hot = (r) => (o.hot && r[o.hot[0]] === o.hot[1] ? " is-hot" : "");
    return `
      <div class="pm-tw"><div class="pm-table${o.dense ? " is-dense" : ""}" role="table" style="--cols:${o.w};--cols-m:${mobileCols(o.w || "")}">
        <div class="pm-tr pm-tr--head" role="row">${o.head.map((h, c) => `<div class="pm-th${has(o.center, c) ? " is-c" : ""}" role="columnheader">${esc(h)}</div>`).join("")}</div>
        ${o.rows.map((r) => `<div class="pm-tr${hot(r)}" role="row"><i class="pm-tr__glow" aria-hidden="true"></i>${r.map(cell).join("")}</div>`).join("")}
      </div></div>`;
  };

  /* 工作分工：每列一張組員卡（頭像＋姓名＋單元＋可點的對應頁面）；同一人同色 */
  B.team = (o) => {
    const TONES = ["n", "t", "o", "r", "g", "y"];
    const toneOf = {};
    let k = 0;
    o.rows.forEach(([who]) => { if (!(who in toneOf)) toneOf[who] = TONES[k++ % TONES.length]; });
    const [hWho, hUnit, hRefs] = o.head;
    return `
      <div class="pm-mates">
        <div class="pm-mates__legend pmx" aria-hidden="true"><span><i class="bg-n"></i>${esc(hWho)}</span><b>→</b><span><i class="bg-t"></i>${esc(hUnit)}</span><b>→</b><span><i class="bg-o"></i>${esc(hRefs)}</span></div>
        <div class="pm-mates__grid">${o.rows
          .map(([who, unit, refs]) => {
            const names = who.split("／");
            const units = [].concat(unit);
            const photo = (o.photos || {})[names[0]];
            return `
          <article class="pm-mate t-${toneOf[who]}${photo ? " has-photo" : ""} pmx" aria-label="${esc(names.join("、"))}：${esc(units.join("、"))}">
            <i class="pm-mate__bg" aria-hidden="true"><i class="pm-mate__bubble"></i><i class="pm-mate__mark">${esc(names[0].charAt(0))}</i></i>${
              photo ? `<img class="pm-mate__photo" src="assets/team/${photo}.webp" alt="" aria-hidden="true" decoding="async">` : ""
            }
            <header class="pm-mate__head">
              <span class="pm-mate__id"><b class="pm-mate__name">${names.map((n) => `<span>${esc(n)}</span>`).join("")}</b>${units.map((u) => `<span class="pm-mate__unit">${esc(u)}</span>`).join("")}</span>
            </header>
            <div class="pm-mate__refs">${refs
              .map(([p, t]) => {
                const n = CTX.page ? CTX.page(p) : -1;
                return `<button type="button" class="pm-ref${go(n, t)}"><b class="num">P.${pad2(n + 1)}</b><span>${esc(t)}</span><i aria-hidden="true">→</i></button>`;
              })
              .join("")}</div>
          </article>`;
          })
          .join("")}
        </div>
      </div>`;
  };

  B.card = (b) => `
      <section class="pm-card pm-card--${b.tone || "n"} pmx">
        <h3 class="pm-card__h"><i class="pm-card__bar" aria-hidden="true"></i><span>${esc(b.h)}</span></h3>
        <div class="pm-card__body"><ul class="pm-list">${b.list.map((t) => `<li class="pm-li">${esc(t)}</li>`).join("")}</ul></div>
      </section>`;

  B.note = (b) => `<p class="pm-note pm-note--${b.tone || "n"} pmx">${esc(b.text)}</p>`;
  B.h = (b) => `<h3 class="pm-h pmx">${esc(b.text)}</h3>`;
  B.banner = (b) => `<p class="pm-banner"><span>${esc(b.text)}</span></p>`;
  B.pair = (b) => `<div class="pm-pair t-${b.tone} pmx"><b>${esc(b.h)}</b><span>${esc(b.text)}</span></div>`;

  /* 編號列：圓形編號＋標題＋說明 */
  B.steps = (b) => `
      <ol class="pm-steps${b.compact ? " is-compact" : ""}">
        ${b.items.map((s) => `<li class="pm-step t-${s.tone} pmx"><i class="pm-dot num">${s.n}</i><b>${esc(s.h)}</b><span>${esc(s.t)}</span></li>`).join("")}
      </ol>`;

  /* 五大流程鏈：編號、流程、問題、輸出、時間（大綱頁可點選前往該流程） */
  B.flow = (b) => `
      <ol class="pm-flow${b.loop ? " is-loop" : ""}${b.go ? " is-auto" : ""}">
        ${b.items
          .map(
            (s, k) => `${k ? `<li class="pm-flow__arrow t-${b.items[k - 1].tone}" aria-hidden="true"><i></i></li>` : ""}
        <li class="pm-flow__item t-${s.tone} pmx${b.go && CTX.jump ? go(CTX.jump(s.n), s.name) : ""}">
          <i class="pm-dot pm-dot--lg num">${s.n}</i>
          <b class="pm-flow__name">${esc(s.name)}</b>
          <span class="pm-flow__q">${esc(s.q)}</span>
          <span class="pm-flow__box">${esc(s.box)}</span>
          ${s.time ? `<span class="pm-pill">${esc(s.time)}</span>` : ""}
        </li>`
          )
          .join("")}
      </ol>`;

  /* 流程輪播：進入該頁後每項背景色塊依序亮起（每項停 2 秒、循環）；
     滑鼠移到某一項就停在該項，移開後從該項繼續輪播；離開該頁即清除 */
  (function flowAuto() {
    const STEP = 2000, FIRST = 1200;
    const setOn = (f, k) => {
      f._on = k;
      f.querySelectorAll(".pm-flow__item").forEach((it, i) => it.classList.toggle("is-on", i === k));
    };
    setInterval(() => {
      const now = performance.now();
      document.querySelectorAll(".pm-flow.is-auto").forEach((f) => {
        if (!f.closest(".slide.is-active")) {
          if (f._on != null) { setOn(f, -1); f._on = null; f._hold = false; }
          return;
        }
        if (f._hold) return;
        if (f._on == null) { f._on = -1; f._next = now + FIRST; }
        if (now >= f._next) {
          const n = f.querySelectorAll(".pm-flow__item").length;
          setOn(f, (f._on + 1) % n);
          f._next = now + STEP;
        }
      });
    }, 100);
    document.addEventListener("mouseover", (e) => {
      const it = e.target.closest && e.target.closest(".pm-flow.is-auto .pm-flow__item");
      if (!it) return;
      const f = it.parentElement;
      f._hold = true;
      setOn(f, [...f.querySelectorAll(".pm-flow__item")].indexOf(it));
    });
    document.addEventListener("mouseout", (e) => {
      const f = e.target.closest && e.target.closest(".pm-flow.is-auto");
      if (!f || !f._hold) return;
      const to = e.relatedTarget;
      if (to && to.closest && to.closest(".pm-flow__item") && f.contains(to)) return;
      f._hold = false;
      f._next = performance.now() + STEP;
    });
  })();

  /* 關稅堆疊長條 */
  B.tariff = (b) => `
      <div class="tariff">
        ${b.bars
          .map(
            (bar) => `
        <div class="tariff__col">
          <b class="tariff__total num t-${bar.segs[0][2]}">${esc(bar.total)}</b>
          <div class="tariff__stack" style="height:${((bar.segs.reduce((a, s) => a + s[1], 0) / b.max) * 100).toFixed(2)}%">
            ${bar.segs.map(([t, v, tone]) => `<div class="tariff__seg bg-${tone}" style="flex:${v}"><span>${esc(t)}</span></div>`).join("")}
          </div>
          <span class="tariff__name">${esc(bar.name)}</span>
        </div>`
          )
          .join("")}
      </div>`;

  B.delta = (b) => `<div class="pm-delta t-o">${ring(Math.min(100, Math.abs(parseFloat(b.v)) || 0), "o")}<div class="pm-delta__in"><b class="num">${esc(b.v)}</b><span>${esc(b.unit)}</span></div></div>`;

  /* 邊界大數字卡 */
  B.kpi = (b) => `
      <div class="pm-kpi t-${b.tone} pmx">
        <div class="pm-kpi__ring">${ring(100, b.tone)}<p class="pm-kpi__v num${String(b.v).length >= 4 ? " is-long" : ""}">${esc(b.v)}<small>${esc(b.unit)}</small></p></div>
        <div class="pm-kpi__txt"><b>${esc(b.h)}</b><span>${esc(b.sub)}</span></div>
      </div>`;
  B.nodo = (b) => `<div class="pm-nodo pmx"><b>${esc(b.h)}</b>${b.list.map((t) => `<span>${esc(t)}</span>`).join("")}</div>`;

  /* 磚塊：色條＋（編號／圖示）＋標題＋說明＋小字／膠囊 */
  B.tiles = (b) => `
      <div class="pm-tiles${b.big ? " is-big" : ""}" style="--n:${b.cols}">
        ${b.items
          .map(
            (s, k) => `
        <div class="pm-tile t-${s.tone} pmx${s.icon ? " has-icon" : ""}${s.soft ? " is-soft" : ""}">
          ${b.num ? `<i class="pm-dot num">${k + 1}</i>` : s.icon ? `<i class="pm-dot pm-dot--icon">${esc(s.icon)}</i>` : ""}
          <div class="pm-tile__txt">
            <b class="pm-tile__h">${s.no ? `<span class="pm-tile__no num">${esc(s.no)}</span>` : ""}${esc(s.h)}</b>
            ${s.t ? `<span class="pm-tile__t">${esc(s.t)}</span>` : ""}
            ${s.s ? `<span class="pm-tile__s">${esc(s.s)}</span>` : ""}
            ${s.pill ? `<span class="pm-pill">${esc(s.pill)}</span>` : ""}
          </div>
        </div>`
          )
          .join("")}
      </div>`;

  /* 九個計畫環繞整合基準：中央光暈＋外圈大小不一的圓 */
  // 每個節點：[角度, 半徑倍率, 直徑 px, 樣式 fill 實心／line 虛線淡底]（依序對應 nodes）
  const ORBIT_LAYOUT = [
    [-90, 1.0, 150, "fill"], [-48, 1.03, 128, "fill"], [-6, 1.0, 146, "fill"],
    [36, 0.97, 116, "fill"], [78, 1.0, 104, "line"], [118, 1.0, 138, "line"],
    [160, 1.0, 120, "fill"], [200, 1.03, 110, "line"], [240, 1.0, 104, "line"],
  ];
  // 裝飾小點：[角度, 半徑倍率, 直徑, 色調, 樣式]
  const ORBIT_DOTS = [
    [-68, 1.0, 22, "t", "fill"], [-27, 1.0, 34, "o", "line"], [14, 1.0, 18, "r", "fill"],
    [57, 1.0, 30, "g", "line"], [98, 1.0, 16, "n", "fill"], [139, 1.0, 34, "y", "line"],
    [180, 1.0, 20, "r", "fill"], [220, 1.0, 26, "t", "line"], [262, 1.0, 18, "o", "fill"],
  ];
  B.orbit = (b) => {
    const W = 1400, H = 700, cx = W / 2, cy = H / 2, rx = 520, ry = 272;
    const at = (deg, f) => {
      const t = (deg * Math.PI) / 180;
      return [cx + rx * f * Math.cos(t), cy + ry * f * Math.sin(t)];
    };
    const pc = (x, y) => `left:${((x / W) * 100).toFixed(2)}%;top:${((y / H) * 100).toFixed(2)}%`;
    // 隨機漂浮：每顆圓有自己的路徑、週期與起始相位（只動 translate，不影響版面）
    const rnd = (lo, hi) => lo + Math.random() * (hi - lo);
    const drift = (amp) => {
      const pts = [1, 2, 3].map(() => {
        const t = Math.random() * Math.PI * 2, r = rnd(amp * 0.45, amp);
        return [(r * Math.cos(t)).toFixed(1), (r * Math.sin(t)).toFixed(1)];
      });
      const dur = rnd(7, 12);
      return pts.map(([x, y], k) => `--fx${k + 1}:${x}px;--fy${k + 1}:${y}px`).join(";") + `;--fdur:${dur.toFixed(1)}s;--fdel:-${rnd(0, dur).toFixed(1)}s`;
    };
    return `
      <div class="orbit">
        <svg class="orbit__rings" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
          <ellipse class="orbit__r orbit__r--outer" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/>
          <ellipse class="orbit__r orbit__r--far" cx="${cx}" cy="${cy}" rx="${rx + 70}" ry="${ry + 52}"/>
          <ellipse class="orbit__r orbit__r--mid" cx="${cx}" cy="${cy}" rx="${rx - 120}" ry="${ry - 82}"/>
          <ellipse class="orbit__r orbit__r--tilt" cx="${cx}" cy="${cy}" rx="330" ry="112" transform="rotate(-9 ${cx} ${cy})"/>
          <ellipse class="orbit__r orbit__r--tilt2" cx="${cx}" cy="${cy}" rx="300" ry="96" transform="rotate(8 ${cx} ${cy})"/>
        </svg>
        <div class="orbit__glow" aria-hidden="true"></div>
        <div class="orbit__center"><b>${esc(b.center)}</b><span class="num">${esc(b.core)}</span></div>
        ${ORBIT_DOTS.map(([d, f, z, tone, st]) => {
          const [x, y] = at(d, f);
          return `<i class="orbit__dot is-${st} t-${tone}" style="${pc(x, y)};--d:${z}px;${drift(16)}" aria-hidden="true"></i>`;
        }).join("")}
        ${b.nodes
          .map(([t, tone], k) => {
            const [d, f, z, st] = ORBIT_LAYOUT[k % ORBIT_LAYOUT.length];
            const [x, y] = at(d, f);
            return `<div class="orbit__node is-${st} t-${tone}${t.length >= 4 ? " is-long" : ""}" style="${pc(x, y)};--d:${z}px;${drift(14)}"><span>${esc(t)}</span></div>`;
          })
          .join("")}
      </div>`;
  };

  /* WBS 工作包與目標成本長條 */
  B.wbsbar = (b) => `
      <div class="wbsbar">
        <p class="wbsbar__label">${esc(b.label)}</p>
        ${b.rows
          .map(
            ([name, date, v, label, tone]) => `
        <div class="wbsbar__row t-${tone} pmx">
          <div class="wbsbar__name"><b>${esc(name)}</b><span class="num">${esc(date)}</span></div>
          <div class="wbsbar__track"><i class="wbsbar__bar bg-${tone}" style="width:${v ? Math.max(0.8, (v / b.max) * 100).toFixed(2) : 1.2}%"></i></div>
          <b class="wbsbar__v num">${esc(label)}</b>
        </div>`
          )
          .join("")}
      </div>`;

  B.dots = (b) => `
      <section class="pm-dots pmx">
        <h3>${esc(b.h)}</h3>
        <ul>${b.items.map(([t, tone]) => `<li class="pm-li"><i class="bg-${tone}"></i>${esc(t)}</li>`).join("")}</ul>
      </section>`;

  /* 甘特圖：月份欄＋各路徑長條＋5/16 匯流線 */
  B.gantt = (b) => {
    const t0 = Date.parse(b.start);
    const t1 = Date.parse(b.end);
    const pct = (d) => ((Date.parse(d) - t0) / (t1 - t0)) * 100;
    return `
      <div class="gantt">
        <div class="gantt__head"><span></span><div class="gantt__months">${b.months.map((m) => `<span>${esc(m)}</span>`).join("")}</div></div>
        <div class="gantt__rows">
          <div class="gantt__grid" aria-hidden="true">${b.months.map(() => "<i></i>").join("")}
            <span class="gantt__join" style="left:${pct(b.join).toFixed(2)}%"><em>${esc(b.joinLabel)}</em></span>
          </div>
          ${b.bars
            .map(
              ([name, s, e, tone]) => `
          <div class="gantt__row">
            <span class="gantt__name">${esc(name)}</span>
            <div class="gantt__track"><i class="gantt__bar bg-${tone}" style="left:${pct(s).toFixed(2)}%;width:${(pct(e) - pct(s)).toFixed(2)}%"></i></div>
          </div>`
            )
            .join("")}
        </div>
      </div>`;
  };

  /* 里程碑時間線：上下交錯 */
  B.timeline = (b) => `
      <div class="tline">
        <i class="tline__axis" aria-hidden="true"></i>
        ${b.items
          .map(
            ([d, t, side, hot], k) => `
        <div class="tline__pt is-${side}${hot ? " is-hot" : ""}" style="left:${((k / (b.items.length - 1)) * 100).toFixed(2)}%">
          <i class="tline__stem" aria-hidden="true"></i><i class="tline__dot" aria-hidden="true"></i>
          <div class="tline__lab"><b class="num">${esc(d)}</b><span>${esc(t)}</span></div>
        </div>`
          )
          .join("")}
      </div>`;

  /* 成本架構：比例條＋BAC／總預算刻度 */
  B.costbar = (b) => {
    const total = Math.max(...b.lines.map((l) => l[1]));
    return `
      <div class="costbar">
        <div class="costbar__bar">${b.segs
          .map(([t, v, w, tone]) => `<div class="costbar__seg bg-${tone}" style="width:${((w / total) * 100).toFixed(2)}%">${t ? `<span>${esc(t)}</span>` : ""}<b class="num">${esc(v)}</b></div>`)
          .join("")}</div>
        ${b.lines.map(([t, v, tone]) => `<div class="costbar__line t-${tone}" style="width:${((v / total) * 100).toFixed(2)}%"><i></i><span>${esc(t)}</span></div>`).join("")}
      </div>`;
  };

  /* 品質關卡：四段卡片＋箭頭 */
  /* 關卡路線：一排白卡（左緣折頁陰影＋卡間 V 形箭頭），後方一條波浪道路與行駛中的小貨車；最後一關整張上色 */
  B.stages = (b) => {
    const n = b.items.length;
    const road = "M -40 470 C 140 470, 180 318, 360 318 S 560 560, 760 560 S 1000 330, 1160 352 S 1350 470, 1460 450";
    return `
      <div class="route">
        <svg class="route__road" viewBox="0 0 1400 605" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="route-g" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stop-color="#4C7BEA"/><stop offset="0.36" stop-color="#3CCBBE"/><stop offset="0.68" stop-color="#F6B26B"/><stop offset="1" stop-color="#F08A7E"/>
            </linearGradient>
            <filter id="route-blur" x="-5%" y="-30%" width="110%" height="160%"><feGaussianBlur stdDeviation="16"/></filter>
          </defs>
          <path class="route__glow" d="${road}" stroke="url(#route-g)" filter="url(#route-blur)"/>
          <path class="route__lane" d="${road}" stroke="url(#route-g)" pathLength="1"/>
          <path class="route__dash" d="${road}"/>
          <g class="route__truck">
            <animateMotion dur="11s" repeatCount="indefinite" rotate="auto" path="${road}"/>
            <rect x="-17" y="-9" width="24" height="18" rx="3" fill="#0A3161"/>
            <rect x="8" y="-8" width="10" height="16" rx="3" fill="#2D5BD8"/>
            <rect x="12" y="-6" width="4" height="12" rx="1.5" fill="#BFE0FF"/>
            <circle cx="-10" cy="-10" r="3" fill="#1B2433"/><circle cx="-10" cy="10" r="3" fill="#1B2433"/>
            <circle cx="12" cy="-10" r="3" fill="#1B2433"/><circle cx="12" cy="10" r="3" fill="#1B2433"/>
          </g>
        </svg>
        <ol class="route__cards">${b.items
          .map(
            (s, k) => `
          <li class="route__card t-${s.tone}${k === n - 1 ? " is-goal" : ""} pmx">
            ${k ? `<i class="route__chev" aria-hidden="true"></i>` : ""}
            <h3 class="route__h">${esc(s.h)}</h3>
            <ul class="route__list">${s.list.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
            <span class="route__step num">STEP ${pad2(k + 1)} <b aria-hidden="true">+</b></span>
          </li>`
          )
          .join("")}</ol>
      </div>`;
  };

  /* 縱軸文字：直書、字正立；結尾的 ↑ 移到最上方 */
  const vlabel = (t) => {
    const m = String(t).match(/^(.*?)\s*↑$/);
    return m ? `<i aria-hidden="true">↑</i>${esc(m[1])}` : esc(t);
  };

  /* 權力／利益方格 */
  B.quad = (b) => `
      <div class="quad">
        <span class="quad__y" aria-label="${esc(b.y)}">${vlabel(b.y)}</span>
        <div class="quad__grid">
          ${b.cells
            .map(
              (c) => `
          <div class="quad__cell${c.hot ? " is-hot" : ""} pmx">
            <b>${esc(c.h)}</b>
            ${c.chips.map((t) => `<span class="quad__chip">${esc(t)}</span>`).join("")}
          </div>`
            )
            .join("")}
        </div>
        <span class="quad__x">${esc(b.x)}</span>
      </div>`;

  /* 風險矩陣：P（橫）× I（縱），格內為風險值 */
  B.matrix = (b) => {
    let cells = "";
    for (let i = 5; i >= 1; i--) {
      for (let p = 1; p <= 5; p++) {
        const v = p * i;
        const lv = v >= 15 ? "hi" : v >= 8 ? "mid" : "lo";
        cells += `<div class="mx__cell mx__cell--${lv} num">${b.values ? v : ""}</div>`;
      }
    }
    return `
      <div class="mx">
        <span class="mx__y" aria-label="${esc(b.yLabel)}">${vlabel(b.yLabel)}</span>
        <div class="mx__yt num" aria-hidden="true">${[5, 4, 3, 2, 1].map((n) => `<span>${n}</span>`).join("")}</div>
        <div class="mx__grid">${cells}</div>
        <div class="mx__xt num" aria-hidden="true">${[1, 2, 3, 4, 5].map((n) => `<span>${n}</span>`).join("")}</div>
        <span class="mx__x">${esc(b.xLabel)}</span>
      </div>`;
  };

  B.risks = (b) => `
      <ol class="risks">${b.items
        .map(([code, t, v]) => `<li class="risks__item pmx"><span class="pm-code bg-r">${esc(code)}</span><b>${esc(t)}</b><em class="num">${v}</em></li>`)
        .join("")}</ol>`;

  /* 採購包 */
  B.pkgs = (b) => `
      <ol class="pkgs">${b.items
        .map(([code, t, d, tone]) => `<li class="pkgs__item t-${tone} pmx"><span class="pm-code bg-${tone}">${esc(code)}</span><b>${esc(t)}</b><em class="num">${esc(d)}</em></li>`)
        .join("")}</ol>`;

  /* 付款證據鏈 */
  B.chain = (b) => `
      <ol class="chain">
        <i class="chain__line" aria-hidden="true"></i>
        ${b.items.map(([h, t, tone]) => `<li class="chain__item t-${tone} pmx"><i class="bg-${tone}"></i><b>${esc(h)}</b><span>${esc(t)}</span></li>`).join("")}
      </ol>`;

  /* 五條執行主軸 */
  B.lanes = (b) => `
      <ol class="lanes">${b.items
        .map(
          ([n, name, mid, res, tone]) => `
        <li class="lanes__row t-${tone} pmx">
          <i class="pm-dot num">${n}</i>
          <b class="lanes__name">${esc(name)}</b>
          <span class="lanes__arrow" aria-hidden="true">→</span>
          <span class="lanes__mid">${esc(mid)}</span>
          <span class="lanes__arrow" aria-hidden="true">→</span>
          <b class="lanes__res">${esc(res)}</b>
        </li>`
        )
        .join("")}</ol>`;

  /* 試產就緒 Gate：未完成｜GO｜全數完成 */
  B.gate = (b) => `
      <div class="gate">
        <div class="gate__side gate__side--no pmx"><b>${esc(b.no[0])}</b><span>${esc(b.no[1])}</span></div>
        <div class="gate__go"><i class="gate__ring" aria-hidden="true"></i><b>${esc(b.go)}</b><span class="num">${esc(b.date)}</span></div>
        <div class="gate__side gate__side--yes pmx"><b>${esc(b.yes[0])}</b><span>${esc(b.yes[1])}</span></div>
      </div>`;

  /* 三個關鍵日期 */
  B.dates = (b) => `
      <ol class="dates">${b.items
        .map(
          ([d, h, t, tone], k) => `${k ? `<li class="dates__arrow" aria-hidden="true"><i></i></li>` : ""}
        <li class="dates__item t-${tone}">
          <span class="dates__circle num">${ring(100, tone)}<em>${esc(d)}</em></span>
          <b>${esc(h)}</b>
          <span class="dates__box pmx">${esc(t)}</span>
        </li>`
        )
        .join("")}</ol>`;

  /* 變更控制六步驟 */
  /* 流程階梯：一條由左下往右上升起的藍色光帶，每一步立一根光柱＋光環，標題與說明在光柱上方 */
  B.process = (b) => {
    const n = b.items.length, W = 1400, H = 605, Y0 = 505, Y1 = 238;
    const xs = b.items.map((_, k) => ((k + 0.5) / n) * W);
    const ys = b.items.map((_, k) => Y0 - (k * (Y0 - Y1)) / Math.max(1, n - 1));
    const slope = n > 1 ? (ys[0] - ys[1]) / (xs[1] - xs[0]) : 0;
    const yAt = (x) => ys[0] + (xs[0] - x) * slope;
    const T = 34, F = 24;
    const pt = (x, y) => `${x.toFixed(1)},${y.toFixed(1)}`;
    const top = [pt(0, yAt(0) - T), pt(W, yAt(W) - T), pt(W, yAt(W) + T), pt(0, yAt(0) + T)].join(" ");
    const front = [pt(0, yAt(0) + T), pt(W, yAt(W) + T), pt(W, yAt(W) + T + F), pt(0, yAt(0) + T + F)].join(" ");
    const seams = b.items.slice(1).map((_, k) => {
      const x = ((k + 1) / n) * W, y = yAt(x);
      return `<line x1="${(x + 12).toFixed(1)}" y1="${(y - T).toFixed(1)}" x2="${(x - 12).toFixed(1)}" y2="${(y + T).toFixed(1)}"/>`;
    }).join("");
    return `
      <div class="proc">
        <svg class="proc__band" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="proc-top" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#C9D9FB"/><stop offset="0.55" stop-color="#7FA2F2"/><stop offset="1" stop-color="#2D5BD8"/></linearGradient>
            <linearGradient id="proc-front" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#B9CCF5"/><stop offset="1" stop-color="#173E9E"/></linearGradient>
            <filter id="proc-blur" x="-10%" y="-50%" width="120%" height="200%"><feGaussianBlur stdDeviation="18"/></filter>
          </defs>
          <polygon class="proc__shadow" points="${front}" filter="url(#proc-blur)"/>
          <polygon points="${front}" fill="url(#proc-front)"/>
          <polygon points="${top}" fill="url(#proc-top)"/>
          <g class="proc__seams">${seams}</g>
        </svg>
        <ol class="proc__list">${b.items
          .map(
            ([h, t, tone], k) => `
          <li class="proc__item t-${tone} pmx" style="left:${((xs[k] / W) * 100).toFixed(3)}%;top:${((ys[k] / H) * 100).toFixed(3)}%">
            <i class="proc__halo" aria-hidden="true"></i>
            <i class="proc__ring" aria-hidden="true"></i>
            <i class="proc__pillar" aria-hidden="true"></i>
            <div class="proc__label"><em class="num">${pad2(k + 1)}</em><b>${esc(h)}</b><span>${esc(t)}</span></div>
          </li>`
          )
          .join("")}</ol>
      </div>`;
  };

  /* 打勾／編號清單 */
  B.checks = (b) => `
      <ol class="checks">${b.items
        .map(
          ([m, h, t, tone]) => `
        <li class="checks__row t-${tone} pmx">
          <i class="checks__mark bg-${tone} num">${esc(m)}</i>
          <b>${esc(h)}</b>
          <span>${esc(t)}</span>
        </li>`
        )
        .join("")}</ol>`;

  /* 說明小字（灰） */
  B.caption = (b) => `<p class="pm-caption pmx">${esc(b.text)}</p>`;

  /* 權力×利益分類列：分類｜對象｜重點 */
  B.qrows = (b) => `
      <div class="qrows">${b.items
        .map(
          ([h, who, what, tone]) => `
        <div class="qrows__row t-${tone} pmx">
          <b class="qrows__h">${esc(h)}</b>
          <span class="qrows__who">${esc(who)}</span>
          <span class="qrows__what">${esc(what)}</span>
        </div>`
        )
        .join("")}</div>`;

  /* S 曲線：累計預算折線＋BAC 水平線 */
  B.scurve = (b) => {
    const n = b.labels.length;
    const X = (k) => (k / (n - 1)) * 100;
    const Y = (v) => 100 - (v / b.max) * 100;
    return `
      <div class="scurve">
        <div class="scurve__plot">
          <div class="scurve__ticks" aria-hidden="true">${b.ticks.map((t) => `<span class="num" style="bottom:${((t / b.max) * 100).toFixed(2)}%">${t.toLocaleString("en-US")}</span>`).join("")}</div>
          <div class="scurve__area">
            ${b.ticks.map((t) => `<i class="scurve__grid" style="bottom:${((t / b.max) * 100).toFixed(2)}%"></i>`).join("")}
            <svg class="scurve__svg" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="${esc(b.series.map((x) => x.name).join("、"))}">
              <defs><linearGradient id="sc-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${GRAD[b.series[0].tone][0]}" stop-opacity="0.45"/><stop offset="1" stop-color="${GRAD[b.series[0].tone][0]}" stop-opacity="0"/></linearGradient></defs>
              <polygon class="scurve__fill" fill="url(#sc-fill)" points="${b.series[0].values.map((v, k) => `${X(k).toFixed(2)},${Y(v).toFixed(2)}`).join(" ")} 100,100 0,100"/>
              ${b.series
                .map((x) => `<polyline class="scurve__line s-${x.tone}" vector-effect="non-scaling-stroke" points="${x.values.map((v, k) => `${X(k).toFixed(2)},${Y(v).toFixed(2)}`).join(" ")}"/>`)
                .join("")}
            </svg>
            ${b.series[0].values.map((v, k) => `<i class="scurve__dot bg-${b.series[0].tone}" style="left:${X(k).toFixed(2)}%;bottom:${(100 - Y(v)).toFixed(2)}%"></i>`).join("")}
          </div>
          <div class="scurve__labels">${b.labels.map((l, k) => `<span style="left:${X(k).toFixed(2)}%">${esc(l)}</span>`).join("")}</div>
        </div>
        <ul class="scurve__legend">${b.series.map((x) => `<li><i class="bg-${x.tone}"></i>${esc(x.name)}</li>`).join("")}</ul>
      </div>`;
  };

  /* 風險因應卡：編號＋風險名＋負責｜措施 */
  B.rcards = (b) => `
      <div class="rcards">${b.items
        .map(
          ([code, name, act]) => `
        <div class="rcards__card pmx">
          <b class="rcards__h"><span class="pm-code bg-r">${esc(code)}</span>${esc(name)}</b>
          <span class="rcards__t">${esc(act)}</span>
        </div>`
        )
        .join("")}</div>`;

  /* 編號清單卡：標題＋01～04 */
  B.numlist = (b) => `
      <section class="numlist t-${b.tone} pmx">
        <h3>${esc(b.h)}</h3>
        <ol>${b.items.map((t, k) => `<li class="pm-li"><b class="num">${pad2(k + 1)}</b><span>${esc(t)}</span></li>`).join("")}</ol>
      </section>`;

  /* 預警門檻列 */
  B.alerts = (b) => `
      <div class="alerts pmx">${b.items.map((t, k) => `${k ? '<i aria-hidden="true">｜</i>' : ""}<b>${esc(t)}</b>`).join("")}</div>`;

  function block(b) {
    if (Array.isArray(b)) return `<div class="pm-stack">${b.map(block).join("")}</div>`;
    return B[b.t] ? B[b.t](b) : "";
  }

  /* 簡報大綱第 1 頁：專案概要（深色數據儀表板，中央為地球儀） */
  function overview(d) {
    const t0 = Date.parse(d.dates.start), t1 = Date.parse(d.dates.end);
    const tMax = Math.max(...d.tariff.bars.map((x) => x[1]));
    return `
      <div class="pm pm--overview pm-dash">
        <i class="dash__grid" aria-hidden="true"></i>
        <div class="dash__head">
          <p class="t-label pm-ov__label">${esc(d.label)}</p>
          <h1 class="pm-ov__title">${d.title.map((t) => `<span class="split">${esc(t)}</span>`).join("")}</h1>
          <p class="pm-ov__lead fx">${esc(d.lead)}</p>
        </div>

        <div class="dash__left">
          ${d.stats
            .map(
              (s) => `
          <div class="pm-ov__stat t-${s.tone}">
            <b class="pm-ov__h">${esc(s.h)}</b>
            <p class="pm-ov__v num"><span class="count" data-to="${s.count}"${s.comma ? ' data-comma="1"' : ""}>0</span><small>${esc(s.unit)}</small></p>
            <i class="pm-ov__bar" aria-hidden="true"></i>
            <p class="pm-ov__sub">${esc(s.sub)}</p>
          </div>`
            )
            .join("")}
        </div>

        <div class="dash__center">
          <div class="dash__halo" aria-hidden="true"><i></i><i></i><i></i></div>
          <div class="pm-ov__globe"></div>
          <div class="dash__cards">
            <section class="dash__card dash__tariff">
              <p class="dash__k">${esc(d.tariff.h)}</p>
              <p class="dash__big num">${esc(d.tariff.v)}<small>${esc(d.tariff.unit)}</small></p>
              ${d.tariff.bars
                .map(
                  ([n, v, tone]) => `
              <div class="dash__bar t-${tone}"><span>${esc(n)}</span><i><b style="width:${((v / tMax) * 100).toFixed(1)}%"></b></i><em class="num">${v}%</em></div>`
                )
                .join("")}
            </section>
            <section class="dash__card dash__facts">
              ${d.facts
                .map(
                  ([v, unit, t, tone]) => `
              <div class="dash__fact t-${tone}"><p class="num"><span class="count" data-to="${v}">0</span><small>${esc(unit)}</small></p><span>${esc(t)}</span></div>`
                )
                .join("")}
            </section>
          </div>
        </div>

        <div class="dash__right">
          <aside class="pm-ov__team dash__card">
            <p class="pm-ov__group">${esc(d.group)}</p>
            <ul>${d.members.map((m) => `<li>${esc(m)}</li>`).join("")}</ul>
          </aside>
          <section class="dash__card dash__dates">
            <p class="dash__k">${esc(d.dates.h)}</p>
            ${d.dates.items
              .map(([day, h, iso, tone]) => {
                const pct = ((Date.parse(iso) - t0) / (t1 - t0)) * 100;
                return `
            <div class="dash__date t-${tone}">
              <p><b class="num">${esc(day)}</b><span>${esc(h)}</span></p>
              <i><b style="width:${pct.toFixed(1)}%"></b></i>
            </div>`;
              })
              .join("")}
          </section>
        </div>
      </div>`;
  }

  function body(d, ctx) {
    CTX = ctx || {};
    if (d.kind === "overview") return overview(d);
    // 撐滿剩餘高度的列：最後一個不是「只有備註／標題／橫幅」的列
    const light = (r) => r.items.every((it) => !Array.isArray(it) && ["note", "h", "banner", "pair", "chain", "gate", "caption", "alerts"].includes(it.t));
    let grow = d.body.length - 1;
    while (grow > 0 && light(d.body[grow])) grow--;
    const html = `
      <div class="pm">
        ${d.body.map((r, k) => `<div class="pm-row${k === grow ? " is-grow" : ""}" style="--cols:${r.cols}">${r.items.map((it) => `<div class="pm-col">${block(it)}</div>`).join("")}</div>`).join("")}
        ${d.out || d.src ? `<div class="pm-foot">${d.src ? `<p class="pm-src">${esc(d.src)}</p>` : "<span></span>"}${d.out ? `<p class="pm-out">${outLine(d.out)}</p>` : ""}</div>` : ""}
      </div>`;
    CTX = {};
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

  function fx(el, tl) {
    const pm = el.querySelector(".pm");
    if (!pm) return;
    const E = "expo.out";
    const mobile = window.Stage && Stage.mobile;
    const pop = "back.out(1.8)";

    // 專案概要（深色頁）
    if (pm.classList.contains("pm--overview")) {
      const host = pm.querySelector(".pm-ov__globe");
      tl.from(pm.querySelector(".dash__grid"), { opacity: 0, duration: 1.2 }, 0)
        .from($$(".dash__halo i", pm), { scale: 0.6, opacity: 0, duration: 1.4, ease: E, stagger: 0.12 }, 0.15)
        .from(host, { scale: 0.82, opacity: 0, duration: 1.3, ease: E }, 0.2)
        .from($$(".pm-ov__stat", pm), { x: -40, opacity: 0, duration: 0.9, ease: E, stagger: 0.12 }, 0.45)
        .from($$(".pm-ov__bar", pm), { scaleX: 0, transformOrigin: "0 50%", duration: 1.1, ease: "power3.out", stagger: 0.12 }, 0.8)
        .from($$(".dash__cards .dash__card", pm), { y: 50, opacity: 0, duration: 1, ease: E, stagger: 0.14 }, 0.75)
        .from($$(".dash__bar b", pm), { scaleX: 0, transformOrigin: "0 50%", duration: 1.1, ease: "power3.out", stagger: 0.12 }, 1.1)
        .from($$(".dash__fact", pm), { y: 16, opacity: 0, duration: 0.6, ease: E, stagger: 0.07 }, 1.0)
        .from($$(".dash__right .dash__card", pm), { x: 60, opacity: 0, duration: 1, ease: E, stagger: 0.15 }, 0.4)
        .from($$(".pm-ov__team li", pm), { y: 14, opacity: 0, duration: 0.45, ease: E, stagger: 0.04 }, 0.8)
        .from($$(".dash__date i b", pm), { scaleX: 0, transformOrigin: "0 50%", duration: 1.2, ease: "power3.out", stagger: 0.15 }, 1.1);
      if (host && host._globe) tl.add(() => host._globe.spinIn(2.4), 0.2);
      return;
    }

    // 右下角載入指示：LOADING 0→100% 後淡出（只動透明度與長條，不改版面）
    const load = el.querySelector(".pm-load");
    if (load) {
      const pct = load.querySelector(".pm-load__pct");
      const o = { v: 0 };
      tl.fromTo(load, { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.1)
        .fromTo(load.querySelector(".pm-load__bar i"), { scaleX: 0 }, { scaleX: 1, duration: 1.4, ease: "power2.inOut" }, 0.15)
        .to(o, { v: 100, duration: 1.4, ease: "power2.inOut", onUpdate: () => (pct.textContent = `${Math.round(o.v)}%`) }, 0.15)
        .to(load, { opacity: 0, duration: 0.5 }, 1.8);
    }

    // 表格：表頭展開 → 各列依序滑入並閃一下
    $$(".pm-table", pm).forEach((t, ti) => {
      const at = 0.3 + ti * 0.15;
      tl.from(t.querySelector(".pm-tr--head"), { scaleX: 0, transformOrigin: "0 50%", duration: 0.7, ease: E }, at);
      const rows = $$(".pm-tr:not(.pm-tr--head)", t);
      tl.from(rows, { x: -36, opacity: 0, duration: 0.6, ease: E, stagger: 0.05 }, at + 0.2);
      tl.fromTo($$(".pm-tr__glow", t), { opacity: 0.9 }, { opacity: 0, duration: 0.7, ease: "power2.out", stagger: 0.05 }, at + 0.3);
      tl.from($$(".pm-ref", t), { scale: 0.6, opacity: 0, duration: 0.5, ease: pop, stagger: 0.04 }, at + 0.5);
    });

    // 關卡路線：道路由左往右畫出 → 卡間箭頭彈出
    if (pm.querySelector(".route__lane")) {
      tl.fromTo($$(".route__lane, .route__glow", pm), { strokeDasharray: "0 1", opacity: 0 }, { strokeDasharray: "1 0", opacity: 1, duration: 1.6, ease: "power2.inOut" }, 0.3);
      tl.from($$(".route__dash, .route__truck", pm), { opacity: 0, duration: 0.6 }, 1.6);
      tl.from($$(".route__chev", pm), { scale: 0, opacity: 0, duration: 0.5, ease: pop, stagger: 0.12 }, 0.9);
    }

    // 流程階梯：光帶由左往右展開 → 光柱升起 → 光環擴散
    if (pm.querySelector(".proc__band")) {
      tl.fromTo($$(".proc__band", pm), { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 1.4, ease: "power2.inOut" }, 0.2);
      tl.from($$(".proc__pillar", pm), { scaleY: 0, transformOrigin: "50% 100%", duration: 0.7, ease: E, stagger: 0.16 }, 0.7);
      tl.from($$(".proc__ring, .proc__halo", pm), { scale: 0.3, opacity: 0, duration: 0.8, ease: E, stagger: 0.08 }, 0.8);
    }

    // 工作分工卡：對應頁面依序滑入
    if (pm.querySelector(".pm-mate")) {
      tl.from($$(".pm-mate__photo", pm), { y: 46, opacity: 0, duration: 0.9, ease: E, stagger: 0.05 }, 0.5);
      tl.from($$(".pm-mate .pm-ref", pm), { x: -14, opacity: 0, duration: 0.45, ease: E, stagger: 0.025 }, 0.75);
    }

    // 一般區塊：依序浮現（卡片翻起、磚塊、清單列）
    const items = $$(".pmx", pm);
    if (items.length) tl.from(items, { y: 30, opacity: 0, duration: 0.8, ease: E, stagger: Math.min(0.07, 0.8 / items.length) }, 0.3);
    tl.from($$(".pm-card__bar, .stage h3", pm), { scaleX: 0, transformOrigin: "0 50%", duration: 0.7, ease: E, stagger: 0.1 }, 0.5);
    tl.from($$(".pm-li", pm), { x: -16, opacity: 0, duration: 0.45, ease: E, stagger: 0.03 }, 0.8);
    tl.from($$(".pm-dot", pm), { scale: 0, duration: 0.55, ease: pop, stagger: 0.05 }, 0.55);
    tl.from($$(".pm-pill", pm), { scaleX: 0, opacity: 0, duration: 0.5, ease: E, stagger: 0.05 }, 1.0);

    // 結語橫幅、輸出列
    const banner = pm.querySelector(".pm-banner span");
    if (banner) tl.from(pm.querySelector(".pm-banner"), { y: 24, opacity: 0, duration: 0.7, ease: E }, 0.9).from(banner, { x: -30, opacity: 0, duration: 0.9, ease: E }, 1.1);
    const out = pm.querySelector(".pm-out");
    if (out) tl.from(out, { x: 40, opacity: 0, duration: 0.7, ease: E }, 1.2);
    const src = pm.querySelector(".pm-src");
    if (src) tl.from(src, { opacity: 0, duration: 0.7 }, 1.2);

    // 環形圖：弧線由 0 畫到目標比例
    const arcs = $$(".pm-ring__arc", pm);
    if (arcs.length) tl.fromTo(arcs, { strokeDasharray: "0 100" }, { strokeDasharray: (k, el) => `${el.dataset.p} 100`, duration: 1.3, ease: "power2.inOut", stagger: 0.15 }, 0.5);

    // S 曲線：折線由左往右畫出，節點依序彈出
    const sc = pm.querySelector(".scurve");
    if (sc) {
      tl.fromTo(sc.querySelector(".scurve__svg"), { clipPath: "inset(-5% 100% -5% 0)" }, { clipPath: "inset(-5% 0% -5% 0)", duration: 1.6, ease: "power2.inOut" }, 0.4)
        .from($$(".scurve__dot", sc), { scale: 0, duration: 0.4, ease: pop, stagger: 0.15 }, 0.5)
        .from($$(".scurve__legend li", sc), { y: 10, opacity: 0, duration: 0.5, ease: E, stagger: 0.1 }, 1.4);
    }

    // 關稅長條由下往上長出、差距圓彈出
    $$(".tariff__stack", pm).forEach((s, k) => tl.from(s, { scaleY: 0, transformOrigin: "50% 100%", duration: 1, ease: "power3.out" }, 0.4 + k * 0.25));
    tl.from($$(".tariff__seg span, .tariff__total", pm), { opacity: 0, y: 10, duration: 0.4, stagger: 0.06 }, 1.1);
    const delta = pm.querySelector(".pm-delta");
    if (delta) tl.from(delta, { scale: 0, duration: 0.9, ease: "back.out(2)" }, 1.0);

    // WBS 成本長條、甘特圖、成本比例條
    tl.from($$(".wbsbar__bar", pm), { scaleX: 0, transformOrigin: "0 50%", duration: 0.9, ease: "power3.out", stagger: 0.08 }, 0.6);
    const g = pm.querySelector(".gantt");
    if (g) {
      tl.from($$(".gantt__months span", g), { opacity: 0, y: -8, duration: 0.4, stagger: 0.04 }, 0.3)
        .from($$(".gantt__bar", g), { scaleX: 0, transformOrigin: "0 50%", duration: 0.9, ease: "power3.out", stagger: 0.15 }, 0.6)
        .from(g.querySelector(".gantt__join"), { scaleY: 0, transformOrigin: "50% 0", duration: 0.6, ease: E }, 1.4)
        .from(g.querySelector(".gantt__join em"), { scale: 0, duration: 0.5, ease: pop }, 1.8);
    }
    tl.from($$(".costbar__seg", pm), { scaleX: 0, transformOrigin: "0 50%", duration: 0.7, ease: "power3.out", stagger: 0.3 }, 0.4);
    tl.from($$(".costbar__line", pm), { scaleX: 0, transformOrigin: "0 50%", duration: 0.8, ease: "power3.out", stagger: 0.25 }, 1.2);

    // 里程碑：軸線畫出 → 節點依序彈出
    const tline = pm.querySelector(".tline");
    if (tline) {
      tl.from(tline.querySelector(".tline__axis"), { scaleX: 0, transformOrigin: "0 50%", duration: 1.2, ease: "power2.inOut" }, 0.3);
      const pts = $$(".tline__pt", tline);
      tl.from($$(".tline__dot", tline), { scale: 0, duration: 0.5, ease: pop, stagger: 0.09 }, 0.5)
        .from($$(".tline__stem", tline), { scaleY: 0, duration: 0.4, stagger: 0.09 }, 0.6)
        .from($$(".tline__lab", tline), { opacity: 0, y: (k) => (pts[k].classList.contains("is-up") ? 16 : -16), duration: 0.5, ease: E, stagger: 0.09 }, 0.7);
    }

    // 整合基準：光暈擴散 → 軌道浮現 → 外圈圓依序彈出
    const orbit = pm.querySelector(".orbit");
    if (orbit) {
      tl.from(orbit.querySelector(".orbit__glow"), { scale: 0.4, opacity: 0, duration: 1.2, ease: "power3.out" }, 0.2)
        .from(orbit.querySelector(".orbit__center"), { scale: 0.85, opacity: 0, duration: 0.9, ease: E }, 0.45)
        .from($$(".orbit__r", orbit), { scale: 0.7, opacity: 0, transformOrigin: "50% 50%", duration: 1.0, ease: "power3.out", stagger: 0.08 }, 0.5)
        .from($$(".orbit__node", orbit), { scale: 0, opacity: 0, duration: 0.7, ease: pop, stagger: 0.07 }, 0.85)
        .from($$(".orbit__dot", orbit), { scale: 0, opacity: 0, duration: 0.5, ease: pop, stagger: 0.05 }, 1.2);
    }

    // 風險矩陣：格子隨機亮起
    const mx = pm.querySelector(".mx");
    if (mx) tl.from($$(".mx__cell", mx), { scale: 0.3, opacity: 0, duration: 0.45, ease: "back.out(1.6)", stagger: { amount: 0.7, from: "random" } }, 0.35);

    // 付款鏈、Gate、關鍵日期、變更流程、打勾
    const chain = pm.querySelector(".chain__line");
    if (chain) tl.from(chain, { scaleX: 0, transformOrigin: "0 50%", duration: 1, ease: "power2.inOut" }, 0.9);
    const gate = pm.querySelector(".gate__go");
    if (gate) {
      tl.from(gate, { scale: 0, duration: 0.9, ease: "back.out(2)" }, 1.0).fromTo(gate.querySelector(".gate__ring"), { scale: 1, opacity: 0.8 }, { scale: 1.6, opacity: 0, duration: 1.2, ease: "power2.out", repeat: 2 }, 1.6);
    }
    tl.from($$(".dates__circle", pm), { scale: 0, duration: 0.8, ease: "back.out(2)", stagger: 0.25 }, 0.35);
    tl.from($$(".dates__arrow i", pm), { scaleX: 0, transformOrigin: "0 50%", duration: 0.5, stagger: 0.25 }, 0.8);
    tl.from($$(".checks__mark", pm), { scale: 0, duration: 0.6, ease: pop, stagger: 0.1 }, 0.6);
    tl.from($$(".pm-flow__arrow i, .stages__arrow", pm), { scaleX: 0, opacity: 0, transformOrigin: "0 50%", duration: 0.4, stagger: 0.1 }, 0.9);
  }

  window.PMPage = { head, body, loader, fit, fx };
})();
