/* =========================================================
   proc.js — 第 10 章「採購管理計畫書」（梁家豪）四頁內容
   - 內容來源：採購管理_簡報4頁_梁家豪_教學標題版.pptx
   - render.js 遇到 type: "proc" 時，依 page（1～4）呼叫這裡的版面
   - 桌機：內容區以 1400×740 設計，畫面較矮時由 Proc.fit() 等比縮小
   - 手機：內容區改成直向堆疊，可上下捲動，左右滑動換頁
   ========================================================= */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const BODY_W = 1400;
  const BODY_H = 740;
  const TOP = 210;    // 內容區上緣（標題下方）
  const BOTTOM = 112; // 內容區下方保留給註記與資料來源

  /* ---------- 第 1 頁：預算配置與來源決策 ---------- */
  function budget() {
    const bars = [
      ["P01", "新購設備／試驗機", 1188, true],
      ["P03", "供應商與物料", 720],
      ["P05", "廠房與實驗室", 480],
      ["P02", "拆遷運輸與報關", 450],
      ["P04", "外購檢具", 72],
    ];
    const max = 1188;
    const tiers = [
      ["A", "red", "3 項", 360, "交期超過 100 天", "專案經理每週追蹤"],
      ["B", "navy", "15 項", 720, "交期 50–100 天", "資材每週追蹤"],
      ["C", "gray", "5 項", 108, "在地或現貨", "交期未滿 30 天"],
    ];
    const src = [
      ["設備", "搬遷 18 台、新購 23 項", "影響中國供貨的設備，評估新購或替代機"],
      ["模具", "20 副隨設備轉移，8 副留在中國"],
      ["檢具", "100 套外購，自製暫列 84 套"],
      ["輔具", "131 套自行製作，方便依現場需求調整"],
      ["物流報關", "專業廠商承作，內部負責點檢與驗收"],
      ["SOP 文件", "核心內容由內部撰寫，翻譯與認證外包"],
    ];
    return `
      <div class="proc proc--budget">
        <section class="pcard pb-total fx">
          <p class="t-label pcard__kicker">PROCUREMENT BUDGET · 採購規劃金額</p>
          <p class="pb-total__num num"><span class="count" data-to="2910" data-comma="1">0</span><small>萬元</small></p>
          <p class="pb-total__sub">占工作包預算 4,500 萬元的 <b>64.7%</b>，分成 6 包管理</p>
          <div class="hbars">
            ${bars
              .map(
                ([no, name, v, hi]) => `
            <div class="hbar">
              <span class="hbar__name"><b class="num">${no}</b>${esc(name)}</span>
              <span class="hbar__track"><i class="hbar__fill fx-grow${hi ? " is-hi" : ""}" style="width:${((v / max) * 100).toFixed(1)}%"></i></span>
              <span class="hbar__val num">${v.toLocaleString("en-US")}</span>
            </div>`
              )
              .join("")}
          </div>
          <p class="pcard__note">單位：新台幣萬元。P06 為結案作業，未另編預算</p>
        </section>

        <section class="pb-right">
          <h3 class="ph3 fx">交期越長，越早下單、越密切追蹤</h3>
          <div class="tiers">
            ${tiers
              .map(
                ([lv, tone, n, amt, a, b]) => `
            <div class="tier tier--${tone} fx">
              <span class="tag tag--${tone}">${lv} 級</span>
              <p class="tier__amt"><b class="num">${amt}</b> 萬<span>${n}</span></p>
              <p class="tier__txt">${a}<br>${b}</p>
            </div>`
              )
              .join("")}
          </div>
          <h3 class="ph3 fx">自製、搬遷或外購，先確保供貨不中斷</h3>
          <ul class="srclist">
            ${src
              .map(
                ([k, a, b]) => `
            <li class="fx"><span class="srclist__k">${k}</span><span class="srclist__v">${a}${b ? `<small>${b}</small>` : ""}</span></li>`
              )
              .join("")}
          </ul>
        </section>
      </div>`;
  }

  /* ---------- 第 2 頁：商源評選與合約類型 ---------- */
  function contract() {
    const rows = [
      ["P01 A 級設備 3 項（含試驗機）", "FPIF 固定價加激勵", "依約分攤，付款設上限", true],
      ["P01 B 級設備 15 項", "FFP 固定總價＋逾期條款", "廠商承擔履約成本超支"],
      ["P01 C 級設備、P04 檢具", "FFP 固定總價", "廠商承擔履約成本超支"],
      ["P02 拆遷運輸", "T&M 工料計價，設上限", "270 萬或 4/15 先到即停"],
      ["P02 報關", "單價合約，按報單計費", "我方承擔報單數量變動"],
      ["P03 物料／包材", "框架合約＋價格調整", "原料漲跌依約定公式調價"],
      ["P05 廠房裝修、實驗室", "FFP 固定總價", "廠商承擔履約成本超支"],
    ];
    const w = [
      ["技術", 40, "navy"],
      ["價格", 30, "navy2"],
      ["交期", 20, "gray"],
      ["在地化", 10, "gray2"],
    ];
    return `
      <div class="proc proc--contract">
        <section class="pc-left">
          <h3 class="ph3 fx">工作範圍與不確定性，決定合約怎麼簽</h3>
          <div class="ptable fx" role="table" aria-label="各採購項目的合約方式">
            <div class="ptable__row ptable__row--head" role="row">
              <span role="columnheader">採購項目</span><span role="columnheader">合約方式</span><span role="columnheader">成本與數量風險</span>
            </div>
            ${rows
              .map(
                ([a, b, c, hi]) => `
            <div class="ptable__row${hi ? " is-hi" : ""}" role="row">
              <span role="cell">${esc(a)}</span><span role="cell"><b>${esc(b)}</b></span><span role="cell">${esc(c)}</span>
            </div>`
              )
              .join("")}
          </div>
          <p class="pc-left__note fx">本案以固定價為主，不採成本可償還型合約（CPFF／CPAF／CPIF）<br><small>FPEPA：依約定公式調整原料價格</small></p>
        </section>

        <section class="pc-right">
          <h3 class="ph3 fx">綜合評選（QCBS）：技術占 <em>40%</em></h3>
          <div class="weights">
            ${w
              .map(
                ([k, v, tone]) => `
            <div class="weight fx">
              <span class="weight__k">${k}</span>
              <span class="weight__track"><i class="weight__fill weight__fill--${tone} fx-grow" style="width:${v * 2.5}%"></i></span>
              <span class="weight__v num">${v}%</span>
            </div>`
              )
              .join("")}
          </div>
          <p class="pc-right__txt fx">100 萬元以上原則上取得三家報價<br>先做內部成本估算（ICE），再比較報價</p>
          <div class="gate fx">
            <span class="tag tag--red">品質先過關</span>
            <p class="gate__lead">泰國新供應商須先完成兩道審查</p>
            <ol class="gate__steps">
              <li><b>首件檢驗 FAI</b><span>預估 3 週</span></li>
              <li><b>生產件核准 PPAP L3</b><span>預估 6–8 週</span></li>
            </ol>
            <p class="gate__foot">兩項都通過，ERP 才放行量產訂單</p>
          </div>
        </section>
      </div>`;
  }

  /* ---------- 第 3 頁：FPIF 示範與風險對策 ---------- */
  function fpif() {
    // 圖表座標：x 為廠商實際成本 80～130，y 為金額 80～130
    const W = 560, H = 286, L = 56, T = 14, R = 16, B = 40;
    const pw = W - L - R, ph = H - T - B;
    const X = (v) => L + ((v - 80) / 50) * pw;
    const Y = (v) => T + (1 - (v - 80) / 50) * ph;
    const xs = [80, 85, 90, 95, 100, 105, 110, 115, 120, 125, 130];
    const pay = (c) => Math.min(c + 10 + (100 - c) * 0.3, 120);
    const path = (f) => xs.map((c, k) => `${k ? "L" : "M"}${X(c).toFixed(1)} ${Y(f(c)).toFixed(1)}`).join(" ");
    const grid = [80, 90, 100, 110, 120, 130]
      .map((v) => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="fp-grid"/><text x="${L - 12}" y="${Y(v) + 6}" class="fp-ax" text-anchor="end">${v}</text>`)
      .join("");
    const xt = [80, 90, 100, 110, 120, 130].map((v) => `<text x="${X(v)}" y="${H - 10}" class="fp-ax" text-anchor="middle">${v}</text>`).join("");
    const pta = 114.3;
    const svg = `
      <svg class="fp-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="FPIF 付款曲線：成本約 114.3 萬後付款封頂 120 萬">
        ${grid}${xt}
        <line x1="${X(pta)}" x2="${X(pta)}" y1="${Y(120)}" y2="${Y(80)}" class="fp-pta-line"/>
        <path d="${path((c) => c)}" class="fp-cost draw"/>
        <path d="${path(pay)}" class="fp-pay draw"/>
        <circle cx="${X(pta)}" cy="${Y(120)}" r="8" class="fp-pta fx-pop"/>
        <text x="${X(pta) - 12}" y="${Y(120) - 16}" class="fp-pta-txt" text-anchor="end">PTA 114.3</text>
      </svg>`;
    const kpis = [
      ["100", "目標成本"],
      ["110", "目標價格"],
      ["120", "付款上限"],
      ["70／30", "我方／廠商"],
      ["114.3", "PTA 成本門檻", true],
    ];
    const risks = [
      ["R02", "red", "設備延誤，先保住供應", "經核准先簽意向書，預測延誤就啟動備案", "16"],
      ["R10", "navy", "成本超標，及早啟動變更", "固定價搭配付款上限，差異超出 ±5% 即提報", "15"],
      ["R11", "navy", "原產地文件，交貨時就要齊", "證明或溯源紀錄缺件，暫停放行並補件", "15"],
      ["R04", "gray", "關鍵物料，保留合格備援", "框架約定供貨與調價，PPAP 未過啟用合格備援", "12"],
      ["R09", "gray", "運輸延誤或損壞，先約定責任", "分批出貨，投保貨值 110% 全險並訂求償責任", "12"],
      ["O01", "pos", "提早交貨，給廠商明確誘因", "每提前一週獎勵 0.25%，累計上限 5%", "機會"],
    ];
    return `
      <div class="proc proc--fpif">
        <section class="pcard pf-card fx">
          <h3 class="ph3">FPIF 示範：單台設備預算 120 萬元</h3>
          <p class="fp-legend"><span class="fp-legend__pay">我方付款金額</span><span class="fp-legend__cost">廠商實際成本</span></p>
          ${svg}
          <div class="fp-kpis">
            ${kpis.map(([v, k, hi]) => `<div class="fp-kpi${hi ? " is-hi" : ""}"><b class="num">${v}</b><span>${k}</span></div>`).join("")}
          </div>
          <p class="pf-card__ex">成本 95 萬時，付款 106.5 萬，廠商利潤 11.5 萬。<br>成本達約 114.3 萬後，付款封頂 120 萬。</p>
          <p class="pcard__note">金額單位：萬元。付款上限以原約定範圍為前提，變更另行核准。</p>
        </section>

        <section class="pf-right">
          <h3 class="ph3 fx">設備晚到、物料斷供，合約先訂好對策<span class="t-label pf-right__lbl">風險值</span></h3>
          <ul class="risks">
            ${risks
              .map(
                ([id, tone, t, d, v]) => `
            <li class="risk fx">
              <span class="tag tag--${tone}">${id}</span>
              <span class="risk__txt"><b>${t}</b><small>${d}</small></span>
              <span class="risk__v risk__v--${tone}${v === "機會" ? " is-word" : " num"}">${v}</span>
            </li>`
              )
              .join("")}
          </ul>
        </section>
      </div>`;
  }

  /* ---------- 第 4 頁：採購時程、付款與績效 ---------- */
  function timeline() {
    const D0 = Date.UTC(2026, 11, 1);
    const D1 = Date.UTC(2027, 7, 1);
    const pos = (m, d) => {
      const y = m === 12 ? 2026 : 2027;
      return ((Date.UTC(y, m - 1, d) - D0) / (D1 - D0)) * 100;
    };
    const span = (a, b) => `left:${pos(...a).toFixed(2)}%;width:${(pos(...b) - pos(...a)).toFixed(2)}%`;
    const months = ["2026/12", "2027/1", "2月", "3月", "4月", "5月", "6月", "7月"];
    const mStart = [[12, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [7, 1], [8, 1]];
    const cols = months
      .map((m, k) => `<span class="gantt__m${k % 2 ? "" : " is-alt"}" style="${span(mStart[k], mStart[k + 1])}">${m}</span>`)
      .join("");
    const rows = [
      ["A 級設備", [[[12, 1], [4, 25], "red", "12/1 意向書、12/26 簽約、3/23 FAT、4/25 到廠"]]],
      ["B 級設備", [[[12, 26], [4, 25], "navy", "12/26 簽約、3/23 FAT、4/25 到廠"]]],
      ["拆遷運輸與報關", [[[1, 19], [5, 15], "navy2", "1/19–4/11 分批出貨，4/15 到廠，報關至 5/15"]]],
      ["供應商承認（建議）", [[[2, 2], [3, 28], "plan", "2/2–3/28 FAI／PPAP"]]],
      ["物料／包材", [[[3, 28], [5, 15], "navy2", "分批下單，5/15 備妥"]]],
      ["C 級設備／檢具", [[[2, 2], [4, 15], "navy", "檢具 2/2–4/15，C 級 3/2–4/15"]]],
      ["廠房／實驗室", [[[12, 15], [4, 15], "gray", "廠房裝修 12/15–4/15"], [[5, 11], [7, 3], "gray", "5/11 簽約，6/11–7/3 測試"]]],
      ["採購結案", [[[7, 13], [8, 1], "gray", "7/13–8/1", "out"]]],
    ];
    const ms = pos(5, 16).toFixed(2); // 百分比數值（不含 %），CSS 端再換算位置
    const pays = [
      ["12/26", "簽約", 324, 30],
      ["3/23", "原廠驗收 FAT", 540, 50],
      ["5/16", "現場驗收 SAT", 216, 20],
    ];
    const kpis = [
      ["100%", "簽約如期率"],
      ["≥ 95%", "準時交貨率"],
      ["≥ 98%", "進料合格率"],
      ["≥ 90%", "PPAP 首次通過率"],
      ["± 5%", "採購成本差異上限"],
      ["100%", "溯源紀錄完整率"],
    ];
    return `
      <div class="proc proc--timeline">
        <section class="gantt fx">
          <div class="gantt__head"><span class="gantt__corner"></span><div class="gantt__months">${cols}</div></div>
          ${rows
            .map(
              ([name, segs]) => `
          <div class="gantt__row">
            <span class="gantt__name">${name}</span>
            <div class="gantt__track">
              ${segs
                .map(
                  ([a, b, tone, txt, out]) => `<i class="gbar gbar--${tone}${out ? " gbar--out" : ""} fx-grow" style="${span(a, b)}"><em>${txt}</em></i>`
                )
                .join("")}
            </div>
            <p class="gantt__txt">${segs.map((s) => s[3]).join("；")}</p>
          </div>`
            )
            .join("")}
          <div class="gantt__ms" style="--ms:${ms}"><span>5/16 驗證後放行試產</span></div>
        </section>

        <div class="pt-bottom">
          <section class="pcard pay fx">
            <h3 class="ph3">A、B 級設備款 <b class="num">1,080</b> 萬，依里程碑支付</h3>
            <ol class="pay__steps">
              ${pays
                .map(
                  ([d, k, v, p]) => `
              <li class="fx-pop"><i></i><span class="pay__when"><b class="num">${d}</b> ${k}</span><span class="pay__amt"><b class="num">${v}</b> 萬（${p}%）</span></li>`
                )
                .join("")}
            </ol>
            <p class="pcard__note">另收 10% 履約保證金，SAT 後轉為 1 年保固保證金</p>
          </section>

          <section class="kpis">
            <h3 class="ph3 fx">每週看六項目標，影響試產就當日提報</h3>
            <div class="kpis__grid">
              ${kpis.map(([v, k]) => `<div class="kpi fx"><b class="num">${v}</b><span>${k}</span></div>`).join("")}
            </div>
          </section>
        </div>
      </div>`;
  }

  const PAGES = { 1: budget, 2: contract, 3: fpif, 4: timeline };

  function html(s) {
    const f = PAGES[s.page];
    if (!f) return "";
    // 手機版：註記與資料來源放在可捲動內容的最後（桌機版由 render.js 放在頁尾）
    const tail = `
        <p class="proc-note-m">${s.note ? `<span>註：${esc(s.note)}</span><br>` : ""}資料：${esc(s.source || "")}</p>
      </div>`;
    return f().replace(/<\/div>\s*$/, tail);
  }

  /* 桌機：依畫布高度等比縮放內容區，並在剩餘空間置中 */
  function fit() {
    const st = window.Stage || {};
    document.querySelectorAll(".proc").forEach((el) => {
      if (st.mobile) {
        el.style.transform = "";
        el.style.top = "";
        el.style.left = "";
        return;
      }
      const avail = st.H - TOP - BOTTOM;
      const s = Math.min(1, avail / BODY_H);
      el.style.transform = `scale(${s.toFixed(4)})`;
      el.style.top = `${Math.round(TOP + Math.max(0, (avail - BODY_H * s) / 2))}px`;
      el.style.left = `calc(var(--pad-x) + ${Math.round((BODY_W * (1 - s)) / 2)}px)`;
    });
  }

  let raf = 0;
  window.addEventListener("resize", () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => requestAnimationFrame(fit));
  });

  window.Proc = { html, fit };
})();
