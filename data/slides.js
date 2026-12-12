/* =========================================================
   簡報內容資料
   - 內容依組長提供的最新版簡報（五大流程整編版 v1.0，29 頁），文字在 data/pm-data.js
   - 每個章節都不顯示負責人；組員分工集中在「簡報大綱」的工作分工頁
   - type 可用：
     cover（第 1 頁封面，寫在 index.html）
     chapter（流程開場：原簡報第 4、7、18、21、25 頁；time 時間、q 核心問題、input 承接輸入、output 交付輸出、foot 本段輸出）
     pm（內容頁，p 為原簡報頁碼；p: "team" 為工作分工頁）
     end（謝謝聆聽：原簡報第 29 頁）
   - ch：所屬章節（對應 chapters 的索引，從 0 開始）；fa：五大流程（0 起始～4 結束）
   ========================================================= */

window.DECK = {
  title: "RE:LOCATE",
  subtitle: "從關稅危機到泰國新局",

  chapters: [
    { no: "00", en: "OUTLINE",    zh: "簡報大綱", intro: true, done: true },
    { no: "01", en: "INITIATING", zh: "起始流程", fa: 0, done: true },
    { no: "02", en: "PLANNING",   zh: "規劃流程", fa: 1, done: true },
    { no: "03", en: "EXECUTING",  zh: "執行流程", fa: 2, done: true },
    { no: "04", en: "MONITORING", zh: "監控流程", fa: 3, done: true },
    { no: "05", en: "CLOSING",    zh: "結束流程", fa: 4, done: true }
  ],

  slides: [
    { type: "cover" },

    /* 簡報大綱：專案概要（P.1）、工作分工、專案定義（P.2）、專案主線（P.3） */
    { type: "pm", ch: 0, p: 1 },
    { type: "pm", ch: 0, p: "team" },
    { type: "pm", ch: 0, p: 2 },
    { type: "pm", ch: 0, p: 3 },

    /* 01 起始（P.4～6） */
    { type: "chapter", ch: 1, p: 4, time: "約 5 分鐘",
      input: "關稅衝擊、既有轉移經驗、50 款需求", output: "專案授權、邊界與成功標準",
      foot: "本段輸出 → 專案授權、邊界與成功標準" },
    { type: "pm", ch: 1, p: 5 },
    { type: "pm", ch: 1, p: 6 },

    /* 02 規劃（P.7～17） */
    { type: "chapter", ch: 2, p: 7, time: "約 14 分鐘", q: "怎麼在固定邊界內，把50款轉移變成可管理工作？",
      input: "核准目標、範疇邊界、成功標準", output: "WBS、時程／成本基準與管理計畫",
      foot: "本段輸出 → WBS、時程／成本基準與管理計畫" },
    { type: "pm", ch: 2, p: 8 },
    { type: "pm", ch: 2, p: 9 },
    { type: "pm", ch: 2, p: 10 },
    { type: "pm", ch: 2, p: 11 },
    { type: "pm", ch: 2, p: 12 },
    { type: "pm", ch: 2, p: 13 },
    { type: "pm", ch: 2, p: 14 },
    { type: "pm", ch: 2, p: 15 },
    { type: "pm", ch: 2, p: 16 },
    { type: "pm", ch: 2, p: 17 },

    /* 03 執行（P.18～20） */
    { type: "chapter", ch: 3, p: 18, time: "約 6 分鐘", q: "如何把核准基準轉成中泰兩地可交付成果？",
      input: "WBS、RACI、品質門檻、採購與溝通計畫", output: "資源到位、工作包完成與試產就緒",
      foot: "本段輸出 → 資源到位、工作包完成與試產就緒" },
    { type: "pm", ch: 3, p: 19 },
    { type: "pm", ch: 3, p: 20 },

    /* 04 監控（P.21～24） */
    { type: "chapter", ch: 4, p: 21, time: "約 7 分鐘", q: "如何在偏差變成失敗前看見、矯正並決策？",
      input: "工作包實績、里程碑證據、成本／品質／風險資料", output: "預測更新、矯正措施、放行或核准變更",
      foot: "本段輸出 → 預測更新、矯正措施、放行或核准變更" },
    { type: "pm", ch: 4, p: 22 },
    { type: "pm", ch: 4, p: 23 },
    { type: "pm", ch: 4, p: 24 },

    /* 05 結束（P.25～29） */
    { type: "chapter", ch: 5, p: 25, time: "約 5 分鐘",
      input: "逐款放行、出貨、績效與尾項資料", output: "最終驗收、營運接管、結案報告與知識移交",
      foot: "本段輸出 → 最終驗收、營運接管、結案報告與知識移交" },
    { type: "pm", ch: 5, p: 26 },
    { type: "pm", ch: 5, p: 27 },
    { type: "pm", ch: 5, p: 28 },
    { type: "end", ch: 5, p: 29, en: "THANK YOU", title: "謝謝聆聽" }
  ]
};
