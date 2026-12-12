/* =========================================================
   簡報內容資料
   - 內容依組長提供的最終版簡報（41 頁，Google 簡報），文字在 data/pm-data.js
   - 改負責人：修改 chapters 裡的 owner（該單元所有頁面一起更新）；不寫 owner 就不顯示負責人
     單頁要換人時，可在該頁另外加 owner: "姓名"
   - type 可用：
     cover（第 1 頁封面，寫在 index.html）
     chapter（單元開場，lead 取自最終版議程頁的「重點」欄，tag 為必備／加分）
     pm（最終版內容頁，p 為最終版簡報頁碼 1～41，版面寫在 js/pm.js）
   - ch：所屬單元（對應 chapters 的索引，從 0 開始）
   ========================================================= */

window.DECK = {
  title: "RE:LOCATE",
  subtitle: "從關稅危機到泰國新局",

  chapters: [
    { no: "00", en: "OUTLINE",       zh: "簡報大綱",       intro: true,             done: true }, // 簡報前的大綱：不顯示負責人
    { no: "02", en: "BACKGROUND",    zh: "背景與目的",     owner: "車治德",         done: true },
    { no: "03", en: "SCOPE",         zh: "範疇",           owner: "車治德",         done: true },
    { no: "04", en: "SCHEDULE",      zh: "時程",           owner: "陳胤瑾",         done: true },
    { no: "05", en: "COST",          zh: "成本",           owner: "蔡寶瑩",         done: true },
    { no: "06", en: "STAKEHOLDERS",  zh: "利害關係人",     owner: "莊文宜",         done: true },
    { no: "07", en: "COMMUNICATION", zh: "溝通",           owner: "廖書蔓",         done: true },
    { no: "08", en: "QUALITY",       zh: "品質",           owner: "詹淳皓／蘇沁榆", done: true },
    { no: "09", en: "RISK",          zh: "風險",           owner: "張鈞雅",         done: true },
    { no: "10", en: "PROCUREMENT",   zh: "採購",           owner: "梁家豪",         done: true },
    { no: "11", en: "INTEGRATION",   zh: "整合審查與結語",                          done: true }  // 不顯示負責人
  ],

  slides: [
    { type: "cover" },

    /* 簡報大綱（最終版 P.1～3「開場與整合架構」；不顯示負責人，議程可點選跳到各單元） */
    { type: "pm", ch: 0, p: 1 },
    { type: "pm", ch: 0, p: 2 },
    { type: "pm", ch: 0, p: 3 },

    /* 02 背景與目的（P.4～7） */
    { type: "chapter", ch: 1, tag: "必備", lead: "關稅環境、三項風險、目標、章程" },
    { type: "pm", ch: 1, p: 4 },
    { type: "pm", ch: 1, p: 5 },
    { type: "pm", ch: 1, p: 6 },
    { type: "pm", ch: 1, p: 7 },

    /* 03 範疇（P.8～11） */
    { type: "chapter", ch: 2, tag: "必備", lead: "範疇說明、WBS、範疇基準、範疇控制" },
    { type: "pm", ch: 2, p: 8 },
    { type: "pm", ch: 2, p: 9 },
    { type: "pm", ch: 2, p: 10 },
    { type: "pm", ch: 2, p: 11 },

    /* 04 時程（P.12～16） */
    { type: "chapter", ch: 3, tag: "必備", lead: "要徑、工期估算、里程碑、控制" },
    { type: "pm", ch: 3, p: 12 },
    { type: "pm", ch: 3, p: 13 },
    { type: "pm", ch: 3, p: 14 },
    { type: "pm", ch: 3, p: 15 },
    { type: "pm", ch: 3, p: 16 },

    /* 05 成本（P.17～21） */
    { type: "chapter", ch: 4, tag: "必備", lead: "預算結構、儲備、資金、掙值控制" },
    { type: "pm", ch: 4, p: 17 },
    { type: "pm", ch: 4, p: 18 },
    { type: "pm", ch: 4, p: 19 },
    { type: "pm", ch: 4, p: 20 },
    { type: "pm", ch: 4, p: 21 },

    /* 06 利害關係人（P.22～25） */
    { type: "chapter", ch: 5, tag: "必備", lead: "辨識、分級、需求、參與策略" },
    { type: "pm", ch: 5, p: 22 },
    { type: "pm", ch: 5, p: 23 },
    { type: "pm", ch: 5, p: 24 },
    { type: "pm", ch: 5, p: 25 },

    /* 07 溝通（P.26～29） */
    { type: "chapter", ch: 6, tag: "加分", lead: "溝通矩陣、節奏、成效監視" },
    { type: "pm", ch: 6, p: 26 },
    { type: "pm", ch: 6, p: 27 },
    { type: "pm", ch: 6, p: 28 },
    { type: "pm", ch: 6, p: 29 },

    /* 08 品質（P.30～32） */
    { type: "chapter", ch: 7, tag: "加分", lead: "雙軌策略、QA、放行門檻" },
    { type: "pm", ch: 7, p: 30 },
    { type: "pm", ch: 7, p: 31 },
    { type: "pm", ch: 7, p: 32 },

    /* 09 風險（P.33～36） */
    { type: "chapter", ch: 8, tag: "加分", lead: "風險登錄、回應、監控與儲備" },
    { type: "pm", ch: 8, p: 33 },
    { type: "pm", ch: 8, p: 34 },
    { type: "pm", ch: 8, p: 35 },
    { type: "pm", ch: 8, p: 36 },

    /* 10 採購（P.37～39） */
    { type: "chapter", ch: 9, tag: "加分", lead: "尋購策略、商源評選、採購控制" },
    { type: "pm", ch: 9, p: 37 },
    { type: "pm", ch: 9, p: 38 },
    { type: "pm", ch: 9, p: 39 },

    /* 11 整合審查與結語（P.40～41） */
    { type: "chapter", ch: 10, lead: "跨計畫一致性、後續行動" },
    { type: "pm", ch: 10, p: 40 },
    { type: "pm", ch: 10, p: 41 }
  ]
};
