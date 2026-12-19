/* =========================================================
   navigator.js — 換頁邏輯、輸入處理、網址同步（設計規範 §4）
   ========================================================= */
(function () {
  const D = window.DECK;
  const TOTAL = D.slides.length;
  const LOCK_EXTRA = 200;   // 轉場結束後再鎖定的毫秒數
  const WHEEL_MIN = 40;     // 滾輪累積門檻
  const WHEEL_QUIET = 180;  // 換頁後需停頓多久才接受下一次滾輪（避免觸控板慣性連翻）
  const SWIPE_MIN = 50;

  Render.build();

  const coverEl = document.getElementById("cover");
  const slideEls = [coverEl, ...document.querySelectorAll("#slides .slide")];
  const live = document.getElementById("live");

  let cur = 0;
  let busy = false;

  /* ---------- 團隊影片頁（clip）：進入就從頭自動播放、有聲音；離開就暫停 ----------
     瀏覽器規定：使用者在網頁上點過或按過鍵之前，不允許自動播放聲音（只用滾輪捲動不算）。因此：
     1. 在第一次點擊／按鍵時先「解鎖」影片聲音（播放後立刻暫停，不會出聲），之後換到影片頁就能直接帶聲音播放
     2. 換頁當下立即呼叫播放（不延遲），仍在使用者按鍵的動作內，瀏覽器會放行聲音
     3. 萬一仍被擋（例如一開網頁就直接進到影片頁），先靜音播放；下一次點擊或按「下一頁」改為從頭以有聲重播，再下一次才換頁 */
  const clips = () => slideEls.map((el) => el.querySelector("video.clip")).filter(Boolean);
  let unlocked = false;
  function unlockClips(e) {
    if (unlocked || !e.isTrusted) return;
    unlocked = true;
    clips().forEach((v) => {
      if (!v.paused) return; // 正在播的不動
      v.muted = false;
      const p = v.play();
      v.pause();
      if (p && p.catch) p.catch(() => {});
    });
  }
  ["click", "keydown", "touchend"].forEach((t) => window.addEventListener(t, unlockClips, { capture: true, passive: true }));

  function playWithSound(v) {
    v.muted = false;
    v.dataset.needSound = "";
    const p = v.play();
    if (p && p.catch) p.catch(() => {
      v.muted = true;            // 被擋：先靜音播放，等下一次點擊補上聲音
      v.dataset.needSound = "1";
      v.play().catch(() => {});
    });
  }
  function media(n) {
    clips().forEach((v) => { if (v.closest("[data-index]") !== slideEls[n]) v.pause(); });
    const v = slideEls[n] && slideEls[n].querySelector("video.clip");
    if (!v) return;
    v.currentTime = 0;
    playWithSound(v);
  }
  // 影片被靜音播放時：這一次的點擊／下一頁鍵改成「有聲從頭重播」，不換頁
  function soundFirst(e) {
    if (!e.isTrusted) return;
    const v = slideEls[cur] && slideEls[cur].querySelector("video.clip");
    if (!v || v.dataset.needSound !== "1") return;
    if (e.type === "keydown" && ![" ", "Enter", "ArrowRight", "ArrowDown", "PageDown"].includes(e.key)) return;
    if (e.type === "click" && e.target.closest && e.target.closest("#sidebar, .search, .pg-nav, .m-pager__prev")) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    v.dataset.needSound = "";
    v.muted = false;
    v.currentTime = 0;
    v.play().catch(() => {});
  }
  window.addEventListener("keydown", soundFirst, true);
  window.addEventListener("click", soundFirst, true);
  // 手機：影片若被瀏覽器擋下或已播完，點一下影片畫面就從頭有聲播放（手機點畫面本來就不換頁）
  document.addEventListener("click", (e) => {
    if (!Stage.mobile || !e.isTrusted || !e.target.closest(".slide--clip")) return;
    const v = slideEls[cur] && slideEls[cur].querySelector("video.clip");
    if (!v || !(v.paused || v.ended || v.muted)) return;
    v.dataset.needSound = "";
    v.muted = false;
    if (v.ended) v.currentTime = 0;
    v.play().catch(() => {});
  });

  const chapterOf = (i) => (i === 0 ? -1 : D.slides[i].ch);

  function announce(i) {
    live.textContent = i === 0 ? "第 1 頁：封面" : `第 ${i + 1} 頁，共 ${TOTAL} 頁：${Render.topic(D.slides[i])}`;
  }

  function go(n) {
    n = Math.max(0, Math.min(TOTAL - 1, n));
    if (busy || n === cur) return;
    Sidebar.setOpen(false);
    busy = true;
    const from = cur;
    const fromEl = slideEls[from];
    const toEl = slideEls[n];
    const dir = n > from ? 1 : -1;
    cur = n;
    fromEl.querySelectorAll("video").forEach((v) => v.pause()); // 離開影片頁時暫停

    // lock：轉場本身需要的秒數（不含進場動畫）
    let lock;
    if (from === 0) { Motion.vertical(toEl, null, true); lock = 1.15; }
    else if (n === 0) { Motion.vertical(coverEl, fromEl, false); lock = 1.5; }
    else if (chapterOf(from) !== chapterOf(n)) { Motion.flag(fromEl, toEl, dir, D.chapters[chapterOf(n)]); lock = 1.4; }
    else { Motion.slide(fromEl, toEl, dir); lock = 1.0; }
    if (Motion.RM) lock = 0.35;

    if (n > 0) Sidebar.update(n);
    media(n);
    history.replaceState(null, "", `#/${n + 1}`);
    announce(n);
    syncPager();

    setTimeout(() => (busy = false), lock * 1000 + LOCK_EXTRA);
  }

  const next = () => go(cur + 1);
  const prev = () => go(cur - 1);

  /* ---------- 初始狀態 ---------- */
  function jumpTo(n) {
    n = Math.max(0, Math.min(TOTAL - 1, n));
    slideEls.forEach((el, i) => i > 0 && Motion.hide(el));
    cur = n;
    if (n === 0) {
      gsap.set(document.getElementById("deck"), { yPercent: 100 });
      gsap.set("#sidebar", Motion.SIDE_OUT());
      gsap.set(coverEl, { yPercent: 0 });
      Motion.enterCover();
    } else {
      gsap.set(coverEl, { yPercent: -100 });
      gsap.set(document.getElementById("deck"), { yPercent: 0 });
      gsap.set("#sidebar", Motion.SIDE_IN);
      Motion.show(slideEls[n]);
      Sidebar.update(n, true);
      Motion.enter(slideEls[n]);
    }
    media(n);
    announce(n);
    syncPager();
  }

  /* ---------- 手機版下方固定換頁按鈕 ---------- */
  const pager = document.querySelector(".m-pager");
  const pad2 = (v) => String(v).padStart(2, "0");
  function syncPager() {
    if (!pager) return;
    pager.querySelector(".m-pager__count").textContent = `${pad2(cur + 1)} / ${pad2(TOTAL)}`;
    pager.querySelector(".m-pager__prev").disabled = cur === 0;
    pager.querySelector(".m-pager__next").disabled = cur === TOTAL - 1;
    pager.classList.toggle("is-cover", cur === 0);
  }
  if (pager) {
    pager.querySelector(".m-pager__next").addEventListener("click", () => next());
    pager.querySelector(".m-pager__prev").addEventListener("click", () => prev());
  }

  function fromHash() {
    const m = location.hash.match(/^#\/(\d+)/);
    return m ? Number(m[1]) - 1 : 0;
  }

  Sidebar.build((n) => go(n));

  // 介紹影片：點畫面播放、播放中再點暫停（不顯示瀏覽器內建控制列）；底部進度線可點擊或拖拉跳轉
  const shownVideo = (wrap) => [...wrap.querySelectorAll("video")].find((x) => getComputedStyle(x).display !== "none");
  const toggleVideo = (v) => (v.paused || v.ended ? v.play() : v.pause());
  const VID_LEN = 91; // 影片長度（秒）：尚未載入時拖拉也能先換算位置
  const vidLen = (v) => (Number.isFinite(v.duration) && v.duration > 0 ? v.duration : VID_LEN);
  function paintBar(wrap, p) {
    const bar = wrap.querySelector(".vid__bar");
    bar.querySelector("i").style.width = `${p * 100}%`;
    bar.querySelector("b").style.left = `${p * 100}%`;
    bar.setAttribute("aria-valuenow", Math.round(p * 100));
  }
  document.querySelectorAll(".vid video").forEach((v) => {
    const wrap = v.closest(".vid");
    v.tabIndex = 0;
    v.addEventListener("play", () => wrap.classList.add("is-playing"));
    v.addEventListener("pause", () => wrap.classList.remove("is-playing"));
    v.addEventListener("timeupdate", () => { if (!wrap.classList.contains("is-scrubbing")) paintBar(wrap, v.currentTime / vidLen(v)); });
  });
  document.querySelectorAll(".vid__bar").forEach((bar) => {
    const wrap = bar.closest(".vid");
    const seekAt = (x) => {
      const r = bar.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (x - r.left) / r.width));
      const v = shownVideo(wrap);
      if (!v) return;
      paintBar(wrap, p);
      v.currentTime = p * vidLen(v);
    };
    bar.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      bar.setPointerCapture(e.pointerId);
      wrap.classList.add("is-scrubbing");
      seekAt(e.clientX);
    });
    bar.addEventListener("pointermove", (e) => { if (wrap.classList.contains("is-scrubbing")) seekAt(e.clientX); });
    const end = (e) => {
      if (!wrap.classList.contains("is-scrubbing")) return;
      wrap.classList.remove("is-scrubbing");
      if (bar.hasPointerCapture(e.pointerId)) bar.releasePointerCapture(e.pointerId);
    };
    bar.addEventListener("pointerup", end);
    bar.addEventListener("pointercancel", end);
    bar.addEventListener("click", (e) => e.stopPropagation()); // 不觸發「點空白處下一頁」
  });
  document.addEventListener("click", (e) => {
    const t = e.target.closest(".vid__play, .vid video");
    if (!t) return;
    const v = t.matches("video") ? t : shownVideo(t.closest(".vid"));
    if (!v) return;
    toggleVideo(v);
    v.focus({ preventScroll: true });
  });

  // 右上角的頁面切換點
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".pg-nav [data-go], .is-link[data-go]");
    if (b) go(Number(b.dataset.go));
  });

  // 電腦版：點擊畫面空白處 → 下一頁（簡報筆的滑鼠左鍵模式也適用）
  // 按鈕、連結、側欄、可點的卡片不觸發；拖曳或選取文字時也不觸發
  let downX = 0, downY = 0;
  window.addEventListener("pointerdown", (e) => { downX = e.clientX; downY = e.clientY; });
  document.addEventListener("click", (e) => {
    if (Stage.mobile || e.button !== 0 || Sidebar.isOpen()) return;
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
    if (String(window.getSelection() || "").trim()) return;
    if (e.target.closest("a, button, input, textarea, select, label, video, .vid__bar, [data-go], [data-jump], .is-link, [role='button'], #sidebar, .pg-nav, .m-pager")) return;
    next();
  });
  // 簡報大綱的議程列：鍵盤 Enter 也能前往
  document.addEventListener("keydown", (e) => {
    const r = e.target.closest && e.target.closest(".pm-tr.is-link");
    if (r && e.key === "Enter") { e.preventDefault(); e.stopPropagation(); go(Number(r.dataset.go)); }
  }, true);

  const start = () => jumpTo(fromHash());
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(start);
  else start();

  window.addEventListener("hashchange", () => {
    const n = fromHash();
    if (n !== cur) go(n);
  });

  /* ---------- 滾輪／觸控板 ---------- */
  let acc = 0;
  let lastWheel = 0;
  let needQuiet = false;
  window.addEventListener(
    "wheel",
    (e) => {
      if (Stage.mobile) return; // 手機版：滾動就是捲動頁面
      e.preventDefault();
      const now = performance.now();
      const gap = now - lastWheel;
      lastWheel = now;
      if (needQuiet) {
        if (gap < WHEEL_QUIET) return;
        needQuiet = false;
      }
      if (busy) return;
      if (gap > 200) acc = 0;
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      acc += d;
      if (Math.abs(acc) >= WHEEL_MIN) {
        acc > 0 ? next() : prev();
        acc = 0;
        needQuiet = true;
      }
    },
    { passive: false }
  );

  /* ---------- 觸控 ---------- */
  let tx = 0, ty = 0, inScroll = false;
  window.addEventListener("touchstart", (e) => {
    if (Sidebar.isOpen()) { tx = NaN; return; }
    tx = e.touches[0].clientX;
    ty = e.touches[0].clientY;
    // 手機版內容頁可上下捲動：在內容區內只接受左右滑動換頁
    const sc = e.target.closest && e.target.closest(".pm");
    inScroll = !!(Stage.mobile && sc && sc.scrollHeight > sc.clientHeight + 2);
  }, { passive: true });
  window.addEventListener("touchend", (e) => {
    if (Stage.mobile) return; // 手機版：滑動只捲動頁面，換頁改用下方按鈕
    const dx = e.changedTouches[0].clientX - tx;
    const dy = e.changedTouches[0].clientY - ty;
    // 手機版單元選單打開時，滑動不換頁（以免點選選單時誤翻）
    if (Number.isNaN(tx) || Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_MIN) return;
    if (inScroll && Math.abs(dy) > Math.abs(dx)) return;
    if (Math.abs(dy) > Math.abs(dx)) dy < 0 ? next() : prev();
    else dx < 0 ? next() : prev();
  });

  /* ---------- 鍵盤 ---------- */
  window.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    // 焦點在影片或進度線上時：空白鍵＝播放／暫停，左右鍵＝倒退／快轉 5 秒（不換頁）
    const fw = e.target.closest && e.target.closest(".vid video, .vid__bar");
    const fv = fw && shownVideo(fw.closest(".vid"));
    if (fv && [" ", "ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      if (e.key === " ") fv.paused || fv.ended ? fv.play() : fv.pause();
      else fv.currentTime = Math.max(0, fv.currentTime + (e.key === "ArrowRight" ? 5 : -5));
      return;
    }
    switch (e.key) {
      case "ArrowDown":
      case "ArrowRight":
      case "PageDown":
        e.preventDefault(); next(); break;
      case "ArrowUp":
      case "ArrowLeft":
      case "PageUp":
        e.preventDefault(); prev(); break;
      case " ":
        e.preventDefault(); e.shiftKey ? prev() : next(); break;
      case "Home":
        e.preventDefault(); go(0); break;
      case "End":
        e.preventDefault(); go(TOTAL - 1); break;
      case "Escape":
        Sidebar.setOpen(false); break;
      case "f":
      case "F":
        if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
        else document.exitFullscreen?.();
        break;
      case "F5": // 簡報筆的「開始放映」鍵：改成進入全螢幕，避免重新整理網頁
        e.preventDefault();
        if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
        break;
    }
  });

  /* ---------- 滑鼠：玻璃微傾 ---------- */
  window.addEventListener("mousemove", (e) => {
    if (cur === 0) return;
    const nx = e.clientX / window.innerWidth - 0.5;
    const ny = e.clientY / window.innerHeight - 0.5;
    Motion.tilt(slideEls[cur], nx, ny);
  });

  window.Nav = { go, next, prev, get current() { return cur; } };
})();
