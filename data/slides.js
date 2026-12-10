/* =========================================================
   簡報內容資料
   - 改負責人：修改 chapters 裡的 owner（該單元所有頁面一起更新）
     單頁要換人時，可在該頁另外加 owner: "姓名"
   - 改頁面：修改 slides 陣列，type 可用：
     cover / chapter / stats / statement / compare / timeline / qa / closing / end
     proc（第 10 章採購的實際內容頁，page: 1～4，版面寫在 js/proc.js）
       data：右上角「DATA ROOM」按鈕，點擊展開書面報告的補充資料（data/proc-data.js）
       k 可用 conditions／raci／clauses／pa，focus 為要標亮的條款名稱或 PA 編號
   - ch：所屬單元（對應 chapters 的索引，從 0 開始）
   ========================================================= */

const PROC_SRC = "採購管理計畫書 2.9、4.7、5.4（規劃情境，金額與條款以核准版本為準）";

window.DECK = {
  title: "RE:LOCATE",
  subtitle: "從關稅危機到泰國新局",

  chapters: [
    { no: "01", en: "BACKGROUND",    zh: "背景與目的",     owner: "車治德／蘇沁榆" },
    { no: "02", en: "SCOPE",         zh: "專案範疇",       owner: "車治德／蘇沁榆" },
    { no: "03", en: "SCHEDULE",      zh: "時程規劃",       owner: "陳胤瑾" },
    { no: "04", en: "COST",          zh: "成本規劃",       owner: "蔡寶瑩" },
    { no: "05", en: "STAKEHOLDERS",  zh: "利害關係人",     owner: "莊文宜" },
    { no: "06", en: "RESOURCES",     zh: "資源管理計畫書", owner: "張哲瑋" },
    { no: "07", en: "RISK",          zh: "風險管理計畫書", owner: "張鈞雅" },
    { no: "08", en: "QUALITY",       zh: "品質管理計畫書", owner: "詹淳皓" },
    { no: "09", en: "COMMUNICATION", zh: "溝通管理計畫書", owner: "廖書蔓" },
    { no: "10", en: "PROCUREMENT",   zh: "採購管理計畫書", owner: "梁家豪", done: true }
  ],

  slides: [
    /* 01 */ { type: "cover" },

    /* 02 */ { type: "chapter",   ch: 0, lead: "美國關稅政策衝擊下，評估將生產基地遷往泰國的背景與專案目的。" },
    /* 03 */ { type: "stats",     ch: 0, en: "PURPOSE",         title: "關稅衝擊與專案目的", ghost: "TARIFF" },

    /* 04 */ { type: "statement", ch: 1, en: "PROJECT SCOPE",   title: "專案範疇與交付項目", ghost: "SCOPE" },

    /* 05 */ { type: "chapter",   ch: 2, lead: "從評估、選址、建廠到量產的里程碑與時程安排。" },
    /* 06 */ { type: "timeline",  ch: 2, en: "MILESTONES",      title: "專案里程碑與時程",   ghost: "PLAN" },

    /* 07 */ { type: "chapter",   ch: 3, lead: "估算遷廠所需的建置、營運與人事成本，並編列預算。" },
    /* 08 */ { type: "stats",     ch: 3, en: "BUDGET",          title: "成本估算與預算",     ghost: "COST" },

    /* 09 */ { type: "chapter",   ch: 4, lead: "辨識專案內外部利害關係人，分析其影響力與期望。" },
    /* 10 */ { type: "compare",   ch: 4, en: "STAKEHOLDER MAP", title: "利害關係人分析",     ghost: "PEOPLE" },

    /* 11 */ { type: "chapter",   ch: 5, lead: "規劃人力、設備與物料等資源的取得與配置。" },
    /* 12 */ { type: "stats",     ch: 5, en: "ALLOCATION",      title: "人力與設備配置",     ghost: "RESOURCE" },

    /* 13 */ { type: "chapter",   ch: 6, lead: "辨識遷廠過程中的主要風險，評估影響並提出因應對策。" },
    /* 14 */ { type: "qa",        ch: 6, en: "RISK RESPONSE",   title: "風險辨識與因應",     ghost: "RISK" },

    /* 15 */ { type: "chapter",   ch: 7, lead: "訂定產品與流程的品質標準，確保遷廠後品質一致。" },
    /* 16 */ { type: "compare",   ch: 7, en: "QC STANDARDS",    title: "品質標準與管控",     ghost: "QUALITY" },

    /* 17 */ { type: "chapter",   ch: 8, lead: "規劃台灣、泰國與客戶之間的溝通管道、頻率與權責。" },
    /* 18 */ { type: "statement", ch: 8, en: "CHANNELS",        title: "溝通管道與頻率",     ghost: "TALK" },

    /* 19 */ { type: "chapter",   ch: 9, lead: "建立在地供應商評選與採購流程，穩定供應鏈。" },
    /* 20～23：採購四頁（同一單元，左右切換） */
    /* 20 */ { type: "proc", ch: 9, page: 1, en: "BUDGET & SOURCING",    title: "採購預算配置以設備與物料為重點", ghost: "BUDGET",
               note: "自製檢具原始清單 83 套，預算暫列 84 套，差 1 套待資源計畫核對", source: PROC_SRC,
               data: [{ k: "pa", label: "預算拆分假設", focus: ["PA-19", "PA-20", "PA-14"] }, { k: "conditions", label: "九項採購條件" }] },
    /* 21 */ { type: "proc", ch: 9, page: 2, en: "SELECTION & CONTRACT", title: "依技術能力評選廠商，按風險選擇合約", ghost: "CONTRACT", source: PROC_SRC,
               data: [{ k: "conditions", label: "九項採購條件" }, { k: "raci", label: "採購 RACI" }] },
    /* 22 */ { type: "proc", ch: 9, page: 3, en: "FPIF & RISK",          title: "以付款上限與成本分攤控管採購風險", ghost: "FPIF", source: PROC_SRC,
               data: [{ k: "clauses", label: "共同合約條款", focus: ["逾期罰款／提前交貨獎勵", "運輸保險"] }, { k: "pa", label: "FPIF 假設", focus: ["PA-26", "PA-08"] }] },
    /* 23 */ { type: "proc", ch: 9, page: 4, en: "SCHEDULE & CONTROL",   title: "整合交期、驗收與付款，掌握採購進度", ghost: "CONTROL",
               note: "時程基準仍排 4/2–4/15，圖中供應商承認 2/2–3/28 為提前方案，待核准", source: PROC_SRC,
               data: [{ k: "clauses", label: "付款與保證條款", focus: ["付款與保證", "意向書"] }, { k: "pa", label: "規劃假設 PA-01～33" }] }
  ]
};
