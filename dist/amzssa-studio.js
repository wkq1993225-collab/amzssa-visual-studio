/**
 * 卖家互助团 · AI 电商视觉工作台（AMZSSA Visual Studio v5）运行时增强层
 * 功能：
 *   1. 自动预置 3 条卖家互助团家具/电商单品标准节点流水线至 IndexedDB canvas_store（不覆盖同事自建画布）；
 *   2. 底部状态与工具舱：实时显示大脑中枢（GPT / LLM / Gemini）与 Flow 视频池排队状态；
 *   3. 「🔍 竞品图反推」弹窗：一键上传/粘贴竞品图，调 GPT / LLM / Gemini 拆解布光构图并输出可直接生图 Prompt；
 *   4. 「📦 归档到共享库」弹窗：抓取页面成品图/视频或上传文件，按 SKU/平台/图位落盘主机 E 盘（未来一行切 NAS）；
 *   5. 配置页只读托管保护（管理员口令解锁）与常见英文报错中文翻译提示。
 */
(function () {
  if (typeof window === "undefined" || window.__AMZSSA_STUDIO_V5_LOADED__) return;
  window.__AMZSSA_STUDIO_V5_LOADED__ = true;

  var LAN_TOKEN = "amzssa-studio-local";
  var DEFAULT_HOST_GATEWAY = "http://127.0.0.1:3000";
  var WORKFLOW_SEED_KEY = "amzssa-studio:workflows_seeded_v5_7";
  var LAST_SKU_KEY = "amzssa-studio:last_archive_sku";
  var ACTIVE_FABRIC_SKU_KEY = "amzssa-studio:active_fabric_sku_v1";
  var ADMIN_UNLOCK_KEY = "amzssa-studio:admin_unlocked";
  var DIM_GLOBAL_KEY = "amzssa-studio:last_dim_spec_v1";
  var DIM_CANVAS_MAP_KEY = "amzssa-studio:canvas_dim_map_v1";
  var REMOVE_PROPS_CANVAS_MAP_KEY = "amzssa-studio:canvas_remove_props_v1";
  var CHAR_LOCK_CANVAS_MAP_KEY = "amzssa-studio:canvas_char_lock_v1";
  var AMZSSA_THEME_KEY = "amzssa-ui-theme";
  var AMZSSA_LAST_LIGHT_KEY = "amzssa-ui-last-light";
  var AMZSSA_QUALITY_MODE_KEY = "amzssa-studio:quality_mode_v1";
  var AMZSSA_VALID_THEMES = { warm: "暖石", emerald: "松墨", slate: "深海", dark: "暗房" };
  var AMZSSA_THEME_SWATCHES = {
    warm: "#D97706",
    emerald: "#105A55",
    slate: "#0F4C81",
    dark: "#292524",
  };
  var isApplyingAMZSSATheme = false;

  var AMZSSA_ICONS = {
    sparkPlay: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="6 3 20 12 6 21 6 3"/></svg>',
    homePlus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 10v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9"/><path d="M12 12v5"/><path d="M9.5 14.5h5"/></svg>',
    rulerLock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.4 2.4 0 0 1 0-3.4l2.6-2.6a2.4 2.4 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2"/><path d="m11.5 9.5 2-2"/><path d="m8.5 6.5 2-2"/></svg>',
    swatch: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="13.5" cy="6.5" r=".7" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".7" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".7" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".7" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.6-.7 1.6-1.6 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16c3.3 0 6-2.7 6-6 0-4.9-4.5-8.6-10-8.6Z"/></svg>',
    sofaProp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="14" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 14-4.5-4.5L9 17"/></svg>',
    eraserClean: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/></svg>',
    userCheck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/></svg>',
    sparklesClean: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/></svg>',
    scanSearch: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><circle cx="11.5" cy="11.5" r="3.5"/><path d="m16 16-1.9-1.9"/></svg>',
    layoutGrid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/></svg>',
    layersPoster: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 2 9 4.5-9 4.5L3 6.5Z"/><path d="m3 12 9 4.5 9-4.5"/><path d="m3 17.5 9 4.5 9-4.5"/></svg>',
    clapperVideo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/><path d="m7 5 3 5"/><path d="m14 5 3 5"/></svg>',
    archiveBox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="4" rx="1"/><path d="M4 8v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/></svg>',
    playGuide: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polygon points="10 8.5 16 12 10 15.5 10 8.5"/></svg>',
    messageBug: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"/><path d="M12 8v4"/><path d="M12 15h.01"/></svg>',
    workflowTpl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="6" height="6" rx="1.5"/><rect x="15" y="15" width="6" height="6" rx="1.5"/><path d="M9 6h4a2 2 0 0 1 2 2v7"/></svg>',
    extHub: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>',
    chevDown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    searchCmd: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    checkTick: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
    slidersPod: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="11" cy="18" r="2"/></svg>',
    wandSpark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4V2"/><path d="M15 16v-2"/><path d="M8 9h2"/><path d="M20 9h2"/><path d="M17.8 11.8 19 13"/><path d="M15 9h.01"/><path d="M17.8 6.2 19 5"/><path d="m3 21 9-9"/><path d="M12.2 6.2 11 5"/></svg>',
    keySettings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/></svg>',
    lockShield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><rect x="9" y="11" width="6" height="5" rx="1"/><path d="M10.5 11V9.5a1.5 1.5 0 0 1 3 0V11"/></svg>',
    folderLibrary: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/><path d="M8 12h8"/><path d="M8 16h5"/></svg>',
    volOn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9 9 0 0 1 0 14"/></svg>',
    volOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>',
  };

  // v5.25 12-ZDM 纯 WebAudio 程序化触感微音效合成器（零外部 MP3 依赖，-28dB 极克制）
  var AMZSSA_SFX_KEY = "amzssa-ui-sfx";
  var AMZSSASfx = (function () {
    var ctx = null;
    function enabled() {
      try { return localStorage.getItem(AMZSSA_SFX_KEY) !== "off"; } catch { return true; }
    }
    function getCtx() {
      if (!enabled()) return null;
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        if (!ctx) ctx = new AC();
        if (ctx.state === "suspended") ctx.resume().catch(function () {});
        return ctx;
      } catch { return null; }
    }
    function tone(freqStart, freqEnd, dur, vol, type) {
      var c = getCtx();
      if (!c) return;
      try {
        var now = c.currentTime;
        var osc = c.createOscillator();
        var gain = c.createGain();
        osc.type = type || "sine";
        osc.frequency.setValueAtTime(freqStart, now);
        if (freqEnd !== freqStart) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + dur);
        }
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(vol, now + 0.004);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(now);
        osc.stop(now + dur + 0.01);
      } catch {}
    }
    return {
      isEnabled: enabled,
      toggle: function () {
        var next = !enabled();
        try { localStorage.setItem(AMZSSA_SFX_KEY, next ? "on" : "off"); } catch {}
        if (next) tone(620, 880, 0.055, 0.024, "triangle");
        return next;
      },
      tick: function () { tone(1180, 740, 0.018, 0.014, "triangle"); },
      click: function () { tone(520, 260, 0.028, 0.022, "triangle"); },
      whoosh: function () { tone(310, 560, 0.065, 0.016, "sine"); },
      chime: function () {
        tone(587, 587, 0.08, 0.018, "sine");
        setTimeout(function () { tone(880, 880, 0.11, 0.015, "sine"); }, 38);
      },
    };
  })();

  function mountAmbientStage() {
    if (!document.getElementById("amzssa-ambient-stage")) {
      var stage = document.createElement("div");
      stage.id = "amzssa-ambient-stage";
      stage.setAttribute("aria-hidden", "true");
      stage.innerHTML =
        '<div class="amzssa-orb amzssa-orb-1"></div>' +
        '<div class="amzssa-orb amzssa-orb-2"></div>' +
        '<div class="amzssa-orb amzssa-orb-3"></div>';
      document.body.insertBefore(stage, document.body.firstChild);
    }
    if (!document.getElementById("amzssa-ambient-grain")) {
      var grain = document.createElement("div");
      grain.id = "amzssa-ambient-grain";
      grain.setAttribute("aria-hidden", "true");
      document.body.appendChild(grain);
    }
  }

  function getAMZSSATheme() {
    try {
      var v = localStorage.getItem(AMZSSA_THEME_KEY);
      if (v && AMZSSA_VALID_THEMES[v]) return v;
    } catch {}
    return document.documentElement.classList.contains("dark") ? "dark" : "warm";
  }

    function syncSlidingSegThumb(segEl) {
    if (!segEl) return;
    var activeBtn = segEl.querySelector(".active");
    if (!activeBtn) return;
    var thumb = segEl.querySelector(".amzssa-seg-thumb");
    if (!thumb) {
      thumb = document.createElement("span");
      thumb.className = "amzssa-seg-thumb";
      thumb.setAttribute("aria-hidden", "true");
      segEl.insertBefore(thumb, segEl.firstChild);
      segEl.classList.add("has-thumb");
    }
    var w = activeBtn.offsetWidth;
    var x = activeBtn.offsetLeft;
    if (w > 0) {
      thumb.style.width = w + "px";
      thumb.style.transform = "translate3d(" + x + "px, 0, 0)";
    }
  }
  window.__AMZSSA_SYNC_SEG_THUMBS__ = function () {
    document.querySelectorAll(".amzssa-theme-seg, .amzssa-quality-seg").forEach(syncSlidingSegThumb);
  };
  if (!window.__AMZSSA_SEG_RESIZE_BOUND__) {
    window.__AMZSSA_SEG_RESIZE_BOUND__ = true;
    window.addEventListener("resize", function () {
      window.requestAnimationFrame(window.__AMZSSA_SYNC_SEG_THUMBS__);
    });
  }

  function syncThemeControlsUI(activeTheme) {
    document.querySelectorAll("[data-amzssa-theme-btn]").forEach(function (btn) {
      var t = btn.getAttribute("data-amzssa-theme-btn");
      var isAct = t === activeTheme;
      if (isAct !== btn.classList.contains("active")) {
        btn.classList.toggle("active", isAct);
      }
      btn.setAttribute("aria-pressed", isAct ? "true" : "false");
    });
    window.requestAnimationFrame(function () {
      document.querySelectorAll(".amzssa-theme-seg").forEach(syncSlidingSegThumb);
    });
  }

  function getAMZSSAQualityMode() {
    try {
      var v = localStorage.getItem(AMZSSA_QUALITY_MODE_KEY);
      if (v === "pro" || v === "fast") return v;
    } catch {}
    return "fast";
  }

  function syncQualityToggleUI(mode) {
    var clean = mode === "pro" ? "pro" : "fast";
    document.querySelectorAll("[data-amzssa-quality]").forEach(function (btn) {
      var isAct = btn.getAttribute("data-amzssa-quality") === clean;
      if (isAct !== btn.classList.contains("active")) {
        btn.classList.toggle("active", isAct);
      }
      btn.setAttribute("aria-pressed", isAct ? "true" : "false");
    });
    document.querySelectorAll(".amzssa-quality-seg").forEach(function (seg) {
      seg.classList.toggle("is-pro-active", clean === "pro");
    });
    window.requestAnimationFrame(function () {
      document.querySelectorAll(".amzssa-quality-seg").forEach(syncSlidingSegThumb);
    });
  }

  function setAMZSSAQualityMode(mode, opts) {
    var clean = mode === "pro" ? "pro" : "fast";
    window.__AMZSSA_QUALITY_MODE__ = clean;
    try {
      localStorage.setItem(AMZSSA_QUALITY_MODE_KEY, clean);
    } catch {}
    var nativeQ = clean === "pro" ? "high" : "low";
    try {
      if (window.__AMZSSA_AI_CONFIG__ && typeof window.__AMZSSA_AI_CONFIG__.getState === "function") {
        var st = window.__AMZSSA_AI_CONFIG__.getState();
        if (st && typeof st.updateConfig === "function") {
          st.updateConfig("quality", nativeQ);
        }
      }
      var rawCfg = localStorage.getItem("infinite-canvas:ai_config_store");
      if (rawCfg) {
        var parsedCfg = JSON.parse(rawCfg);
        if (parsedCfg && parsedCfg.state && parsedCfg.state.config) {
          parsedCfg.state.config.quality = nativeQ;
          localStorage.setItem("infinite-canvas:ai_config_store", JSON.stringify(parsedCfg));
        }
      }
    } catch {}
    syncQualityToggleUI(clean);
    if (!(opts && opts.silent)) {
      AMZSSASfx.tick();
      showToast(
        clean === "pro"
          ? "已切至【商业精修 2K】：优先调用 2K Pro 模型 + 高写实软装/毛绒地毯/真光影（约 26 秒/张）"
          : "已切至【极速试稿 1K】：约 12 秒快速出图验证构图与角度",
        4200
      );
    }
  }
  window.__AMZSSA_SET_QUALITY_MODE__ = setAMZSSAQualityMode;

  function applyAMZSSATheme(themeId, opts) {
    if (!AMZSSA_VALID_THEMES[themeId]) themeId = "warm";
    var baseMode = themeId === "dark" ? "dark" : "light";
    var wantDark = baseMode === "dark";
    isApplyingAMZSSATheme = true;
    try {
      localStorage.setItem(AMZSSA_THEME_KEY, themeId);
      if (!wantDark) localStorage.setItem(AMZSSA_LAST_LIGHT_KEY, themeId);
      localStorage.setItem(
        "infinite-canvas:theme_store",
        JSON.stringify({ state: { theme: baseMode }, version: 0 })
      );
    } catch {}

    if (!(opts && opts.silent)) AMZSSASfx.chime();
    document.documentElement.dataset.amzssaTheme = themeId;
    document.documentElement.classList.toggle("dark", wantDark);
    document.documentElement.style.colorScheme = baseMode;
    var antApp = document.querySelector(".ant-app");
    if (antApp) {
      antApp.classList.toggle("infinite-canvas-dark", wantDark);
      antApp.classList.toggle("infinite-canvas-light", !wantDark);
    }
    syncThemeControlsUI(themeId);

    // 同步 React 内部 Zustand theme_store（临时禁用 MagicUI 全屏 ViewTransition 冻结，毫秒级无闪烁切暗房）
    var curDarkAfter = document.documentElement.classList.contains("dark");
    if (!(opts && opts.skipNativeClick)) {
      var nativeToggle = Array.from(document.querySelectorAll("header button, button")).find(function (b) {
        var lbl = (b.getAttribute("title") || "") + " " + (b.getAttribute("aria-label") || "");
        var wantsLight = /切换到浅色主题|Switch to light theme/i.test(lbl);
        var wantsDark = /切换到深色主题|Switch to dark theme/i.test(lbl);
        return (wantDark && wantsDark) || (!wantDark && wantsLight);
      });
      if (nativeToggle) {
        var origSvt = document.startViewTransition;
        try {
          document.startViewTransition = undefined;
          nativeToggle.click();
        } finally {
          document.startViewTransition = origSvt;
        }
      }
    }

    setTimeout(function () {
      document.documentElement.dataset.amzssaTheme = themeId;
      document.documentElement.classList.toggle("dark", wantDark);
      document.documentElement.style.colorScheme = baseMode;
      var antApp2 = document.querySelector(".ant-app");
      if (antApp2) {
        antApp2.classList.toggle("infinite-canvas-dark", wantDark);
        antApp2.classList.toggle("infinite-canvas-light", !wantDark);
      }
      syncThemeControlsUI(themeId);
      isApplyingAMZSSATheme = false;
    }, 60);
  }

  function mountHeaderControls() {
    var header = document.querySelector("header.sticky.top-0");
    if (!header) return;
    if (document.getElementById("amzssa-header-controls")) {
      syncThemeControlsUI(getAMZSSATheme());
      return;
    }
    var rightAnchor = Array.from(header.querySelectorAll("button")).find(function (b) {
      var lbl = (b.getAttribute("title") || "") + " " + (b.getAttribute("aria-label") || "");
      return /切换到(?:浅色|深色)主题|语言|English|中文/i.test(lbl) || (b.textContent || "").trim() === "中";
    });
    var rightContainer = rightAnchor ? rightAnchor.parentElement : header.firstElementChild;
    if (!rightContainer) return;

    var wrap = document.createElement("div");
    wrap.id = "amzssa-header-controls";
    wrap.innerHTML =
      '<div class="amzssa-theme-seg" role="group" aria-label="卖家互助团工作台主题切换">' +
      ["warm", "emerald", "slate", "dark"]
        .map(function (tid) {
          return (
            '<button type="button" class="amzssa-theme-opt" data-amzssa-theme-btn="' +
            tid +
            '" title="切换为' +
            AMZSSA_VALID_THEMES[tid] +
            '主题">' +
            '<span class="amzssa-theme-swatch" style="background:' +
            AMZSSA_THEME_SWATCHES[tid] +
            ';"></span>' +
            "<span>" +
            AMZSSA_VALID_THEMES[tid] +
            "</span></button>"
          );
        })
        .join("") +
      "</div>" +
      '<button type="button" class="amzssa-sfx-btn' + (AMZSSASfx.isEnabled() ? "" : " is-muted") + '" id="amzssa-sfx-toggle" title="' + (AMZSSASfx.isEnabled() ? "触感微音效已开启（点击静音）" : "触感微音效已静音（点击开启）") + '">' +
      (AMZSSASfx.isEnabled() ? AMZSSA_ICONS.volOn : AMZSSA_ICONS.volOff) +
      "</button>" +
      '<div class="amzssa-portal-links" aria-label="工单反馈">' +
      '  <a class="amzssa-portal-link" href="/feedback" target="_blank" rel="noopener" title="打开卖家互助团内测提单与 AI 修单看板">' +
      "    <span>工单</span>" +
      AMZSSA_ICONS.extHub +
      "  </a>" +
      "</div>";

    wrap.querySelector("#amzssa-sfx-toggle").addEventListener("click", function (ev) {
      var on = AMZSSASfx.toggle();
      var b = ev.currentTarget;
      b.classList.toggle("is-muted", !on);
      b.innerHTML = on ? AMZSSA_ICONS.volOn : AMZSSA_ICONS.volOff;
      b.title = on ? "触感微音效已开启（点击静音）" : "触感微音效已静音（点击开启）";
      showToast(on ? "已开启精密触感微音效" : "已静音界面微音效", 1600);
    });

    wrap.querySelectorAll("[data-amzssa-theme-btn]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyAMZSSATheme(btn.getAttribute("data-amzssa-theme-btn"));
      });
    });

    if (rightAnchor && rightAnchor.parentElement === rightContainer) {
      rightContainer.insertBefore(wrap, rightAnchor);
    } else {
      rightContainer.appendChild(wrap);
    }
    syncThemeControlsUI(getAMZSSATheme());
  }

  var AMZSSA_DIM_PRESETS = [
    { id: "sofa-1s", label: "单人沙发", shortLabel: "单人沙发", category: "sofa", cm: [98, 92, 76], inch: [38.5, 36, 30] },
    { id: "sofa-2s", label: "双人沙发", shortLabel: "双人沙发", category: "sofa", cm: [165, 95, 78], inch: [65, 37.5, 31] },
    { id: "sofa-3s", label: "三人沙发", shortLabel: "三人沙发", category: "sofa", cm: [215, 96, 78], inch: [85, 38, 31] },
    { id: "sofa-l", label: "L型组合", shortLabel: "L型组合", category: "sofa", cm: [275, 165, 78], inch: [108, 65, 31] },
    { id: "mat-f", label: "床垫 Full (F)", shortLabel: "Full床垫", category: "mattress", cm: [191, 137, 25], inch: [75, 54, 10] },
    { id: "mat-q", label: "床垫 Queen (Q)", shortLabel: "Queen床垫", category: "mattress", cm: [203, 152, 25], inch: [80, 60, 10] },
    { id: "mat-king", label: "床垫 King", shortLabel: "King床垫", category: "mattress", cm: [203, 193, 25], inch: [80, 76, 10] },
  ];

  var AMZSSA_BOX_PRESETS = [
    { id: "box-sofa", label: "标准沙发箱 38×38×105cm", cm: [38, 38, 105], inch: [15, 15, 41.5] },
    { id: "box-mat", label: "标准床垫箱 42×42×112cm", cm: [42, 42, 112], inch: [16.5, 16.5, 44] },
  ];

  function resolveApiBase() {
    var host = (window.location && window.location.hostname) || "";
    if (host && host !== "localhost" && host !== "127.0.0.1" && host !== "::1") {
      return window.location.origin;
    }
    return window.location.origin || DEFAULT_HOST_GATEWAY;
  }

  function resolveCandidateApiBases() {
    var list = [];
    var add = function (u) {
      var clean = String(u || "").replace(/\/+$/, "");
      if (clean && list.indexOf(clean) < 0) list.push(clean);
    };
    add(resolveApiBase());
    add(DEFAULT_HOST_GATEWAY);
    return list;
  }

  function getActiveFabricSkuInfo() {
    try {
      var raw = localStorage.getItem(ACTIVE_FABRIC_SKU_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      return parsed && parsed.sku ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  function setActiveFabricSkuInfo(item) {
    if (!item || !item.sku) return;
    var payload = {
      sku: String(item.sku),
      colorZh: String(item.colorZh || item.colorEn || ""),
      fabricType: String(item.fabricType || ""),
      fabricHex: String(item.fabricHex || (item.fabricFingerprint && item.fabricFingerprint.hex) || ""),
      hasSwatch07: Boolean(item.hasSwatch07 || (item.slots && item.slots["07_swatch_flat"])),
      updatedAt: Date.now(),
    };
    try {
      localStorage.setItem(ACTIVE_FABRIC_SKU_KEY, JSON.stringify(payload));
    } catch (_) {}
    syncActiveFabricLockBars();
  }

  function clearActiveFabricSkuInfo() {
    try {
      localStorage.removeItem(ACTIVE_FABRIC_SKU_KEY);
    } catch (_) {}
    syncActiveFabricLockBars();
  }

  function syncActiveFabricLockBars() {
    var info = getActiveFabricSkuInfo();
    document.querySelectorAll(".amzssa-active-fab-pill").forEach(function (el) {
      if (!info) {
        el.style.display = "none";
        return;
      }
      el.style.display = "inline-flex";
      var dot = el.querySelector(".amzssa-fab-hex-dot");
      var txt = el.querySelector(".amzssa-fab-pill-txt");
      if (dot) {
        dot.style.background = info.fabricHex || "#D97706";
        dot.style.display = info.fabricHex ? "inline-block" : "none";
      }
      if (txt) {
        txt.textContent =
          "已锁面料: " +
          info.sku +
          (info.fabricHex ? " " + info.fabricHex : "") +
          (info.hasSwatch07 ? " · 07微距" : "");
      }
    });
  }

  window.__AMZSSA_GET_ACTIVE_FABRIC_SKU__ = function () {
    var info = getActiveFabricSkuInfo();
    return (info && info.sku) || "";
  };

  async function apiFetch(path, options) {
    var bases = resolveCandidateApiBases();
    var lastErr = null;
    var activeFab = getActiveFabricSkuInfo();
    for (var i = 0; i < bases.length; i++) {
      try {
        var headers = Object.assign(
          { Authorization: "Bearer " + LAN_TOKEN },
          activeFab && activeFab.sku ? { "X-AMZSSA-Fabric-Sku": activeFab.sku } : {},
          (options && options.headers) || {}
        );
        var resp = await fetch(bases[i] + path, Object.assign({}, options, { headers: headers }));
        if (resp.status === 404 && i < bases.length - 1) continue;
        return resp;
      } catch (e) {
        lastErr = e;
      }
    }
    throw lastErr || new Error("无法连接到卖家互助团主机视觉网关");
  }

  function showToast(msg, durationMs) {
    var old = document.querySelector(".amzssa-toast");
    if (old) old.remove();
    var el = document.createElement("div");
    el.className = "amzssa-toast";
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.remove();
    }, durationMs || 4200);
  }
  window.__AMZSSA_SHOW_TOAST__ = showToast;

  // =========================================================================
  // 1. 预置 3 条卖家互助团标准主推沙发/家居单品节点流水线（直接写入原生 IndexedDB canvas_store）
  // =========================================================================
  function buildAMZSSAStarterProjects() {
    var now = new Date().toISOString();
    return [
      {
        id: "amzssa-tpl-01-sku-suite",
        title: "【AMZSSA 标准流 1】新品主推沙发/家居单品 · 白底合规 + 美式客厅换景套图",
        createdAt: now,
        updatedAt: now,
        backgroundMode: "lines",
        showImageInfo: false,
        chatSessions: [],
        activeChatId: null,
        viewport: { x: 40, y: 40, k: 0.68 },
        nodes: [
          {
            id: "s1-src-photo",
            type: "image",
            title: "① 上传工厂实拍毛坯图（拖入此处）",
            position: { x: 60, y: 240 },
            width: 340,
            height: 260,
            metadata: {
              content: "",
              status: "idle",
              prompt: "请在此节点上传源头工厂实拍的主推沙发/家居单品白底/手机原图，再点击右侧节点生成套图。",
            },
          },
          {
            id: "s1-prompt-wb",
            type: "text",
            title: "②-A Amazon/Walmart 纯白底规范词",
            position: { x: 500, y: 40 },
            width: 360,
            height: 220,
            metadata: {
              status: "idle",
              fontSize: 13,
              content:
                "Commercial e-commerce hero product photograph of the EXACT modern upholstered sofa from the reference image, strictly preserving silhouette, armrest width, cushion seams, and fabric weave. Straight-on eye-level 15-degree angle on pure seamless white background (#FFFFFF), sofa centered occupying 65% width, gentle soft floor contact shadow underneath only, zero props, zero text, Koala & Amazon main image standard.",
            },
          },
          {
            id: "s1-prompt-scene",
            type: "text",
            title: "②-B West Elm 级美式大落地窗换景词",
            position: { x: 500, y: 310 },
            width: 360,
            height: 220,
            metadata: {
              status: "idle",
              fontSize: 13,
              content:
                "Editorial architectural interior photograph placing the EXACT modern upholstered sofa from the reference image as the focal centerpiece in a sunlit modern American living room (West Elm catalog lighting). Lock authentic true-to-reference furniture scale, 3D proportions, and exact fabric texture. 35-degree front three-quarter view, matte warm white plaster walls, tall black-framed loft window on left pouring soft diffused daylight, pale oak herringbone floor, oatmeal wool rug, knit throw blanket, zero human models, zero text, low-contrast magazine grade.",
            },
          },
          {
            id: "s1-prompt-sp",
            type: "text",
            title: "②-C Product Unboxing & Lifestyle 产品包装与空间体量对比词",
            position: { x: 500, y: 580 },
            width: 360,
            height: 220,
            metadata: {
              status: "idle",
              fontSize: 13,
              content:
                "Clean commercial product studio photograph illustrating compact-packaged ecommerce product showcase convenience: on the right sits the EXACT fully expanded full-size sofa from the reference image; neatly beside it on the left foreground sits a compact unbranded kraft shipping box (1/5 volume, fits narrow apartment elevators). Seamless light warm gray architectural floor, clean upper negative space for copy, soft diffused commercial studio daylight, zero text, zero logos.",
            },
          },
          {
            id: "s1-out-wb",
            type: "image",
            title: "③-A 产出：Amazon 纯白底主图 (1:1 2K/4K)",
            position: { x: 960, y: 40 },
            width: 340,
            height: 240,
            metadata: { content: "", status: "idle", size: "1:1" },
          },
          {
            id: "s1-out-scene",
            type: "image",
            title: "③-B 产出：West Elm 级客厅场景图 (4:3)",
            position: { x: 960, y: 310 },
            width: 340,
            height: 240,
            metadata: { content: "", status: "idle", size: "4:3" },
          },
          {
            id: "s1-out-sp",
            type: "image",
            title: "③-C 产出：产品包装箱反差卖点图 (16:9)",
            position: { x: 960, y: 580 },
            width: 340,
            height: 240,
            metadata: { content: "", status: "idle", size: "16:9" },
          },
        ],
        connections: [
          { id: "c-s1-1", fromNodeId: "s1-src-photo", toNodeId: "s1-out-wb" },
          { id: "c-s1-2", fromNodeId: "s1-prompt-wb", toNodeId: "s1-out-wb" },
          { id: "c-s1-3", fromNodeId: "s1-src-photo", toNodeId: "s1-out-scene" },
          { id: "c-s1-4", fromNodeId: "s1-prompt-scene", toNodeId: "s1-out-scene" },
          { id: "c-s1-5", fromNodeId: "s1-src-photo", toNodeId: "s1-out-sp" },
          { id: "c-s1-6", fromNodeId: "s1-prompt-sp", toNodeId: "s1-out-sp" },
        ],
      },
      {
        id: "amzssa-tpl-02-competitor-clone",
        title: "【AMZSSA 标准流 2】竞品爆款图反推（GPT / LLM/Gemini）→ 自家沙发复刻",
        createdAt: now,
        updatedAt: now,
        backgroundMode: "lines",
        showImageInfo: false,
        chatSessions: [],
        activeChatId: null,
        viewport: { x: 40, y: 60, k: 0.72 },
        nodes: [
          {
            id: "s2-comp-img",
            type: "image",
            title: "① 拖入 Koala / Wayfair 爆款竞品参考图",
            position: { x: 60, y: 60 },
            width: 340,
            height: 240,
            metadata: { content: "", status: "idle" },
          },
          {
            id: "s2-amzssa-img",
            type: "image",
            title: "② 拖入卖家互助团自家主推沙发/家居单品实拍图",
            position: { x: 60, y: 360 },
            width: 340,
            height: 240,
            metadata: { content: "", status: "idle" },
          },
          {
            id: "s2-brain-node",
            type: "text",
            title: "③ 大脑反推节点（默认 GPT / LLM / 可切 Gemini）",
            position: { x: 500, y: 120 },
            width: 380,
            height: 260,
            metadata: {
              status: "idle",
              fontSize: 13,
              content:
                "请仔细分析左侧连接的爆款竞品家居图，忽略竞品本身的沙发款式，精准反推其摄影机位角度、镜头焦段质感、自然光/棚光方向、墙面地板材质、地毯茶几绿植软装布局与低饱和色调后期，输出一段可直接用于【将卖家互助团自家参考沙发等比植入该高转化场景、严格锁死自家沙发轮廓与面料纹理、零文字零人模】的英文生图提示词。",
            },
          },
          {
            id: "s2-out-clone",
            type: "image",
            title: "④ 产出：卖家互助团沙发等比复刻爆款场景成品",
            position: { x: 980, y: 200 },
            width: 380,
            height: 280,
            metadata: { content: "", status: "idle", size: "4:3" },
          },
        ],
        connections: [
          { id: "c-s2-1", fromNodeId: "s2-comp-img", toNodeId: "s2-brain-node" },
          { id: "c-s2-2", fromNodeId: "s2-brain-node", toNodeId: "s2-out-clone" },
          { id: "c-s2-3", fromNodeId: "s2-amzssa-img", toNodeId: "s2-out-clone" },
        ],
      },
      {
        id: "amzssa-tpl-03-flow-unbox-video",
        title: "【AMZSSA 标准流 3】Product Unboxing & Lifestyle 开箱回弹膨胀 · 首尾帧动态视频流",
        createdAt: now,
        updatedAt: now,
        backgroundMode: "lines",
        showImageInfo: false,
        chatSessions: [],
        activeChatId: null,
        viewport: { x: 40, y: 60, k: 0.72 },
        nodes: [
          {
            id: "s3-first-frame",
            type: "image",
            title: "① 首帧：客厅产品开箱状态 / 快递箱实拍图",
            position: { x: 60, y: 60 },
            width: 340,
            height: 240,
            metadata: { content: "", status: "idle" },
          },
          {
            id: "s3-last-frame",
            type: "image",
            title: "② 尾帧：同客厅完全展开的卖家互助团大沙发成品图",
            position: { x: 60, y: 350 },
            width: 340,
            height: 240,
            metadata: { content: "", status: "idle" },
          },
          {
            id: "s3-vid-prompt",
            type: "text",
            title: "③ 开箱膨胀物理运动指令词",
            position: { x: 490, y: 180 },
            width: 360,
            height: 230,
            metadata: {
              status: "idle",
              fontSize: 13,
              content:
                "Smooth realistic time-lapse unboxing transformation in a bright sunlit American living room. Starting from the compact neatly packaged product box on the floor on the rug, the wrap opens cleanly and the high-density foam sofa organically inflates and rebounds with plush springy physics into the exact full-sized tailored sofa in the final frame. Locked-off steady camera with subtle push-in, consistent morning window sunlight, zero text, zero distortion.",
            },
          },
          {
            id: "s3-flow-video",
            type: "video",
            title: "④ Google Flow 视频节点（默认 Omni-1.2-Flash 首尾帧）",
            position: { x: 940, y: 180 },
            width: 420,
            height: 250,
            metadata: {
              content: "",
              status: "idle",
              size: "16:9",
              videoRatio: "16:9",
              videoMode: "frames",
              seconds: "8",
              videoSeconds: "8",
            },
          },
        ],
        connections: [
          { id: "c-s3-1", fromNodeId: "s3-first-frame", toNodeId: "s3-flow-video" },
          { id: "c-s3-2", fromNodeId: "s3-last-frame", toNodeId: "s3-flow-video" },
          { id: "c-s3-3", fromNodeId: "s3-vid-prompt", toNodeId: "s3-flow-video" },
        ],
      },
    ];
  }

  function openCanvasDb() {
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) return reject(new Error("IndexedDB unavailable"));
      var req = window.indexedDB.open("infinite-canvas");
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains("app_state")) {
          db.createObjectStore("app_state");
        }
      };
      req.onsuccess = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains("app_state")) {
          var nextVer = db.version + 1;
          db.close();
          var req2 = window.indexedDB.open("infinite-canvas", nextVer);
          req2.onupgradeneeded = function () {
            if (!req2.result.objectStoreNames.contains("app_state")) {
              req2.result.createObjectStore("app_state");
            }
          };
          req2.onsuccess = function () {
            resolve(req2.result);
          };
          req2.onerror = function () {
            reject(req2.error);
          };
          return;
        }
        resolve(db);
      };
      req.onerror = function () {
        reject(req.error);
      };
    });
  }

  async function seedAMZSSAWorkflows(forceRestore) {
    if (!forceRestore && localStorage.getItem(WORKFLOW_SEED_KEY) === "1") {
      return { added: 0, skipped: true };
    }
    var db = await openCanvasDb();
    try {
      var raw = await new Promise(function (resolve, reject) {
        var tx = db.transaction("app_state", "readonly");
        var getReq = tx.objectStore("app_state").get("infinite-canvas:canvas_store");
        getReq.onsuccess = function () {
          resolve(getReq.result || null);
        };
        getReq.onerror = function () {
          reject(getReq.error);
        };
      });

      var parsed = null;
      if (typeof raw === "string") {
        try {
          parsed = JSON.parse(raw);
        } catch {}
      } else if (raw && typeof raw === "object") {
        parsed = raw;
      }

      if (!parsed || !parsed.state) {
        parsed = { state: { projects: [], deletedProjects: [] }, version: 0 };
      }
      var existing = Array.isArray(parsed.state.projects) ? parsed.state.projects : [];
      var existingIds = {};
      existing.forEach(function (p) {
        if (p && p.id) existingIds[p.id] = true;
      });

      var starters = buildAMZSSAStarterProjects();
      var toPrepend = starters.filter(function (s) {
        return !existingIds[s.id];
      });

      if (toPrepend.length > 0) {
        parsed.state.projects = toPrepend.concat(existing);
        // Remove starter IDs from deletedProjects if restoring
        if (Array.isArray(parsed.state.deletedProjects)) {
          var starterMap = {};
          toPrepend.forEach(function (s) {
            starterMap[s.id] = true;
          });
          parsed.state.deletedProjects = parsed.state.deletedProjects.filter(function (d) {
            return !(d && starterMap[d.id]);
          });
        }

        await new Promise(function (resolve, reject) {
          var tx = db.transaction("app_state", "readwrite");
          var putReq = tx
            .objectStore("app_state")
            .put(JSON.stringify(parsed), "infinite-canvas:canvas_store");
          putReq.onsuccess = function () {
            resolve();
          };
          putReq.onerror = function () {
            reject(putReq.error);
          };
        });
      }

      localStorage.setItem(WORKFLOW_SEED_KEY, "1");
      return { added: toPrepend.length, skipped: false };
    } finally {
      db.close();
    }
  }

  // 预置 3 条标准节点流现已由 dist/config.js + 原生 canvas_store Xlt.getItem 水合时零延迟自动注入，
  // 此处仅保留点击「✨ 标准流」时重置标记并刷新恢复的便捷触发。

  // =========================================================================
  // 2. 图片工具（压缩转 dataUrl，防止反推/归档时超大体积卡顿）
  // =========================================================================
  function compressImageDataUrl(dataUrl, maxEdge, quality) {
    return new Promise(function (resolve) {
      if (!dataUrl || !dataUrl.startsWith("data:image/")) return resolve(dataUrl);
      var img = new Image();
      img.onload = function () {
        var w = img.naturalWidth || 1024;
        var h = img.naturalHeight || 1024;
        var longest = Math.max(w, h);
        var scale = longest > maxEdge ? maxEdge / longest : 1;
        var tw = Math.max(1, Math.round(w * scale));
        var th = Math.max(1, Math.round(h * scale));
        var canvas = document.createElement("canvas");
        canvas.width = tw;
        canvas.height = th;
        var ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, tw, th);
        ctx.drawImage(img, 0, 0, tw, th);
        resolve(canvas.toDataURL("image/jpeg", quality || 0.86));
      };
      img.onerror = function () {
        resolve(dataUrl);
      };
      img.src = dataUrl;
    });
  }

  function fileToDataUrl(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        resolve(String(reader.result || ""));
      };
      reader.onerror = function () {
        reject(new Error("文件读取失败"));
      };
      reader.readAsDataURL(file);
    });
  }

  async function urlToDataUrl(srcUrl) {
    if (!srcUrl) return "";
    if (srcUrl.startsWith("data:")) return srcUrl;
    var res = await fetch(srcUrl);
    if (!res.ok) throw new Error("媒体读取失败 HTTP " + res.status);
    var blob = await res.blob();
    return await fileToDataUrl(blob);
  }

  async function fetchRemoteImageAsDataUrl(rawUrl) {
    var clean = String(rawUrl || "").trim();
    if (!clean) return "";
    if (clean.indexOf("data:image/") === 0) return clean;
    if (clean.indexOf("blob:") === 0) return await urlToDataUrl(clean);
    if (!/^https?:\/\//i.test(clean)) return "";
    showToast("⏳ 正在免下载直拉网页图片...", 2500);
    var resp = await apiFetch("/api/amzssa/fetch-image-url", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: clean }),
    });
    var data = await resp.json();
    if (!resp.ok || !data || !data.ok || !data.dataUrl) {
      throw new Error((data && data.error) || "图片链接拉取失败（HTTP " + resp.status + "）");
    }
    return data.dataUrl;
  }

  function extractImageSrcFromHtml(htmlStr) {
    if (!htmlStr) return "";
    var m = String(htmlStr).match(/<img[^>]+src=["']([^"']+)["']/i);
    if (!m || !m[1]) return "";
    return m[1].replace(/&amp;/g, "&").trim();
  }

  async function extractImageFromClipboardData(cbData) {
    if (!cbData) return null;
    // 1. Direct binary image in clipboardData.items (screenshot, WeChat, webpage "Copy image")
    var items = cbData.items || [];
    for (var i = 0; i < items.length; i++) {
      if (items[i] && items[i].type && items[i].type.indexOf("image/") === 0) {
        var f = items[i].getAsFile();
        if (f) {
          return { dataUrl: await fileToDataUrl(f), sourceName: f.name || "剪贴板图片" };
        }
      }
    }
    // 2. Copied image file in clipboardData.files
    var files = cbData.files || [];
    for (var j = 0; j < files.length; j++) {
      if (files[j] && files[j].type && files[j].type.indexOf("image/") === 0) {
        return { dataUrl: await fileToDataUrl(files[j]), sourceName: files[j].name || "剪贴板图片" };
      }
    }
    // 3. Webpage HTML copy containing <img src="...">
    var html = "";
    try { html = cbData.getData("text/html") || ""; } catch {}
    var imgSrc = extractImageSrcFromHtml(html);
    if (imgSrc) {
      var dUrlHtml = await fetchRemoteImageAsDataUrl(imgSrc);
      if (dUrlHtml) return { dataUrl: dUrlHtml, sourceName: "网页复制图片" };
    }
    // 4. Direct pasted data:image/... or http(s)://... image URL
    var plain = "";
    try { plain = (cbData.getData("text/plain") || "").trim(); } catch {}
    if (plain && (plain.indexOf("data:image/") === 0 || /^https?:\/\/\S+$/i.test(plain))) {
      var dUrlPlain = await fetchRemoteImageAsDataUrl(plain);
      if (dUrlPlain) return { dataUrl: dUrlPlain, sourceName: "网页图片链接" };
    }
    return null;
  }

  async function tryReadSystemClipboardImage() {
    if (!navigator.clipboard || typeof navigator.clipboard.read !== "function") return null;
    try {
      var clipItems = await navigator.clipboard.read();
      for (var i = 0; i < clipItems.length; i++) {
        var item = clipItems[i];
        var imgType = (item.types || []).find(function (t) { return t.indexOf("image/") === 0; });
        if (imgType) {
          var blob = await item.getType(imgType);
          return { dataUrl: await fileToDataUrl(blob), sourceName: "剪贴板图片" };
        }
        if (item.types && item.types.indexOf("text/html") >= 0) {
          var hBlob = await item.getType("text/html");
          var hSrc = extractImageSrcFromHtml(await hBlob.text());
          if (hSrc) {
            var u1 = await fetchRemoteImageAsDataUrl(hSrc);
            if (u1) return { dataUrl: u1, sourceName: "网页复制图片" };
          }
        }
        if (item.types && item.types.indexOf("text/plain") >= 0) {
          var tBlob = await item.getType("text/plain");
          var txt = (await tBlob.text()).trim();
          if (txt && (txt.indexOf("data:image/") === 0 || /^https?:\/\/\S+$/i.test(txt))) {
            var u2 = await fetchRemoteImageAsDataUrl(txt);
            if (u2) return { dataUrl: u2, sourceName: "网页图片链接" };
          }
        }
      }
    } catch {}
    return null;
  }

  function isTextEditingElement(el) {
    if (!el) return false;
    if (el.classList && el.classList.contains("amzssa-paste-input")) return false;
    var tag = String(el.tagName || "").toUpperCase();
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || Boolean(el.isContentEditable);
  }

  function createPasteBarElement(opts) {
    var wrap = document.createElement("div");
    wrap.className = "amzssa-paste-bar" + (opts && opts.compact ? " compact" : "");
    var input = document.createElement("input");
    input.type = "text";
    input.className = "amzssa-paste-input";
    input.autocomplete = "off";
    input.spellcheck = false;
    input.placeholder =
      (opts && opts.placeholder) ||
      "📋 免下载粘贴：点此按 Ctrl+V，或右键→粘贴图片/图片链接";

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "amzssa-paste-read-btn";
    btn.textContent = "📋 粘贴";
    btn.title = "免下载直接粘贴网页复制图片、截图或图片网址";

    ["click", "mousedown", "mouseup", "pointerdown", "pointerup"].forEach(function (evName) {
      wrap.addEventListener(evName, function (ev) {
        ev.stopPropagation();
      });
    });

    function notifyFocus() {
      if (opts && typeof opts.onFocusSlot === "function") opts.onFocusSlot();
    }

    input.addEventListener("focus", notifyFocus);
    wrap.addEventListener("mouseenter", notifyFocus);

    input.addEventListener("paste", async function (ev) {
      ev.stopPropagation();
      notifyFocus();
      try {
        var res = await extractImageFromClipboardData(ev.clipboardData);
        if (res && res.dataUrl) {
          ev.preventDefault();
          input.value = "";
          if (opts && typeof opts.onImage === "function") opts.onImage(res.dataUrl, res.sourceName);
          showToast("✅ 已免下载粘贴导入图片（" + res.sourceName + "）！", 3200);
        }
      } catch (err) {
        ev.preventDefault();
        showToast("粘贴图片失败：" + (err && err.message ? err.message : String(err)), 4800);
      }
    });

    input.addEventListener("keydown", async function (ev) {
      if (ev.key !== "Enter") return;
      var val = (input.value || "").trim();
      if (!val) return;
      ev.preventDefault();
      ev.stopPropagation();
      try {
        var dUrl = await fetchRemoteImageAsDataUrl(val);
        if (dUrl) {
          input.value = "";
          if (opts && typeof opts.onImage === "function") opts.onImage(dUrl, "网页图片链接");
          showToast("✅ 已通过图片链接免下载导入！", 3200);
        } else {
          showToast("请粘贴有效的图片或 http(s):// 图片链接");
        }
      } catch (err) {
        showToast("图片链接导入失败：" + (err && err.message ? err.message : String(err)), 4800);
      }
    });

    btn.addEventListener("click", async function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      notifyFocus();
      // If user already typed/pasted a URL into the input, fetch it directly
      var typed = (input.value || "").trim();
      if (typed && (typed.indexOf("data:image/") === 0 || /^https?:\/\/\S+$/i.test(typed))) {
        try {
          var uTyped = await fetchRemoteImageAsDataUrl(typed);
          if (uTyped) {
            input.value = "";
            if (opts && typeof opts.onImage === "function") opts.onImage(uTyped, "网页图片链接");
            showToast("✅ 已免下载导入图片！", 3200);
            return;
          }
        } catch (err) {
          showToast("图片链接导入失败：" + (err && err.message ? err.message : String(err)), 4800);
          return;
        }
      }
      var direct = await tryReadSystemClipboardImage();
      if (direct && direct.dataUrl) {
        if (opts && typeof opts.onImage === "function") opts.onImage(direct.dataUrl, direct.sourceName);
        showToast("✅ 已一键读取剪贴板图片（免下载）！", 3200);
        return;
      }
      input.focus();
      input.select();
      showToast("📋 已锁定此框！请直接按 Ctrl+V，或在输入框上【鼠标右键 → 粘贴】即可免下载导入！", 4200);
    });

    wrap.appendChild(input);
    wrap.appendChild(btn);
    return wrap;
  }

  // =========================================================================
  // 3. 模态弹窗：🔍 竞品图一键反推提示词 + 一键带入生图台 / 一键直接生图（GPT / LLM / Gemini）
  // =========================================================================
  var lastStatusCache = null;
  var lastCapturedErrorText = "";

  function dataUrlToFile(dataUrl, fileName) {
    var m = String(dataUrl || "").match(/^data:([^;]+);base64,(.*)$/s);
    if (!m) return null;
    var mime = m[1] || "image/jpeg";
    var bin = atob(m[2].replace(/\s+/g, ""));
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    var ext = mime.indexOf("png") >= 0 ? "png" : mime.indexOf("webp") >= 0 ? "webp" : "jpg";
    return new File([arr], (fileName || "amzssa-sofa-ref") + "." + ext, { type: mime });
  }

  async function ensureDataUrlImage(src, maxEdge, quality) {
    var raw = String(src || "").trim();
    if (!raw) return "";
    var limit = maxEdge || 1536;
    var q = quality || 0.88;
    try {
      var img = await new Promise(function (resolve, reject) {
        var el = new Image();
        el.crossOrigin = "anonymous";
        el.onload = function () { resolve(el); };
        el.onerror = function () { reject(new Error("image load failed")); };
        el.src = raw;
      });
      var w = img.naturalWidth || img.width || 1024;
      var h = img.naturalHeight || img.height || 1024;
      var longest = Math.max(w, h);
      var scale = longest > limit ? limit / longest : 1;
      var cw = Math.max(1, Math.round(w * scale));
      var ch = Math.max(1, Math.round(h * scale));
      var canvas = document.createElement("canvas");
      canvas.width = cw;
      canvas.height = ch;
      var ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, cw, ch);
      ctx.drawImage(img, 0, 0, cw, ch);
      return canvas.toDataURL("image/jpeg", q);
    } catch (_) {
      if (raw.indexOf("data:image/") === 0) return raw;
      try {
        var resp = await fetch(raw);
        if (!resp.ok) return "";
        var blob = await resp.blob();
        return await new Promise(function (resolve, reject) {
          var rd = new FileReader();
          rd.onload = function () { resolve(String(rd.result || "")); };
          rd.onerror = function () { reject(new Error("blob encode failed")); };
          rd.readAsDataURL(blob);
        });
      } catch (_2) {
        return "";
      }
    }
  }

  async function callUnifiedImageGenerate(opts) {
    var rawImages = Array.isArray(opts && opts.images) ? opts.images.filter(Boolean) : [];
    var reqMode = String((opts && opts.qualityMode) || "").trim().toLowerCase();
    var reqSizeRaw = String((opts && opts.imageSize) || "").trim().toUpperCase();
    var activeMode = reqMode === "pro" || reqMode === "fast"
      ? reqMode
      : (reqSizeRaw === "2K" ? "pro" : getAMZSSAQualityMode());
    var isPro = activeMode === "pro";
    var prepared = [];
    var maxEdge = isPro
      ? (rawImages.length > 6 ? 1200 : rawImages.length > 2 ? 1536 : 2048)
      : (rawImages.length > 6 ? 1024 : rawImages.length > 3 ? 1400 : 2048);
    var encQuality = isPro ? 0.93 : 0.92;
    for (var i = 0; i < rawImages.length && i < 14; i++) {
      var dUrl = await ensureDataUrlImage(rawImages[i], maxEdge, encQuality);
      if (dUrl && dUrl.indexOf("data:image/") === 0) prepared.push(dUrl);
    }
    var resp = await apiFetch("/api/amzssa/image/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: String((opts && opts.prompt) || "").trim(),
        images: prepared,
        aspectRatio: String((opts && opts.aspectRatio) || "1:1").trim(),
        imageSize: isPro ? "2K" : (reqSizeRaw || "1K"),
        qualityMode: isPro ? "pro" : "fast",
        preferFast: Boolean(opts && opts.preferFast),
      }),
    });
    var data = await resp.json().catch(function () { return {}; });
    if (!resp.ok || !data || !data.ok || !data.dataUrl) {
      throw new Error((data && (data.error || (data.error && data.error.message))) || ("生图网关返回 HTTP " + resp.status));
    }
    return data;
  }

  function triggerDataUrlDownload(dataUrl, fileName) {
    if (!dataUrl) return;
    var a = document.createElement("a");
    a.href = dataUrl;
    a.download = fileName || ("amzssa-image-" + Date.now() + ".png");
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { a.remove(); }, 100);
  }

  async function insertImageIntoCurrentCanvas(dataUrl, title, role, posOverride) {
    var ctrl = window.__AMZSSA_ACTIVE_CANVAS__;
    if (!ctrl || typeof ctrl.setNodes !== "function") {
      return null;
    }
    var nodes = ctrl.getNodes() || [];
    var maxRight = 80;
    var baseY = 60;
    nodes.forEach(function (n) {
      var r = ((n.position && n.position.x) || 0) + (n.width || 320);
      if (r > maxRight) maxRight = r;
    });
    var pos = posOverride || { x: maxRight + 70, y: baseY };
    var newId = "amzssa-gen-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6);
    ctrl.setNodes(function (prev) {
      return prev.concat([
        {
          id: newId,
          type: "image",
          title: title || "卖家互助团生成图",
          position: pos,
          width: 340,
          height: 240,
          metadata: { content: "", status: "idle", amzssaRole: role || "generated" },
        },
      ]);
    });
    var f = dataUrlToFile(dataUrl, "amzssa-canvas-" + newId);
    if (f) {
      await uploadFileIntoCanvasNode(newId, f);
    }
    return newId;
  }

  async function buildSofaReferenceSheetDataUrl(sofaItems) {
    var list = (sofaItems || []).slice(0, 6);
    var cols = list.length <= 4 ? 2 : 3;
    var rows = Math.ceil(list.length / cols);
    var cellW = 760;
    var cellH = 560;
    var pad = 22;
    var canvas = document.createElement("canvas");
    canvas.width = cols * cellW;
    canvas.height = rows * cellH;
    var ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (var i = 0; i < list.length; i++) {
      var col = i % cols;
      var row = Math.floor(i / cols);
      var x0 = col * cellW;
      var y0 = row * cellH;
      ctx.strokeStyle = "#e7e5e4";
      ctx.lineWidth = 2;
      ctx.strokeRect(x0 + 4, y0 + 4, cellW - 8, cellH - 8);
      try {
        var img = await new Promise(function (resolve, reject) {
          var el = new Image();
          el.crossOrigin = "anonymous";
          el.onload = function () { resolve(el); };
          el.onerror = function () { reject(new Error("decode fail")); };
          el.src = list[i].dataUrl;
        });
        var availW = cellW - pad * 2;
        var availH = cellH - pad * 2 - 36;
        var sc = Math.min(availW / (img.naturalWidth || 1000), availH / (img.naturalHeight || 1000));
        var dw = Math.round((img.naturalWidth || 1000) * sc);
        var dh = Math.round((img.naturalHeight || 1000) * sc);
        ctx.drawImage(img, x0 + Math.round((cellW - dw) / 2), y0 + 38 + Math.round((availH - dh) / 2), dw, dh);
      } catch (_) {}
      var badgeText = String((list[i] && list[i].sheetBadge) || ("SOFA #" + (i + 1))).trim();
      ctx.font = "bold 14px sans-serif";
      var badgeW = Math.min(cellW - 28, Math.max(128, Math.ceil(ctx.measureText(badgeText).width) + 24));
      ctx.fillStyle = "#1c1917";
      ctx.fillRect(x0 + 12, y0 + 10, badgeW, 24);
      ctx.fillStyle = "#fbbf24";
      ctx.fillText(badgeText, x0 + 22, y0 + 27);
    }
    return canvas.toDataURL("image/jpeg", 0.9);
  }

  // =========================================================================
  // 2B. 多图角色精确编号绑定引擎（v5.7：主产品 + 场景参考 + 面料色卡 + 床头柜/挂画等软装替换）
  // =========================================================================
  var AMZSSA_SCENE_QUICK_PRESETS = [
    { id: "cas-mori", title: "Castlery 暖侘寂客厅", thumb: "/amzssa-presets/thumbs/cas_mori_japandi.jpg", hint: "Castlery warm Japandi open sunlit modern living room, pale oak floor, warm plaster walls" },
    { id: "westelm-loft", title: "West Elm 落地窗客厅", thumb: "/amzssa-presets/thumbs/scene_westelm_loft.jpg", hint: "West Elm bright American loft living room with tall black-framed windows and diffused morning sunlight" },
    { id: "cas-owen", title: "Castlery 胡桃木亲子厅", thumb: "/amzssa-presets/thumbs/cas_owen_family.jpg", hint: "Warm walnut wood contemporary American family living room, oatmeal wool rug, soft afternoon sun" },
    { id: "koala-apt", title: "Koala 阳光现代公寓", thumb: "/amzssa-presets/thumbs/scene_koala_apt.jpg", hint: "Bright Australian/American modern sunlit apartment living room with clean timber floors" },
    { id: "cozey-condo", title: "Cozey 通透白领公寓", thumb: "/amzssa-presets/thumbs/scene_cozey_condo.jpg", hint: "Clean bright North American condo living room with airy sheer curtains and minimalist styling" },
    { id: "povison-lux", title: "Povison 意式轻奢大平层", thumb: "/amzssa-presets/thumbs/scene_povison_luxury.jpg", hint: "Editorial modern luxury open-plan living room with travertine accents and warm architectural light" },
    { id: "saatva-bed", title: "Saatva 酒店暖光主卧", thumb: "/amzssa-presets/thumbs/mat_saatva_hotel.jpg", hint: "Luxury five-star hotel style sunlit American master bedroom, warm linen walls and soft morning light" },
    { id: "casper-bed", title: "Casper 晨光奶油主卧", thumb: "/amzssa-presets/thumbs/mat_casper_morning.jpg", hint: "Bright cozy modern creamy-neutral American bedroom with morning window daylight" },
    { id: "avocado-bed", title: "Avocado 原木绿植卧室", thumb: "/amzssa-presets/thumbs/mat_avocado_organic.jpg", hint: "Organic warm natural wood bedroom with indoor plants and airy natural window daylight" },
  ];

  var AMZSSA_PROP_PRESETS = [
    { key: "nightstand", zh: "床头柜", en: "nightstand / bedside table" },
    { key: "wall-art", zh: "装饰挂画", en: "framed wall art painting" },
    { key: "coffee-table", zh: "茶几 / 边几", en: "coffee table / side table" },
    { key: "rug", zh: "地毯", en: "area rug" },
    { key: "pillows", zh: "抱枕 / 搭毯", en: "throw pillows and knit blanket" },
    { key: "lamp", zh: "台灯 / 落地灯", en: "table lamp or floor lamp" },
    { key: "plant", zh: "绿植 / 花瓶", en: "indoor potted plant or ceramic vase" },
    { key: "custom", zh: "自定义软装", en: "custom interior furniture or decor prop" },
  ];

  var AMZSSA_PROP_PLACEMENTS = [
    { key: "auto", labelZh: "自动智能摆位（单件防重复）", shortZh: "智能摆位", en: "in its single most natural interior position matching the exact item type shown (e.g. a tabletop/globe lamp ONLY resting on a side table or coffee table surface — NEVER converted into ceiling pendant lights; a wall painting ONLY centered on the main wall behind the sofa; a rug ONLY flat on the floor)" },
    { key: "back_wall", labelZh: "🖼️ 沙发背后主墙居中", shortZh: "背后主墙", en: "mounted flat and centered ONLY on the main wall directly behind the hero sofa (single framed artwork ONLY — strictly ZERO duplicate paintings on side walls)" },
    { key: "left_side", labelZh: "⬅️ 沙发左侧边几 / 地面", shortZh: "沙发左侧", en: "placed ONLY on the immediate LEFT side of the hero sofa (resting on the left side/end table or standing on the left floor beside the left armrest — single instance ONLY)" },
    { key: "right_side", labelZh: "➡️ 沙发右侧边几 / 地面", shortZh: "沙发右侧", en: "placed ONLY on the immediate RIGHT side of the hero sofa (resting on the right side/end table or standing on the right floor beside the right armrest — single instance ONLY)" },
    { key: "coffee_table_top", labelZh: "☕ 面前茶几桌面中央", shortZh: "茶几桌面", en: "placed ONLY resting flat on top of the coffee table directly in front of the hero sofa (single item ONLY — NEVER hanging from the ceiling or mounted on walls)" },
    { key: "in_front_floor", labelZh: "🪑 沙发正前方地面 / 地毯区", shortZh: "沙发正前", en: "placed ONLY directly in front of the hero sofa on the floor / area rug zone (single instance ONLY)" },
    { key: "window_corner", labelZh: "🪟 落地窗边角落", shortZh: "窗边角落", en: "placed ONLY in the sunlit window corner beside the room's window (single instance ONLY)" },
    { key: "on_sofa", labelZh: "🛋️ 沙发座面 / 扶手上", shortZh: "沙发上", en: "placed ONLY neatly on the hero sofa seat or armrest surface without stretching or distorting the hero sofa's own throw pillows" },
    { key: "custom", labelZh: "✏️ 自定义精确摆位…", shortZh: "自定义摆位", en: "" },
  ];

  var AMZSSA_REMOVE_PROP_PRESETS = [
    { id: "rm-lamp", zh: "吊灯 / 台灯 / 落地灯", en: "hanging ceiling pendant lights, chandeliers, table lamps, and floor lamps" },
    { id: "rm-wallart", zh: "原场景多余挂画 / 相框", en: "unwanted original wall paintings, framed prints, and wall art" },
    { id: "rm-chair", zh: "多余单椅 / 懒人椅 / 脚凳", en: "extra accent chairs, lounge armchairs, stools, and ottomans" },
    { id: "rm-coffeetable", zh: "原场景茶几 / 边几", en: "original coffee table, side tables, and end tables" },
    { id: "rm-plant", zh: "多余绿植 / 花瓶", en: "potted indoor plants, trees, branches, and vases" },
    { id: "rm-rug", zh: "原场景地毯", en: "original area rug or floor carpet" },
    { id: "rm-pillows", zh: "原场景多余抱枕 / 搭毯", en: "extra accent pillows, wide rectangular/lumbar cushions, and throw blankets from the original scene (keep ONLY our Hero Product's own original throw pillows)" },
    { id: "rm-clutter", zh: "桌面杂物 / 书籍 / 蜡烛", en: "tabletop clutter, books, trays, candles, cups, and small ornaments" },
    { id: "rm-curtain", zh: "多余窗帘 / 墙饰镜子", en: "extra curtains, wall mirrors, and wall shelves" },
    { id: "rm-tv", zh: "电视 / 电视柜 / 边柜", en: "TV screen, media console, credenza, and sideboards" },
  ];

  var AMZSSA_ANATOMY_1TO1_LOCK =
    "[STRICT 1:1 PRODUCT ANATOMY, PROPORTION & SQUARE THROW PILLOW LOCK — ZERO STRETCHING / ZERO DEFORMATION]\n" +
    "- Preserve 100% of the Hero Product (Reference Image #1)'s exact horizontal width-to-height ratio, seat depth, monolithic base thickness, backrest height, cushion grid count, and exact armrest curvature/contour.\n" +
    "- NEVER stretch, widen, or elongate our Hero Product horizontally to fill a wider deleted competitor sofa footprint! If the erased competitor sofa was wider, leave clean natural open floor/rug/wall space around our true-proportion sofa instead of stretching it.\n" +
    "- SQUARE THROW PILLOW 1:1 GEOMETRY LOCK: Preserve the EXACT count, true 1:1 square aspect ratio (height === width), plump corner fullness, and placement of every throw pillow shown on Reference Image #1. STRICTLY FORBIDDEN to stretch square pillows into wide rectangular/lumbar pillows, and 100% DELETE any rectangular accent pillows left over from the scene reference!";

  function resolvePropPlacement(placeKey, customText) {
    var found = AMZSSA_PROP_PLACEMENTS.find(function (p) { return p.key === placeKey; }) || AMZSSA_PROP_PLACEMENTS[0];
    if (found.key === "custom") {
      var ct = String(customText || "").trim();
      return {
        key: "custom",
        labelZh: ct ? ("📍 " + ct) : found.labelZh,
        shortZh: ct ? ct.slice(0, 8) : "自定义摆位",
        en: ct
          ? ("placed strictly ONLY at the exact user-specified location: " + ct + " (single instance ONLY — strictly ZERO copies anywhere else in the room)")
          : AMZSSA_PROP_PLACEMENTS[0].en,
      };
    }
    return { key: found.key, labelZh: found.labelZh, shortZh: found.shortZh, en: found.en };
  }

  function loadCanvasRemovePropsMap() {
    try {
      var raw = localStorage.getItem(REMOVE_PROPS_CANVAS_MAP_KEY);
      var parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function getCanvasRemovePropsSpec(projectId) {
    var cid = projectId || getCurrentCanvasProjectId() || "__global__";
    var map = loadCanvasRemovePropsMap();
    var entry = map[cid];
    if (!entry || typeof entry !== "object") return { keys: [], custom: "" };
    return {
      keys: Array.isArray(entry.keys) ? entry.keys.filter(Boolean) : [],
      custom: String(entry.custom || "").trim(),
    };
  }

  function saveCanvasRemovePropsSpec(spec, projectId) {
    var cid = projectId || getCurrentCanvasProjectId() || "__global__";
    var map = loadCanvasRemovePropsMap();
    var cleanKeys = Array.isArray(spec && spec.keys) ? spec.keys.filter(Boolean) : [];
    var cleanCustom = String((spec && spec.custom) || "").trim();
    if (!cleanKeys.length && !cleanCustom) {
      delete map[cid];
    } else {
      map[cid] = { keys: cleanKeys, custom: cleanCustom };
    }
    try {
      localStorage.setItem(REMOVE_PROPS_CANVAS_MAP_KEY, JSON.stringify(map));
    } catch (_) {}
    syncRemovePropsDockBadge();
  }

  function countRemoveProps(spec) {
    if (!spec) return 0;
    var kLen = Array.isArray(spec.keys) ? spec.keys.length : 0;
    var cLen = String(spec.custom || "").trim() ? 1 : 0;
    return kLen + cLen;
  }

  function buildRemovePropsDirective(spec) {
    if (!spec) return "";
    var items = [];
    var keys = Array.isArray(spec.keys) ? spec.keys : [];
    keys.forEach(function (kid) {
      var p = AMZSSA_REMOVE_PROP_PRESETS.find(function (x) { return x.id === kid; });
      if (p) items.push(p.en);
    });
    var custom = String(spec.custom || "").trim();
    if (custom) items.push("custom user-specified unwanted items to completely erase: " + custom);
    if (!items.length) return "";
    var numbered = items.map(function (t, i) { return "  " + (i + 1) + ". " + t; }).join("\n");
    return (
      "[MANDATORY UNWANTED PROP REMOVAL — 100% CLEANLY ERASE THESE ITEMS FROM THE ROOM]\n" +
      "- COMPLETELY REMOVE AND ERASE all of the following unwanted furniture/decor items from the room scene (unless explicitly overridden by a dedicated uploaded Replacement Prop image above):\n" +
      numbered + "\n" +
      "- Seamlessly reconstruct every erased area with clean matching wall plaster, oak flooring, baseboard, rug texture, or clear tabletop surface. STRICTLY ZERO ghost outlines, ZERO leftover shadows, ZERO floating fragments!"
    );
  }

  function syncRemovePropsDockBadge() {
    var btn = document.getElementById("amzssa-btn-remove-props");
    var badge = document.getElementById("amzssa-rm-dock-badge");
    if (!btn) return;
    var cnt = countRemoveProps(getCanvasRemovePropsSpec());
    var wantActive = cnt > 0;
    if (btn.classList.contains("is-active") !== wantActive) {
      btn.classList.toggle("is-active", wantActive);
    }
    if (badge) {
      var nextTxt = String(cnt);
      if (badge.textContent !== nextTxt) badge.textContent = nextTxt;
      var nextDisp = wantActive ? "inline-flex" : "none";
      if (badge.style.display !== nextDisp) badge.style.display = nextDisp;
    }
  }

  // v5.34 ISSUE-REF: 全片人物长相与穿搭跨镜头一致性锁定引擎
  var AMZSSA_CHARACTER_PRESETS = [
    {
      id: "follow_frame",
      labelZh: "📸 100% 沿用定妆/首帧图的人物与衣服（推荐）",
      en: "100% IDENTICAL human actor from the Character/Start-Frame reference image — exact same face, ethnicity, age, hair color, hairstyle/parting, AND 100% PIXEL-IDENTICAL clothing (exact same top garment color, neckline, sleeve length, fabric, and exact same dress/pants/skirt/socks)",
    },
    {
      id: "us_cream_knit",
      labelZh: "👩 美式女主 · 米白针织上衣 + 浅色休闲裤",
      en: "the EXACT SAME 26-year-old warm American woman with shoulder-length light-brown hair, wearing a cream/off-white ribbed knit crew-neck sweater, light oatmeal lounge pants, and white crew socks",
    },
    {
      id: "us_white_dress",
      labelZh: "👩 美式女主 · 米白色居家连衣裙（开箱高频）",
      en: "the EXACT SAME 26-year-old American woman with neat low-ponytail brown hair, wearing a clean cream-white casual midi home dress and barefoot/white socks",
    },
    {
      id: "us_white_tee_jeans",
      labelZh: "👩 活力女生 · 简洁白 T 恤 + 浅蓝牛仔裤",
      en: "the EXACT SAME 25-year-old cheerful young woman with long straight dark-brown hair, wearing a crisp plain white short-sleeve crew-neck t-shirt and light-blue straight-leg jeans",
    },
    {
      id: "us_man_casual",
      labelZh: "👨 美式男主 · 浅灰卫衣 + 深灰休闲裤",
      en: "the EXACT SAME 28-year-old young American man with neat short brown hair, wearing a heather-gray crewneck sweatshirt and charcoal casual pants",
    },
    {
      id: "custom",
      labelZh: "✏️ 自定义人物长相与穿搭描述",
      en: "",
    },
  ];

  function loadCanvasCharacterLockMap() {
    try {
      var raw = localStorage.getItem(CHAR_LOCK_CANVAS_MAP_KEY);
      var parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  var amzssaCharDescribeCache = {};

  async function describeCharacterFromImage(imageSrc, hint) {
    var raw = String(imageSrc || "").trim();
    if (!raw) return { ok: false, hasPerson: false, descZh: "", descEn: "" };
    try {
      var dataUrl = await ensureDataUrlImage(raw, 896, 0.84);
      if (!dataUrl || dataUrl.indexOf("data:image/") !== 0) {
        return { ok: false, hasPerson: false, descZh: "", descEn: "" };
      }
      var cacheKey = dataUrl.length + ":" + dataUrl.slice(0, 64) + ":" + dataUrl.slice(-48);
      if (amzssaCharDescribeCache[cacheKey]) {
        return amzssaCharDescribeCache[cacheKey];
      }
      var resp = await apiFetch("/api/amzssa/character/describe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageDataUrl: dataUrl, hint: String(hint || "").slice(0, 200) }),
      });
      var data = await resp.json().catch(function () { return {}; });
      var out = {
        ok: Boolean(resp && resp.ok && data && data.ok),
        hasPerson: Boolean(data && data.hasPerson),
        descZh: String((data && data.descZh) || "").trim(),
        descEn: String((data && data.descEn) || "").trim(),
      };
      if (out.ok) amzssaCharDescribeCache[cacheKey] = out;
      return out;
    } catch (err) {
      return {
        ok: false,
        hasPerson: false,
        descZh: "",
        descEn: "",
        error: String((err && err.message) || err),
      };
    }
  }

  window.__AMZSSA_DESCRIBE_CHARACTER__ = describeCharacterFromImage;

  function getCanvasCharacterLockSpec(projectId) {
    var cid = projectId || getCurrentCanvasProjectId() || "";
    if (!cid) return null;
    var map = loadCanvasCharacterLockMap();
    var entry = map[cid];
    if (!entry || typeof entry !== "object" || entry.enabled === false) return null;
    return {
      enabled: true,
      presetId: String(entry.presetId || "follow_frame"),
      customText: String(entry.customText || "").trim(),
      autoDescZh: String(entry.autoDescZh || "").trim(),
      autoDescEn: String(entry.autoDescEn || "").trim(),
      labelZh: String(entry.labelZh || "").trim(),
    };
  }

  function saveCanvasCharacterLockSpec(spec, projectId) {
    var cid = projectId || getCurrentCanvasProjectId() || "";
    if (!cid) return;
    var map = loadCanvasCharacterLockMap();
    if (!spec || spec.enabled === false) {
      delete map[cid];
    } else {
      map[cid] = {
        enabled: true,
        presetId: String(spec.presetId || "follow_frame"),
        customText: String(spec.customText || "").trim(),
        autoDescZh: String(spec.autoDescZh || "").trim(),
        autoDescEn: String(spec.autoDescEn || "").trim(),
        labelZh: String(spec.labelZh || "").trim(),
      };
    }
    try {
      localStorage.setItem(CHAR_LOCK_CANVAS_MAP_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  function buildCharacterLockDirective(spec, mode) {
    if (!spec || !spec.enabled) return "";
    var preset = AMZSSA_CHARACTER_PRESETS.find(function (p) { return p.id === spec.presetId; }) || AMZSSA_CHARACTER_PRESETS[0];
    var parts = [];
    if (spec.autoDescEn) parts.push("AUTO-LOCKED VISUAL IDENTITY & WARDROBE: " + spec.autoDescEn);
    if (spec.customText) parts.push("OPERATOR LOCKED ACTOR & OUTFIT: " + spec.customText);
    if (preset && preset.en && (!spec.autoDescEn || spec.presetId !== "follow_frame")) {
      parts.push(preset.en);
    }
    var coreDesc = parts.join("; ") || AMZSSA_CHARACTER_PRESETS[0].en;
    if (mode === "video") {
      return (
        "[ABSOLUTE #1 CHARACTER & WARDROBE OVERRIDE — SUPERSEDES ANY CONFLICTING PERSON/CLOTHING WORDS BELOW] " +
        "Keep the human actor 100% IDENTICAL from 0.0s through the final frame: " +
        coreDesc +
        ". ANY conflicting clothing color, sweater, dress, hoodie, jacket, hair color, or different person mentioned later in this prompt is OLD TEMPLATE TEXT and MUST BE 100% IGNORED! STRICTLY FORBIDDEN to change top/bottom outfit colors, sleeve length, hairstyle, or facial identity."
      );
    }
    return (
      "[ABSOLUTE #1 CHARACTER & WARDROBE OVERRIDE — SUPERSEDES ANY CONFLICTING PERSON/CLOTHING DESCRIPTION BELOW]\n" +
      "- Whenever a human person appears in this photograph, render 100% THE EXACT SAME SINGLE PERSON wearing 100% THE EXACT SAME CLOTHING across every shot: " +
      coreDesc + ".\n" +
      "- MANDATORY OVERRIDE RULE: ANY conflicting clothing color, sweater, dress, hoodie, shorts, hair color, or different actor described later in the prompt is OLD TEMPLATE TEXT and MUST BE 100% IGNORED AND REPLACED by the exact Locked Actor & Outfit above!\n" +
      "- STRICTLY FORBIDDEN to swap clothing type (e.g. dress into pants or cardigan into hoodie), recolor top/bottom garments, alter sleeve length, change hairstyle/hair color, or substitute a different person!"
    );
  }

  function stripOldCharacterLockPrefix(text) {
    return String(text || "")
      .replace(/\[ABSOLUTE #1 CHARACTER & WARDROBE OVERRIDE[\s\S]*?(?:\n\n|$)/gi, "")
      .replace(/\[CHARACTER & WARDROBE CONTINUITY LOCK[\s\S]*?(?:\n\n|$)/gi, "")
      .replace(/\[LOCKED ACTOR & OUTFIT CONTINUITY:[^\]]*\]/gi, "")
      .trim();
  }

  function syncCharacterLockIntoCanvasPrompts(spec) {
    var ctrl = window.__AMZSSA_ACTIVE_CANVAS__;
    if (!ctrl || typeof ctrl.getNodes !== "function" || !spec || !spec.enabled) return 0;
    var nodes = ctrl.getNodes() || [];
    var conns = ctrl.getConnections() || [];
    var nodeMap = {};
    nodes.forEach(function (n) { if (n && n.id) nodeMap[n.id] = n; });
    var updated = 0;

    nodes.forEach(function (n) {
      if (!n || n.type !== "text") return;
      var txt = String((n.metadata && n.metadata.content) || "").trim();
      if (!txt) return;
      if (/#FFFFFF|pure seamless white background|zero human models|纯白底主图/i.test(txt)) return;
      var outTargets = conns
        .filter(function (c) { return c && c.fromNodeId === n.id; })
        .map(function (c) { return nodeMap[c.toNodeId]; })
        .filter(Boolean);
      var isVidPrompt =
        String(n.id || "").indexOf("vc-vid-prompt-") === 0 ||
        outTargets.some(function (t) { return t.type === "video"; });
      var isImgPrompt =
        String(n.id || "").indexOf("vc-img-prompt-") === 0 ||
        outTargets.some(function (t) { return t.type === "image"; });
      if (!isVidPrompt && !isImgPrompt) return;
      var cleaned = stripOldCharacterLockPrefix(txt);
      var dir = buildCharacterLockDirective(spec, isVidPrompt ? "video" : "image");
      if (!dir) return;
      var nextTxt = isVidPrompt ? (dir + "\n\n" + cleaned) : (dir + "\n\n" + cleaned);
      if (nextTxt !== txt && typeof ctrl.patchNodeMeta === "function") {
        ctrl.patchNodeMeta(n.id, { content: nextTxt });
        updated++;
      }
    });
    return updated;
  }

  function applyCharacterLockToPrompt(rawPrompt, mode) {
    var s = String(rawPrompt || "").trim();
    if (!s) return s;
    if (/\[(?:ABSOLUTE #1 )?CHARACTER & WARDROBE/i.test(s)) return s;
    var spec = getCanvasCharacterLockSpec();
    if (!spec || !spec.enabled) return s;
    if (mode === "image" && /#FFFFFF|pure seamless white background|zero human models|纯白底主图/i.test(s)) {
      return s;
    }
    var dir = buildCharacterLockDirective(spec, mode || "image");
    if (!dir) return s;
    return mode === "video" ? (dir + " " + s) : (dir + "\n\n" + s);
  }

  window.__AMZSSA_APPLY_CHAR_TO_PROMPT__ = applyCharacterLockToPrompt;

  function classifyNodeImageRole(node, fallbackTitle) {
    var explicit = String((node && node.metadata && node.metadata.amzssaRole) || "").trim();
    var nodeId = String((node && node.id) || "").trim();
    var title = String((node && node.title) || fallbackTitle || "").trim();
    var placementKey = String((node && node.metadata && node.metadata.amzssaPlacement) || "auto").trim() || "auto";
    var placementCustom = String((node && node.metadata && node.metadata.amzssaPlacementCustom) || "").trim();
    var FLEX_PROP_EN =
      "decor/furniture prop (visually identify the exact item shown in this image — such as area rug, coffee table, side table, nightstand, wall art, lamp, candle, pillow, or plant — and place/replace that corresponding item in the room)";

    function withPlace(obj) {
      obj.placementKey = placementKey;
      obj.placementCustom = placementCustom;
      return obj;
    }

    if (explicit === "character-cast" || nodeId === "vc-character-ref" || /主角定妆|人物定妆|锁人物|定妆锚点|character[\s-]*cast|character[\s-]*ref/i.test(title)) {
      return withPlace({ kind: "character", explicit: true, labelEn: "100% LOCKED HUMAN ACTOR IDENTITY, FACE, HAIRSTYLE & EXACT WARDROBE ANCHOR" });
    }
    if (explicit === "fabric-swatch") {
      return withPlace({ kind: "swatch", explicit: true, labelEn: "fabric & color swatch" });
    }
    if (explicit === "comp-scene") {
      return withPlace({ kind: "scene", explicit: true, labelEn: "room scene & lighting layout reference" });
    }
    if (explicit === "main-product" || nodeId === "s4-main-prod" || nodeId === "s1-src-photo" || nodeId === "vc-mother-sofa") {
      return withPlace({ kind: "main", explicit: true, labelEn: "hero AMZSSA furniture 3D structure & silhouette" });
    }
    if (explicit === "product-angle" || explicit.indexOf("product-angle:") === 0) {
      return withPlace({ kind: "angle", explicit: true, labelEn: explicit.slice(14).trim() || "alternate camera angle of the exact same hero product" });
    }
    if (explicit === "combo-piece" || explicit.indexOf("combo-piece:") === 0) {
      return withPlace({ kind: "combo", explicit: true, labelEn: explicit.slice(12).trim() || "additional sofa / furniture piece in the same living room set" });
    }
    if (nodeId === "s4-prop-nightstand" || nodeId === "s4-prop-wallart") {
      if (/^[④⑤]|替换软装|床头柜|挂画/.test(title) || !title) {
        return withPlace({ kind: "prop", explicit: true, labelEn: FLEX_PROP_EN });
      }
    }
    if (explicit.indexOf("prop:") === 0) {
      return withPlace({ kind: "prop", explicit: true, labelEn: explicit.slice(5).trim() || FLEX_PROP_EN });
    }

    if (/面料|色卡|颜色|布样|swatch|fabric|color/i.test(title)) {
      return withPlace({ kind: "swatch", explicit: true, labelEn: "fabric & color swatch" });
    }
    if (/竞品|原片分镜|参考帧|场景底图|场景\/房间|comp/i.test(title)) {
      return withPlace({ kind: "scene", explicit: true, labelEn: "room scene & lighting layout reference" });
    }
    if (/主产品|母图|本品|自家沙发|自家床|hero\s*product/i.test(title)) {
      return withPlace({ kind: "main", explicit: true, labelEn: "hero AMZSSA furniture 3D structure & silhouette" });
    }
    if (/单人沙发|双人沙发|三人沙发|组合沙发|组合件|同款脚踏|贵妃躺椅|1-seater|2-seater|3-seater|loveseat|armchair|ottoman|combo/i.test(title)) {
      var cleanedCombo = title.replace(/^[^：:]*[：:]/, "").trim();
      return withPlace({ kind: "combo", explicit: true, labelEn: cleanedCombo || "multi-piece living room sofa combo unit" });
    }
    if (/多角度|角度\s*#?\d|侧面图|背面图|俯视图|细节角|side\s*view|back\s*view|3\/4\s*angle/i.test(title)) {
      var cleanedAng = title.replace(/^[^：:]*[：:]/, "").trim();
      return withPlace({ kind: "angle", explicit: true, labelEn: cleanedAng || "alternate camera angle of the exact same hero product" });
    }
    if (/床头柜|nightstand/i.test(title)) return withPlace({ kind: "prop", explicit: true, labelEn: "nightstand / bedside table" });
    if (/挂画|装饰画|墙画|wall\s*art|painting/i.test(title)) return withPlace({ kind: "prop", explicit: true, labelEn: "framed wall art painting" });
    if (/茶几|边几|coffee\s*table|side\s*table/i.test(title)) return withPlace({ kind: "prop", explicit: true, labelEn: "coffee table / side table" });
    if (/地毯|rug|carpet/i.test(title)) return withPlace({ kind: "prop", explicit: true, labelEn: "area rug" });
    if (/抱枕|靠垫|搭毯|pillow|cushion|throw|blanket/i.test(title)) return withPlace({ kind: "prop", explicit: true, labelEn: "throw pillows and knit blanket" });
    if (/台灯|落地灯|吊灯|灯具|lamp|lighting/i.test(title)) return withPlace({ kind: "prop", explicit: true, labelEn: "table lamp or floor lamp" });
    if (/绿植|花瓶|盆栽|plant|vase/i.test(title)) return withPlace({ kind: "prop", explicit: true, labelEn: "indoor potted plant or ceramic vase" });
    if (/替换软装|软装|配饰|摆件|蜡烛|香薰|prop/i.test(title)) {
      var cleaned = title.replace(/^[^：:]*[：:]/, "").trim();
      return withPlace({ kind: "prop", explicit: true, labelEn: cleaned || FLEX_PROP_EN });
    }
    return withPlace({ kind: "main", explicit: false, labelEn: "hero AMZSSA furniture 3D structure & silhouette" });
  }

  function prepareCanvasImageRefs(refItems, allNodes, targetNode) {
    if (!Array.isArray(refItems) || refItems.length === 0) {
      return { orderedImages: [], roleHint: "", topDirective: "" };
    }
    var nodeMap = {};
    (Array.isArray(allNodes) ? allNodes : []).forEach(function (n) {
      if (n && n.id) nodeMap[n.id] = n;
    });

    var classified = refItems.map(function (it, origIdx) {
      var nid = (it && (it.nodeId || it.id)) || "";
      var node = nid ? nodeMap[nid] : null;
      var role = classifyNodeImageRole(node, it && (it.title || it.name));
      return {
        origIdx: origIdx,
        item: it,
        node: node,
        role: role,
        title: (node && node.title) || (it && it.title) || "",
      };
    });

    // v5.30 ISSUE-REF: Disambiguate extra unlabeled pasted image nodes so they act as decor props instead of competing Hero Products!
    var AUTO_PROP_EN =
      "decor/furniture prop or room accessory (visually identify the exact object shown in this image — such as side table, coffee table, area rug, lamp, candle, pillow, plant, or wall art — and integrate/replace it naturally in the room; NOT the main sofa)";
    var hasExplicitMain = classified.some(function (x) { return x.role.kind === "main" && x.role.explicit; });
    var hasContextRole = classified.some(function (x) {
      return x.role.kind === "scene" || x.role.kind === "swatch" || x.role.kind === "prop" || x.role.kind === "character";
    });
    if (hasExplicitMain) {
      classified.forEach(function (x) {
        if (x.role.kind === "main" && !x.role.explicit) {
          x.role = {
            kind: "prop",
            explicit: false,
            labelEn: AUTO_PROP_EN,
            placementKey: x.role.placementKey || "auto",
            placementCustom: x.role.placementCustom || "",
          };
        }
      });
    } else if (hasContextRole) {
      var keptFirstMain = false;
      classified.forEach(function (x) {
        if (x.role.kind === "main") {
          if (!keptFirstMain) keptFirstMain = true;
          else {
            x.role = {
              kind: "prop",
              explicit: false,
              labelEn: AUTO_PROP_EN,
              placementKey: x.role.placementKey || "auto",
              placementCustom: x.role.placementCustom || "",
            };
          }
        }
      });
    }

    // Always sort Hero Product FIRST (#1) and Locked Character Cast SECOND (#2) so Gemini anchors BOTH sofa & actor identity cleanly!
    var RANK = { main: 0, character: 1, combo: 2, angle: 3, swatch: 4, scene: 5, prop: 6 };
    var sorted = classified.slice().sort(function (a, b) {
      var ra = RANK[a.role.kind] != null ? RANK[a.role.kind] : 6;
      var rb = RANK[b.role.kind] != null ? RANK[b.role.kind] : 6;
      return ra !== rb ? ra - rb : a.origIdx - b.origIdx;
    });

    var entries = sorted.map(function (x, i) {
      return { idx: i + 1, role: x.role, title: x.title, item: x.item };
    });
    var orderedImages = sorted.map(function (x) { return x.item && x.item.image; }).filter(Boolean);
    var rmDir = buildRemovePropsDirective(getCanvasRemovePropsSpec());
    var targetPromptTxt = String((targetNode && targetNode.metadata && targetNode.metadata.prompt) || "") + " " + String((targetNode && targetNode.title) || "");
    var isWhiteBgTarget = /#FFFFFF|pure seamless white background|zero human models|纯白底主图/i.test(targetPromptTxt);
    var charDir = isWhiteBgTarget ? "" : buildCharacterLockDirective(getCanvasCharacterLockSpec(), "image");

    var hasSpecial = entries.some(function (e) {
      return e.role.kind === "swatch" || e.role.kind === "prop" || e.role.kind === "scene" || e.role.kind === "angle" || e.role.kind === "combo" || e.role.kind === "character";
    });
    if (entries.length < 2 && !hasSpecial && !rmDir && !charDir) {
      return { orderedImages: orderedImages, roleHint: "", topDirective: "" };
    }

    var lines = ["[MULTI-IMAGE ROLE BINDING — STRICTLY FOLLOW REFERENCE IMAGE NUMBERS]"];
    var hasSwatch = false;
    var hasCombo = false;
    var hasAngle = false;
    var hasCharacter = false;
    var mainIdxs = [];
    var sceneIdxs = [];
    var propLabels = [];

    entries.forEach(function (e) {
      if (e.role.kind === "character") {
        hasCharacter = true;
        lines.push(
          "- Reference Image #" + e.idx + " (100% LOCKED HUMAN ACTOR IDENTITY & EXACT WARDROBE — RE-POSE NATURALLY FOR NEW SHOT): Any human person appearing in this photograph MUST be 100% THE EXACT SAME individual shown in Reference Image #" + e.idx + " — strictly preserving 100% identical facial features, ethnicity, age, hair color, hairstyle/ponytail, AND 100% IDENTICAL CLOTHING (exact same top cardigan/sweater/shirt/dress color, neckline, sleeve length, fabric, and exact same pants/skirt/dress/socks)! CRITICAL POSE FREEDOM: Copy ONLY her/his identity and exact clothes — FREELY RE-POSE her/his entire body, arms, and legs into the fresh natural posture described in this shot's prompt (e.g. sitting comfortably ON TOP of the sofa cushions or standing clearly beside it with physically solid, non-overlapping anatomy). NEVER copy-paste the old standing posture from Reference Image #" + e.idx + " and NEVER let limbs or clothing clip through the sofa! IGNORE any sofa or vacuum roll inside Reference Image #" + e.idx + " (hero furniture comes ONLY from Reference Image #1)!"
        );
      } else if (e.role.kind === "scene") {
        sceneIdxs.push(e.idx);
        var hasAnyCharLock = Boolean(charDir || entries.some(function (x) { return x.role.kind === "character"; }));
        lines.push(
          "- Reference Image #" + e.idx + " (ROOM ARCHITECTURE & LIGHTING BACKGROUND ONLY — ERASE ITS ORIGINAL SOFA/BED & ITS ACCENT PILLOWS" +
          (hasAnyCharLock ? " — AND ERASE ANY ORIGINAL HUMAN PERSON & THEIR CLOTHES" : "") +
          "): Adopt ONLY this room's walls, flooring, windows, camera angle, and daylight atmosphere. 100% DELETE AND REMOVE its original central sofa/bed AND any rectangular accent pillows on it, and put our Hero Product (Reference Image #1) at true 1:1 proportions in its place (also replacing any rugs/tables/lamps overridden by the Prop Replacement images below)." +
          (hasAnyCharLock
            ? " AND 100% DELETE, ERASE, AND IGNORE any human person, face, hairstyle, or clothing appearing inside Reference Image #" + e.idx + " (do NOT copy the original video creator or their outfit from Reference Image #" + e.idx + " — ONLY render our Locked Actor & Outfit!)."
            : "")
        );
      } else if (e.role.kind === "swatch") {
        hasSwatch = true;
        lines.push(
          "- Reference Image #" + e.idx + " (EXACT FABRIC & COLOR SWATCH OVERRIDE): Match 100% of this exact fabric color hue, brightness, saturation, and tactile weave texture on the Hero Product (Reference Image #1) upholstery. Do NOT alter the Hero Product's 3D silhouette, cushion proportions, or 1:1 square throw pillows."
        );
      } else if (e.role.kind === "combo") {
        hasCombo = true;
        lines.push(
          "- Reference Image #" + e.idx + " (FURNITURE COMBO PIECE — " + e.role.labelEn + "): Include THIS exact furniture piece ALONGSIDE all other uploaded sofa/combo pieces together in the SAME cohesive living room, strictly preserving its exact seat count, cushion divisions, armrest profile, authentic color, and realistic relative physical width compared to the other pieces (NEVER merge two sofas into one, NEVER omit any piece)."
        );
      } else if (e.role.kind === "angle") {
        hasAngle = true;
        lines.push(
          "- Reference Image #" + e.idx + " (MULTI-ANGLE 3D GEOMETRY REFERENCE — " + e.role.labelEn + "): Alternate camera angle of the EXACT SAME hero product; strictly preserve its true side/back/armrest geometry, seam lines, and proportions in the unified room."
        );
      } else if (e.role.kind === "prop") {
        var pl = resolvePropPlacement(e.role.placementKey, e.role.placementCustom);
        propLabels.push(e.role.labelEn + " -> " + pl.shortZh);
        lines.push(
          "- Reference Image #" + e.idx + " (SINGLE-INSTANCE PROP REPLACEMENT — " + e.role.labelEn + " | EXACT PLACEMENT LOCK: " + pl.en + "): Place or replace this item with the EXACT design, material, color, and proportions shown in Reference Image #" + e.idx + " ONLY ONCE at the exact specified location above! STRICTLY FORBIDDEN to duplicate/scatter extra copies onto other walls, tables, or corners, and STRICTLY FORBIDDEN to turn a tabletop/floor lamp or decor prop into ceiling pendant lights or chandeliers!"
        );
      } else {
        mainIdxs.push(e.idx);
        lines.push(
          "- Reference Image #" + e.idx + " (ABSOLUTE HERO PRODUCT 3D STRUCTURE & 1:1 PILLOW LOCK — HIGHEST PRIORITY): Sole and absolute source for the main sofa/bed/mattress 3D silhouette, exact width-to-height ratio, straight/curved frame geometry, backrest height, tufted/grid cushion segmentation, armrest curvature, stitching seams, and exact 1:1 square throw pillows."
        );
      }
    });

    var topParts = [];
    if (mainIdxs.length > 0 && sceneIdxs.length > 0 && !hasCombo) {
      topParts.push(
        "[ABSOLUTE #1 PRIORITY — MANDATORY HERO PRODUCT REPLACEMENT (NEVER KEEP SCENE'S ORIGINAL SOFA/BED!)]:\n" +
        "1. Reference Image #" + mainIdxs[0] + " is OUR HERO AMZSSA PRODUCT — its exact 3D silhouette, true width-to-height ratio, backrest height, cushion grid count, armrest curvature, and exact 1:1 square throw pillows MUST 100% replace the central furniture in the final photograph without horizontal stretching!\n" +
        "2. Reference Image #" + sceneIdxs[0] + " is ONLY for room walls, windows, architectural layout, and lighting mood — COMPLETELY DELETE AND ERASE the original competitor sofa/bed (and its rectangular pillows) inside Reference Image #" + sceneIdxs[0] + "! STRICTLY FORBIDDEN to keep Reference Image #" + sceneIdxs[0] + "'s original sofa shape and merely recolor it!"
      );
    }
    if (rmDir) {
      topParts.push(rmDir);
    }
    if (charDir) {
      topParts.unshift(charDir);
    }
    var topDirective = topParts.join("\n\n");

    lines.push(AMZSSA_ANATOMY_1TO1_LOCK);
    lines.push("CRITICAL FIDELITY RULES:");
    lines.push("- Preserve 100% of the Hero Product (Reference Image #1)'s authentic 3D structure, cushion grid count, armrest contour, and 1:1 square throw pillows (ZERO horizontal stretch).");
    if (hasCharacter) {
      lines.push("- STRICT SINGLE-ACTOR & ZERO-WARDROBE-CHANGE RULE: Keep the human actor's face, hairstyle, and ENTIRE outfit (top garment color/cut/sleeves + bottom pants/dress color) 100% PIXEL-IDENTICAL to the Character Cast Reference image — NEVER change clothes or swap actors!");
    }
    var productViewCount = entries.filter(function (e) { return e.role.kind === "main" || e.role.kind === "angle"; }).length;
    if (!hasCombo && productViewCount >= 2) {
      lines.push("- STRICT SINGLE-PRODUCT RULE (NOT A MULTI-PIECE SET): All Hero Product and Multi-Angle reference images depict DIFFERENT CAMERA VIEWS of the EXACT SAME SINGLE piece of furniture. Render ONLY ONE (1) single furniture unit in the entire photograph from ONE coherent camera viewpoint — STRICTLY FORBIDDEN to place two sofas, duplicate angles, inset views, or split-screen panels in one image!");
    }
    if (hasCombo) {
      lines.push("- Arrange ALL uploaded combo furniture pieces together naturally in ONE shared living room conversation grouping (matching ~17-inch seat height, authentic relative widths such as 1-seater armchair ~55% the width of a 2-seater loveseat and ~42% the width of a 3-seater sofa, grounded on one area rug with realistic floor shadows; NEVER merge pieces or drop any piece).");
    }
    if (hasAngle) {
      lines.push("- Fuse all multi-angle product references consistently so front, armrest sides, and backrest match the exact physical product with zero hallucinated extra tufts or legs.");
    }
    if (hasSwatch) {
      lines.push("- Re-upholster OUR Hero Product (Reference Image #1) STRICTLY in the exact color and weave texture of the fabric swatch image (zero color shift, zero silhouette change, zero pillow stretching).");
    }
    if (propLabels.length) {
      lines.push("- STRICT SINGLE-INSTANCE PROP PLACEMENT LAW: Integrate ALL " + propLabels.length + " uploaded decor prop images ONLY ONCE each at their exact specified location — NEVER duplicate a wall painting onto multiple walls, NEVER turn a table lamp into hanging ceiling lights, and keep realistic room scale and soft daylight contact shadows.");
    }
    if (rmDir) {
      lines.push(rmDir);
    }
    if (charDir) {
      lines.push(charDir);
    }
    lines.push("- Zero text, zero watermarks, zero distorted geometry.");

    return { orderedImages: orderedImages, roleHint: lines.join("\n"), topDirective: topDirective };
  }

  function formatAMZSSAImageRoles(refItems, allNodes, targetNode) {
    var prep = prepareCanvasImageRefs(refItems, allNodes, targetNode);
    return [prep.topDirective, prep.roleHint].filter(Boolean).join("\n\n");
  }

  function isVideoEndFrameCandidateNode(node, videoNode) {
    if (!node || node.type !== "image") return false;
    var vidId = (videoNode && videoNode.id) || "";
    var lockedEndId = String((videoNode && videoNode.metadata && videoNode.metadata.amzssaLockedEndNodeId) || "").trim();
    if (lockedEndId && node.id === lockedEndId) return true;
    if (vidId && node.metadata && node.metadata.amzssaEndSynthesizedFor === vidId) return true;
    if (node.metadata && (node.metadata.amzssaRole === "end-frame-scene" || node.metadata.amzssaEndSynthesized)) return true;
    if (node.id === "s3-last-frame" || String(node.id || "").indexOf("amzssa-end-") === 0) return true;
    var title = String(node.title || "");
    return /展开目标尾帧|同客厅展开尾帧|尾帧：|②\s*尾帧|last[\s-]*frame|end[\s-]*frame/i.test(title);
  }

  function isVideoAuxCharacterNode(node) {
    if (!node || node.type !== "image") return false;
    if (node.id === "vc-character-ref") return true;
    if (node.metadata && node.metadata.amzssaRole === "character-cast") return true;
    return /主角定妆|人物定妆|character[\s-]*cast/i.test(String(node.title || ""));
  }

  function prepareCanvasVideoRefs(refItems, allNodes, videoNode) {
    if (!Array.isArray(refItems) || refItems.length === 0) {
      var soloCharDir = buildCharacterLockDirective(getCanvasCharacterLockSpec(), "video");
      return { orderedImages: [], roleHint: "", topDirective: soloCharDir || "" };
    }
    var nodeMap = {};
    (Array.isArray(allNodes) ? allNodes : []).forEach(function (n) {
      if (n && n.id) nodeMap[n.id] = n;
    });
    var lockedEndId = String((videoNode && videoNode.metadata && videoNode.metadata.amzssaLockedEndNodeId) || "").trim();
    var vidMode = String((videoNode && videoNode.metadata && videoNode.metadata.videoMode) || "frames");

    var explicitEnds = [];
    var sceneFrames = [];
    var rawMothers = [];
    var auxChars = [];

    refItems.forEach(function (it, origIdx) {
      if (!it || !it.image) return;
      var nid = it.nodeId || it.id || "";
      var node = nid ? nodeMap[nid] : null;
      var rec = { item: it, node: node, origIdx: origIdx };
      if (isVideoEndFrameCandidateNode(node, videoNode)) {
        explicitEnds.push(rec);
      } else if (isVideoAuxCharacterNode(node)) {
        auxChars.push(rec);
      } else if (node && isRawMotherEndNode(node) && (!lockedEndId || node.id !== lockedEndId)) {
        rawMothers.push(rec);
      } else {
        sceneFrames.push(rec);
      }
    });

    // Prioritize exact lockedEndId first among explicit end frames
    explicitEnds.sort(function (a, b) {
      var aExact = a.node && lockedEndId && a.node.id === lockedEndId ? 0 : 1;
      var bExact = b.node && lockedEndId && b.node.id === lockedEndId ? 0 : 1;
      return aExact !== bExact ? aExact - bExact : a.origIdx - b.origIdx;
    });

    var startRec = sceneFrames[0] || rawMothers[0] || (explicitEnds.length > 1 ? explicitEnds[1] : null) || auxChars[0] || null;
    var endRec = null;
    if (explicitEnds.length > 0 && explicitEnds[0] !== startRec) {
      endRec = explicitEnds[0];
    } else if (sceneFrames.length >= 2 && sceneFrames[1] !== startRec) {
      endRec = sceneFrames[1];
    } else if (rawMothers.length > 0 && rawMothers[0] !== startRec) {
      endRec = rawMothers[0];
    }

    var ordered = [];
    if (vidMode === "frames" || !vidMode) {
      if (startRec && startRec.item && startRec.item.image) ordered.push(startRec.item.image);
      if (endRec && endRec.item && endRec.item.image) ordered.push(endRec.item.image);
    } else {
      if (startRec && startRec.item && startRec.item.image) ordered.push(startRec.item.image);
      if (endRec && endRec.item && endRec.item.image) ordered.push(endRec.item.image);
      refItems.forEach(function (it) {
        if (it && it.image && ordered.indexOf(it.image) === -1) ordered.push(it.image);
      });
    }

    var topParts = [];
    var charDir = buildCharacterLockDirective(getCanvasCharacterLockSpec(), "video");
    if (charDir) {
      topParts.push(charDir);
    } else if (auxChars.length > 0) {
      topParts.push(
        "[ABSOLUTE #1 CHARACTER & WARDROBE OVERRIDE] Keep the human actor's face, hair, and exact top/bottom outfit 100% identical from 0.0s through the final frame with ZERO clothing changes or face swaps."
      );
    }
    if (startRec && endRec) {
      topParts.push(
        "[STRICT START-TO-END FRAME CONTINUITY: Reference Frame #1 is the exact Start Frame and Reference Frame #2 is the exact target End Frame. Transition smoothly from Frame #1 to Frame #2 while strictly preserving the exact hero furniture silhouette/proportions of Frame #2 and keeping the human actor's face, hair, and exact clothing 100% consistent throughout every second!]"
      );
    }

    return {
      orderedImages: ordered,
      roleHint: "",
      topDirective: topParts.join(" "),
    };
  }

  window.__AMZSSA_PREPARE_CANVAS_IMAGE_REFS__ = prepareCanvasImageRefs;
  window.__AMZSSA_PREPARE_CANVAS_VIDEO_REFS__ = prepareCanvasVideoRefs;
  window.__AMZSSA_FORMAT_IMAGE_ROLES__ = formatAMZSSAImageRoles;

  // =========================================================================
  // 2C. v5.15 产品独立真实尺寸 & 产品开箱外箱比例锁定引擎（全站生图/视频自动生效）
  // =========================================================================
  function parseDimNum(v) {
    var n = Number(String(v == null ? "" : v).trim());
    return Number.isFinite(n) && n > 0 ? Math.round(n * 10) / 10 : 0;
  }

  function dimCmToIn(cm) {
    return cm > 0 ? Math.round((cm / 2.54) * 10) / 10 : 0;
  }

  function dimInToCm(inch) {
    return inch > 0 ? Math.round(inch * 2.54 * 10) / 10 : 0;
  }

  function getCurrentCanvasProjectId() {
    var path = (window.location && window.location.pathname) || "";
    var m = path.match(/^\/canvas\/([^/?#]+)/);
    return m ? decodeURIComponent(m[1]) : "";
  }

  function normalizeDimSpec(raw) {
    if (!raw || typeof raw !== "object") return null;
    var unit = raw.unit === "in" ? "in" : "cm";
    var l = parseDimNum(raw.l);
    var w = parseDimNum(raw.w);
    var h = parseDimNum(raw.h);
    var boxL = parseDimNum(raw.boxL);
    var boxW = parseDimNum(raw.boxW);
    var boxH = parseDimNum(raw.boxH);
    if (!(l > 0 && w > 0) && !(boxL > 0 && boxW > 0 && boxH > 0)) return null;
    var preset = AMZSSA_DIM_PRESETS.find(function (p) { return p.id === raw.presetId; }) || null;
    var lCm = unit === "in" ? dimInToCm(l) : l;
    var wCm = unit === "in" ? dimInToCm(w) : w;
    var hCm = unit === "in" ? dimInToCm(h) : h;
    var category = raw.category === "mattress" || (preset && preset.category === "mattress")
      ? "mattress"
      : raw.category === "sofa" || (preset && preset.category === "sofa")
      ? "sofa"
      : (hCm > 0 && hCm <= 45 && lCm >= 175 && wCm >= 85 ? "mattress" : "sofa");
    return {
      enabled: raw.enabled !== false,
      unit: unit,
      presetId: preset ? preset.id : "",
      label: String(raw.label || (preset ? preset.shortLabel : (category === "mattress" ? "自定义床垫" : "自定义沙发"))).trim(),
      category: category,
      l: l,
      w: w,
      h: h,
      boxL: boxL,
      boxW: boxW,
      boxH: boxH,
    };
  }

  function toCanonicalDims(spec) {
    var norm = normalizeDimSpec(spec);
    if (!norm) return null;
    var isIn = norm.unit === "in";
    var lCm = isIn ? dimInToCm(norm.l) : norm.l;
    var wCm = isIn ? dimInToCm(norm.w) : norm.w;
    var hCm = isIn ? dimInToCm(norm.h) : norm.h;
    var lIn = isIn ? norm.l : dimCmToIn(norm.l);
    var wIn = isIn ? norm.w : dimCmToIn(norm.w);
    var hIn = isIn ? norm.h : dimCmToIn(norm.h);
    var boxLCm = isIn ? dimInToCm(norm.boxL) : norm.boxL;
    var boxWCm = isIn ? dimInToCm(norm.boxW) : norm.boxW;
    var boxHCm = isIn ? dimInToCm(norm.boxH) : norm.boxH;
    var boxLIn = isIn ? norm.boxL : dimCmToIn(norm.boxL);
    var boxWIn = isIn ? norm.boxW : dimCmToIn(norm.boxW);
    var boxHIn = isIn ? norm.boxH : dimCmToIn(norm.boxH);
    var hasBox = boxLCm > 0 && boxWCm > 0 && boxHCm > 0;
    var hasProd = lCm > 0 && wCm > 0;
    var expRatio = 0;
    if (hasProd && hasBox) {
      var prodVol = lCm * wCm * Math.max(hCm || (norm.category === "mattress" ? 25 : 75), 12);
      var boxVol = boxLCm * boxWCm * boxHCm;
      if (boxVol > 0) expRatio = Math.max(1.2, Math.round((prodVol / boxVol) * 10) / 10);
    }
    return Object.assign({}, norm, {
      lCm: lCm, wCm: wCm, hCm: hCm,
      lIn: lIn, wIn: wIn, hIn: hIn,
      boxLCm: boxLCm, boxWCm: boxWCm, boxHCm: boxHCm,
      boxLIn: boxLIn, boxWIn: boxWIn, boxHIn: boxHIn,
      hasProd: hasProd, hasBox: hasBox, expRatio: expRatio,
    });
  }

  function loadCanvasDimMap() {
    try {
      var raw = localStorage.getItem(DIM_CANVAS_MAP_KEY);
      var parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }

  function getActiveDimSpec() {
    var cid = getCurrentCanvasProjectId();
    if (cid) {
      var map = loadCanvasDimMap();
      if (Object.prototype.hasOwnProperty.call(map, cid)) {
        var entry = map[cid];
        if (!entry || entry.disabled) return null;
        return normalizeDimSpec(entry);
      }
    }
    try {
      var raw = localStorage.getItem(DIM_GLOBAL_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || parsed.disabled || parsed.enabled === false) return null;
      return normalizeDimSpec(parsed);
    } catch {
      return null;
    }
  }

  function saveActiveDimSpec(rawSpec, targetCanvasId) {
    var norm = normalizeDimSpec(rawSpec);
    var cid = typeof targetCanvasId === "string" ? targetCanvasId : getCurrentCanvasProjectId();
    try {
      if (norm) {
        localStorage.setItem(DIM_GLOBAL_KEY, JSON.stringify(norm));
      } else {
        localStorage.removeItem(DIM_GLOBAL_KEY);
      }
      if (cid) {
        var map = loadCanvasDimMap();
        map[cid] = norm ? norm : { disabled: true };
        var keys = Object.keys(map);
        if (keys.length > 60) {
          keys.slice(0, keys.length - 60).forEach(function (k) { delete map[k]; });
        }
        localStorage.setItem(DIM_CANVAS_MAP_KEY, JSON.stringify(map));
      }
    } catch {}
    syncDimDockButton();
    return norm;
  }

  function formatDimSummaryZh(spec) {
    var c = toCanonicalDims(spec);
    if (!c) return "";
    var u = c.unit === "in" ? '"' : "cm";
    var prodStr = c.hasProd
      ? c.l + "×" + c.w + (c.h > 0 ? "×" + c.h : "") + u
      : "";
    var boxStr = c.hasBox ? " +箱" : "";
    return (c.label ? c.label + " " : "") + prodStr + boxStr;
  }

  function buildDimensionPreviewZh(spec) {
    var c = toCanonicalDims(spec);
    if (!c) return "未开启尺寸锁定（AI 将按默认经验比例生成）";
    var parts = [];
    if (c.hasProd) {
      parts.push(
        "成品真实尺寸：" + c.lCm + "×" + c.wCm + (c.hCm > 0 ? "×" + c.hCm : "") + " cm（" +
        c.lIn + '"×' + c.wIn + '"' + (c.hIn > 0 ? "×" + c.hIn + '"' : "") + "）"
      );
      if (c.category === "mattress") {
        var bedW = Math.min(c.lCm, c.wCm);
        var bedTier = bedW < 115 ? "单人窄床（1个枕头宽）" : bedW < 145 ? "美标 Full F码（2个标准枕头紧贴满宽）" : bedW < 173 ? "美标 Queen Q码（2个标准枕头+两侧微留白）" : "美标 King 大宽床（3个标准枕或2个King长枕）";
        var thickTier = c.hCm > 0 && c.hCm <= 13 ? "薄垫 Topper（严禁画成厚床垫）" : c.hCm > 0 ? c.hIn + "英寸厚床垫" : "标准厚度床垫";
        parts.push("AI 空间锚点：" + bedTier + " · " + thickTier);
      } else {
        var sofaTier = c.lCm <= 125 ? "单人沙发椅（约标准门宽1.1倍、占客厅地毯约28%，严禁拉宽成双/三人沙发）"
          : c.lCm <= 185 ? "紧凑双人位（占客厅地毯约48%，严禁放大成三人沙发）"
          : c.lCm <= 245 ? "标准三人位（客厅中心占比约60%，与标准茶几比例协调）"
          : "大尺寸 L型/组合沙发（宽体建筑占比）";
        parts.push("AI 空间锚点：" + sofaTier);
      }
    }
    if (c.hasBox) {
      parts.push(
        "📦 开箱比例锁定：产品包装箱 " + c.boxLCm + "×" + c.boxWCm + "×" + c.boxHCm + " cm" +
        (c.expRatio > 0 ? " → 真实膨胀倍率约 1:" + c.expRatio + "（固定机位焦距，严防开箱过程越胀越大形变）" : "")
      );
    }
    return "✅ " + parts.join(" ｜ ");
  }

  function cleanConflictingScaleTerms(promptStr) {
    var s = String(promptStr || "");
    s = s.replace(/\(\s*standard\s+\d{2,3}(?:\s*-\s*\d{2,3})?[\s-]?inch\s+sofa\s+scale[^)]*\)/gi, "(strictly obeying the locked real-world dimensions below)");
    s = s.replace(/\bLock\s+true\s+\d{2,3}[\s-]?inch\s+sofa\s+scale\b/gi, "Lock exact locked physical dimensions");
    s = s.replace(/\bstandard\s+\d{2,3}(?:\s*-\s*\d{2,3})?[\s-]?inch\s+sofa\s+scale(?:\s+relative\s+to\s+room)?\b/gi, "locked real-world furniture scale relative to the room");
    s = s.replace(/\(\s*1\/5\s+volume\b/gi, "(exact locked compressed shipping box ratio");
    return s;
  }

  function buildDimensionLockDirective(spec, kind, rawPromptContext) {
    var c = toCanonicalDims(spec);
    if (!c) return "";
    var ctx = String(rawPromptContext || "");
    var isVideo = kind === "video";
    var isPureWhiteBg =
      !isVideo &&
      /纯白底|白底主图|pure seamless white background \(#FFFFFF\)|#FFFFFF, RGB 255,255,255/i.test(ctx) &&
      !/产品包装箱|shipping box|unbox|对比|living room|bedroom|apartment/i.test(ctx);

    var prodMetric = c.hasProd
      ? c.lCm + "cm L × " + c.wCm + "cm W" + (c.hCm > 0 ? " × " + c.hCm + "cm H" : "") +
        " (" + c.lIn + '" × ' + c.wIn + '"' + (c.hIn > 0 ? " × " + c.hIn + '"' : "") + ")"
      : "";

    var ratioStr = "";
    if (c.hasProd && c.hCm > 0) {
      var base = Math.max(1, c.hCm);
      ratioStr = (c.lCm / base).toFixed(2) + ":" + (c.wCm / base).toFixed(2) + ":1";
    } else if (c.hasProd) {
      ratioStr = (c.lCm / Math.max(1, c.wCm)).toFixed(2) + ":1";
    }

    if (isPureWhiteBg && c.hasProd) {
      return (
        "[PHYSICAL SCALE LOCK] Exact real-world product dimensions: " + prodMetric +
        (ratioStr ? " (strict rigid 3D L:W:H proportion " + ratioStr + ")" : "") +
        ". Strictly preserve exact true silhouette proportions with zero horizontal stretching, widening, or vertical squashing."
      );
    }

    var chunks = ["[PHYSICAL SCALE LOCK]"];
    if (c.hasProd) {
      chunks.push(
        "Exact product dimensions: " + prodMetric +
        (ratioStr ? " (rigid 3D ratio " + ratioStr + ")" : "") + "."
      );
      if (c.category === "mattress") {
        var bedW = Math.min(c.lCm, c.wCm);
        var bedAnchor =
          bedW < 115
            ? "Compact single/Twin bed width (~38in), fitting only 1 standard pillow across the head with wide bedroom margins."
            : bedW < 145
            ? "US Full-size double bed (~54×75in), fitting 2 standard pillows tightly edge-to-edge across the width — do NOT oversize into a King bed."
            : bedW < 173
            ? "US Queen-size bed (~60×80in), fitting 2 Queen pillows with modest side margins and balanced nightstands."
            : "Wide nearly-square US King-size bed (~76×80in), wide enough for 3 standard pillows or 2 long King pillows.";
        var thickAnchor =
          c.hCm > 0 && c.hCm <= 13
            ? "Strictly SLIM " + c.hIn + "-inch (" + c.hCm + "cm) mattress topper profile resting atop a base bed — NEVER thicken into a 12-inch full mattress."
            : c.hCm > 0
            ? "Exact " + c.hIn + "-inch (" + c.hCm + "cm) mattress height/thickness relative to bed frame and bedside tables."
            : "";
        chunks.push(bedAnchor + (thickAnchor ? " " + thickAnchor : ""));
      } else {
        var sofaAnchor =
          c.lCm <= 125
            ? "Compact SINGLE-PERSON lounge chair (~" + c.lIn + "in wide, ~1.1x a standard 32in doorway, occupying only ~28% of a living room rug and narrower than a standard coffee table) — STRICTLY FORBIDDEN to widen or stretch into a 2-seater or 3-seater sofa."
            : c.lCm <= 185
            ? "Compact 2-seater loveseat (~" + c.lIn + "in wide, seating 2 adults, occupying ~45-50% of the rug width) — do NOT oversize into a long 3-seater."
            : c.lCm <= 245
            ? "Standard 3-seater sofa (~" + c.lIn + "in wide, seating 3 adults, balanced ~60% focal proportion against standard 48in coffee table and room walls)."
            : "Large wide sectional/L-shape sofa (~" + c.lIn + "in wide × " + c.wIn + "in deep) anchoring the full living room rug cleanly without shrinking.";
        var hAnchor =
          c.hCm > 0
            ? " Backrest height strictly " + c.hCm + "cm (" + c.hIn + "in, " +
              (c.hCm <= 72 ? "low-slung profile clearly below a standard 30in window sill/dining table" : c.hCm <= 84 ? "aligned near a standard 30in window sill/dining table and below standing adult waist" : "medium-tall backrest near adult waist height") +
              "), strictly maintaining accurate human & room architectural scale."
            : "";
        chunks.push(sofaAnchor + hAnchor);
      }
    }

    if (c.hasBox) {
      var maxBoxCm = Math.max(c.boxLCm, c.boxWCm, c.boxHCm);
      var maxBoxIn = Math.max(c.boxLIn, c.boxWIn, c.boxHIn);
      var boxMetric = c.boxLCm + "×" + c.boxWCm + "×" + c.boxHCm + "cm (" + c.boxLIn + '"×' + c.boxWIn + '"×' + c.boxHIn + '")';
      if (isVideo) {
        chunks.push(
          "UNBOXING & RIGID-SCALE VIDEO PHYSICS: Compressed shipping box/roll starts strictly at " + boxMetric +
          " (longest edge ~" + maxBoxCm + "cm/" + maxBoxIn + "in, compact hip/waist-height package easily carried by one adult)" +
          (c.expRatio > 0 ? " and decompresses accurately by ~" + c.expRatio + "x volume" : "") +
          ", stopping strictly at exact rigid product dimensions " + (prodMetric || "from reference") +
          " with constant camera focal length and room scale — zero ballooning, zero oversizing, zero shrinking or geometry warping."
        );
      } else {
        chunks.push(
          "COMPRESSED BOX SCALE: Packed shipping box/roll strictly " + boxMetric +
          " (longest edge ~" + maxBoxCm + "cm/" + maxBoxIn + "in, realistic hip-height apartment-friendly package" +
          (c.expRatio > 0 ? ", realistic 1:" + c.expRatio + " packed-to-expanded volume contrast" : "") +
          ") relative to the expanded product."
        );
      }
    } else if (isVideo) {
      chunks.push("Keep constant camera focal length and locked rigid furniture proportions throughout the entire clip — zero oversizing, shrinking, ballooning, or silhouette warping relative to room architecture and people.");
    }

    return chunks.join(" ");
  }

  function applyDimensionLockToPrompt(rawPrompt, kind) {
    var s = String(rawPrompt || "").trim();
    var spec = getActiveDimSpec();
    if (!spec) return s;
    if (/\[PHYSICAL SCALE LOCK\]/i.test(s)) return s;
    var cleaned = cleanConflictingScaleTerms(s);
    var dir = buildDimensionLockDirective(spec, kind || "image", cleaned);
    if (!dir) return cleaned;
    return cleaned ? cleaned + "\n\n" + dir : dir;
  }

  window.__AMZSSA_APPLY_DIM_TO_PROMPT__ = applyDimensionLockToPrompt;
  window.__AMZSSA_GET_ACTIVE_DIM_SPEC__ = getActiveDimSpec;
  window.__AMZSSA_SET_ACTIVE_DIM_SPEC__ = saveActiveDimSpec;

  function syncDimDockButton() {
    var btn = document.getElementById("amzssa-btn-dim-lock");
    if (!btn) return;
    var spec = getActiveDimSpec();
    var nextFull = "";
    var nextShort = "";
    var nextTitle = "";
    var shouldActive = Boolean(spec);
    if (spec) {
      var sum = formatDimSummaryZh(spec);
      nextFull = "已锁: " + (sum.length > 16 ? sum.slice(0, 16) + "…" : sum);
      nextShort = "已锁尺寸";
      nextTitle = buildDimensionPreviewZh(spec) + "\n（点击可修改或解除尺寸锁定）";
    } else {
      nextFull = "尺寸/开箱比例";
      nextShort = "尺寸";
      nextTitle = "独立输入产品真实长宽高与开箱产品包装箱尺寸，防止生图和开箱视频在场景里过大、过小或膨胀变形";
    }
    var fullEl = btn.querySelector(".amzssa-lbl-full");
    var shortEl = btn.querySelector(".amzssa-lbl-short");
    if (fullEl && shortEl) {
      if (fullEl.textContent !== nextFull) fullEl.textContent = nextFull;
      if (shortEl.textContent !== nextShort) shortEl.textContent = nextShort;
    } else if (btn.textContent !== nextFull) {
      btn.textContent = nextFull;
    }
    if (btn.title !== nextTitle) btn.title = nextTitle;
    if (shouldActive !== btn.classList.contains("amzssa-btn-dim-active")) {
      btn.classList.toggle("amzssa-btn-dim-active", shouldActive);
    }
  }

  function buildInlineDimWidgetHtml(prefix, opts) {
    var compact = Boolean(opts && opts.compact);
    var sofaBtns = AMZSSA_DIM_PRESETS.filter(function (p) { return p.category === "sofa"; })
      .map(function (p) {
        return '<button type="button" class="amzssa-dim-chip" data-dim-preset="' + p.id + '">' + p.label + "</button>";
      })
      .join("");
    var matBtns = AMZSSA_DIM_PRESETS.filter(function (p) { return p.category === "mattress"; })
      .map(function (p) {
        return '<button type="button" class="amzssa-dim-chip mattress" data-dim-preset="' + p.id + '">' + p.label + "</button>";
      })
      .join("");
    var boxBtns = AMZSSA_BOX_PRESETS.map(function (b) {
      return '<button type="button" class="amzssa-dim-chip" data-box-preset="' + b.id + '" style="font-size:12px;padding:3px 8px;">📦 ' + b.label + "</button>";
    }).join("");

    return (
      '<div class="amzssa-dim-box" id="' + prefix + '-dim-box">' +
      '  <div class="amzssa-dim-header">' +
      '    <span class="amzssa-dim-title" id="' + prefix + '-dim-title">📏 产品真实尺寸 & 开箱比例锁定（可选 · 防场景过大/过小与视频形变）</span>' +
      '    <div style="display:flex;align-items:center;gap:6px;">' +
      '      <div class="amzssa-dim-unit-toggle" id="' + prefix + '-dim-unit-wrap">' +
      '        <button type="button" class="amzssa-dim-unit-btn active" data-unit="cm">厘米 cm</button>' +
      '        <button type="button" class="amzssa-dim-unit-btn" data-unit="in">英寸 inch</button>' +
      "      </div>" +
      '      <button type="button" class="amzssa-mini-clear" id="' + prefix + '-dim-clear" style="display:none;">× 解除锁定</button>' +
      "    </div>" +
      "  </div>" +
      '  <div class="amzssa-dim-presets" id="' + prefix + '-dim-presets">' +
      sofaBtns +
      '<span style="width:1px;background:rgba(168,162,158,.28);margin:2px 2px;"></span>' +
      matBtns +
      "  </div>" +
      '  <div class="amzssa-dim-grid">' +
      '    <div class="amzssa-dim-num-field"><label id="' + prefix + '-lbl-l">成品长 L (cm)</label><input type="number" step="0.5" min="0" id="' + prefix + '-dim-l" placeholder="如 215 或 203" /></div>' +
      '    <div class="amzssa-dim-num-field"><label id="' + prefix + '-lbl-w">成品宽/深 W (cm)</label><input type="number" step="0.5" min="0" id="' + prefix + '-dim-w" placeholder="如 96 或 152" /></div>' +
      '    <div class="amzssa-dim-num-field"><label id="' + prefix + '-lbl-h">成品高/厚 H (cm)</label><input type="number" step="0.5" min="0" id="' + prefix + '-dim-h" placeholder="如 78 或 25" /></div>' +
      "  </div>" +
      '  <div class="amzssa-dim-subbar">' +
      '    <span style="font-size:12px;font-weight:700;opacity:.86;">📦 产品开箱外箱 / 真空卷尺寸（做开箱视频/箱体对比时选填）：</span>' +
      '    <div style="display:flex;flex-wrap:wrap;gap:5px;">' + boxBtns + "</div>" +
      "  </div>" +
      '  <div class="amzssa-dim-grid" style="margin-top:6px;">' +
      '    <div class="amzssa-dim-num-field"><label id="' + prefix + '-lbl-bl">箱长 (cm)</label><input type="number" step="0.5" min="0" id="' + prefix + '-dim-bl" placeholder="选填 如 38" /></div>' +
      '    <div class="amzssa-dim-num-field"><label id="' + prefix + '-lbl-bw">箱宽 (cm)</label><input type="number" step="0.5" min="0" id="' + prefix + '-dim-bw" placeholder="选填 如 38" /></div>' +
      '    <div class="amzssa-dim-num-field"><label id="' + prefix + '-lbl-bh">箱高 (cm)</label><input type="number" step="0.5" min="0" id="' + prefix + '-dim-bh" placeholder="选填 如 105" /></div>' +
      "  </div>" +
      '  <div class="amzssa-dim-preview-tip" id="' + prefix + '-dim-preview" style="display:none;"></div>' +
      (compact ? "" : "") +
      "</div>"
    );
  }

  function wireInlineDimWidget(container, prefix, opts) {
    var autoPersist = !(opts && opts.autoPersist === false);
    var boxEl = container.querySelector("#" + prefix + "-dim-box");
    var titleEl = container.querySelector("#" + prefix + "-dim-title");
    var clearBtn = container.querySelector("#" + prefix + "-dim-clear");
    var previewEl = container.querySelector("#" + prefix + "-dim-preview");
    var inL = container.querySelector("#" + prefix + "-dim-l");
    var inW = container.querySelector("#" + prefix + "-dim-w");
    var inH = container.querySelector("#" + prefix + "-dim-h");
    var inBL = container.querySelector("#" + prefix + "-dim-bl");
    var inBW = container.querySelector("#" + prefix + "-dim-bw");
    var inBH = container.querySelector("#" + prefix + "-dim-bh");
    var unitBtns = container.querySelectorAll("#" + prefix + "-dim-unit-wrap .amzssa-dim-unit-btn");
    var presetBtns = container.querySelectorAll("#" + prefix + "-dim-presets .amzssa-dim-chip");
    var boxPresetBtns = container.querySelectorAll("#" + prefix + "-dim-box [data-box-preset]");

    var state = {
      unit: "cm",
      presetId: "",
      category: "sofa",
      label: "",
    };

    function updateUnitLabels() {
      var uTxt = state.unit === "in" ? "inch" : "cm";
      var setL = function (id, txt) { var el = container.querySelector("#" + prefix + "-" + id); if (el) el.textContent = txt; };
      setL("lbl-l", "成品长 L (" + uTxt + ")");
      setL("lbl-w", "成品宽/深 W (" + uTxt + ")");
      setL("lbl-h", "成品高/厚 H (" + uTxt + ")");
      setL("lbl-bl", "箱长 (" + uTxt + ")");
      setL("lbl-bw", "箱宽 (" + uTxt + ")");
      setL("lbl-bh", "箱高 (" + uTxt + ")");
      unitBtns.forEach(function (b) {
        b.classList.toggle("active", b.getAttribute("data-unit") === state.unit);
      });
    }

    function readSpec() {
      return normalizeDimSpec({
        enabled: true,
        unit: state.unit,
        presetId: state.presetId,
        category: state.category,
        label: state.label,
        l: inL.value,
        w: inW.value,
        h: inH.value,
        boxL: inBL.value,
        boxW: inBW.value,
        boxH: inBH.value,
      });
    }

    function renderUi(shouldPersist) {
      updateUnitLabels();
      var spec = readSpec();
      var active = Boolean(spec);
      if (boxEl) boxEl.classList.toggle("locked", active);
      if (clearBtn) clearBtn.style.display = active ? "inline-flex" : "none";
      if (titleEl) {
        titleEl.textContent = active
          ? "📏 已锁定真实尺寸：" + formatDimSummaryZh(spec) + "（生图与视频自动按物理比例防形变）"
          : "📏 产品真实尺寸 & 开箱比例锁定（可选 · 防场景过大/过小与视频形变）";
      }
      if (previewEl) {
        if (active) {
          previewEl.style.display = "block";
          previewEl.textContent = buildDimensionPreviewZh(spec);
        } else {
          previewEl.style.display = "none";
          previewEl.textContent = "";
        }
      }
      presetBtns.forEach(function (b) {
        b.classList.toggle("active", Boolean(state.presetId && b.getAttribute("data-dim-preset") === state.presetId));
      });
      if (shouldPersist && autoPersist) {
        saveActiveDimSpec(spec);
      }
      if (opts && typeof opts.onChange === "function") {
        opts.onChange(spec);
      }
      return spec;
    }

    function loadSpecIntoInputs(spec) {
      if (!spec) {
        state.presetId = "";
        state.label = "";
        state.category = "sofa";
        inL.value = "";
        inW.value = "";
        inH.value = "";
        inBL.value = "";
        inBW.value = "";
        inBH.value = "";
      } else {
        state.unit = spec.unit === "in" ? "in" : "cm";
        state.presetId = spec.presetId || "";
        state.category = spec.category || "sofa";
        state.label = spec.label || "";
        inL.value = spec.l > 0 ? String(spec.l) : "";
        inW.value = spec.w > 0 ? String(spec.w) : "";
        inH.value = spec.h > 0 ? String(spec.h) : "";
        inBL.value = spec.boxL > 0 ? String(spec.boxL) : "";
        inBW.value = spec.boxW > 0 ? String(spec.boxW) : "";
        inBH.value = spec.boxH > 0 ? String(spec.boxH) : "";
      }
      renderUi(false);
    }

    unitBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var nextUnit = btn.getAttribute("data-unit") === "in" ? "in" : "cm";
        if (nextUnit === state.unit) return;
        var conv = nextUnit === "in" ? dimCmToIn : dimInToCm;
        var preset = state.presetId ? AMZSSA_DIM_PRESETS.find(function (p) { return p.id === state.presetId; }) : null;
        if (preset) {
          var arr = nextUnit === "in" ? preset.inch : preset.cm;
          inL.value = String(arr[0]);
          inW.value = String(arr[1]);
          inH.value = String(arr[2]);
        } else {
          [inL, inW, inH].forEach(function (inp) {
            var n = parseDimNum(inp.value);
            inp.value = n > 0 ? String(conv(n)) : "";
          });
        }
        [inBL, inBW, inBH].forEach(function (inp) {
          var n = parseDimNum(inp.value);
          inp.value = n > 0 ? String(conv(n)) : "";
        });
        state.unit = nextUnit;
        renderUi(true);
      });
    });

    presetBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var pid = btn.getAttribute("data-dim-preset");
        var preset = AMZSSA_DIM_PRESETS.find(function (p) { return p.id === pid; });
        if (!preset) return;
        var arr = state.unit === "in" ? preset.inch : preset.cm;
        state.presetId = preset.id;
        state.category = preset.category;
        state.label = preset.shortLabel;
        inL.value = String(arr[0]);
        inW.value = String(arr[1]);
        inH.value = String(arr[2]);
        renderUi(true);
      });
    });

    boxPresetBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var bid = btn.getAttribute("data-box-preset");
        var bp = AMZSSA_BOX_PRESETS.find(function (b) { return b.id === bid; });
        if (!bp) return;
        var arr = state.unit === "in" ? bp.inch : bp.cm;
        inBL.value = String(arr[0]);
        inBW.value = String(arr[1]);
        inBH.value = String(arr[2]);
        renderUi(true);
      });
    });

    [inL, inW, inH].forEach(function (inp) {
      inp.addEventListener("input", function () {
        state.presetId = "";
        var lv = parseDimNum(inL.value);
        var wv = parseDimNum(inW.value);
        var hv = parseDimNum(inH.value);
        var lCm = state.unit === "in" ? dimInToCm(lv) : lv;
        var wCm = state.unit === "in" ? dimInToCm(wv) : wv;
        var hCm = state.unit === "in" ? dimInToCm(hv) : hv;
        if (hCm > 45) {
          state.category = "sofa";
          state.label = "自定义沙发尺寸";
        } else if (hCm > 0 && hCm <= 45 && lCm >= 170 && wCm >= 80) {
          state.category = "mattress";
          state.label = "自定义床垫";
        } else if (state.category !== "mattress") {
          state.category = "sofa";
          state.label = "自定义尺寸";
        } else {
          state.label = "自定义床垫";
        }
        renderUi(true);
      });
    });

    [inBL, inBW, inBH].forEach(function (inp) {
      inp.addEventListener("input", function () {
        renderUi(true);
      });
    });

    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        loadSpecIntoInputs(null);
        if (autoPersist) saveActiveDimSpec(null);
        if (opts && typeof opts.onChange === "function") opts.onChange(null);
      });
    }

    loadSpecIntoInputs(getActiveDimSpec());

    return {
      getSpec: readSpec,
      setSpec: function (spec) {
        loadSpecIntoInputs(spec);
        if (autoPersist) saveActiveDimSpec(readSpec());
        if (opts && typeof opts.onChange === "function") opts.onChange(readSpec());
      },
      getLabel: function () { return formatDimSummaryZh(readSpec()); },
      getDirective: function (kind, ctx) { return buildDimensionLockDirective(readSpec(), kind || "image", ctx || ""); },
      clear: function () {
        loadSpecIntoInputs(null);
        if (autoPersist) saveActiveDimSpec(null);
      },
    };
  }

  function openDimensionLockModal() {
    closeActiveModals();
    var backdrop = document.createElement("div");
    backdrop.className = "amzssa-modal-backdrop";
    backdrop.id = "amzssa-active-modal";

    var cid = getCurrentCanvasProjectId();
    var scopeHint = cid
      ? "当前设置将绑定到本画布（并同步记为默认 SKU 尺寸），本画布内所有场景图、开箱对比图和 Google Flow 视频均自动锁死物理比例、杜绝过大/过小与膨胀变形！"
      : "当前设置将自动应用于「快速生图」、「视频创作」、「套模板出图」及「爆款视频复刻」，同一 SKU 填一次全流程自动记住！";

    backdrop.innerHTML =
      '<div class="amzssa-modal-card">' +
      '  <div class="amzssa-modal-header">' +
      '    <div class="amzssa-modal-title">📏 独立产品真实尺寸 & 📦 开箱膨胀比例锁定</div>' +
      '    <button type="button" class="amzssa-close-btn" id="amzssa-m-close">×</button>' +
      "  </div>" +
      '  <div style="font-size:12.5px;opacity:.8;line-height:1.6;margin-bottom:8px;">' +
      scopeHint +
      "<br/>床垫快捷档内置 <b>Full (F) / Queen (Q) / King</b> 三档，其他尺码或薄垫 Topper 直接手输下方长宽高即可；系统会自动把数字翻译成 AI 能看懂的房间门框、地毯、枕头与人体身高参照锚点！" +
      "  </div>" +
      buildInlineDimWidgetHtml("amzssa-mdim", { compact: false }) +
      '  <div class="amzssa-action-row">' +
      '    <button type="button" class="amzssa-action-btn" id="amzssa-mdim-disable">× 解除尺寸锁定</button>' +
      '    <button type="button" class="amzssa-action-btn primary" id="amzssa-mdim-save">✅ 保存并锁定比例</button>' +
      "  </div>" +
      "</div>";

    document.body.appendChild(backdrop);
    var dimCtrl = wireInlineDimWidget(backdrop, "amzssa-mdim", { autoPersist: false });

    function close() { backdrop.remove(); }
    backdrop.querySelector("#amzssa-m-close").addEventListener("click", close);
    backdrop.addEventListener("click", function (e) { if (e.target === backdrop) close(); });
    backdrop.querySelector("#amzssa-mdim-disable").addEventListener("click", function () {
      saveActiveDimSpec(null);
      close();
      showToast("已解除当前产品尺寸锁定");
    });
    backdrop.querySelector("#amzssa-mdim-save").addEventListener("click", function () {
      var spec = dimCtrl.getSpec();
      if (!spec) {
        saveActiveDimSpec(null);
        close();
        showToast("未填写尺寸，已保持自由比例模式");
        return;
      }
      saveActiveDimSpec(spec);
      close();
      showToast("✅ 已锁定尺寸【" + formatDimSummaryZh(spec) + "】！生图与视频将严格按此物理比例生成。", 5200);
    });
  }

  function buildMultiCustomizeHtml(prefix) {
    var optionsHtml = AMZSSA_PROP_PRESETS.map(function (p) {
      return '<option value="' + p.key + '">' + p.zh + " (" + p.en + ")</option>";
    }).join("");
    return (
      '<div class="amzssa-multi-box" id="' + prefix + '-multi-box">' +
      '  <div class="amzssa-multi-title">🎨 高定选配（可选）：支持批量传多张面料色卡一次出全套同场景颜色变体 + 多图替换床头柜/挂画等软装</div>' +
      '  <div class="amzssa-multi-grid">' +
      '    <div class="amzssa-swatch-card" id="' + prefix + '-swatch-drop">' +
      '      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;width:100%;flex-wrap:wrap;">' +
      '        <span class="amzssa-drop-badge" style="margin:0;">🎨 面料 / 颜色色卡图（支持批量多张）</span>' +
      '        <div style="display:flex;align-items:center;gap:6px;">' +
      '          <span style="font-size:12px;opacity:.72;" id="' + prefix + '-swatch-count">已添加 0 色</span>' +
      '          <button type="button" class="amzssa-mini-clear" id="' + prefix + '-swatch-clear" style="display:none;">× 清空</button>' +
      "        </div>" +
      "      </div>" +
      '      <div style="font-size:12px;opacity:.75;margin-top:4px;" id="' + prefix + '-swatch-hint">传 1 张精准锁单色；<b>批量传 2~8 张色卡</b>可一次性输出【同一客厅、不同面料颜色】全套变体图！</div>' +
      '      <div style="display:flex;gap:6px;width:100%;margin-top:6px;align-items:center;">' +
      '        <div id="' + prefix + '-swatch-paste-host" style="flex:1;min-width:0;"></div>' +
      '        <button type="button" class="amzssa-action-btn" id="' + prefix + '-swatch-add" style="padding:5px 9px;font-size:12px;white-space:nowrap;">＋ 批量选色卡</button>' +
      "      </div>" +
      '      <input type="file" id="' + prefix + '-swatch-file" accept="image/*" multiple style="display:none" />' +
      '      <div class="amzssa-swatch-chips" id="' + prefix + '-swatch-chips"></div>' +
      '      <div class="amzssa-swatch-batch-tip" id="' + prefix + '-swatch-batch-tip" style="display:none;"></div>' +
      "    </div>" +
      '    <div class="amzssa-prop-card" id="' + prefix + '-prop-card">' +
      '      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">' +
      '        <span class="amzssa-drop-badge" style="margin:0;">🖼️ 替换软装图（最多 12 张 · 共支持 14 图）</span>' +
      '        <span style="font-size:12px;opacity:.68;" id="' + prefix + '-prop-count">已添加 0 张</span>' +
      "      </div>" +
      '      <div class="amzssa-prop-controls">' +
      '        <select id="' + prefix + '-prop-cat" class="amzssa-select" style="padding:5px 8px;font-size:12px;">' + optionsHtml + "</select>" +
      '        <input id="' + prefix + '-prop-custom" class="amzssa-input" style="display:none;padding:5px 8px;font-size:12px;" placeholder="输入要替换的物品（如：落地镜/边柜）" />' +
      '        <button type="button" class="amzssa-action-btn" id="' + prefix + '-prop-add" style="padding:5px 10px;font-size:12px;white-space:nowrap;">＋ 选本地图</button>' +
      '        <input type="file" id="' + prefix + '-prop-file" accept="image/*" multiple style="display:none" />' +
      "      </div>" +
      '      <div id="' + prefix + '-prop-paste-host" style="width:100%;margin-top:6px;"></div>' +
      '      <div class="amzssa-prop-chips" id="' + prefix + '-prop-chips"></div>' +
      "    </div>" +
      "  </div>" +
      "</div>"
    );
  }

  function wireMultiCustomizeSection(backdrop, prefix, opts) {
    var state = { swatchDataUrl: "", swatches: [], propItems: [] };
    var swDrop = backdrop.querySelector("#" + prefix + "-swatch-drop");
    var swFile = backdrop.querySelector("#" + prefix + "-swatch-file");
    var swAddBtn = backdrop.querySelector("#" + prefix + "-swatch-add");
    var swChips = backdrop.querySelector("#" + prefix + "-swatch-chips");
    var swCount = backdrop.querySelector("#" + prefix + "-swatch-count");
    var swHint = backdrop.querySelector("#" + prefix + "-swatch-hint");
    var swClear = backdrop.querySelector("#" + prefix + "-swatch-clear");
    var swBatchTip = backdrop.querySelector("#" + prefix + "-swatch-batch-tip");

    var propCat = backdrop.querySelector("#" + prefix + "-prop-cat");
    var propCustom = backdrop.querySelector("#" + prefix + "-prop-custom");
    var propAddBtn = backdrop.querySelector("#" + prefix + "-prop-add");
    var propFile = backdrop.querySelector("#" + prefix + "-prop-file");
    var propChips = backdrop.querySelector("#" + prefix + "-prop-chips");
    var propCount = backdrop.querySelector("#" + prefix + "-prop-count");

    function notifyChange() {
      state.swatchDataUrl = state.swatches.length ? state.swatches[0].dataUrl : "";
      if (opts && typeof opts.onChange === "function") opts.onChange(state);
    }

    function renderSwatches() {
      state.swatchDataUrl = state.swatches.length ? state.swatches[0].dataUrl : "";
      if (swCount) swCount.textContent = "已添加 " + state.swatches.length + " 色";
      if (swClear) swClear.style.display = state.swatches.length ? "inline-flex" : "none";
      if (swHint) {
        swHint.innerHTML =
          state.swatches.length === 0
            ? "传 1 张精准锁单色；<b>批量传 2~8 张色卡</b>可一次性输出【同一客厅、不同面料颜色】全套变体图！"
            : state.swatches.length === 1
              ? "✅ 已锁 1 张色卡图（可继续粘贴/选图叠加第 2、3…色，变身批量多色出图！）"
              : "✅ 已加载 <b>" + state.swatches.length + " 个颜色变体色卡</b>（最多支持 8 色，可修改下方颜色标签名）";
      }
      if (swBatchTip) {
        if (state.swatches.length >= 2) {
          swBatchTip.style.display = "block";
          swBatchTip.textContent =
            "🔥 已进入【多色卡同场景批量变体模式】：点下方生成按钮将自动锁死同一客厅构图与光影，一次性批量输出 " +
            state.swatches.length +
            " 张不同颜色的沙发场景图！";
        } else {
          swBatchTip.style.display = "none";
        }
      }
      if (swChips) {
        swChips.innerHTML = "";
        state.swatches.forEach(function (sw, idx) {
          var chip = document.createElement("div");
          chip.className = "amzssa-swatch-chip";
          chip.innerHTML =
            '<img src="' + sw.dataUrl + '" alt="swatch" />' +
            '<input type="text" class="amzssa-swatch-label-in" value="' +
            String(sw.label || ("颜色" + (idx + 1))).replace(/"/g, "&quot;") +
            '" title="可编辑颜色名称（用于下载命名）" />' +
            '<button type="button" title="移除此色卡">×</button>';
          chip.querySelector("input").addEventListener("input", function (ev) {
            sw.label = (ev.target.value || "").trim() || ("颜色" + (idx + 1));
          });
          chip.querySelector("input").addEventListener("click", function (ev) { ev.stopPropagation(); });
          chip.querySelector("button").addEventListener("click", function (ev) {
            ev.stopPropagation();
            state.swatches.splice(idx, 1);
            renderSwatches();
          });
          swChips.appendChild(chip);
        });
      }
      notifyChange();
    }

    function addSwatchItem(dataUrl, rawName) {
      if (!dataUrl) return;
      if (state.swatches.length >= 8) {
        showToast("单次最多批量上传 8 张面料色卡（已达上限）");
        return;
      }
      var cleanLabel = String(rawName || "")
        .replace(/\.[^.]+$/, "")
        .replace(/^amzssa[-_]?/i, "")
        .trim();
      if (!cleanLabel || /剪贴板|粘贴|网页图片/i.test(cleanLabel)) {
        cleanLabel = "颜色" + (state.swatches.length + 1);
      }
      state.swatches.push({
        id: "sw-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 5),
        dataUrl: dataUrl,
        label: cleanLabel.slice(0, 18),
      });
      renderSwatches();
    }

    if (swDrop && swFile) {
      swDrop.addEventListener("click", function (e) {
        if (e.target === swClear || (e.target && e.target.closest && e.target.closest(".amzssa-paste-bar, button, input"))) return;
        swFile.click();
      });
      if (swAddBtn) {
        swAddBtn.addEventListener("click", function (e) {
          e.stopPropagation();
          swFile.click();
        });
      }
      var swPasteHost = backdrop.querySelector("#" + prefix + "-swatch-paste-host");
      if (swPasteHost) {
        swPasteHost.appendChild(createPasteBarElement({
          compact: true,
          placeholder: "📋 连续 Ctrl+V 或右键粘贴多张色卡图/链接",
          onImage: function (dUrl, name) { addSwatchItem(dUrl, name); },
        }));
      }
      swDrop.addEventListener("dragover", function (e) { e.preventDefault(); });
      swDrop.addEventListener("drop", async function (e) {
        e.preventDefault();
        var files = Array.from((e.dataTransfer && e.dataTransfer.files) || []);
        for (var i = 0; i < files.length; i++) {
          if (state.swatches.length >= 8) break;
          if (files[i] && files[i].type && files[i].type.indexOf("image/") === 0) {
            addSwatchItem(await fileToDataUrl(files[i]), files[i].name);
          }
        }
      });
      swFile.addEventListener("change", async function (e) {
        var files = Array.from((e.target && e.target.files) || []);
        for (var i = 0; i < files.length; i++) {
          if (state.swatches.length >= 8) break;
          if (files[i] && files[i].type && files[i].type.indexOf("image/") === 0) {
            addSwatchItem(await fileToDataUrl(files[i]), files[i].name);
          }
        }
        swFile.value = "";
      });
      swClear.addEventListener("click", function (e) {
        e.stopPropagation();
        state.swatches = [];
        renderSwatches();
      });
    }

    function addPropDataUrl(dUrl) {
      if (!dUrl) return;
      if (state.propItems.length >= 12) {
        showToast("单次最多添加 12 张替换软装图（搭配主产品与面料色卡共满配 14 张）");
        return;
      }
      var preset = AMZSSA_PROP_PRESETS.find(function (p) { return p.key === propCat.value; }) || AMZSSA_PROP_PRESETS[0];
      var customTxt = (propCustom && propCustom.value || "").trim();
      var zh = propCat.value === "custom" && customTxt ? customTxt : preset.zh;
      var en = propCat.value === "custom" && customTxt ? customTxt : preset.en;
      state.propItems.push({ categoryZh: zh, categoryEn: en, dataUrl: dUrl });
      renderPropChips();
    }

    var propPasteHost = backdrop.querySelector("#" + prefix + "-prop-paste-host");
    if (propPasteHost) {
      propPasteHost.appendChild(createPasteBarElement({
        compact: true,
        placeholder: "📋 免下载：选好类别后 Ctrl+V 或右键粘贴软装图/链接",
        onImage: function (dUrl) { addPropDataUrl(dUrl); },
      }));
    }

    function renderPropChips() {
      if (!propChips || !propCount) return;
      propCount.textContent = "已添加 " + state.propItems.length + " 张";
      propChips.innerHTML = "";
      state.propItems.forEach(function (item, idx) {
        var chip = document.createElement("div");
        chip.className = "amzssa-prop-chip";
        chip.innerHTML =
          '<img src="' + item.dataUrl + '" alt="prop" />' +
          '<span>' + item.categoryZh.replace(/</g, "&lt;") + "</span>" +
          '<button type="button" title="移除">×</button>';
        chip.querySelector("button").addEventListener("click", function () {
          state.propItems.splice(idx, 1);
          renderPropChips();
        });
        propChips.appendChild(chip);
      });
      notifyChange();
    }

    if (propCat && propCustom) {
      propCat.addEventListener("change", function () {
        propCustom.style.display = propCat.value === "custom" ? "block" : "none";
      });
    }
    if (propAddBtn && propFile) {
      propAddBtn.addEventListener("click", function () {
        if (state.propItems.length >= 12) {
          showToast("单次最多添加 12 张替换软装图（搭配主产品与面料色卡共满配 14 张）");
          return;
        }
        propFile.click();
      });
      propFile.addEventListener("change", async function (e) {
        var files = Array.from((e.target && e.target.files) || []);
        var preset = AMZSSA_PROP_PRESETS.find(function (p) { return p.key === propCat.value; }) || AMZSSA_PROP_PRESETS[0];
        var customTxt = (propCustom && propCustom.value || "").trim();
        var zh = propCat.value === "custom" && customTxt ? customTxt : preset.zh;
        var en = propCat.value === "custom" && customTxt ? customTxt : preset.en;
        for (var i = 0; i < files.length; i++) {
          if (state.propItems.length >= 12) break;
          if (!files[i].type || files[i].type.indexOf("image/") !== 0) continue;
          var dUrl = await fileToDataUrl(files[i]);
          state.propItems.push({ categoryZh: zh, categoryEn: en, dataUrl: dUrl });
        }
        propFile.value = "";
        renderPropChips();
      });
    }

    state.addSwatch = addSwatchItem;
    return state;
  }

  // =========================================================================
  // 2C. 批量多色卡【100% 锁同一场景 · 一次出全套不同面料颜色变体图】执行引擎（v5.19 · ISSUE-REF）
  // =========================================================================
  function openBatchSwatchRunnerModal(opts) {
    var basePrompt = String((opts && opts.basePrompt) || "").trim();
    var ownSofaDataUrl = (opts && opts.ownSofaDataUrl) || "";
    var compSceneDataUrl = (opts && opts.compSceneDataUrl) || "";
    var swatches = Array.isArray(opts && opts.swatches) ? opts.swatches.filter(function (s) { return s && s.dataUrl; }) : [];
    var propItems = Array.isArray(opts && opts.propItems) ? opts.propItems.filter(function (p) { return p && p.dataUrl; }) : [];
    var aspectRatio = String((opts && opts.aspectRatio) || "4:3").trim();
    var titleLabel = String((opts && opts.titleLabel) || "同场景多色变体套图").trim();

    if (!ownSofaDataUrl) {
      showToast("⚠️ 批量出多色变体图需要先上传【自家产品母图】锁轮廓！", 4800);
      return;
    }
    if (swatches.length < 2) {
      showToast("⚠️ 请至少上传 2 张面料色卡图以启动多色变体批量生成", 4500);
      return;
    }

    closeActiveModals();
    var backdrop = document.createElement("div");
    backdrop.className = "amzssa-modal-backdrop";
    backdrop.id = "amzssa-active-modal";

    function escB(s) {
      return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    var isOnCanvas = Boolean(window.__AMZSSA_ACTIVE_CANVAS__);
    var items = swatches.map(function (sw, idx) {
      return {
        idx: idx,
        label: sw.label || ("颜色" + (idx + 1)),
        swatchUrl: sw.dataUrl,
        status: "pending", // pending | running | done | error
        resultUrl: "",
        provider: "",
        error: "",
      };
    });
    var masterSceneUrl = "";
    var aborted = false;

    backdrop.innerHTML =
      '<div class="amzssa-modal-card wide">' +
      '  <div class="amzssa-modal-header">' +
      '    <div class="amzssa-modal-title">🎨 同场景多色变体批量出图（' + escB(titleLabel) + " · 共 " + items.length + " 色 · " + escB(aspectRatio) + "）</div>" +
      '    <button type="button" class="amzssa-close-btn" id="amzssa-m-close">×</button>' +
      "  </div>" +
      '  <div class="amzssa-info-card" id="amzssa-bv-progress" style="margin-bottom:12px;">' +
      "    ⏳ 第 1 阶段：正在生成第 1 色锚定主客厅场景（完成后第 2~" + items.length + " 色将 100% 锁死同一客厅构图、光影与软装，仅精准替换沙发面料颜色）..." +
      "  </div>" +
      '  <div class="amzssa-batch-var-grid" id="amzssa-bv-grid"></div>' +
      '  <div class="amzssa-action-row" style="margin-top:12px;">' +
      '    <button type="button" class="amzssa-action-btn" id="amzssa-bv-dl-all" disabled>⬇️ 一键下载全部已完成变体图</button>' +
      (isOnCanvas ? '    <button type="button" class="amzssa-action-btn accent" id="amzssa-bv-to-canvas" disabled>📌 一键全部铺入当前无限画布</button>' : "") +
      '    <button type="button" class="amzssa-action-btn primary" id="amzssa-bv-save-assets" disabled>✅ 全部存入「我的资产」</button>' +
      '    <button type="button" class="amzssa-action-btn" id="amzssa-bv-close">关闭</button>' +
      "  </div>" +
      "</div>";

    document.body.appendChild(backdrop);

    var progEl = backdrop.querySelector("#amzssa-bv-progress");
    var gridEl = backdrop.querySelector("#amzssa-bv-grid");
    var dlAllBtn = backdrop.querySelector("#amzssa-bv-dl-all");
    var toCanvasBtn = backdrop.querySelector("#amzssa-bv-to-canvas");
    var saveAssetsBtn = backdrop.querySelector("#amzssa-bv-save-assets");

    function closeBv() {
      aborted = true;
      backdrop.remove();
    }
    backdrop.querySelector("#amzssa-m-close").addEventListener("click", closeBv);
    backdrop.querySelector("#amzssa-bv-close").addEventListener("click", closeBv);

    function renderGrid() {
      var doneCount = items.filter(function (x) { return x.status === "done" && x.resultUrl; }).length;
      var failCount = items.filter(function (x) { return x.status === "error"; }).length;
      var runningCount = items.filter(function (x) { return x.status === "running"; }).length;
      if (dlAllBtn) dlAllBtn.disabled = doneCount === 0;
      if (toCanvasBtn) toCanvasBtn.disabled = doneCount === 0;
      if (saveAssetsBtn) saveAssetsBtn.disabled = doneCount === 0;
      if (progEl) {
        if (doneCount + failCount === items.length && runningCount === 0) {
          progEl.innerHTML =
            "✅ 批量生成完成：成功 <b>" + doneCount + " / " + items.length + "</b> 色" +
            (failCount ? "（失败 " + failCount + " 色，可点单张「🔄 重出」补齐）" : "（全部锁定同一场景构图，可直接打包下载或铺入画布！）");
        } else if (!masterSceneUrl) {
          progEl.innerHTML = "⏳ <b>第 1/" + items.length + " 色</b>（主客厅场景锚定中）… 出图后将锁死此房间构图批量换色！";
        } else {
          progEl.innerHTML =
            "🎨 主场景已锁死！正在按同一客厅批量换色：已完成 <b>" + doneCount + " / " + items.length + "</b> 色（进行中 " + runningCount + " 色）…";
        }
      }
      gridEl.innerHTML = "";
      items.forEach(function (it) {
        var card = document.createElement("div");
        card.className = "amzssa-batch-var-card";
        var bodyHtml = "";
        if (it.status === "done" && it.resultUrl) {
          bodyHtml = '<img class="amzssa-bv-img" src="' + escB(it.resultUrl) + '" alt="variant" />';
        } else if (it.status === "running") {
          bodyHtml = '<div class="amzssa-bv-placeholder">⏳ 生成中…<br/><small>' + (it.idx === 0 ? "锚定主客厅场景" : "锁同场景精准换色") + "</small></div>";
        } else if (it.status === "error") {
          bodyHtml = '<div class="amzssa-bv-placeholder err">❌ 生成失败<br/><small>' + escB(it.error.slice(0, 80)) + "</small></div>";
        } else {
          bodyHtml = '<div class="amzssa-bv-placeholder">🕒 排队等待主场景锚定…</div>';
        }
        card.innerHTML =
          bodyHtml +
          '<div class="amzssa-bv-meta">' +
          '  <div style="display:flex;align-items:center;gap:6px;min-width:0;">' +
          '    <img src="' + escB(it.swatchUrl) + '" class="amzssa-bv-sw" />' +
          '    <span class="amzssa-bv-name">#' + (it.idx + 1) + " " + escB(it.label) + "</span>" +
          "  </div>" +
          '  <div style="display:flex;gap:5px;flex-shrink:0;">' +
          '    <button type="button" class="amzssa-action-btn" data-act="retry" style="padding:3px 7px;font-size:12px;"' + (it.status === "running" ? " disabled" : "") + ">🔄 重出</button>" +
          (it.resultUrl ? '    <button type="button" class="amzssa-action-btn primary" data-act="dl" style="padding:3px 7px;font-size:12px;">⬇️</button>' : "") +
          "  </div>" +
          "</div>";
        var retryBtn = card.querySelector('[data-act="retry"]');
        if (retryBtn) {
          retryBtn.addEventListener("click", function () { runSingleItem(it); });
        }
        var dlBtn = card.querySelector('[data-act="dl"]');
        if (dlBtn) {
          dlBtn.addEventListener("click", function () {
            var safeLbl = it.label.replace(/[^\w\u4e00-\u9fa5-]+/g, "_");
            triggerDataUrlDownload(it.resultUrl, "卖家互助团同场景变体_" + (it.idx + 1) + "_" + safeLbl + ".png");
          });
        }
        gridEl.appendChild(card);
      });
    }

    async function runSingleItem(it) {
      if (aborted) return null;
      it.status = "running";
      it.error = "";
      renderGrid();
      try {
        var res;
        var dimDir = buildDimensionLockDirective(getActiveDimSpec(), "image", "");
        if (it.idx === 0 || !masterSceneUrl) {
          var refImgs = [ownSofaDataUrl, it.swatchUrl];
          var roleLines = [
            "- Reference Image #1 (HERO PRODUCT 3D STRUCTURE): Sole and absolute source for the main sofa/bed/mattress 3D silhouette, cushion segmentation, armrests, stitching seams, and proportions.",
            "- Reference Image #2 (EXACT FABRIC & COLOR SWATCH OVERRIDE): Apply 100% of this exact fabric hue, brightness, saturation, and tactile weave texture onto the hero furniture upholstery WITHOUT altering its 3D silhouette.",
          ];
          if (compSceneDataUrl) {
            refImgs.push(compSceneDataUrl);
            roleLines.push(
              "- Reference Image #" + refImgs.length + " (TARGET ROOM SCENE & LIGHTING LAYOUT): Follow this room's interior style, daylight direction, and composition while replacing its original sofa completely with our Hero Product."
            );
          }
          propItems.slice(0, 6).forEach(function (prop) {
            refImgs.push(prop.dataUrl);
            roleLines.push(
              "- Reference Image #" + refImgs.length + " (PROP REPLACEMENT — " + prop.categoryEn + "): Replace the corresponding " + prop.categoryEn + " with this exact item."
            );
          });
          var p1 =
            (basePrompt || "Photorealistic luxury modern American sunlit living room showcasing the exact modern upholstered sofa from Reference Image #1.") +
            "\n\n[MULTI-IMAGE ROLE BINDING — STRICTLY FOLLOW REFERENCE IMAGE NUMBERS]\n" +
            roleLines.join("\n") +
            "\nCRITICAL RULES: Single unified full-frame photograph, ZERO text, ZERO watermarks." +
            (dimDir ? "\n\n" + dimDir : "");
          res = await callUnifiedImageGenerate({
            prompt: p1,
            images: refImgs,
            aspectRatio: aspectRatio,
            imageSize: "1K",
          });
          if (it.idx === 0) masterSceneUrl = res.dataUrl;
        } else {
          var pVariant =
            "Photorealistic commercial furniture color-variant photograph. Keep 100% PIXEL-IDENTICAL room architecture, background walls, floor, area rug, coffee table, lighting fixtures, wall art, plants, window daylight direction, shadows, camera angle, focal length, and exact hero sofa placement/3D geometry from Reference Image #1 — ONLY re-upholster the hero sofa into the EXACT target fabric color and tactile weave texture from Reference Image #3!\n\n" +
            "[MULTI-IMAGE ROLE BINDING — STRICTLY FOLLOW REFERENCE IMAGE NUMBERS]\n" +
            "- Reference Image #1 (100% LOCKED MASTER ROOM SCENE & CAMERA): Preserve EVERY background detail, room prop, camera crop, lighting mood, and hero sofa 3D pose identically with ZERO room drift.\n" +
            "- Reference Image #2 (HERO SOFA 3D STRUCTURE LOCK): Strictly preserve the exact sofa silhouette, armrest shape, cushion divisions, and seam tailoring.\n" +
            "- Reference Image #3 (TARGET UPHOLSTERY FABRIC & COLOR SWATCH — " + it.label + "): Replace ONLY the hero sofa's upholstery color, brightness, saturation, and fabric weave texture to 100% match this exact swatch (with realistic folds, creases, and room lighting falloff).\n" +
            "CRITICAL RULES: Single unified full-frame photograph (" + aspectRatio + "), ZERO background changes, ZERO sofa shape changes, ZERO text, ZERO watermarks.";
          res = await callUnifiedImageGenerate({
            prompt: pVariant,
            images: [masterSceneUrl, ownSofaDataUrl, it.swatchUrl],
            aspectRatio: aspectRatio,
            imageSize: "1K",
          });
        }
        if (aborted) return null;
        it.status = "done";
        it.resultUrl = res.dataUrl;
        it.provider = res.provider || "";
        renderGrid();
        return res;
      } catch (err) {
        if (aborted) return null;
        it.status = "error";
        it.error = translateErrorMessage(err && err.message ? err.message : String(err));
        renderGrid();
        return null;
      }
    }

    dlAllBtn.addEventListener("click", function () {
      var ready = items.filter(function (x) { return x.status === "done" && x.resultUrl; });
      ready.forEach(function (it, i) {
        setTimeout(function () {
          var safeLbl = it.label.replace(/[^\w\u4e00-\u9fa5-]+/g, "_");
          triggerDataUrlDownload(it.resultUrl, "卖家互助团同场景变体_" + (it.idx + 1) + "_" + safeLbl + ".png");
        }, i * 320);
      });
      showToast("⬇️ 已触发批量下载 " + ready.length + " 张同场景变体图！", 4200);
    });

    if (toCanvasBtn) {
      toCanvasBtn.addEventListener("click", async function () {
        var ready = items.filter(function (x) { return x.status === "done" && x.resultUrl; });
        if (!ready.length) return;
        toCanvasBtn.disabled = true;
        var ctrl = window.__AMZSSA_ACTIVE_CANVAS__;
        var nodes = (ctrl && ctrl.getNodes && ctrl.getNodes()) || [];
        var maxR = 80;
        nodes.forEach(function (n) {
          var r = ((n.position && n.position.x) || 0) + (n.width || 320);
          if (r > maxR) maxR = r;
        });
        for (var i = 0; i < ready.length; i++) {
          var col = i % 2;
          var row = Math.floor(i / 2);
          await insertImageIntoCurrentCanvas(
            ready[i].resultUrl,
            "🎨 同场景变体 #" + (ready[i].idx + 1) + "：" + ready[i].label,
            "color-variant",
            { x: maxR + 80 + col * 380, y: 40 + row * 280 }
          );
        }
        showToast("📌 已将 " + ready.length + " 张同场景变体图整齐铺入当前画布右侧！", 5200);
        toCanvasBtn.disabled = false;
      });
    }

    saveAssetsBtn.addEventListener("click", async function () {
      var ready = items.filter(function (x) { return x.status === "done" && x.resultUrl; });
      if (!ready.length || typeof window.__AMZSSA_SAVE_IMAGE_ASSET__ !== "function") {
        showToast("请使用「一键下载全部」保存图片");
        return;
      }
      saveAssetsBtn.disabled = true;
      for (var i = 0; i < ready.length; i++) {
        var f = dataUrlToFile(ready[i].resultUrl, "amzssa-variant-" + (ready[i].idx + 1));
        if (f) await window.__AMZSSA_SAVE_IMAGE_ASSET__(f).catch(function () {});
      }
      showToast("✅ 已将 " + ready.length + " 张同场景颜色变体全部保存到「我的资产」！", 4800);
      saveAssetsBtn.disabled = false;
    });

    renderGrid();

    // Start 2-stage pipeline automatically
    (async function runAll() {
      var firstRes = await runSingleItem(items[0]);
      if (aborted) return;
      var remaining = items.slice(1);
      // If Stage 1 used Flow (single-threaded queue), run sequentially; if AMZSSA, run concurrency=2 for speed
      var concurrency = firstRes && firstRes.provider === "amzssa" ? 2 : 1;
      var cursor = 0;
      async function worker() {
        while (cursor < remaining.length && !aborted) {
          var nextItem = remaining[cursor++];
          await runSingleItem(nextItem);
        }
      }
      var workers = [];
      for (var w = 0; w < concurrency; w++) workers.push(worker());
      await Promise.all(workers);
    })();
  }

  function openCanvasSwatchBatchModal() {
    var ctrl = window.__AMZSSA_ACTIVE_CANVAS__;
    if (!ctrl || typeof ctrl.getNodes !== "function") {
      addCanvasRoleImageNode("fabric-swatch", "🎨 面料/颜色色卡图（精准锁色锁纹理）");
      return;
    }
    closeActiveModals();
    var nodes = ctrl.getNodes() || [];
    var conns = ctrl.getConnections() || [];
    var incomingMap = {};
    conns.forEach(function (c) { incomingMap[c.toNodeId] = true; });
    var mainProdNode =
      nodes.find(function (n) { return n && n.type === "image" && n.metadata && n.metadata.content && (n.id === "vc-mother-sofa" || n.id === "s1-src-photo" || n.metadata.amzssaRole === "main-product"); }) ||
      nodes.find(function (n) { return n && n.type === "image" && !incomingMap[n.id] && n.metadata && n.metadata.content; }) ||
      null;
    var sceneNode =
      nodes.find(function (n) { return n && n.type === "image" && n.metadata && n.metadata.content && (n.id === "vc-custom-scene" || n.metadata.amzssaRole === "comp-scene"); }) ||
      null;

    var swatches = [];
    var backdrop = document.createElement("div");
    backdrop.className = "amzssa-modal-backdrop";
    backdrop.id = "amzssa-active-modal";
    backdrop.innerHTML =
      '<div class="amzssa-modal-card">' +
      '  <div class="amzssa-modal-header">' +
      '    <div class="amzssa-modal-title">🎨 面料色卡锁色 / 批量多色同场景变体出图</div>' +
      '    <button type="button" class="amzssa-close-btn" id="amzssa-m-close">×</button>' +
      "  </div>" +
      '  <div style="font-size:12.5px;opacity:.82;line-height:1.6;margin-bottom:10px;">' +
      "    支持上传或免下载连续粘贴 <b>1～8 张面料色卡</b>：传 1 张直接上画布锁色；<b>批量传 2~8 张色卡</b>可直接一次性输出<b>同一客厅、不同面料颜色</b>的全套沙发变体场景图！" +
      "  </div>" +
      '  <div class="amzssa-dropzone active-paste" id="amzssa-csb-drop" style="padding:12px;margin-bottom:10px;">' +
      '    <div style="display:flex;justify-content:space-between;width:100%;align-items:center;margin-bottom:6px;">' +
      '      <span class="amzssa-drop-badge" style="margin:0;">🎨 批量面料色卡（1~8 色）</span>' +
      '      <span style="font-size:12px;opacity:.75;" id="amzssa-csb-count">已添加 0 色</span>' +
      "    </div>" +
      '    <div id="amzssa-csb-paste-host" style="width:100%;margin-bottom:6px;"></div>' +
      '    <button type="button" class="amzssa-inline-pick-btn" id="amzssa-csb-pick">📁 批量选择电脑色卡图（可多选）</button>' +
      '    <input type="file" id="amzssa-csb-file" accept="image/*" multiple style="display:none" />' +
      '    <div class="amzssa-swatch-chips" id="amzssa-csb-chips" style="width:100%;margin-top:8px;"></div>' +
      "  </div>" +
      '  <div class="amzssa-form-grid" style="margin-bottom:10px;">' +
      '    <div class="amzssa-field">' +
      "      <label>批量出图画幅比例</label>" +
      '      <select id="amzssa-csb-ratio" class="amzssa-select">' +
      '        <option value="4:3">4:3（美式客厅 / Wayfair 场景）</option>' +
      '        <option value="1:1">1:1（Amazon / Walmart 主图变体）</option>' +
      '        <option value="16:9">16:9（独立站首屏宽幅）</option>' +
      '        <option value="3:4">3:4（小红书 / Pinterest 竖图）</option>' +
      '        <option value="9:16">9:16（TikTok / Reels 竖屏）</option>' +
      "      </select>" +
      "    </div>" +
      '    <div class="amzssa-field">' +
      "      <label>场景说明（可选，留空自动沿用画布场景/美式现代客厅）</label>" +
      '      <input id="amzssa-csb-note" class="amzssa-input" placeholder="如：阳光充足的 West Elm 落地窗客厅，浅橡木地板" />' +
      "    </div>" +
      "  </div>" +
      '  <div class="amzssa-action-row">' +
      '    <button type="button" class="amzssa-action-btn" id="amzssa-csb-empty-node">＋ 仅建空色卡节点到画布</button>' +
      '    <button type="button" class="amzssa-action-btn primary" id="amzssa-csb-run">🎨 添加到画布 / 批量出全套变体图</button>' +
      "  </div>" +
      "</div>";

    document.body.appendChild(backdrop);
    var fileIn = backdrop.querySelector("#amzssa-csb-file");
    var chipsEl = backdrop.querySelector("#amzssa-csb-chips");
    var countEl = backdrop.querySelector("#amzssa-csb-count");
    var runBtn = backdrop.querySelector("#amzssa-csb-run");

    function cleanupCsb() {
      window.removeEventListener("paste", onPasteCsb);
      backdrop.remove();
    }
    backdrop.querySelector("#amzssa-m-close").addEventListener("click", cleanupCsb);
    backdrop.addEventListener("click", function (e) { if (e.target === backdrop) cleanupCsb(); });

    function renderCsb() {
      countEl.textContent = "已添加 " + swatches.length + " 色";
      runBtn.textContent =
        swatches.length >= 2
          ? "🔥 立即批量生成 " + swatches.length + " 色同场景变体图"
          : swatches.length === 1
            ? "✅ 装入画布色卡节点并自动连线"
            : "🎨 请先添加色卡图（或点左侧建空节点）";
      chipsEl.innerHTML = "";
      swatches.forEach(function (sw, idx) {
        var chip = document.createElement("div");
        chip.className = "amzssa-swatch-chip";
        chip.innerHTML =
          '<img src="' + sw.dataUrl + '" />' +
          '<input type="text" class="amzssa-swatch-label-in" value="' + String(sw.label).replace(/"/g, "&quot;") + '" />' +
          '<button type="button">×</button>';
        chip.querySelector("input").addEventListener("input", function (ev) { sw.label = ev.target.value.trim() || ("颜色" + (idx + 1)); });
        chip.querySelector("input").addEventListener("click", function (ev) { ev.stopPropagation(); });
        chip.querySelector("button").addEventListener("click", function (ev) {
          ev.stopPropagation();
          swatches.splice(idx, 1);
          renderCsb();
        });
        chipsEl.appendChild(chip);
      });
    }

    function addSw(dUrl, name) {
      if (!dUrl) return;
      if (swatches.length >= 8) { showToast("最多支持 8 色"); return; }
      var lbl = String(name || "").replace(/\.[^.]+$/, "").trim();
      if (!lbl || /剪贴板|粘贴|网页图片/i.test(lbl)) lbl = "颜色" + (swatches.length + 1);
      swatches.push({ dataUrl: dUrl, label: lbl.slice(0, 18) });
      renderCsb();
    }

    backdrop.querySelector("#amzssa-csb-paste-host").appendChild(createPasteBarElement({
      compact: true,
      placeholder: "📋 连续 Ctrl+V 或右键粘贴多张色卡图/链接",
      onImage: function (dUrl, name) { addSw(dUrl, name); },
    }));
    backdrop.querySelector("#amzssa-csb-pick").addEventListener("click", function (e) { e.stopPropagation(); fileIn.click(); });
    fileIn.addEventListener("change", async function (e) {
      var files = Array.from((e.target && e.target.files) || []);
      for (var i = 0; i < files.length && swatches.length < 8; i++) {
        if (files[i] && files[i].type && files[i].type.indexOf("image/") === 0) addSw(await fileToDataUrl(files[i]), files[i].name);
      }
      fileIn.value = "";
    });

    async function onPasteCsb(e) {
      if (!document.getElementById("amzssa-active-modal")) { window.removeEventListener("paste", onPasteCsb); return; }
      if (e.target && e.target.closest && e.target.closest(".amzssa-paste-bar")) return;
      if (isTextEditingElement(e.target)) return;
      try {
        var r = await extractImageFromClipboardData(e.clipboardData);
        if (r && r.dataUrl) { e.preventDefault(); addSw(r.dataUrl, r.sourceName); }
      } catch (_) {}
    }
    window.addEventListener("paste", onPasteCsb);

    backdrop.querySelector("#amzssa-csb-empty-node").addEventListener("click", function () {
      cleanupCsb();
      addCanvasRoleImageNode("fabric-swatch", "🎨 面料/颜色色卡图（精准锁色锁纹理）");
    });

    runBtn.addEventListener("click", async function () {
      if (!swatches.length) {
        cleanupCsb();
        addCanvasRoleImageNode("fabric-swatch", "🎨 面料/颜色色卡图（精准锁色锁纹理）");
        return;
      }
      if (swatches.length === 1) {
        cleanupCsb();
        var nid = addCanvasRoleImageNode("fabric-swatch", "🎨 面料色卡：" + swatches[0].label);
        if (nid) {
          var f = dataUrlToFile(swatches[0].dataUrl, "amzssa-swatch-1");
          if (f) await uploadFileIntoCanvasNode(nid, f);
        }
        return;
      }
      var prodUrl = (mainProdNode && mainProdNode.metadata && mainProdNode.metadata.content) || lastOperatorProductDataUrl || "";
      if (!prodUrl) {
        showToast("⚠️ 请先在当前画布左侧【产品原图/母图】节点里放好自家沙发图，再批量生成多色变体！", 5200);
        return;
      }
      var ratio = backdrop.querySelector("#amzssa-csb-ratio").value || "4:3";
      var note = (backdrop.querySelector("#amzssa-csb-note").value || "").trim();
      cleanupCsb();
      openBatchSwatchRunnerModal({
        titleLabel: "画布多色变体",
        basePrompt:
          "Photorealistic premium American modern sunlit living room photograph showcasing the exact AMZSSA sofa from Reference Image #1, strictly preserving its exact 3D silhouette and proportions." +
          (note ? " Additional scene direction: " + note : ""),
        ownSofaDataUrl: prodUrl,
        compSceneDataUrl: (sceneNode && sceneNode.metadata && sceneNode.metadata.content) || "",
        swatches: swatches,
        propItems: [],
        aspectRatio: ratio,
      });
    });

    renderCsb();
  }

  // =========================================================================
  // 2D. 🖼️ 多款沙发组合宣传海报工作室（v5.19 · ISSUE-REF）
  // =========================================================================
  function openMultiSofaPosterModal() {
    closeActiveModals();
    var sofas = [];
    var generatedPosterUrl = "";
    var aiDetectedSceneEn = "";

    var backdrop = document.createElement("div");
    backdrop.className = "amzssa-modal-backdrop";
    backdrop.id = "amzssa-active-modal";

    function escP(s) {
      return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    var isOnCanvas = Boolean(window.__AMZSSA_ACTIVE_CANVAS__);

    backdrop.innerHTML =
      '<div class="amzssa-modal-card wide">' +
      '  <div class="amzssa-modal-header">' +
      '    <div class="amzssa-modal-title">🖼️ 多款沙发组合宣传海报（自动抠图保留原样 · 跨境电商风格适配）</div>' +
      '    <button type="button" class="amzssa-close-btn" id="amzssa-m-close">×</button>' +
      "  </div>" +
      '  <div style="font-size:12.5px;opacity:.82;line-height:1.6;margin-bottom:10px;">' +
      "    上传 <b>2～6 张不同款式沙发实拍图</b>（展厅/白底/实拍皆可），系统自动抠图去除杂乱背景并 <b>100% 保留每款沙发原貌</b>，智能组合排版成跨境电商风格宣传海报；支持手填标题卖点或点击 AI 一键分析生成！" +
      "  </div>" +
      '  <div class="amzssa-dropzone active-paste" id="amzssa-mp-drop" style="padding:12px;margin-bottom:10px;">' +
      '    <div style="display:flex;justify-content:space-between;width:100%;align-items:center;margin-bottom:6px;flex-wrap:wrap;gap:6px;">' +
      '      <span class="amzssa-drop-badge" style="margin:0;">🛋️ 上传多款沙发实拍图（推荐 2～6 款 · 自动抠图保留原样）</span>' +
      '      <span style="font-size:12px;opacity:.75;" id="amzssa-mp-count">已添加 0 款沙发</span>' +
      "    </div>" +
      '    <div style="display:flex;gap:8px;width:100%;align-items:center;flex-wrap:wrap;">' +
      '      <div id="amzssa-mp-paste-host" style="flex:1;min-width:240px;"></div>' +
      '      <button type="button" class="amzssa-inline-pick-btn" id="amzssa-mp-pick" style="margin:0;">📁 批量选沙发图（可多选）</button>' +
      "    </div>" +
      '    <input type="file" id="amzssa-mp-file" accept="image/*" multiple style="display:none" />' +
      '    <div class="amzssa-mp-sofa-grid" id="amzssa-mp-grid"></div>' +
      "  </div>" +
      '  <div class="amzssa-form-grid" style="margin-bottom:10px;">' +
      '    <div class="amzssa-field">' +
      "      <label>跨境电商海报风格定位</label>" +
      '      <select id="amzssa-mp-style" class="amzssa-select">' +
      '        <option value="auto">✨ 智能适配（根据所传沙发款式自动匹配欧美高转化海报风格）</option>' +
      '        <option value="living_room_combo">🏡 纯净实景客厅组合（单人+双人/三人自然同框 · 零文字实拍）</option>' +
      '        <option value="westelm_editorial">West Elm 现代美式通透大平层品牌合集海报</option>' +
      '        <option value="castlery_warm">Castlery 暖奢侘寂系列组合横幅（Amazon 品牌旗舰店 / DTC）</option>' +
      '        <option value="clean_cutout_grid">高转化自动抠图净底分栏陈列海报（分区清晰展示每款原貌）</option>' +
      '        <option value="wayfair_promo">Wayfair / 跨境大促主视觉海报（精品展厅错落陈列+促销质感）</option>' +
      "      </select>" +
      "    </div>" +
      '    <div class="amzssa-field">' +
      "      <label>海报画幅比例</label>" +
      '      <select id="amzssa-mp-ratio" class="amzssa-select">' +
      '        <option value="16:9">16:9（独立站首屏 Hero / Amazon 品牌旗舰店横幅，推荐）</option>' +
      '        <option value="4:3">4:3（Wayfair / Amazon A+ 组合展示海报）</option>' +
      '        <option value="1:1">1:1（社媒 Feed / 电商方形合集主图）</option>' +
      '        <option value="3:4">3:4（Pinterest / 小红书竖版宣传海报）</option>' +
      '        <option value="9:16">9:16（TikTok / Instagram Stories 全屏竖版海报）</option>' +
      "      </select>" +
      "    </div>" +
      "  </div>" +
      '  <div class="amzssa-mp-copy-box">' +
      '    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
      '      <div style="font-size:12.5px;font-weight:700;color:var(--amzssa-text-amber);">✍️ 海报标题与核心卖点（可手填，也可点右侧 AI 根据沙发自动生成）</div>' +
      '      <button type="button" class="amzssa-action-btn accent" id="amzssa-mp-ai-copy" style="padding:5px 12px;font-size:12px;">🤖 AI 识别沙发特点 · 自动生成英文标题+卖点</button>' +
      "    </div>" +
      '    <div class="amzssa-form-grid" style="margin-bottom:6px;">' +
      '      <div class="amzssa-field" style="margin-bottom:0;">' +
      "        <label>海报主标题（留空则生成纯净无字组合海报底图）</label>" +
      '        <input id="amzssa-mp-headline" class="amzssa-input" placeholder="如：Effortless Comfort, Delivered in a Box（可写英文或中文）" />' +
      "      </div>" +
      '      <div class="amzssa-field" style="margin-bottom:0;">' +
      "        <label>核心卖点标签（2~4 条，逗号分隔）</label>" +
      '        <input id="amzssa-mp-points" class="amzssa-input" placeholder="如：Vacuum-Packed Product Unboxing & Lifestyle, 30D High-Resilience Foam, Zero Assembly" />' +
      "      </div>" +
      "    </div>" +
      '    <div id="amzssa-mp-style-note" style="font-size:12px;color:var(--amzssa-text-emerald);display:none;margin-top:4px;"></div>' +
      "  </div>" +
      '  <div class="amzssa-action-row" style="margin-top:10px;">' +
      '    <button type="button" class="amzssa-action-btn primary" id="amzssa-mp-generate">⚡ 一键自动抠图融合 · 生成多款沙发组合宣传海报</button>' +
      "  </div>" +
      '  <div id="amzssa-mp-result-wrap" style="display:none;margin-top:12px;">' +
      '    <div id="amzssa-mp-result-status" style="font-size:12px;margin-bottom:8px;opacity:.85;"></div>' +
      '    <img id="amzssa-mp-result-img" style="width:100%;max-height:420px;object-fit:contain;border-radius:12px;border:1px solid rgba(245,158,11,.35);background:#111;display:none;" />' +
      '    <div class="amzssa-action-row" id="amzssa-mp-result-actions" style="display:none;margin-top:10px;">' +
      '      <button type="button" class="amzssa-action-btn primary" id="amzssa-mp-dl">⬇️ 下载高清组合海报</button>' +
      (isOnCanvas ? '      <button type="button" class="amzssa-action-btn accent" id="amzssa-mp-to-canvas">📌 插入当前无限画布</button>' : "") +
      '      <button type="button" class="amzssa-action-btn" id="amzssa-mp-to-studio">🚀 送入快速生图台微调</button>' +
      '      <button type="button" class="amzssa-action-btn" id="amzssa-mp-save-asset">✅ 存入「我的资产」</button>' +
      "    </div>" +
      "  </div>" +
      "</div>";

    document.body.appendChild(backdrop);

    var fileIn = backdrop.querySelector("#amzssa-mp-file");
    var gridEl = backdrop.querySelector("#amzssa-mp-grid");
    var countEl = backdrop.querySelector("#amzssa-mp-count");
    var styleSel = backdrop.querySelector("#amzssa-mp-style");
    var ratioSel = backdrop.querySelector("#amzssa-mp-ratio");
    var headlineIn = backdrop.querySelector("#amzssa-mp-headline");
    var pointsIn = backdrop.querySelector("#amzssa-mp-points");
    var aiCopyBtn = backdrop.querySelector("#amzssa-mp-ai-copy");
    var styleNote = backdrop.querySelector("#amzssa-mp-style-note");
    var genBtn = backdrop.querySelector("#amzssa-mp-generate");
    var resWrap = backdrop.querySelector("#amzssa-mp-result-wrap");
    var resStatus = backdrop.querySelector("#amzssa-mp-result-status");
    var resImg = backdrop.querySelector("#amzssa-mp-result-img");
    var resActions = backdrop.querySelector("#amzssa-mp-result-actions");

    function cleanupMp() {
      window.removeEventListener("paste", onPasteMp);
      backdrop.remove();
    }
    backdrop.querySelector("#amzssa-m-close").addEventListener("click", cleanupMp);
    backdrop.addEventListener("click", function (e) { if (e.target === backdrop) cleanupMp(); });

    function renderSofas() {
      countEl.textContent = "已添加 " + sofas.length + " 款沙发（建议 2～6 款）";
      gridEl.innerHTML = "";
      sofas.forEach(function (item, idx) {
        var card = document.createElement("div");
        card.className = "amzssa-mp-sofa-card";
        card.innerHTML =
          '<span class="amzssa-mp-badge">款式 #' + (idx + 1) + "</span>" +
          '<button type="button" class="amzssa-mp-del" title="移除">×</button>' +
          '<img src="' + escP(item.dataUrl) + '" alt="sofa" />' +
          '<input type="text" class="amzssa-mp-tag-in" value="' + escP(item.tag) + '" placeholder="款式标签（可选）" />';
        card.querySelector(".amzssa-mp-tag-in").addEventListener("input", function (ev) {
          item.tag = (ev.target.value || "").trim();
        });
        card.querySelector(".amzssa-mp-tag-in").addEventListener("click", function (ev) { ev.stopPropagation(); });
        card.querySelector(".amzssa-mp-del").addEventListener("click", function (ev) {
          ev.stopPropagation();
          sofas.splice(idx, 1);
          renderSofas();
        });
        gridEl.appendChild(card);
      });
    }

    function addSofa(dUrl, rawName) {
      if (!dUrl) return;
      if (sofas.length >= 6) {
        showToast("单张组合海报最多支持 6 款沙发（以保证每款高清细节不缩小）");
        return;
      }
      var tag = String(rawName || "").replace(/\.[^.]+$/, "").trim();
      if (!tag || /剪贴板|粘贴|网页图片/i.test(tag)) tag = "沙发款式 " + (sofas.length + 1);
      sofas.push({ dataUrl: dUrl, tag: tag.slice(0, 22) });
      renderSofas();
    }

    backdrop.querySelector("#amzssa-mp-paste-host").appendChild(createPasteBarElement({
      compact: true,
      placeholder: "📋 免下载：连续 Ctrl+V 或右键粘贴多款沙发图/链接",
      onImage: function (dUrl, name) { addSofa(dUrl, name); },
    }));
    backdrop.querySelector("#amzssa-mp-pick").addEventListener("click", function (e) { e.stopPropagation(); fileIn.click(); });
    backdrop.querySelector("#amzssa-mp-drop").addEventListener("click", function (e) {
      if (e.target && e.target.closest && e.target.closest(".amzssa-paste-bar, button, input, .amzssa-mp-sofa-card")) return;
      fileIn.click();
    });
    backdrop.querySelector("#amzssa-mp-drop").addEventListener("dragover", function (e) { e.preventDefault(); });
    backdrop.querySelector("#amzssa-mp-drop").addEventListener("drop", async function (e) {
      e.preventDefault();
      var files = Array.from((e.dataTransfer && e.dataTransfer.files) || []);
      for (var i = 0; i < files.length && sofas.length < 6; i++) {
        if (files[i] && files[i].type && files[i].type.indexOf("image/") === 0) addSofa(await fileToDataUrl(files[i]), files[i].name);
      }
    });
    fileIn.addEventListener("change", async function (e) {
      var files = Array.from((e.target && e.target.files) || []);
      for (var i = 0; i < files.length && sofas.length < 6; i++) {
        if (files[i] && files[i].type && files[i].type.indexOf("image/") === 0) addSofa(await fileToDataUrl(files[i]), files[i].name);
      }
      fileIn.value = "";
    });

    async function onPasteMp(e) {
      if (!document.getElementById("amzssa-active-modal")) { window.removeEventListener("paste", onPasteMp); return; }
      if (e.target && e.target.closest && e.target.closest(".amzssa-paste-bar")) return;
      if (isTextEditingElement(e.target)) return;
      try {
        var r = await extractImageFromClipboardData(e.clipboardData);
        if (r && r.dataUrl) { e.preventDefault(); addSofa(r.dataUrl, r.sourceName); }
      } catch (_) {}
    }
    window.addEventListener("paste", onPasteMp);

    aiCopyBtn.addEventListener("click", async function () {
      if (sofas.length < 1) {
        showToast("请先上传至少 1～2 张沙发实拍图，再让 AI 识别生成标题与卖点！");
        return;
      }
      aiCopyBtn.disabled = true;
      aiCopyBtn.textContent = "🤖 GPT / LLM 正在识图策划标题卖点...";
      try {
        var contentParts = [
          {
            type: "text",
            text:
              "分析这 " + sofas.length + " 款卖家互助团（AMZSSA）现代家居主推产品实拍图的设计风格、面料质感与色系，为北美跨境电商（Amazon / Wayfair / DTC独立站）策划一套多款组合宣传海报文案与视觉风格。\n" +
              "请严格只输出 JSON（不要代码块或多余文字）：\n" +
              '{"styleSummaryZh":"一句话概括这些沙发共同风格与推荐海报基调","recommendedSceneEn":"English art-direction description of ideal luxury US showroom/editorial poster backdrop matching these sofas","headlineEn":"Short punchy 4-7 word English commercial poster headline","sellingPointsEn":["Point 1 (2-4 words)","Point 2 (2-4 words)","Point 3 (2-4 words)"]}',
          },
        ];
        for (var i = 0; i < sofas.length; i++) {
          var thumb = await compressImageDataUrl(sofas[i].dataUrl, 640, 0.8);
          contentParts.push({ type: "image_url", image_url: { url: thumb } });
        }
        var resp = await apiFetch("/api/amzssa/proxy/brain/chat/completions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: "gpt-4.1",
            temperature: 0.45,
            messages: [
              { role: "system", content: "You are a senior US home furniture DTC brand creative director. Always return valid JSON only." },
              { role: "user", content: contentParts },
            ],
          }),
        });
        var data = await resp.json();
        if (!resp.ok) throw new Error((data && data.error && data.error.message) || "HTTP " + resp.status);
        var rawTxt = (data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || "";
        var jm = rawTxt.match(/\{[\s\S]*\}/);
        var parsed = jm ? JSON.parse(jm[0]) : {};
        if (parsed.headlineEn) headlineIn.value = parsed.headlineEn;
        if (Array.isArray(parsed.sellingPointsEn) && parsed.sellingPointsEn.length) {
          pointsIn.value = parsed.sellingPointsEn.join(", ");
        }
        if (parsed.recommendedSceneEn) aiDetectedSceneEn = String(parsed.recommendedSceneEn).trim();
        if (parsed.styleSummaryZh) {
          styleNote.style.display = "block";
          styleNote.textContent = "✨ AI 风格诊断：" + parsed.styleSummaryZh;
        }
        showToast("✅ 已自动生成美式跨境英文海报标题、卖点标签与视觉风格适配！", 4200);
      } catch (err) {
        showToast("AI 策划文案失败：" + translateErrorMessage(err && err.message ? err.message : String(err)), 5000);
      } finally {
        aiCopyBtn.disabled = false;
        aiCopyBtn.textContent = "🤖 AI 识别沙发特点 · 自动生成英文标题+卖点";
      }
    });

    genBtn.addEventListener("click", async function () {
      if (sofas.length < 2) {
        showToast("⚠️ 请至少上传 2 张不同款式的沙发实拍图，再生成多款组合宣传海报！", 4500);
        return;
      }
      var styleKey = styleSel.value || "auto";
      var ratio = ratioSel.value || "16:9";
      var headline = (headlineIn.value || "").trim();
      var pointsRaw = (pointsIn.value || "").trim();
      var pointsList = pointsRaw
        ? pointsRaw.split(/[,，、\n·|]+/).map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 5)
        : [];

      var styleDirectives = {
        auto:
          aiDetectedSceneEn ||
          "Automatically adapt a cohesive, high-converting luxury North American DTC home furniture promotional poster style (inspired by West Elm & Castlery brand campaigns) whose palette, warm architectural plaster walls, timber floor, and natural window daylight harmonize effortlessly with the exact fabric colors and silhouettes of all uploaded sofas.",
        living_room_combo:
          "Full-bleed photorealistic editorial North American living room interior photography (West Elm / Castlery style): naturally arrange ALL uploaded sofa pieces together as ONE cohesive living room seating group (e.g., 1-seater armchair angled 45-90 degrees adjacent to a 2-seater loveseat or 3-seater sofa around a shared timber/travertine coffee table on one continuous woven area rug, matching ~17-inch seat height, authentic relative physical proportions, warm sunlit plaster walls, oak floor, soft natural daylight shadows).",
        westelm_editorial:
          "West Elm architectural editorial collection poster inside an expansive sunlit New York loft showroom with tall black-framed windows, matte warm plaster walls, pale oak floors, curated travertine plinths, and soft diffused morning daylight.",
        castlery_warm:
          "Castlery warm contemporary luxury DTC brand flagship hero banner with creamy limewash architectural arches, warm walnut accents, neutral woven rugs, soft golden-hour sunlight, and generous editorial negative space.",
        clean_cutout_grid:
          "High-converting US cross-border e-commerce multi-zone studio catalog showcase poster: automatically cut out every sofa cleanly from its original background and arrange all " + sofas.length + " distinct sofa models in crisp, harmonized architectural color-blocked studio showcase panels / tiered pedestals with soft grounded floor contact shadows so every single sofa's full silhouette is crystal clear.",
        wayfair_promo:
          "Wayfair & DTC flagship seasonal promotion key visual poster: arrange all " + sofas.length + " distinct sofa models in an eye-catching tiered multi-angle modern showroom composition with warm dramatic studio lighting and elevated e-commerce commercial polish.",
      };

      var useSheet = sofas.length > 3;
      var sendImages = [];
      var refDescLines = [];
      if (useSheet) {
        var sheetUrl = await buildSofaReferenceSheetDataUrl(sofas);
        sendImages = [sheetUrl, sofas[0].dataUrl, sofas[1].dataUrl];
        refDescLines.push(
          "- Reference Image #1 (MULTI-SOFA MASTER CATALOG SHEET): Contains ALL " + sofas.length + " distinct AMZSSA sofa models labeled SOFA #1 through SOFA #" + sofas.length + ". You MUST cleanly cut out and include EVERY SINGLE ONE of these " + sofas.length + " distinct sofa models together in the final poster, strictly preserving each sofa's exact original 3D shape, cushion divisions, armrests, color, and fabric weave!"
        );
        refDescLines.push("- Reference Image #2 & #3: High-resolution detail references for SOFA #1 and SOFA #2 upholstery & seam fidelity.");
      } else {
        sendImages = sofas.map(function (s) { return s.dataUrl; });
        sofas.forEach(function (s, idx) {
          refDescLines.push(
            "- Reference Image #" + (idx + 1) + " (SOFA MODEL #" + (idx + 1) + (s.tag ? " — " + s.tag : "") + "): Automatically cut out this exact sofa from its original messy/factory/white background and include it in full in the final poster while strictly preserving 100% of its exact 3D silhouette, cushion segmentation, armrest geometry, fabric texture, and authentic color."
          );
        });
      }

      var textDirective = "";
      if (headline || pointsList.length) {
        textDirective =
          "\n[TYPOGRAPHY & MARKETING LAYOUT]\n" +
          "Reserve clean editorial negative space at the top or left side for ultra-crisp, luxury modern sans-serif/serif commercial poster typography with ZERO misspelled letters and ZERO extra gibberish text:\n" +
          (headline ? '- Main Headline (exact text): "' + headline + '"\n' : "") +
          (pointsList.length ? "- Clean minimalist selling-point badge pills (exact text): " + pointsList.map(function (p) { return '"' + p + '"'; }).join(" | ") + "\n" : "");
      } else if (styleKey === "living_room_combo") {
        textDirective = "\n[FULL-BLEED PURE LIVING ROOM PHOTOGRAPHY]: Strictly ZERO text, ZERO letters, ZERO badges, ZERO numbers, ZERO watermarks, and NO blank graphic-poster margin; render a full-frame authentic interior photograph.";
      } else {
        textDirective = "\n[CLEAN KEY VISUAL]: Strictly ZERO text, ZERO letters, ZERO numbers, ZERO watermarks anywhere on the poster; reserve generous clean upper negative space for brand copy.";
      }

      var finalPrompt =
        "Premium high-converting North American cross-border e-commerce multi-product collection promotional poster (" + ratio + " aspect ratio) showcasing ALL " + sofas.length + " distinct AMZSSA modern upholstered sofa models together in ONE cohesive master composition.\n\n" +
        "[AUTOMATIC CUTOUT & 100% ORIGINAL PRODUCT FIDELITY — CRITICAL]\n" +
        refDescLines.join("\n") +
        "\nSTRICT RULES:\n" +
        "1. Automatically remove 100% of each uploaded sofa's original factory floor, cluttered showroom backdrop, or white cutout box, replacing it with natural grounded floor contact shadows in the unified poster design.\n" +
        "2. Display ALL " + sofas.length + " distinct sofa models clearly and proportionally together — NEVER merge two sofas into one, NEVER drop any sofa, NEVER alter any sofa's silhouette, cushion count, armrest shape, fabric texture, or original color.\n" +
        "3. Art Direction & Poster Style: " + (styleDirectives[styleKey] || styleDirectives.auto) +
        textDirective;

      genBtn.disabled = true;
      genBtn.textContent = "⏳ 正在自动抠图并融合排版 " + sofas.length + " 款沙发海报（约 15～35 秒）...";
      resWrap.style.display = "block";
      resStatus.textContent = "正在通过主机双引擎容灾通道生成高清多款沙发组合宣传海报，请稍候...";
      resImg.style.display = "none";
      resActions.style.display = "none";

      try {
        var out = await callUnifiedImageGenerate({
          prompt: finalPrompt,
          images: sendImages,
          aspectRatio: ratio,
          imageSize: "1K",
        });
        generatedPosterUrl = out.dataUrl;
        resImg.src = generatedPosterUrl;
        resImg.style.display = "block";
        resActions.style.display = "flex";
        resStatus.textContent =
          "✅ 已成功生成 " + sofas.length + " 款沙发组合宣传海报（" + ratio + " · 通道：" + (out.provider === "flow" ? "Google Flow 0积分" : "AMZSSA 极速") + "）！";
        showToast("🎉 多款沙发组合宣传海报生成成功！", 4500);
      } catch (err) {
        resStatus.textContent = "❌ 生成失败：" + translateErrorMessage(err && err.message ? err.message : String(err));
      } finally {
        genBtn.disabled = false;
        genBtn.textContent = "⚡ 重新生成多款沙发组合宣传海报";
      }
    });

    backdrop.querySelector("#amzssa-mp-dl").addEventListener("click", function () {
      if (generatedPosterUrl) triggerDataUrlDownload(generatedPosterUrl, "卖家互助团多款沙发组合海报_" + sofas.length + "款_" + Date.now() + ".png");
    });
    var mpToCanvas = backdrop.querySelector("#amzssa-mp-to-canvas");
    if (mpToCanvas) {
      mpToCanvas.addEventListener("click", async function () {
        if (!generatedPosterUrl) return;
        await insertImageIntoCurrentCanvas(generatedPosterUrl, "🖼️ 多款沙发组合海报（" + sofas.length + "款）", "promo-poster");
        showToast("📌 已插入当前无限画布右侧！", 4200);
      });
    }
    backdrop.querySelector("#amzssa-mp-to-studio").addEventListener("click", function () {
      if (!generatedPosterUrl) return;
      cleanupMp();
      sendToImageStudio({
        prompt: "Polish and refine this multi-sofa commercial promotional poster while keeping every sofa's exact original shape, color, and layout intact.",
        ownSofaDataUrl: generatedPosterUrl,
        autoRun: false,
      });
    });
    backdrop.querySelector("#amzssa-mp-save-asset").addEventListener("click", async function () {
      if (!generatedPosterUrl || typeof window.__AMZSSA_SAVE_IMAGE_ASSET__ !== "function") {
        showToast("请点「下载高清组合海报」直接保存");
        return;
      }
      var f = dataUrlToFile(generatedPosterUrl, "amzssa-multi-sofa-poster");
      if (f) await window.__AMZSSA_SAVE_IMAGE_ASSET__(f).catch(function () {});
      showToast("✅ 已保存到「我的资产」！", 3800);
    });
  }

  // =========================================================================
  // 2E. 📐 同品多角度同场景套图 + 🛋️ 沙发组合同场景工作台（v5.20 · ISSUE-REF）
  // =========================================================================
  var AMZSSA_ANGLE_ROLE_OPTIONS = [
    {
      key: "front",
      labelZh: "正面平视 (Front)",
      badge: "FRONT VIEW",
      defaultZone: "living_center",
      en: "eye-level straight-on front view showing full sofa width, seat cushions, and symmetrical armrests",
      perspectiveEn: "Camera optical axis is perpendicular (0-degree straight-on) to the sofa front; room back wall, floor planks, and area rug edges run strictly horizontal and parallel to the sofa base at natural eye-level horizon.",
    },
    {
      key: "three_quarter",
      labelZh: "45°斜侧面 (3/4 Angle)",
      badge: "45-DEG 3/4 VIEW",
      defaultZone: "window_corner",
      en: "35-to-45-degree front three-quarter perspective view showing front seating depth and side armrest profile together",
      perspectiveEn: "Camera is positioned at a true 35-to-45-degree three-quarter viewpoint; room walls, window mullions, floor planks, and rug edges MUST converge naturally along matching two-point 3D perspective vanishing lines aligned 100% with the sofa's floor footprint — NEVER paste an angled sofa against a flat frontal wall.",
    },
    {
      key: "side",
      labelZh: "纯侧面 (Side Profile)",
      badge: "SIDE PROFILE",
      defaultZone: "window_corner",
      en: "90-degree pure side profile view clearly showcasing armrest silhouette, backrest slope, and seat depth",
      perspectiveEn: "Camera is positioned at a true 90-degree lateral side profile; the room architecture, nearby floor-to-ceiling window plane, wall corner, and floor planks MUST rotate in authentic 3D perspective to match this lateral viewpoint and eye-level horizon — NEVER place a sideways profile sofa onto a flat front-facing background.",
    },
    {
      key: "back",
      labelZh: "背面/后靠背 (Back View)",
      badge: "BACK VIEW",
      defaultZone: "open_plan",
      en: "rear-three-quarter / back view clearly showing the sofa's finished upholstered back panel tailoring inside the room",
      perspectiveEn: "Camera views from behind the sofa looking out into the open room / window vista with matching 3D floor-plane perspective.",
    },
    {
      key: "detail",
      labelZh: "俯视/细节特写 (Detail)",
      badge: "CLOSE-UP DETAIL",
      defaultZone: "same_orbit",
      en: "medium close-up editorial detail shot highlighting cushion seams, armrest contour, and tactile upholstery weave",
      perspectiveEn: "Medium close-up lens with shallow depth-of-field optical bokeh on the background room, matching exact surface perspective.",
    },
    {
      key: "expanded",
      labelZh: "展开/沙发床态 (Expanded)",
      badge: "EXPANDED VIEW",
      defaultZone: "living_center",
      en: "alternate / fully expanded configuration view matching the exact shape shown in this angle photo",
      perspectiveEn: "Camera height and room floor plane perspective strictly aligned with the expanded furniture's 3D footprint.",
    },
  ];

  // v5.38 ISSUE-REF: 大容量本地 IndexedDB 自动草稿箱（刷新/关弹窗零丢图）
  var AMZSSADraftStore = (function () {
    var DB_NAME = "amzssa-studio-drafts-v1";
    var STORE_NAME = "drafts";
    var dbPromise = null;

    function openDb() {
      if (dbPromise) return dbPromise;
      dbPromise = new Promise(function (resolve) {
        try {
          if (typeof indexedDB === "undefined" || !indexedDB || typeof indexedDB.open !== "function") {
            resolve(null);
            return;
          }
          var req = indexedDB.open(DB_NAME, 1);
          req.onupgradeneeded = function () {
            try {
              var db = req.result;
              if (db && !db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: "id" });
              }
            } catch (_) {}
          };
          req.onsuccess = function () { resolve(req.result || null); };
          req.onerror = function () { dbPromise = null; resolve(null); };
        } catch (_) {
          dbPromise = null;
          resolve(null);
        }
      });
      return dbPromise;
    }

    async function get(id) {
      try {
        var db = await openDb();
        if (!db) return null;
        return await new Promise(function (resolve) {
          try {
            var tx = db.transaction(STORE_NAME, "readonly");
            var req = tx.objectStore(STORE_NAME).get(String(id));
            req.onsuccess = function () {
              var rec = req.result;
              resolve(rec && rec.data ? rec.data : null);
            };
            req.onerror = function () { resolve(null); };
          } catch (_) {
            resolve(null);
          }
        });
      } catch (_) {
        return null;
      }
    }

    async function set(id, data) {
      try {
        var db = await openDb();
        if (!db) return false;
        return await new Promise(function (resolve) {
          try {
            var tx = db.transaction(STORE_NAME, "readwrite");
            tx.objectStore(STORE_NAME).put({ id: String(id), updatedAt: Date.now(), data: data });
            tx.oncomplete = function () { resolve(true); };
            tx.onerror = function () { resolve(false); };
            tx.onabort = function () { resolve(false); };
          } catch (_) {
            resolve(false);
          }
        });
      } catch (_) {
        return false;
      }
    }

    async function remove(id) {
      try {
        var db = await openDb();
        if (!db) return false;
        return await new Promise(function (resolve) {
          try {
            var tx = db.transaction(STORE_NAME, "readwrite");
            tx.objectStore(STORE_NAME)["delete"](String(id));
            tx.oncomplete = function () { resolve(true); };
            tx.onerror = function () { resolve(false); };
          } catch (_) {
            resolve(false);
          }
        });
      } catch (_) {
        return false;
      }
    }

    return { get: get, set: set, remove: remove };
  })();

  window.__AMZSSA_DRAFT_STORE__ = AMZSSADraftStore;

  var amzssaPerspBlueprintCache = {};

  async function buildPerspectiveStructureBlueprintDataUrl(srcUrl) {
    var raw = String(srcUrl || "").trim();
    if (!raw) return "";
    var cacheKey = raw.length + ":" + raw.slice(0, 64) + ":" + raw.slice(-48);
    if (amzssaPerspBlueprintCache[cacheKey]) return amzssaPerspBlueprintCache[cacheKey];
    try {
      var safeUrl = await ensureDataUrlImage(raw, 1024, 0.9);
      if (!safeUrl) return raw;
      var img = await new Promise(function (resolve, reject) {
        var el = new Image();
        el.onload = function () { resolve(el); };
        el.onerror = function () { reject(new Error("blueprint load failed")); };
        el.src = safeUrl;
      });
      var w = img.naturalWidth || img.width || 768;
      var h = img.naturalHeight || img.height || 768;
      var maxEdge = 960;
      var scale = Math.max(w, h) > maxEdge ? maxEdge / Math.max(w, h) : 1;
      var cw = Math.max(64, Math.round(w * scale));
      var ch = Math.max(64, Math.round(h * scale));
      var canvas = document.createElement("canvas");
      canvas.width = cw;
      canvas.height = ch;
      var ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, cw, ch);
      ctx.drawImage(img, 0, 0, cw, ch);
      var imgData = ctx.getImageData(0, 0, cw, ch);
      var d = imgData.data;
      var gray = new Float32Array(cw * ch);
      for (var i = 0, p = 0; i < d.length; i += 4, p++) {
        gray[p] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      }
      var out = ctx.createImageData(cw, ch);
      var od = out.data;
      for (var y = 0; y < ch; y++) {
        var ym = y > 0 ? y - 1 : 0;
        var yp = y < ch - 1 ? y + 1 : ch - 1;
        for (var x = 0; x < cw; x++) {
          var xm = x > 0 ? x - 1 : 0;
          var xp = x < cw - 1 ? x + 1 : cw - 1;
          var tl = gray[ym * cw + xm], tc = gray[ym * cw + x], tr = gray[ym * cw + xp];
          var ml = gray[y * cw + xm],  mc = gray[y * cw + x],  mr = gray[y * cw + xp];
          var bl = gray[yp * cw + xm], bc = gray[yp * cw + x], br = gray[yp * cw + xp];
          var gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
          var gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
          var mag = Math.min(255, Math.sqrt(gx * gx + gy * gy) * 0.58);
          var softLum = (tl + tc + tr + ml + mc * 2 + mr + bl + bc + br) / 10;
          var mappedLum = 108 + (softLum / 255) * 138;
          var val = Math.max(58, Math.min(246, Math.round(mappedLum - mag * 0.42)));
          var idx = (y * cw + x) * 4;
          od[idx] = val;
          od[idx + 1] = val;
          od[idx + 2] = val;
          od[idx + 3] = 255;
        }
      }
      ctx.putImageData(out, 0, 0);
      var resUrl = canvas.toDataURL("image/jpeg", 0.88);
      amzssaPerspBlueprintCache[cacheKey] = resUrl;
      return resUrl;
    } catch (_) {
      return raw;
    }
  }

  window.__AMZSSA_BUILD_PERSPECTIVE_BLUEPRINT__ = buildPerspectiveStructureBlueprintDataUrl;

  var AMZSSA_MASTER_STYLE_PRESETS = [
    {
      id: "modern-minimal",
      labelZh: "现代极简风（推荐）",
      styleEn: "contemporary modern minimalist luxury residence with clean smooth matte warm-white architectural plaster walls (ZERO wallpaper, ZERO ornate classical moldings), wide-plank pale natural matte oak flooring, sleek slim matte-black aluminum-framed floor-to-ceiling windows with airy sheer off-white drapes, clean low-profile travertine/oak minimalist coffee table, plain neutral ivory wool rug, crisp diffused 5200K natural architectural daylight, and bright clean editorial color grading (strictly stripping any vintage, classical, dark red/green, rustic farmhouse, or ornate traditional decor)",
    },
    {
      id: "warm-japandi",
      labelZh: "Castlery 暖侘寂原木",
      styleEn: "Castlery-inspired warm Japandi wabi-sabi modern home with organic soft beige limewash micro-cement walls, warm honey-oak wide timber planks, travertine stone & handcrafted ceramic sculptural accents, soft sheer linen curtains, neutral bouclé/jute woven rug, and warm golden morning sunlight (strictly replacing any cold industrial, dark vintage, or ornate traditional walls/floors)",
    },
    {
      id: "westelm-loft",
      labelZh: "West Elm 美式现代",
      styleEn: "West Elm upscale American contemporary loft living space with crisp gallery-white matte walls, light-oak herringbone parquet flooring, tall black-mullion sunlit loft windows, clean-lined mid-century walnut & brass minimalist accents, neutral textured wool area rug, and bright natural architectural daylight",
    },
    {
      id: "italian-luxury",
      labelZh: "意式现代轻奢",
      styleEn: "Povison-inspired Italian minimalist luxury apartment with refined warm greige matte plaster & fluted travertine stone wall panels, smoked dark-taupe wide oak flooring, sleek hidden architectural cove lighting, minimalist smoked-glass & honed marble accents, sheer greige floor drapes, and calm diffused daylight",
    },
    {
      id: "french-cream",
      labelZh: "法式奶油现代",
      styleEn: "airy modern Parisian cream-toned apartment with soft warm-ivory walls featuring delicate thin contemporary French boiserie trim, pale natural chevron oak parquet flooring, billowing translucent cream linen curtains, sculptural white plaster pendant/decor, and luminous soft morning daylight",
    },
    {
      id: "nordic-airy",
      labelZh: "北欧阳光原木",
      styleEn: "Koala-inspired bright Scandinavian modern apartment with crisp pure off-white matte walls, pale bleached ash wood floorboards, minimalist white-framed sunlit windows, subtle potted indoor olive tree, light oatmeal flatweave rug, and fresh airy northern daylight",
    },
    {
      id: "hotel-suite",
      labelZh: "现代奢华卧室风",
      styleEn: "Saatva-inspired five-star modern boutique residence suite with calm warm linen-textured taupe walls, plush creamy-ivory wool rug over pale oak flooring, understated brushed-brass lighting, crisp modern architectural trim, and tranquil morning window daylight",
    },
    {
      id: "custom-style",
      labelZh: "自定义总风格",
      styleEn: "",
    },
  ];

  var AMZSSA_ANGLE_ZONE_OPTIONS = [
    {
      key: "living_center",
      labelZh: "🏠 客厅主位（正中靠墙）",
      shortZh: "客厅主位",
      zoneEn: "placed as the main centerpiece anchor in the primary living room seating area on a neutral area rug",
    },
    {
      key: "window_corner",
      labelZh: "🪟 落地窗边角落（侧/斜推荐）",
      shortZh: "窗边角落",
      zoneEn: "positioned naturally near a sunlit floor-to-ceiling window corner of the room with raking natural side daylight and true corner wall/window perspective",
    },
    {
      key: "same_orbit",
      labelZh: "🔄 同位置旋转相机机位",
      shortZh: "同位旋转",
      zoneEn: "at the exact same living room spot while orbiting the camera in true 3D space around the furniture",
    },
    {
      key: "lounge_nook",
      labelZh: "🌿 客厅侧景 / 阅读角",
      shortZh: "阅读侧角",
      zoneEn: "placed in an airy architectural lounge nook / side corner of the same modern residence",
    },
    {
      key: "open_plan",
      labelZh: "🏛️ 开放式客餐厅（背面推荐）",
      shortZh: "开放客餐厅",
      zoneEn: "floating naturally as a room divider in an open-plan living-dining space of the same residence",
    },
    {
      key: "bedroom_nook",
      labelZh: "🛏️ 现代主卧窗边 / 床尾区",
      shortZh: "主卧窗边",
      zoneEn: "placed cleanly in the sunlit window lounge / foot-of-bed area of a spacious master suite",
    },
  ];

  var AMZSSA_COMBO_PIECE_OPTIONS = [
    { key: "1-seater", labelZh: "单人沙发 (1-Seater · ~95cm)", shortEn: "1-SEATER ARMCHAIR", en: "single-seater armchair (~37 inches / 95cm wide, 1 seat cushion, compact armchair footprint)" },
    { key: "2-seater", labelZh: "双人沙发 (2-Seater · ~170cm)", shortEn: "2-SEATER LOVESEAT", en: "two-seater loveseat sofa (~67 inches / 170cm wide, 2 seat cushions, visibly ~1.75x wider than a 1-seater armchair)" },
    { key: "3-seater", labelZh: "三人沙发 (3-Seater · ~225cm)", shortEn: "3-SEATER SOFA", en: "three-seater full-size sofa (~88 inches / 225cm wide, 3 seat cushions, main anchor piece of the room)" },
    { key: "sectional", labelZh: "L型转角沙发 (Sectional · ~280cm)", shortEn: "L-SECTIONAL SOFA", en: "spacious L-shaped / 4-seater sectional sofa (~110 inches / 280cm wide)" },
    { key: "ottoman", labelZh: "同款脚踏 (Ottoman · ~80cm)", shortEn: "MATCHING OTTOMAN", en: "low matching upholstered ottoman / footrest (~31 inches / 80cm wide, same seat height ~17 inches)" },
    { key: "chaise", labelZh: "贵妃躺椅 (Chaise Lounge)", shortEn: "CHAISE LOUNGE", en: "matching upholstered chaise lounge / recliner unit" },
    { key: "accent", labelZh: "配套单椅/边几 (Accent)", shortEn: "ACCENT PIECE", en: "coordinating accent chair or companion living room piece" },
  ];

  var AMZSSA_COMBO_PRESETS = [
    {
      id: "1+2",
      label: "🛋️ 单人 + 双人组合（L型围合 · 推荐）",
      defaultRoles: ["1-seater", "2-seater"],
      layoutEn: "Place the 2-seater loveseat as the primary seating anchor facing forward on the area rug, and position the 1-seater armchair at a natural 45-to-90-degree conversational L-angle beside a shared central coffee table. Keep identical ~17-inch seat height and accurate relative width (1-seater clearly narrower at ~55% of the 2-seater's width).",
    },
    {
      id: "1+3",
      label: "🛋️ 单人 + 三人组合（美式主客厅）",
      defaultRoles: ["1-seater", "3-seater"],
      layoutEn: "Anchor the living room with the full 3-seater sofa along the main focal wall on a large area rug, paired with the 1-seater armchair angled 45-to-80 degrees on the side across a shared coffee table. Preserve authentic relative scale (1-seater clearly ~42% the width of the 3-seater, identical seat height).",
    },
    {
      id: "1+2+3",
      label: "🛋️ 单人 + 双人 + 三人全套（1+2+3 大客厅）",
      defaultRoles: ["1-seater", "2-seater", "3-seater"],
      layoutEn: "Create a spacious open-plan North American luxury living room featuring ALL THREE pieces arranged in a balanced U/L conversational suite around a central coffee table on a large woven rug: 3-seater sofa on the main wall, 2-seater loveseat perpendicular on one side, and 1-seater armchair angled on the opposite side, with crystal-clear progressive scale (1-seater < 2-seater < 3-seater) and identical seat height.",
    },
    {
      id: "sofa+ottoman",
      label: "🛋️ 主沙发 + 同款脚踏（Sofa + Ottoman）",
      defaultRoles: ["3-seater", "ottoman"],
      layoutEn: "Place the main sofa naturally centered on the area rug and position the matching ottoman cleanly in front of one side (or adjacent as a chaise extension / footrest), keeping identical seat cushion height (~17 inches) and seamless matching upholstery proportion.",
    },
    {
      id: "2+2",
      label: "🛋️ 双人 + 双人对称会客（2+2 对坐）",
      defaultRoles: ["2-seater", "2-seater"],
      layoutEn: "Arrange both 2-seater loveseats in a balanced symmetric conversational living room layout (angled facing each other or L-shaped across a shared central coffee table on one continuous area rug) with matching height and scale.",
    },
    {
      id: "custom",
      label: "🧩 自由多件组合（2～6件任意搭配）",
      defaultRoles: ["1-seater", "2-seater", "3-seater", "ottoman", "accent", "accent"],
      layoutEn: "Arrange ALL uploaded furniture pieces harmoniously in ONE spacious open sunlit living room conversational suite around a shared rug and coffee table, strictly respecting every piece's authentic relative physical scale and matching seat height.",
    },
  ];

  function openMultiAngleAndComboModal(defaultTab, openOpts) {
    closeActiveModals();
    var acOpts = openOpts || {};
    var activeTab = defaultTab === "combo" ? "combo" : "angles";

    function escAC(s) {
      return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    var isOnCanvas = Boolean(window.__AMZSSA_ACTIVE_CANVAS__);
    var canvasMainNode = null;
    var canvasSceneNode = null;
    var canvasSwatchNodes = [];
    var canvasPropNodes = [];
    if (isOnCanvas && typeof window.__AMZSSA_ACTIVE_CANVAS__.getNodes === "function") {
      try {
        var cNodes = window.__AMZSSA_ACTIVE_CANVAS__.getNodes() || [];
        var cConns = (window.__AMZSSA_ACTIVE_CANVAS__.getConnections && window.__AMZSSA_ACTIVE_CANVAS__.getConnections()) || [];
        var incoming = {};
        cConns.forEach(function (c) { incoming[c.toNodeId] = true; });
        cNodes.forEach(function (n) {
          if (!n || n.type !== "image" || !n.metadata || !n.metadata.content) return;
          var r = classifyNodeImageRole(n);
          if (!canvasSceneNode && r.kind === "scene") canvasSceneNode = n;
          else if (r.kind === "swatch" && canvasSwatchNodes.length < 8) canvasSwatchNodes.push(n);
          else if (r.kind === "prop" && canvasPropNodes.length < 6) canvasPropNodes.push({ node: n, labelEn: r.labelEn });
          else if (!canvasMainNode && (n.id === "vc-mother-sofa" || n.id === "s1-src-photo" || n.metadata.amzssaRole === "main-product" || !incoming[n.id])) {
            canvasMainNode = n;
          }
        });
      } catch (_) {}
    }

    var angItems = [];
    var angMasterStyleId = "modern-minimal";
    var angRefMode = "restyle_to_master";
    var angSceneUrl = "";
    var angSceneHint = "";
    var angSelectedPresetId = "";
    var angSwatches = [];
    var angProps = [];
    var angRemoveSpec = { keys: [], custom: "" };
    var angEmptyRoomUrl = "";
    var angTasks = [];
    var angAngleAnchors = {};
    var angAborted = false;
    var activeAngRefPasteIdx = -1;

    var propCatOptionsHtml = AMZSSA_PROP_PRESETS.map(function (p) {
      return '<option value="' + escAC(p.key) + '"' + (p.key === "coffee-table" ? " selected" : "") + ">" + escAC(p.zh) + "</option>";
    }).join("");

    var rmPresetChipsHtml = AMZSSA_REMOVE_PROP_PRESETS.map(function (rp) {
      return '<button type="button" class="amzssa-rm-chip" data-rm-id="' + escAC(rp.id) + '">' + escAC(rp.zh) + "</button>";
    }).join("");

    var masterStyleChipsHtml = AMZSSA_MASTER_STYLE_PRESETS.map(function (ms) {
      return (
        '<button type="button" class="amzssa-ang-style-chip' + (ms.id === angMasterStyleId ? " active" : "") + '" data-master-style="' + escAC(ms.id) + '">' +
        escAC(ms.labelZh) +
        "</button>"
      );
    }).join("");

    var cmbMasterStyleId = "auto-follow";
    var cmbMasterStyleChipsHtml =
      '<button type="button" class="amzssa-ang-style-chip active" data-cmb-master-style="auto-follow">🏠 自动 / 沿用参考图原风格</button>' +
      AMZSSA_MASTER_STYLE_PRESETS.map(function (ms) {
        return (
          '<button type="button" class="amzssa-ang-style-chip" data-cmb-master-style="' + escAC(ms.id) + '">' +
          escAC(ms.labelZh) +
          "</button>"
        );
      }).join("");

    var cmbPresetId = "1+2";
    var cmbItems = [];
    var cmbSceneUrl = "";
    var cmbSceneHint = "";
    var cmbSelectedPresetId = "";
    var cmbSwatches = [];
    var cmbProps = [];
    var cmbRemoveSpec = { keys: [], custom: "" };
    var cmbResults = [];
    var cmbShotAnchors = ["", ""];
    var cmbAborted = false;

    var sceneChipsHtml = AMZSSA_SCENE_QUICK_PRESETS.map(function (sp) {
      return (
        '<button type="button" class="amzssa-ac-scene-chip" data-scene-preset="' + escAC(sp.id) + '" title="' + escAC(sp.title) + '">' +
        '  <img src="' + escAC(sp.thumb) + '" alt="" />' +
        "  <span>" + escAC(sp.title) + "</span>" +
        "</button>"
      );
    }).join("");

    var comboPresetHtml = AMZSSA_COMBO_PRESETS.map(function (cp) {
      return (
        '<button type="button" class="amzssa-ac-preset-chip' + (cp.id === cmbPresetId ? " active" : "") + '" data-combo-preset="' + escAC(cp.id) + '">' +
        escAC(cp.label) +
        "</button>"
      );
    }).join("");

    var backdrop = document.createElement("div");
    backdrop.className = "amzssa-modal-backdrop";
    backdrop.id = "amzssa-active-modal";
    backdrop.innerHTML =
      '<div class="amzssa-modal-card wide">' +
      '  <div class="amzssa-modal-header">' +
      '    <div class="amzssa-modal-title">📐 多角度同场景套图 &amp; 🛋️ 沙发组合同场景工作台（支持批量多色卡）</div>' +
      '    <div class="amzssa-modal-header-right">' +
      '      <span class="amzssa-draft-badge" id="amzssa-ac-draft-badge">💾 自动存草稿·刷新不丢图</span>' +
      '      <button type="button" class="amzssa-draft-clear-btn" id="amzssa-ac-clear-draft" title="清空当前已上传的角度图、视角参考图、色卡与软装，换新产品重新开始">🗑️ 清空重传</button>' +
      '      <button type="button" class="amzssa-close-btn" id="amzssa-m-close">×</button>' +
      "    </div>" +
      "  </div>" +
      '  <div class="amzssa-ac-tabs">' +
      '    <button type="button" class="amzssa-ac-tab' + (activeTab === "angles" ? " active" : "") + '" id="amzssa-ac-tab-angles">📐 ① 同品多角度 · 100%同场景套图</button>' +
      '    <button type="button" class="amzssa-ac-tab' + (activeTab === "combo" ? " active" : "") + '" id="amzssa-ac-tab-combo">🛋️ ② 沙发组合同场景（单人+双人 / 三人 / 脚踏）</button>' +
      "  </div>" +
      (canvasMainNode || canvasSceneNode || canvasSwatchNodes.length || canvasPropNodes.length
        ? '  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 11px;border-radius:10px;background:rgba(16,185,129,.1);border:1px solid rgba(16,185,129,.35);margin-bottom:10px;font-size:12px;flex-wrap:wrap;">' +
          '    <span>⚡ 已检测到当前画布里有现成素材（' +
          [canvasMainNode ? "产品图" : "", canvasSceneNode ? "场景参考图" : "", canvasSwatchNodes.length ? ("面料色卡×" + canvasSwatchNodes.length) : "", canvasPropNodes.length ? ("替换软装×" + canvasPropNodes.length) : ""].filter(Boolean).join(" + ") +
          "），点右侧可一键带入免重复上传：</span>" +
          '    <button type="button" class="amzssa-action-btn accent" id="amzssa-ac-import-canvas" style="padding:4px 11px;font-size:12px;">⚡ 一键带入当前画布素材</button>' +
          "  </div>"
        : "") +

      // ============== TAB 1: MULTI-ANGLE SAME-SCENE ==============
      '  <div id="amzssa-ac-pane-angles" style="display:' + (activeTab === "angles" ? "block" : "none") + ';">' +
      buildSkuQuickPickerHtml("amzssa-ac", { mode: "multi-angle" }) +
      '    <div style="font-size:12.5px;opacity:.86;line-height:1.6;margin-bottom:8px;">' +
      "      先选<b>① 统一总风格</b>（如现代极简风），再上传产品的 <b>2～6 张不同角度图</b>：每张角度卡均可独立选<b>摆放空间（如正面放客厅主位、侧面放落地窗边角落）</b>并可单独上传/粘贴<b>该角度的空间视角参考图</b>，彻底告别透视畸变！同时支持批量 1～8 色卡。" +
      "    </div>" +
      '    <div style="margin-bottom:9px;">' +
      '      <div style="font-size:12px;opacity:.82;margin-bottom:5px;font-weight:600;">🎨 ① 锁定全套统一总风格（即使上传了不同装修风格的视角参考图，也会强制重绘墙面/地板/窗帘/软装为本总风格）：</div>' +
      '      <div class="amzssa-ang-style-bar" id="amzssa-ang-style-bar">' + masterStyleChipsHtml + "</div>" +
      '      <div class="amzssa-ref-mode-bar" id="amzssa-ang-ref-mode-bar">' +
      '        <button type="button" class="amzssa-ref-mode-btn active" data-ref-mode="restyle_to_master">🔒 强锁上方总风格 · 参考图仅借空间透视与摆位（彻底换掉参考图原装修风格 · 推荐）</button>' +
      '        <button type="button" class="amzssa-ref-mode-btn" data-ref-mode="keep_ref_style">🖼️ 保留参考图原装修风格（仅换掉沙发）</button>' +
      "      </div>" +
      "    </div>" +
      '    <div class="amzssa-dropzone active-paste" id="amzssa-ang-drop" style="padding:11px;margin-bottom:10px;">' +
      '      <div style="display:flex;justify-content:space-between;width:100%;align-items:center;margin-bottom:6px;flex-wrap:wrap;gap:6px;">' +
      '        <span class="amzssa-drop-badge" style="margin:0;">📐 ② 上传同一产品的 2～6 张不同角度图（每张可单配空间视角与参考图）</span>' +
      '        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
      '          <button type="button" class="amzssa-inline-pick-btn" id="amzssa-ang-auto-zones" style="margin:0;padding:3px 9px;font-size:12px;" title="自动把角度#1设为客厅主位、其余斜侧/侧面设为落地窗边角落">✨ 一键设「正面客厅+侧面窗边」</button>' +
      '          <span style="font-size:12px;opacity:.75;" id="amzssa-ang-count">已添加 0 个角度</span>' +
      "        </div>" +
      "      </div>" +
      '      <div style="display:flex;gap:8px;width:100%;align-items:center;flex-wrap:wrap;">' +
      '        <div id="amzssa-ang-paste-host" style="flex:1;min-width:220px;"></div>' +
      '        <button type="button" class="amzssa-inline-pick-btn" id="amzssa-ang-pick" style="margin:0;">📁 批量选不同角度图（可多选）</button>' +
      "      </div>" +
      '      <input type="file" id="amzssa-ang-file" accept="image/*" multiple style="display:none" />' +
      '      <div class="amzssa-mp-sofa-grid amzssa-ang-card-grid" id="amzssa-ang-grid"></div>' +
      "    </div>" +
      '    <div class="amzssa-form-grid" style="margin-bottom:8px;">' +
      '      <div class="amzssa-dropzone" id="amzssa-ang-scene-drop" style="padding:10px;min-height:86px;">' +
      '        <span class="amzssa-drop-badge">🏠 全局空间透视 / 房间参考图（可选 · 默认仅借空间布局并强制重绘为上方总风格）</span>' +
      '        <div id="amzssa-ang-scene-preview" style="display:none;width:100%;margin:4px 0;"></div>' +
      '        <div style="display:flex;gap:6px;width:100%;align-items:center;flex-wrap:wrap;">' +
      '          <div id="amzssa-ang-scene-paste" style="flex:1;min-width:150px;"></div>' +
      '          <button type="button" class="amzssa-inline-pick-btn" id="amzssa-ang-scene-pick" style="margin:0;">📁 选空间参考图</button>' +
      "        </div>" +
      '        <input type="file" id="amzssa-ang-scene-file" accept="image/*" style="display:none" />' +
      "      </div>" +
      '      <div class="amzssa-dropzone" id="amzssa-ang-swatch-drop" style="padding:10px;min-height:86px;">' +
      '        <div style="display:flex;justify-content:space-between;width:100%;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">' +
      '          <span class="amzssa-drop-badge" style="margin:0;">🎨 面料色卡（可选 1～8 张多色卡 · 留空保持原色）</span>' +
      '          <span style="font-size:12px;opacity:.75;" id="amzssa-ang-swatch-count">已加 0 色（原色）</span>' +
      "        </div>" +
      '        <div style="display:flex;gap:6px;width:100%;align-items:center;flex-wrap:wrap;">' +
      '          <div id="amzssa-ang-swatch-paste" style="flex:1;min-width:150px;"></div>' +
      '          <button type="button" class="amzssa-inline-pick-btn" id="amzssa-ang-swatch-pick" style="margin:0;">📁 批量选色卡（可多选）</button>' +
      "        </div>" +
      '        <input type="file" id="amzssa-ang-swatch-file" accept="image/*" multiple style="display:none" />' +
      '        <div class="amzssa-swatch-chips" id="amzssa-ang-swatch-chips"></div>' +
      '        <div class="amzssa-swatch-batch-tip" id="amzssa-ang-swatch-tip" style="display:none;"></div>' +
      "      </div>" +
      "    </div>" +
      '    <div class="amzssa-dropzone" id="amzssa-ang-prop-drop" style="padding:10px;margin-bottom:8px;">' +
      '      <div style="display:flex;justify-content:space-between;width:100%;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:5px;">' +
      '        <span class="amzssa-drop-badge" style="margin:0;">🖼️ 替换/指定软装板块（可选 1～6 件：茶几 / 地毯 / 挂画 / 落地灯 / 绿植 / 抱枕 / 床头柜）</span>' +
      '        <span style="font-size:12px;opacity:.75;" id="amzssa-ang-prop-count">已加 0 件软装</span>' +
      "      </div>" +
      '      <div class="amzssa-ac-prop-bar">' +
      '        <select id="amzssa-ang-prop-cat" class="amzssa-select" style="width:auto;min-width:118px;padding:5px 8px;font-size:12px;">' + propCatOptionsHtml + "</select>" +
      '        <input id="amzssa-ang-prop-custom" class="amzssa-input" style="display:none;width:130px;padding:5px 8px;font-size:12px;" placeholder="输入软装名（如落地镜）" />' +
      '        <div id="amzssa-ang-prop-paste" style="flex:1;min-width:170px;"></div>' +
      '        <button type="button" class="amzssa-inline-pick-btn" id="amzssa-ang-prop-pick" style="margin:0;">📁 选软装图（可多选）</button>' +
      "      </div>" +
      '      <input type="file" id="amzssa-ang-prop-file" accept="image/*" multiple style="display:none" />' +
      '      <div class="amzssa-ac-prop-chips" id="amzssa-ang-prop-chips"></div>' +
      "    </div>" +
      '    <div class="amzssa-rm-box" id="amzssa-ang-rm-box">' +
      '      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">' +
      '        <span style="font-size:12px;font-weight:700;">🧹 去掉原场景不要的软装（可选 · 点选即彻底擦除）</span>' +
      '        <span style="font-size:12px;opacity:.75;" id="amzssa-ang-rm-count">未选</span>' +
      "      </div>" +
      '      <div class="amzssa-rm-chip-bar" id="amzssa-ang-rm-chips">' + rmPresetChipsHtml + "</div>" +
      '      <input id="amzssa-ang-rm-custom" class="amzssa-input" style="margin-top:6px;padding:5px 8px;font-size:12px;" placeholder="或手输要去掉的具体物体（如：右侧白色单人椅、墙上多余黑框画、角落台灯）" />' +
      "    </div>" +
      '    <div style="font-size:12px;opacity:.78;margin-bottom:5px;">✨ 或叠加 9 大北美高转化独立站细分场景气氛（可选）：</div>' +
      '    <div class="amzssa-ac-scene-strip" id="amzssa-ang-scene-strip">' + sceneChipsHtml + "</div>" +
      '    <div class="amzssa-form-grid" style="margin-top:8px;margin-bottom:10px;">' +
      '      <div class="amzssa-field" style="margin-bottom:0;">' +
      "        <label>输出画幅比例</label>" +
      '        <select id="amzssa-ang-ratio" class="amzssa-select">' +
      '          <option value="1:1">1:1（Amazon / Wayfair 商品副图套图，推荐）</option>' +
      '          <option value="4:3">4:3（独立站 / A+ 横版详情套图）</option>' +
      '          <option value="16:9">16:9（宽屏详情 Banner）</option>' +
      '          <option value="3:4">3:4（竖版详情 / 小红书 / Pinterest）</option>' +
      '          <option value="9:16">9:16（短视频竖屏首帧素材）</option>' +
      "        </select>" +
      "      </div>" +
      '      <div class="amzssa-field" style="margin-bottom:0;">' +
      "        <label>总风格材质与光线补充要求（可选）</label>" +
      '        <input id="amzssa-ang-note" class="amzssa-input" placeholder="如：浅橡木鱼骨地板、落地窗自然晨光、简约原木圆形茶几" />' +
      "      </div>" +
      "    </div>" +
      '    <div class="amzssa-action-row">' +
      '      <button type="button" class="amzssa-action-btn primary" id="amzssa-ang-run">📐 一键锁同客厅 · 批量生成全套多角度同场景图</button>' +
      "    </div>" +
      '    <div id="amzssa-ang-res-wrap" style="display:none;margin-top:12px;">' +
      '      <div id="amzssa-ang-progress" style="font-size:12.5px;font-weight:600;color:var(--amzssa-text-amber);margin-bottom:8px;"></div>' +
      '      <div class="amzssa-batch-var-grid" id="amzssa-ang-res-grid"></div>' +
      '      <div class="amzssa-action-row" style="margin-top:10px;">' +
      '        <button type="button" class="amzssa-action-btn primary" id="amzssa-ang-dl-all" disabled>⬇️ 一键打包下载全套图</button>' +
      (isOnCanvas ? '        <button type="button" class="amzssa-action-btn accent" id="amzssa-ang-to-canvas" disabled>📌 全部铺入当前无限画布</button>' : "") +
      '        <button type="button" class="amzssa-action-btn" id="amzssa-ang-save-assets" disabled>✅ 全部存入「我的资产」</button>' +
      "      </div>" +
      "    </div>" +
      "  </div>" +

      // ============== TAB 2: MULTI-PIECE COMBO SAME-SCENE ==============
      '  <div id="amzssa-ac-pane-combo" style="display:' + (activeTab === "combo" ? "block" : "none") + ';">' +
      '    <div style="font-size:12.5px;opacity:.84;line-height:1.6;margin-bottom:8px;">' +
      "      把<b>单人沙发 + 双人沙发 / 三人沙发 / 同款脚踏</b>等多件单品自然放进<b>同一个真实客厅实景</b>（纯实拍零海报文字，AI 严格锁定各件座位数与相对宽度比例），并支持<b>批量上传 1～8 张面料色卡</b>一次性生成同客厅全套多颜色组合实景！" +
      "    </div>" +
      '    <div style="font-size:12px;opacity:.8;margin-bottom:5px;font-weight:600;">① 选择组合类型（自动匹配每件尺寸比例与客厅摆放方式）：</div>' +
      '    <div class="amzssa-ac-preset-bar" id="amzssa-cmb-preset-bar">' + comboPresetHtml + "</div>" +
      '    <div style="margin-top:8px;">' +
      '      <div style="font-size:12px;opacity:.82;margin-bottom:5px;font-weight:600;">🎨 锁定组合客厅总风格（选具体风格后，即使上传了旧装修参考图也会只借透视并重绘为新总风格）：</div>' +
      '      <div class="amzssa-ang-style-bar" id="amzssa-cmb-style-bar">' + cmbMasterStyleChipsHtml + "</div>" +
      "    </div>" +
      '    <div class="amzssa-dropzone active-paste" id="amzssa-cmb-drop" style="padding:11px;margin:8px 0 10px;">' +
      '      <div style="display:flex;justify-content:space-between;width:100%;align-items:center;margin-bottom:6px;flex-wrap:wrap;gap:6px;">' +
      '        <span class="amzssa-drop-badge" style="margin:0;">🛋️ ② 上传组合内的 2～6 件单品图（每张可指定单人/双人/三人/脚踏）</span>' +
      '        <span style="font-size:12px;opacity:.75;" id="amzssa-cmb-count">已添加 0 件产品</span>' +
      "      </div>" +
      '      <div style="display:flex;gap:8px;width:100%;align-items:center;flex-wrap:wrap;">' +
      '        <div id="amzssa-cmb-paste-host" style="flex:1;min-width:220px;"></div>' +
      '        <button type="button" class="amzssa-inline-pick-btn" id="amzssa-cmb-pick" style="margin:0;">📁 批量选组合单品图（可多选）</button>' +
      "      </div>" +
      '      <input type="file" id="amzssa-cmb-file" accept="image/*" multiple style="display:none" />' +
      '      <div class="amzssa-mp-sofa-grid" id="amzssa-cmb-grid"></div>' +
      "    </div>" +
      '    <div class="amzssa-form-grid" style="margin-bottom:8px;">' +
      '      <div class="amzssa-dropzone" id="amzssa-cmb-scene-drop" style="padding:10px;min-height:86px;">' +
      '        <span class="amzssa-drop-badge">🏠 目标客厅场景参考图（可选 · 不传则选下方内置风格）</span>' +
      '        <div id="amzssa-cmb-scene-preview" style="display:none;width:100%;margin:4px 0;"></div>' +
      '        <div style="display:flex;gap:6px;width:100%;align-items:center;flex-wrap:wrap;">' +
      '          <div id="amzssa-cmb-scene-paste" style="flex:1;min-width:150px;"></div>' +
      '          <button type="button" class="amzssa-inline-pick-btn" id="amzssa-cmb-scene-pick" style="margin:0;">📁 选场景图</button>' +
      "        </div>" +
      '        <input type="file" id="amzssa-cmb-scene-file" accept="image/*" style="display:none" />' +
      "      </div>" +
      '      <div class="amzssa-dropzone" id="amzssa-cmb-swatch-drop" style="padding:10px;min-height:86px;">' +
      '        <div style="display:flex;justify-content:space-between;width:100%;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">' +
      '          <span class="amzssa-drop-badge" style="margin:0;">🎨 套组面料色卡（可选 1～8 张多色卡 · 留空各自保原色）</span>' +
      '          <span style="font-size:12px;opacity:.75;" id="amzssa-cmb-swatch-count">已加 0 色（原色）</span>' +
      "        </div>" +
      '        <div style="display:flex;gap:6px;width:100%;align-items:center;flex-wrap:wrap;">' +
      '          <div id="amzssa-cmb-swatch-paste" style="flex:1;min-width:150px;"></div>' +
      '          <button type="button" class="amzssa-inline-pick-btn" id="amzssa-cmb-swatch-pick" style="margin:0;">📁 批量选色卡（可多选）</button>' +
      "        </div>" +
      '        <input type="file" id="amzssa-cmb-swatch-file" accept="image/*" multiple style="display:none" />' +
      '        <div class="amzssa-swatch-chips" id="amzssa-cmb-swatch-chips"></div>' +
      '        <div class="amzssa-swatch-batch-tip" id="amzssa-cmb-swatch-tip" style="display:none;"></div>' +
      "      </div>" +
      "    </div>" +
      '    <div class="amzssa-dropzone" id="amzssa-cmb-prop-drop" style="padding:10px;margin-bottom:8px;">' +
      '      <div style="display:flex;justify-content:space-between;width:100%;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:5px;">' +
      '        <span class="amzssa-drop-badge" style="margin:0;">🖼️ 替换客厅软装板块（可选 1～6 件：茶几 / 地毯 / 挂画 / 落地灯 / 绿植 / 抱枕等）</span>' +
      '        <span style="font-size:12px;opacity:.75;" id="amzssa-cmb-prop-count">已加 0 件软装</span>' +
      "      </div>" +
      '      <div class="amzssa-ac-prop-bar">' +
      '        <select id="amzssa-cmb-prop-cat" class="amzssa-select" style="width:auto;min-width:118px;padding:5px 8px;font-size:12px;">' + propCatOptionsHtml + "</select>" +
      '        <input id="amzssa-cmb-prop-custom" class="amzssa-input" style="display:none;width:130px;padding:5px 8px;font-size:12px;" placeholder="输入软装名（如边柜）" />' +
      '        <div id="amzssa-cmb-prop-paste" style="flex:1;min-width:170px;"></div>' +
      '        <button type="button" class="amzssa-inline-pick-btn" id="amzssa-cmb-prop-pick" style="margin:0;">📁 选软装图（可多选）</button>' +
      "      </div>" +
      '      <input type="file" id="amzssa-cmb-prop-file" accept="image/*" multiple style="display:none" />' +
      '      <div class="amzssa-ac-prop-chips" id="amzssa-cmb-prop-chips"></div>' +
      "    </div>" +
      '    <div class="amzssa-rm-box" id="amzssa-cmb-rm-box">' +
      '      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">' +
      '        <span style="font-size:12px;font-weight:700;">🧹 去掉原场景不要的软装（可选 · 点选即彻底擦除）</span>' +
      '        <span style="font-size:12px;opacity:.75;" id="amzssa-cmb-rm-count">未选</span>' +
      "      </div>" +
      '      <div class="amzssa-rm-chip-bar" id="amzssa-cmb-rm-chips">' + rmPresetChipsHtml + "</div>" +
      '      <input id="amzssa-cmb-rm-custom" class="amzssa-input" style="margin-top:6px;padding:5px 8px;font-size:12px;" placeholder="或手输要去掉的具体物体（如：原茶几、窗边落地灯、多余单椅）" />' +
      "    </div>" +
      '    <div style="font-size:12px;opacity:.78;margin-bottom:5px;">✨ 或点选内置北美客厅场景（未上传自定义场景图时生效）：</div>' +
      '    <div class="amzssa-ac-scene-strip" id="amzssa-cmb-scene-strip">' + sceneChipsHtml + "</div>" +
      '    <div class="amzssa-form-grid" style="margin-top:8px;margin-bottom:8px;">' +
      '      <div class="amzssa-field" style="margin-bottom:0;">' +
      "        <label>输出画幅比例</label>" +
      '        <select id="amzssa-cmb-ratio" class="amzssa-select">' +
      '          <option value="16:9">16:9（宽景客厅组合展示 · 独立站/A+ 推荐）</option>' +
      '          <option value="4:3">4:3（标准美式大客厅组合图）</option>' +
      '          <option value="1:1">1:1（Amazon / Wayfair 组合套图主图）</option>' +
      '          <option value="3:4">3:4（竖版空间搭配图）</option>' +
      '          <option value="9:16">9:16（短视频竖屏开场画面）</option>' +
      "        </select>" +
      "      </div>" +
      '      <div class="amzssa-field" style="margin-bottom:0;">' +
      "        <label>出图视角数量</label>" +
      '        <select id="amzssa-cmb-shots" class="amzssa-select">' +
      '          <option value="1">1 张主视角组合客厅全景（约 20 秒）</option>' +
      '          <option value="2">2 张同客厅双机位套图（正面全景 + 45°斜侧全景 · 100% 同房间）</option>' +
      "        </select>" +
      "      </div>" +
      "    </div>" +
      '    <div class="amzssa-field" style="margin-bottom:10px;">' +
      "      <label>摆位与客厅细节补充（可选）</label>" +
      '      <input id="amzssa-cmb-note" class="amzssa-input" placeholder="如：双人沙发靠主墙正面，单人沙发斜放左侧45度，中间配圆木茶几与米白羊毛地毯" />' +
      "    </div>" +
      '    <div class="amzssa-action-row">' +
      '      <button type="button" class="amzssa-action-btn primary" id="amzssa-cmb-run">🛋️ 一键生成组合沙发同场景实拍图</button>' +
      (isOnCanvas ? '      <button type="button" class="amzssa-action-btn" id="amzssa-cmb-seed-canvas">📌 建组合输入节点卡到当前画布</button>' : "") +
      "    </div>" +
      '    <div id="amzssa-cmb-res-wrap" style="display:none;margin-top:12px;">' +
      '      <div id="amzssa-cmb-progress" style="font-size:12.5px;font-weight:600;color:var(--amzssa-text-amber);margin-bottom:8px;"></div>' +
      '      <div class="amzssa-batch-var-grid" id="amzssa-cmb-res-grid"></div>' +
      '      <div class="amzssa-action-row" style="margin-top:10px;">' +
      '        <button type="button" class="amzssa-action-btn primary" id="amzssa-cmb-dl-all" disabled>⬇️ 下载组合实景图</button>' +
      (isOnCanvas ? '        <button type="button" class="amzssa-action-btn accent" id="amzssa-cmb-to-canvas" disabled>📌 插入当前无限画布</button>' : "") +
      '        <button type="button" class="amzssa-action-btn" id="amzssa-cmb-save-assets" disabled>✅ 存入「我的资产」</button>' +
      "      </div>" +
      "    </div>" +
      "  </div>" +
      "</div>";

    document.body.appendChild(backdrop);

    var tabAnglesBtn = backdrop.querySelector("#amzssa-ac-tab-angles");
    var tabComboBtn = backdrop.querySelector("#amzssa-ac-tab-combo");
    var paneAngles = backdrop.querySelector("#amzssa-ac-pane-angles");
    var paneCombo = backdrop.querySelector("#amzssa-ac-pane-combo");
    var draftBadgeEl = backdrop.querySelector("#amzssa-ac-draft-badge");
    var clearDraftBtn = backdrop.querySelector("#amzssa-ac-clear-draft");

    var AC_DRAFT_KEY = "angle_combo_studio_v1";
    var isHydratingDraft = true;
    var acDraftTimer = null;
    var acDraftDirty = false;
    var lastSavedAngDoneCount = 0;
    var lastSavedCmbDoneCount = 0;

    function buildACDraftPayload() {
      var angRatioEl = backdrop.querySelector("#amzssa-ang-ratio");
      var angNoteEl = backdrop.querySelector("#amzssa-ang-note");
      var cmbRatioEl = backdrop.querySelector("#amzssa-cmb-ratio");
      var cmbShotsEl = backdrop.querySelector("#amzssa-cmb-shots");
      var cmbNoteEl = backdrop.querySelector("#amzssa-cmb-note");
      var angDoneTasks = (angTasks || [])
        .filter(function (t) { return t && t.status === "done" && t.resultUrl; })
        .slice(0, 12)
        .map(function (t) {
          return {
            taskIdx: t.taskIdx,
            colorIdx: t.colorIdx,
            swatch: t.swatch ? { dataUrl: t.swatch.dataUrl, label: t.swatch.label } : null,
            angleIdx: t.angleIdx,
            roleKey: t.roleKey,
            zoneKey: t.zoneKey,
            angleUrl: t.angleUrl,
            angleSceneUrl: t.angleSceneUrl || "",
            status: "done",
            resultUrl: t.resultUrl,
            provider: t.provider || "",
          };
        });
      var cmbDoneResults = (cmbResults || [])
        .filter(function (t) { return t && t.status === "done" && t.resultUrl; })
        .slice(0, 12)
        .map(function (t) {
          return {
            colorIdx: t.colorIdx,
            shotIdx: t.shotIdx,
            swatch: t.swatch ? { dataUrl: t.swatch.dataUrl, label: t.swatch.label } : null,
            label: t.label || "",
            status: "done",
            resultUrl: t.resultUrl,
            provider: t.provider || "",
          };
        });
      return {
        v: 1,
        activeTab: activeTab,
        angMasterStyleId: angMasterStyleId,
        angRefMode: angRefMode,
        angSceneUrl: angSceneUrl || "",
        angSceneHint: angSceneHint || "",
        angSelectedPresetId: angSelectedPresetId || "",
        angRatio: angRatioEl ? angRatioEl.value : "1:1",
        angNote: angNoteEl ? angNoteEl.value : "",
        angItems: angItems.map(function (it) {
          return {
            dataUrl: it.dataUrl || "",
            roleKey: it.roleKey || "front",
            zoneKey: it.zoneKey || "living_center",
            zoneTouched: Boolean(it.zoneTouched),
            sceneUrl: it.sceneUrl || "",
          };
        }),
        angSwatches: angSwatches.map(function (sw) { return { dataUrl: sw.dataUrl || "", label: sw.label || "" }; }),
        angProps: angProps.map(function (pr) {
          return {
            dataUrl: pr.dataUrl || "",
            key: pr.key || "coffee-table",
            categoryZh: pr.categoryZh || "",
            categoryEn: pr.categoryEn || "",
            customText: pr.customText || "",
            placeKey: pr.placeKey || "auto",
            placeCustom: pr.placeCustom || "",
          };
        }),
        angRemoveSpec: { keys: (angRemoveSpec.keys || []).slice(), custom: angRemoveSpec.custom || "" },
        angEmptyRoomUrl: angEmptyRoomUrl || "",
        angAngleAnchors: Object.assign({}, angAngleAnchors),
        angDoneTasks: angDoneTasks,
        cmbPresetId: cmbPresetId,
        cmbMasterStyleId: cmbMasterStyleId,
        cmbSceneUrl: cmbSceneUrl || "",
        cmbSceneHint: cmbSceneHint || "",
        cmbSelectedPresetId: cmbSelectedPresetId || "",
        cmbRatio: cmbRatioEl ? cmbRatioEl.value : "16:9",
        cmbShots: cmbShotsEl ? cmbShotsEl.value : "1",
        cmbNote: cmbNoteEl ? cmbNoteEl.value : "",
        cmbItems: cmbItems.map(function (it) {
          return { dataUrl: it.dataUrl || "", roleKey: it.roleKey || "1-seater", customRole: Boolean(it.customRole) };
        }),
        cmbSwatches: cmbSwatches.map(function (sw) { return { dataUrl: sw.dataUrl || "", label: sw.label || "" }; }),
        cmbProps: cmbProps.map(function (pr) {
          return {
            dataUrl: pr.dataUrl || "",
            key: pr.key || "coffee-table",
            categoryZh: pr.categoryZh || "",
            categoryEn: pr.categoryEn || "",
            customText: pr.customText || "",
            placeKey: pr.placeKey || "auto",
            placeCustom: pr.placeCustom || "",
          };
        }),
        cmbRemoveSpec: { keys: (cmbRemoveSpec.keys || []).slice(), custom: cmbRemoveSpec.custom || "" },
        cmbShotAnchors: (cmbShotAnchors || ["", ""]).slice(0, 2),
        cmbDoneResults: cmbDoneResults,
      };
    }

    function countDraftImages(payload) {
      if (!payload) return 0;
      var cnt = 0;
      (payload.angItems || []).forEach(function (x) {
        if (x && x.dataUrl) cnt++;
        if (x && x.sceneUrl) cnt++;
      });
      if (payload.angSceneUrl) cnt++;
      cnt += (payload.angSwatches || []).length + (payload.angProps || []).length;
      cnt += (payload.cmbItems || []).length + (payload.cmbSwatches || []).length + (payload.cmbProps || []).length;
      if (payload.cmbSceneUrl) cnt++;
      return cnt;
    }

    function flushSaveACDraft() {
      if (isHydratingDraft) return;
      if (acDraftTimer) {
        clearTimeout(acDraftTimer);
        acDraftTimer = null;
      }
      acDraftDirty = false;
      var payload = buildACDraftPayload();
      var imgCnt = countDraftImages(payload);
      AMZSSADraftStore.set(AC_DRAFT_KEY, payload).then(function (ok) {
        if (ok && draftBadgeEl && document.getElementById("amzssa-active-modal")) {
          draftBadgeEl.textContent = imgCnt > 0
            ? ("💾 已自动保存 " + imgCnt + " 张素材（刷新不丢图）")
            : "💾 自动存草稿·刷新不丢图";
        }
      });
    }

    function scheduleSaveACDraft() {
      if (isHydratingDraft) return;
      acDraftDirty = true;
      if (acDraftTimer) clearTimeout(acDraftTimer);
      acDraftTimer = setTimeout(flushSaveACDraft, 180);
    }

    function onBeforeUnloadAC() {
      if (acDraftDirty && !isHydratingDraft) flushSaveACDraft();
    }
    window.addEventListener("beforeunload", onBeforeUnloadAC);

    function switchTab(t) {
      activeTab = t === "combo" ? "combo" : "angles";
      tabAnglesBtn.classList.toggle("active", activeTab === "angles");
      tabComboBtn.classList.toggle("active", activeTab === "combo");
      paneAngles.style.display = activeTab === "angles" ? "block" : "none";
      paneCombo.style.display = activeTab === "combo" ? "block" : "none";
      scheduleSaveACDraft();
    }
    tabAnglesBtn.addEventListener("click", function () { switchTab("angles"); });
    tabComboBtn.addEventListener("click", function () { switchTab("combo"); });

    function cleanupAC() {
      if (acDraftDirty && !isHydratingDraft) flushSaveACDraft();
      if (acDraftTimer) {
        clearTimeout(acDraftTimer);
        acDraftTimer = null;
      }
      angAborted = true;
      cmbAborted = true;
      window.removeEventListener("paste", onPasteAC);
      window.removeEventListener("beforeunload", onBeforeUnloadAC);
      backdrop.remove();
    }
    backdrop.querySelector("#amzssa-m-close").addEventListener("click", cleanupAC);
    backdrop.addEventListener("click", function (e) { if (e.target === backdrop) cleanupAC(); });

    function renderMiniPreview(container, dataUrl, onClear) {
      if (!container) return;
      if (!dataUrl) {
        container.style.display = "none";
        container.innerHTML = "";
        return;
      }
      container.style.display = "flex";
      container.style.alignItems = "center";
      container.style.gap = "8px";
      container.innerHTML =
        '<img src="' + escAC(dataUrl) + '" style="width:52px;height:40px;object-fit:cover;border-radius:6px;border:1px solid rgba(245,158,11,.45);background:#fff;" />' +
        '<span style="font-size:12px;color:var(--amzssa-text-emerald);flex:1;">✅ 已载入参考图</span>' +
        '<button type="button" class="amzssa-action-btn" data-clr="1" style="padding:2px 8px;font-size:12px;">移除</button>';
      container.querySelector('[data-clr="1"]').addEventListener("click", function (ev) {
        ev.stopPropagation();
        onClear();
      });
    }

    function normalizeSwatchLabel(rawName, idx) {
      var clean = String(rawName || "").replace(/\.[^.]+$/, "").trim();
      if (!clean || /剪贴板|粘贴|网页图片|image|paste|swatch/i.test(clean)) return "颜色 #" + (idx + 1);
      return clean.slice(0, 18);
    }

    function bindMultiSwatchSlot(cfg) {
      var list = cfg.list;
      var dropEl = backdrop.querySelector(cfg.dropSel);
      var fileEl = backdrop.querySelector(cfg.fileSel);
      var pickBtn = backdrop.querySelector(cfg.pickSel);
      var pasteHost = backdrop.querySelector(cfg.pasteSel);
      var chipsEl = backdrop.querySelector(cfg.chipsSel);
      var countEl = backdrop.querySelector(cfg.countSel);

      function renderChips() {
        if (countEl) {
          countEl.textContent = list.length ? ("已加 " + list.length + " 色（最多 8 色）") : "已加 0 色（原色）";
        }
        chipsEl.innerHTML = "";
        list.forEach(function (sw, idx) {
          var chip = document.createElement("div");
          chip.className = "amzssa-swatch-chip";
          chip.innerHTML =
            '<img src="' + escAC(sw.dataUrl) + '" alt="sw" />' +
            '<input type="text" class="amzssa-swatch-label-in" value="' + escAC(sw.label) + '" title="点击可修改颜色名称" />' +
            '<button type="button" title="移除该色卡">×</button>';
          chip.querySelector(".amzssa-swatch-label-in").addEventListener("input", function (ev) {
            sw.label = (ev.target.value || "").trim() || ("颜色 #" + (idx + 1));
            scheduleSaveACDraft();
          });
          chip.querySelector(".amzssa-swatch-label-in").addEventListener("click", function (ev) { ev.stopPropagation(); });
          chip.querySelector("button").addEventListener("click", function (ev) {
            ev.stopPropagation();
            list.splice(idx, 1);
            renderChips();
          });
          chipsEl.appendChild(chip);
        });
        if (typeof cfg.onChange === "function") cfg.onChange();
      }

      function addSwatch(dUrl, rawName) {
        if (!dUrl) return;
        if (list.length >= 8) {
          showToast("单次最多批量上传 8 张面料色卡");
          return;
        }
        list.push({ dataUrl: dUrl, label: normalizeSwatchLabel(rawName, list.length) });
        renderChips();
      }

      pasteHost.appendChild(createPasteBarElement({
        compact: true,
        placeholder: "📋 连续 Ctrl+V 贴多张色卡",
        onImage: function (u, name) { addSwatch(u, name); },
      }));
      pickBtn.addEventListener("click", function (e) { e.stopPropagation(); fileEl.click(); });
      dropEl.addEventListener("dragover", function (e) { e.preventDefault(); });
      dropEl.addEventListener("drop", async function (e) {
        e.preventDefault();
        var files = Array.from((e.dataTransfer && e.dataTransfer.files) || []);
        for (var i = 0; i < files.length && list.length < 8; i++) {
          if (files[i] && files[i].type && files[i].type.indexOf("image/") === 0) {
            addSwatch(await fileToDataUrl(files[i]), files[i].name);
          }
        }
      });
      fileEl.addEventListener("change", async function (e) {
        var files = Array.from((e.target && e.target.files) || []);
        for (var i = 0; i < files.length && list.length < 8; i++) {
          if (files[i] && files[i].type && files[i].type.indexOf("image/") === 0) {
            addSwatch(await fileToDataUrl(files[i]), files[i].name);
          }
        }
        fileEl.value = "";
      });

      return { addSwatch: addSwatch, renderChips: renderChips };
    }

    function resolvePropPreset(key, customText) {
      var found = AMZSSA_PROP_PRESETS.find(function (p) { return p.key === key; }) || AMZSSA_PROP_PRESETS[2];
      if (found.key === "custom") {
        var c = String(customText || "").trim();
        return { key: "custom", categoryZh: c || "自定义软装", categoryEn: c || "custom interior decor furniture or accent prop" };
      }
      return { key: found.key, categoryZh: found.zh, categoryEn: found.en };
    }

    function bindMultiPropSlot(cfg) {
      var list = cfg.list;
      var dropEl = backdrop.querySelector(cfg.dropSel);
      var catEl = backdrop.querySelector(cfg.catSel);
      var customEl = backdrop.querySelector(cfg.customSel);
      var fileEl = backdrop.querySelector(cfg.fileSel);
      var pickBtn = backdrop.querySelector(cfg.pickSel);
      var pasteHost = backdrop.querySelector(cfg.pasteSel);
      var chipsEl = backdrop.querySelector(cfg.chipsSel);
      var countEl = backdrop.querySelector(cfg.countSel);

      if (catEl && customEl) {
        catEl.addEventListener("change", function () {
          customEl.style.display = catEl.value === "custom" ? "block" : "none";
        });
      }

      function renderPropChips() {
        if (countEl) {
          countEl.textContent = list.length ? ("已加 " + list.length + " 件软装（最多 6 件 · 每件单点锁位防乱跑）") : "已加 0 件软装";
        }
        chipsEl.innerHTML = "";
        list.forEach(function (item, idx) {
          var chip = document.createElement("div");
          chip.className = "amzssa-ac-prop-chip";
          var opts = AMZSSA_PROP_PRESETS.map(function (p) {
            return '<option value="' + escAC(p.key) + '"' + (p.key === item.key ? " selected" : "") + ">" + escAC(p.zh) + "</option>";
          }).join("");
          var placeOpts = AMZSSA_PROP_PLACEMENTS.map(function (pl) {
            return '<option value="' + escAC(pl.key) + '"' + (pl.key === (item.placeKey || "auto") ? " selected" : "") + ">📍 " + escAC(pl.shortZh) + "</option>";
          }).join("");
          chip.innerHTML =
            '<img src="' + escAC(item.dataUrl) + '" alt="prop" />' +
            '<select class="amzssa-ac-prop-sel" title="切换该软装物品类型">' + opts + "</select>" +
            (item.key === "custom" ? '<input type="text" class="amzssa-ac-prop-cin" value="' + escAC(item.customText || "") + '" placeholder="物品名" />' : "") +
            '<select class="amzssa-ac-prop-place-sel" title="锁定该软装唯一摆放位置（严防重复/乱跑）">' + placeOpts + "</select>" +
            (item.placeKey === "custom" ? '<input type="text" class="amzssa-ac-prop-cin amzssa-ac-prop-pin" value="' + escAC(item.placeCustom || "") + '" placeholder="精确位置" />' : "") +
            '<button type="button" class="amzssa-ac-prop-del" title="移除该软装">×</button>';
          var sel = chip.querySelector(".amzssa-ac-prop-sel");
          sel.addEventListener("click", function (ev) { ev.stopPropagation(); });
          sel.addEventListener("change", function (ev) {
            var nextKey = ev.target.value;
            var resolved = resolvePropPreset(nextKey, item.customText);
            item.key = resolved.key;
            item.categoryZh = resolved.categoryZh;
            item.categoryEn = resolved.categoryEn;
            renderPropChips();
          });
          var cin = chip.querySelector(".amzssa-ac-prop-cin:not(.amzssa-ac-prop-pin)");
          if (cin) {
            cin.addEventListener("click", function (ev) { ev.stopPropagation(); });
            cin.addEventListener("input", function (ev) {
              item.customText = (ev.target.value || "").trim();
              var resolved = resolvePropPreset("custom", item.customText);
              item.categoryZh = resolved.categoryZh;
              item.categoryEn = resolved.categoryEn;
              scheduleSaveACDraft();
            });
          }
          var psel = chip.querySelector(".amzssa-ac-prop-place-sel");
          psel.addEventListener("click", function (ev) { ev.stopPropagation(); });
          psel.addEventListener("change", function (ev) {
            item.placeKey = ev.target.value || "auto";
            renderPropChips();
          });
          var pin = chip.querySelector(".amzssa-ac-prop-pin");
          if (pin) {
            pin.addEventListener("click", function (ev) { ev.stopPropagation(); });
            pin.addEventListener("input", function (ev) {
              item.placeCustom = (ev.target.value || "").trim();
              scheduleSaveACDraft();
            });
          }
          chip.querySelector(".amzssa-ac-prop-del").addEventListener("click", function (ev) {
            ev.stopPropagation();
            list.splice(idx, 1);
            renderPropChips();
          });
          chipsEl.appendChild(chip);
        });
        scheduleSaveACDraft();
      }

      function addProp(dUrl, overrideKey, overrideCustom, overridePlaceKey, overridePlaceCustom) {
        if (!dUrl) return;
        if (list.length >= 6) {
          showToast("单次最多添加 6 张替换软装图");
          return;
        }
        var useKey = overrideKey || (catEl && catEl.value) || "coffee-table";
        var useCustom = overrideCustom !== undefined ? overrideCustom : (customEl ? customEl.value : "");
        var resolved = resolvePropPreset(useKey, useCustom);
        list.push({
          dataUrl: dUrl,
          key: resolved.key,
          categoryZh: resolved.categoryZh,
          categoryEn: resolved.categoryEn,
          customText: String(useCustom || "").trim(),
          placeKey: overridePlaceKey || "auto",
          placeCustom: String(overridePlaceCustom || "").trim(),
        });
        renderPropChips();
      }

      pasteHost.appendChild(createPasteBarElement({
        compact: true,
        placeholder: "📋 Ctrl+V 粘贴软装图（可逐件改类型）",
        onImage: function (u) { addProp(u); },
      }));
      pickBtn.addEventListener("click", function (e) { e.stopPropagation(); fileEl.click(); });
      dropEl.addEventListener("dragover", function (e) { e.preventDefault(); e.stopPropagation(); });
      dropEl.addEventListener("drop", async function (e) {
        e.preventDefault();
        e.stopPropagation();
        var files = Array.from((e.dataTransfer && e.dataTransfer.files) || []);
        for (var i = 0; i < files.length && list.length < 6; i++) {
          if (files[i] && files[i].type && files[i].type.indexOf("image/") === 0) {
            addProp(await fileToDataUrl(files[i]));
          }
        }
      });
      fileEl.addEventListener("change", async function (e) {
        var files = Array.from((e.target && e.target.files) || []);
        for (var i = 0; i < files.length && list.length < 6; i++) {
          if (files[i] && files[i].type && files[i].type.indexOf("image/") === 0) {
            addProp(await fileToDataUrl(files[i]));
          }
        }
        fileEl.value = "";
      });

      return { addProp: addProp, renderPropChips: renderPropChips };
    }

    function bindRemovePropsBar(specObj, chipsSel, customSel, countSel) {
      var chipsWrap = backdrop.querySelector(chipsSel);
      var customIn = backdrop.querySelector(customSel);
      var countEl = backdrop.querySelector(countSel);
      function sync() {
        var cnt = countRemoveProps(specObj);
        if (countEl) countEl.textContent = cnt ? ("已选 " + cnt + " 项将彻底擦除") : "未选";
        if (chipsWrap) {
          chipsWrap.querySelectorAll("[data-rm-id]").forEach(function (btn) {
            var id = btn.getAttribute("data-rm-id");
            btn.classList.toggle("active", specObj.keys.indexOf(id) >= 0);
          });
        }
        if (customIn && customIn.value !== specObj.custom) customIn.value = specObj.custom;
      }
      if (chipsWrap) {
        chipsWrap.querySelectorAll("[data-rm-id]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var id = btn.getAttribute("data-rm-id");
            var ix = specObj.keys.indexOf(id);
            if (ix >= 0) specObj.keys.splice(ix, 1);
            else specObj.keys.push(id);
            sync();
            scheduleSaveACDraft();
          });
        });
      }
      if (customIn) {
        customIn.addEventListener("input", function () {
          specObj.custom = (customIn.value || "").trim();
          var cnt = countRemoveProps(specObj);
          if (countEl) countEl.textContent = cnt ? ("已选 " + cnt + " 项将彻底擦除") : "未选";
          scheduleSaveACDraft();
        });
      }
      sync();
      return { sync: sync };
    }

    var angRmCtrl = bindRemovePropsBar(angRemoveSpec, "#amzssa-ang-rm-chips", "#amzssa-ang-rm-custom", "#amzssa-ang-rm-count");
    var cmbRmCtrl = bindRemovePropsBar(cmbRemoveSpec, "#amzssa-cmb-rm-chips", "#amzssa-cmb-rm-custom", "#amzssa-cmb-rm-count");

    function appendPropRoles(imgsArr, rolesArr, propList) {
      if (!Array.isArray(propList) || !propList.length) return;
      propList.forEach(function (p) {
        if (!p || !p.dataUrl) return;
        var pl = resolvePropPlacement(p.placeKey || "auto", p.placeCustom || "");
        imgsArr.push(p.dataUrl);
        rolesArr.push(
          "- Reference Image #" + imgsArr.length + " (SINGLE-INSTANCE DECOR PROP REPLACEMENT — " + p.categoryZh + " / " + p.categoryEn + " | EXACT PLACEMENT LOCK: " + pl.en + "): Place or replace the room's " + p.categoryEn + " with THIS EXACT item's design, material, color, and proportions ONLY ONCE at the exact specified location above! STRICTLY FORBIDDEN to duplicate/clone extra copies onto other walls/corners, STRICTLY FORBIDDEN to convert a tabletop/floor lamp into ceiling pendant lights, and do NOT add any extra sofa or seating."
        );
      });
    }

    // ---------- TAB 1: ANGLES LOGIC ----------
    var angCountEl = backdrop.querySelector("#amzssa-ang-count");
    var angGridEl = backdrop.querySelector("#amzssa-ang-grid");
    var angFileIn = backdrop.querySelector("#amzssa-ang-file");
    var angSceneFileIn = backdrop.querySelector("#amzssa-ang-scene-file");
    var angScenePrev = backdrop.querySelector("#amzssa-ang-scene-preview");
    var angSwatchTip = backdrop.querySelector("#amzssa-ang-swatch-tip");
    var angRunBtn = backdrop.querySelector("#amzssa-ang-run");
    var angResWrap = backdrop.querySelector("#amzssa-ang-res-wrap");
    var angProgEl = backdrop.querySelector("#amzssa-ang-progress");
    var angResGrid = backdrop.querySelector("#amzssa-ang-res-grid");
    var angDlAllBtn = backdrop.querySelector("#amzssa-ang-dl-all");
    var angToCanvasBtn = backdrop.querySelector("#amzssa-ang-to-canvas");
    var angSaveBtn = backdrop.querySelector("#amzssa-ang-save-assets");

    function getAngleOpt(key) {
      return AMZSSA_ANGLE_ROLE_OPTIONS.find(function (o) { return o.key === key; }) || AMZSSA_ANGLE_ROLE_OPTIONS[0];
    }

    function getMasterStyleOpt(id) {
      return AMZSSA_MASTER_STYLE_PRESETS.find(function (o) { return o.id === id; }) || AMZSSA_MASTER_STYLE_PRESETS[0];
    }

    function getAngleZoneOpt(key) {
      return AMZSSA_ANGLE_ZONE_OPTIONS.find(function (o) { return o.key === key; }) || AMZSSA_ANGLE_ZONE_OPTIONS[0];
    }

    backdrop.querySelectorAll("#amzssa-ang-style-bar [data-master-style]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        angMasterStyleId = btn.getAttribute("data-master-style") || "modern-minimal";
        backdrop.querySelectorAll("#amzssa-ang-style-bar [data-master-style]").forEach(function (b) {
          b.classList.toggle("active", b.getAttribute("data-master-style") === angMasterStyleId);
        });
        var noteEl = backdrop.querySelector("#amzssa-ang-note");
        if (noteEl) {
          noteEl.classList.toggle("amzssa-custom-style-focus", angMasterStyleId === "custom-style");
          if (angMasterStyleId === "custom-style") {
            noteEl.placeholder = "✏️ 请输入您想锁定的自定义总风格（如：中古胡桃木极简风、侘寂奶油微水泥风、亮白极简阳光客厅）";
            noteEl.focus();
          }
        }
        scheduleSaveACDraft();
      });
    });

    backdrop.querySelectorAll("#amzssa-ang-ref-mode-bar [data-ref-mode]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        angRefMode = btn.getAttribute("data-ref-mode") === "keep_ref_style" ? "keep_ref_style" : "restyle_to_master";
        backdrop.querySelectorAll("#amzssa-ang-ref-mode-bar [data-ref-mode]").forEach(function (b) {
          b.classList.toggle("active", b.getAttribute("data-ref-mode") === angRefMode);
        });
        renderAngCards();
      });
    });

    backdrop.querySelectorAll("#amzssa-cmb-style-bar [data-cmb-master-style]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        cmbMasterStyleId = btn.getAttribute("data-cmb-master-style") || "auto-follow";
        backdrop.querySelectorAll("#amzssa-cmb-style-bar [data-cmb-master-style]").forEach(function (b) {
          b.classList.toggle("active", b.getAttribute("data-cmb-master-style") === cmbMasterStyleId);
        });
        var cmbNoteEl = backdrop.querySelector("#amzssa-cmb-note");
        if (cmbNoteEl && cmbMasterStyleId === "custom-style") {
          cmbNoteEl.classList.add("amzssa-custom-style-focus");
          cmbNoteEl.focus();
        } else if (cmbNoteEl) {
          cmbNoteEl.classList.remove("amzssa-custom-style-focus");
        }
        scheduleSaveACDraft();
      });
    });

    backdrop.querySelector("#amzssa-ang-auto-zones").addEventListener("click", function (ev) {
      ev.stopPropagation();
      if (!angItems.length) {
        showToast("请先上传 2～6 张产品不同角度图");
        return;
      }
      angItems.forEach(function (it, idx) {
        if (idx === 0 || it.roleKey === "front") it.zoneKey = "living_center";
        else if (it.roleKey === "back") it.zoneKey = "open_plan";
        else if (it.roleKey === "detail") it.zoneKey = "same_orbit";
        else it.zoneKey = "window_corner";
        it.zoneTouched = true;
      });
      renderAngCards();
      showToast("✨ 已按「正面摆客厅主位 + 侧/斜角摆落地窗边角落」自动配置空间视角！", 3600);
    });

    function syncAngSummary() {
      var aCnt = angItems.length;
      var sCnt = angSwatches.length;
      if (sCnt >= 2) {
        var total = sCnt * Math.max(aCnt, 1);
        angSwatchTip.style.display = "block";
        angSwatchTip.innerHTML =
          aCnt >= 2
            ? "✨ 多色卡矩阵已启用：将锁死同一客厅与每个机位，一次性批量生成 <b>" + sCnt + " 色 × " + aCnt + " 角度 = " + total + " 张</b>同场景全套图！"
            : "✨ 已添加 <b>" + sCnt + " 张面料色卡</b>：传完 2～6 个产品角度后，将自动锁死同一客厅批量输出全部颜色 × 全部角度套图！";
      } else {
        angSwatchTip.style.display = "none";
      }
      if (!angRunBtn.disabled) {
        if (sCnt >= 2 && aCnt >= 2) {
          angRunBtn.textContent = "📐 一键锁同客厅 · 批量生成 " + sCnt + " 色 × " + aCnt + " 角度 = " + (sCnt * aCnt) + " 张全套图";
        } else if (sCnt === 1 && aCnt >= 2) {
          angRunBtn.textContent = "📐 一键锁同客厅 · 按色卡批量生成 " + aCnt + " 个角度同场景图";
        } else {
          angRunBtn.textContent = "📐 一键锁同客厅 · 批量生成全套多角度同场景图";
        }
      }
    }

    var angSwatchCtrl = bindMultiSwatchSlot({
      list: angSwatches,
      dropSel: "#amzssa-ang-swatch-drop",
      fileSel: "#amzssa-ang-swatch-file",
      pickSel: "#amzssa-ang-swatch-pick",
      pasteSel: "#amzssa-ang-swatch-paste",
      chipsSel: "#amzssa-ang-swatch-chips",
      countSel: "#amzssa-ang-swatch-count",
      onChange: function () { syncAngSummary(); scheduleSaveACDraft(); },
    });

    var angPropCtrl = bindMultiPropSlot({
      list: angProps,
      dropSel: "#amzssa-ang-prop-drop",
      catSel: "#amzssa-ang-prop-cat",
      customSel: "#amzssa-ang-prop-custom",
      fileSel: "#amzssa-ang-prop-file",
      pickSel: "#amzssa-ang-prop-pick",
      pasteSel: "#amzssa-ang-prop-paste",
      chipsSel: "#amzssa-ang-prop-chips",
      countSel: "#amzssa-ang-prop-count",
    });

    function renderAngCards() {
      var refCnt = angItems.filter(function (x) { return Boolean(x.sceneUrl); }).length;
      angCountEl.textContent = "已添加 " + angItems.length + " 个角度" + (refCnt ? ("（" + refCnt + " 个已配专属视角图）") : "（建议 2～6 张）");
      angGridEl.innerHTML = "";
      angItems.forEach(function (it, idx) {
        var card = document.createElement("div");
        card.className = "amzssa-mp-sofa-card";
        var optsHtml = AMZSSA_ANGLE_ROLE_OPTIONS.map(function (o) {
          return '<option value="' + escAC(o.key) + '"' + (o.key === it.roleKey ? " selected" : "") + ">" + escAC(o.labelZh) + "</option>";
        }).join("");
        var zoneOptsHtml = AMZSSA_ANGLE_ZONE_OPTIONS.map(function (z) {
          return '<option value="' + escAC(z.key) + '"' + (z.key === it.zoneKey ? " selected" : "") + ">" + escAC(z.labelZh) + "</option>";
        }).join("");
        var isPasteArmed = activeAngRefPasteIdx === idx;
        var refSlotHtml = it.sceneUrl
          ? '<div class="amzssa-ang-ref-slot has-ref">' +
            '  <img class="amzssa-ang-ref-thumb" src="' + escAC(it.sceneUrl) + '" alt="ref" />' +
            '  <span class="amzssa-ang-ref-ok">' + (angRefMode === "restyle_to_master" ? "✅ 仅借透视·重绘总风格" : "✅ 沿用本图原装修风格") + "</span>" +
            '  <button type="button" class="amzssa-ang-ref-clr" title="移除本角度空间参考图">×</button>' +
            "</div>"
          : '<div class="amzssa-ang-ref-slot' + (isPasteArmed ? " is-armed" : "") + '">' +
            '  <button type="button" class="amzssa-ang-ref-btn" data-pick-ref="1" title="上传或拖入此角度专属空间视角参考图（如窗边角落侧面参考图）">📷 +本视角图</button>' +
            '  <button type="button" class="amzssa-ang-ref-btn" data-paste-ref="1" title="直接从剪贴板贴入此角度空间视角参考图">' + (isPasteArmed ? "按 Ctrl+V" : "📋 贴图") + "</button>" +
            '  <input type="file" class="amzssa-ang-ref-file" accept="image/*" style="display:none" />' +
            "</div>";

        card.innerHTML =
          '<span class="amzssa-mp-badge">角度 #' + (idx + 1) + "</span>" +
          '<button type="button" class="amzssa-mp-del" title="移除">×</button>' +
          '<img src="' + escAC(it.dataUrl) + '" alt="angle" />' +
          '<select class="amzssa-mp-role-sel" title="产品拍摄角度">' + optsHtml + "</select>" +
          '<select class="amzssa-mp-role-sel amzssa-ang-zone-sel" title="该角度摆放的空间位置">' + zoneOptsHtml + "</select>" +
          refSlotHtml;

        card.querySelector(".amzssa-mp-role-sel").addEventListener("change", function (ev) {
          it.roleKey = ev.target.value;
          if (!it.zoneTouched) {
            var optObj = getAngleOpt(it.roleKey);
            it.zoneKey = optObj.defaultZone || "living_center";
            renderAngCards();
          } else {
            scheduleSaveACDraft();
          }
        });
        card.querySelector(".amzssa-mp-role-sel").addEventListener("click", function (ev) { ev.stopPropagation(); });
        card.querySelector(".amzssa-ang-zone-sel").addEventListener("change", function (ev) {
          it.zoneKey = ev.target.value;
          it.zoneTouched = true;
          scheduleSaveACDraft();
        });
        card.querySelector(".amzssa-ang-zone-sel").addEventListener("click", function (ev) { ev.stopPropagation(); });
        card.querySelector(".amzssa-mp-del").addEventListener("click", function (ev) {
          ev.stopPropagation();
          if (activeAngRefPasteIdx === idx) activeAngRefPasteIdx = -1;
          else if (activeAngRefPasteIdx > idx) activeAngRefPasteIdx--;
          angItems.splice(idx, 1);
          renderAngCards();
        });

        var refSlot = card.querySelector(".amzssa-ang-ref-slot");
        if (refSlot) {
          refSlot.addEventListener("dragover", function (ev) { ev.preventDefault(); ev.stopPropagation(); });
          refSlot.addEventListener("drop", async function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            var f = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
            if (f && f.type && f.type.indexOf("image/") === 0) {
              it.sceneUrl = await fileToDataUrl(f);
              activeAngRefPasteIdx = -1;
              renderAngCards();
              showToast("✅ 已为「角度 #" + (idx + 1) + "」绑定专属空间视角参考图！");
            }
          });
        }
        var clrRefBtn = card.querySelector(".amzssa-ang-ref-clr");
        if (clrRefBtn) {
          clrRefBtn.addEventListener("click", function (ev) {
            ev.stopPropagation();
            it.sceneUrl = "";
            renderAngCards();
          });
        }
        var pickRefBtn = card.querySelector('[data-pick-ref="1"]');
        var refFileIn = card.querySelector(".amzssa-ang-ref-file");
        if (pickRefBtn && refFileIn) {
          pickRefBtn.addEventListener("click", function (ev) { ev.stopPropagation(); refFileIn.click(); });
          refFileIn.addEventListener("click", function (ev) { ev.stopPropagation(); });
          refFileIn.addEventListener("change", async function (ev) {
            var f = ev.target && ev.target.files && ev.target.files[0];
            if (f) {
              it.sceneUrl = await fileToDataUrl(f);
              activeAngRefPasteIdx = -1;
              renderAngCards();
              showToast("✅ 已为「角度 #" + (idx + 1) + "」上传专属空间视角参考图！");
            }
            refFileIn.value = "";
          });
        }
        var pasteRefBtn = card.querySelector('[data-paste-ref="1"]');
        if (pasteRefBtn) {
          pasteRefBtn.addEventListener("click", async function (ev) {
            ev.stopPropagation();
            if (navigator.clipboard && typeof navigator.clipboard.read === "function") {
              try {
                var items = await navigator.clipboard.read();
                for (var ci = 0; ci < items.length; ci++) {
                  var imgType = (items[ci].types || []).find(function (t) { return t.indexOf("image/") === 0; });
                  if (imgType) {
                    var blob = await items[ci].getType(imgType);
                    it.sceneUrl = await fileToDataUrl(blob);
                    activeAngRefPasteIdx = -1;
                    renderAngCards();
                    showToast("✅ 已直接粘贴「角度 #" + (idx + 1) + "」专属空间视角参考图！");
                    return;
                  }
                }
              } catch (_) {}
            }
            activeAngRefPasteIdx = activeAngRefPasteIdx === idx ? -1 : idx;
            renderAngCards();
            if (activeAngRefPasteIdx === idx) {
              showToast("📋 请按 Ctrl + V，图片将直接贴入「角度 #" + (idx + 1) + "」的空间视角参考框！", 3800);
            }
          });
        }

        angGridEl.appendChild(card);
      });
      syncAngSummary();
      scheduleSaveACDraft();
    }

    function addAnglePhoto(dUrl) {
      if (!dUrl) return;
      if (angItems.length >= 6) {
        showToast("单套多角度最多支持 6 个角度");
        return;
      }
      var nextOpt = AMZSSA_ANGLE_ROLE_OPTIONS[Math.min(angItems.length, AMZSSA_ANGLE_ROLE_OPTIONS.length - 1)];
      angItems.push({
        dataUrl: dUrl,
        roleKey: nextOpt.key,
        zoneKey: nextOpt.defaultZone || "living_center",
        zoneTouched: false,
        sceneUrl: "",
      });
      renderAngCards();
    }

    wireSkuQuickPicker(backdrop, "amzssa-ac", {
      mode: "multi-angle",
      initialSku: acOpts.initialSku || "",
      autoApplyInitial: Boolean(acOpts.initialSku),
      onApply: async function (item, chosenSlot, api) {
        var angleSlots = [
          { slot: "01_front", roleKey: "front" },
          { slot: "02_left30", roleKey: "three_quarter" },
          { slot: "03_right30", roleKey: "three_quarter" },
          { slot: "04_side90", roleKey: "side" },
          { slot: "05_back", roleKey: "back" },
        ];
        var loadedAngles = [];
        for (var i = 0; i < angleSlots.length; i++) {
          var as = angleSlots[i];
          if (item.slots && item.slots[as.slot]) {
            var dUrl = await api.fetchSlot(as.slot);
            var optObj = getAngleOpt(as.roleKey);
            loadedAngles.push({
              dataUrl: dUrl,
              roleKey: optObj.key,
              zoneKey: optObj.defaultZone || "living_center",
              zoneTouched: false,
              sceneUrl: "",
            });
          }
        }
        if (!loadedAngles.length && chosenSlot) {
          var fbUrl = await api.fetchSlot(chosenSlot);
          loadedAngles.push({
            dataUrl: fbUrl,
            roleKey: "front",
            zoneKey: "living_center",
            zoneTouched: false,
            sceneUrl: "",
          });
        }
        if (loadedAngles.length) {
          angItems.length = 0;
          loadedAngles.forEach(function (a) { angItems.push(a); });
          renderAngCards();
        }
        var loadedSwatch = false;
        if (item.slots && item.slots["07_swatch_flat"]) {
          var swUrl = await api.fetchSlot("07_swatch_flat");
          angSwatches.length = 0;
          angSwatchCtrl.addSwatch(swUrl, item.colorZh || item.colorEn || item.sku);
          loadedSwatch = true;
        }
        if (api.dimSpec) saveActiveDimSpec(api.dimSpec);
        var angNoteEl = backdrop.querySelector("#amzssa-ang-note");
        if (angNoteEl && api.notesSummary && !angNoteEl.value.trim()) {
          angNoteEl.value = api.notesSummary;
        }
        showToast(
          "已从 SKU 母库带入【" +
            item.sku +
            "】：" +
            loadedAngles.length +
            " 个角度原图" +
            (loadedSwatch ? " + 07面料微距色卡" : "") +
            (api.dimSpec ? " + 已锁尺寸 " + formatDimSummaryZh(api.dimSpec) : ""),
          4800
        );
      },
    });

    backdrop.querySelector("#amzssa-ang-paste-host").appendChild(createPasteBarElement({
      compact: true,
      placeholder: "📋 免下载：连续 Ctrl+V 或右键粘贴产品各角度图",
      onImage: function (dUrl) { addAnglePhoto(dUrl); },
    }));
    backdrop.querySelector("#amzssa-ang-pick").addEventListener("click", function (e) { e.stopPropagation(); angFileIn.click(); });
    backdrop.querySelector("#amzssa-ang-drop").addEventListener("dragover", function (e) { e.preventDefault(); });
    backdrop.querySelector("#amzssa-ang-drop").addEventListener("drop", async function (e) {
      e.preventDefault();
      var files = Array.from((e.dataTransfer && e.dataTransfer.files) || []);
      for (var i = 0; i < files.length && angItems.length < 6; i++) {
        if (files[i] && files[i].type && files[i].type.indexOf("image/") === 0) addAnglePhoto(await fileToDataUrl(files[i]));
      }
    });
    angFileIn.addEventListener("change", async function (e) {
      var files = Array.from((e.target && e.target.files) || []);
      for (var i = 0; i < files.length && angItems.length < 6; i++) {
        if (files[i] && files[i].type && files[i].type.indexOf("image/") === 0) addAnglePhoto(await fileToDataUrl(files[i]));
      }
      angFileIn.value = "";
    });

    function setAngScene(url) {
      angSceneUrl = url || "";
      renderMiniPreview(angScenePrev, angSceneUrl, function () { setAngScene(""); });
      scheduleSaveACDraft();
    }
    backdrop.querySelector("#amzssa-ang-scene-paste").appendChild(createPasteBarElement({
      compact: true,
      placeholder: "📋 粘贴目标客厅图",
      onImage: function (u) { setAngScene(u); },
    }));
    backdrop.querySelector("#amzssa-ang-scene-pick").addEventListener("click", function (e) { e.stopPropagation(); angSceneFileIn.click(); });
    angSceneFileIn.addEventListener("change", async function (e) {
      var f = e.target && e.target.files && e.target.files[0];
      if (f) setAngScene(await fileToDataUrl(f));
      angSceneFileIn.value = "";
    });
    backdrop.querySelectorAll("#amzssa-ang-scene-strip [data-scene-preset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var pid = btn.getAttribute("data-scene-preset") || "";
        angSelectedPresetId = angSelectedPresetId === pid ? "" : pid;
        var found = AMZSSA_SCENE_QUICK_PRESETS.find(function (p) { return p.id === angSelectedPresetId; });
        angSceneHint = found ? found.hint : "";
        backdrop.querySelectorAll("#amzssa-ang-scene-strip [data-scene-preset]").forEach(function (b) {
          b.classList.toggle("active", b.getAttribute("data-scene-preset") === angSelectedPresetId);
        });
        scheduleSaveACDraft();
      });
    });
    backdrop.querySelector("#amzssa-ang-ratio").addEventListener("change", scheduleSaveACDraft);
    backdrop.querySelector("#amzssa-ang-note").addEventListener("input", scheduleSaveACDraft);

    function renderAngResults() {
      var done = angTasks.filter(function (x) { return x.status === "done" && x.resultUrl; }).length;
      var fail = angTasks.filter(function (x) { return x.status === "error"; }).length;
      var running = angTasks.filter(function (x) { return x.status === "running"; }).length;
      angDlAllBtn.disabled = done === 0;
      if (angToCanvasBtn) angToCanvasBtn.disabled = done === 0;
      angSaveBtn.disabled = done === 0;
      if (done + fail === angTasks.length && running === 0 && angTasks.length > 0) {
        angProgEl.innerHTML = "✅ 同场景多角度套图已完成：成功 <b>" + done + " / " + angTasks.length + "</b> 张" + (fail ? "（失败 " + fail + " 张，可单张重出）" : "（全部严格单件呈现、零多角度重影，统一总风格与软装！）");
      } else if (running === 0 && done === 0 && !angEmptyRoomUrl && angItems.filter(function (it) { return !it.sceneUrl; }).length >= 2) {
        angProgEl.innerHTML = "🏠 正在先构建<b>统一无沙发空房母景</b>（锁定总风格与软装，彻底杜绝同一张图出现多个产品角度）…";
      } else {
        angProgEl.innerHTML = "📐 房间总风格与防重影锁已就绪！正在批量生成各角度与颜色变体：已完成 <b>" + done + " / " + angTasks.length + "</b> 张…";
      }
      angResGrid.innerHTML = "";
      angTasks.forEach(function (task) {
        var opt = getAngleOpt(task.roleKey);
        var zOpt = getAngleZoneOpt(task.zoneKey);
        var card = document.createElement("div");
        card.className = "amzssa-batch-var-card";
        var body = "";
        if (task.status === "done" && task.resultUrl) {
          body = '<img class="amzssa-bv-img" src="' + escAC(task.resultUrl) + '" alt="angle-out" />';
        } else if (task.status === "running") {
          var subHint = task.colorIdx === 0
            ? (task.angleSceneUrl
              ? ("锁本视角参考图 · 严格单件 · " + zOpt.shortZh)
              : ("无沙发统一空房置入 · " + zOpt.shortZh))
            : ("锁同机位换色：" + (task.swatch ? task.swatch.label : ""));
          body = '<div class="amzssa-bv-placeholder">⏳ 生成中…<br/><small>' + escAC(subHint) + "</small></div>";
        } else if (task.status === "error") {
          body = '<div class="amzssa-bv-placeholder err">❌ 生成失败<br/><small>' + escAC(String(task.error || "").slice(0, 80)) + "</small></div>";
        } else {
          body = '<div class="amzssa-bv-placeholder">🕒 等待空房总风格锚定…</div>';
        }
        var thumbSrc = task.swatch ? task.swatch.dataUrl : task.angleUrl;
        var cardTitle = task.swatch
          ? ("[" + task.swatch.label + "] #" + (task.angleIdx + 1) + " " + opt.labelZh + " · " + zOpt.shortZh)
          : ("#" + (task.angleIdx + 1) + " " + opt.labelZh + " · " + zOpt.shortZh);
        card.innerHTML =
          body +
          '<div class="amzssa-bv-meta">' +
          '  <div style="display:flex;align-items:center;gap:6px;min-width:0;">' +
          '    <img src="' + escAC(thumbSrc) + '" class="amzssa-bv-sw" />' +
          '    <span class="amzssa-bv-name" title="' + escAC(cardTitle) + '">' + escAC(cardTitle) + "</span>" +
          "  </div>" +
          '  <div style="display:flex;gap:5px;flex-shrink:0;">' +
          '    <button type="button" class="amzssa-action-btn" data-act="retry" style="padding:3px 7px;font-size:12px;"' + (task.status === "running" ? " disabled" : "") + ">🔄 重出</button>" +
          (task.resultUrl ? '    <button type="button" class="amzssa-action-btn primary" data-act="dl" style="padding:3px 7px;font-size:12px;">⬇️</button>' : "") +
          "  </div>" +
          "</div>";
        card.querySelector('[data-act="retry"]').addEventListener("click", function () { runAngTask(task); });
        var dlB = card.querySelector('[data-act="dl"]');
        if (dlB) {
          dlB.addEventListener("click", function () {
            var safeCol = task.swatch ? ("_" + task.swatch.label.replace(/[^\w\u4e00-\u9fa5-]+/g, "_")) : "";
            triggerDataUrlDownload(task.resultUrl, "卖家互助团多角度同场景" + safeCol + "_" + (task.angleIdx + 1) + "_" + task.roleKey + "_" + task.zoneKey + ".png");
          });
        }
        angResGrid.appendChild(card);
      });
      if (done > 0 && done !== lastSavedAngDoneCount) {
        lastSavedAngDoneCount = done;
        scheduleSaveACDraft();
      }
    }

    function buildMasterStyleDesc() {
      var masterStyle = getMasterStyleOpt(angMasterStyleId);
      var note = (backdrop.querySelector("#amzssa-ang-note").value || "").trim();
      return [masterStyle.styleEn, angSceneHint, note].filter(Boolean).join("; ") ||
        "a warm sunlit contemporary modern minimalist North American residence with matte warm-white walls, pale oak floors, neutral wool rug, and soft natural window daylight";
    }

    async function ensureEmptyMasterRoomAnchor() {
      if (angEmptyRoomUrl || angAborted) return null;
      var ratio = backdrop.querySelector("#amzssa-ang-ratio").value || "1:1";
      var masterStyleDesc = buildMasterStyleDesc();
      var restyleMode = angRefMode !== "keep_ref_style";
      angProgEl.innerHTML = restyleMode
        ? "🏠 正在先构建<b>【锁定总风格】统一无沙发空房母景</b>（后续所有角度即使传了不同风格参考图，也只借透视、100% 强制重绘为本总风格）…"
        : "🏠 正在先构建<b>统一无沙发空房母景</b>（锁定原参考图房间与软装，彻底杜绝同一张图出现多个产品角度）…";
      var eImgs = [];
      var eRoles = [];
      if (angSceneUrl) {
        if (restyleMode) {
          var globalBlueprint = await buildPerspectiveStructureBlueprintDataUrl(angSceneUrl);
          eImgs.push(globalBlueprint);
          eRoles.push(
            "- Reference Image #1 (MONOCHROME 3D SPATIAL PERSPECTIVE & ARCHITECTURAL LAYOUT BLUEPRINT ONLY — DO NOT COPY GRAYSCALE OR OLD DECOR STYLE): Adopt ONLY the 3D camera height, horizon line, floor vanishing lines, and wall/window spatial geometry from Image #1. 100% REDESIGN, RE-MATERIALIZE, AND RE-COLOR every wall finish, floor wood plank, window frame, curtain, rug, lighting, and decor strictly into FULL-COLOR [" + masterStyleDesc + "]! Output a vibrant FULL-COLOR natural-daylight architectural photograph (STRICTLY FORBIDDEN to output black-and-white or sketch aesthetics), and 100% ERASE any central sofa, chair, or seating so the seating area is completely open."
          );
        } else {
          eImgs.push(angSceneUrl);
          eRoles.push("- Reference Image #1 (ARCHITECTURAL ROOM & LIGHTING TEMPLATE): Preserve this exact room's wall paint, floor wood planks, window architecture, daylight mood, and spatial style, EXCEPT 100% cleanly ERASE and REMOVE any central sofa, couch, loveseat, or armchair so the floor/rug seating area is completely empty and open.");
        }
      }
      appendPropRoles(eImgs, eRoles, angProps);
      var propText = angProps.length
        ? ("\nAlso neatly stage the requested decor props (" + angProps.map(function (p) { return p.categoryEn + " @ " + resolvePropPlacement(p.placeKey, p.placeCustom).shortZh; }).join(", ") + ") ONLY ONCE each at their specified perimeter/wall/table spot without blocking the open central sofa placement space.")
        : "";
      var angRmDir = buildRemovePropsDirective(angRemoveSpec);
      var pEmpty =
        (restyleMode
          ? "[ABSOLUTE #1 MASTER INTERIOR STYLE LOCK — FULL-COLOR ARCHITECTURAL PHOTOGRAPH: " + masterStyleDesc + "]\n\n"
          : "") +
        "Photorealistic FULL-COLOR architectural interior photograph (" + ratio + " aspect ratio) of an EMPTY-CENTER, 100% SOFA-FREE " + masterStyleDesc + " living space, prepared as a clean architectural backdrop for future single-sofa staging." + propText + "\n\n" +
        (eRoles.length ? ("[MULTI-IMAGE ROLE BINDING]\n" + eRoles.join("\n") + "\n\n") : "") +
        (angRmDir ? (angRmDir + "\n\n") : "") +
        "ABSOLUTE RULES:\n1. STRICTLY ZERO sofa, ZERO couch, ZERO armchair, ZERO loveseat, ZERO seating furniture anywhere in the frame — leave the main area rug and oak floor seating zone 100% empty and unobstructed.\n2. Establish ultra-consistent FULL-COLOR wall finish, wide-plank floor tone, sleek window frame design, and crisp natural daylight strictly matching the Locked Master Style above (NEVER black-and-white or grayscale!).\n3. Single full-frame interior photograph, ZERO text, ZERO watermarks.";
      try {
        var r = await callUnifiedImageGenerate({ prompt: pEmpty, images: eImgs, aspectRatio: ratio, imageSize: "1K", preferFast: true });
        if (!angAborted && r && r.dataUrl) {
          angEmptyRoomUrl = r.dataUrl;
          return r;
        }
      } catch (err) {
        console.warn("[amzssa] Empty master room anchor skipped:", err);
      }
      return null;
    }

    async function runAngTask(task) {
      if (!task || angAborted) return null;
      var opt = getAngleOpt(task.roleKey);
      var zOpt = getAngleZoneOpt(task.zoneKey);
      var ratio = backdrop.querySelector("#amzssa-ang-ratio").value || "1:1";
      var dimDir = buildDimensionLockDirective(getActiveDimSpec(), "image", "");
      var angRmDir = buildRemovePropsDirective(angRemoveSpec);
      var masterStyleDesc = buildMasterStyleDesc();
      var restyleMode = angRefMode !== "keep_ref_style";
      var SINGLE_SOFA_LAW =
        "STRICT SINGLE-PRODUCT & ANTI-COLLAGE LAW: Output ONE single unified full-frame photograph containing ONLY ONE (1) single unit of the Hero Product, viewed ONLY from the single camera angle of Reference Image #1 (" + opt.badge + "). Completely ERASE any pre-existing sofa/chair in any room reference. STRICTLY FORBIDDEN to render two sofas, a second sofa angle, multiple views of the product, inset thumbnails, or split-screen panels in one image!";

      task.status = "running";
      task.error = "";
      renderAngResults();
      try {
        var res;
        if (task.colorIdx === 0) {
          if (task.angleSceneUrl) {
            if (restyleMode) {
              // Path 1A (v5.37 Master-Style Restyle Lock): Strip 100% RGB colors from angleSceneUrl into a monochrome 3D perspective blueprint + pair with full-color sofa-free Master Style anchor!
              var perspBlueprintUrl = await buildPerspectiveStructureBlueprintDataUrl(task.angleSceneUrl);
              var imgsR = [task.angleUrl];
              var rolesR = [
                "- Reference Image #1 (THE ONLY HERO PRODUCT & EXACT CAMERA ANGLE — " + opt.badge + "): Sole and absolute source for the single AMZSSA furniture piece's exact 3D silhouette, width-to-height proportion, cushion segmentation, armrest geometry, stitching seams, authentic fabric color, and exact 1:1 square throw pillows viewed from THIS EXACT single angle (" + opt.en + ").",
              ];
              var hasMasterAnchor = Boolean(angEmptyRoomUrl);
              if (hasMasterAnchor) {
                imgsR.push(angEmptyRoomUrl);
                rolesR.push(
                  "- Reference Image #" + imgsR.length + " (100% LOCKED FULL-COLOR MASTER INTERIOR STYLE & MATERIAL PALETTE — SOFA-FREE): Strictly copy THIS exact residence's full-color wall finish, wood floor plank material & color, window frame design, clean curtain/rug aesthetic, and natural daylight color grading into the final room! Every wall, floor, window, and accent surface MUST visually belong to THIS exact Master Style home!"
                );
              }
              imgsR.push(perspBlueprintUrl);
              var bpIdx = imgsR.length;
              rolesR.push(
                "- Reference Image #" + bpIdx + " (MONOCHROME 3D CAMERA PERSPECTIVE & SPATIAL CORNER WIREFRAME ONLY — NOT AN INTERIOR STYLE OR COLOR SOURCE!): Adopt ONLY Image #" + bpIdx + "'s 3D camera height, horizon line, floor-plane vanishing lines, wall/window corner angle, and exact sofa placement footprint (" + zOpt.zoneEn + "). 100% DISCARD, ERASE, AND REBUILD all old wall moldings/wallpaper, old patterned curtains, old vintage/ornate frames, old floor/rug style, and old sofa shapes in Image #" + bpIdx + ", re-skinning the ENTIRE room architecture in FULL COLOR strictly into the Locked Master Style (" + masterStyleDesc + ")" + (hasMasterAnchor ? " matching Reference Image #2's exact materials and warm natural daylight" : "") + "! CRITICAL: Output a vibrant FULL-COLOR commercial photograph — STRICTLY FORBIDDEN to keep grayscale, monochrome, or sketch lines!"
              );
              if (task.swatch) {
                imgsR.push(task.swatch.dataUrl);
                rolesR.push("- Reference Image #" + imgsR.length + " (EXACT FABRIC & COLOR SWATCH — " + task.swatch.label + "): Re-upholster this single Hero Product strictly in this exact fabric color hue and weave texture without altering its 3D silhouette or square throw pillows.");
              }
              appendPropRoles(imgsR, rolesR, angProps);
              var pRefRestyle =
                SINGLE_SOFA_LAW + "\n\n" +
                "[ABSOLUTE #1 MASTER INTERIOR STYLE OVERRIDE — RESTYLE THE ENTIRE ROOM 100% INTO FULL-COLOR: " + masterStyleDesc + "]\n" +
                "- MANDATORY INTERIOR RE-SKIN LAW: Reference Image #" + bpIdx + " is ONLY a colorless 3D perspective & room-layout blueprint. You MUST completely transform and rebuild every wall, ceiling, floorboard, window frame, curtain, rug, and decor accent into 100% authentic FULL-COLOR [" + masterStyleDesc + "]" + (hasMasterAnchor ? " matching Reference Image #2's exact wall paint, pale oak floor, window style, and daylight mood" : "") + ". ZERO leftover style, wall moldings, wallpaper, dark vintage colors, or clutter from the perspective blueprint, and ZERO black-and-white/grayscale artifacts!\n\n" +
                AMZSSA_ANATOMY_1TO1_LOCK + "\n\n" +
                "Photorealistic FULL-COLOR commercial interior furniture photography (" + ratio + " aspect ratio) placing ONLY ONE single unit of the EXACT AMZSSA product from Reference Image #1 (" + opt.en + ") at the EXACT 3D camera perspective and floor placement of Reference Image #" + bpIdx + " (" + zOpt.zoneEn + "), completely restyled in " + masterStyleDesc + ".\n\n" +
                "[PER-ANGLE 3D PERSPECTIVE BLUEPRINT + MASTER STYLE LOCK]\n" + rolesR.join("\n") +
                (angRmDir ? ("\n\n" + angRmDir) : "") +
                "\n[3D PERSPECTIVE PHYSICS]\n" + opt.perspectiveEn +
                "\nCRITICAL RULES:\n1. EXACTLY ONE (1) single product unit in the entire frame — ZERO duplicate sofas, ZERO second product angle.\n2. Camera pitch, horizon line, floor vanishing lines, and window/wall corner geometry MUST obey Reference Image #" + bpIdx + " with ZERO perspective warping or horizontal stretching.\n3. Interior walls, flooring material/color, window frames, rug, lighting temperature, and overall decoration MUST 100% obey the Locked Master Style (" + masterStyleDesc + ")" + (hasMasterAnchor ? " and Reference Image #2" : "") + " in crisp FULL COLOR — NEVER copy the original room style of the perspective reference and NEVER render grayscale!" +
                (angProps.length ? "\n4. Strictly place/replace ALL uploaded decor props ONLY ONCE each at their exact specified location (ZERO duplicates, ZERO ceiling conversion)." : "") +
                "\nZERO text, ZERO watermarks." +
                (dimDir ? "\n\n" + dimDir : "");
              res = await callUnifiedImageGenerate({ prompt: pRefRestyle, images: imgsR, aspectRatio: ratio, imageSize: "1K", preferFast: angTasks.length >= 2 });
            } else {
              // Path 1B (User explicitly chose "保留参考图原装修风格"): Keep reference room style directly
              var imgsKeep = [task.angleUrl, task.angleSceneUrl];
              var rolesKeep = [
                "- Reference Image #1 (THE ONLY HERO PRODUCT & EXACT ANGLE — " + opt.badge + "): Sole and absolute source for the single AMZSSA furniture piece's exact 3D silhouette, width-to-height proportion, cushion segmentation, armrest geometry, stitching seams, and exact 1:1 square throw pillows viewed from THIS EXACT single angle (" + opt.en + ").",
                "- Reference Image #2 (100% LOCKED ROOM SCENE, DECOR STYLE & 3D PERSPECTIVE — " + zOpt.shortZh + "): Preserve Image #2's authentic interior room style, wall/floor materials, lighting, camera height, horizon line, and placement footprint (" + zOpt.zoneEn + "). Completely ERASE any existing sofa/chair (and its accent pillows) in Image #2 and seat ONLY ONE Hero Product from Image #1 naturally onto the floor plane at true 1:1 proportion without horizontal stretching!",
              ];
              if (task.swatch) {
                imgsKeep.push(task.swatch.dataUrl);
                rolesKeep.push("- Reference Image #" + imgsKeep.length + " (EXACT FABRIC & COLOR SWATCH — " + task.swatch.label + "): Re-upholster this single Hero Product strictly in this exact fabric color hue and weave texture without altering its 3D silhouette or square throw pillows.");
              }
              appendPropRoles(imgsKeep, rolesKeep, angProps);
              var pRefKeep =
                SINGLE_SOFA_LAW + "\n\n" +
                AMZSSA_ANATOMY_1TO1_LOCK + "\n\n" +
                "Photorealistic commercial interior furniture photography (" + ratio + " aspect ratio) placing ONLY ONE single unit of the EXACT AMZSSA product from Reference Image #1 (" + opt.en + ") into the exact room scene and perspective of Reference Image #2 (" + zOpt.zoneEn + ").\n\n" +
                "[PER-ANGLE ROOM & PERSPECTIVE LOCK]\n" + rolesKeep.join("\n") +
                (angRmDir ? ("\n\n" + angRmDir) : "") +
                "\n[3D PERSPECTIVE PHYSICS]\n" + opt.perspectiveEn +
                "\nCRITICAL RULES:\n1. EXACTLY ONE (1) single product unit in the entire frame — ZERO duplicate sofas, ZERO second product angle.\n2. Floor plane, camera pitch, room style, and corner layout MUST obey Reference Image #2 with ZERO perspective warping or horizontal stretching." +
                (angProps.length ? "\n3. Strictly place/replace ALL uploaded decor props ONLY ONCE each at their exact specified location (ZERO duplicates, ZERO ceiling conversion)." : "") +
                "\nZERO text, ZERO watermarks." +
                (dimDir ? "\n\n" + dimDir : "");
              res = await callUnifiedImageGenerate({ prompt: pRefKeep, images: imgsKeep, aspectRatio: ratio, imageSize: "1K", preferFast: angTasks.length >= 2 });
            }
          } else {
            // Path 2: Sofa-Free Unified Empty Master Room (zero second sofa angle in context!)
            var roomBaseUrl = angEmptyRoomUrl || (!restyleMode ? angSceneUrl : "") || "";
            var imgsB = [task.angleUrl];
            var rolesB = [
              "- Reference Image #1 (THE ONLY HERO PRODUCT & EXACT CAMERA ANGLE — " + opt.badge + "): Sole and absolute source for the single AMZSSA furniture piece's exact 3D silhouette, width-to-height proportion, cushion segmentation, armrest geometry, stitching seams, and exact 1:1 square throw pillows viewed from THIS EXACT single angle (" + opt.en + ").",
            ];
            if (roomBaseUrl) {
              imgsB.push(roomBaseUrl);
              rolesB.push(
                "- Reference Image #" + imgsB.length + " (SOFA-FREE UNIFIED MASTER RESIDENCE): Place ONLY ONE single unit of Reference Image #1 naturally in " + zOpt.zoneEn + " of THIS exact residence (matching 100% of its wall finish, oak floor wood tone, window frame design, daylight color temperature, and surrounding decor props), rotating the 3D room corner/window/floor vanishing lines naturally to match Reference Image #1's exact " + opt.badge + " viewpoint!"
              );
            } else if (task.angleIdx > 0 && angAngleAnchors[0]) {
              imgsB.push(angAngleAnchors[0]);
              rolesB.push(
                "- Reference Image #" + imgsB.length + " (RESIDENCE STYLE PALETTE ONLY — COMPLETELY ERASE OLD SOFA): Match ONLY the wall paint, wood flooring, window style, and daylight mood of Image #2 — 100% DELETE the old sofa pose in Image #2 and replace it with ONLY ONE single sofa matching Reference Image #1's angle. NEVER keep both sofas!"
              );
            }
            if (task.swatch) {
              imgsB.push(task.swatch.dataUrl);
              rolesB.push("- Reference Image #" + imgsB.length + " (EXACT FABRIC & COLOR SWATCH — " + task.swatch.label + "): Re-upholster this single Hero Product strictly in this exact fabric color hue and weave texture without altering its 3D shape or square throw pillows.");
            }
            appendPropRoles(imgsB, rolesB, angProps);
            var pBase =
              SINGLE_SOFA_LAW + "\n\n" +
              AMZSSA_ANATOMY_1TO1_LOCK + "\n\n" +
              "Photorealistic commercial interior furniture photography (" + ratio + " aspect ratio) showcasing ONLY ONE single unit of the EXACT AMZSSA product from Reference Image #1 (" + opt.en + "), " + zOpt.zoneEn + ", inside a " + masterStyleDesc + ".\n\n" +
              "[UNIFIED SOFA-FREE RESIDENCE & MULTI-IMAGE ROLE BINDING]\n" + rolesB.join("\n") +
              (angRmDir ? ("\n\n" + angRmDir) : "") +
              "\n[3D PERSPECTIVE PHYSICS — ANTI-DISTORTION]\n" + opt.perspectiveEn +
              "\nSTRICT RULES:\n1. EXACTLY ONE (1) single product unit in the entire photograph — ZERO second sofa, ZERO multiple angles in one frame, ZERO split-screen.\n2. Match architectural walls, flooring wood tone, window style, and daylight mood consistently with the unified residence and Master Style, while rotating 3D wall/window/floor perspective lines truthfully to match Reference Image #1's camera angle.\n3. Preserve 100% of Reference Image #1's authentic silhouette, 1:1 square throw pillows, and seams with grounded floor contact shadows (ZERO horizontal stretch)." +
              (angProps.length ? "\n4. Strictly include/replace ALL uploaded decor props ONLY ONCE each at their exact specified location (ZERO duplicates, ZERO ceiling conversion)." : "") +
              "\nZERO text, ZERO watermarks." +
              (dimDir ? "\n\n" + dimDir : "");
            res = await callUnifiedImageGenerate({ prompt: pBase, images: imgsB, aspectRatio: ratio, imageSize: "1K", preferFast: angTasks.length >= 2 });
          }
          angAngleAnchors[task.angleIdx] = res.dataUrl;
          if (!angAngleAnchors[0]) angAngleAnchors[0] = res.dataUrl;
        } else {
          // Stage 2: Colors #2..#M exact same-room AND same-angle re-upholstery (always 3 images, Flow-safe!)
          var angleAnchor = angAngleAnchors[task.angleIdx] || angAngleAnchors[0];
          var pCol =
            SINGLE_SOFA_LAW + "\n\n" +
            "Photorealistic commercial furniture color-variant photograph (" + ratio + " aspect ratio). Keep 100% PIXEL-IDENTICAL room architecture, walls, floor planks, area rug, coffee table, replaced decor props, window daylight direction, editorial color grading, AND exact camera framing/single-sofa pose from Reference Image #1 — ONLY re-upholster the single hero sofa into the EXACT fabric color and tactile weave texture from Reference Image #3!\n\n" +
            "[SAME-ROOM & SAME-ANGLE COLOR VARIANT LOCK]\n" +
            "- Reference Image #1 (100% LOCKED MASTER ROOM & CAMERA FRAMING): Preserve EVERY background detail, decor prop, lighting shadow, camera viewpoint, and single-sofa 3D pose identically with ZERO drift.\n" +
            "- Reference Image #2 (HERO PRODUCT GEOMETRY — " + opt.badge + "): Preserve 100% of this angle's authentic silhouette, armrest contour, cushion divisions, and tailored seams.\n" +
            "- Reference Image #3 (TARGET FABRIC & COLOR SWATCH — " + task.swatch.label + "): Replace ONLY the single sofa's upholstery hue, brightness, saturation, and fabric weave texture to 100% match this exact swatch (with realistic folds and room daylight shadows).\n" +
            "CRITICAL RULES: Single unified full-frame photograph with EXACTLY ONE sofa, ZERO room changes, ZERO shape changes, ZERO text, ZERO watermarks.";
          res = await callUnifiedImageGenerate({
            prompt: pCol,
            images: [angleAnchor, task.angleUrl, task.swatch.dataUrl],
            aspectRatio: ratio,
            imageSize: "1K",
            preferFast: angTasks.length >= 2,
          });
        }
        if (angAborted) return null;
        task.status = "done";
        task.resultUrl = res.dataUrl;
        task.provider = res.provider || "";
        renderAngResults();
        return res;
      } catch (err) {
        if (angAborted) return null;
        task.status = "error";
        task.error = translateErrorMessage(err && err.message ? err.message : String(err));
        renderAngResults();
        return null;
      }
    }

    angRunBtn.addEventListener("click", async function () {
      if (angItems.length < 2) {
        showToast("⚠️ 请至少上传 2 张同一产品的不同角度图（如正面 + 侧面 / 45°斜侧）！", 4500);
        return;
      }
      var swList = angSwatches.length ? angSwatches.slice() : [null];
      angAngleAnchors = {};
      angEmptyRoomUrl = "";
      angTasks = [];
      swList.forEach(function (sw, cIdx) {
        angItems.forEach(function (ai, aIdx) {
          angTasks.push({
            taskIdx: angTasks.length,
            colorIdx: cIdx,
            swatch: sw,
            angleIdx: aIdx,
            roleKey: ai.roleKey,
            zoneKey: ai.zoneKey || "living_center",
            angleUrl: ai.dataUrl,
            angleSceneUrl: ai.sceneUrl || "",
            status: "queued",
            resultUrl: "",
            error: "",
            provider: "",
          });
        });
      });

      angResWrap.style.display = "block";
      angRunBtn.disabled = true;
      renderAngResults();

      async function runPool(list, conc) {
        var idx = 0;
        async function w() {
          while (idx < list.length && !angAborted) {
            var next = list[idx++];
            await runAngTask(next);
          }
        }
        var ws = [];
        for (var i = 0; i < conc; i++) ws.push(w());
        await Promise.all(ws);
      }

      var sharedNoRefCount = angItems.filter(function (it) { return !it.sceneUrl; }).length;
      var emptyRes = null;
      // v5.37: Always generate the sofa-free Master Style anchor room when restyling to Master Style (even if all angles have perspective refs!)
      if (angRefMode !== "keep_ref_style" || sharedNoRefCount >= 2) {
        emptyRes = await ensureEmptyMasterRoomAnchor();
      }
      if (!angAborted) {
        var baseAngleTasks = angTasks.filter(function (t) { return t.colorIdx === 0; });
        var firstProvider = (emptyRes && emptyRes.provider) || "";
        if (angEmptyRoomUrl || sharedNoRefCount === 0) {
          // Every angle has its own sceneUrl OR shares the sofa-free empty room -> run independently!
          var baseConc = (firstProvider === "amzssa" || angProps.length > 0) ? 2 : 1;
          await runPool(baseAngleTasks, baseConc);
        } else {
          var firstRes = await runAngTask(baseAngleTasks[0]);
          if (!angAborted && firstRes) {
            var conc = firstRes.provider === "amzssa" ? 2 : 1;
            if (baseAngleTasks.length > 1) await runPool(baseAngleTasks.slice(1), conc);
          }
        }
        // Stage 2: Colors #2..#M locked to each angle's exact anchor
        var variantTasks = angTasks.filter(function (t) { return t.colorIdx > 0; });
        if (variantTasks.length && !angAborted) {
          var anyDone = baseAngleTasks.find(function (t) { return t.status === "done"; });
          var varConc = (anyDone && anyDone.provider === "amzssa") ? 2 : 1;
          await runPool(variantTasks, varConc);
        }
      }
      angRunBtn.disabled = false;
      syncAngSummary();
    });

    angDlAllBtn.addEventListener("click", function () {
      var ready = angTasks.filter(function (x) { return x.status === "done" && x.resultUrl; });
      ready.forEach(function (t, i) {
        setTimeout(function () {
          var safeCol = t.swatch ? ("_" + t.swatch.label.replace(/[^\w\u4e00-\u9fa5-]+/g, "_")) : "";
          triggerDataUrlDownload(t.resultUrl, "卖家互助团多角度同场景" + safeCol + "_" + (t.angleIdx + 1) + "_" + t.roleKey + ".png");
        }, i * 320);
      });
      showToast("⬇️ 已触发批量下载 " + ready.length + " 张同场景多角度图！", 4200);
    });

    if (angToCanvasBtn) {
      angToCanvasBtn.addEventListener("click", async function () {
        var ready = angTasks.filter(function (x) { return x.status === "done" && x.resultUrl; });
        if (!ready.length) return;
        angToCanvasBtn.disabled = true;
        var ctrl = window.__AMZSSA_ACTIVE_CANVAS__;
        var nodes = (ctrl && ctrl.getNodes && ctrl.getNodes()) || [];
        var maxR = 80;
        nodes.forEach(function (n) {
          var r = ((n.position && n.position.x) || 0) + (n.width || 320);
          if (r > maxR) maxR = r;
        });
        for (var i = 0; i < ready.length; i++) {
          var t = ready[i];
          var opt = getAngleOpt(t.roleKey);
          var zOpt = getAngleZoneOpt(t.zoneKey);
          var title = "📐 " + (t.swatch ? (t.swatch.label + " · ") : "") + "角度#" + (t.angleIdx + 1) + " " + opt.labelZh + " · " + zOpt.shortZh;
          var pos = angSwatches.length >= 2
            ? { x: maxR + 80 + t.angleIdx * 370, y: 40 + t.colorIdx * 280 }
            : { x: maxR + 80 + (i % 2) * 380, y: 40 + Math.floor(i / 2) * 280 };
          await insertImageIntoCurrentCanvas(t.resultUrl, title, "product-angle:" + t.roleKey, pos);
        }
        showToast("📌 已将 " + ready.length + " 张同场景多角度套图按矩阵铺入当前画布右侧！", 5000);
        angToCanvasBtn.disabled = false;
      });
    }

    angSaveBtn.addEventListener("click", async function () {
      var ready = angTasks.filter(function (x) { return x.status === "done" && x.resultUrl; });
      if (!ready.length || typeof window.__AMZSSA_SAVE_IMAGE_ASSET__ !== "function") return;
      angSaveBtn.disabled = true;
      for (var i = 0; i < ready.length; i++) {
        var f = dataUrlToFile(ready[i].resultUrl, "amzssa-angle-" + (i + 1));
        if (f) await window.__AMZSSA_SAVE_IMAGE_ASSET__(f).catch(function () {});
      }
      showToast("✅ 已将 " + ready.length + " 张多角度同场景图保存到「我的资产」！", 4500);
      angSaveBtn.disabled = false;
    });

    // ---------- TAB 2: MULTI-PIECE COMBO SAME-SCENE LOGIC ----------
    var cmbCountEl = backdrop.querySelector("#amzssa-cmb-count");
    var cmbGridEl = backdrop.querySelector("#amzssa-cmb-grid");
    var cmbFileIn = backdrop.querySelector("#amzssa-cmb-file");
    var cmbSceneFileIn = backdrop.querySelector("#amzssa-cmb-scene-file");
    var cmbScenePrev = backdrop.querySelector("#amzssa-cmb-scene-preview");
    var cmbSwatchTip = backdrop.querySelector("#amzssa-cmb-swatch-tip");
    var cmbShotsSel = backdrop.querySelector("#amzssa-cmb-shots");
    var cmbRunBtn = backdrop.querySelector("#amzssa-cmb-run");
    var cmbSeedCanvasBtn = backdrop.querySelector("#amzssa-cmb-seed-canvas");
    var cmbResWrap = backdrop.querySelector("#amzssa-cmb-res-wrap");
    var cmbProgEl = backdrop.querySelector("#amzssa-cmb-progress");
    var cmbResGrid = backdrop.querySelector("#amzssa-cmb-res-grid");
    var cmbDlAllBtn = backdrop.querySelector("#amzssa-cmb-dl-all");
    var cmbToCanvasBtn = backdrop.querySelector("#amzssa-cmb-to-canvas");
    var cmbSaveBtn = backdrop.querySelector("#amzssa-cmb-save-assets");

    function getComboPreset(pid) {
      return AMZSSA_COMBO_PRESETS.find(function (p) { return p.id === pid; }) || AMZSSA_COMBO_PRESETS[0];
    }
    function getPieceOpt(key) {
      return AMZSSA_COMBO_PIECE_OPTIONS.find(function (o) { return o.key === key; }) || AMZSSA_COMBO_PIECE_OPTIONS[0];
    }

    function syncCmbSummary() {
      var sCnt = cmbSwatches.length;
      var shotCnt = Number((cmbShotsSel && cmbShotsSel.value) || "1") === 2 ? 2 : 1;
      if (sCnt >= 2) {
        var total = sCnt * shotCnt;
        cmbSwatchTip.style.display = "block";
        cmbSwatchTip.innerHTML =
          "✨ 多色卡批量模式：将锁死同一个组合客厅与摆位，一次性批量输出 <b>" + sCnt + " 色" + (shotCnt === 2 ? (" × 2 机位 = " + total + " 张") : ("（共 " + total + " 张）")) + "</b>组合实景图！";
      } else {
        cmbSwatchTip.style.display = "none";
      }
      if (!cmbRunBtn.disabled) {
        if (sCnt >= 2) {
          cmbRunBtn.textContent = "🛋️ 一键锁同客厅 · 批量生成 " + sCnt + " 色" + (shotCnt === 2 ? (" × 2 机位 = " + (sCnt * 2) + " 张") : "") + "组合实景图";
        } else if (sCnt === 1) {
          cmbRunBtn.textContent = "🛋️ 一键按色卡生成组合沙发同场景实拍图";
        } else {
          cmbRunBtn.textContent = "🛋️ 一键生成组合沙发同场景实拍图";
        }
      }
    }
    cmbShotsSel.addEventListener("change", function () { syncCmbSummary(); scheduleSaveACDraft(); });
    backdrop.querySelector("#amzssa-cmb-ratio").addEventListener("change", scheduleSaveACDraft);
    backdrop.querySelector("#amzssa-cmb-note").addEventListener("input", scheduleSaveACDraft);

    var cmbSwatchCtrl = bindMultiSwatchSlot({
      list: cmbSwatches,
      dropSel: "#amzssa-cmb-swatch-drop",
      fileSel: "#amzssa-cmb-swatch-file",
      pickSel: "#amzssa-cmb-swatch-pick",
      pasteSel: "#amzssa-cmb-swatch-paste",
      chipsSel: "#amzssa-cmb-swatch-chips",
      countSel: "#amzssa-cmb-swatch-count",
      onChange: function () { syncCmbSummary(); scheduleSaveACDraft(); },
    });

    var cmbPropCtrl = bindMultiPropSlot({
      list: cmbProps,
      dropSel: "#amzssa-cmb-prop-drop",
      catSel: "#amzssa-cmb-prop-cat",
      customSel: "#amzssa-cmb-prop-custom",
      fileSel: "#amzssa-cmb-prop-file",
      pickSel: "#amzssa-cmb-prop-pick",
      pasteSel: "#amzssa-cmb-prop-paste",
      chipsSel: "#amzssa-cmb-prop-chips",
      countSel: "#amzssa-cmb-prop-count",
    });

    function renderCmbCards() {
      cmbCountEl.textContent = "已添加 " + cmbItems.length + " 件单品（建议 2～6 件）";
      cmbGridEl.innerHTML = "";
      cmbItems.forEach(function (it, idx) {
        var card = document.createElement("div");
        card.className = "amzssa-mp-sofa-card";
        var optsHtml = AMZSSA_COMBO_PIECE_OPTIONS.map(function (o) {
          return '<option value="' + escAC(o.key) + '"' + (o.key === it.roleKey ? " selected" : "") + ">" + escAC(o.labelZh) + "</option>";
        }).join("");
        card.innerHTML =
          '<span class="amzssa-mp-badge">组合件 #' + (idx + 1) + "</span>" +
          '<button type="button" class="amzssa-mp-del" title="移除">×</button>' +
          '<img src="' + escAC(it.dataUrl) + '" alt="piece" />' +
          '<select class="amzssa-mp-role-sel">' + optsHtml + "</select>";
        card.querySelector(".amzssa-mp-role-sel").addEventListener("change", function (ev) {
          it.roleKey = ev.target.value;
          it.customRole = true;
          scheduleSaveACDraft();
        });
        card.querySelector(".amzssa-mp-role-sel").addEventListener("click", function (ev) { ev.stopPropagation(); });
        card.querySelector(".amzssa-mp-del").addEventListener("click", function (ev) {
          ev.stopPropagation();
          cmbItems.splice(idx, 1);
          renderCmbCards();
        });
        cmbGridEl.appendChild(card);
      });
      scheduleSaveACDraft();
    }

    function addComboPiece(dUrl) {
      if (!dUrl) return;
      if (cmbItems.length >= 6) {
        showToast("单个客厅组合最多支持 6 件家具单品");
        return;
      }
      var preset = getComboPreset(cmbPresetId);
      var defRoles = preset.defaultRoles || ["1-seater", "2-seater", "3-seater"];
      var rKey = defRoles[cmbItems.length] || "accent";
      cmbItems.push({ dataUrl: dUrl, roleKey: rKey, customRole: false });
      renderCmbCards();
    }

    backdrop.querySelectorAll("#amzssa-cmb-preset-bar [data-combo-preset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        cmbPresetId = btn.getAttribute("data-combo-preset") || "1+2";
        backdrop.querySelectorAll("#amzssa-cmb-preset-bar [data-combo-preset]").forEach(function (b) {
          b.classList.toggle("active", b.getAttribute("data-combo-preset") === cmbPresetId);
        });
        var preset = getComboPreset(cmbPresetId);
        var defRoles = preset.defaultRoles || [];
        cmbItems.forEach(function (it, idx) {
          if (!it.customRole && defRoles[idx]) it.roleKey = defRoles[idx];
        });
        renderCmbCards();
      });
    });

    backdrop.querySelector("#amzssa-cmb-paste-host").appendChild(createPasteBarElement({
      compact: true,
      placeholder: "📋 免下载：连续 Ctrl+V 或右键粘贴单人/双人/三人沙发图",
      onImage: function (dUrl) { addComboPiece(dUrl); },
    }));
    backdrop.querySelector("#amzssa-cmb-pick").addEventListener("click", function (e) { e.stopPropagation(); cmbFileIn.click(); });
    backdrop.querySelector("#amzssa-cmb-drop").addEventListener("dragover", function (e) { e.preventDefault(); });
    backdrop.querySelector("#amzssa-cmb-drop").addEventListener("drop", async function (e) {
      e.preventDefault();
      var files = Array.from((e.dataTransfer && e.dataTransfer.files) || []);
      for (var i = 0; i < files.length && cmbItems.length < 6; i++) {
        if (files[i] && files[i].type && files[i].type.indexOf("image/") === 0) addComboPiece(await fileToDataUrl(files[i]));
      }
    });
    cmbFileIn.addEventListener("change", async function (e) {
      var files = Array.from((e.target && e.target.files) || []);
      for (var i = 0; i < files.length && cmbItems.length < 6; i++) {
        if (files[i] && files[i].type && files[i].type.indexOf("image/") === 0) addComboPiece(await fileToDataUrl(files[i]));
      }
      cmbFileIn.value = "";
    });

    function setCmbScene(url) {
      cmbSceneUrl = url || "";
      renderMiniPreview(cmbScenePrev, cmbSceneUrl, function () { setCmbScene(""); });
      scheduleSaveACDraft();
    }
    backdrop.querySelector("#amzssa-cmb-scene-paste").appendChild(createPasteBarElement({
      compact: true,
      placeholder: "📋 粘贴目标客厅图",
      onImage: function (u) { setCmbScene(u); },
    }));
    backdrop.querySelector("#amzssa-cmb-scene-pick").addEventListener("click", function (e) { e.stopPropagation(); cmbSceneFileIn.click(); });
    cmbSceneFileIn.addEventListener("change", async function (e) {
      var f = e.target && e.target.files && e.target.files[0];
      if (f) setCmbScene(await fileToDataUrl(f));
      cmbSceneFileIn.value = "";
    });
    backdrop.querySelectorAll("#amzssa-cmb-scene-strip [data-scene-preset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var pid = btn.getAttribute("data-scene-preset") || "";
        cmbSelectedPresetId = cmbSelectedPresetId === pid ? "" : pid;
        var found = AMZSSA_SCENE_QUICK_PRESETS.find(function (p) { return p.id === cmbSelectedPresetId; });
        cmbSceneHint = found ? found.hint : "";
        backdrop.querySelectorAll("#amzssa-cmb-scene-strip [data-scene-preset]").forEach(function (b) {
          b.classList.toggle("active", b.getAttribute("data-scene-preset") === cmbSelectedPresetId);
        });
        scheduleSaveACDraft();
      });
    });

    function renderCmbResults() {
      var done = cmbResults.filter(function (x) { return x.status === "done" && x.resultUrl; }).length;
      var fail = cmbResults.filter(function (x) { return x.status === "error"; }).length;
      var running = cmbResults.filter(function (x) { return x.status === "running"; }).length;
      cmbDlAllBtn.disabled = done === 0;
      if (cmbToCanvasBtn) cmbToCanvasBtn.disabled = done === 0;
      cmbSaveBtn.disabled = done === 0;
      if (done + fail === cmbResults.length && running === 0 && cmbResults.length > 0) {
        cmbProgEl.innerHTML = "✅ 组合沙发同场景实拍已完成：成功 <b>" + done + " / " + cmbResults.length + "</b> 张" + (fail ? "（失败 " + fail + " 张，可点单张重出）" : "（全部锁定同一组合客厅与摆位！）");
      } else if (!cmbShotAnchors[0]) {
        cmbProgEl.innerHTML = "⏳ 正在生成组合主客厅基准图… 出图后将 100% 锁死同一客厅批量换色/换机位！";
      } else {
        cmbProgEl.innerHTML = "🛋️ 组合主客厅已锁死！已完成 <b>" + done + " / " + cmbResults.length + "</b> 张…";
      }
      cmbResGrid.innerHTML = "";
      cmbResults.forEach(function (task) {
        var card = document.createElement("div");
        card.className = "amzssa-batch-var-card";
        var body = "";
        if (task.status === "done" && task.resultUrl) {
          body = '<img class="amzssa-bv-img" src="' + escAC(task.resultUrl) + '" alt="combo-out" />';
        } else if (task.status === "running") {
          body = '<div class="amzssa-bv-placeholder">⏳ 生成中…<br/><small>' + escAC(task.label) + "</small></div>";
        } else if (task.status === "error") {
          body = '<div class="amzssa-bv-placeholder err">❌ 生成失败<br/><small>' + escAC(String(task.error || "").slice(0, 80)) + "</small></div>";
        } else {
          body = '<div class="amzssa-bv-placeholder">🕒 等待组合主客厅锁定…</div>';
        }
        card.innerHTML =
          body +
          '<div class="amzssa-bv-meta">' +
          '  <div style="display:flex;align-items:center;gap:6px;min-width:0;">' +
          (task.swatch ? ('    <img src="' + escAC(task.swatch.dataUrl) + '" class="amzssa-bv-sw" />') : "") +
          '    <span class="amzssa-bv-name" title="' + escAC(task.label) + '">' + escAC(task.label) + "</span>" +
          "  </div>" +
          '  <div style="display:flex;gap:5px;flex-shrink:0;">' +
          '    <button type="button" class="amzssa-action-btn" data-act="retry" style="padding:3px 7px;font-size:12px;"' + (task.status === "running" ? " disabled" : "") + ">🔄 重出</button>" +
          (task.resultUrl ? '    <button type="button" class="amzssa-action-btn primary" data-act="dl" style="padding:3px 7px;font-size:12px;">⬇️</button>' : "") +
          "  </div>" +
          "</div>";
        card.querySelector('[data-act="retry"]').addEventListener("click", function () { runComboTask(task); });
        var dlB = card.querySelector('[data-act="dl"]');
        if (dlB) {
          dlB.addEventListener("click", function () {
            var safeCol = task.swatch ? ("_" + task.swatch.label.replace(/[^\w\u4e00-\u9fa5-]+/g, "_")) : "";
            triggerDataUrlDownload(task.resultUrl, "卖家互助团沙发组合同场景_" + cmbPresetId + safeCol + "_" + (task.shotIdx + 1) + ".png");
          });
        }
        cmbResGrid.appendChild(card);
      });
      if (done > 0 && done !== lastSavedCmbDoneCount) {
        lastSavedCmbDoneCount = done;
        scheduleSaveACDraft();
      }
    }

    var cachedComboSheetUrl = "";
    async function runComboTask(task) {
      if (!task || cmbAborted) return null;
      var preset = getComboPreset(cmbPresetId);
      var ratio = backdrop.querySelector("#amzssa-cmb-ratio").value || "16:9";
      var note = (backdrop.querySelector("#amzssa-cmb-note").value || "").trim();
      task.status = "running";
      task.error = "";
      renderCmbResults();

      try {
        var labeledPieces = cmbItems.map(function (p, i) {
          var po = getPieceOpt(p.roleKey);
          return { dataUrl: p.dataUrl, roleOpt: po, sheetBadge: "PIECE #" + (i + 1) + ": " + po.shortEn };
        });
        var totalRawImgs = labeledPieces.length + (cmbSceneUrl ? 1 : 0) + (task.swatch ? 1 : 0) + cmbProps.length;
        var useSheet = totalRawImgs > 3 || cmbSwatches.length >= 2;
        if (useSheet && !cachedComboSheetUrl) {
          cachedComboSheetUrl = await buildSofaReferenceSheetDataUrl(labeledPieces);
        }

        if ((task.colorIdx === 0 && task.shotIdx === 0) || !cmbShotAnchors[0]) {
          // Case A: Master Combo Room Anchor (Color #1, Shot #1)
          var sendImgs = [];
          var roleLines = [];
          if (totalRawImgs > 3) {
            sendImgs.push(cachedComboSheetUrl);
            var listSummary = labeledPieces.map(function (p, i) {
              return "PIECE #" + (i + 1) + " = " + p.roleOpt.en;
            }).join("; ");
            roleLines.push(
              "- Reference Image #1 (LABELED MULTI-PIECE FURNITURE COMBO SHEET — " + labeledPieces.length + " DISTINCT PIECES): Contains ALL " + labeledPieces.length + " distinct AMZSSA furniture pieces (" + listSummary + "). Automatically cut out EVERY SINGLE PIECE from its white/factory box and place ALL " + labeledPieces.length + " pieces together naturally in ONE cohesive living room, strictly preserving each piece's exact 3D silhouette, seat cushion count, armrests, and relative physical scale!"
            );
          } else {
            labeledPieces.forEach(function (p, i) {
              sendImgs.push(p.dataUrl);
              roleLines.push(
                "- Reference Image #" + sendImgs.length + " (COMBO PIECE #" + (i + 1) + " — " + p.roleOpt.en + "): Automatically cut out this exact furniture piece from its original background and include it in full in the unified living room, strictly preserving 100% of its authentic 3D silhouette, cushion divisions, armrest profile, fabric weave, and original color."
              );
            });
          }
          var cmbHasExplicitStyle = Boolean(cmbMasterStyleId && cmbMasterStyleId !== "auto-follow");
          var cmbStyleObj = cmbHasExplicitStyle ? getMasterStyleOpt(cmbMasterStyleId) : null;
          var cmbMasterStyleDesc = cmbHasExplicitStyle
            ? ([cmbStyleObj && cmbStyleObj.styleEn, cmbSceneHint, note].filter(Boolean).join("; ") || "contemporary modern minimalist living room with matte warm-white walls, pale natural oak flooring, and soft architectural daylight")
            : "";
          if (cmbSceneUrl) {
            if (cmbHasExplicitStyle) {
              var cmbBlueprintUrl = await buildPerspectiveStructureBlueprintDataUrl(cmbSceneUrl);
              sendImgs.push(cmbBlueprintUrl);
              roleLines.push(
                "- Reference Image #" + sendImgs.length + " (MONOCHROME 3D LIVING ROOM PERSPECTIVE & LAYOUT BLUEPRINT ONLY — DO NOT COPY GRAYSCALE OR OLD STYLE): Adopt ONLY the 3D camera horizon, room spatial layout, and window/wall perspective from this blueprint. 100% REBUILD AND RE-SKIN every wall, floorboard, window frame, curtain, rug, and lighting in FULL COLOR strictly into [" + cmbMasterStyleDesc + "] while placing ALL " + labeledPieces.length + " AMZSSA combo pieces naturally in this space!"
              );
            } else {
              sendImgs.push(cmbSceneUrl);
              roleLines.push("- Reference Image #" + sendImgs.length + " (TARGET LIVING ROOM SCENE & LIGHTING): Strictly place ALL " + labeledPieces.length + " combo furniture pieces inside THIS exact living room architecture, wall/floor finish, window daylight, and decor mood, completely replacing any original sofa in the reference room.");
            }
          }
          if (task.swatch) {
            sendImgs.push(task.swatch.dataUrl);
            roleLines.push("- Reference Image #" + sendImgs.length + " (UNIFIED SUITE FABRIC & COLOR SWATCH — " + task.swatch.label + "): Re-upholster ALL " + labeledPieces.length + " combo furniture pieces consistently in this EXACT fabric hue and tactile weave texture so they form one matching suite.");
          }
          appendPropRoles(sendImgs, roleLines, cmbProps);
          var sceneText = cmbHasExplicitStyle
            ? ("a FULL-COLOR " + cmbMasterStyleDesc + (cmbSceneUrl ? " following ONLY the 3D camera perspective and spatial geometry of the monochrome room blueprint" : ""))
            : (cmbSceneUrl
              ? "the exact living room architecture and natural window daylight of the target scene reference image"
              : (cmbSceneHint || "a spacious sunlit contemporary North American living room (West Elm / Castlery editorial style) with warm plaster walls, pale oak flooring, a generous neutral woven area rug, minimalist coffee table, and soft natural window light"));
          var cmbRmDir = buildRemovePropsDirective(cmbRemoveSpec);
          var pMain =
            (cmbHasExplicitStyle
              ? "[ABSOLUTE #1 MASTER INTERIOR STYLE OVERRIDE — FULL-COLOR PHOTOGRAPH: " + cmbMasterStyleDesc + " (NEVER copy old room style or grayscale from perspective blueprint!)]\n\n"
              : "") +
            "Full-bleed photorealistic FULL-COLOR North American editorial living room interior photograph (" + ratio + " aspect ratio) showcasing a complete " + labeledPieces.length + "-piece AMZSSA sofa & furniture suite naturally arranged together inside " + sceneText + ".\n\n" +
            AMZSSA_ANATOMY_1TO1_LOCK + "\n\n" +
            "[FURNITURE SUITE INVENTORY & MULTI-IMAGE ROLE BINDING]\n" + roleLines.join("\n") +
            (cmbRmDir ? ("\n\n" + cmbRmDir) : "") +
            "\n\n[SPATIAL ARRANGEMENT & TRUE RELATIVE PROPORTIONS — CRITICAL]\n" +
            "- Layout Strategy: " + preset.layoutEn + (note ? " Additional user placement requirements: " + note : "") + "\n" +
            "- STRICT FIDELITY RULES:\n" +
            "  1. Display ALL " + labeledPieces.length + " distinct furniture pieces clearly together in ONE continuous living room — NEVER merge two pieces into one sofa, NEVER drop any piece, NEVER hallucinate extra sofas.\n" +
            "  2. Enforce accurate relative physical widths (e.g., a 1-seater armchair is visibly compact at ~55% width of a 2-seater loveseat and ~42% width of a 3-seater sofa) and identical ~17-inch (43cm) seat height across the suite, preserving every piece's true 1:1 square throw pillows.\n" +
            "  3. Ground every piece naturally on the floor/rug with soft coherent daylight contact shadows.\n" +
            (cmbProps.length ? ("  4. Strictly integrate/replace ALL uploaded decor props ONLY ONCE each at their specified locations (ZERO duplicates, ZERO ceiling conversion).\n  5. ") : "  4. ") +
            "Pure editorial interior photography: STRICTLY ZERO text, ZERO labels, ZERO badges, ZERO watermarks.";
          var out1 = await callUnifiedImageGenerate({ prompt: pMain, images: sendImgs, aspectRatio: ratio, imageSize: "1K" });
          if (cmbAborted) return null;
          task.status = "done";
          task.resultUrl = out1.dataUrl;
          task.provider = out1.provider || "";
          if (task.colorIdx === 0) cmbShotAnchors[task.shotIdx] = out1.dataUrl;
          if (!cmbShotAnchors[0]) cmbShotAnchors[0] = out1.dataUrl;
        } else if (task.colorIdx === 0 && task.shotIdx === 1) {
          // Case B: Color #1 Shot #2 (45-degree alternate angle inside the exact same combo room)
          var ref2 = [cmbShotAnchors[0]];
          if (cachedComboSheetUrl) {
            ref2.push(cachedComboSheetUrl);
          } else {
            ref2.push(labeledPieces[0].dataUrl);
          }
          if (task.swatch) {
            ref2.push(task.swatch.dataUrl);
          } else if (!cachedComboSheetUrl && labeledPieces[1]) {
            ref2.push(labeledPieces[1].dataUrl);
          }
          var pAlt =
            "Photorealistic second camera-angle photograph (" + ratio + " aspect ratio) inside the EXACT SAME living room from Reference Image #1, moving the camera 40-to-45 degrees diagonally to showcase the exact same " + labeledPieces.length + "-piece AMZSSA furniture combo suite from a fresh editorial wide angle.\n\n" +
            "- Reference Image #1 (100% LOCKED MASTER COMBO LIVING ROOM): Preserve the EXACT SAME living room walls, floor planks, window daylight, area rug, coffee table, decor, color grading, and exact placement/proportions of ALL " + labeledPieces.length + " furniture pieces.\n" +
            "- Reference Image #2 (PRODUCT GEOMETRY FIDELITY): Keep every furniture piece's authentic silhouette, cushion count, and upholstery weave 100% faithful.\n" +
            (task.swatch ? ("- Reference Image #3 (SUITE FABRIC & COLOR SWATCH — " + task.swatch.label + "): Keep all combo furniture pieces identically upholstered in this exact fabric color and weave.\n") : "") +
            "STRICT RULES: Single unified full-frame photograph, ZERO text, ZERO watermarks, ZERO missing pieces.";
          var out2 = await callUnifiedImageGenerate({ prompt: pAlt, images: ref2.slice(0, 3), aspectRatio: ratio, imageSize: "1K" });
          if (cmbAborted) return null;
          task.status = "done";
          task.resultUrl = out2.dataUrl;
          task.provider = out2.provider || "";
          cmbShotAnchors[1] = out2.dataUrl;
        } else {
          // Case C: Colors #2..#M exact same-room & same-combo-placement re-upholstery (always 3 images, Flow-safe!)
          var comboAnchor = cmbShotAnchors[task.shotIdx] || cmbShotAnchors[0];
          if (!cachedComboSheetUrl) cachedComboSheetUrl = await buildSofaReferenceSheetDataUrl(labeledPieces);
          var pColorSuite =
            "Photorealistic commercial multi-piece sofa suite color-variant photograph (" + ratio + " aspect ratio). Keep 100% PIXEL-IDENTICAL living room architecture, walls, floor planks, area rug, coffee table, lighting fixtures, window daylight direction, editorial color grading, camera angle, AND exact placement/relative scale/3D geometry of ALL " + labeledPieces.length + " furniture pieces from Reference Image #1 — ONLY re-upholster ALL " + labeledPieces.length + " combo sofa/ottoman pieces uniformly into the EXACT target fabric color and tactile weave texture from Reference Image #3!\n\n" +
            "[SAME-ROOM COMBO SUITE COLOR VARIANT LOCK]\n" +
            "- Reference Image #1 (100% LOCKED MASTER COMBO LIVING ROOM & CAMERA): Preserve EVERY background detail, lighting shadow, room prop, and every piece's exact placement with ZERO room drift.\n" +
            "- Reference Image #2 (ALL " + labeledPieces.length + " COMBO PIECES GEOMETRY SHEET): Preserve 100% of every piece's authentic silhouette, cushion divisions, armrest profile, and true relative scale.\n" +
            "- Reference Image #3 (TARGET SUITE FABRIC & COLOR SWATCH — " + task.swatch.label + "): Re-upholster ALL " + labeledPieces.length + " sofa/ottoman pieces consistently in THIS exact fabric hue, brightness, saturation, and tactile weave texture.\n" +
            "CRITICAL RULES: Single unified full-frame photograph, ZERO room changes, ZERO missing or merged pieces, ZERO text, ZERO watermarks.";
          var outC = await callUnifiedImageGenerate({
            prompt: pColorSuite,
            images: [comboAnchor, cachedComboSheetUrl, task.swatch.dataUrl],
            aspectRatio: ratio,
            imageSize: "1K",
          });
          if (cmbAborted) return null;
          task.status = "done";
          task.resultUrl = outC.dataUrl;
          task.provider = outC.provider || "";
        }
        renderCmbResults();
        return task;
      } catch (err) {
        if (cmbAborted) return null;
        task.status = "error";
        task.error = translateErrorMessage(err && err.message ? err.message : String(err));
        renderCmbResults();
        return null;
      }
    }

    cmbRunBtn.addEventListener("click", async function () {
      if (cmbItems.length < 2) {
        showToast("⚠️ 请至少上传 2 件需要放进同一客厅的产品图（如单人沙发 + 双人沙发）！", 4500);
        return;
      }
      cachedComboSheetUrl = "";
      cmbShotAnchors = ["", ""];
      var shotCount = Number(cmbShotsSel.value || "1") === 2 ? 2 : 1;
      var swList = cmbSwatches.length ? cmbSwatches.slice() : [null];
      cmbResults = [];
      swList.forEach(function (sw, cIdx) {
        for (var sIdx = 0; sIdx < shotCount; sIdx++) {
          var baseLbl = sIdx === 0 ? "🛋️ 组合主视角" : "📐 同客厅45°斜侧";
          cmbResults.push({
            taskIdx: cmbResults.length,
            colorIdx: cIdx,
            swatch: sw,
            shotIdx: sIdx,
            label: sw ? ("[" + sw.label + "] " + baseLbl) : baseLbl,
            status: "queued",
            resultUrl: "",
            error: "",
            provider: "",
          });
        }
      });

      cmbResWrap.style.display = "block";
      cmbRunBtn.disabled = true;
      renderCmbResults();

      // 1. Anchor Color #1 Shot #1
      var r0 = await runComboTask(cmbResults[0]);
      if (!cmbAborted && r0 && r0.status === "done") {
        // 2. Anchor Color #1 Shot #2 (if 2 shots selected)
        var baseShot2 = cmbResults.find(function (t) { return t.colorIdx === 0 && t.shotIdx === 1; });
        if (baseShot2 && !cmbAborted) await runComboTask(baseShot2);
        // 3. Generate Colors #2..#M locked to exact room & camera anchors
        var variantTasks = cmbResults.filter(function (t) { return t.colorIdx > 0; });
        if (variantTasks.length && !cmbAborted) {
          var conc = r0.provider === "amzssa" ? 2 : 1;
          var idx = 0;
          async function w() {
            while (idx < variantTasks.length && !cmbAborted) {
              var next = variantTasks[idx++];
              await runComboTask(next);
            }
          }
          var ws = [];
          for (var i = 0; i < conc; i++) ws.push(w());
          await Promise.all(ws);
        }
      }
      cmbRunBtn.disabled = false;
      syncCmbSummary();
    });

    if (cmbSeedCanvasBtn) {
      cmbSeedCanvasBtn.addEventListener("click", async function () {
        if (cmbItems.length < 2) {
          showToast("请先上传至少 2 件组合单品图再创建画布节点卡");
          return;
        }
        cmbSeedCanvasBtn.disabled = true;
        var ctrl = window.__AMZSSA_ACTIVE_CANVAS__;
        var nodes = (ctrl && ctrl.getNodes && ctrl.getNodes()) || [];
        var maxR = 80;
        nodes.forEach(function (n) {
          var r = ((n.position && n.position.x) || 0) + (n.width || 320);
          if (r > maxR) maxR = r;
        });
        for (var i = 0; i < cmbItems.length; i++) {
          var po = getPieceOpt(cmbItems[i].roleKey);
          await insertImageIntoCurrentCanvas(
            cmbItems[i].dataUrl,
            "🛋️ 组合件 #" + (i + 1) + "：" + po.labelZh,
            "combo-piece:" + po.en,
            { x: maxR + 80, y: 40 + i * 270 }
          );
        }
        showToast("📌 已将 " + cmbItems.length + " 张带语义角色的组合输入卡插入画布右侧，连线到任意产出图卡即可融合同景！", 5500);
        cmbSeedCanvasBtn.disabled = false;
      });
    }

    cmbDlAllBtn.addEventListener("click", function () {
      var ready = cmbResults.filter(function (x) { return x.status === "done" && x.resultUrl; });
      ready.forEach(function (t, i) {
        setTimeout(function () {
          var safeCol = t.swatch ? ("_" + t.swatch.label.replace(/[^\w\u4e00-\u9fa5-]+/g, "_")) : "";
          triggerDataUrlDownload(t.resultUrl, "卖家互助团沙发组合同场景_" + cmbPresetId + safeCol + "_" + (t.shotIdx + 1) + ".png");
        }, i * 320);
      });
      showToast("⬇️ 已触发下载 " + ready.length + " 张组合实景图！", 4000);
    });

    if (cmbToCanvasBtn) {
      cmbToCanvasBtn.addEventListener("click", async function () {
        var ready = cmbResults.filter(function (x) { return x.status === "done" && x.resultUrl; });
        if (!ready.length) return;
        cmbToCanvasBtn.disabled = true;
        var ctrl = window.__AMZSSA_ACTIVE_CANVAS__;
        var nodes = (ctrl && ctrl.getNodes && ctrl.getNodes()) || [];
        var maxR = 80;
        nodes.forEach(function (n) {
          var r = ((n.position && n.position.x) || 0) + (n.width || 320);
          if (r > maxR) maxR = r;
        });
        var shotCount = Number(cmbShotsSel.value || "1") === 2 ? 2 : 1;
        for (var i = 0; i < ready.length; i++) {
          var t = ready[i];
          var pos = shotCount === 2
            ? { x: maxR + 80 + t.shotIdx * 380, y: 40 + t.colorIdx * 280 }
            : { x: maxR + 80 + (i % 2) * 380, y: 40 + Math.floor(i / 2) * 280 };
          await insertImageIntoCurrentCanvas(t.resultUrl, t.label + "（" + cmbPresetId + "）", "combo-result", pos);
        }
        showToast("📌 已将 " + ready.length + " 张组合同场景实拍图整齐插入当前无限画布！", 4500);
        cmbToCanvasBtn.disabled = false;
      });
    }

    cmbSaveBtn.addEventListener("click", async function () {
      var ready = cmbResults.filter(function (x) { return x.status === "done" && x.resultUrl; });
      if (!ready.length || typeof window.__AMZSSA_SAVE_IMAGE_ASSET__ !== "function") return;
      cmbSaveBtn.disabled = true;
      for (var i = 0; i < ready.length; i++) {
        var f = dataUrlToFile(ready[i].resultUrl, "amzssa-combo-" + (i + 1));
        if (f) await window.__AMZSSA_SAVE_IMAGE_ASSET__(f).catch(function () {});
      }
      showToast("✅ 已保存到「我的资产」！", 4000);
      cmbSaveBtn.disabled = false;
    });

    var importBtn = backdrop.querySelector("#amzssa-ac-import-canvas");
    if (importBtn) {
      importBtn.addEventListener("click", async function () {
        importBtn.disabled = true;
        importBtn.textContent = "⏳ 正在带入画布素材...";
        try {
          var imported = [];
          if (canvasMainNode && canvasMainNode.metadata && canvasMainNode.metadata.content) {
            var uMain = await ensureDataUrlImage(canvasMainNode.metadata.content, 1280, 0.9);
            if (activeTab === "angles") addAnglePhoto(uMain);
            else addComboPiece(uMain);
            imported.push("主产品图");
          }
          if (canvasSceneNode && canvasSceneNode.metadata && canvasSceneNode.metadata.content) {
            var uSc = await ensureDataUrlImage(canvasSceneNode.metadata.content, 1280, 0.88);
            setAngScene(uSc);
            setCmbScene(uSc);
            imported.push("场景参考图");
          }
          if (canvasSwatchNodes.length) {
            var swAdded = 0;
            for (var si = 0; si < canvasSwatchNodes.length; si++) {
              var sn = canvasSwatchNodes[si];
              if (sn && sn.metadata && sn.metadata.content) {
                var uSw = await ensureDataUrlImage(sn.metadata.content, 1024, 0.9);
                angSwatchCtrl.addSwatch(uSw, sn.title || ("画布色卡 " + (si + 1)));
                cmbSwatchCtrl.addSwatch(uSw, sn.title || ("画布色卡 " + (si + 1)));
                swAdded++;
              }
            }
            if (swAdded) imported.push("面料色卡×" + swAdded);
          }
          if (canvasPropNodes.length) {
            var pAdded = 0;
            for (var pi = 0; pi < canvasPropNodes.length; pi++) {
              var pn = canvasPropNodes[pi] && canvasPropNodes[pi].node;
              if (pn && pn.metadata && pn.metadata.content) {
                var uPr = await ensureDataUrlImage(pn.metadata.content, 1024, 0.9);
                var pLbl = canvasPropNodes[pi].labelEn || "decor prop";
                var matchPreset = AMZSSA_PROP_PRESETS.find(function (pp) { return pp.en === pLbl; });
                var pPlace = (pn.metadata && pn.metadata.amzssaPlacement) || "auto";
                var pPlaceCustom = (pn.metadata && pn.metadata.amzssaPlacementCustom) || "";
                angPropCtrl.addProp(uPr, matchPreset ? matchPreset.key : "custom", matchPreset ? "" : pLbl, pPlace, pPlaceCustom);
                cmbPropCtrl.addProp(uPr, matchPreset ? matchPreset.key : "custom", matchPreset ? "" : pLbl, pPlace, pPlaceCustom);
                pAdded++;
              }
            }
            if (pAdded) imported.push("替换软装×" + pAdded);
          }
          var canvasRm = getCanvasRemovePropsSpec();
          if (countRemoveProps(canvasRm) > 0) {
            angRemoveSpec.keys = canvasRm.keys.slice();
            angRemoveSpec.custom = canvasRm.custom;
            cmbRemoveSpec.keys = canvasRm.keys.slice();
            cmbRemoveSpec.custom = canvasRm.custom;
            angRmCtrl.sync();
            cmbRmCtrl.sync();
            imported.push("去软装规则×" + countRemoveProps(canvasRm));
          }
          showToast("✅ 已一键带入：" + imported.join(" + "), 3800);
        } catch (err) {
          showToast("带入部分画布素材失败：" + String((err && err.message) || err));
        } finally {
          importBtn.disabled = false;
          importBtn.textContent = "⚡ 一键带入当前画布素材";
        }
      });
    }

    async function onPasteAC(e) {
      if (!document.getElementById("amzssa-active-modal")) { window.removeEventListener("paste", onPasteAC); return; }
      if (e.target && e.target.closest && e.target.closest(".amzssa-paste-bar")) return;
      if (isTextEditingElement(e.target)) return;
      try {
        var r = await extractImageFromClipboardData(e.clipboardData);
        if (r && r.dataUrl) {
          e.preventDefault();
          if (activeTab === "angles" && activeAngRefPasteIdx >= 0 && angItems[activeAngRefPasteIdx]) {
            var targetIdx = activeAngRefPasteIdx;
            angItems[targetIdx].sceneUrl = r.dataUrl;
            activeAngRefPasteIdx = -1;
            renderAngCards();
            showToast("✅ 已粘贴到「角度 #" + (targetIdx + 1) + "」的专属空间视角参考框！");
          } else if (activeTab === "angles") {
            addAnglePhoto(r.dataUrl);
          } else {
            addComboPiece(r.dataUrl);
          }
        }
      } catch (_) {}
    }
    window.addEventListener("paste", onPasteAC);

    if (clearDraftBtn) {
      clearDraftBtn.addEventListener("click", async function () {
        if (acDraftTimer) {
          clearTimeout(acDraftTimer);
          acDraftTimer = null;
        }
        acDraftDirty = false;
        isHydratingDraft = true;
        angItems.length = 0;
        angSwatches.length = 0;
        angProps.length = 0;
        angRemoveSpec.keys = [];
        angRemoveSpec.custom = "";
        angMasterStyleId = "modern-minimal";
        angRefMode = "restyle_to_master";
        angSelectedPresetId = "";
        angSceneHint = "";
        angEmptyRoomUrl = "";
        angAngleAnchors = {};
        angTasks = [];
        lastSavedAngDoneCount = 0;
        setAngScene("");
        var angRatioEl = backdrop.querySelector("#amzssa-ang-ratio");
        var angNoteEl = backdrop.querySelector("#amzssa-ang-note");
        if (angRatioEl) { angRatioEl.value = "1:1"; angRatioEl.dispatchEvent(new Event("change", { bubbles: true })); }
        if (angNoteEl) { angNoteEl.value = ""; angNoteEl.classList.remove("amzssa-custom-style-focus"); }
        backdrop.querySelectorAll("#amzssa-ang-style-bar [data-master-style]").forEach(function (b) {
          b.classList.toggle("active", b.getAttribute("data-master-style") === angMasterStyleId);
        });
        backdrop.querySelectorAll("#amzssa-ang-ref-mode-bar [data-ref-mode]").forEach(function (b) {
          b.classList.toggle("active", b.getAttribute("data-ref-mode") === angRefMode);
        });
        backdrop.querySelectorAll("#amzssa-ang-scene-strip [data-scene-preset]").forEach(function (b) { b.classList.remove("active"); });
        angSwatchCtrl.renderChips();
        angPropCtrl.renderPropChips();
        angRmCtrl.sync();
        renderAngCards();
        angResWrap.style.display = "none";
        angResGrid.innerHTML = "";

        cmbItems.length = 0;
        cmbSwatches.length = 0;
        cmbProps.length = 0;
        cmbRemoveSpec.keys = [];
        cmbRemoveSpec.custom = "";
        cmbPresetId = "1+2";
        cmbMasterStyleId = "auto-follow";
        cmbSelectedPresetId = "";
        cmbSceneHint = "";
        cmbShotAnchors = ["", ""];
        cmbResults = [];
        lastSavedCmbDoneCount = 0;
        setCmbScene("");
        var cmbRatioEl = backdrop.querySelector("#amzssa-cmb-ratio");
        var cmbNoteEl = backdrop.querySelector("#amzssa-cmb-note");
        if (cmbRatioEl) { cmbRatioEl.value = "16:9"; cmbRatioEl.dispatchEvent(new Event("change", { bubbles: true })); }
        if (cmbShotsSel) { cmbShotsSel.value = "1"; cmbShotsSel.dispatchEvent(new Event("change", { bubbles: true })); }
        if (cmbNoteEl) { cmbNoteEl.value = ""; cmbNoteEl.classList.remove("amzssa-custom-style-focus"); }
        backdrop.querySelectorAll("#amzssa-cmb-preset-bar [data-combo-preset]").forEach(function (b) {
          b.classList.toggle("active", b.getAttribute("data-combo-preset") === cmbPresetId);
        });
        backdrop.querySelectorAll("#amzssa-cmb-style-bar [data-cmb-master-style]").forEach(function (b) {
          b.classList.toggle("active", b.getAttribute("data-cmb-master-style") === cmbMasterStyleId);
        });
        backdrop.querySelectorAll("#amzssa-cmb-scene-strip [data-scene-preset]").forEach(function (b) { b.classList.remove("active"); });
        cmbSwatchCtrl.renderChips();
        cmbPropCtrl.renderPropChips();
        cmbRmCtrl.sync();
        renderCmbCards();
        cmbResWrap.style.display = "none";
        cmbResGrid.innerHTML = "";

        await AMZSSADraftStore.remove(AC_DRAFT_KEY);
        isHydratingDraft = false;
        if (draftBadgeEl) draftBadgeEl.textContent = "💾 已清空草稿·可重新上传";
        showToast("🗑️ 已清空本工作台草稿与已传素材，现在可上传新产品！", 3200);
      });
    }

    // Hydrate last uploaded images, perspective references, swatches, props, style locks & generated results from IndexedDB
    (async function hydrateACDraft() {
      try {
        var draft = await AMZSSADraftStore.get(AC_DRAFT_KEY);
        if (!draft || typeof draft !== "object" || !document.getElementById("amzssa-active-modal")) {
          isHydratingDraft = false;
          return;
        }
        if (draft.activeTab === "angles" || draft.activeTab === "combo") {
          if (defaultTab !== "combo") switchTab(draft.activeTab);
        }
        if (draft.angMasterStyleId) {
          angMasterStyleId = draft.angMasterStyleId;
          backdrop.querySelectorAll("#amzssa-ang-style-bar [data-master-style]").forEach(function (b) {
            b.classList.toggle("active", b.getAttribute("data-master-style") === angMasterStyleId);
          });
        }
        if (draft.angRefMode === "keep_ref_style" || draft.angRefMode === "restyle_to_master") {
          angRefMode = draft.angRefMode;
          backdrop.querySelectorAll("#amzssa-ang-ref-mode-bar [data-ref-mode]").forEach(function (b) {
            b.classList.toggle("active", b.getAttribute("data-ref-mode") === angRefMode);
          });
        }
        if (Array.isArray(draft.angItems) && draft.angItems.length) {
          angItems.length = 0;
          draft.angItems.slice(0, 6).forEach(function (it) {
            if (it && it.dataUrl) {
              angItems.push({
                dataUrl: it.dataUrl,
                roleKey: it.roleKey || "front",
                zoneKey: it.zoneKey || "living_center",
                zoneTouched: Boolean(it.zoneTouched),
                sceneUrl: it.sceneUrl || "",
              });
            }
          });
        }
        if (draft.angSceneUrl) setAngScene(draft.angSceneUrl);
        if (draft.angSelectedPresetId) {
          angSelectedPresetId = draft.angSelectedPresetId;
          angSceneHint = draft.angSceneHint || "";
          backdrop.querySelectorAll("#amzssa-ang-scene-strip [data-scene-preset]").forEach(function (b) {
            b.classList.toggle("active", b.getAttribute("data-scene-preset") === angSelectedPresetId);
          });
        }
        if (Array.isArray(draft.angSwatches) && draft.angSwatches.length) {
          angSwatches.length = 0;
          draft.angSwatches.slice(0, 8).forEach(function (sw) {
            if (sw && sw.dataUrl) angSwatches.push({ dataUrl: sw.dataUrl, label: sw.label || "颜色" });
          });
        }
        if (Array.isArray(draft.angProps) && draft.angProps.length) {
          angProps.length = 0;
          draft.angProps.slice(0, 6).forEach(function (pr) {
            if (pr && pr.dataUrl) angProps.push(Object.assign({}, pr));
          });
        }
        if (draft.angRemoveSpec && typeof draft.angRemoveSpec === "object") {
          angRemoveSpec.keys = Array.isArray(draft.angRemoveSpec.keys) ? draft.angRemoveSpec.keys.slice() : [];
          angRemoveSpec.custom = String(draft.angRemoveSpec.custom || "");
        }
        var angRatioEl = backdrop.querySelector("#amzssa-ang-ratio");
        if (angRatioEl && draft.angRatio) {
          angRatioEl.value = draft.angRatio;
          angRatioEl.dispatchEvent(new Event("change", { bubbles: true }));
        }
        var angNoteEl = backdrop.querySelector("#amzssa-ang-note");
        if (angNoteEl && typeof draft.angNote === "string") angNoteEl.value = draft.angNote;
        if (draft.angEmptyRoomUrl) angEmptyRoomUrl = draft.angEmptyRoomUrl;
        if (draft.angAngleAnchors && typeof draft.angAngleAnchors === "object") {
          angAngleAnchors = Object.assign({}, draft.angAngleAnchors);
        }
        angSwatchCtrl.renderChips();
        angPropCtrl.renderPropChips();
        angRmCtrl.sync();
        renderAngCards();
        if (Array.isArray(draft.angDoneTasks) && draft.angDoneTasks.length) {
          angTasks = draft.angDoneTasks.slice();
          lastSavedAngDoneCount = angTasks.length;
          angResWrap.style.display = "block";
          renderAngResults();
        }

        if (draft.cmbPresetId) {
          cmbPresetId = draft.cmbPresetId;
          backdrop.querySelectorAll("#amzssa-cmb-preset-bar [data-combo-preset]").forEach(function (b) {
            b.classList.toggle("active", b.getAttribute("data-combo-preset") === cmbPresetId);
          });
        }
        if (draft.cmbMasterStyleId) {
          cmbMasterStyleId = draft.cmbMasterStyleId;
          backdrop.querySelectorAll("#amzssa-cmb-style-bar [data-cmb-master-style]").forEach(function (b) {
            b.classList.toggle("active", b.getAttribute("data-cmb-master-style") === cmbMasterStyleId);
          });
        }
        if (Array.isArray(draft.cmbItems) && draft.cmbItems.length) {
          cmbItems.length = 0;
          draft.cmbItems.slice(0, 6).forEach(function (it) {
            if (it && it.dataUrl) cmbItems.push({ dataUrl: it.dataUrl, roleKey: it.roleKey || "1-seater", customRole: Boolean(it.customRole) });
          });
        }
        if (draft.cmbSceneUrl) setCmbScene(draft.cmbSceneUrl);
        if (draft.cmbSelectedPresetId) {
          cmbSelectedPresetId = draft.cmbSelectedPresetId;
          cmbSceneHint = draft.cmbSceneHint || "";
          backdrop.querySelectorAll("#amzssa-cmb-scene-strip [data-scene-preset]").forEach(function (b) {
            b.classList.toggle("active", b.getAttribute("data-scene-preset") === cmbSelectedPresetId);
          });
        }
        if (Array.isArray(draft.cmbSwatches) && draft.cmbSwatches.length) {
          cmbSwatches.length = 0;
          draft.cmbSwatches.slice(0, 8).forEach(function (sw) {
            if (sw && sw.dataUrl) cmbSwatches.push({ dataUrl: sw.dataUrl, label: sw.label || "颜色" });
          });
        }
        if (Array.isArray(draft.cmbProps) && draft.cmbProps.length) {
          cmbProps.length = 0;
          draft.cmbProps.slice(0, 6).forEach(function (pr) {
            if (pr && pr.dataUrl) cmbProps.push(Object.assign({}, pr));
          });
        }
        if (draft.cmbRemoveSpec && typeof draft.cmbRemoveSpec === "object") {
          cmbRemoveSpec.keys = Array.isArray(draft.cmbRemoveSpec.keys) ? draft.cmbRemoveSpec.keys.slice() : [];
          cmbRemoveSpec.custom = String(draft.cmbRemoveSpec.custom || "");
        }
        var cmbRatioEl = backdrop.querySelector("#amzssa-cmb-ratio");
        if (cmbRatioEl && draft.cmbRatio) {
          cmbRatioEl.value = draft.cmbRatio;
          cmbRatioEl.dispatchEvent(new Event("change", { bubbles: true }));
        }
        if (cmbShotsSel && draft.cmbShots) {
          cmbShotsSel.value = draft.cmbShots;
          cmbShotsSel.dispatchEvent(new Event("change", { bubbles: true }));
        }
        var cmbNoteEl = backdrop.querySelector("#amzssa-cmb-note");
        if (cmbNoteEl && typeof draft.cmbNote === "string") cmbNoteEl.value = draft.cmbNote;
        if (Array.isArray(draft.cmbShotAnchors) && draft.cmbShotAnchors.length) {
          cmbShotAnchors = draft.cmbShotAnchors.slice(0, 2);
        }
        cmbSwatchCtrl.renderChips();
        cmbPropCtrl.renderPropChips();
        cmbRmCtrl.sync();
        renderCmbCards();
        if (Array.isArray(draft.cmbDoneResults) && draft.cmbDoneResults.length) {
          cmbResults = draft.cmbDoneResults.slice();
          lastSavedCmbDoneCount = cmbResults.length;
          cmbResWrap.style.display = "block";
          renderCmbResults();
        }

        var restoredImgs = countDraftImages(draft);
        var restoredOut = (draft.angDoneTasks ? draft.angDoneTasks.length : 0) + (draft.cmbDoneResults ? draft.cmbDoneResults.length : 0);
        if (draftBadgeEl && (restoredImgs > 0 || restoredOut > 0)) {
          draftBadgeEl.textContent = "💾 已自动恢复上次 " + restoredImgs + " 张素材" + (restoredOut ? (" + " + restoredOut + " 张成图") : "");
        }
      } catch (err) {
        console.warn("[amzssa-draft] hydrate skipped:", err);
      } finally {
        isHydratingDraft = false;
      }
    })();
  }

  window.__AMZSSA_OPEN_ANGLE_COMBO__ = openMultiAngleAndComboModal;

  function sendToImageStudio(opts) {
    var promptText = String((opts && opts.prompt) || "").trim();
    var ownDataUrl = (opts && opts.ownSofaDataUrl) || "";
    var swatchDataUrl = (opts && opts.swatchDataUrl) || "";
    var propItems = Array.isArray(opts && opts.propItems) ? opts.propItems.filter(function (x) { return x && x.dataUrl; }) : [];
    var autoRun = Boolean(opts && opts.autoRun);
    if (!promptText) {
      showToast("没有可带入生图台的提示词");
      return false;
    }

    var files = [];
    var roleLines = [];
    if (ownDataUrl) {
      var fMain = dataUrlToFile(ownDataUrl, "amzssa-own-product");
      if (fMain) {
        files.push(fMain);
        roleLines.push(
          "- Reference Image #" + files.length + " (HERO PRODUCT 3D STRUCTURE): Sole and absolute source for the main sofa/bed/mattress 3D silhouette, proportions, cushion seams, and headboard/armrest geometry."
        );
      }
    }
    if (swatchDataUrl) {
      var fSwatch = dataUrlToFile(swatchDataUrl, "amzssa-fabric-swatch");
      if (fSwatch) {
        files.push(fSwatch);
        roleLines.push(
          "- Reference Image #" + files.length + " (EXACT FABRIC & COLOR SWATCH OVERRIDE): Apply 100% of this exact fabric hue, brightness, saturation, and tactile weave texture onto the hero furniture upholstery WITHOUT changing the hero product's 3D silhouette."
        );
      }
    }
    propItems.forEach(function (prop, idx) {
      var fProp = dataUrlToFile(prop.dataUrl, "amzssa-prop-" + (idx + 1));
      if (fProp) {
        files.push(fProp);
        roleLines.push(
          "- Reference Image #" + files.length + " (PROP REPLACEMENT — " + prop.categoryEn + "): Replace the corresponding " + prop.categoryEn + " in the room scene with the EXACT design, material, color, and style shown here, seamlessly matched to perspective, scale, and soft contact shadows."
        );
      }
    });

    var finalPrompt = promptText;
    if (swatchDataUrl || propItems.length > 0) {
      finalPrompt +=
        "\n\n[MULTI-IMAGE ROLE BINDING — STRICTLY FOLLOW REFERENCE IMAGE NUMBERS]\n" +
        roleLines.join("\n") +
        "\nCRITICAL FIDELITY RULES: Strictly lock hero furniture 3D shape" +
        (swatchDataUrl ? ", apply the fabric/color swatch 100% faithfully with zero color drift" : "") +
        (propItems.length ? ", and seamlessly swap all specified decor/furniture props (" + propItems.map(function (p) { return p.categoryEn; }).join(", ") + ")" : "") +
        ". Zero text, zero watermarks.";
    }

    if (window.__AMZSSA_ROUTER__ && typeof window.__AMZSSA_ROUTER__.navigate === "function") {
      window.__AMZSSA_ROUTER__.navigate("/image");
    } else {
      window.history.pushState({}, "", "/image");
      window.dispatchEvent(new PopStateEvent("popstate"));
    }

    if (window.__AMZSSA_CMD_STORE__ && typeof window.__AMZSSA_CMD_STORE__.getState === "function") {
      setTimeout(function () {
        window.__AMZSSA_CMD_STORE__.getState().dispatchImage({
          prompt: finalPrompt,
          amzssaFiles: files,
          run: autoRun,
        });
      }, 60);
      return true;
    }

    showToast("已切换至快速生图台，请粘贴提示词（浏览器未加载新版核心脚本，建议按 Ctrl+F5 强制刷新）", 5000);
    return false;
  }

  // =========================================================================
  // 3A-0. 模态弹窗：100% 锁死原图面料像素 · 2K 高写实换景工坊 (v5.40)
  // =========================================================================
  var AMZSSA_PIXEL_LOCK_SCENE_PRESETS = [
    {
      id: "pure_white",
      label: "纯白底主图 (#FFFFFF · 2秒零误差)",
      pureWhiteBg: true,
      prompt: "Amazon / Walmart pure #FFFFFF seamless white background packshot with 100% locked original fabric pixels and soft grounded floor contact shadow (0% AI redraw).",
    },
    {
      id: "westelm",
      label: "West Elm 落地窗客厅",
      prompt:
        "Sunlit modern American luxury living room (West Elm catalog editorial). Matte warm ivory limewash plaster walls, tall black-framed loft window on the left pouring soft diffused daylight, pale wide-plank European oak herringbone floor, thick high-pile oatmeal woven wool area rug under the sofa, large framed minimalist textured linen canvas wall art centered behind the sofa, ceramic sculptural lamp on a solid oak side table, indoor olive tree in a matte terracotta pot.",
    },
    {
      id: "koala",
      label: "Koala 澳洲暖阳公寓",
      prompt:
        "Bright sunlit Australian coastal modern apartment living room (Koala catalog editorial). Crisp matte warm off-white walls, sheer cream linen curtains softening warm natural window light, honey-toned natural timber floorboards, plush looped cream bouclé wool rug with visible tactile fibers, minimalist framed organic neutral art print, potted ficus plant beside the window, calm low-contrast natural daylight.",
    },
    {
      id: "cream_wabi",
      label: "法式奶油微水泥侘寂",
      prompt:
        "Serene French cream wabi-sabi architectural living room. Soft hand-troweled warm beige limewash plaster walls with subtle arched sunlight shadow, pale micro-cement floor layered with a thick hand-tufted nubby cream wool rug, travertine side pedestal with dried branches in a raw ceramic vase, oversized textured plaster relief artwork in a slim natural oak frame.",
    },
    {
      id: "walnut_luxury",
      label: "美式复古胡桃木豪宅",
      prompt:
        "Upscale American mid-century architectural living room. Warm walnut slatted wood accent wall and soft matte cream plaster, rich oak chevron hardwood floor, densely woven neutral heirloom wool rug with tactile pile, brushed antique brass arc floor lamp, museum-framed abstract oil canvas on textured linen, soft afternoon golden-hour window light.",
    },
    {
      id: "penthouse",
      label: "现代极简大平层全景窗",
      prompt:
        "Contemporary minimalist architectural penthouse living room. Floor-to-ceiling black steel-framed windows with soft natural greenery outside, warm matte light gray stone-plaster walls, wide pale oak floorboards, plush ivory high-pile wool carpet beneath the sofa, curated framed monochrome photography on the rear wall, calm diffused northern daylight.",
    },
    {
      id: "bedroom",
      label: "轻奢主卧 / 沙发床房",
      prompt:
        "Tranquil luxury boutique hotel bedroom setting (ideal for compressed beds, mattresses, or sofa beds). Warm matte greige plaster walls, sheer white linen drapes over a tall side window, natural pale oak flooring with a thick soft woven cream wool rug extending beneath the furniture, minimalist framed linen triptych wall art, warm oak nightstand with pleated linen table lamp.",
    },
    {
      id: "california",
      label: "加州海岸自然松弛客厅",
      prompt:
        "Airy California coastal organic living room. Whitewashed wide-plank oak floor, warm matte cream shiplap and plaster walls, layered chunky woven jute and plush cream wool rug, tall potted indoor olive tree in a hand-thrown ceramic planter, framed warm coastal abstract canvas art, bright soft natural morning sunlight.",
    },
    {
      id: "dark_editorial",
      label: "高定暗调杂志展厅光",
      prompt:
        "Architectural Digest moody gallery living room. Deep warm charcoal-taupe matte limewash walls, dramatic soft directional window light skimming across the room from the left, smoked oak herringbone floor, thick high-pile warm ivory wool area rug contrasting the floor, gallery-lit framed textured canvas artwork, sculptural dark bronze floor lamp.",
    },
  ];

  function getActiveCanvasMainProductUrl() {
    var ctrl = window.__AMZSSA_ACTIVE_CANVAS__;
    if (!ctrl || typeof ctrl.getNodes !== "function") return "";
    var nodes = ctrl.getNodes() || [];
    var pick =
      nodes.find(function (n) {
        return (
          n &&
          n.type === "image" &&
          n.metadata &&
          n.metadata.content &&
          (n.id === "vc-mother-sofa" || n.id === "s1-src-photo" || n.id === "s4-main-prod" || n.metadata.amzssaRole === "main-product")
        );
      }) ||
      nodes.find(function (n) {
        return n && n.type === "image" && n.metadata && n.metadata.content;
      });
    return (pick && pick.metadata && pick.metadata.content) || "";
  }

  function openPixelLockSceneModal(prefillProductUrl, prefillOpts) {
    closeActiveModals();
    var opts = prefillOpts || {};
    var PL_DRAFT_KEY = "amzssa_pixel_lock_draft_v1";
    var prodDataUrl = typeof prefillProductUrl === "string" && prefillProductUrl ? prefillProductUrl : "";
    var sceneRefDataUrl = typeof opts.sceneRefImage === "string" && opts.sceneRefImage ? opts.sceneRefImage : "";
    var activeSlot = "prod";
    var resultsList = [];
    var draftTimer = null;

    var backdrop = document.createElement("div");
    backdrop.className = "amzssa-modal-backdrop";
    backdrop.id = "amzssa-active-modal";

    var inCanvas = Boolean(window.__AMZSSA_ACTIVE_CANVAS__ && typeof window.__AMZSSA_ACTIVE_CANVAS__.setNodes === "function");
    var isPureWhiteMode = Boolean(opts.pureWhiteBg);
    var chipsHtml = AMZSSA_PIXEL_LOCK_SCENE_PRESETS.map(function (p) {
      var isInitAct = isPureWhiteMode
        ? p.id === "pure_white"
        : (!opts.scenePrompt && p.id === "westelm");
      return (
        '<button type="button" class="amzssa-pl-chip' +
        (isInitAct ? " active" : "") +
        '" data-pl-preset="' +
        p.id +
        '">' +
        p.label +
        "</button>"
      );
    }).join("");

    backdrop.innerHTML =
      '<div class="amzssa-modal-card" style="max-width:920px;">' +
      '  <div class="amzssa-modal-header">' +
      '    <div class="amzssa-modal-title">' +
      '      <span class="amzssa-ico" style="width:18px;height:18px;display:inline-flex;vertical-align:-3px;margin-right:6px;">' + AMZSSA_ICONS.lockShield + "</span>" +
      "      <span>锁原图面料像素 · 2K 高写实换景工坊</span>" +
      "    </div>" +
      '    <div class="amzssa-modal-header-right">' +
      '      <span class="amzssa-draft-badge" id="amzssa-pl-draft-badge" style="display:none">已自动暂存</span>' +
      '      <button type="button" class="amzssa-draft-clear-btn" id="amzssa-pl-draft-clear" title="清空已上传原图和参考图">清空重传</button>' +
      '      <button type="button" class="amzssa-close-btn" id="amzssa-m-close">×</button>' +
      "    </div>" +
      "  </div>" +
      '  <div class="amzssa-pl-banner">' +
      "    <strong>原理保障：</strong>本地 IS-Net 高精度分离实拍沙发，<strong>100% 锁死原图面料织纹、灯芯绒条、颜色与真实轮廓</strong>（绝不让 AI 重画沙发）；仅围绕沙发 2K 商业精修生成高写实美式客厅、毛绒地毯、画框与底部真实接触阴影，并采用频率分离微调环境光色温。" +
      "  </div>" +
      buildSkuQuickPickerHtml("amzssa-pl", { buttonLabel: "一键载入原图+锁尺寸" }) +
      '  <div class="amzssa-dual-drop">' +
      '    <div class="amzssa-dropzone active-paste" id="amzssa-pl-drop-prod">' +
      '      <span class="amzssa-drop-badge">① 卖家互助团自家沙发实拍原图（必选 · 100% 锁死面料）</span>' +
      '      <div style="font-weight:600;font-size:12px;">免下载直接 Ctrl+V 粘贴，或拖入白底/干净展厅实拍图</div>' +
      '      <div id="amzssa-pl-paste-prod" style="width:100%;margin-top:8px;"></div>' +
      '      <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin-top:6px;">' +
      '        <button type="button" class="amzssa-inline-pick-btn" id="amzssa-pl-pick-prod">选择电脑图片</button>' +
      (inCanvas ? '        <button type="button" class="amzssa-inline-pick-btn" id="amzssa-pl-from-canvas">读取当前画布主产品</button>' : "") +
      "      </div>" +
      '      <input type="file" id="amzssa-pl-file-prod" accept="image/*" style="display:none" />' +
      '      <img id="amzssa-pl-preview-prod" class="amzssa-preview-media" style="display:none;max-height:150px;" />' +
      "    </div>" +
      '    <div class="amzssa-dropzone" id="amzssa-pl-drop-ref">' +
      '      <span class="amzssa-drop-badge">② 参考房间风格图（可选 · 仅扒客厅/地毯/光影）</span>' +
      '      <div style="font-weight:600;font-size:12px;">可粘贴 West Elm / Koala 客厅图作参考，绝不抄竞品沙发</div>' +
      '      <div id="amzssa-pl-paste-ref" style="width:100%;margin-top:8px;"></div>' +
      '      <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin-top:6px;">' +
      '        <button type="button" class="amzssa-inline-pick-btn" id="amzssa-pl-pick-ref">选择场景参考图</button>' +
      '        <button type="button" class="amzssa-inline-pick-btn" id="amzssa-pl-clear-ref" style="display:none">移除参考图</button>' +
      "      </div>" +
      '      <input type="file" id="amzssa-pl-file-ref" accept="image/*" style="display:none" />' +
      '      <img id="amzssa-pl-preview-ref" class="amzssa-preview-media" style="display:none;max-height:150px;" />' +
      "    </div>" +
      "  </div>" +
      '  <div class="amzssa-field" style="margin-top:10px;">' +
      "    <label>一键套用高写实样板间场景（点击自动填入下方描述，也可自由改写）</label>" +
      '    <div class="amzssa-pl-chips" id="amzssa-pl-chips">' + chipsHtml + "</div>" +
      "  </div>" +
      '  <div class="amzssa-field">' +
      "    <label>目标房间与软装描述（支持中文或英文，系统会自动附加 2K 写实光学与接触阴影规范）</label>" +
      '    <textarea id="amzssa-pl-prompt" class="amzssa-input" rows="3" style="min-height:68px;resize:vertical;line-height:1.55;" placeholder="例如：美式落地窗现代客厅，浅橡木人字拼地板，厚实高绒燕麦色羊毛地毯，墙面挂极简肌理画框，柔和左侧窗光"></textarea>' +
      "  </div>" +
      '  <div class="amzssa-form-grid" style="grid-template-columns:repeat(3,minmax(0,1fr));">' +
      '    <div class="amzssa-field">' +
      "      <label>2K 输出画幅</label>" +
      '      <select id="amzssa-pl-ratio" class="amzssa-select">' +
      '        <option value="4:3">4:3（2048×1536 · 客厅主力推荐）</option>' +
      '        <option value="1:1">1:1（2048×2048 · 平台主图/方图）</option>' +
      '        <option value="16:9">16:9（2048×1152 · 独立站/A+横幅）</option>' +
      '        <option value="3:4">3:4（1536×2048 · 竖版详情/小红书）</option>' +
      '        <option value="9:16">9:16（1152×2048 · 短视频竖屏首帧）</option>' +
      "      </select>" +
      "    </div>" +
      '    <div class="amzssa-field">' +
      "      <label>产品画面占比</label>" +
      '      <select id="amzssa-pl-scale" class="amzssa-select">' +
      '        <option value="0.68">68% 标准黄金占比（推荐）</option>' +
      '        <option value="0.58">58% 大客厅纵深空间感</option>' +
      '        <option value="0.76">76% 大主体突出面料细节</option>' +
      "      </select>" +
      "    </div>" +
      '    <div class="amzssa-field">' +
      "      <label>环境光色温融合度</label>" +
      '      <select id="amzssa-pl-relight" class="amzssa-select">' +
      '        <option value="0.16">16% 自然融光（推荐 · 织纹100%不动）</option>' +
      '        <option value="0">0% 零调光纯原片（RGB 绝对零改动）</option>' +
      '        <option value="0.24">24% 强窗光氛围融合（仍锁死 100% 织纹）</option>' +
      "      </select>" +
      "    </div>" +
      "  </div>" +
      '  <div class="amzssa-action-row">' +
      '    <span id="amzssa-pl-status" style="font-size:12px;color:var(--amzssa-ink-2);margin-right:auto;">就绪：上传自家原图后点右侧按钮直出 2K 锁面料成品</span>' +
      '    <button type="button" class="amzssa-action-btn primary" id="amzssa-pl-run">生成 2K 锁面料高写实场景图</button>' +
      "  </div>" +
      '  <div id="amzssa-pl-results" class="amzssa-pl-results amzssa-batch-var-grid" style="display:none;"></div>' +
      "</div>";

    document.body.appendChild(backdrop);
    enhanceModalSelects(backdrop);

    var dropProd = backdrop.querySelector("#amzssa-pl-drop-prod");
    var dropRef = backdrop.querySelector("#amzssa-pl-drop-ref");
    var fileProd = backdrop.querySelector("#amzssa-pl-file-prod");
    var fileRef = backdrop.querySelector("#amzssa-pl-file-ref");
    var prevProd = backdrop.querySelector("#amzssa-pl-preview-prod");
    var prevRef = backdrop.querySelector("#amzssa-pl-preview-ref");
    var clearRefBtn = backdrop.querySelector("#amzssa-pl-clear-ref");
    var promptEl = backdrop.querySelector("#amzssa-pl-prompt");
    var ratioSel = backdrop.querySelector("#amzssa-pl-ratio");
    var scaleSel = backdrop.querySelector("#amzssa-pl-scale");
    var relightSel = backdrop.querySelector("#amzssa-pl-relight");
    var runBtn = backdrop.querySelector("#amzssa-pl-run");
    var statusEl = backdrop.querySelector("#amzssa-pl-status");
    var resultsEl = backdrop.querySelector("#amzssa-pl-results");
    var draftBadge = backdrop.querySelector("#amzssa-pl-draft-badge");
    var draftClearBtn = backdrop.querySelector("#amzssa-pl-draft-clear");

    var defaultPreset = isPureWhiteMode ? AMZSSA_PIXEL_LOCK_SCENE_PRESETS[0] : AMZSSA_PIXEL_LOCK_SCENE_PRESETS[1];
    promptEl.value = opts.scenePrompt || defaultPreset.prompt;
    if (opts.aspectRatio) {
      ratioSel.value = opts.aspectRatio;
      ratioSel.dispatchEvent(new Event("change", { bubbles: true }));
    } else if (isPureWhiteMode) {
      ratioSel.value = "1:1";
      ratioSel.dispatchEvent(new Event("change", { bubbles: true }));
    }

    function scheduleSaveDraft() {
      if (draftTimer) clearTimeout(draftTimer);
      draftTimer = setTimeout(function () {
        var payload = {
          prodDataUrl: prodDataUrl,
          sceneRefDataUrl: sceneRefDataUrl,
          prompt: promptEl.value || "",
          ratio: ratioSel.value,
          scale: scaleSel.value,
          relight: relightSel.value,
          savedAt: Date.now(),
        };
        if (prodDataUrl || sceneRefDataUrl) {
          AMZSSADraftStore.set(PL_DRAFT_KEY, payload).then(function (ok) {
            if (ok && draftBadge) {
              draftBadge.textContent = "已自动暂存";
              draftBadge.style.display = "inline-flex";
            }
          });
        }
      }, 280);
    }

    function setActiveSlot(slot) {
      activeSlot = slot;
      dropProd.classList.toggle("active-paste", slot === "prod");
      dropRef.classList.toggle("active-paste", slot === "ref");
    }

    function applySlotImg(slot, dataUrl, skipSave) {
      if (slot === "prod") {
        prodDataUrl = dataUrl || "";
        prevProd.src = prodDataUrl;
        prevProd.style.display = prodDataUrl ? "block" : "none";
        if (prodDataUrl) {
          lastOperatorProductDataUrl = prodDataUrl;
          lastOperatorProductName = "像素锁产品原图";
        }
      } else {
        sceneRefDataUrl = dataUrl || "";
        prevRef.src = sceneRefDataUrl;
        prevRef.style.display = sceneRefDataUrl ? "block" : "none";
        if (clearRefBtn) clearRefBtn.style.display = sceneRefDataUrl ? "inline-flex" : "none";
      }
      if (!skipSave) scheduleSaveDraft();
    }

    if (prodDataUrl) applySlotImg("prod", prodDataUrl, true);
    if (sceneRefDataUrl) applySlotImg("ref", sceneRefDataUrl, true);

    wireSkuQuickPicker(backdrop, "amzssa-pl", {
      initialSku: opts.initialSku || "",
      onApply: async function (item, chosenSlot, api) {
        if (chosenSlot) {
          var dUrl = await api.fetchSlot(chosenSlot);
          applySlotImg("prod", dUrl);
          lastOperatorProductName = item.sku + "_" + chosenSlot;
        }
        if (api.dimSpec) saveActiveDimSpec(api.dimSpec);
        if (statusEl) {
          statusEl.textContent =
            "已从 SKU 母库载入【" +
            item.sku +
            "】" +
            (chosenSlot ? "（" + chosenSlot + "）" : "") +
            (api.dimSpec ? " · 已锁尺寸 " + formatDimSummaryZh(api.dimSpec) : "");
        }
        showToast("已载入 SKU【" + item.sku + "】原图并锁定物理尺寸！", 3800);
      },
    });

    // Restore persisted draft when opened cleanly without explicit prefill
    if (!prefillProductUrl && !opts.scenePrompt && !opts.sceneRefImage) {
      AMZSSADraftStore.get(PL_DRAFT_KEY).then(function (draft) {
        if (!draft || !backdrop.isConnected) return;
        if (draft.prodDataUrl && !prodDataUrl) applySlotImg("prod", draft.prodDataUrl, true);
        if (draft.sceneRefDataUrl && !sceneRefDataUrl) applySlotImg("ref", draft.sceneRefDataUrl, true);
        if (draft.prompt) promptEl.value = draft.prompt;
        if (draft.ratio) {
          ratioSel.value = draft.ratio;
          ratioSel.dispatchEvent(new Event("change", { bubbles: true }));
        }
        if (draft.scale) {
          scaleSel.value = draft.scale;
          scaleSel.dispatchEvent(new Event("change", { bubbles: true }));
        }
        if (draft.relight !== undefined) {
          relightSel.value = String(draft.relight);
          relightSel.dispatchEvent(new Event("change", { bubbles: true }));
        }
        if (draft.prodDataUrl || draft.sceneRefDataUrl) {
          draftBadge.textContent = "已恢复上次草稿";
          draftBadge.style.display = "inline-flex";
        }
      });
    }

    function wireZone(zoneEl, inputEl, slot, pasteHostId, pickBtnId) {
      var pasteHost = backdrop.querySelector("#" + pasteHostId);
      if (pasteHost) {
        pasteHost.appendChild(
          createPasteBarElement({
            compact: true,
            placeholder: slot === "prod" ? "点此 Ctrl+V 粘贴自家沙发实拍原图" : "点此 Ctrl+V 粘贴参考客厅图（可选）",
            onFocusSlot: function () { setActiveSlot(slot); },
            onImage: function (dUrl) { applySlotImg(slot, dUrl); },
          })
        );
      }
      var pickBtn = backdrop.querySelector("#" + pickBtnId);
      if (pickBtn) {
        pickBtn.addEventListener("click", function (e) {
          e.stopPropagation();
          setActiveSlot(slot);
          inputEl.click();
        });
      }
      zoneEl.addEventListener("mouseenter", function () { setActiveSlot(slot); });
      zoneEl.addEventListener("click", function (e) {
        setActiveSlot(slot);
        if (e.target && e.target.closest && e.target.closest(".amzssa-paste-bar, button, input")) return;
        inputEl.click();
      });
      zoneEl.addEventListener("dragover", function (e) {
        e.preventDefault();
        setActiveSlot(slot);
      });
      zoneEl.addEventListener("drop", async function (e) {
        e.preventDefault();
        var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (f && f.type && f.type.indexOf("image/") === 0) {
          applySlotImg(slot, await fileToDataUrl(f));
        }
      });
      inputEl.addEventListener("change", async function (e) {
        var f = e.target.files && e.target.files[0];
        if (!f) return;
        applySlotImg(slot, await fileToDataUrl(f));
      });
    }

    wireZone(dropProd, fileProd, "prod", "amzssa-pl-paste-prod", "amzssa-pl-pick-prod");
    wireZone(dropRef, fileRef, "ref", "amzssa-pl-paste-ref", "amzssa-pl-pick-ref");

    var fromCanvasBtn = backdrop.querySelector("#amzssa-pl-from-canvas");
    if (fromCanvasBtn) {
      fromCanvasBtn.addEventListener("click", async function (e) {
        e.stopPropagation();
        var raw = getActiveCanvasMainProductUrl();
        if (!raw) {
          showToast("当前画布里尚未上传主产品图", 3200);
          return;
        }
        var dUrl = await ensureDataUrlImage(raw, 2048, 0.94);
        if (dUrl) {
          applySlotImg("prod", dUrl);
          showToast("已从当前画布载入主产品原图！", 2600);
        }
      });
    }
    if (clearRefBtn) {
      clearRefBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        applySlotImg("ref", "");
      });
    }

    draftClearBtn.addEventListener("click", async function () {
      applySlotImg("prod", "", true);
      applySlotImg("ref", "", true);
      promptEl.value = AMZSSA_PIXEL_LOCK_SCENE_PRESETS[0].prompt;
      await AMZSSADraftStore.remove(PL_DRAFT_KEY);
      draftBadge.style.display = "none";
      showToast("已清空本次像素锁换景草稿", 2400);
    });

    backdrop.querySelectorAll("[data-pl-preset]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        var pid = chip.getAttribute("data-pl-preset");
        var found = AMZSSA_PIXEL_LOCK_SCENE_PRESETS.find(function (x) { return x.id === pid; });
        if (!found) return;
        isPureWhiteMode = Boolean(found.pureWhiteBg);
        backdrop.querySelectorAll("[data-pl-preset]").forEach(function (c) {
          c.classList.toggle("active", c === chip);
        });
        promptEl.value = found.prompt;
        if (isPureWhiteMode) {
          ratioSel.value = "1:1";
          ratioSel.dispatchEvent(new Event("change", { bubbles: true }));
        }
        scheduleSaveDraft();
      });
    });

    [promptEl, ratioSel, scaleSel, relightSel].forEach(function (el) {
      el.addEventListener("change", scheduleSaveDraft);
    });

    function cleanupModal() {
      window.removeEventListener("paste", onPaste);
      backdrop.remove();
    }

    async function onPaste(e) {
      if (!document.getElementById("amzssa-active-modal")) {
        window.removeEventListener("paste", onPaste);
        return;
      }
      if (e.target && e.target.closest && e.target.closest(".amzssa-paste-bar")) return;
      if (isTextEditingElement(e.target)) return;
      try {
        var res = await extractImageFromClipboardData(e.clipboardData);
        if (res && res.dataUrl) {
          e.preventDefault();
          applySlotImg(activeSlot, res.dataUrl);
          showToast("已粘贴图片到【" + (activeSlot === "prod" ? "① 自家沙发原图" : "② 参考场景图") + "】", 2600);
        }
      } catch (err) {
        showToast("粘贴失败：" + (err && err.message ? err.message : String(err)), 4000);
      }
    }
    window.addEventListener("paste", onPaste);

    backdrop.querySelector("#amzssa-m-close").addEventListener("click", cleanupModal);
    backdrop.addEventListener("click", function (e) {
      if (e.target === backdrop) cleanupModal();
    });

    function appendResultCard(item) {
      resultsList.unshift(item);
      resultsEl.style.display = "grid";
      var card = document.createElement("div");
      card.className = "amzssa-pl-card amzssa-batch-var-card";
      var iouPct = item.align && item.align.alignedIou ? Math.round(item.align.alignedIou * 100) + "%" : "100%";
      card.innerHTML =
        '<div class="amzssa-pl-img-wrap">' +
        '  <img class="amzssa-bv-img" src="' + item.dataUrl + '" alt="2K 锁面料成品" />' +
        '  <button type="button" class="amzssa-pl-hold-btn" title="按住鼠标可瞬间切换查看原图对比面料">按住对比原图</button>' +
        "</div>" +
        '<div class="amzssa-pl-meta">' +
        '  <div class="amzssa-bv-name" style="font-weight:700;font-size:12.5px;color:var(--amzssa-ink-1);">2K 锁原图面料成品 · ' + item.width + "×" + item.height + "</div>" +
        '  <div class="amzssa-tabular" style="font-size:12px;color:var(--amzssa-ink-2);margin-top:2px;">100% 原图织纹锁定 · 融光 ' + Math.round((item.relightStrength || 0) * 100) + "% · 轮廓吻合 " + iouPct + " · " + (item.model || "2K Pro") + "</div>" +
        '  <div class="amzssa-pl-card-actions">' +
        '    <button type="button" class="amzssa-action-btn primary" data-pl-act="dl" style="padding:5px 10px;font-size:12px;">下载 2K 原图</button>' +
        (inCanvas ? '    <button type="button" class="amzssa-action-btn" data-pl-act="canvas" style="padding:5px 10px;font-size:12px;">插入当前画布</button>' : "") +
        '    <button type="button" class="amzssa-action-btn" data-pl-act="asset" style="padding:5px 10px;font-size:12px;">存到我的资产</button>' +
        "  </div>" +
        "</div>";

      var imgEl = card.querySelector("img.amzssa-bv-img");
      var holdBtn = card.querySelector(".amzssa-pl-hold-btn");
      function showOrig(ev) {
        ev.stopPropagation();
        if (item.sourceProductUrl) imgEl.src = item.sourceProductUrl;
        holdBtn.textContent = "正在查看原图";
      }
      function showFinal(ev) {
        if (ev) ev.stopPropagation();
        imgEl.src = item.dataUrl;
        holdBtn.textContent = "按住对比原图";
      }
      holdBtn.addEventListener("pointerdown", showOrig);
      holdBtn.addEventListener("pointerup", showFinal);
      holdBtn.addEventListener("pointerleave", showFinal);
      holdBtn.addEventListener("pointercancel", showFinal);
      holdBtn.addEventListener("click", function (ev) { ev.stopPropagation(); });

      card.querySelector('[data-pl-act="dl"]').addEventListener("click", function () {
        triggerDataUrlDownload(item.dataUrl, "amzssa-pixellock-2k-" + Date.now() + ".jpg");
      });
      var toCanvasBtn = card.querySelector('[data-pl-act="canvas"]');
      if (toCanvasBtn) {
        toCanvasBtn.addEventListener("click", async function () {
          toCanvasBtn.disabled = true;
          await insertImageIntoCurrentCanvas(item.dataUrl, "锁面料 2K 场景图", "generated");
          showToast("已将 2K 锁面料成品插入当前画布右侧！", 3600);
          toCanvasBtn.disabled = false;
        });
      }
      var toAssetBtn = card.querySelector('[data-pl-act="asset"]');
      if (toAssetBtn) {
        toAssetBtn.addEventListener("click", async function () {
          if (typeof window.__AMZSSA_SAVE_IMAGE_ASSET__ !== "function") {
            showToast("请先下载保存至本地", 3000);
            return;
          }
          toAssetBtn.disabled = true;
          var f = dataUrlToFile(item.dataUrl, "amzssa-pixellock-2k");
          if (f) await window.__AMZSSA_SAVE_IMAGE_ASSET__(f).catch(function () {});
          showToast("已保存到「我的资产」库！", 3200);
          toAssetBtn.disabled = false;
        });
      }
      resultsEl.insertBefore(card, resultsEl.firstChild);
    }

    async function runPixelLockGenerate() {
      if (!prodDataUrl) {
        showToast("请先在左框 ① 上传或粘贴【卖家互助团自家沙发实拍原图】", 3800);
        return;
      }
      var scPrompt = (promptEl.value || "").trim();
      if (!isPureWhiteMode && !scPrompt && !sceneRefDataUrl) {
        showToast("请选一个样板间风格，或填写房间场景描述", 3600);
        return;
      }
      runBtn.disabled = true;
      runBtn.textContent = isPureWhiteMode ? "正在 2 秒直出纯白底原图面料..." : "正在 IS-Net 锁像素 + 2K 精修换景...";
      statusEl.textContent = isPureWhiteMode
        ? "本地 IS-Net 100% 保留原图面料像素并铺设纯白 #FFFFFF 底与接触阴影（约 2 秒）..."
        : "第 1/3 步：本地 IS-Net 高精度分离原图面料 -> 第 2/3 步：2K 商业精修绘制房间与真阴影 -> 第 3/3 步：100% 原图织纹像素回贴融合（约 25–35 秒）...";
      var t0 = Date.now();
      try {
        var preparedProd = await ensureDataUrlImage(prodDataUrl, 2400, 0.96);
        var preparedRef = !isPureWhiteMode && sceneRefDataUrl ? await ensureDataUrlImage(sceneRefDataUrl, 1600, 0.90) : "";
        var resp = await apiFetch("/api/amzssa/image/pixel-lock-scene", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            productImage: preparedProd,
            scenePrompt: scPrompt,
            sceneRefImage: preparedRef,
            pureWhiteBg: isPureWhiteMode,
            neutralizeWarmCast: opts.neutralizeWarmCast !== false,
            aspectRatio: ratioSel.value || (isPureWhiteMode ? "1:1" : "4:3"),
            scaleRatio: Number(scaleSel.value) || (isPureWhiteMode ? 0.76 : 0.68),
            relightStrength: isPureWhiteMode ? 0 : Number(relightSel.value),
          }),
        });
        var data = await resp.json().catch(function () { return {}; });
        if (!resp.ok || !data || !data.ok || !data.dataUrl) {
          throw new Error((data && data.error) || ("HTTP " + resp.status));
        }
        var sec = ((Date.now() - t0) / 1000).toFixed(1);
        statusEl.textContent = "出图完成（耗时 " + sec + "s · " + data.width + "×" + data.height + " 2K · 原图面料像素 100% 锁定）";
        appendResultCard(Object.assign({}, data, { sourceProductUrl: prodDataUrl }));
        AMZSSASfx.chime();
        showToast("2K 锁原图面料高写实场景图已生成！可按住图片右上角对比原图面料", 5200);
      } catch (err) {
        var msg = translateErrorMessage(err && err.message ? err.message : String(err));
        statusEl.textContent = "生成失败：" + msg;
        showToast("像素锁换景失败：" + msg, 5500);
      } finally {
        runBtn.disabled = false;
        runBtn.textContent = "生成 2K 锁面料高写实场景图";
      }
    }

    runBtn.addEventListener("click", runPixelLockGenerate);
    if (opts.autoRun && prodDataUrl) {
      setTimeout(runPixelLockGenerate, 180);
    }
  }

  function openReversePromptModal() {
    closeActiveModals();
    var compImageDataUrl = "";
    var ownSofaDataUrl = "";
    var activePasteSlot = "comp"; // "comp" | "own"

    var backdrop = document.createElement("div");
    backdrop.className = "amzssa-modal-backdrop";
    backdrop.id = "amzssa-active-modal";

    var gemLabel =
      lastStatusCache && lastStatusCache.geminiDedicatedReady
        ? "Gemini 中转模型 (" + lastStatusCache.geminiModelLabel + ")"
        : "Gemini 视觉槽位（待配独立链接，当前自动协同 GPT / LLM）";

    backdrop.innerHTML =
      '<div class="amzssa-modal-card">' +
      '  <div class="amzssa-modal-header">' +
      '    <div class="amzssa-modal-title">🔍 竞品图反推 & 一键生图（AMZSSA AI 大脑中枢）</div>' +
      '    <button type="button" class="amzssa-close-btn" id="amzssa-m-close">×</button>' +
      "  </div>" +
      buildSkuQuickPickerHtml("amzssa-rev", { buttonLabel: "一键带入自家图+07色卡+尺寸" }) +
      '  <div class="amzssa-dual-drop">' +
      '    <div class="amzssa-dropzone active-paste" id="amzssa-rev-drop-comp">' +
      '      <span class="amzssa-drop-badge">① 竞品参考图（必选 · 扒场景与布光）</span>' +
      '      <div style="font-weight:600;font-size:12px;">免下载直接粘贴，或点下方选本地文件 / 拖入</div>' +
      '      <div id="amzssa-rev-paste-comp" style="width:100%;margin-top:8px;"></div>' +
      '      <button type="button" class="amzssa-inline-pick-btn" id="amzssa-rev-pick-comp">📁 选择电脑图片</button>' +
      '      <input type="file" id="amzssa-rev-file-comp" accept="image/*" style="display:none" />' +
      '      <img id="amzssa-rev-preview-comp" class="amzssa-preview-media" style="display:none;max-height:140px;" />' +
      "    </div>" +
      '    <div class="amzssa-dropzone" id="amzssa-rev-drop-own">' +
      '      <span class="amzssa-drop-badge">② 卖家互助团自家沙发实拍图（可选 · 锁产品外观）</span>' +
      '      <div style="font-weight:600;font-size:12px;">免下载直接粘贴自家图，一键直接换景出图</div>' +
      '      <div id="amzssa-rev-paste-own" style="width:100%;margin-top:8px;"></div>' +
      '      <button type="button" class="amzssa-inline-pick-btn" id="amzssa-rev-pick-own">📁 选择电脑图片</button>' +
      '      <input type="file" id="amzssa-rev-file-own" accept="image/*" style="display:none" />' +
      '      <img id="amzssa-rev-preview-own" class="amzssa-preview-media" style="display:none;max-height:140px;" />' +
      "    </div>" +
      "  </div>" +
      '  <div class="amzssa-form-grid">' +
      '    <div class="amzssa-field">' +
      "      <label>反推目标方向</label>" +
      '      <select id="amzssa-rev-mode" class="amzssa-select">' +
      '        <option value="scene">复刻高转化美式客厅场景与光影（替换成卖家互助团自家沙发）</option>' +
      '        <option value="whitebg">提炼纯白底主图机位、留白与布光参数</option>' +
      '        <option value="video">拆解为 Google Flow 开箱/动态视频镜头提示词</option>' +
      '        <option value="selling">拆解竞品卖点结构图构图（剖面/对比/细节）</option>' +
      "      </select>" +
      "    </div>" +
      '    <div class="amzssa-field">' +
      "      <label>视觉反推大脑模型</label>" +
      '      <select id="amzssa-rev-model" class="amzssa-select">' +
      '        <option value="gpt-4.1">GPT / LLM 主力视觉大脑 (gpt-4.1)</option>' +
      '        <option value="gemini-relay">' + gemLabel + "</option>" +
      "      </select>" +
      "    </div>" +
      "  </div>" +
      '  <div class="amzssa-field">' +
      "    <label>补充说明（可选：比如自家沙发是米色宽条灯芯绒 L 型）</label>" +
      '    <input id="amzssa-rev-note" class="amzssa-input" placeholder="例如：把场景里的沙发换成我家浅燕麦色灯芯绒无骨主推沙发/家居单品，保留左窗自然光" />' +
      "  </div>" +
      buildInlineDimWidgetHtml("amzssa-rev", { compact: true }) +
      buildMultiCustomizeHtml("amzssa-rev") +
      '  <label class="amzssa-rev-pixlock-box">' +
      '    <input type="checkbox" id="amzssa-rev-pixel-lock" checked />' +
      '    <span><strong>默认开启 · 100% 锁死我家沙发原图面料像素（2K 商业精修换景/白底）</strong> — 不让 AI 重画沙发，一针一线保留原图面料；仅在需要旋转沙发拍摄角度或换色卡时再取消勾选（取消后后台仍自动走 1:1 微距切片 + Lab 锁色）</span>' +
      "  </label>" +
      '  <div class="amzssa-action-row">' +
      '    <button type="button" class="amzssa-action-btn" id="amzssa-rev-copy" style="display:none">📋 复制提示词</button>' +
      '    <button type="button" class="amzssa-action-btn" id="amzssa-rev-send" style="display:none">🚀 带入生图台（不立即跑）</button>' +
      '    <button type="button" class="amzssa-action-btn accent" id="amzssa-rev-send-run" style="display:none">⚡ 立即去生图</button>' +
      '    <button type="button" class="amzssa-action-btn" id="amzssa-rev-run">🔍 仅扒取提示词</button>' +
      '    <button type="button" class="amzssa-action-btn primary" id="amzssa-rev-oneclick">⚡ 一键扒词并直接生图</button>' +
      "  </div>" +
      '  <div id="amzssa-rev-output" class="amzssa-result-box" style="display:none"></div>' +
      "</div>";

    document.body.appendChild(backdrop);

    var dropComp = backdrop.querySelector("#amzssa-rev-drop-comp");
    var dropOwn = backdrop.querySelector("#amzssa-rev-drop-own");
    var fileComp = backdrop.querySelector("#amzssa-rev-file-comp");
    var fileOwn = backdrop.querySelector("#amzssa-rev-file-own");
    var prevComp = backdrop.querySelector("#amzssa-rev-preview-comp");
    var prevOwn = backdrop.querySelector("#amzssa-rev-preview-own");
    var outBox = backdrop.querySelector("#amzssa-rev-output");
    var runBtn = backdrop.querySelector("#amzssa-rev-run");
    var oneClickBtn = backdrop.querySelector("#amzssa-rev-oneclick");
    var copyBtn = backdrop.querySelector("#amzssa-rev-copy");
    var sendBtn = backdrop.querySelector("#amzssa-rev-send");
    var sendRunBtn = backdrop.querySelector("#amzssa-rev-send-run");
    var revPixelLockChk = backdrop.querySelector("#amzssa-rev-pixel-lock");
    var revDim = wireInlineDimWidget(backdrop, "amzssa-rev", { autoPersist: true });
    var revMulti = wireMultiCustomizeSection(backdrop, "amzssa-rev", {
      onChange: function (st) {
        if (st.swatches.length >= 2) {
          oneClickBtn.textContent = "🎨 一键扒词并批量出 " + st.swatches.length + " 色同场景套图";
          sendRunBtn.textContent = "🎨 批量出 " + st.swatches.length + " 色同场景套图";
        } else {
          oneClickBtn.textContent = "⚡ 一键扒词并直接生图";
          sendRunBtn.textContent = "⚡ 立即去生图";
        }
      },
    });
    var extractedEnglishPrompt = "";

    function setActiveSlot(slot) {
      activePasteSlot = slot;
      dropComp.classList.toggle("active-paste", slot === "comp");
      dropOwn.classList.toggle("active-paste", slot === "own");
    }

    function setSlotImage(slot, dataUrl) {
      if (slot === "own") {
        ownSofaDataUrl = dataUrl;
        prevOwn.src = dataUrl;
        prevOwn.style.display = "block";
      } else {
        compImageDataUrl = dataUrl;
        prevComp.src = dataUrl;
        prevComp.style.display = "block";
      }
    }

    function wireDropzone(zoneEl, inputEl, slot, pasteHostId, pickBtnId) {
      var pasteHost = backdrop.querySelector("#" + pasteHostId);
      if (pasteHost) {
        pasteHost.appendChild(createPasteBarElement({
          compact: true,
          placeholder: slot === "own" ? "📋 点此 Ctrl+V 或右键粘贴自家图/链接" : "📋 点此 Ctrl+V 或右键粘贴竞品图/链接",
          onFocusSlot: function () { setActiveSlot(slot); },
          onImage: function (dUrl) {
            setSlotImage(slot, dUrl);
            if (slot === "own") { lastOperatorProductDataUrl = dUrl; lastOperatorProductName = "粘贴的产品图"; }
          },
        }));
      }
      var pickBtn = backdrop.querySelector("#" + pickBtnId);
      if (pickBtn) {
        pickBtn.addEventListener("click", function (e) {
          e.stopPropagation();
          setActiveSlot(slot);
          inputEl.click();
        });
      }
      zoneEl.addEventListener("mouseenter", function () {
        setActiveSlot(slot);
      });
      zoneEl.addEventListener("click", function (e) {
        setActiveSlot(slot);
        if (e.target && e.target.closest && e.target.closest(".amzssa-paste-bar, button, input")) return;
        inputEl.click();
      });
      zoneEl.addEventListener("dragover", function (e) {
        e.preventDefault();
        setActiveSlot(slot);
      });
      zoneEl.addEventListener("drop", async function (e) {
        e.preventDefault();
        var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (f && f.type && f.type.indexOf("image/") === 0) {
          setSlotImage(slot, await fileToDataUrl(f));
        }
      });
      inputEl.addEventListener("change", async function (e) {
        var f = e.target.files && e.target.files[0];
        if (!f) return;
        setSlotImage(slot, await fileToDataUrl(f));
      });
    }

    wireDropzone(dropComp, fileComp, "comp", "amzssa-rev-paste-comp", "amzssa-rev-pick-comp");
    wireDropzone(dropOwn, fileOwn, "own", "amzssa-rev-paste-own", "amzssa-rev-pick-own");

    wireSkuQuickPicker(backdrop, "amzssa-rev", {
      onApply: async function (item, chosenSlot, api) {
        if (chosenSlot) {
          var dUrl = await api.fetchSlot(chosenSlot);
          setSlotImage("own", dUrl);
          lastOperatorProductDataUrl = dUrl;
          lastOperatorProductName = item.sku + "_" + chosenSlot;
        }
        var hasSw = false;
        if (item.slots && item.slots["07_swatch_flat"] && revMulti && typeof revMulti.addSwatch === "function") {
          var swUrl = await api.fetchSlot("07_swatch_flat");
          revMulti.addSwatch(swUrl, item.colorZh || item.colorEn || item.sku);
          hasSw = true;
        }
        var noteEl = backdrop.querySelector("#amzssa-rev-note");
        if (noteEl && api.notesSummary) noteEl.value = api.notesSummary;
        if (api.dimSpec && revDim && typeof revDim.setSpec === "function") {
          revDim.setSpec(api.dimSpec);
        }
        showToast(
          "已从 SKU 母库带入【" +
            item.sku +
            "】：自家原图" +
            (hasSw ? " + 07微距色卡" : "") +
            (api.dimSpec ? " + 尺寸锁 " + formatDimSummaryZh(api.dimSpec) : ""),
          4600
        );
      },
    });

    function cleanupModal() {
      window.removeEventListener("paste", onPaste);
      backdrop.remove();
    }

    async function onPaste(e) {
      if (!document.getElementById("amzssa-active-modal")) {
        window.removeEventListener("paste", onPaste);
        return;
      }
      if (e.target && e.target.closest && e.target.closest(".amzssa-paste-bar")) return;
      if (isTextEditingElement(e.target)) return;
      try {
        var targetSlot = activePasteSlot;
        var res = await extractImageFromClipboardData(e.clipboardData);
        if (res && res.dataUrl) {
          e.preventDefault();
          setSlotImage(targetSlot, res.dataUrl);
          if (targetSlot === "own") { lastOperatorProductDataUrl = res.dataUrl; lastOperatorProductName = res.sourceName; }
          showToast("✅ 已免下载粘贴图片到【" + (targetSlot === "own" ? "② 自家产品图" : "① 竞品参考图") + "】！", 3000);
        }
      } catch (err) {
        showToast("粘贴图片失败：" + (err && err.message ? err.message : String(err)), 4500);
      }
    }
    window.addEventListener("paste", onPaste);

    backdrop.querySelector("#amzssa-m-close").addEventListener("click", cleanupModal);
    backdrop.addEventListener("click", function (e) {
      if (e.target === backdrop) cleanupModal();
    });

    copyBtn.addEventListener("click", function () {
      var textToCopy = extractedEnglishPrompt || outBox.textContent || "";
      navigator.clipboard.writeText(textToCopy).then(function () {
        showToast("已复制英文生图词！");
      });
    });

    sendBtn.addEventListener("click", function () {
      var textToUse = extractedEnglishPrompt || outBox.textContent || "";
      if (sendToImageStudio({
        prompt: textToUse,
        ownSofaDataUrl: ownSofaDataUrl,
        swatchDataUrl: revMulti.swatchDataUrl,
        propItems: revMulti.propItems,
        autoRun: false,
      })) {
        cleanupModal();
        var totalExtra = (revMulti.swatchDataUrl ? 1 : 0) + revMulti.propItems.length;
        showToast(
          ownSofaDataUrl
            ? "✅ 已将提示词 + 自家产品图" + (totalExtra ? " + " + totalExtra + " 张色卡/软装参考图" : "") + "自动带入「快速生图」！"
            : "✅ 已将提示词自动带入「快速生图」，拖入自家沙发图即可生成！",
          4500
        );
      }
    });

    sendRunBtn.addEventListener("click", function () {
      var textToUse = extractedEnglishPrompt || outBox.textContent || "";
      var revModeCur = (backdrop.querySelector("#amzssa-rev-mode") && backdrop.querySelector("#amzssa-rev-mode").value) || "scene";
      if (
        revPixelLockChk &&
        revPixelLockChk.checked &&
        ownSofaDataUrl &&
        (revModeCur === "scene" || revModeCur === "whitebg") &&
        revMulti.swatches.length === 0 &&
        revMulti.propItems.length === 0
      ) {
        cleanupModal();
        openPixelLockSceneModal(ownSofaDataUrl, {
          scenePrompt: textToUse,
          sceneRefImage: revModeCur === "scene" ? compImageDataUrl : "",
          pureWhiteBg: revModeCur === "whitebg",
          aspectRatio: revModeCur === "whitebg" ? "1:1" : "4:3",
          autoRun: true,
        });
        return;
      }
      if (revMulti.swatches.length >= 2) {
        if (!ownSofaDataUrl) {
          showToast("⚠️ 批量出多色变体需要先在右框 ② 上传或粘贴【卖家互助团自家沙发实拍图】！", 4800);
          return;
        }
        cleanupModal();
        openBatchSwatchRunnerModal({
          titleLabel: "竞品反推同场景多色变体",
          basePrompt: textToUse,
          ownSofaDataUrl: ownSofaDataUrl,
          compSceneDataUrl: compImageDataUrl,
          swatches: revMulti.swatches,
          propItems: revMulti.propItems,
          aspectRatio: "4:3",
        });
        return;
      }
      if (sendToImageStudio({
        prompt: textToUse,
        ownSofaDataUrl: ownSofaDataUrl,
        swatchDataUrl: revMulti.swatchDataUrl,
        propItems: revMulti.propItems,
        autoRun: true,
      })) {
        cleanupModal();
        showToast(
          ownSofaDataUrl
            ? "🚀 已携全部参考图自动启动高清生图，请稍候查看成品！"
            : "🚀 已自动启动高清生图，请稍候查看成品！",
          4500
        );
      }
    });

    async function executeReverse(autoJumpAndGenerate) {
      if (!compImageDataUrl) {
        showToast("请先在左框上传或按 Ctrl+V 粘贴一张【① 竞品参考图】");
        return;
      }
      runBtn.disabled = true;
      oneClickBtn.disabled = true;
      runBtn.textContent = "大脑拆解中...";
      oneClickBtn.textContent = autoJumpAndGenerate ? "第 1/2 步：反推竞品图..." : "请稍候...";
      outBox.style.display = "block";
      outBox.textContent = "正在调用卖家互助团视觉大脑中枢分析竞品构图与布光，请稍候（约 5–15 秒）...";

      var mode = backdrop.querySelector("#amzssa-rev-mode").value;
      var model = backdrop.querySelector("#amzssa-rev-model").value;
      var note = (backdrop.querySelector("#amzssa-rev-note").value || "").trim();

      var modeGuide = {
        scene:
          "请忽略原图竞品沙发款式，精准提取房间建筑结构、地板、墙面、软装道具、摄影机位角度、自然光/漫射光方向和低饱和色调，输出一套用于【将卖家互助团主推沙发/家居单品实拍图（reference image）等比植入该高转化美式/澳式客厅】的生图提示词。",
        whitebg:
          "请提炼原图的商业棚拍机位角度、主体占比留白、底部接触阴影和织物布光方式，输出一套用于【将卖家互助团主推沙发/家居单品实拍图精修为 Amazon/Walmart 合规纯白底 #FFFFFF 主图】的生图提示词。",
        video:
          "请基于原图构图与视觉焦点，输出一套适配 Google Flow (Omni 1.2 Flash / Veo 3.1) 的 6–8 秒高转化电商主图视频 / 开箱回弹膨胀动态英文提示词（强调主体不畸变、真实物理光影）。",
        selling:
          "请拆解原图卖点表达结构（如海绵剖面、产品包装与空间体量对比、面料微距或尺寸留白底图），输出一套不含任何乱码文字、可直接出干净商用底图的英文生图提示词。",
      }[mode];

      try {
        var compactImg = await compressImageDataUrl(compImageDataUrl, 1280, 0.85);
        var resp = await apiFetch("/api/amzssa/proxy/brain/chat/completions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: model,
            temperature: 0.4,
            messages: [
              {
                role: "system",
                content:
                  "你是卖家互助团（AMZSSA）现代家居主推产品/床垫首席视觉摄影导演。请严格按以下两段格式输出：\n【一、中文构图与布光拆解】（机位/占比/光线/软装/避坑点，简明 4 行）\n【二、可直接复制的高精度英文生图 Prompt】\n```prompt\n<纯英文高质量提示词，必须包含 strict preservation of the EXACT sofa silhouette and fabric texture from the reference image, zero text, zero watermark>\n```",
              },
              {
                role: "user",
                content: [
                  {
                    type: "text",
                    text:
                      modeGuide +
                      (note ? "\n运营额外要求：" + note : "") +
                      (revDim.getSpec()
                        ? "\n【必须遵守的真实产品物理尺寸与开箱比例锁定（即使原竞品图是大沙发，也必须把生成的英文 Prompt 调整为严格符合以下我家真实尺寸的比例与参照物）】：\n" +
                          revDim.getDirective(mode === "video" ? "video" : "image", mode === "whitebg" ? "纯白底" : "")
                        : ""),
                  },
                  {
                    type: "image_url",
                    image_url: { url: compactImg },
                  },
                ],
              },
            ],
          }),
        });

        var actualModel = resp.headers.get("X-AMZSSA-Brain-Actual") || model;
        var data = await resp.json();
        if (!resp.ok) {
          throw new Error((data && data.error && data.error.message) || "HTTP " + resp.status);
        }
        var content =
          (data &&
            data.choices &&
            data.choices[0] &&
            data.choices[0].message &&
            data.choices[0].message.content) ||
          "";
        outBox.textContent = "（本次执行大脑：" + actualModel + "）\n\n" + content;
        var pm = content.match(/```(?:prompt)?\s*([\s\S]*?)```/i);
        extractedEnglishPrompt = pm ? pm[1].trim() : content.trim();
        copyBtn.style.display = "inline-flex";
        sendBtn.style.display = "inline-flex";
        sendRunBtn.style.display = "inline-flex";

        if (autoJumpAndGenerate && extractedEnglishPrompt) {
          if (
            revPixelLockChk &&
            revPixelLockChk.checked &&
            ownSofaDataUrl &&
            (mode === "scene" || mode === "whitebg") &&
            revMulti.swatches.length === 0 &&
            revMulti.propItems.length === 0
          ) {
            cleanupModal();
            openPixelLockSceneModal(ownSofaDataUrl, {
              scenePrompt: extractedEnglishPrompt,
              sceneRefImage: mode === "scene" ? compImageDataUrl : "",
              pureWhiteBg: mode === "whitebg",
              aspectRatio: mode === "whitebg" ? "1:1" : "4:3",
              autoRun: true,
            });
            return;
          }
          if (revMulti.swatches.length >= 2) {
            if (!ownSofaDataUrl) {
              showToast("✅ 提示词已扒完！请补传右框 ②【卖家互助团自家沙发实拍图】，再点下方「🎨 批量出多色套图」即可！", 6000);
              return;
            }
            cleanupModal();
            openBatchSwatchRunnerModal({
              titleLabel: "竞品反推同场景多色变体",
              basePrompt: extractedEnglishPrompt,
              ownSofaDataUrl: ownSofaDataUrl,
              compSceneDataUrl: compImageDataUrl,
              swatches: revMulti.swatches,
              propItems: revMulti.propItems,
              aspectRatio: mode === "whitebg" ? "1:1" : "4:3",
            });
            return;
          }
          if (sendToImageStudio({
            prompt: extractedEnglishPrompt,
            ownSofaDataUrl: ownSofaDataUrl,
            swatchDataUrl: revMulti.swatchDataUrl,
            propItems: revMulti.propItems,
            autoRun: true,
          })) {
            cleanupModal();
            showToast(
              ownSofaDataUrl
                ? "⚡ 第 2/2 步：已自动带入提示词 + 自家产品及色卡/软装参考图，正在为您生成高清成品！"
                : "⚡ 第 2/2 步：已自动带入反推提示词并开始生图！",
              5500
            );
            return;
          }
        }
      } catch (err) {
        outBox.textContent = "反推失败：" + translateErrorMessage(err && err.message ? err.message : String(err));
      } finally {
        runBtn.disabled = false;
        oneClickBtn.disabled = false;
        runBtn.textContent = "🔍 仅扒取提示词";
        oneClickBtn.textContent =
          revMulti.swatches.length >= 2
            ? "🎨 一键扒词并批量出 " + revMulti.swatches.length + " 色同场景套图"
            : "⚡ 一键扒词并直接生图";
      }
    }

    runBtn.addEventListener("click", function () {
      executeReverse(false);
    });
    oneClickBtn.addEventListener("click", function () {
      executeReverse(true);
    });
  }

  // =========================================================================
  // 3B. 模态弹窗：🧼 工厂展厅/背板脏图 → 一键洗纯白底标准母图
  // =========================================================================
  function openFactoryCleanseModal() {
    closeActiveModals();
    var factoryImgDataUrl = "";

    var backdrop = document.createElement("div");
    backdrop.className = "amzssa-modal-backdrop";
    backdrop.id = "amzssa-active-modal";

    backdrop.innerHTML =
      '<div class="amzssa-modal-card">' +
      '  <div class="amzssa-modal-header">' +
      '    <div class="amzssa-modal-title">🧼 工厂展厅/背板图 → 一键洗纯白底标准母图</div>' +
      '    <button type="button" class="amzssa-close-btn" id="amzssa-m-close">×</button>' +
      "  </div>" +
      '  <div style="font-size:12px;opacity:.76;line-height:1.6;margin-bottom:12px;">' +
      "    免 PS 手工抠图！直接拖入合资工厂展厅、简易棚带假墙背板的手机实拍图，自动剥离杂乱背板与相邻家具、去吊牌去土味抱枕、纠展厅黄光偏色，洗出 100% 锁轮廓的纯净白底标准母图。" +
      "  </div>" +
      buildSkuQuickPickerHtml("amzssa-cln", { buttonLabel: "一键载入待洗原图" }) +
      '  <div class="amzssa-dropzone active-paste" id="amzssa-cln-drop">' +
      '    <span class="amzssa-drop-badge">工厂展厅 / 带背板实拍原图</span>' +
      '    <div style="font-weight:600;font-size:13px;">免下载直接粘贴微信/网页原图，或点下方选本地文件</div>' +
      '    <div id="amzssa-cln-paste-host" style="width:100%;max-width:520px;margin:8px auto 4px;"></div>' +
      '    <button type="button" class="amzssa-inline-pick-btn" id="amzssa-cln-pick">📁 从电脑选择图片</button>' +
      '    <div style="font-size:12px;opacity:.65;margin-top:4px;">小提示：若展厅旁边紧挨别的沙发，先花 2 秒粗裁出目标沙发效果更稳</div>' +
      '    <input type="file" id="amzssa-cln-file" accept="image/*" style="display:none" />' +
      '    <img id="amzssa-cln-preview" class="amzssa-preview-media" style="display:none" />' +
      "  </div>" +
      '  <div class="amzssa-form-grid">' +
      '    <div class="amzssa-field">' +
      "      <label>目标机位角度</label>" +
      '      <select id="amzssa-cln-angle" class="amzssa-select">' +
      '        <option value="keep">严格保持原图实拍角度（最保真、最稳，推荐默认）</option>' +
      '        <option value="front">轻微摆正为 Amazon 正前平视主图视角</option>' +
      '        <option value="3quarter">微调为 Wayfair / 独立站 30° 黄金 3/4 立体视角</option>' +
      "      </select>" +
      "    </div>" +
      '    <div class="amzssa-field">' +
      "      <label>自动清洗勾选项</label>" +
      '      <div style="display:flex;flex-direction:column;gap:6px;padding-top:4px;font-size:12px;">' +
      '        <label style="display:flex;align-items:center;gap:6px;margin:0;cursor:pointer;font-weight:500;">' +
      '          <input type="checkbox" id="amzssa-cln-strip-props" checked /> 自动去掉样品吊牌、价格签与工厂乱搭花抱枕' +
      "        </label>" +
      '        <label style="display:flex;align-items:center;gap:6px;margin:0;cursor:pointer;font-weight:500;">' +
      '          <input type="checkbox" id="amzssa-cln-fix-color" checked /> 自动纠正展厅黄光/顶灯偏色为 5500K 中性日光' +
      "        </label>" +
      "      </div>" +
      "    </div>" +
      "  </div>" +
      '  <div class="amzssa-field">' +
      "    <label>补充说明（可选：比如“保留自带同色两个扶手腰枕”或“面料为浅燕麦宽条灯芯绒”）</label>" +
      '    <input id="amzssa-cln-note" class="amzssa-input" placeholder="例如：去掉中间那个花抱枕和右下角白色吊牌，保留沙发原本的米白色雪尼尔质感" />' +
      "  </div>" +
      '  <div class="amzssa-action-row">' +
      '    <button type="button" class="amzssa-action-btn" id="amzssa-cln-send">🚀 带入生图台（先调参数）</button>' +
      '    <button type="button" class="amzssa-action-btn accent" id="amzssa-cln-run">🧼 AI 去吊牌抱枕洗白底</button>' +
      '    <button type="button" class="amzssa-action-btn primary" id="amzssa-cln-pixlock-wb">🔒 2秒直出 100% 锁原面料纯白底</button>' +
      "  </div>" +
      '  <div id="amzssa-cln-wb-result" style="display:none;margin-top:12px;"></div>' +
      "</div>";

    document.body.appendChild(backdrop);

    var drop = backdrop.querySelector("#amzssa-cln-drop");
    var fileInput = backdrop.querySelector("#amzssa-cln-file");
    var preview = backdrop.querySelector("#amzssa-cln-preview");

    function setImg(dataUrl) {
      factoryImgDataUrl = dataUrl;
      preview.src = dataUrl;
      preview.style.display = "block";
    }

    wireSkuQuickPicker(backdrop, "amzssa-cln", {
      onApply: async function (item, chosenSlot, api) {
        if (chosenSlot) {
          var dUrl = await api.fetchSlot(chosenSlot);
          setImg(dUrl);
        }
        var clnNote = backdrop.querySelector("#amzssa-cln-note");
        if (clnNote && api.notesSummary) clnNote.value = api.notesSummary;
        if (api.dimSpec) saveActiveDimSpec(api.dimSpec);
        showToast("已从 SKU 母库载入【" + item.sku + "】原图与面料说明！", 3600);
      },
    });

    var clnPasteHost = backdrop.querySelector("#amzssa-cln-paste-host");
    if (clnPasteHost) {
      clnPasteHost.appendChild(createPasteBarElement({
        placeholder: "📋 免下载粘贴：点此按 Ctrl+V，或右键→粘贴微信/网页图片或图片链接",
        onImage: function (dUrl) { setImg(dUrl); },
      }));
    }
    backdrop.querySelector("#amzssa-cln-pick").addEventListener("click", function (e) {
      e.stopPropagation();
      fileInput.click();
    });
    drop.addEventListener("click", function (e) {
      if (e.target && e.target.closest && e.target.closest(".amzssa-paste-bar, button, input")) return;
      fileInput.click();
    });
    drop.addEventListener("dragover", function (e) {
      e.preventDefault();
    });
    drop.addEventListener("drop", async function (e) {
      e.preventDefault();
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f && f.type && f.type.indexOf("image/") === 0) setImg(await fileToDataUrl(f));
    });
    fileInput.addEventListener("change", async function (e) {
      var f = e.target.files && e.target.files[0];
      if (f) setImg(await fileToDataUrl(f));
    });

    function cleanup() {
      window.removeEventListener("paste", onPaste);
      backdrop.remove();
    }

    async function onPaste(e) {
      if (!document.getElementById("amzssa-active-modal")) {
        window.removeEventListener("paste", onPaste);
        return;
      }
      if (e.target && e.target.closest && e.target.closest(".amzssa-paste-bar")) return;
      if (isTextEditingElement(e.target)) return;
      try {
        var res = await extractImageFromClipboardData(e.clipboardData);
        if (res && res.dataUrl) {
          e.preventDefault();
          setImg(res.dataUrl);
          showToast("✅ 已免下载粘贴工厂原图！", 3000);
        }
      } catch (err) {
        showToast("粘贴图片失败：" + (err && err.message ? err.message : String(err)), 4500);
      }
    }
    window.addEventListener("paste", onPaste);

    backdrop.querySelector("#amzssa-m-close").addEventListener("click", cleanup);
    backdrop.addEventListener("click", function (e) {
      if (e.target === backdrop) cleanup();
    });

    function buildCleansePrompt() {
      var angle = backdrop.querySelector("#amzssa-cln-angle").value;
      var stripProps = backdrop.querySelector("#amzssa-cln-strip-props").checked;
      var fixColor = backdrop.querySelector("#amzssa-cln-fix-color").checked;
      var note = (backdrop.querySelector("#amzssa-cln-note").value || "").trim();

      var angleText =
        angle === "front"
          ? "Subtly square and level the perspective to a clean straight-on eye-level front hero product angle."
          : angle === "3quarter"
          ? "Present the exact sofa from a balanced 30-degree three-quarter front angle at waist-to-chest height to showcase plush seat depth."
          : "Strictly preserve the exact camera angle and perspective of the foreground sofa in the reference photo.";

      var stripText = stripProps
        ? "Automatically remove all factory sample hangtags, paper labels, price stickers, plastic wrap, foreground coffee tables, and mismatched non-original decorative throw pillows, seamlessly reconstructing clean continuous sofa upholstery and seam lines underneath."
        : "Keep any matching cushions that clearly belong to the sofa set, while still removing all showroom tags, tables, rugs, and background clutter.";

      var colorText = fixColor
        ? "Neutralize harsh factory showroom warm-yellow or fluorescent ceiling light casts into balanced, color-accurate 5500K commercial studio daylight so true fabric color and weave grain appear crisp and authentic."
        : "Maintain natural balanced studio lighting faithful to the original upholstery color.";

      var prompt =
        "Commercial e-commerce master studio purification of the EXACT foreground main modern upholstered sofa / furniture piece from the factory showroom reference photo. " +
        "Completely strip away the entire factory showroom background, studio backdrop boards, fake walls, curtains, floor tiles, spotlights, and any neighboring background furniture. " +
        stripText + " " +
        colorText + " " +
        angleText + " " +
        "Strictly lock 100% of the sofa's authentic silhouette, armrest width, seat cushions, stitching seams, and tactile fabric texture (corduroy / chenille / bouclé / knit). " +
        "Isolate cleanly centered (occupying 65% of canvas width with generous even margins) on a seamless pure white background (#FFFFFF, RGB 255,255,255), anchored only by a subtle realistic soft floor contact shadow directly beneath the sofa base. Zero props, zero text, zero watermarks, ultra-sharp 4K Amazon & Koala catalog master photo quality.";

      if (note) prompt += " Additional instruction: " + note;
      return prompt;
    }

    function triggerCleanse(autoRun) {
      if (!factoryImgDataUrl) {
        showToast("请先上传、拖入或按 Ctrl+V 粘贴一张工厂展厅/背板实拍图");
        return;
      }
      var prompt = buildCleansePrompt();
      if (sendToImageStudio({ prompt: prompt, ownSofaDataUrl: factoryImgDataUrl, autoRun: autoRun })) {
        cleanup();
        showToast(
          autoRun
            ? "🧼 已带入工厂原图并自动启动 4K 洗白底母图！出图后记得点「加入我的资产」方便复用。"
            : "🚀 已将工厂原图 + 洗白底专业提示词带入「快速生图」，确认尺寸后点生成即可！",
          5200
        );
      }
    }

    backdrop.querySelector("#amzssa-cln-send").addEventListener("click", function () {
      triggerCleanse(false);
    });
    backdrop.querySelector("#amzssa-cln-run").addEventListener("click", function () {
      triggerCleanse(true);
    });
    var clnPixBtn = backdrop.querySelector("#amzssa-cln-pixlock-wb");
    var clnWbRes = backdrop.querySelector("#amzssa-cln-wb-result");
    if (clnPixBtn && clnWbRes) {
      clnPixBtn.addEventListener("click", async function () {
        if (!factoryImgDataUrl) {
          showToast("请先上传、拖入或按 Ctrl+V 粘贴一张工厂原图");
          return;
        }
        var fixColor = Boolean(backdrop.querySelector("#amzssa-cln-fix-color") && backdrop.querySelector("#amzssa-cln-fix-color").checked);
        clnPixBtn.disabled = true;
        clnPixBtn.textContent = "⏳ 正在 IS-Net 锁像素去底（约 2 秒）...";
        try {
          var preparedProd = await ensureDataUrlImage(factoryImgDataUrl, 2400, 0.96);
          var resp = await apiFetch("/api/amzssa/image/pixel-lock-scene", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              productImage: preparedProd,
              pureWhiteBg: true,
              neutralizeWarmCast: fixColor,
              aspectRatio: "1:1",
              scaleRatio: 0.84,
            }),
          });
          var data = await resp.json().catch(function () { return {}; });
          if (!resp.ok || !data || !data.ok || !data.dataUrl) {
            throw new Error((data && data.error) || ("HTTP " + resp.status));
          }
          var inCanvasNow = Boolean(window.__AMZSSA_ACTIVE_CANVAS__ && typeof window.__AMZSSA_ACTIVE_CANVAS__.setNodes === "function");
          clnWbRes.style.display = "block";
          clnWbRes.innerHTML =
            '<div class="amzssa-pl-card" style="display:flex;gap:12px;align-items:center;padding:10px;border-radius:12px;border:1px solid var(--amzssa-craft-border);background:var(--amzssa-bg-surface);">' +
            '  <img src="' + data.dataUrl + '" style="width:128px;height:128px;object-fit:contain;border-radius:8px;background:#fff;border:1px solid var(--amzssa-border);flex-shrink:0;" alt="2K纯白底" />' +
            '  <div style="flex:1;min-width:0;">' +
            '    <div style="font-weight:700;font-size:13px;color:var(--amzssa-craft-ink);">2K 纯白底 #FFFFFF 成品（100% 锁死原图面料，0 重画）</div>' +
            '    <div class="amzssa-tabular" style="font-size:12px;color:var(--amzssa-ink-2);margin:4px 0 8px;">分辨率 ' + data.width + "×" + data.height + " · 若表面有吊牌/花抱枕挡住沙发，请改点左侧「AI 去吊牌抱枕洗白底」</div>" +
            '    <div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            '      <button type="button" class="amzssa-action-btn primary" id="amzssa-cln-wb-dl" style="padding:5px 11px;font-size:12px;">下载 2K 纯白底</button>' +
            '      <button type="button" class="amzssa-action-btn" id="amzssa-cln-wb-asset" style="padding:5px 11px;font-size:12px;">存到我的资产</button>' +
            (inCanvasNow ? '      <button type="button" class="amzssa-action-btn" id="amzssa-cln-wb-canvas" style="padding:5px 11px;font-size:12px;">插入当前画布</button>' : "") +
            "    </div>" +
            "  </div>" +
            "</div>";
          clnWbRes.querySelector("#amzssa-cln-wb-dl").addEventListener("click", function () {
            triggerDataUrlDownload(data.dataUrl, "amzssa-whitebg-pixlock-" + Date.now() + ".jpg");
          });
          clnWbRes.querySelector("#amzssa-cln-wb-asset").addEventListener("click", async function () {
            if (typeof window.__AMZSSA_SAVE_IMAGE_ASSET__ !== "function") return;
            var f = dataUrlToFile(data.dataUrl, "amzssa-whitebg-pixlock");
            if (f) await window.__AMZSSA_SAVE_IMAGE_ASSET__(f).catch(function () {});
            showToast("已保存到「我的资产」库！", 3200);
          });
          var toCan = clnWbRes.querySelector("#amzssa-cln-wb-canvas");
          if (toCan) {
            toCan.addEventListener("click", async function () {
              await insertImageIntoCurrentCanvas(data.dataUrl, "纯白底母图（100%锁面料）", "main-product");
              showToast("已插入当前画布右侧！", 3200);
            });
          }
          AMZSSASfx.chime();
          showToast("✅ 2K 纯白底母图已直出（100% 保留原图织纹像素）！", 4200);
        } catch (err) {
          showToast("像素锁白底失败：" + translateErrorMessage(err && err.message ? err.message : String(err)), 5000);
        } finally {
          clnPixBtn.disabled = false;
          clnPixBtn.textContent = "🔒 2秒直出 100% 锁原面料纯白底";
        }
      });
    }
  }

  // =========================================================================
  // 3C. 模态弹窗：🎬 爆款短视频拉片拆解 & 一键生成画布复刻流 + FFmpeg 拼接成片（v5.3）
  // =========================================================================
  async function createViralCloneCanvasProject(result, ownSofaDataUrl, customSceneDataUrl, customSceneLabel, dimSpec) {
    if (!window.__AMZSSA_CANVAS_STORE__ || !window.__AMZSSA_ROUTER__) {
      throw new Error("画布核心桥接未加载，请按 Ctrl+F5 强制刷新页面后重试");
    }

    var analysis = result.analysis || {};
    var frames = Array.isArray(result.frames) ? result.frames : [];
    var shots = Array.isArray(analysis.shots) ? analysis.shots : [];
    var targetRatio = (result.meta && result.meta.targetRatio) || "9:16";
    var now = new Date().toISOString();

    async function persistDataUrlToMeta(dataUrl, fallbackName) {
      if (!dataUrl || typeof window.__AMZSSA_SAVE_IMAGE_ASSET__ !== "function") {
        return { content: "", status: "idle" };
      }
      var f = dataUrlToFile(dataUrl, fallbackName);
      if (!f) return { content: "", status: "idle" };
      return await window.__AMZSSA_SAVE_IMAGE_ASSET__(f);
    }

    var nodes = [];
    var connections = [];

    // Left column master nodes: AMZSSA Mother Sofa + Optional Target Scene Reference + Master Script
    var motherMeta = ownSofaDataUrl
      ? Object.assign({ amzssaRole: "main-product" }, await persistDataUrlToMeta(ownSofaDataUrl, "amzssa-mother-sofa"))
      : {
          content: "",
          status: "idle",
          amzssaRole: "main-product",
          prompt: "请在此节点上传卖家互助团自家沙发纯白底母图，再点击右侧每一镜首帧生图节点！",
        };
    var motherNodeId = "vc-mother-sofa";
    nodes.push({
      id: motherNodeId,
      type: "image",
      title: ownSofaDataUrl ? "【母图】卖家互助团自家产品（已自动载入）" : "【母图】拖入卖家互助团自家产品白底母图",
      position: { x: 40, y: 40 },
      width: 340,
      height: 235,
      metadata: motherMeta,
    });

    var customSceneMeta = customSceneDataUrl
      ? Object.assign({ amzssaRole: "comp-scene" }, await persistDataUrlToMeta(customSceneDataUrl, "amzssa-target-scene"))
      : {
          content: "",
          status: "idle",
          amzssaRole: "comp-scene",
          prompt: "可选：拖入或粘贴适配你家产品的目标客厅/卧室场景图，AI 将基于此场景生成全片分镜画面！",
        };
    var customSceneNodeId = "vc-custom-scene";
    nodes.push({
      id: customSceneNodeId,
      type: "image",
      title: customSceneDataUrl
        ? "🏠 【目标场景】" + (customSceneLabel || "已指定适配场景参考图（全片锁定）")
        : "🏠 【可选目标场景】粘贴/上传场景图替换全片背景",
      position: { x: 40, y: 310 },
      width: 340,
      height: 225,
      metadata: customSceneMeta,
    });

    var characterNodeId = "vc-character-ref";
    var charBibleZh = String(analysis.characterBibleZh || "").trim();
    var charBibleEn = String(analysis.characterBibleEn || "").trim();
    nodes.push({
      id: characterNodeId,
      type: "image",
      title: charBibleZh
        ? "👤 【主角定妆锁】" + charBibleZh.slice(0, 22)
        : "👤 【主角与穿搭定妆锁】贴模特图或点视频卡「锁人物」锁死全片同人同衣",
      position: { x: 40, y: 565 },
      width: 340,
      height: 210,
      metadata: {
        content: "",
        status: "idle",
        amzssaRole: "character-cast",
        prompt: charBibleEn || "可选：粘贴/上传模特参考图，或生成完分镜1后点「👤 锁人物穿搭」提取分镜1主角作为全片唯一人物与穿搭锚点！",
      },
    });

    var dimSummaryLabel = dimSpec ? formatDimSummaryZh(dimSpec) : ((result.meta && result.meta.dimensionLabel) || "");
    var scriptText =
      "【爆款拉片总评】\n" +
      (analysis.summary || "") +
      (charBibleZh || charBibleEn ? "\n\n【全片唯一锁定主角与穿搭】\n" + (charBibleZh || "") + (charBibleEn ? "\n" + charBibleEn : "") : "") +
      (customSceneLabel ? "\n\n【指定目标场景】\n" + customSceneLabel : "") +
      (dimSummaryLabel ? "\n\n【锁定产品真实尺寸与开箱比例】\n" + dimSummaryLabel : "") +
      "\n\n【前3秒黄金钩子】\n" +
      (analysis.hookAnalysis || "") +
      "\n\n【美式英文口播 / 字幕脚本】\n" +
      (analysis.voiceoverEn || "") +
      "\n\n【中文对照与节奏卡点】\n" +
      (analysis.voiceoverZh || "");

    nodes.push({
      id: "vc-master-script",
      type: "text",
      title: "【爆款拆解 & 卖家互助团英文口播/字幕总稿】",
      position: { x: 40, y: 805 },
      width: 360,
      height: 340,
      metadata: { status: "idle", fontSize: 13, content: scriptText },
    });

    // Build 1 clean horizontal pipeline row per shot
    for (var i = 0; i < shots.length; i++) {
      var sh = shots[i] || {};
      var idx = sh.shotIndex || i + 1;
      var rowY = 40 + i * 330;

      // Col 1: Original reference keyframe from TikTok/FB video (visual guide)
      var kfIdx = Number(sh.keyframeIndex);
      var matchedFrame =
        frames.find(function (fr) {
          return fr.index === kfIdx;
        }) || frames[Math.min(i, Math.max(0, frames.length - 1))];
      var kfMeta = matchedFrame
        ? Object.assign({ amzssaRole: "comp-scene" }, await persistDataUrlToMeta(matchedFrame.dataUrl, "viral-shot-" + idx))
        : { content: "", status: "idle", amzssaRole: "comp-scene" };

      var refId = "vc-ref-" + idx;
      nodes.push({
        id: refId,
        type: "image",
        title: "原片分镜" + idx + "参考帧 (" + (sh.timeRange || "") + ")",
        position: { x: 460, y: rowY },
        width: 280,
        height: 230,
        metadata: kfMeta,
      });

      // Col 2: Shot first-frame image prompt (Text)
      var imgPromptId = "vc-img-prompt-" + idx;
      nodes.push({
        id: imgPromptId,
        type: "text",
        title: "分镜" + idx + " 首帧生图词（" + (sh.cameraLanguage || "").slice(0, 14) + "）",
        position: { x: 800, y: rowY },
        width: 340,
        height: 230,
        metadata: {
          status: "idle",
          fontSize: 12,
          content: String(sh.firstFrameImagePrompt || ""),
        },
      });

      // Col 3: AMZSSA generated first-frame Image node (connects Mother Sofa + First-Frame Prompt, pre-filled prompt!)
      var genImgId = "vc-gen-img-" + idx;
      nodes.push({
        id: genImgId,
        type: "image",
        title: "分镜" + idx + " 产出：卖家互助团同款首帧图 (" + targetRatio + ")",
        position: { x: 1200, y: rowY },
        width: 320,
        height: 240,
        metadata: {
          content: "",
          status: "idle",
          size: targetRatio,
          quality: "low",
          prompt: String(sh.firstFrameImagePrompt || "Commercial photograph featuring the exact sofa from the reference image."),
        },
      });

      // Col 4: Flow video motion prompt (Text)
      var shotSec = Math.max(6, Math.min(12, Number(sh.durationSec) || 8));
      var vidPromptId = "vc-vid-prompt-" + idx;
      nodes.push({
        id: vidPromptId,
        type: "text",
        title: "分镜" + idx + " Flow 运镜动态词 (" + shotSec + "s)",
        position: { x: 1580, y: rowY },
        width: 340,
        height: 230,
        metadata: {
          status: "idle",
          fontSize: 12,
          content: String(sh.flowVideoPrompt || ""),
        },
      });

      // Col 5: Google Flow Video node (connects Generated AMZSSA First-Frame + Motion Prompt)
      var genVidId = "vc-gen-vid-" + idx;
      nodes.push({
        id: genVidId,
        type: "video",
        title: "分镜" + idx + " 产出：Google Flow 复刻视频 (" + shotSec + "s)",
        position: { x: 1980, y: rowY },
        width: 380,
        height: 240,
        metadata: {
          content: "",
          status: "idle",
          size: targetRatio,
          videoRatio: targetRatio,
          videoMode: "frames",
          seconds: String(shotSec),
          videoSeconds: String(shotSec),
          prompt: "",
        },
      });

      connections.push({ id: "c-vc-m-" + idx, fromNodeId: motherNodeId, toNodeId: genImgId });
      connections.push({ id: "c-vc-sc-" + idx, fromNodeId: customSceneNodeId, toNodeId: genImgId });
      connections.push({ id: "c-vc-ch-" + idx, fromNodeId: characterNodeId, toNodeId: genImgId });
      connections.push({ id: "c-vc-ip-" + idx, fromNodeId: imgPromptId, toNodeId: genImgId });
      connections.push({ id: "c-vc-gv-" + idx, fromNodeId: genImgId, toNodeId: genVidId });
      connections.push({ id: "c-vc-vp-" + idx, fromNodeId: vidPromptId, toNodeId: genVidId });
    }

    // v5.15 Auto-wire Start -> End dual frames for unboxing / decompression shots so Google Flow locks 100% onto the expanded AMZSSA sofa silhouette
    if (shots.length >= 2) {
      var unboxRe = /拆箱|拆开|划开|剪开|塑料膜|真空卷|包装开箱状态|压缩包|回弹|膨胀|正在展开|自动展开|unbox(?:ing)?|vacuum[\s-]?(?:sealed|roll|pack)|plastic\s+film|compressed\s+roll|decompress(?:ing|ion)?|\bexpands?\b|\bexpanding\b|puff(?:s|ing)?\s+up|unfold(?:s|ing)?/i;
      var stillRolledRe = /未拆|剪开塑料膜|sealed\s+roll|tightly\s+rolled|cylindrical\s+compressed/i;
      for (var ui = 0; ui < shots.length - 1; ui++) {
        var curSh = shots[ui] || {};
        var curIdx = curSh.shotIndex || ui + 1;
        var combinedTxt = [curSh.originalAction, curSh.amzssaAdaptation, curSh.flowVideoPrompt].join(" ");
        if (!unboxRe.test(combinedTxt)) continue;
        var targetIdx = ui + 1;
        for (var uj = ui + 1; uj < shots.length; uj++) {
          var candPrompt = String((shots[uj] && shots[uj].firstFrameImagePrompt) || "");
          if (!stillRolledRe.test(candPrompt)) {
            targetIdx = uj;
            break;
          }
        }
        var endShotNum = (shots[targetIdx] && shots[targetIdx].shotIndex) || (targetIdx + 1);
        connections.push({
          id: "c-vc-end-" + curIdx,
          fromNodeId: "vc-gen-img-" + endShotNum,
          toNodeId: "vc-gen-vid-" + curIdx,
        });
      }
    }

    var projTitle = "【爆款视频复刻】" + (analysis.title || "TikTok/FB 主推沙发/家居单品分镜流");
    var newId = window.__AMZSSA_CANVAS_STORE__.getState().importProject({
      title: projTitle,
      createdAt: now,
      nodes: nodes,
      connections: connections,
      chatSessions: [],
      activeChatId: null,
      backgroundMode: "lines",
      showImageInfo: false,
      viewport: { x: 30, y: 30, k: 0.56 },
    });

    if (dimSpec) {
      saveActiveDimSpec(dimSpec, newId);
    }
    if (analysis.hasHumanActor !== false && charBibleEn) {
      saveCanvasCharacterLockSpec({
        enabled: true,
        presetId: "custom",
        customText: charBibleEn,
        labelZh: charBibleZh || "原片提取主角定妆",
      }, newId);
    }

    window.__AMZSSA_ROUTER__.navigate("/canvas/" + newId);
    return newId;
  }

  window.__AMZSSA_CREATE_VIRAL_CANVAS__ = createViralCloneCanvasProject;

  function openViralVideoModal() {
    closeActiveModals();
    var viralVideoDataUrl = "";
    var viralVideoName = "";
    var ownSofaDataUrl = "";
    var customSceneDataUrl = "";
    var customSceneLabel = "";
    var customScenePresetHint = "";
    var activeViralPasteSlot = "sofa"; // "sofa" | "scene"
    var lastAnalyzeResult = null;
    var concatClips = []; // [{ label, dataUrl?, mediaUrl? }]
    var stitchedDataUrl = "";

    var backdrop = document.createElement("div");
    backdrop.className = "amzssa-modal-backdrop";
    backdrop.id = "amzssa-active-modal";

    var gemLabel =
      lastStatusCache && lastStatusCache.geminiDedicatedReady
        ? "Gemini 多模态拉片首选 (" + lastStatusCache.geminiModelLabel + ")"
        : "Gemini 视觉槽位（自动协同 GPT / LLM）";

    backdrop.innerHTML =
      '<div class="amzssa-modal-card wide">' +
      '  <div class="amzssa-modal-header">' +
      '    <div class="amzssa-modal-title">🎬 爆款短视频拉片拆解 & 一键生成画布复刻流</div>' +
      '    <button type="button" class="amzssa-close-btn" id="amzssa-m-close">×</button>' +
      "  </div>" +
      '  <div class="amzssa-tabs">' +
      '    <button type="button" class="amzssa-tab-btn active" id="amzssa-vt-tab1">① 爆款拉片拆解 → 一键建复刻画布</button>' +
      '    <button type="button" class="amzssa-tab-btn" id="amzssa-vt-tab2">② 多分镜视频一键合成完整 MP4 (FFmpeg)</button>' +
      "  </div>" +
      '  <div id="amzssa-vt-pane1">' +
      buildSkuQuickPickerHtml("amzssa-vv", { buttonLabel: "一键带入自家图+尺寸/箱规" }) +
      '    <div class="amzssa-dual-drop">' +
      '      <div class="amzssa-dropzone" id="amzssa-vv-drop-vid">' +
      '        <span class="amzssa-drop-badge">① TikTok / FB / Amazon 爆款短视频（必选）</span>' +
      '        <div style="font-weight:600;font-size:12px;">点击或拖入爆款 MP4 / MOV / WebM（建议 60 秒内）</div>' +
      '        <div style="font-size:12px;opacity:.65;margin-top:3px;" id="amzssa-vv-vid-name">主机 FFmpeg 自动抽帧 + AI 逐镜拆解镜头语言</div>' +
      '        <input type="file" id="amzssa-vv-file-vid" accept="video/mp4,video/quicktime,video/webm,video/*" style="display:none" />' +
      '        <video id="amzssa-vv-prev-vid" class="amzssa-preview-media" controls muted style="display:none;max-height:150px;"></video>' +
      "      </div>" +
      '      <div class="amzssa-dropzone active-paste" id="amzssa-vv-drop-sofa">' +
      '        <span class="amzssa-drop-badge">② 卖家互助团自家沙发白底母图（免下载 · 可直接复制粘贴）</span>' +
      '        <div style="font-weight:600;font-size:12px;">无需先下载图片！在网页/微信右键复制后，直接粘入下方：</div>' +
      '        <div id="amzssa-vv-sofa-paste-host" style="width:100%;margin-top:8px;"></div>' +
      '        <div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:6px;">' +
      '          <button type="button" class="amzssa-inline-pick-btn" id="amzssa-vv-pick-sofa">📁 或选电脑本地图</button>' +
      (lastOperatorProductDataUrl ? '          <button type="button" class="amzssa-inline-pick-btn accent" id="amzssa-vv-reuse-sofa">⚡ 沿用刚传的产品母图</button>' : "") +
      "        </div>" +
      '        <input type="file" id="amzssa-vv-file-sofa" accept="image/*" style="display:none" />' +
      '        <img id="amzssa-vv-prev-sofa" class="amzssa-preview-media" style="display:none;max-height:140px;" />' +
      "      </div>" +
      "    </div>" +
      '    <div class="amzssa-viral-scene-box" id="amzssa-vv-scene-box">' +
      '      <div class="amzssa-viral-scene-top">' +
      '        <span class="amzssa-drop-badge" style="margin:0;background:rgba(16,185,129,.2);color:var(--amzssa-text-emerald);">🏠 ③ 指定适配我产品的目标场景参考图（可选 · 替换原爆款视频背景场景）</span>' +
      '        <button type="button" class="amzssa-mini-clear" id="amzssa-vv-scene-clear" style="display:none;">× 清除场景图（恢复沿用原视频场景）</button>' +
      "      </div>" +
      '      <div class="amzssa-viral-scene-controls">' +
      '        <div id="amzssa-vv-scene-paste-host" style="width:100%;"></div>' +
      '        <button type="button" class="amzssa-inline-pick-btn" id="amzssa-vv-pick-scene" style="margin-top:0;white-space:nowrap;">📁 选电脑场景图</button>' +
      '        <input id="amzssa-vv-scene-note" class="amzssa-input" style="padding:6px 10px;font-size:12px;" placeholder="可选：补充场景要求（如 暖木地板现代客厅）" />' +
      '        <input type="file" id="amzssa-vv-file-scene" accept="image/*" style="display:none" />' +
      "      </div>" +
      '      <div style="font-size:12px;opacity:.76;margin-top:7px;">🏛️ 或免找图，直接一键点选卖家互助团高转化独立站实拍场景（只扒原片镜头动作与节奏，全片房间场景改用你选的图）：</div>' +
      '      <div class="amzssa-scene-preset-strip" id="amzssa-vv-scene-presets"></div>' +
      '      <div class="amzssa-scene-preview-row" id="amzssa-vv-scene-prev-row" style="display:none;">' +
      '        <img id="amzssa-vv-prev-scene" alt="target-scene" />' +
      '        <div style="min-width:0;flex:1;font-size:12px;line-height:1.5;">' +
      '          <div style="font-weight:700;color:var(--amzssa-text-emerald);" id="amzssa-vv-scene-status">✅ 已锁定目标场景参考图</div>' +
      '          <div style="opacity:.78;font-size:12px;">拉片与生成画布时，AI 将保留原爆款视频的运镜与动作节奏，并将所有分镜画面场景 100% 切换至此图！</div>' +
      "        </div>" +
      "      </div>" +
      "    </div>" +
      '    <div class="amzssa-form-grid" style="grid-template-columns:1fr 1fr 1fr;">' +
      '      <div class="amzssa-field">' +
      "        <label>目标复刻画幅</label>" +
      '        <select id="amzssa-vv-ratio" class="amzssa-select">' +
      '          <option value="9:16">9:16 竖屏（TikTok / FB Reels / Shorts）</option>' +
      '          <option value="16:9">16:9 横屏（Amazon 主图视频 / 独立站）</option>' +
      "        </select>" +
      "      </div>" +
      '      <div class="amzssa-field">' +
      "        <label>拆解核心分镜数</label>" +
      '        <select id="amzssa-vv-shots" class="amzssa-select">' +
      '          <option value="3">3 个分镜（紧凑版 ~24 秒，省积分）</option>' +
      '          <option value="4" selected>4 个分镜（标准爆款版 ~32 秒，推荐）</option>' +
      '          <option value="5">5 个分镜（深度种草版 ~40 秒）</option>' +
      '          <option value="6">6 个分镜（完整 48~60 秒短视频）</option>' +
      "        </select>" +
      "      </div>" +
      '      <div class="amzssa-field">' +
      "        <label>拉片分析大脑</label>" +
      '        <select id="amzssa-vv-model" class="amzssa-select">' +
      '          <option value="gemini-relay">' + gemLabel + "</option>" +
      '          <option value="gpt-4.1">GPT / LLM 主力视觉大脑 (gpt-4.1)</option>' +
      "        </select>" +
      "      </div>" +
      "    </div>" +
      '    <div class="amzssa-field">' +
      "      <label>卖家互助团产品特点补充（可选：比如浅燕麦宽条灯芯绒无骨沙发、3秒真空回弹、防猫抓）</label>" +
      '      <input id="amzssa-vv-note" class="amzssa-input" placeholder="例如：替换成我们家的米白色灯芯绒3座主推沙发/家居单品，突出高级质感与真实细节纹理" />' +
      "    </div>" +
      '    <div class="amzssa-field">' +
      "      <label>👤 锁定全片人物长相与穿搭（可选：留空则自动从原片提取主角衣服并全片锁死不变化）</label>" +
      '      <input id="amzssa-vv-char-note" class="amzssa-input" placeholder="例如：26岁棕发低马尾美式年轻女生，全程穿米白色居家连衣裙，绝不换衣服" />' +
      "    </div>" +
      '    <div class="amzssa-field" style="margin-bottom:8px;">' +
      '      <label style="color:var(--amzssa-text-amber);">🔥 重点还原并放大爆款钩子（可多选，AI 拉片将 100% 写入分镜动作与人物表情）</label>' +
      '      <div class="amzssa-ac-preset-bar" id="amzssa-vv-hook-bar">' +
      '        <button type="button" class="amzssa-ac-preset-chip active" data-vv-hook="flower_bloom">🌸 沙发像花一样绽放展开</button>' +
      '        <button type="button" class="amzssa-ac-preset-chip active" data-vv-hook="exaggerated_expression">😲 人物夸张震惊表情</button>' +
      '        <button type="button" class="amzssa-ac-preset-chip" data-vv-hook="size_contrast">⚡ 小卷变大沙发强烈反差</button>' +
      '        <button type="button" class="amzssa-ac-preset-chip" data-vv-hook="bounce_test">🛋️ 扑坐强力回弹测试</button>' +
      '        <button type="button" class="amzssa-ac-preset-chip amzssa-phys-chip-accent" data-vv-hook="souffle_rise" title="28字物理比喻：真空膜划开瞬间，30D海绵像刚出炉舒芙蕾由内向外饱满鼓胀定型">立体饱满质感呈现</button>' +
      '        <button type="button" class="amzssa-ac-preset-chip amzssa-phys-chip-accent" data-vv-hook="slingshot_unfurl" title="28字物理比喻：包装开箱状态像拉满的弹弓破袋释放蓄力，向两侧舒展并在地毯稳稳刹停">弹弓破袋蓄力舒展</button>' +
      '        <button type="button" class="amzssa-ac-preset-chip amzssa-phys-chip-accent" data-vv-hook="waterbed_rebound" title="28字物理比喻：手掌深压坐垫像厚水床漾开一圈柔波，松手瞬间带阻尼秒回平挺原状">水床波纹阻尼回顶</button>' +
      "      </div>" +
      "    </div>" +
      buildInlineDimWidgetHtml("amzssa-vv", { compact: true }) +
      '    <div class="amzssa-action-row">' +
      '      <button type="button" class="amzssa-action-btn" id="amzssa-vv-copy-report" style="display:none">📋 复制完整拉片报告与口播稿</button>' +
      '      <button type="button" class="amzssa-action-btn accent" id="amzssa-vv-to-canvas" style="display:none">🚀 一键在无限画布生成整套复刻分镜流</button>' +
      '      <button type="button" class="amzssa-action-btn primary" id="amzssa-vv-analyze">🎬 开始 FFmpeg 抽帧 + AI 拉片拆解</button>' +
      "    </div>" +
      '    <div id="amzssa-vv-result" style="display:none;margin-top:12px;"></div>' +
      "  </div>" +
      '  <div id="amzssa-vt-pane2" style="display:none;">' +
      '    <div style="font-size:12.5px;opacity:.8;line-height:1.6;margin-bottom:12px;">' +
      "      在无限画布里用 Google Flow 逐镜出完 2～8 段分镜视频后，点此即可调用主机 FFmpeg 自动统一分辨率、帧率，无缝拼接成一条 1080p 完整成片 MP4！" +
      "    </div>" +
      '    <div class="amzssa-action-row" style="justify-content:flex-start;margin-top:0;margin-bottom:12px;">' +
      '      <button type="button" class="amzssa-action-btn" id="amzssa-cat-scan">🔎 自动抓取当前画布已生成的视频片段</button>' +
      '      <button type="button" class="amzssa-action-btn" id="amzssa-cat-add">＋ 从电脑添加本地 MP4 片段</button>' +
      '      <input type="file" id="amzssa-cat-file" accept="video/mp4,video/webm,video/quicktime" multiple style="display:none" />' +
      '      <select id="amzssa-cat-ratio" class="amzssa-select" style="width:auto;min-width:190px;">' +
      '        <option value="9:16">输出 9:16 竖屏 (1080×1920)</option>' +
      '        <option value="16:9">输出 16:9 横屏 (1920×1080)</option>' +
      "      </select>" +
      "    </div>" +
      '    <div id="amzssa-cat-list"></div>' +
      '    <div class="amzssa-action-row">' +
      '      <button type="button" class="amzssa-action-btn primary" id="amzssa-cat-run">🎞️ FFmpeg 一键拼接完整 MP4 成片</button>' +
      "    </div>" +
      '    <div id="amzssa-cat-out" style="display:none;margin-top:14px;text-align:center;">' +
      '      <video id="amzssa-cat-player" class="amzssa-preview-media" controls style="max-height:280px;"></video>' +
      '      <div class="amzssa-action-row" style="justify-content:center;">' +
      '        <a id="amzssa-cat-dl" class="amzssa-action-btn" download="amzssa-viral-clone-1080p.mp4" style="text-decoration:none;">💾 下载完整 MP4</a>' +
      '        <button type="button" class="amzssa-action-btn accent" id="amzssa-cat-archive">📦 一键归档到共享库</button>' +
      "      </div>" +
      "    </div>" +
      "  </div>" +
      "</div>";

    document.body.appendChild(backdrop);

    var tab1 = backdrop.querySelector("#amzssa-vt-tab1");
    var tab2 = backdrop.querySelector("#amzssa-vt-tab2");
    var pane1 = backdrop.querySelector("#amzssa-vt-pane1");
    var pane2 = backdrop.querySelector("#amzssa-vt-pane2");

    function switchTab(idx) {
      tab1.classList.toggle("active", idx === 1);
      tab2.classList.toggle("active", idx === 2);
      pane1.style.display = idx === 1 ? "block" : "none";
      pane2.style.display = idx === 2 ? "block" : "none";
      if (idx === 2 && !concatClips.length) scanPageVideosForConcat();
    }
    tab1.addEventListener("click", function () { switchTab(1); });
    tab2.addEventListener("click", function () { switchTab(2); });

    function cleanup() {
      window.removeEventListener("paste", onPaste);
      backdrop.remove();
    }
    backdrop.querySelector("#amzssa-m-close").addEventListener("click", cleanup);
    backdrop.addEventListener("click", function (e) {
      if (e.target === backdrop) cleanup();
    });

    // Wire video upload + sofa upload
    var dropVid = backdrop.querySelector("#amzssa-vv-drop-vid");
    var fileVid = backdrop.querySelector("#amzssa-vv-file-vid");
    var prevVid = backdrop.querySelector("#amzssa-vv-prev-vid");
    var vidNameEl = backdrop.querySelector("#amzssa-vv-vid-name");

    var dropSofa = backdrop.querySelector("#amzssa-vv-drop-sofa");
    var fileSofa = backdrop.querySelector("#amzssa-vv-file-sofa");
    var prevSofa = backdrop.querySelector("#amzssa-vv-prev-sofa");

    async function loadViralVideoFile(f) {
      if (!f) return;
      if (f.size > 85 * 1024 * 1024) {
        showToast("单个视频文件请控制在 85MB 以内（建议截取 60 秒以内片段）", 5000);
        return;
      }
      viralVideoName = f.name || "viral-clip.mp4";
      vidNameEl.textContent = "已载入：" + viralVideoName + " (" + (f.size / 1024 / 1024).toFixed(1) + " MB)";
      viralVideoDataUrl = await fileToDataUrl(f);
      prevVid.src = viralVideoDataUrl;
      prevVid.style.display = "block";
    }

    dropVid.addEventListener("click", function () { fileVid.click(); });
    dropVid.addEventListener("dragover", function (e) { e.preventDefault(); });
    dropVid.addEventListener("drop", function (e) {
      e.preventDefault();
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) loadViralVideoFile(f);
    });
    fileVid.addEventListener("change", function (e) {
      var f = e.target.files && e.target.files[0];
      if (f) loadViralVideoFile(f);
    });

    function setActiveViralSlot(slot) {
      activeViralPasteSlot = slot;
      dropSofa.classList.toggle("active-paste", slot === "sofa");
      if (sceneBox) sceneBox.classList.toggle("active-paste", slot === "scene");
    }

    function setSofaImg(dataUrl, label) {
      ownSofaDataUrl = dataUrl;
      lastOperatorProductDataUrl = dataUrl;
      lastOperatorProductName = label || "自家沙发母图";
      prevSofa.src = dataUrl;
      prevSofa.style.display = "block";
    }
    var sceneBox = backdrop.querySelector("#amzssa-vv-scene-box");
    var fileScene = backdrop.querySelector("#amzssa-vv-file-scene");
    var prevScene = backdrop.querySelector("#amzssa-vv-prev-scene");
    var prevSceneRow = backdrop.querySelector("#amzssa-vv-scene-prev-row");
    var sceneStatusEl = backdrop.querySelector("#amzssa-vv-scene-status");
    var sceneClearBtn = backdrop.querySelector("#amzssa-vv-scene-clear");
    var scenePresetsStrip = backdrop.querySelector("#amzssa-vv-scene-presets");

    function setCustomSceneImg(dataUrl, label, presetHint, presetId) {
      customSceneDataUrl = dataUrl || "";
      customSceneLabel = label || "";
      customScenePresetHint = presetHint || "";
      if (customSceneDataUrl) {
        prevScene.src = customSceneDataUrl;
        prevSceneRow.style.display = "flex";
        sceneClearBtn.style.display = "inline-flex";
        sceneStatusEl.textContent = "✅ 已指定目标场景：" + (customSceneLabel || "自定义场景参考图");
      } else {
        prevScene.src = "";
        prevSceneRow.style.display = "none";
        sceneClearBtn.style.display = "none";
      }
      if (scenePresetsStrip) {
        scenePresetsStrip.querySelectorAll(".amzssa-scene-preset-chip").forEach(function (ch) {
          ch.classList.toggle("active", Boolean(presetId && ch.getAttribute("data-preset-id") === presetId));
        });
      }
    }

    if (scenePresetsStrip) {
      AMZSSA_SCENE_QUICK_PRESETS.forEach(function (preset) {
        var chip = document.createElement("button");
        chip.type = "button";
        chip.className = "amzssa-scene-preset-chip";
        chip.setAttribute("data-preset-id", preset.id);
        chip.title = "点击使用「" + preset.title + "」作为全片目标场景参考图";
        chip.innerHTML =
          '<img src="' + preset.thumb + '" alt="' + escapeHtml(preset.title) + '" />' +
          "<span>" + escapeHtml(preset.title) + "</span>";
        chip.addEventListener("click", async function (e) {
          e.stopPropagation();
          setActiveViralSlot("scene");
          try {
            var rawD = await urlToDataUrl(preset.thumb);
            var compD = await compressImageDataUrl(rawD, 1280, 0.86);
            setCustomSceneImg(compD, preset.title, preset.hint, preset.id);
            showToast("✅ 已指定目标场景【" + preset.title + "】，拉片与出图将全部基于此场景！", 3600);
          } catch (err) {
            showToast("加载内置场景图失败：" + (err && err.message ? err.message : String(err)));
          }
        });
        scenePresetsStrip.appendChild(chip);
      });
    }

    var scenePasteHost = backdrop.querySelector("#amzssa-vv-scene-paste-host");
    if (scenePasteHost) {
      scenePasteHost.appendChild(createPasteBarElement({
        compact: true,
        placeholder: "📋 免下载：点此 Ctrl+V 或右键粘贴目标场景图/图片链接",
        onFocusSlot: function () { setActiveViralSlot("scene"); },
        onImage: function (dUrl, name) { setCustomSceneImg(dUrl, name || "自定义场景参考图", "", ""); },
      }));
    }
    if (sceneBox) {
      sceneBox.addEventListener("mouseenter", function () { setActiveViralSlot("scene"); });
      sceneBox.addEventListener("dragover", function (e) { e.preventDefault(); setActiveViralSlot("scene"); });
      sceneBox.addEventListener("drop", async function (e) {
        e.preventDefault();
        var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (f && f.type && f.type.indexOf("image/") === 0) {
          setCustomSceneImg(await fileToDataUrl(f), f.name, "", "");
        }
      });
    }
    backdrop.querySelector("#amzssa-vv-pick-scene").addEventListener("click", function (e) {
      e.stopPropagation();
      setActiveViralSlot("scene");
      fileScene.click();
    });
    fileScene.addEventListener("change", async function (e) {
      var f = e.target.files && e.target.files[0];
      if (f) setCustomSceneImg(await fileToDataUrl(f), f.name, "", "");
      fileScene.value = "";
    });
    sceneClearBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      setCustomSceneImg("", "", "", "");
      showToast("已清除指定场景图，将恢复沿用原爆款视频场景");
    });

    var vvPasteHost = backdrop.querySelector("#amzssa-vv-sofa-paste-host");
    if (vvPasteHost) {
      vvPasteHost.appendChild(createPasteBarElement({
        compact: true,
        placeholder: "📋 免下载粘贴处：点此按 Ctrl+V，或右键→粘贴图片/网页链接",
        onFocusSlot: function () { setActiveViralSlot("sofa"); },
        onImage: function (dUrl, name) { setSofaImg(dUrl, name); },
      }));
    }
    var vvPickBtn = backdrop.querySelector("#amzssa-vv-pick-sofa");
    if (vvPickBtn) {
      vvPickBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        setActiveViralSlot("sofa");
        fileSofa.click();
      });
    }
    var vvReuseBtn = backdrop.querySelector("#amzssa-vv-reuse-sofa");
    if (vvReuseBtn && lastOperatorProductDataUrl) {
      vvReuseBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        setSofaImg(lastOperatorProductDataUrl, lastOperatorProductName);
        showToast("✅ 已直接载入上次使用的自家产品母图！", 3000);
      });
    }
    dropSofa.addEventListener("mouseenter", function () { setActiveViralSlot("sofa"); });
    dropSofa.addEventListener("click", function (e) {
      setActiveViralSlot("sofa");
      if (e.target && e.target.closest && e.target.closest(".amzssa-paste-bar, button, input")) return;
      fileSofa.click();
    });
    dropSofa.addEventListener("dragover", function (e) { e.preventDefault(); setActiveViralSlot("sofa"); });
    dropSofa.addEventListener("drop", async function (e) {
      e.preventDefault();
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f && f.type && f.type.indexOf("image/") === 0) setSofaImg(await fileToDataUrl(f), f.name);
    });
    fileSofa.addEventListener("change", async function (e) {
      var f = e.target.files && e.target.files[0];
      if (f) setSofaImg(await fileToDataUrl(f), f.name);
    });

    async function onPaste(e) {
      if (!document.getElementById("amzssa-active-modal")) {
        window.removeEventListener("paste", onPaste);
        return;
      }
      if (e.target && e.target.closest && e.target.closest(".amzssa-paste-bar")) return;
      if (isTextEditingElement(e.target)) return;
      try {
        var res = await extractImageFromClipboardData(e.clipboardData);
        if (res && res.dataUrl) {
          e.preventDefault();
          if (activeViralPasteSlot === "scene") {
            setCustomSceneImg(res.dataUrl, res.sourceName || "粘贴的场景参考图", "", "");
            showToast("✅ 已免下载粘贴到【③ 目标场景参考图】！", 3200);
          } else {
            setSofaImg(res.dataUrl, res.sourceName);
            showToast("✅ 已免下载粘贴到【② 自家产品母图】！", 3200);
          }
        }
      } catch (err) {
        showToast("粘贴图片失败：" + (err && err.message ? err.message : String(err)), 4500);
      }
    }
    window.addEventListener("paste", onPaste);

    var analyzeBtn = backdrop.querySelector("#amzssa-vv-analyze");
    var copyReportBtn = backdrop.querySelector("#amzssa-vv-copy-report");
    var toCanvasBtn = backdrop.querySelector("#amzssa-vv-to-canvas");
    var resBox = backdrop.querySelector("#amzssa-vv-result");
    var vvDim = wireInlineDimWidget(backdrop, "amzssa-vv", { autoPersist: true });

    wireSkuQuickPicker(backdrop, "amzssa-vv", {
      onApply: async function (item, chosenSlot, api) {
        if (chosenSlot) {
          var dUrl = await api.fetchSlot(chosenSlot);
          setSofaImg(dUrl, item.sku + "_" + chosenSlot);
        }
        var vvNote = backdrop.querySelector("#amzssa-vv-note");
        if (vvNote && api.notesSummary) vvNote.value = api.notesSummary;
        if (api.dimSpec && vvDim && typeof vvDim.setSpec === "function") {
          vvDim.setSpec(api.dimSpec);
        }
        showToast(
          "已从 SKU 母库带入【" +
            item.sku +
            "】母图" +
            (api.dimSpec ? " + 已锁尺寸与产品包装箱 " + formatDimSummaryZh(api.dimSpec) : ""),
          4400
        );
      },
    });

    function escapeHtml(s) {
      return String(s || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }

    function formatPlainReport(res) {
      var a = (res && res.analysis) || {};
      var lines = [
        "【爆款视频拉片与卖家互助团复刻方案】" + (a.title || ""),
        "原片信息：" + (res.meta ? res.meta.duration + "s · " + res.meta.width + "x" + res.meta.height + " · 大脑: " + res.meta.actualModel : ""),
        "",
        "一、全片爆款逻辑：",
        a.summary || "",
        "",
        "二、前 3 秒黄金钩子（Hook）：",
        a.hookAnalysis || "",
        "",
        "三、改编美式英文口播 / 字幕脚本：",
        a.voiceoverEn || "",
        "",
        "四、中文对照与卡点说明：",
        a.voiceoverZh || "",
        "",
        "五、逐镜头复刻分镜表：",
      ];
      (a.shots || []).forEach(function (sh) {
        lines.push(
          "\n[分镜 " + sh.shotIndex + " | " + (sh.timeRange || "") + " | 约 " + (sh.durationSec || 5) + "s]",
          "- 景别与运镜：" + (sh.cameraLanguage || ""),
          "- 原片内容：" + (sh.originalAction || ""),
          "- 卖家互助团替换复刻：" + (sh.amzssaAdaptation || ""),
          "- 首帧生图英文词：" + (sh.firstFrameImagePrompt || ""),
          "- Flow 运镜英文词：" + (sh.flowVideoPrompt || "")
        );
      });
      return lines.join("\n");
    }

    backdrop.querySelectorAll("#amzssa-vv-hook-bar [data-vv-hook]").forEach(function (hb) {
      hb.addEventListener("click", function () { hb.classList.toggle("active"); });
    });

    analyzeBtn.addEventListener("click", async function () {
      if (!viralVideoDataUrl) {
        showToast("请先在左框上传或拖入一条 TikTok / FB 爆款 MP4 视频");
        return;
      }
      analyzeBtn.disabled = true;
      analyzeBtn.textContent = "FFmpeg 高密度钩子抽帧 + 大脑拉片中（约 15–30 秒）...";
      resBox.style.display = "block";
      resBox.innerHTML = '<div class="amzssa-info-card">正在上传视频至主机 E 盘临时沙箱、FFmpeg 前 4.5 秒高密度抽取爆款钩子帧并结合自家沙发母图调用多模态大脑拆解分镜，请稍候...</div>';

      try {
        var compactScene = customSceneDataUrl ? await compressImageDataUrl(customSceneDataUrl, 1280, 0.85) : "";
        var compactOwnSofa = ownSofaDataUrl ? await compressImageDataUrl(ownSofaDataUrl, 1024, 0.86) : "";
        var selectedHooks = Array.from(backdrop.querySelectorAll("#amzssa-vv-hook-bar [data-vv-hook].active"))
          .map(function (b) { return b.getAttribute("data-vv-hook"); })
          .filter(Boolean);
        var typedSceneNote = ((backdrop.querySelector("#amzssa-vv-scene-note") && backdrop.querySelector("#amzssa-vv-scene-note").value) || "").trim();
        var mergedSceneNote = [customSceneLabel, customScenePresetHint, typedSceneNote].filter(Boolean).join(" | ");
        var resp = await apiFetch("/api/amzssa/video/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            videoDataUrl: viralVideoDataUrl,
            fileName: viralVideoName,
            targetRatio: backdrop.querySelector("#amzssa-vv-ratio").value,
            shotCount: Number(backdrop.querySelector("#amzssa-vv-shots").value) || 4,
            model: backdrop.querySelector("#amzssa-vv-model").value,
            productNote: (backdrop.querySelector("#amzssa-vv-note").value || "").trim(),
            characterNote: ((backdrop.querySelector("#amzssa-vv-char-note") && backdrop.querySelector("#amzssa-vv-char-note").value) || "").trim(),
            ownSofaDataUrl: compactOwnSofa,
            hookBoosts: selectedHooks,
            sceneDataUrl: compactScene,
            sceneNote: mergedSceneNote,
            dimensionDirective: vvDim.getDirective("video", ""),
            dimensionLabel: vvDim.getLabel(),
          }),
        });
        var data = await resp.json();
        if (!resp.ok || !data.ok) {
          throw new Error((data && data.error) || "HTTP " + resp.status);
        }

        lastAnalyzeResult = data;
        var a = data.analysis || {};
        var frames = data.frames || [];
        var shotsHtml = (a.shots || [])
          .map(function (sh, i) {
            var kf =
              frames.find(function (f) { return f.index === Number(sh.keyframeIndex); }) ||
              frames[Math.min(i, Math.max(0, frames.length - 1))];
            var imgTag = kf ? '<img src="' + kf.dataUrl + '" alt="shot" />' : "";
            return (
              '<div class="amzssa-shot-card">' +
              "  <div>" +
              imgTag +
              '    <div style="font-size:12px;opacity:.7;margin-top:4px;text-align:center;">分镜 ' +
              escapeHtml(sh.shotIndex || i + 1) +
              " · " +
              escapeHtml(sh.timeRange || "") +
              "</div>" +
              "  </div>" +
              '  <div class="amzssa-shot-meta">' +
              '    <div><b>🎥 景别运镜：</b>' + escapeHtml(sh.cameraLanguage) + "</div>" +
              '    <div><b>📺 原片内容：</b>' + escapeHtml(sh.originalAction) + "</div>" +
              '    <div><b>🛋️ 卖家互助团复刻：</b>' + escapeHtml(sh.amzssaAdaptation) + "</div>" +
              '    <div style="margin-top:4px;opacity:.82;"><b>🖼️ 首帧生图词：</b>' + escapeHtml(sh.firstFrameImagePrompt) + "</div>" +
              '    <div style="margin-top:3px;opacity:.82;"><b>🎬 Flow动态词：</b>' + escapeHtml(sh.flowVideoPrompt) + "</div>" +
              "  </div>" +
              "</div>"
            );
          })
          .join("");

        resBox.innerHTML =
          '<div style="font-size:12px;opacity:.78;">✅ 拉片完成：原片 <b>' +
          data.meta.duration +
          "s</b>（" +
          data.meta.width +
          "×" +
          data.meta.height +
          "），抽取 " +
          frames.length +
          " 帧，执行大脑：<b>" +
          escapeHtml(data.meta.actualModel) +
          "</b></div>" +
          '<div class="amzssa-summary-grid">' +
          '  <div class="amzssa-info-card"><h4>🔥 全片爆款逻辑 & 黄金前3秒钩子</h4><div><b>结构：</b>' +
          escapeHtml(a.summary) +
          "</div><div style='margin-top:6px;'><b>钩子：</b>" +
          escapeHtml(a.hookAnalysis) +
          "</div></div>" +
          '  <div class="amzssa-info-card"><h4>🎙️ 卖家互助团改编英文口播 / 字幕脚本</h4><div style="white-space:pre-wrap;">' +
          escapeHtml(a.voiceoverEn) +
          "</div><div style='margin-top:6px;opacity:.8;white-space:pre-wrap;'>" +
          escapeHtml(a.voiceoverZh) +
          "</div></div>" +
          "</div>" +
          '<div class="amzssa-shot-list">' +
          shotsHtml +
          "</div>";

        copyReportBtn.style.display = "inline-flex";
        toCanvasBtn.style.display = "inline-flex";
      } catch (err) {
        resBox.innerHTML =
          '<div class="amzssa-info-card" style="border-color:rgba(239,68,68,.5);">拉片拆解失败：' +
          escapeHtml(translateErrorMessage(err && err.message ? err.message : String(err))) +
          "</div>";
      } finally {
        analyzeBtn.disabled = false;
        analyzeBtn.textContent = "重新抽帧拉片拆解";
      }
    });

    copyReportBtn.addEventListener("click", function () {
      if (!lastAnalyzeResult) return;
      navigator.clipboard.writeText(formatPlainReport(lastAnalyzeResult)).then(function () {
        showToast("已复制完整爆款拉片报告、英文口播稿与逐镜提示词！");
      });
    });

    toCanvasBtn.addEventListener("click", async function () {
      if (!lastAnalyzeResult) return;
      toCanvasBtn.disabled = true;
      toCanvasBtn.textContent = "正在生成多镜复刻画布...";
      try {
        await createViralCloneCanvasProject(lastAnalyzeResult, ownSofaDataUrl, customSceneDataUrl, customSceneLabel, vvDim.getSpec());
        cleanup();
        showToast(
          customSceneDataUrl
            ? "🚀 已携【指定目标场景参考图】生成整套复刻分镜流！点每个首帧图与 Flow 视频节点即可在指定场景下出片。"
            : "🚀 已在无限画布生成整套复刻分镜流！也可随时往左侧「🏠 可选目标场景」卡里贴入新场景图替换全片背景。",
          6200
        );
      } catch (err) {
        showToast("生成画布失败：" + (err && err.message ? err.message : String(err)), 5000);
      } finally {
        toCanvasBtn.disabled = false;
        toCanvasBtn.textContent = "🚀 一键在无限画布生成整套复刻分镜流";
      }
    });

    // Tab 2: FFmpeg Multi-Clip Concat
    var clipListEl = backdrop.querySelector("#amzssa-cat-list");
    var catFileInput = backdrop.querySelector("#amzssa-cat-file");
    var catRunBtn = backdrop.querySelector("#amzssa-cat-run");
    var catOut = backdrop.querySelector("#amzssa-cat-out");
    var catPlayer = backdrop.querySelector("#amzssa-cat-player");
    var catDl = backdrop.querySelector("#amzssa-cat-dl");

    function renderConcatList() {
      if (!concatClips.length) {
        clipListEl.innerHTML =
          '<div class="amzssa-info-card">暂未添加分镜视频片段：请先在画布里生成至少 2 段 Flow 视频后点「🔎 自动抓取」，或点「＋ 从电脑添加本地 MP4 片段」。</div>';
        return;
      }
      clipListEl.innerHTML = "";
      concatClips.forEach(function (clip, idx) {
        var row = document.createElement("div");
        row.className = "amzssa-clip-row";
        row.innerHTML =
          "<span><b>分镜 " + (idx + 1) + "</b> · " + escapeHtml(clip.label) + "</span>" +
          '<div style="display:flex;gap:6px;">' +
          '  <button type="button" class="amzssa-action-btn" style="padding:3px 8px;font-size:12px;" data-act="up">↑</button>' +
          '  <button type="button" class="amzssa-action-btn" style="padding:3px 8px;font-size:12px;" data-act="down">↓</button>' +
          '  <button type="button" class="amzssa-action-btn" style="padding:3px 8px;font-size:12px;" data-act="del">删除</button>' +
          "</div>";
        row.querySelector('[data-act="up"]').addEventListener("click", function () {
          if (idx === 0) return;
          var t = concatClips[idx - 1];
          concatClips[idx - 1] = concatClips[idx];
          concatClips[idx] = t;
          renderConcatList();
        });
        row.querySelector('[data-act="down"]').addEventListener("click", function () {
          if (idx >= concatClips.length - 1) return;
          var t = concatClips[idx + 1];
          concatClips[idx + 1] = concatClips[idx];
          concatClips[idx] = t;
          renderConcatList();
        });
        row.querySelector('[data-act="del"]').addEventListener("click", function () {
          concatClips.splice(idx, 1);
          renderConcatList();
        });
        clipListEl.appendChild(row);
      });
    }

    async function scanPageVideosForConcat() {
      var vids = document.querySelectorAll("video");
      var added = 0;
      for (var i = 0; i < vids.length; i++) {
        var v = vids[i];
        if (backdrop.contains(v)) continue;
        var src = v.currentSrc || v.src || "";
        if (!src) continue;
        try {
          var dUrl = await urlToDataUrl(src);
          concatClips.push({ label: "画布视频片段 #" + (concatClips.length + 1), dataUrl: dUrl });
          added++;
        } catch {}
      }
      renderConcatList();
      if (added > 0) showToast("已自动抓取当前画面中的 " + added + " 段视频片段");
    }

    backdrop.querySelector("#amzssa-cat-scan").addEventListener("click", scanPageVideosForConcat);
    backdrop.querySelector("#amzssa-cat-add").addEventListener("click", function () { catFileInput.click(); });
    catFileInput.addEventListener("change", async function (e) {
      var files = Array.from((e.target && e.target.files) || []);
      for (var i = 0; i < files.length; i++) {
        var dUrl = await fileToDataUrl(files[i]);
        concatClips.push({
          label: files[i].name + " (" + (files[i].size / 1024 / 1024).toFixed(1) + " MB)",
          dataUrl: dUrl,
        });
      }
      catFileInput.value = "";
      renderConcatList();
    });

    catRunBtn.addEventListener("click", async function () {
      if (concatClips.length < 2) {
        showToast("至少需要 2 段分镜视频才能拼接成片");
        return;
      }
      catRunBtn.disabled = true;
      catRunBtn.textContent = "主机 FFmpeg 正在统一画幅并拼接...";
      try {
        var r = await apiFetch("/api/amzssa/video/concat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ratio: backdrop.querySelector("#amzssa-cat-ratio").value,
            clips: concatClips.map(function (c) { return { dataUrl: c.dataUrl }; }),
          }),
        });
        var data = await r.json();
        if (!r.ok || !data.ok) throw new Error((data && data.error) || "HTTP " + r.status);
        stitchedDataUrl = data.dataUrl;
        catPlayer.src = stitchedDataUrl;
        catDl.href = stitchedDataUrl;
        catOut.style.display = "block";
        showToast("✅ 拼接成功！成片 " + data.width + "×" + data.height + " · " + data.durationSec + " 秒", 5000);
      } catch (err) {
        showToast("拼接失败：" + translateErrorMessage(err && err.message ? err.message : String(err)), 5500);
      } finally {
        catRunBtn.disabled = false;
        catRunBtn.textContent = "🎞️ FFmpeg 一键拼接完整 MP4 成片";
      }
    });

    backdrop.querySelector("#amzssa-cat-archive").addEventListener("click", async function () {
      if (!stitchedDataUrl) return;
      var sku = localStorage.getItem(LAST_SKU_KEY) || "AMZSSA-VIDEO";
      try {
        var r = await apiFetch("/api/amzssa/archive", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            dataUrl: stitchedDataUrl,
            sku: sku,
            platform: "社媒矩阵",
            slot: "05_爆款复刻成片",
            model: "amzssa-ffmpeg-stitch",
            ext: "mp4",
          }),
        });
        var data = await r.json();
        if (!r.ok || !data.ok) throw new Error((data && data.error) || "HTTP " + r.status);
        showToast("✅ 完整成片已归档至共享库：" + data.record.relativePath, 5500);
      } catch (err) {
        showToast("归档失败：" + (err && err.message ? err.message : String(err)), 5000);
      }
    });

    renderConcatList();
  }

  // =========================================================================
  // 4. 模态弹窗：📦 一键归档到卖家互助团 E 盘 / 未来 NAS 共享素材库
  // =========================================================================
  function detectPageMediaCandidates() {
    var out = [];
    var seen = {};
    var imgs = document.querySelectorAll("img");
    imgs.forEach(function (img) {
      var src = img.currentSrc || img.src || "";
      if (!src || seen[src]) return;
      if (src.indexOf("/logo.svg") >= 0 || src.indexOf("/icons/") >= 0 || src.indexOf("/amzssa-presets/thumbs/") >= 0) return;
      var w = img.naturalWidth || img.width || 0;
      var h = img.naturalHeight || img.height || 0;
      if (w < 160 || h < 160) return;
      seen[src] = true;
      out.push({ kind: "image", src: src, label: w + "×" + h });
    });
    var vids = document.querySelectorAll("video");
    vids.forEach(function (v) {
      var src = v.currentSrc || v.src || "";
      if (!src || seen[src]) return;
      seen[src] = true;
      out.push({ kind: "video", src: src, label: "MP4视频" });
    });
    return out.slice(0, 12);
  }

  // =========================================================================
  // 4A. SKU 原片建档与全工作台一键调取母库（v5.41）
  // =========================================================================
  var AMZSSA_SKU_SLOT_DEFS = [
    { key: "01_front", kind: "image", short: "01 正前 0°", title: "01 正前 0° 主角度", group: "core", angleRole: "front" },
    { key: "02_left30", kind: "image", short: "02 左前 30°", title: "02 左前 30° 立体角", group: "core", angleRole: "three_quarter" },
    { key: "03_right30", kind: "image", short: "03 右前 30°", title: "03 右前 30° 立体角", group: "core", angleRole: "three_quarter" },
    { key: "04_side90", kind: "image", short: "04 正侧 90°", title: "04 正侧 90° 扶手轮廓", group: "core", angleRole: "side" },
    { key: "05_back", kind: "image", short: "05 背面 180°", title: "05 背面 180° 靠背", group: "core", angleRole: "back" },
    { key: "06_box", kind: "image", short: "06 真空产品包装箱", title: "06 真空产品包装箱实拍", group: "core" },
    { key: "07_swatch_flat", kind: "image", short: "07 面料微距平拍", title: "07 面料微距平拍（核心必传）", group: "core", coreSwatch: true },
    { key: "08_swatch_drape", kind: "image", short: "08 面料斜光折皱", title: "08 面料 45° 斜光折皱", group: "core" },
    { key: "00_graycard", kind: "image", short: "00 灰卡校色", title: "00 18% 灰卡校色图", group: "extra" },
    { key: "05b_corner", kind: "image", short: "05b 床垫转角", title: "05b 床垫转角包边特写", group: "extra" },
    { key: "05c_foam", kind: "image", short: "05c 海绵剖面", title: "05c 海绵多层结构剖面", group: "extra" },
    { key: "V01_unbox", kind: "video", short: "V01 开箱回弹", title: "V01 开箱真空回弹原片", group: "video" },
    { key: "V02_bounce", kind: "video", short: "V02 按压测试", title: "V02 坐垫按压回弹测试", group: "video" },
    { key: "V03_macro", kind: "video", short: "V03 面料慢扫", title: "V03 面料微距慢扫原片", group: "video" },
  ];

  var AMZSSA_SKU_SUBCAT_OPTIONS = [
    { label: "压缩三人沙发", category: "sofa" },
    { label: "压缩双人沙发", category: "sofa" },
    { label: "压缩单人沙发 / 懒人椅", category: "sofa" },
    { label: "L型组合主推沙发/家居单品", category: "sofa" },
    { label: "主推沙发/家居单品床", category: "sofa" },
    { label: "配套脚踏 / 贵妃榻", category: "sofa" },
    { label: "床垫/寝具单品-Full", category: "mattress", defaultCm: [191, 137, 25] },
    { label: "床垫/寝具单品-Queen", category: "mattress", defaultCm: [203, 152, 30] },
    { label: "床垫/寝具单品-King", category: "mattress", defaultCm: [203, 193, 30] },
    { label: "床垫/寝具单品-Twin", category: "mattress", defaultCm: [190, 99, 25] },
    { label: "记忆棉薄垫 Topper-Queen", category: "mattress", defaultCm: [203, 152, 8] },
  ];

  var AMZSSA_SKU_FABRIC_OPTIONS = [
    "粗条灯芯绒",
    "细条灯芯绒",
    "雪尼尔绒",
    "泰迪绒 / 羊羔绒",
    "防猫抓科技布",
    "亚麻混纺",
    "高克重针织提花",
    "冰丝凉感面料",
    "磨毛超柔绒",
    "其他面料",
  ];

  var skuMasterListCache = null;

  function escSku(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function updateSkuDockBadge(count) {
    var badge = document.getElementById("amzssa-sku-dock-badge");
    if (!badge) return;
    var n = Number(count) || 0;
    badge.textContent = String(n);
    badge.style.display = n > 0 ? "inline-flex" : "none";
  }

  function buildAuthedSkuMediaUrl(rawUrl) {
    var u = String(rawUrl || "").trim();
    if (!u) return "";
    if (u.indexOf("data:") === 0 || u.indexOf("blob:") === 0) return u;
    var full = /^https?:\/\//i.test(u) ? u : resolveApiBase() + u;
    if (full.indexOf("key=") < 0) {
      full += (full.indexOf("?") >= 0 ? "&" : "?") + "key=" + encodeURIComponent(LAN_TOKEN);
    }
    return full;
  }

  async function fetchSkuMasterList(force) {
    if (!force && Array.isArray(skuMasterListCache)) return skuMasterListCache;
    try {
      var r = await apiFetch("/api/amzssa/sku-master/list", { method: "GET" });
      var data = await r.json();
      if (r.ok && data && data.ok && Array.isArray(data.items)) {
        skuMasterListCache = data.items;
        updateSkuDockBadge(data.items.length);
        return data.items;
      }
    } catch (_) {}
    return Array.isArray(skuMasterListCache) ? skuMasterListCache : [];
  }

  async function fetchSkuMasterItem(sku) {
    var r = await apiFetch("/api/amzssa/sku-master/item?sku=" + encodeURIComponent(String(sku || "")), { method: "GET" });
    var data = await r.json();
    if (!r.ok || !data || !data.ok || !data.item) {
      throw new Error((data && data.error) || "读取 SKU 档案失败");
    }
    return data.item;
  }

  async function fetchSkuSlotAsDataUrl(sku, slotKey) {
    var url =
      "/api/amzssa/sku-master/media?sku=" +
      encodeURIComponent(String(sku || "")) +
      "&slot=" +
      encodeURIComponent(String(slotKey || ""));
    var r = await apiFetch(url, { method: "GET" });
    if (!r.ok) throw new Error("读取原片槽位 " + slotKey + " 失败（HTTP " + r.status + "）");
    var blob = await r.blob();
    return await new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result || "")); };
      reader.onerror = function () { reject(new Error("读取图片数据失败")); };
      reader.readAsDataURL(blob);
    });
  }

  function buildSkuDimSpec(item) {
    if (!item) return null;
    var l = Number(item.l) || 0;
    var w = Number(item.w) || 0;
    var h = Number(item.h) || 0;
    var boxL = Number(item.boxL) || 0;
    var boxW = Number(item.boxW) || 0;
    var boxH = Number(item.boxH) || 0;
    if (!(l > 0 && w > 0 && h > 0) && !(boxL > 0 && boxW > 0 && boxH > 0)) return null;
    return {
      enabled: true,
      unit: "cm",
      presetId: "",
      category: item.category === "mattress" ? "mattress" : "sofa",
      label: (item.sku ? item.sku + " · " : "") + (item.subCategory || item.name || (item.category === "mattress" ? "床垫/寝具单品" : "主推沙发/家居单品")),
      l: l,
      w: w,
      h: h,
      boxL: boxL,
      boxW: boxW,
      boxH: boxH,
    };
  }

  function buildSkuNotesSummary(item) {
    if (!item) return "";
    var parts = [];
    var colorStr = item.colorZh ? (item.colorEn ? item.colorZh + " (" + item.colorEn + ")" : item.colorZh) : item.colorEn || "";
    var fabStr = item.fabricType ? (item.fabricGsm ? item.fabricType + " " + item.fabricGsm + "gsm" : item.fabricType) : "";
    if (colorStr || fabStr) parts.push([colorStr, fabStr].filter(Boolean).join(" "));
    if (item.subCategory) parts.push(item.subCategory);
    if (item.notes) parts.push(item.notes);
    return parts.join(" · ");
  }

  function pickDefaultSkuImageSlot(item, preferredSlot) {
    var slots = (item && item.slots) || {};
    if (preferredSlot && slots[preferredSlot]) return preferredSlot;
    var order = ["01_front", "02_left30", "03_right30", "04_side90", "05_back", "06_box", "07_swatch_flat", "08_swatch_drape", "05b_corner", "05c_foam"];
    for (var i = 0; i < order.length; i++) {
      if (slots[order[i]]) return order[i];
    }
    return "";
  }

  function inferSkuSlotFromFilename(filename, mime) {
    var name = String(filename || "").trim();
    var base = name.replace(/^.*[\\/]/, "").replace(/\.[^.]+$/, "");
    var low = base.toLowerCase();
    var isVideo = /^video\//i.test(String(mime || "")) || /\.(mp4|mov|webm|m4v)$/i.test(name);

    if (isVideo) {
      if (/(^|[_-])v0?1([_-]|$)|unbox|expand|开箱|膨胀/.test(low)) return "V01_unbox";
      if (/(^|[_-])v0?2([_-]|$)|bounce|press|按压|回弹测试/.test(low)) return "V02_bounce";
      if (/(^|[_-])v0?3([_-]|$)|macro|swatch|面料|慢扫/.test(low)) return "V03_macro";
      return "";
    }

    // Priority 1: explicit SOP slot number prefixes (05b/05c before 05)
    if (/(^|[_-])05b([_-]|$)/.test(low)) return "05b_corner";
    if (/(^|[_-])05c([_-]|$)/.test(low)) return "05c_foam";
    if (/(^|[_-])00([_-]|$)/.test(low)) return "00_graycard";
    if (/(^|[_-])01([_-]|$)/.test(low)) return "01_front";
    if (/(^|[_-])02([_-]|$)/.test(low)) return "02_left30";
    if (/(^|[_-])03([_-]|$)/.test(low)) return "03_right30";
    if (/(^|[_-])04([_-]|$)/.test(low)) return "04_side90";
    if (/(^|[_-])05([_-]|$)/.test(low)) return "05_back";
    if (/(^|[_-])06([_-]|$)/.test(low)) return "06_box";
    if (/(^|[_-])07([_-]|$)/.test(low)) return "07_swatch_flat";
    if (/(^|[_-])08([_-]|$)/.test(low)) return "08_swatch_drape";

    // Priority 2: semantic keywords when files don't carry numeric prefixes
    if (/corner|转角|包边/.test(low)) return "05b_corner";
    if (/foam|layer|剖面|海绵/.test(low)) return "05c_foam";
    if (/graycard|greycard|gray[_-]?card|灰卡|校色/.test(low)) return "00_graycard";
    if (/drape|折皱|斜光/.test(low)) return "08_swatch_drape";
    if (/swatch|macro|微距|平拍|色卡/.test(low)) return "07_swatch_flat";
    if (/box|compress|产品包装箱|纸箱/.test(low)) return "06_box";
    if (/left[_-]?30|左前|左30/.test(low)) return "02_left30";
    if (/right[_-]?30|右前|右30/.test(low)) return "03_right30";
    if (/side|(^|[^0-9])90deg|正侧|侧面/.test(low)) return "04_side90";
    if (/back|(^|[^0-9])180deg|背面|后背/.test(low)) return "05_back";
    if (/front|(^|[^0-9])0deg|正前|正面/.test(low)) return "01_front";
    return "";
  }

  async function collectFilesFromDataTransfer(dt) {
    var out = [];
    if (!dt) return out;
    var items = dt.items ? Array.from(dt.items) : [];
    var hasEntryApi = items.some(function (it) { return typeof it.webkitGetAsEntry === "function"; });
    if (hasEntryApi && items.length) {
      async function walkEntry(entry) {
        if (!entry) return;
        if (entry.isFile) {
          await new Promise(function (resolve) {
            entry.file(
              function (f) { if (f) out.push(f); resolve(); },
              function () { resolve(); }
            );
          });
        } else if (entry.isDirectory) {
          var reader = entry.createReader();
          while (true) {
            var batch = await new Promise(function (resolve) {
              reader.readEntries(function (ents) { resolve(ents || []); }, function () { resolve([]); });
            });
            if (!batch.length) break;
            for (var i = 0; i < batch.length; i++) {
              await walkEntry(batch[i]);
            }
          }
        }
      }
      for (var j = 0; j < items.length; j++) {
        var ent = items[j].webkitGetAsEntry ? items[j].webkitGetAsEntry() : null;
        if (ent) await walkEntry(ent);
      }
      if (out.length) return out;
    }
    return dt.files ? Array.from(dt.files) : [];
  }

  async function applySkuMasterToActiveCanvas(skuItemOrCode, preferredSlot) {
    var ctrl = window.__AMZSSA_ACTIVE_CANVAS__;
    if (!ctrl || typeof ctrl.getNodes !== "function") {
      showToast("当前不在画布编辑页，请先进入任意画布后再装入 SKU 原片");
      return false;
    }
    var item = typeof skuItemOrCode === "string" ? await fetchSkuMasterItem(skuItemOrCode) : skuItemOrCode;
    if (!item || !item.sku) return false;

    var dimSpec = buildSkuDimSpec(item);
    if (dimSpec) saveActiveDimSpec(dimSpec);

    var nodes = ctrl.getNodes() || [];
    var conns = (ctrl.getConnections && ctrl.getConnections()) || [];
    var incoming = {};
    conns.forEach(function (c) { incoming[c.toNodeId] = true; });
    var loadedParts = [];

    var s3First = nodes.find(function (n) { return n && n.id === "s3-first-frame"; });
    var s3Last = nodes.find(function (n) { return n && n.id === "s3-last-frame"; });
    if (s3First || s3Last) {
      if (s3First && item.slots && item.slots["06_box"]) {
        var boxUrl = await fetchSkuSlotAsDataUrl(item.sku, "06_box");
        var boxFile = dataUrlToFile(boxUrl, item.sku + "-06-box");
        if (boxFile) {
          await uploadFileIntoCanvasNode(s3First.id, boxFile);
          loadedParts.push("首帧(06产品包装箱)");
        }
      }
      var endSlot = pickDefaultSkuImageSlot(item, preferredSlot || "01_front");
      if (s3Last && endSlot && endSlot !== "06_box") {
        var endUrl = await fetchSkuSlotAsDataUrl(item.sku, endSlot);
        var endFile = dataUrlToFile(endUrl, item.sku + "-" + endSlot);
        if (endFile) {
          await uploadFileIntoCanvasNode(s3Last.id, endFile);
          loadedParts.push("尾帧(" + endSlot + ")");
        }
      }
    } else {
      var mainSlot = pickDefaultSkuImageSlot(item, preferredSlot || "01_front");
      if (mainSlot) {
        var mainUrl = await fetchSkuSlotAsDataUrl(item.sku, mainSlot);
        lastOperatorProductDataUrl = mainUrl;
        lastOperatorProductName = item.sku + "_" + mainSlot;
        var mainNode =
          nodes.find(function (n) {
            return n && n.type === "image" && (n.id === "s1-src-photo" || n.id === "vc-mother-sofa" || n.id === "s4-main-prod" || n.id === "s2-own-sofa" || (n.metadata && n.metadata.amzssaRole === "main-product"));
          }) ||
          nodes.find(function (n) {
            return n && n.type === "image" && !incoming[n.id];
          });
        var mainFile = dataUrlToFile(mainUrl, item.sku + "-" + mainSlot);
        if (mainNode && mainFile) {
          await uploadFileIntoCanvasNode(mainNode.id, mainFile);
          loadedParts.push("主产品(" + mainSlot + ")");
        } else if (mainFile) {
          await insertImageIntoCurrentCanvas(mainUrl, "SKU 原图 · " + item.sku, "main-product");
          loadedParts.push("新建主产品节点");
        }
      }
    }

    if (item.slots && item.slots["07_swatch_flat"]) {
      var swUrl = await fetchSkuSlotAsDataUrl(item.sku, "07_swatch_flat");
      var swFile = dataUrlToFile(swUrl, item.sku + "-07-swatch");
      var swNode = nodes.find(function (n) {
        return n && n.type === "image" && n.metadata && n.metadata.amzssaRole === "fabric-swatch";
      });
      if (swNode && swFile) {
        await uploadFileIntoCanvasNode(swNode.id, swFile);
        loadedParts.push("07微距色卡");
      } else if (swFile) {
        var newSwId = addCanvasRoleImageNode("fabric-swatch", "07 面料微距色卡 · " + item.sku + (item.colorZh ? " " + item.colorZh : ""));
        if (newSwId) {
          await uploadFileIntoCanvasNode(newSwId, swFile);
          loadedParts.push("已新增07微距色卡节点");
        }
      }
    }

    if (dimSpec) loadedParts.push("尺寸锁 " + formatDimSummaryZh(dimSpec));
    showToast("已将 SKU【" + item.sku + "】装入当前画布：" + (loadedParts.join(" + ") || "已锁定参数"), 5000);
    return true;
  }

  function buildSkuQuickPickerHtml(prefix, opts) {
    var o = opts || {};
    var showAngle = o.mode !== "multi-angle";
    var btnLabel = o.buttonLabel || (o.mode === "multi-angle" ? "一键带入全套角度+07色卡+尺寸" : "一键载入原图+尺寸");
    return (
      '<div class="amzssa-sku-quick-bar" id="' + prefix + '-sku-bar">' +
      '  <span class="amzssa-sku-quick-label">' + AMZSSA_ICONS.folderLibrary + '<span>从公司 SKU 母库选择</span></span>' +
      '  <select id="' + prefix + '-sku-sel" class="amzssa-sku-picker-sel" aria-label="选择已建档 SKU">' +
      '    <option value="">正在读取已建档 SKU 母库...</option>' +
      "  </select>" +
      (showAngle
        ? '  <select id="' + prefix + '-sku-angle" class="amzssa-sku-picker-angle" aria-label="选择原片角度">' +
          '    <option value="01_front">01 正前 0°</option>' +
          '    <option value="02_left30">02 左前 30°</option>' +
          '    <option value="03_right30">03 右前 30°</option>' +
          '    <option value="04_side90">04 正侧 90°</option>' +
          '    <option value="05_back">05 背面 180°</option>' +
          '    <option value="06_box">06 真空产品包装箱</option>' +
          "  </select>"
        : "") +
      '  <button type="button" class="amzssa-sku-quick-btn" id="' + prefix + '-sku-apply">' + escSku(btnLabel) + "</button>" +
      '  <button type="button" class="amzssa-sku-quick-manage" id="' + prefix + '-sku-manage" title="打开 SKU 母库新建或补传原片">管理母库</button>' +
      '  <span class="amzssa-active-fab-pill" style="display:none;"><span class="amzssa-fab-hex-dot"></span><span class="amzssa-fab-pill-txt"></span><button type="button" class="amzssa-fab-pill-clear" title="解除当前面料指纹锁">×</button></span>' +
      "</div>"
    );
  }

  function wireSkuQuickPicker(container, prefix, opts) {
    var o = opts || {};
    var sel = container.querySelector("#" + prefix + "-sku-sel");
    var angleSel = container.querySelector("#" + prefix + "-sku-angle");
    var applyBtn = container.querySelector("#" + prefix + "-sku-apply");
    var manageBtn = container.querySelector("#" + prefix + "-sku-manage");
    if (!sel || !applyBtn) return null;

    var listItems = [];

    function syncAngleOptions() {
      if (!angleSel) return;
      var chosenSku = sel.value;
      var rec = listItems.find(function (x) { return x.sku === chosenSku; });
      var keys = (rec && Array.isArray(rec.slotKeys)) ? rec.slotKeys : [];
      var angleChoices = [
        { k: "01_front", label: "01 正前 0°" },
        { k: "02_left30", label: "02 左前 30°" },
        { k: "03_right30", label: "03 右前 30°" },
        { k: "04_side90", label: "04 正侧 90°" },
        { k: "05_back", label: "05 背面 180°" },
        { k: "06_box", label: "06 真空产品包装箱" },
      ];
      var prevVal = angleSel.value;
      angleSel.innerHTML = angleChoices.map(function (c) {
        var has = !keys.length || keys.indexOf(c.k) >= 0;
        return '<option value="' + c.k + '">' + c.label + (keys.length ? (has ? " ✓" : " (未传)") : "") + "</option>";
      }).join("");
      if (prevVal && (!keys.length || keys.indexOf(prevVal) >= 0)) {
        angleSel.value = prevVal;
      } else if (keys.length) {
        var firstHit = angleChoices.find(function (c) { return keys.indexOf(c.k) >= 0; });
        if (firstHit) angleSel.value = firstHit.k;
      }
    }

    async function loadList(preselectSku, autoApply) {
      listItems = await fetchSkuMasterList(true);
      if (!container.isConnected) return;
      if (!listItems.length) {
        sel.innerHTML = '<option value="">母库暂无已建档 SKU（点右侧「管理母库」2 分钟建档）</option>';
        applyBtn.disabled = true;
        return;
      }
      applyBtn.disabled = false;
      sel.innerHTML =
        '<option value="">— 选择已建档 SKU（共 ' + listItems.length + ' 款，含原图与五维尺寸）—</option>' +
        listItems
          .map(function (it) {
            var metaTxt = [it.colorZh || it.colorEn, it.fabricType, it.dimSummary].filter(Boolean).join(" · ");
            var statTxt = "图" + (it.staticCount || 0) + (it.hasSwatch07 ? "+07微距" : "");
            return (
              '<option value="' + escSku(it.sku) + '">' +
              escSku(it.sku + (metaTxt ? " · " + metaTxt : "") + " [" + statTxt + "]") +
              "</option>"
            );
          })
          .join("");
      if (preselectSku && listItems.some(function (x) { return x.sku === preselectSku; })) {
        sel.value = preselectSku;
      }
      syncAngleOptions();
      if (autoApply && sel.value) {
        await triggerApply();
      }
    }

    async function triggerApply() {
      var sku = sel.value;
      if (!sku) {
        showToast("请先在下拉框中选择一款已建档的 SKU");
        return;
      }
      var oldTxt = applyBtn.textContent;
      applyBtn.disabled = true;
      applyBtn.textContent = "正在读取原片...";
      try {
        var fullItem = await fetchSkuMasterItem(sku);
        setActiveFabricSkuInfo(fullItem);
        var chosenSlot = angleSel ? angleSel.value : "01_front";
        chosenSlot = pickDefaultSkuImageSlot(fullItem, chosenSlot);
        if (typeof o.onApply === "function") {
          await o.onApply(fullItem, chosenSlot, {
            fetchSlot: function (sk) { return fetchSkuSlotAsDataUrl(fullItem.sku, sk); },
            dimSpec: buildSkuDimSpec(fullItem),
            notesSummary: buildSkuNotesSummary(fullItem),
          });
        }
      } catch (err) {
        showToast("载入 SKU 失败：" + String((err && err.message) || err), 4500);
      } finally {
        applyBtn.disabled = false;
        applyBtn.textContent = oldTxt;
      }
    }

    sel.addEventListener("change", syncAngleOptions);
    applyBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      triggerApply();
    });
    if (manageBtn) {
      manageBtn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        openSkuMasterModal({ tab: listItems.length ? "browse" : "create" });
      });
    }
    var clearPillBtn = container.querySelector("#" + prefix + "-sku-bar .amzssa-fab-pill-clear") || container.querySelector(".amzssa-fab-pill-clear");
    if (clearPillBtn) {
      clearPillBtn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        clearActiveFabricSkuInfo();
        showToast("已解除当前 SKU 全局面料指纹锁", 2400);
      });
    }
    syncActiveFabricLockBars();

    loadList(o.initialSku || "", Boolean(o.autoApplyInitial));
    return { reload: loadList, apply: triggerApply };
  }

  function openSkuMasterModal(opts) {
    closeActiveModals();
    var o = opts || {};
    var activeTab = o.tab === "create" ? "create" : "browse";
    var allItems = [];
    var filterCat = "all";
    var searchKw = "";
    var excelRows = [];
    var showExcelSamples = true;
    var editingSkuItem = null;
    var stagedFiles = {};
    var unassignedFiles = [];
    var activePasteSlotKey = "01_front";
    var objectUrlsToRevoke = [];

    function trackObjUrl(blobOrFile) {
      var u = URL.createObjectURL(blobOrFile);
      objectUrlsToRevoke.push(u);
      return u;
    }

    var isOnCanvas = Boolean(window.__AMZSSA_ACTIVE_CANVAS__ && typeof window.__AMZSSA_ACTIVE_CANVAS__.getNodes === "function");

    var subCatOptionsHtml =
      '<option value="">选择或下方手填品类</option>' +
      AMZSSA_SKU_SUBCAT_OPTIONS.map(function (c) {
        return '<option value="' + escSku(c.label) + '">' + escSku(c.label) + "</option>";
      }).join("");

    var fabricOptionsHtml =
      '<option value="">选择常用面料（可留空）</option>' +
      AMZSSA_SKU_FABRIC_OPTIONS.map(function (f) {
        return '<option value="' + escSku(f) + '">' + escSku(f) + "</option>";
      }).join("");

    var backdrop = document.createElement("div");
    backdrop.className = "amzssa-modal-backdrop";
    backdrop.id = "amzssa-active-modal";
    backdrop.innerHTML =
      '<div class="amzssa-modal-card wide" style="max-width:1040px;">' +
      '  <div class="amzssa-modal-header">' +
      '    <div class="amzssa-modal-title">' +
      '      <span class="amzssa-ico" style="width:18px;height:18px;display:inline-flex;vertical-align:-3px;margin-right:6px;">' + AMZSSA_ICONS.folderLibrary + "</span>" +
      "      <span>卖家互助团 SKU 原片母库（摄影师 2 分钟建档 · 全工作台一键调取）</span>" +
      "    </div>" +
      '    <button type="button" class="amzssa-close-btn" id="amzssa-m-close">×</button>' +
      "  </div>" +
      '  <div class="amzssa-ac-tabs">' +
      '    <button type="button" class="amzssa-ac-tab' + (activeTab === "browse" ? " active" : "") + '" id="amzssa-sku-tab-browse">已建档 SKU 母库（浏览 / 一键调取）</button>' +
      '    <button type="button" class="amzssa-ac-tab' + (activeTab === "create" ? " active" : "") + '" id="amzssa-sku-tab-create">摄影师新建 / 批量上传原片入档</button>' +
      "  </div>" +

      '  <div id="amzssa-sku-pane-browse" style="display:' + (activeTab === "browse" ? "block" : "none") + ';">' +
      '    <div class="amzssa-qfab-card" id="amzssa-qfab-card">' +
      '      <div class="amzssa-qfab-head">' +
      '        <div><strong>⚡ 30秒极速锁面料建档（美工/运营免填大表）</strong><span>仅需 1 张主图 + 1 张手机距布料 15cm 微距图，立即提取 Lab 标准色值与 1:1 无损织纹锁卡，全工作台自动共用</span></div>' +
      '        <span class="amzssa-active-fab-pill" style="display:none;"><span class="amzssa-fab-hex-dot"></span><span class="amzssa-fab-pill-txt"></span><button type="button" class="amzssa-fab-pill-clear" title="解除当前面料指纹锁">×</button></span>' +
      "      </div>" +
      '      <div class="amzssa-qfab-grid">' +
      '        <input id="amzssa-qfab-sku" class="amzssa-input" placeholder="SKU 编码（如 AMZ-DEMO-001-OAT）" />' +
      '        <input id="amzssa-qfab-color" class="amzssa-input" placeholder="颜色（如 浅燕麦白）" />' +
      '        <select id="amzssa-qfab-fabric" class="amzssa-select">' + fabricOptionsHtml + "</select>" +
      '        <button type="button" class="amzssa-action-btn" id="amzssa-qfab-pick-main">① 传主图（必选）</button>' +
      '        <button type="button" class="amzssa-action-btn accent" id="amzssa-qfab-pick-sw">② 传 15cm 微距面料图（强推）</button>' +
      '        <button type="button" class="amzssa-action-btn primary" id="amzssa-qfab-save">🔒 30秒锁面料入库</button>' +
      "      </div>" +
      '      <input type="file" id="amzssa-qfab-file-main" accept="image/*" style="display:none" />' +
      '      <input type="file" id="amzssa-qfab-file-sw" accept="image/*" style="display:none" />' +
      '      <div id="amzssa-qfab-status" class="amzssa-qfab-status" style="display:none;"></div>' +
      "    </div>" +
      '    <div class="amzssa-sku-toolbar">' +
      '      <input type="text" id="amzssa-sku-search" class="amzssa-input amzssa-sku-search" placeholder="搜索 SKU 编码 / 款式名称 / 颜色 / 面料..." />' +
      '      <div class="amzssa-sku-filter-pills" id="amzssa-sku-filters">' +
      '        <button type="button" class="amzssa-sku-filter-pill active" data-cat="all">全部</button>' +
      '        <button type="button" class="amzssa-sku-filter-pill" data-cat="sofa">主推沙发/家居单品</button>' +
      '        <button type="button" class="amzssa-sku-filter-pill" data-cat="mattress">床垫 &amp; Topper</button>' +
      "      </div>" +
      '      <button type="button" class="amzssa-action-btn primary" id="amzssa-sku-goto-create">+ 新建 SKU 原片入档</button>' +
      "    </div>" +
      '    <div id="amzssa-sku-card-grid" class="amzssa-sku-card-grid"></div>' +
      "  </div>" +

      '  <div id="amzssa-sku-pane-create" style="display:' + (activeTab === "create" ? "block" : "none") + ';">' +
      '    <div class="amzssa-sku-accel-grid">' +
      '      <div class="amzssa-sku-accel-box">' +
      '        <div class="amzssa-sku-accel-title">提速器 ① 导入配套 Excel 建档总表 (.xlsx)</div>' +
      '        <div class="amzssa-sku-accel-desc">直接上传《工厂实拍交片核对与SKU五维建档总表_v1.0.xlsx》，自动识别全部 SKU 尺寸、面料与色号，点选一行秒填下方表单。</div>' +
      '        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
      '          <button type="button" class="amzssa-action-btn" id="amzssa-sku-import-xlsx-btn">导入 Excel 总表 (.xlsx)</button>' +
      '          <input type="file" id="amzssa-sku-xlsx-file" accept=".xlsx" style="display:none" />' +
      '          <span id="amzssa-sku-xlsx-status" style="font-size:12px;color:var(--amzssa-ink-2);"></span>' +
      "        </div>" +
      '        <div id="amzssa-sku-xlsx-wrap" style="display:none;">' +
      '          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-top:4px;font-size:12px;">' +
      '            <label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" id="amzssa-sku-xlsx-show-samples" checked /> 显示示例行</label>' +
      '            <button type="button" class="amzssa-action-btn accent" id="amzssa-sku-xlsx-batch-create" style="padding:3px 9px;font-size:12px;">一键批量建档全部非示例行</button>' +
      "          </div>" +
      '          <div class="amzssa-sku-xlsx-list" id="amzssa-sku-xlsx-list"></div>' +
      "        </div>" +
      "      </div>" +
      '      <div class="amzssa-sku-accel-box" id="amzssa-sku-folder-drop">' +
      '        <div class="amzssa-sku-accel-title">提速器 ② 拖入整个拍好的文件夹 / 批量多选原图与视频</div>' +
      '        <div class="amzssa-sku-accel-desc">按 SOP 命名的文件（00~08、05b/05c、V01~V03，含 video_atoms/ 子文件夹）自动精准归入对应槽位；未命名相机原片自动入托盘一键归槽。</div>' +
      '        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
      '          <button type="button" class="amzssa-action-btn accent" id="amzssa-sku-pick-folder">选择整个文件夹</button>' +
      '          <button type="button" class="amzssa-action-btn" id="amzssa-sku-pick-files">批量多选图片 / 视频</button>' +
      '          <input type="file" id="amzssa-sku-folder-input" webkitdirectory directory multiple style="display:none" />' +
      '          <input type="file" id="amzssa-sku-files-input" accept="image/*,video/mp4,video/quicktime,video/webm,.mov,.mp4,.webm" multiple style="display:none" />' +
      "        </div>" +
      '        <div id="amzssa-sku-drop-summary" style="font-size:12px;color:var(--amzssa-craft-ink);">提示：也可以直接把整个 SKU 文件夹从桌面拖进此虚线框</div>' +
      "      </div>" +
      "    </div>" +

      '    <div class="amzssa-sku-form-section">' +
      '      <div class="amzssa-sku-section-hdr">' +
      '        <span class="amzssa-sku-section-title" id="amzssa-sku-form-heading">一、SKU 五维物理尺寸与面料档案</span>' +
      '        <span class="amzssa-sku-live-readout" id="amzssa-sku-live-metrics">输入展开与产品包装箱 cm，自动换算英制 inch 与压缩体积比</span>' +
      "      </div>" +
      '      <div class="amzssa-sku-grid-4">' +
      '        <div class="amzssa-field"><label>SKU 编码 *</label><input id="amzssa-sku-f-sku" class="amzssa-input" placeholder="如 SN-SF01-RUST-3S" /></div>' +
      '        <div class="amzssa-field"><label>产品品类</label><select id="amzssa-sku-f-subcat" class="amzssa-select">' + subCatOptionsHtml + "</select></div>" +
      '        <div class="amzssa-field"><label>款式简称</label><input id="amzssa-sku-f-name" class="amzssa-input" placeholder="如 美式浅压格无骨3座沙发" /></div>' +
      '        <div class="amzssa-field"><label>面料材质</label><select id="amzssa-sku-f-fabric" class="amzssa-select">' + fabricOptionsHtml + "</select></div>" +
      "      </div>" +
      '      <div class="amzssa-sku-grid-4">' +
      '        <div class="amzssa-field"><label>颜色中文 *</label><input id="amzssa-sku-f-color-zh" class="amzssa-input" placeholder="如 焦糖橘" /></div>' +
      '        <div class="amzssa-field"><label>颜色英文</label><input id="amzssa-sku-f-color-en" class="amzssa-input" placeholder="如 Rust Orange" /></div>' +
      '        <div class="amzssa-field"><label>面料克重 (gsm)</label><input id="amzssa-sku-f-gsm" type="number" min="0" step="10" class="amzssa-input" placeholder="如 420" /></div>' +
      '        <div class="amzssa-field"><label>整箱毛重 (kg)</label><input id="amzssa-sku-f-weight" type="number" min="0" step="0.1" class="amzssa-input" placeholder="如 34.5" /></div>' +
      "      </div>" +
      '      <div class="amzssa-sku-grid-4">' +
      '        <div class="amzssa-field"><label>展开长 L (cm)</label><input id="amzssa-sku-f-l" type="number" min="0" step="0.5" class="amzssa-input" placeholder="215" /></div>' +
      '        <div class="amzssa-field"><label>展开宽/深 W (cm)</label><input id="amzssa-sku-f-w" type="number" min="0" step="0.5" class="amzssa-input" placeholder="96" /></div>' +
      '        <div class="amzssa-field"><label>展开高 H (cm)</label><input id="amzssa-sku-f-h" type="number" min="0" step="0.5" class="amzssa-input" placeholder="78" /></div>' +
      '        <div class="amzssa-field"><label>座高 / 座深 (cm)</label><div style="display:flex;gap:5px;"><input id="amzssa-sku-f-seath" type="number" min="0" step="0.5" class="amzssa-input" placeholder="座高43" /><input id="amzssa-sku-f-seatd" type="number" min="0" step="0.5" class="amzssa-input" placeholder="座深62" /></div></div>' +
      "      </div>" +
      '      <div class="amzssa-sku-grid-4">' +
      '        <div class="amzssa-field"><label>产品包装箱长 (cm)</label><input id="amzssa-sku-f-boxl" type="number" min="0" step="0.5" class="amzssa-input" placeholder="38" /></div>' +
      '        <div class="amzssa-field"><label>产品包装箱宽 (cm)</label><input id="amzssa-sku-f-boxw" type="number" min="0" step="0.5" class="amzssa-input" placeholder="38" /></div>' +
      '        <div class="amzssa-field"><label>产品包装箱高 (cm)</label><input id="amzssa-sku-f-boxh" type="number" min="0" step="0.5" class="amzssa-input" placeholder="105" /></div>' +
      '        <div class="amzssa-field"><label>外观防呆备注</label><input id="amzssa-sku-f-notes" class="amzssa-input" placeholder="如 浅压格非深扣、标配2个同色方枕、无外露木脚" /></div>' +
      "      </div>" +
      "    </div>" +

      '    <div class="amzssa-sku-form-section">' +
      '      <div class="amzssa-sku-section-hdr">' +
      '        <span class="amzssa-sku-section-title">二、14 槽位实拍原片与原子视频（点任意槽位上传 / 拖拽 / 悬停按 Ctrl+V 贴图）</span>' +
      '        <span class="amzssa-sku-live-readout" id="amzssa-sku-slot-counter">待上传 0 个 · 已有 0 个</span>' +
      "      </div>" +
      '      <div id="amzssa-sku-slots-grid" class="amzssa-sku-slot-grid"></div>' +
      '      <div id="amzssa-sku-unassigned-wrap" class="amzssa-sku-unassigned" style="display:none;">' +
      '        <div style="font-size:12px;font-weight:700;color:var(--amzssa-accent);">待分配原片托盘（文件名未含 00~08 / V01~V03 编号，请点右侧归入对应槽位）：</div>' +
      '        <div id="amzssa-sku-unassigned-list" class="amzssa-sku-unassigned-list"></div>' +
      "      </div>" +
      "    </div>" +

      '    <div id="amzssa-sku-progress-wrap" class="amzssa-sku-progress-wrap" style="display:none;">' +
      '      <div id="amzssa-sku-progress-text" style="font-size:12px;font-weight:700;color:var(--amzssa-craft-ink);">准备入档...</div>' +
      '      <div class="amzssa-sku-progress-track"><div id="amzssa-sku-progress-fill" class="amzssa-sku-progress-fill"></div></div>' +
      "    </div>" +

      '    <div class="amzssa-action-row">' +
      '      <button type="button" class="amzssa-action-btn" id="amzssa-sku-reset-form">清空表单换新款</button>' +
      '      <button type="button" class="amzssa-action-btn primary" id="amzssa-sku-save-btn">确认建档入库（落盘 E 盘母库）</button>' +
      "    </div>" +
      "  </div>" +
      "</div>";

    document.body.appendChild(backdrop);

    var tabBrowse = backdrop.querySelector("#amzssa-sku-tab-browse");
    var tabCreate = backdrop.querySelector("#amzssa-sku-tab-create");
    var paneBrowse = backdrop.querySelector("#amzssa-sku-pane-browse");
    var paneCreate = backdrop.querySelector("#amzssa-sku-pane-create");
    var cardGrid = backdrop.querySelector("#amzssa-sku-card-grid");
    var searchIn = backdrop.querySelector("#amzssa-sku-search");

    var fSku = backdrop.querySelector("#amzssa-sku-f-sku");
    var fSubcat = backdrop.querySelector("#amzssa-sku-f-subcat");
    var fName = backdrop.querySelector("#amzssa-sku-f-name");
    var fFabric = backdrop.querySelector("#amzssa-sku-f-fabric");
    var fColorZh = backdrop.querySelector("#amzssa-sku-f-color-zh");
    var fColorEn = backdrop.querySelector("#amzssa-sku-f-color-en");
    var fGsm = backdrop.querySelector("#amzssa-sku-f-gsm");
    var fWeight = backdrop.querySelector("#amzssa-sku-f-weight");
    var fL = backdrop.querySelector("#amzssa-sku-f-l");
    var fW = backdrop.querySelector("#amzssa-sku-f-w");
    var fH = backdrop.querySelector("#amzssa-sku-f-h");
    var fSeatH = backdrop.querySelector("#amzssa-sku-f-seath");
    var fSeatD = backdrop.querySelector("#amzssa-sku-f-seatd");
    var fBoxL = backdrop.querySelector("#amzssa-sku-f-boxl");
    var fBoxW = backdrop.querySelector("#amzssa-sku-f-boxw");
    var fBoxH = backdrop.querySelector("#amzssa-sku-f-boxh");
    var fNotes = backdrop.querySelector("#amzssa-sku-f-notes");
    var liveMetricsEl = backdrop.querySelector("#amzssa-sku-live-metrics");
    var formHeading = backdrop.querySelector("#amzssa-sku-form-heading");
    var slotsGrid = backdrop.querySelector("#amzssa-sku-slots-grid");
    var slotCounterEl = backdrop.querySelector("#amzssa-sku-slot-counter");
    var unassignedWrap = backdrop.querySelector("#amzssa-sku-unassigned-wrap");
    var unassignedListEl = backdrop.querySelector("#amzssa-sku-unassigned-list");
    var progressWrap = backdrop.querySelector("#amzssa-sku-progress-wrap");
    var progressText = backdrop.querySelector("#amzssa-sku-progress-text");
    var progressFill = backdrop.querySelector("#amzssa-sku-progress-fill");
    var saveBtn = backdrop.querySelector("#amzssa-sku-save-btn");

    function switchTab(t) {
      activeTab = t === "create" ? "create" : "browse";
      tabBrowse.classList.toggle("active", activeTab === "browse");
      tabCreate.classList.toggle("active", activeTab === "create");
      paneBrowse.style.display = activeTab === "browse" ? "block" : "none";
      paneCreate.style.display = activeTab === "create" ? "block" : "none";
    }

    function cleanup() {
      window.removeEventListener("paste", onModalPaste);
      objectUrlsToRevoke.forEach(function (u) {
        try { URL.revokeObjectURL(u); } catch (_) {}
      });
      backdrop.remove();
    }

    backdrop.querySelector("#amzssa-m-close").addEventListener("click", cleanup);
    backdrop.addEventListener("click", function (ev) { if (ev.target === backdrop) cleanup(); });
    tabBrowse.addEventListener("click", function () { switchTab("browse"); });
    tabCreate.addEventListener("click", function () { switchTab("create"); });
    backdrop.querySelector("#amzssa-sku-goto-create").addEventListener("click", function () {
      resetCreateForm();
      switchTab("create");
    });

    var isHydratingForm = false;

    function ensureSelectValue(selEl, val) {
      var v = String(val || "").trim();
      if (!v) {
        selEl.value = "";
      } else {
        var has = Array.from(selEl.options).some(function (opt) { return opt.value === v; });
        if (!has) {
          var opt = document.createElement("option");
          opt.value = v;
          opt.textContent = v;
          selEl.appendChild(opt);
        }
        selEl.value = v;
      }
      selEl.dispatchEvent(new Event("change", { bubbles: true }));
    }

    function updateLiveMetrics() {
      var l = Number(fL.value) || 0;
      var w = Number(fW.value) || 0;
      var h = Number(fH.value) || 0;
      var bl = Number(fBoxL.value) || 0;
      var bw = Number(fBoxW.value) || 0;
      var bh = Number(fBoxH.value) || 0;
      var parts = [];
      if (l > 0 && w > 0 && h > 0) {
        parts.push(
          "展开: " +
            (l / 2.54).toFixed(1) +
            " × " +
            (w / 2.54).toFixed(1) +
            " × " +
            (h / 2.54).toFixed(1) +
            " in"
        );
      }
      if (bl > 0 && bw > 0 && bh > 0) {
        parts.push(
          "产品包装箱: " +
            (bl / 2.54).toFixed(1) +
            " × " +
            (bw / 2.54).toFixed(1) +
            " × " +
            (bh / 2.54).toFixed(1) +
            " in"
        );
        if (l > 0 && w > 0 && h > 0) {
          var ratio = ((bl * bw * bh) / (l * w * h)) * 100;
          parts.push("压缩体积比: " + ratio.toFixed(1) + "%");
        }
      }
      liveMetricsEl.textContent = parts.length
        ? parts.join("  |  ")
        : "输入展开与产品包装箱 cm，自动换算英制 inch 与压缩体积比";
    }

    [fL, fW, fH, fBoxL, fBoxW, fBoxH].forEach(function (inp) {
      inp.addEventListener("input", updateLiveMetrics);
    });

    fSubcat.addEventListener("change", function () {
      if (isHydratingForm) return;
      var found = AMZSSA_SKU_SUBCAT_OPTIONS.find(function (c) { return c.label === fSubcat.value; });
      if (found && found.defaultCm && !fL.value && !fW.value) {
        fL.value = String(found.defaultCm[0]);
        fW.value = String(found.defaultCm[1]);
        if (!fH.value) fH.value = String(found.defaultCm[2]);
        updateLiveMetrics();
        showToast("已按美规标准自动填入 " + found.label + " 尺寸（可随时修改）", 2600);
      }
    });

    function fillFormFromData(row, existingFullItem) {
      isHydratingForm = true;
      editingSkuItem = existingFullItem || null;
      fSku.value = (row && row.sku) || "";
      ensureSelectValue(fSubcat, (row && row.subCategory) || "");
      fName.value = (row && row.name) || "";
      ensureSelectValue(fFabric, (row && row.fabricType) || "");
      fColorZh.value = (row && row.colorZh) || "";
      fColorEn.value = (row && row.colorEn) || "";
      fGsm.value = row && Number(row.fabricGsm) > 0 ? String(row.fabricGsm) : "";
      fWeight.value = row && Number(row.weightKg) > 0 ? String(row.weightKg) : "";
      fL.value = row && Number(row.l) > 0 ? String(row.l) : "";
      fW.value = row && Number(row.w) > 0 ? String(row.w) : "";
      fH.value = row && Number(row.h) > 0 ? String(row.h) : "";
      fSeatH.value = row && Number(row.seatH) > 0 ? String(row.seatH) : "";
      fSeatD.value = row && Number(row.seatD) > 0 ? String(row.seatD) : "";
      fBoxL.value = row && Number(row.boxL) > 0 ? String(row.boxL) : "";
      fBoxW.value = row && Number(row.boxW) > 0 ? String(row.boxW) : "";
      fBoxH.value = row && Number(row.boxH) > 0 ? String(row.boxH) : "";
      fNotes.value = (row && row.notes) || "";
      formHeading.textContent = existingFullItem
        ? "一、编辑 SKU 档案：" + existingFullItem.sku + "（支持补传/替换原片）"
        : "一、SKU 五维物理尺寸与面料档案";
      isHydratingForm = false;
      updateLiveMetrics();
      renderSlotGrid();
    }

    function resetCreateForm() {
      editingSkuItem = null;
      stagedFiles = {};
      unassignedFiles = [];
      fillFormFromData({}, null);
      renderUnassignedTray();
      backdrop.querySelector("#amzssa-sku-drop-summary").textContent = "提示：也可以直接把整个 SKU 文件夹从桌面拖进此虚线框";
    }

    backdrop.querySelector("#amzssa-sku-reset-form").addEventListener("click", resetCreateForm);

    function stageFileToSlot(slotKey, file) {
      var def = AMZSSA_SKU_SLOT_DEFS.find(function (d) { return d.key === slotKey; });
      if (!def || !file) return false;
      var isVid = /^video\//i.test(file.type || "") || /\.(mp4|mov|webm|m4v)$/i.test(file.name || "");
      if (def.kind === "video" && !isVid) {
        showToast("槽位 " + def.short + " 仅支持 MP4/MOV/WebM 视频文件");
        return false;
      }
      if (def.kind === "image" && isVid) {
        showToast("槽位 " + def.short + " 仅支持 JPG/PNG/WebP 图片文件");
        return false;
      }
      stagedFiles[slotKey] = {
        file: file,
        previewUrl: trackObjUrl(file),
        name: file.name || (slotKey + (def.kind === "video" ? ".mp4" : ".jpg")),
        kind: def.kind,
      };
      renderSlotGrid();
      return true;
    }

    function ingestBatchFiles(files) {
      var list = Array.from(files || []).filter(function (f) {
        if (!f || !f.name) return false;
        if (f.name.indexOf(".") === 0) return false;
        return (
          /^image\//i.test(f.type || "") ||
          /^video\//i.test(f.type || "") ||
          /\.(jpg|jpeg|png|webp|mp4|mov|webm|m4v)$/i.test(f.name)
        );
      });
      if (!list.length) {
        showToast("未检测到有效图片或视频文件（支持 JPG/PNG/WebP/MP4/MOV）");
        return;
      }
      var autoMatched = 0;
      var unMatched = 0;
      list.forEach(function (f) {
        var slot = inferSkuSlotFromFilename(f.name, f.type);
        if (slot) {
          if (stageFileToSlot(slot, f)) autoMatched++;
        } else {
          var isVid = /^video\//i.test(f.type || "") || /\.(mp4|mov|webm|m4v)$/i.test(f.name);
          unassignedFiles.push({
            id: "ua-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6),
            file: f,
            previewUrl: trackObjUrl(f),
            name: f.name,
            kind: isVid ? "video" : "image",
          });
          unMatched++;
        }
      });
      renderSlotGrid();
      renderUnassignedTray();
      var sumEl = backdrop.querySelector("#amzssa-sku-drop-summary");
      sumEl.textContent =
        "本次共扫描 " +
        list.length +
        " 个素材：自动精准归槽 " +
        autoMatched +
        " 个" +
        (unMatched ? "，另有 " + unMatched + " 个在下方托盘待手动归槽" : "，已全部自动归位！");
      showToast("已识别 " + list.length + " 个原片（自动归槽 " + autoMatched + " 个）", 3600);
    }

    function renderUnassignedTray() {
      if (!unassignedFiles.length) {
        unassignedWrap.style.display = "none";
        unassignedListEl.innerHTML = "";
        return;
      }
      unassignedWrap.style.display = "block";
      unassignedListEl.innerHTML = "";
      unassignedFiles.forEach(function (uf, idx) {
        var row = document.createElement("div");
        row.className = "amzssa-sku-unassigned-item";
        var optsHtml = AMZSSA_SKU_SLOT_DEFS.filter(function (d) { return d.kind === uf.kind; })
          .map(function (d) { return '<option value="' + d.key + '">' + escSku(d.short) + "</option>"; })
          .join("");
        row.innerHTML =
          (uf.kind === "image"
            ? '<img src="' + escSku(uf.previewUrl) + '" alt="" />'
            : '<span class="amzssa-sku-chip">视频</span>') +
          '<span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="' + escSku(uf.name) + '">' + escSku(uf.name) + "</span>" +
          '<select class="amzssa-sku-picker-angle" style="height:28px;font-size:12px;">' + optsHtml + "</select>" +
          '<button type="button" class="amzssa-action-btn accent" data-assign="1" style="padding:3px 8px;font-size:12px;">归槽</button>' +
          '<button type="button" class="amzssa-action-btn" data-drop="1" style="padding:3px 7px;font-size:12px;">×</button>';
        row.querySelector('[data-assign="1"]').addEventListener("click", function () {
          var targetSlot = row.querySelector("select").value;
          if (stageFileToSlot(targetSlot, uf.file)) {
            unassignedFiles.splice(idx, 1);
            renderUnassignedTray();
          }
        });
        row.querySelector('[data-drop="1"]').addEventListener("click", function () {
          unassignedFiles.splice(idx, 1);
          renderUnassignedTray();
        });
        unassignedListEl.appendChild(row);
      });
    }

    function renderSlotGrid() {
      slotsGrid.innerHTML = "";
      var existingSlots = (editingSkuItem && editingSkuItem.slots) || {};
      var pendingCount = Object.keys(stagedFiles).length;
      var savedCount = Object.keys(existingSlots).length;
      slotCounterEl.textContent = "本次待上传 " + pendingCount + " 个 · 服务器已有 " + savedCount + " 个";

      AMZSSA_SKU_SLOT_DEFS.forEach(function (def) {
        var staged = stagedFiles[def.key] || null;
        var remote = existingSlots[def.key] || null;
        var hasAny = Boolean(staged || remote);
        var card = document.createElement("div");
        card.className =
          "amzssa-sku-slot-card" +
          (def.coreSwatch ? " is-core-swatch" : "") +
          (hasAny ? " has-file" : "") +
          (activePasteSlotKey === def.key ? " is-paste-target" : "");
        card.setAttribute("data-sku-slot", def.key);

        var previewInner = "";
        if (staged) {
          previewInner =
            def.kind === "video"
              ? '<video src="' + escSku(staged.previewUrl) + '" muted playsinline></video>'
              : '<img src="' + escSku(staged.previewUrl) + '" alt="' + escSku(def.short) + '" />';
        } else if (remote && remote.url) {
          var authed = buildAuthedSkuMediaUrl(remote.url);
          previewInner =
            def.kind === "video"
              ? '<video src="' + escSku(authed) + '" muted playsinline preload="metadata"></video>'
              : '<img src="' + escSku(authed) + '" alt="' + escSku(def.short) + '" loading="lazy" />';
        } else {
          previewInner = def.coreSwatch
            ? "点击/拖入/粘贴<br/>07 面料微距平拍"
            : def.kind === "video"
              ? "点击/拖入 MP4/MOV<br/>（上限 600MB）"
              : "点击/拖入/粘贴<br/>JPG / PNG";
        }

        var tagText = staged
          ? "待上传：" + staged.name
          : remote
            ? "已入库 · " + ((Number(remote.bytes) || 0) > 1048576 ? (remote.bytes / 1048576).toFixed(1) + "MB" : Math.max(1, Math.round((remote.bytes || 0) / 1024)) + "KB")
            : def.coreSwatch
              ? "核心必传 · 锁死面料织纹"
              : def.kind === "video"
                ? "原子原片视频"
                : "标准静态槽位";

        card.innerHTML =
          '<div class="amzssa-sku-slot-head"><span>' + escSku(def.short) + "</span>" +
          (hasAny ? '<span style="color:var(--amzssa-craft-ink);font-size:12px;">' + (staged ? "新" : "✓") + "</span>" : "") +
          "</div>" +
          '<div class="amzssa-sku-slot-preview">' +
          previewInner +
          (hasAny ? '<button type="button" class="amzssa-sku-slot-del" title="移除该槽位">×</button>' : "") +
          "</div>" +
          '<div class="amzssa-sku-slot-tag" title="' + escSku(tagText) + '">' + escSku(tagText) + "</div>" +
          '<input type="file" class="amzssa-sku-slot-input" accept="' + (def.kind === "video" ? "video/mp4,video/quicktime,video/webm,.mov,.mp4,.webm" : "image/*") + '" style="display:none" />';

        var fileIn = card.querySelector(".amzssa-sku-slot-input");
        card.addEventListener("mouseenter", function () { activePasteSlotKey = def.key; });
        card.addEventListener("click", function (ev) {
          if (ev.target && ev.target.closest && ev.target.closest(".amzssa-sku-slot-del")) return;
          activePasteSlotKey = def.key;
          fileIn.click();
        });
        card.addEventListener("dragover", function (ev) { ev.preventDefault(); ev.stopPropagation(); });
        card.addEventListener("drop", function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          var f = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
          if (f) stageFileToSlot(def.key, f);
        });
        fileIn.addEventListener("click", function (ev) { ev.stopPropagation(); });
        fileIn.addEventListener("change", function (ev) {
          var f = ev.target && ev.target.files && ev.target.files[0];
          if (f) stageFileToSlot(def.key, f);
          fileIn.value = "";
        });

        var delBtn = card.querySelector(".amzssa-sku-slot-del");
        if (delBtn) {
          delBtn.addEventListener("click", async function (ev) {
            ev.stopPropagation();
            if (stagedFiles[def.key]) {
              delete stagedFiles[def.key];
              renderSlotGrid();
              return;
            }
            if (editingSkuItem && editingSkuItem.sku && remote) {
              try {
                var dr = await apiFetch(
                  "/api/amzssa/sku-master/slot?sku=" + encodeURIComponent(editingSkuItem.sku) + "&slot=" + encodeURIComponent(def.key),
                  { method: "DELETE" }
                );
                var dd = await dr.json();
                if (dr.ok && dd && dd.ok && dd.item) {
                  editingSkuItem = dd.item;
                  renderSlotGrid();
                  refreshBrowseList();
                  showToast("已移除槽位 " + def.short);
                }
              } catch (err) {
                showToast("移除槽位失败：" + String((err && err.message) || err));
              }
            }
          });
        }

        slotsGrid.appendChild(card);
      });
    }

    async function onModalPaste(ev) {
      if (!backdrop.isConnected || activeTab !== "create") return;
      if (isTextEditingElement(ev.target)) return;
      try {
        var res = await extractImageFromClipboardData(ev.clipboardData);
        if (res && res.dataUrl) {
          ev.preventDefault();
          var targetDef = AMZSSA_SKU_SLOT_DEFS.find(function (d) { return d.key === activePasteSlotKey && d.kind === "image"; }) || AMZSSA_SKU_SLOT_DEFS[0];
          var f = dataUrlToFile(res.dataUrl, targetDef.key + "-paste");
          if (f && stageFileToSlot(targetDef.key, f)) {
            showToast("已直接粘贴原图到槽位【" + targetDef.short + "】", 2600);
          }
        }
      } catch (_) {}
    }
    window.addEventListener("paste", onModalPaste);

    var xlsxBtn = backdrop.querySelector("#amzssa-sku-import-xlsx-btn");
    var xlsxFileIn = backdrop.querySelector("#amzssa-sku-xlsx-file");
    var xlsxStatus = backdrop.querySelector("#amzssa-sku-xlsx-status");
    var xlsxWrap = backdrop.querySelector("#amzssa-sku-xlsx-wrap");
    var xlsxListEl = backdrop.querySelector("#amzssa-sku-xlsx-list");
    var xlsxShowSamplesChk = backdrop.querySelector("#amzssa-sku-xlsx-show-samples");
    var xlsxBatchBtn = backdrop.querySelector("#amzssa-sku-xlsx-batch-create");

    function renderExcelRows() {
      var visible = excelRows.filter(function (r) { return showExcelSamples || !r.isSample; });
      if (!excelRows.length) {
        xlsxWrap.style.display = "none";
        return;
      }
      xlsxWrap.style.display = "block";
      xlsxListEl.innerHTML = "";
      visible.forEach(function (row) {
        var el = document.createElement("div");
        el.className = "amzssa-sku-xlsx-row";
        var dimStr = row.l && row.w && row.h ? row.l + "×" + row.w + "×" + row.h + "cm" : "";
        el.innerHTML =
          '<div class="amzssa-sku-xlsx-row-info" title="' + escSku(row.sku + " " + row.name) + '">' +
          "<strong>" + escSku(row.sku) + "</strong>" +
          (row.isSample ? ' <span class="amzssa-sku-chip is-amber">示例</span>' : "") +
          " · " + escSku([row.subCategory, row.colorZh, row.fabricType, dimStr].filter(Boolean).join(" / ")) +
          "</div>" +
          '<button type="button" class="amzssa-action-btn" data-fill-row="1" style="padding:3px 9px;font-size:12px;flex-shrink:0;">带入表单</button>';
        el.querySelector('[data-fill-row="1"]').addEventListener("click", function () {
          fillFormFromData(row, null);
          showToast("已将 Excel 行【" + row.sku + "】五维参数与面料填满下方表单！", 3200);
        });
        xlsxListEl.appendChild(el);
      });
      var nonSampleCount = excelRows.filter(function (r) { return !r.isSample; }).length;
      xlsxBatchBtn.disabled = nonSampleCount === 0;
      xlsxBatchBtn.textContent = nonSampleCount > 0 ? "一键批量建档 " + nonSampleCount + " 条非示例行" : "当前全为示例行（可单行点带入）";
    }

    xlsxShowSamplesChk.addEventListener("change", function () {
      showExcelSamples = Boolean(xlsxShowSamplesChk.checked);
      renderExcelRows();
    });

    xlsxBtn.addEventListener("click", function () { xlsxFileIn.click(); });
    xlsxFileIn.addEventListener("change", async function (ev) {
      var f = ev.target && ev.target.files && ev.target.files[0];
      if (!f) return;
      xlsxStatus.textContent = "正在解析 Excel...";
      try {
        var r = await apiFetch("/api/amzssa/sku-master/import-excel", {
          method: "POST",
          headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
          body: f,
        });
        var data = await r.json();
        if (!r.ok || !data || !data.ok) {
          throw new Error((data && data.error) || "Excel 解析失败");
        }
        excelRows = Array.isArray(data.rows) ? data.rows : [];
        xlsxStatus.textContent = "已识别 " + excelRows.length + " 条 SKU（工作表：" + (data.sheetName || "Sheet1") + "）";
        renderExcelRows();
        showToast("成功解析 Excel 共 " + excelRows.length + " 条 SKU，点「带入表单」即可一键填充！", 3800);
      } catch (err) {
        xlsxStatus.textContent = "解析失败：" + String((err && err.message) || err);
        showToast("Excel 解析失败：" + String((err && err.message) || err), 4500);
      } finally {
        xlsxFileIn.value = "";
      }
    });

    xlsxBatchBtn.addEventListener("click", async function () {
      var targets = excelRows.filter(function (r) { return !r.isSample && r.sku; });
      if (!targets.length) return;
      xlsxBatchBtn.disabled = true;
      var okCnt = 0;
      for (var i = 0; i < targets.length; i++) {
        try {
          var resp = await apiFetch("/api/amzssa/sku-master/save-meta", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(targets[i]),
          });
          if (resp.ok) okCnt++;
        } catch (_) {}
      }
      await refreshBrowseList();
      showToast("已一键批量建档 " + okCnt + " 条 SKU 参数框架（后续随时点编辑补传原片）！", 4600);
      xlsxBatchBtn.disabled = false;
    });

    var folderDrop = backdrop.querySelector("#amzssa-sku-folder-drop");
    var folderIn = backdrop.querySelector("#amzssa-sku-folder-input");
    var filesIn = backdrop.querySelector("#amzssa-sku-files-input");
    backdrop.querySelector("#amzssa-sku-pick-folder").addEventListener("click", function () { folderIn.click(); });
    backdrop.querySelector("#amzssa-sku-pick-files").addEventListener("click", function () { filesIn.click(); });
    folderIn.addEventListener("change", function (ev) {
      if (ev.target && ev.target.files && ev.target.files.length) ingestBatchFiles(ev.target.files);
      folderIn.value = "";
    });
    filesIn.addEventListener("change", function (ev) {
      if (ev.target && ev.target.files && ev.target.files.length) ingestBatchFiles(ev.target.files);
      filesIn.value = "";
    });
    folderDrop.addEventListener("dragover", function (ev) {
      ev.preventDefault();
      folderDrop.classList.add("is-dragover");
    });
    folderDrop.addEventListener("dragleave", function () {
      folderDrop.classList.remove("is-dragover");
    });
    folderDrop.addEventListener("drop", async function (ev) {
      ev.preventDefault();
      folderDrop.classList.remove("is-dragover");
      var files = await collectFilesFromDataTransfer(ev.dataTransfer);
      ingestBatchFiles(files);
    });

    saveBtn.addEventListener("click", async function () {
      var skuRaw = (fSku.value || "").trim();
      if (!skuRaw) {
        showToast("请先填写 SKU 编码（例如 SN-SF01-RUST-3S）", 3500);
        fSku.focus();
        return;
      }
      var subCatVal = (fSubcat.value || "").trim();
      var foundSub = AMZSSA_SKU_SUBCAT_OPTIONS.find(function (c) { return c.label === subCatVal; });
      var metaPayload = {
        sku: skuRaw,
        subCategory: subCatVal,
        category: foundSub ? foundSub.category : undefined,
        name: (fName.value || "").trim(),
        fabricType: (fFabric.value || "").trim(),
        fabricGsm: Number(fGsm.value) || 0,
        colorZh: (fColorZh.value || "").trim(),
        colorEn: (fColorEn.value || "").trim(),
        l: Number(fL.value) || 0,
        w: Number(fW.value) || 0,
        h: Number(fH.value) || 0,
        seatH: Number(fSeatH.value) || 0,
        seatD: Number(fSeatD.value) || 0,
        boxL: Number(fBoxL.value) || 0,
        boxW: Number(fBoxW.value) || 0,
        boxH: Number(fBoxH.value) || 0,
        weightKg: Number(fWeight.value) || 0,
        notes: (fNotes.value || "").trim(),
      };

      saveBtn.disabled = true;
      progressWrap.style.display = "block";
      progressText.textContent = "正在保存 SKU 五维尺寸与面料参数...";
      progressFill.style.width = "8%";

      try {
        var metaResp = await apiFetch("/api/amzssa/sku-master/save-meta", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(metaPayload),
        });
        var metaData = await metaResp.json();
        if (!metaResp.ok || !metaData || !metaData.ok || !metaData.item) {
          throw new Error((metaData && metaData.error) || "保存参数失败");
        }
        var canonicalSku = metaData.item.sku;
        var slotKeys = Object.keys(stagedFiles);
        for (var i = 0; i < slotKeys.length; i++) {
          var sk = slotKeys[i];
          var entry = stagedFiles[sk];
          var pct = Math.round(12 + ((i + 0.2) / Math.max(1, slotKeys.length)) * 84);
          progressText.textContent =
            "正在流式上传原片 " + (i + 1) + " / " + slotKeys.length + "：" + entry.name + "...";
          progressFill.style.width = pct + "%";

          var upUrl =
            "/api/amzssa/sku-master/upload-slot?sku=" +
            encodeURIComponent(canonicalSku) +
            "&slot=" +
            encodeURIComponent(sk) +
            "&filename=" +
            encodeURIComponent(entry.name);
          var upResp = await apiFetch(upUrl, {
            method: "POST",
            headers: { "Content-Type": entry.file.type || "application/octet-stream" },
            body: entry.file,
          });
          var upData = await upResp.json();
          if (!upResp.ok || !upData || !upData.ok) {
            throw new Error("槽位 " + sk + " 上传失败：" + ((upData && upData.error) || ("HTTP " + upResp.status)));
          }
          progressFill.style.width = Math.round(12 + ((i + 1) / Math.max(1, slotKeys.length)) * 88) + "%";
        }

        progressText.textContent = "建档入库完成！SKU【" + canonicalSku + "】已落盘主机 E 盘母库并同步全工作台。";
        progressFill.style.width = "100%";
        stagedFiles = {};
        unassignedFiles = [];
        renderUnassignedTray();
        await refreshBrowseList();
        showToast("SKU【" + canonicalSku + "】已成功建档入库，全公司运营现在可直接一键调取！", 4600);
        setTimeout(function () {
          if (backdrop.isConnected) {
            progressWrap.style.display = "none";
            switchTab("browse");
          }
        }, 550);
      } catch (err) {
        progressText.textContent = "建档失败：" + String((err && err.message) || err);
        showToast("建档失败：" + String((err && err.message) || err), 5200);
      } finally {
        saveBtn.disabled = false;
      }
    });

    function renderBrowseCards() {
      var kw = searchKw.trim().toLowerCase();
      var list = allItems.filter(function (it) {
        if (filterCat !== "all" && it.category !== filterCat) return false;
        if (!kw) return true;
        var hay = [it.sku, it.name, it.subCategory, it.colorZh, it.colorEn, it.fabricType, it.notes].join(" ").toLowerCase();
        return hay.indexOf(kw) >= 0;
      });
      cardGrid.innerHTML = "";
      if (!list.length) {
        cardGrid.innerHTML =
          '<div style="grid-column:1/-1;padding:34px 18px;text-align:center;border-radius:12px;border:1px dashed var(--amzssa-border-strong);color:var(--amzssa-ink-2);font-size:13px;">' +
          (allItems.length
            ? "未找到匹配的 SKU，请调整搜索关键词或品类筛选。"
            : "公司 SKU 原片母库暂为空 —— 点击右上角「+ 新建 SKU 原片入档」，2 分钟完成第一款工厂原片与尺寸建档！") +
          "</div>";
        return;
      }

      list.forEach(function (it) {
        var card = document.createElement("div");
        card.className = "amzssa-sku-card";
        card.setAttribute("data-sku-card", it.sku);
        var coverHtml = it.coverUrl
          ? '<img src="' + escSku(buildAuthedSkuMediaUrl(it.coverUrl)) + '" alt="' + escSku(it.sku) + '" loading="lazy" />'
          : '<span class="amzssa-sku-card-empty">暂未上传实拍图</span>';
        var titleStr = it.name || it.subCategory || it.sku;
        var subStr = [it.subCategory, it.colorZh || it.colorEn, it.fabricType ? it.fabricType + (it.fabricGsm ? " " + it.fabricGsm + "gsm" : "") : ""]
          .filter(Boolean)
          .join(" · ");
        card.innerHTML =
          '<div class="amzssa-sku-card-cover">' +
          coverHtml +
          '  <span class="amzssa-sku-code-tag">' + escSku(it.sku) + "</span>" +
          "</div>" +
          '<div class="amzssa-sku-card-body">' +
          '  <div class="amzssa-sku-card-title" title="' + escSku(titleStr) + '">' + escSku(titleStr) + "</div>" +
          '  <div class="amzssa-sku-card-sub">' + escSku(subStr || "未填写面料与色号") + "</div>" +
          '  <div class="amzssa-sku-meta-chips">' +
          (it.dimSummary ? '<span class="amzssa-sku-chip">展开 ' + escSku(it.dimSummary) + "</span>" : "") +
          (it.boxSummary ? '<span class="amzssa-sku-chip">箱 ' + escSku(it.boxSummary) + "</span>" : "") +
          '    <span class="amzssa-sku-chip is-ok">静态图 ' + (it.staticCount || 0) + "/9</span>" +
          (it.hasSwatch07 ? '<span class="amzssa-sku-chip is-amber">07微距✓</span>' : '<span class="amzssa-sku-chip">缺07微距</span>') +
          (it.fabricHex
            ? '<span class="amzssa-sku-chip is-ok amzssa-tabular"><span class="amzssa-fab-hex-dot" style="background:' + escSku(it.fabricHex) + ';margin-right:4px;"></span>' + escSku(it.fabricHex) + " Lab已锁</span>"
            : "") +
          '    <span class="amzssa-sku-chip">视频 ' + (it.videoCount || 0) + "/3</span>" +
          "  </div>" +
          '  <div class="amzssa-sku-card-actions">' +
          '    <button type="button" class="amzssa-action-btn primary" data-act="pixlock">2K 锁面料换景</button>' +
          '    <button type="button" class="amzssa-action-btn accent" data-act="locksku" title="将此 SKU 的 07 微距卡与 Lab 色值设为当前全工作台自动锁面料">🔒 锁此面料</button>' +
          '    <button type="button" class="amzssa-action-btn" data-act="angles">多角度同景</button>' +
          (isOnCanvas ? '    <button type="button" class="amzssa-action-btn" data-act="canvas">装入当前画布</button>' : "") +
          '    <button type="button" class="amzssa-action-btn" data-act="edit">编辑 / 补传</button>' +
          '    <button type="button" class="amzssa-action-btn" data-act="del" style="color:var(--amzssa-text-danger);">删除</button>' +
          "  </div>" +
          "</div>";

        card.querySelector('[data-act="pixlock"]').addEventListener("click", async function () {
          try {
            var full = await fetchSkuMasterItem(it.sku);
            setActiveFabricSkuInfo(full);
            var dimSpec = buildSkuDimSpec(full);
            if (dimSpec) saveActiveDimSpec(dimSpec);
            var slot = pickDefaultSkuImageSlot(full, "01_front");
            var dUrl = slot ? await fetchSkuSlotAsDataUrl(full.sku, slot) : "";
            cleanup();
            openPixelLockSceneModal(dUrl, { initialSku: full.sku });
          } catch (err) {
            showToast("载入失败：" + String((err && err.message) || err));
          }
        });

        var lockSkuBtn = card.querySelector('[data-act="locksku"]');
        if (lockSkuBtn) {
          lockSkuBtn.addEventListener("click", function () {
            setActiveFabricSkuInfo(it);
            showToast("🔒 已锁定【" + it.sku + "】" + (it.fabricHex ? "（" + it.fabricHex + "）" : "") + "：接下来画布、快速生图与多角度将自动挂载其微距织纹与 Lab 锁色！", 4800);
          });
        }

        card.querySelector('[data-act="angles"]').addEventListener("click", function () {
          cleanup();
          openMultiAngleAndComboModal("angles", { initialSku: it.sku });
        });

        var canvasBtn = card.querySelector('[data-act="canvas"]');
        if (canvasBtn) {
          canvasBtn.addEventListener("click", async function () {
            canvasBtn.disabled = true;
            try {
              await applySkuMasterToActiveCanvas(it.sku, "01_front");
              cleanup();
            } catch (err) {
              showToast("装入画布失败：" + String((err && err.message) || err));
              canvasBtn.disabled = false;
            }
          });
        }

        card.querySelector('[data-act="edit"]').addEventListener("click", async function () {
          try {
            var full = await fetchSkuMasterItem(it.sku);
            stagedFiles = {};
            unassignedFiles = [];
            renderUnassignedTray();
            fillFormFromData(full, full);
            switchTab("create");
          } catch (err) {
            showToast("加载 SKU 详情失败：" + String((err && err.message) || err));
          }
        });

        card.querySelector('[data-act="del"]').addEventListener("click", async function () {
          if (!window.confirm("确认彻底删除 SKU【" + it.sku + "】及其已上传的实拍原片与视频？此操作不可撤销。")) return;
          try {
            var dr = await apiFetch("/api/amzssa/sku-master/item?sku=" + encodeURIComponent(it.sku), { method: "DELETE" });
            var dd = await dr.json();
            if (!dr.ok || !dd || !dd.ok) throw new Error((dd && dd.error) || "删除失败");
            await refreshBrowseList();
            showToast("已删除 SKU 档案【" + it.sku + "】");
          } catch (err) {
            showToast("删除失败：" + String((err && err.message) || err));
          }
        });

        cardGrid.appendChild(card);
      });
    }

    async function refreshBrowseList() {
      allItems = await fetchSkuMasterList(true);
      renderBrowseCards();
    }

    searchIn.addEventListener("input", function () {
      searchKw = searchIn.value || "";
      renderBrowseCards();
    });
    backdrop.querySelectorAll("#amzssa-sku-filters [data-cat]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        filterCat = btn.getAttribute("data-cat") || "all";
        backdrop.querySelectorAll("#amzssa-sku-filters [data-cat]").forEach(function (b) {
          b.classList.toggle("active", b.getAttribute("data-cat") === filterCat);
        });
        renderBrowseCards();
      });
    });

    // v5.49: Wire 30-second Quick Fabric Lock Card inside Browse tab
    var qfabMainUrl = "";
    var qfabSwUrl = "";
    var qfabSkuIn = backdrop.querySelector("#amzssa-qfab-sku");
    var qfabColorIn = backdrop.querySelector("#amzssa-qfab-color");
    var qfabFabSel = backdrop.querySelector("#amzssa-qfab-fabric");
    var qfabPickMain = backdrop.querySelector("#amzssa-qfab-pick-main");
    var qfabPickSw = backdrop.querySelector("#amzssa-qfab-pick-sw");
    var qfabFileMain = backdrop.querySelector("#amzssa-qfab-file-main");
    var qfabFileSw = backdrop.querySelector("#amzssa-qfab-file-sw");
    var qfabSaveBtn = backdrop.querySelector("#amzssa-qfab-save");
    var qfabStatus = backdrop.querySelector("#amzssa-qfab-status");
    var qfabClearPill = backdrop.querySelector("#amzssa-qfab-card .amzssa-fab-pill-clear");
    if (qfabClearPill) {
      qfabClearPill.addEventListener("click", function () {
        clearActiveFabricSkuInfo();
        showToast("已解除当前全局面料锁", 2400);
      });
    }
    syncActiveFabricLockBars();
    if (qfabPickMain && qfabFileMain) {
      qfabPickMain.addEventListener("click", function () { qfabFileMain.click(); });
      qfabFileMain.addEventListener("change", async function (ev) {
        var f = ev.target.files && ev.target.files[0];
        if (!f) return;
        qfabMainUrl = await fileToDataUrl(f);
        qfabPickMain.textContent = "✅ 主图已选";
        if (qfabStatus) {
          qfabStatus.style.display = "block";
          qfabStatus.textContent = "已选主图：" + f.name + (qfabSwUrl ? " · 已选07微距面料图" : "（建议再选右侧 15cm 微距面料图效果更佳）");
        }
      });
    }
    if (qfabPickSw && qfabFileSw) {
      qfabPickSw.addEventListener("click", function () { qfabFileSw.click(); });
      qfabFileSw.addEventListener("change", async function (ev) {
        var f = ev.target.files && ev.target.files[0];
        if (!f) return;
        qfabSwUrl = await fileToDataUrl(f);
        qfabPickSw.textContent = "✅ 07微距已选";
        if (qfabStatus) {
          qfabStatus.style.display = "block";
          qfabStatus.textContent = (qfabMainUrl ? "已选主图 · " : "") + "已选 07 微距面料图：" + f.name;
        }
      });
    }
    if (qfabSaveBtn) {
      qfabSaveBtn.addEventListener("click", async function () {
        var skuCode = (qfabSkuIn && qfabSkuIn.value || "").trim();
        if (!skuCode) {
          showToast("请先输入 SKU 编码（如 AMZ-DEMO-001-OAT）", 3200);
          if (qfabSkuIn) qfabSkuIn.focus();
          return;
        }
        if (!qfabMainUrl && !qfabSwUrl) {
          showToast("请至少上传 ① 主图 或 ② 15cm 微距面料图", 3400);
          return;
        }
        qfabSaveBtn.disabled = true;
        qfabSaveBtn.textContent = "⏳ 提取 Lab 色值中...";
        try {
          var mainPrep = qfabMainUrl ? await ensureDataUrlImage(qfabMainUrl, 2200, 0.94) : "";
          var swPrep = qfabSwUrl ? await ensureDataUrlImage(qfabSwUrl, 1600, 0.96) : "";
          var r = await apiFetch("/api/amzssa/sku-master/quick-fabric-lock", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              sku: skuCode,
              colorZh: (qfabColorIn && qfabColorIn.value || "").trim(),
              fabricType: (qfabFabSel && qfabFabSel.value || "").trim(),
              mainImage: mainPrep,
              swatchImage: swPrep,
            }),
          });
          var data = await r.json().catch(function () { return {}; });
          if (!r.ok || !data || !data.ok || !data.item) {
            throw new Error((data && data.error) || ("HTTP " + r.status));
          }
          setActiveFabricSkuInfo(data.item);
          qfabMainUrl = "";
          qfabSwUrl = "";
          if (qfabSkuIn) qfabSkuIn.value = "";
          if (qfabColorIn) qfabColorIn.value = "";
          if (qfabPickMain) qfabPickMain.textContent = "① 传主图（必选）";
          if (qfabPickSw) qfabPickSw.textContent = "② 传 15cm 微距面料图（强推）";
          if (qfabStatus) {
            qfabStatus.style.display = "block";
            qfabStatus.textContent =
              "✅ 已入库并激活全局锁面料：【" +
              data.item.sku +
              "】" +
              (data.item.fabricHex ? " · 色值 " + data.item.fabricHex + " (" + data.item.fabricLabSummary + ")" : "");
          }
          await refreshBrowseList();
          AMZSSASfx.chime();
          showToast("🔒 SKU【" + data.item.sku + "】面料指纹已锁死入库，全公司现在可直接共用！", 4800);
        } catch (err) {
          showToast("极速锁面料建档失败：" + String((err && err.message) || err), 4800);
        } finally {
          qfabSaveBtn.disabled = false;
          qfabSaveBtn.textContent = "🔒 30秒锁面料入库";
        }
      });
    }

    renderSlotGrid();
    refreshBrowseList();
    if (o.editSku) {
      fetchSkuMasterItem(o.editSku)
        .then(function (full) {
          if (!backdrop.isConnected) return;
          fillFormFromData(full, full);
          switchTab("create");
        })
        .catch(function () {});
    }
  }

  window.__AMZSSA_OPEN_SKU_MASTER__ = openSkuMasterModal;

  function openArchiveModal() {
    closeActiveModals();
    var selectedDataUrl = "";
    var selectedKind = "image";
    var detected = detectPageMediaCandidates();
    var archiveRootLabel =
      (lastStatusCache && lastStatusCache.archiveDir) ||
      "./data/visual-archive";
    var savedSku = localStorage.getItem(LAST_SKU_KEY) || "SN-SOFA-001";

    var backdrop = document.createElement("div");
    backdrop.className = "amzssa-modal-backdrop";
    backdrop.id = "amzssa-active-modal";

    var detectedHtml = detected.length
      ? '<div style="margin-bottom:12px;">' +
        '  <div style="font-size:12px;font-weight:600;opacity:.8;margin-bottom:6px;">当前页面已识别的生成成品（点选即可归档）：</div>' +
        '  <div class="amzssa-detected-strip" id="amzssa-det-strip"></div>' +
        "</div>"
      : "";

    backdrop.innerHTML =
      '<div class="amzssa-modal-card">' +
      '  <div class="amzssa-modal-header">' +
      '    <div class="amzssa-modal-title">📦 一键归档至卖家互助团共享视觉素材库</div>' +
      '    <button type="button" class="amzssa-close-btn" id="amzssa-m-close">×</button>' +
      "  </div>" +
      '  <div style="font-size:12px;opacity:.72;margin-bottom:12px;">当前落盘目录：<code>' +
      archiveRootLabel +
      "</code>（后续上 NAS 时主机改一行路径即无缝切换）</div>" +
      detectedHtml +
      '  <div class="amzssa-dropzone" id="amzssa-arc-drop">' +
      '    <div style="font-weight:600;font-size:13px;">点下方直接粘贴图片/链接，或选电脑本地成品图/视频</div>' +
      '    <div id="amzssa-arc-paste-host" style="width:100%;max-width:480px;margin:8px auto 4px;"></div>' +
      '    <button type="button" class="amzssa-inline-pick-btn" id="amzssa-arc-pick">📁 选择本地图片 / 视频</button>' +
      '    <input type="file" id="amzssa-arc-file" accept="image/*,video/mp4,video/webm" style="display:none" />' +
      '    <img id="amzssa-arc-img-preview" class="amzssa-preview-media" style="display:none" />' +
      '    <video id="amzssa-arc-vid-preview" class="amzssa-preview-media" controls style="display:none"></video>' +
      "  </div>" +
      '  <div class="amzssa-form-grid">' +
      '    <div class="amzssa-field">' +
      "      <label>产品 SKU 编号（自动建目录）</label>" +
      '      <input id="amzssa-arc-sku" class="amzssa-input" value="' + savedSku.replace(/"/g, "") + '" placeholder="例如：SN-SOFA-001" />' +
      "    </div>" +
      '    <div class="amzssa-field">' +
      "      <label>销售平台</label>" +
      '      <select id="amzssa-arc-platform" class="amzssa-select">' +
      '        <option value="Amazon">Amazon（亚马逊美国站）</option>' +
      '        <option value="Wayfair">Wayfair（唯居汇）</option>' +
      '        <option value="Walmart">Walmart（沃尔玛）</option>' +
      '        <option value="DTC独立站">DTC 品牌独立站</option>' +
      '        <option value="Temu">Temu</option>' +
      '        <option value="社媒矩阵">社媒矩阵（FB/IG/YT/TT）</option>' +
      "      </select>" +
      "    </div>" +
      '    <div class="amzssa-field">' +
      "      <label>图位 / 素材类型</label>" +
      '      <select id="amzssa-arc-slot" class="amzssa-select">' +
      '        <option value="01_白底主图">01 · 白底主图（合规）</option>' +
      '        <option value="02_客厅场景图">02 · 美式客厅/卧室场景图</option>' +
      '        <option value="03_结构卖点图">03 · 产品包装箱/海绵剖面卖点图</option>' +
      '        <option value="04_细节尺寸图">04 · 面料微距/尺寸底图</option>' +
      '        <option value="05_动态视频">05 · Flow 开箱/氛围动态视频</option>' +
      "      </select>" +
      "    </div>" +
      '    <div class="amzssa-field">' +
      "      <label>备注 / 提示词摘要（可选，写入索引）</label>" +
      '      <input id="amzssa-arc-note" class="amzssa-input" placeholder="例如：灯芯绒米色3座-落地窗主图" />' +
      "    </div>" +
      "  </div>" +
      '  <div class="amzssa-action-row">' +
      '    <button type="button" class="amzssa-action-btn primary" id="amzssa-arc-save">确认归档到主机共享库</button>' +
      "  </div>" +
      '  <div id="amzssa-arc-recent" class="amzssa-result-box" style="display:none;margin-top:12px;"></div>' +
      "</div>";

    document.body.appendChild(backdrop);

    var imgPrev = backdrop.querySelector("#amzssa-arc-img-preview");
    var vidPrev = backdrop.querySelector("#amzssa-arc-vid-preview");
    var fileInput = backdrop.querySelector("#amzssa-arc-file");
    var saveBtn = backdrop.querySelector("#amzssa-arc-save");
    var recentBox = backdrop.querySelector("#amzssa-arc-recent");

    function showMediaPreview(dataUrl, kind) {
      selectedDataUrl = dataUrl;
      selectedKind = kind;
      if (kind === "video") {
        imgPrev.style.display = "none";
        vidPrev.src = dataUrl;
        vidPrev.style.display = "block";
        backdrop.querySelector("#amzssa-arc-slot").value = "05_动态视频";
      } else {
        vidPrev.style.display = "none";
        imgPrev.src = dataUrl;
        imgPrev.style.display = "block";
      }
    }

    var strip = backdrop.querySelector("#amzssa-det-strip");
    if (strip && detected.length) {
      detected.forEach(function (item, idx) {
        var el = document.createElement(item.kind === "video" ? "video" : "img");
        el.className = "amzssa-detected-thumb" + (idx === 0 ? " active" : "");
        el.src = item.src;
        el.title = item.label;
        if (item.kind === "video") el.muted = true;
        el.addEventListener("click", async function () {
          strip.querySelectorAll(".amzssa-detected-thumb").forEach(function (n) {
            n.classList.remove("active");
          });
          el.classList.add("active");
          try {
            var dUrl = await urlToDataUrl(item.src);
            showMediaPreview(dUrl, item.kind);
          } catch (e) {
            showToast("读取当前画面失败：" + e.message);
          }
        });
        strip.appendChild(el);
      });
      // Auto-select the first detected item
      urlToDataUrl(detected[0].src)
        .then(function (dUrl) {
          showMediaPreview(dUrl, detected[0].kind);
        })
        .catch(function () {});
    }

    var arcPasteHost = backdrop.querySelector("#amzssa-arc-paste-host");
    if (arcPasteHost) {
      arcPasteHost.appendChild(createPasteBarElement({
        compact: true,
        placeholder: "📋 免下载：点此 Ctrl+V 或右键粘贴成品图/图片链接",
        onImage: function (dUrl) { showMediaPreview(dUrl, "image"); },
      }));
    }
    backdrop.querySelector("#amzssa-arc-pick").addEventListener("click", function (e) {
      e.stopPropagation();
      fileInput.click();
    });
    backdrop.querySelector("#amzssa-arc-drop").addEventListener("click", function (e) {
      if (e.target && e.target.closest && e.target.closest(".amzssa-paste-bar, button, input")) return;
      fileInput.click();
    });
    fileInput.addEventListener("change", async function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      var kind = f.type && f.type.indexOf("video/") === 0 ? "video" : "image";
      showMediaPreview(await fileToDataUrl(f), kind);
    });

    async function onPaste(e) {
      if (!document.getElementById("amzssa-active-modal")) {
        window.removeEventListener("paste", onPaste);
        return;
      }
      if (e.target && e.target.closest && e.target.closest(".amzssa-paste-bar")) return;
      if (isTextEditingElement(e.target)) return;
      try {
        var res = await extractImageFromClipboardData(e.clipboardData);
        if (res && res.dataUrl) {
          e.preventDefault();
          showMediaPreview(res.dataUrl, "image");
          showToast("✅ 已免下载粘贴成品图！", 3000);
        }
      } catch (err) {
        showToast("粘贴图片失败：" + (err && err.message ? err.message : String(err)), 4500);
      }
    }
    window.addEventListener("paste", onPaste);

    backdrop.querySelector("#amzssa-m-close").addEventListener("click", function () {
      window.removeEventListener("paste", onPaste);
      backdrop.remove();
    });
    backdrop.addEventListener("click", function (e) {
      if (e.target === backdrop) {
        window.removeEventListener("paste", onPaste);
        backdrop.remove();
      }
    });

    async function loadRecent() {
      try {
        var r = await apiFetch("/api/amzssa/archive/recent", { method: "GET" });
        if (!r.ok) return;
        var data = await r.json();
        if (data && Array.isArray(data.items) && data.items.length) {
          recentBox.style.display = "block";
          recentBox.textContent =
            "最近归档记录（主机共享库）：\n" +
            data.items
              .slice(0, 5)
              .map(function (it) {
                return "• [" + it.sku + " / " + it.platform + "] " + it.fileName + " (" + Math.round((it.bytes || 0) / 1024) + " KB)";
              })
              .join("\n");
        }
      } catch {}
    }
    loadRecent();

    saveBtn.addEventListener("click", async function () {
      if (!selectedDataUrl) {
        showToast("请先点选上方生成的图片/视频，或上传/粘贴需要归档的成品");
        return;
      }
      var sku = (backdrop.querySelector("#amzssa-arc-sku").value || "").trim() || "AMZSSA-DRAFT";
      var platform = backdrop.querySelector("#amzssa-arc-platform").value;
      var slot = backdrop.querySelector("#amzssa-arc-slot").value;
      var note = (backdrop.querySelector("#amzssa-arc-note").value || "").trim();
      localStorage.setItem(LAST_SKU_KEY, sku);

      saveBtn.disabled = true;
      saveBtn.textContent = "正在写入主机共享库...";
      try {
        var r = await apiFetch("/api/amzssa/archive", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            dataUrl: selectedDataUrl,
            sku: sku,
            platform: platform,
            slot: slot,
            prompt: note,
            model: selectedKind === "video" ? "amzssa-flow-video" : "amzssa-amzssa-image",
          }),
        });
        var data = await r.json();
        if (!r.ok || !data.ok) {
          throw new Error((data && data.error) || "HTTP " + r.status);
        }
        showToast("✅ 已归档至共享库：" + data.record.relativePath, 5500);
        await loadRecent();
      } catch (err) {
        showToast("归档失败：" + translateErrorMessage(err && err.message ? err.message : String(err)), 5500);
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = "确认归档到主机共享库";
      }
    });
  }

  function closeActiveModals() {
    var existing = document.getElementById("amzssa-active-modal");
    if (existing) existing.remove();
  }

  // =========================================================================
  // 4B. 画布节点内嵌「真·傻瓜式一键上传 / 一键生成」+ 顶部「🚀 一键生成全部套图」（v5.4）
  // =========================================================================
  async function uploadFileIntoCanvasNode(nodeId, file) {
    var ctrl = window.__AMZSSA_ACTIVE_CANVAS__;
    if (!ctrl || typeof window.__AMZSSA_SAVE_IMAGE_ASSET__ !== "function") {
      showToast("画布控制器未就绪，请按 Ctrl+F5 刷新一次");
      return;
    }
    try {
      var savedMeta = await window.__AMZSSA_SAVE_IMAGE_ASSET__(file);
      ctrl.setNodes(function (prev) {
        return prev.map(function (n) {
          if (n.id !== nodeId) return n;
          return Object.assign({}, n, {
            metadata: Object.assign({}, n.metadata, savedMeta),
          });
        });
      });
      if (ctrl.clearSelection) {
        ctrl.clearSelection();
        setTimeout(function () { if (ctrl.clearSelection) ctrl.clearSelection(); }, 80);
      }
      showToast("✅ 原图已直接装入节点框！现在点右侧「⚡ 一键生成」或顶部「🚀 一键生成全部套图」即可出图。", 4800);
    } catch (err) {
      showToast("图片载入失败：" + (err && err.message ? err.message : String(err)));
    }
  }

  function addCanvasRoleImageNode(role, title, extraMeta) {
    var ctrl = window.__AMZSSA_ACTIVE_CANVAS__;
    if (!ctrl || typeof ctrl.setNodes !== "function" || typeof ctrl.setConnections !== "function") {
      showToast("画布控制器未就绪，请按 Ctrl+F5 刷新一次");
      return null;
    }
    var nodes = ctrl.getNodes() || [];
    var conns = ctrl.getConnections() || [];
    var incomingMap = {};
    conns.forEach(function (c) { incomingMap[c.toNodeId] = true; });

    var sourceImgs = nodes.filter(function (n) { return n.type === "image" && !incomingMap[n.id]; });
    var baseX = sourceImgs.length ? Math.min.apply(null, sourceImgs.map(function (n) { return (n.position && n.position.x) || 40; })) : 40;

    // Auto-connect to downstream output image nodes (prefer non-white-bg image nodes when adding a room scene)
    var targets = nodes.filter(function (n) { return n.type === "image" && incomingMap[n.id]; });
    if (role === "comp-scene" && targets.length > 1) {
      var nonWhiteBg = targets.filter(function (n) { return !/纯白底|白底主图/.test(String(n.title || "")); });
      if (nonWhiteBg.length) targets = nonWhiteBg;
    }
    if (!targets.length) {
      var nonSelf = nodes.filter(function (n) { return n.type === "image"; });
      if (nonSelf.length) targets = [nonSelf[nonSelf.length - 1]];
    }

    var newX = baseX;
    var newY = 40;
    var isPropRole = String(role || "").indexOf("prop:") === 0;
    if (isPropRole) {
      var propNodes = sourceImgs.filter(function (n) {
        var r = String((n.metadata && n.metadata.amzssaRole) || "");
        return r.indexOf("prop:") === 0 || /替换软装/.test(String(n.title || ""));
      });
      var propIdx = propNodes.length;
      var propCol = Math.floor(propIdx / 3);
      var propRow = propIdx % 3;
      newX = baseX + 380 + propCol * 350;
      newY = 20 + propRow * 240;
    } else {
      var col0Nodes = nodes.filter(function (n) {
        return Math.abs(((n.position && n.position.x) || 0) - baseX) < 180;
      });
      var maxBottom = col0Nodes.length
        ? Math.max.apply(null, col0Nodes.map(function (n) {
            var h = n.height || (n.type === "text" ? 270 : 210);
            return ((n.position && n.position.y) || 20) + h;
          }))
        : 20;
      newX = baseX;
      newY = maxBottom + 36;
    }

    var newId = "amzssa-ref-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6);
    var newNode = {
      id: newId,
      type: "image",
      title: title,
      position: { x: newX, y: newY },
      width: 310,
      height: 205,
      metadata: Object.assign({
        content: "",
        status: "idle",
        amzssaRole: role,
      }, extraMeta || {}),
    };

    var minOutX = newX + 410;
    var targetIdMap = {};
    targets.forEach(function (t) { targetIdMap[t.id] = true; });
    ctrl.setNodes(function (prev) {
      return prev
        .map(function (n) {
          if (targetIdMap[n.id] && n.position && n.position.x < minOutX) {
            return Object.assign({}, n, { position: { x: minOutX, y: n.position.y } });
          }
          return n;
        })
        .concat([newNode]);
    });
    if (targets.length) {
      var newConns = targets.map(function (t, idx) {
        return { id: "c-" + newId + "-" + idx, fromNodeId: newId, toNodeId: t.id };
      });
      ctrl.setConnections(function (prev) { return prev.concat(newConns); });
    }
    if (ctrl.clearSelection) ctrl.clearSelection();
    setTimeout(syncCanvasFoolproofButtons, 120);
    showToast("✅ 已新建并自动连线【" + title + "】卡片，拖入图片即可精准生效！", 4800);
    return newId;
  }

  async function applySceneToActiveCanvas(dataUrl, label) {
    var ctrl = window.__AMZSSA_ACTIVE_CANVAS__;
    if (!ctrl || typeof ctrl.getNodes !== "function") {
      showToast("画布控制器未就绪，请按 Ctrl+F5 刷新一次");
      return null;
    }
    var nodes = ctrl.getNodes() || [];
    var conns = ctrl.getConnections() || [];
    var incomingMap = {};
    conns.forEach(function (c) { incomingMap[c.toNodeId] = true; });

    // Reuse existing scene card on canvas (e.g., vc-custom-scene or s4-scene-img or previous comp-scene card), excluding vc-ref-* video frames
    var existingScene = nodes.find(function (n) {
      if (!n || n.type !== "image" || incomingMap[n.id]) return false;
      if (String(n.id || "").indexOf("vc-ref-") === 0) return false;
      return (
        n.id === "vc-custom-scene" ||
        n.id === "s4-scene-img" ||
        (n.metadata && n.metadata.amzssaRole === "comp-scene")
      );
    });

    var sceneNodeId = existingScene ? existingScene.id : null;
    var niceTitle = "🏠 指定目标场景：" + (label || "适配房间参考图");
    if (!sceneNodeId) {
      sceneNodeId = addCanvasRoleImageNode("comp-scene", niceTitle);
    } else {
      // Ensure title reflects new scene and connections reach all non-white-bg downstream image generation nodes
      ctrl.setNodes(function (prev) {
        return prev.map(function (n) {
          if (n.id !== sceneNodeId) return n;
          return Object.assign({}, n, {
            title: niceTitle,
            metadata: Object.assign({}, n.metadata, { amzssaRole: "comp-scene" }),
          });
        });
      });
      var targets = nodes.filter(function (n) { return n.type === "image" && incomingMap[n.id]; });
      if (targets.length > 1) {
        var nonWb = targets.filter(function (n) { return !/纯白底|白底主图/.test(String(n.title || "")); });
        if (nonWb.length) targets = nonWb;
      }
      var existingEdgeSet = {};
      conns.forEach(function (c) {
        if (c.fromNodeId === sceneNodeId) existingEdgeSet[c.toNodeId] = true;
      });
      var missingEdges = targets
        .filter(function (t) { return !existingEdgeSet[t.id]; })
        .map(function (t, idx) {
          return { id: "c-sc-" + Date.now().toString(36) + "-" + idx, fromNodeId: sceneNodeId, toNodeId: t.id };
        });
      if (missingEdges.length) {
        ctrl.setConnections(function (prev) { return prev.concat(missingEdges); });
      }
    }

    if (sceneNodeId && dataUrl) {
      var f = dataUrlToFile(dataUrl, "amzssa-target-scene");
      if (f) {
        await uploadFileIntoCanvasNode(sceneNodeId, f);
        showToast("✅ 已将【" + (label || "目标场景参考图") + "】接入当前画布并自动连线！点右侧各分镜「🔄 重新生成」即可按新场景出图出视频。", 5800);
      }
    }
    return sceneNodeId;
  }

  function openCanvasAddSceneModal() {
    closeActiveModals();
    var backdrop = document.createElement("div");
    backdrop.className = "amzssa-modal-backdrop";
    backdrop.id = "amzssa-active-modal";

    backdrop.innerHTML =
      '<div class="amzssa-modal-card">' +
      '  <div class="amzssa-modal-header">' +
      '    <div class="amzssa-modal-title">🏠 指定适配我产品的目标场景参考图（替换画布分镜背景）</div>' +
      '    <button type="button" class="amzssa-close-btn" id="amzssa-m-close">×</button>' +
      "  </div>" +
      '  <div style="font-size:12.5px;opacity:.8;line-height:1.6;margin-bottom:12px;">' +
      "    不想用原爆款视频里的旧场景？在这里直接粘贴/上传一张适配你产品的房间实拍图，或一键点选下方高转化独立站场景，系统会自动连线到画布内全部首帧生图卡（自动避开纯白底主图卡），重新生成即 100% 切换为新场景！" +
      "  </div>" +
      '  <div class="amzssa-dropzone active-paste" id="amzssa-cscene-drop">' +
      '    <span class="amzssa-drop-badge" style="background:rgba(16,185,129,.2);color:var(--amzssa-text-emerald);">自定义目标场景参考图（免下载直接粘贴）</span>' +
      '    <div style="font-weight:600;font-size:12.5px;">复制任意理想客厅/卧室图片后按 Ctrl+V，或点击下方选本地文件</div>' +
      '    <div id="amzssa-cscene-paste-host" style="width:100%;max-width:500px;margin:8px auto 4px;"></div>' +
      '    <button type="button" class="amzssa-inline-pick-btn" id="amzssa-cscene-pick">📁 从电脑选择场景图</button>' +
      '    <input type="file" id="amzssa-cscene-file" accept="image/*" style="display:none" />' +
      "  </div>" +
      '  <div style="font-size:12px;font-weight:700;margin-bottom:6px;">🏛️ 或直接点选卖家互助团内置 9 大顶流独立站高转化场景：</div>' +
      '  <div class="amzssa-scene-preset-strip" id="amzssa-cscene-presets" style="margin-bottom:12px;"></div>' +
      '  <div class="amzssa-action-row">' +
      '    <button type="button" class="amzssa-action-btn" id="amzssa-cscene-empty">仅新建空白场景卡（稍后拖图）</button>' +
      "  </div>" +
      "</div>";

    document.body.appendChild(backdrop);

    function cleanup() {
      window.removeEventListener("paste", onPasteSceneModal);
      backdrop.remove();
    }
    backdrop.querySelector("#amzssa-m-close").addEventListener("click", cleanup);
    backdrop.addEventListener("click", function (e) { if (e.target === backdrop) cleanup(); });

    async function handleChosenScene(dUrl, label) {
      cleanup();
      await applySceneToActiveCanvas(dUrl, label);
    }

    var pasteHost = backdrop.querySelector("#amzssa-cscene-paste-host");
    if (pasteHost) {
      pasteHost.appendChild(createPasteBarElement({
        compact: true,
        placeholder: "📋 免下载：点此 Ctrl+V 或右键粘贴目标场景图/图片链接",
        onImage: function (dUrl, name) { handleChosenScene(dUrl, name || "自定义场景图"); },
      }));
    }
    var fileIn = backdrop.querySelector("#amzssa-cscene-file");
    backdrop.querySelector("#amzssa-cscene-pick").addEventListener("click", function (e) {
      e.stopPropagation();
      fileIn.click();
    });
    backdrop.querySelector("#amzssa-cscene-drop").addEventListener("click", function (e) {
      if (e.target && e.target.closest && e.target.closest(".amzssa-paste-bar, button, input")) return;
      fileIn.click();
    });
    backdrop.querySelector("#amzssa-cscene-drop").addEventListener("dragover", function (e) { e.preventDefault(); });
    backdrop.querySelector("#amzssa-cscene-drop").addEventListener("drop", async function (e) {
      e.preventDefault();
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f && f.type && f.type.indexOf("image/") === 0) {
        await handleChosenScene(await fileToDataUrl(f), f.name);
      }
    });
    fileIn.addEventListener("change", async function (e) {
      var f = e.target.files && e.target.files[0];
      if (f) await handleChosenScene(await fileToDataUrl(f), f.name);
      fileIn.value = "";
    });

    var presetsEl = backdrop.querySelector("#amzssa-cscene-presets");
    AMZSSA_SCENE_QUICK_PRESETS.forEach(function (preset) {
      var chip = document.createElement("button");
      chip.type = "button";
      chip.className = "amzssa-scene-preset-chip";
      chip.setAttribute("data-preset-id", preset.id);
      chip.innerHTML =
        '<img src="' + preset.thumb + '" alt="' + preset.title.replace(/"/g, "&quot;") + '" />' +
        "<span>" + preset.title.replace(/</g, "&lt;") + "</span>";
      chip.addEventListener("click", async function () {
        try {
          var rawD = await urlToDataUrl(preset.thumb);
          var compD = await compressImageDataUrl(rawD, 1280, 0.86);
          await handleChosenScene(compD, preset.title);
        } catch (err) {
          showToast("加载场景图失败：" + (err && err.message ? err.message : String(err)));
        }
      });
      presetsEl.appendChild(chip);
    });

    backdrop.querySelector("#amzssa-cscene-empty").addEventListener("click", function () {
      cleanup();
      applySceneToActiveCanvas("", "适配房间参考图");
    });

    async function onPasteSceneModal(e) {
      if (!document.getElementById("amzssa-active-modal")) {
        window.removeEventListener("paste", onPasteSceneModal);
        return;
      }
      if (e.target && e.target.closest && e.target.closest(".amzssa-paste-bar")) return;
      if (isTextEditingElement(e.target)) return;
      try {
        var res = await extractImageFromClipboardData(e.clipboardData);
        if (res && res.dataUrl) {
          e.preventDefault();
          await handleChosenScene(res.dataUrl, res.sourceName || "粘贴的场景图");
        }
      } catch (err) {
        showToast("粘贴图片失败：" + (err && err.message ? err.message : String(err)), 4500);
      }
    }
    window.addEventListener("paste", onPasteSceneModal);
  }

  function openCanvasAddPropModal() {
    closeActiveModals();
    var backdrop = document.createElement("div");
    backdrop.className = "amzssa-modal-backdrop";
    backdrop.id = "amzssa-active-modal";

    var btnsHtml = AMZSSA_PROP_PRESETS.filter(function (p) { return p.key !== "custom"; })
      .map(function (p) {
        return (
          '<button type="button" class="amzssa-action-btn amzssa-prop-pick-btn" data-zh="' +
          p.zh +
          '" data-en="' +
          p.en +
          '">🖼️ 换' +
          p.zh +
          "</button>"
        );
      })
      .join("");

    var placeOptsHtml = AMZSSA_PROP_PLACEMENTS.map(function (pl) {
      return '<option value="' + pl.key + '">' + pl.labelZh + "</option>";
    }).join("");

    backdrop.innerHTML =
      '<div class="amzssa-modal-card" style="max-width:560px;">' +
      '  <div class="amzssa-modal-header">' +
      '    <div class="amzssa-modal-title">🖼️ 添加替换软装 / 配饰参考图卡片（支持锁死摆放位置）</div>' +
      '    <button type="button" class="amzssa-close-btn" id="amzssa-m-close">×</button>' +
      "  </div>" +
      '  <div style="font-size:12.5px;opacity:.8;line-height:1.6;margin-bottom:12px;">' +
      "    单次最多支持同时连接 <b>14 张参考图</b>！每件软装均默认开启<b>单件防重复与防上天花板锁</b>；如需精准指定摆在哪里（例如仅挂在沙发背后主墙、或只放左侧边几），先选下方摆位再添加卡片，后续也可随时点卡片上的 <b>📍 摆位</b> 修改！" +
      "  </div>" +
      '  <div class="amzssa-field" style="margin-bottom:12px;">' +
      "    <label>📍 指定这件软装的唯一摆放位置（防止乱跑或被复制到其他墙面/天花板）</label>" +
      '    <select id="amzssa-add-prop-place" class="amzssa-select">' + placeOptsHtml + "</select>" +
      '    <input id="amzssa-add-prop-place-custom" class="amzssa-input" style="display:none;margin-top:6px;" placeholder="例如：仅放在沙发左侧白色边几桌面正中，绝不挂墙上" />' +
      "  </div>" +
      '  <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;">' + btnsHtml + "</div>" +
      '  <div class="amzssa-field">' +
      "    <label>或者自定义要替换的物品名称</label>" +
      '    <div style="display:flex;gap:8px;">' +
      '      <input id="amzssa-custom-prop-name" class="amzssa-input" placeholder="例如：胡桃木边柜 / 法式落地镜 / 窗帘" />' +
      '      <button type="button" class="amzssa-action-btn primary" id="amzssa-custom-prop-add" style="white-space:nowrap;">＋ 添加卡片</button>' +
      "    </div>" +
      "  </div>" +
      "</div>";

    document.body.appendChild(backdrop);
    backdrop.querySelector("#amzssa-m-close").addEventListener("click", function () { backdrop.remove(); });
    backdrop.addEventListener("click", function (e) { if (e.target === backdrop) backdrop.remove(); });

    var placeSel = backdrop.querySelector("#amzssa-add-prop-place");
    var placeCustomIn = backdrop.querySelector("#amzssa-add-prop-place-custom");
    placeSel.addEventListener("change", function () {
      placeCustomIn.style.display = placeSel.value === "custom" ? "block" : "none";
    });

    function readChosenPlacement() {
      var pk = placeSel.value || "auto";
      var pc = pk === "custom" ? (placeCustomIn.value || "").trim() : "";
      var pl = resolvePropPlacement(pk, pc);
      return {
        meta: { amzssaPlacement: pk, amzssaPlacementCustom: pc },
        titleSuffix: pk !== "auto" ? (" · 📍" + pl.shortZh) : "",
      };
    }

    backdrop.querySelectorAll(".amzssa-prop-pick-btn").forEach(function (b) {
      b.addEventListener("click", function () {
        var zh = b.getAttribute("data-zh") || "软装";
        var en = b.getAttribute("data-en") || "interior decor prop";
        var picked = readChosenPlacement();
        backdrop.remove();
        addCanvasRoleImageNode("prop:" + en, "🖼️ 替换软装：" + zh + picked.titleSuffix, picked.meta);
      });
    });
    backdrop.querySelector("#amzssa-custom-prop-add").addEventListener("click", function () {
      var v = (backdrop.querySelector("#amzssa-custom-prop-name").value || "").trim();
      if (!v) {
        showToast("请输入要替换的软装名称");
        return;
      }
      var picked = readChosenPlacement();
      backdrop.remove();
      addCanvasRoleImageNode("prop:" + v, "🖼️ 替换软装：" + v + picked.titleSuffix, picked.meta);
    });
  }

  function openCanvasNodeRoleAndPlaceModal(nodeId) {
    var ctrl = window.__AMZSSA_ACTIVE_CANVAS__;
    if (!ctrl || typeof ctrl.getNodes !== "function") return;
    var node = (ctrl.getNodes() || []).find(function (n) { return n && n.id === nodeId; });
    if (!node) return;

    closeActiveModals();
    var md = node.metadata || {};
    var curRoleInfo = classifyNodeImageRole(node);
    var curPlaceKey = String(md.amzssaPlacement || "auto") || "auto";
    var curPlaceCustom = String(md.amzssaPlacementCustom || "");

    // Determine initial role dropdown value
    var initRoleVal = "prop:auto";
    if (curRoleInfo.kind === "main" && curRoleInfo.explicit) initRoleVal = "main-product";
    else if (curRoleInfo.kind === "scene") initRoleVal = "comp-scene";
    else if (curRoleInfo.kind === "swatch") initRoleVal = "fabric-swatch";
    else {
      var mp = AMZSSA_PROP_PRESETS.find(function (p) { return p.en === curRoleInfo.labelEn; });
      if (mp) initRoleVal = "prop:" + mp.en;
      else if (curRoleInfo.kind === "prop" && md.amzssaRole && String(md.amzssaRole).indexOf("prop:") === 0) initRoleVal = "prop:auto";
    }

    var roleOptsHtml =
      '<option value="prop:auto"' + (initRoleVal === "prop:auto" ? " selected" : "") + ">🖼️ 自动识别软装（AI 看图识别并替换）</option>" +
      AMZSSA_PROP_PRESETS.filter(function (p) { return p.key !== "custom"; }).map(function (p) {
        var val = "prop:" + p.en;
        return '<option value="' + val + '"' + (initRoleVal === val ? " selected" : "") + ">🖼️ 软装：" + p.zh + "</option>";
      }).join("") +
      '<option value="main-product"' + (initRoleVal === "main-product" ? " selected" : "") + ">🛋️ 卖家互助团主产品（锁死 3D 造型与 1:1 抱枕）</option>" +
      '<option value="comp-scene"' + (initRoleVal === "comp-scene" ? " selected" : "") + ">🏠 房间场景底图（仅借背景与光影）</option>" +
      '<option value="fabric-swatch"' + (initRoleVal === "fabric-swatch" ? " selected" : "") + ">🎨 面料 / 颜色色卡</option>";

    var placeOptsHtml = AMZSSA_PROP_PLACEMENTS.map(function (pl) {
      return '<option value="' + pl.key + '"' + (pl.key === curPlaceKey ? " selected" : "") + ">" + pl.labelZh + "</option>";
    }).join("");

    var backdrop = document.createElement("div");
    backdrop.className = "amzssa-modal-backdrop";
    backdrop.id = "amzssa-active-modal";
    backdrop.innerHTML =
      '<div class="amzssa-modal-card" style="max-width:520px;">' +
      '  <div class="amzssa-modal-header">' +
      '    <div class="amzssa-modal-title">📍 指定该参考图的角色与精确摆放位置</div>' +
      '    <button type="button" class="amzssa-close-btn" id="amzssa-m-close">×</button>' +
      "  </div>" +
      '  <div style="font-size:12.5px;opacity:.82;line-height:1.55;margin-bottom:12px;">' +
      "    锁定软装摆位后，系统将强制 AI <b>只放 1 件在你指定的位置</b>，彻底防止画作被复制到多面墙、或球形台灯被挂到天花板变成吊灯！" +
      "  </div>" +
      '  <div class="amzssa-field">' +
      "    <label>① 这张图在融合中的角色</label>" +
      '    <select id="amzssa-nrp-role" class="amzssa-select">' + roleOptsHtml + "</select>" +
      "  </div>" +
      '  <div class="amzssa-field" id="amzssa-nrp-place-wrap">' +
      "    <label>② 指定软装唯一摆放位置（单件防重复）</label>" +
      '    <select id="amzssa-nrp-place" class="amzssa-select">' + placeOptsHtml + "</select>" +
      '    <input id="amzssa-nrp-place-custom" class="amzssa-input" style="display:' + (curPlaceKey === "custom" ? "block" : "none") + ';margin-top:6px;" value="' + curPlaceCustom.replace(/"/g, "&quot;") + '" placeholder="例如：仅放在沙发左侧白色边几桌面中央，绝不挂天花板" />' +
      "  </div>" +
      '  <div class="amzssa-action-row">' +
      '    <button type="button" class="amzssa-action-btn" id="amzssa-nrp-cancel">取消</button>' +
      '    <button type="button" class="amzssa-action-btn primary" id="amzssa-nrp-save">✅ 保存并锁死摆位</button>' +
      "  </div>" +
      "</div>";

    document.body.appendChild(backdrop);
    var closeM = function () { backdrop.remove(); };
    backdrop.querySelector("#amzssa-m-close").addEventListener("click", closeM);
    backdrop.querySelector("#amzssa-nrp-cancel").addEventListener("click", closeM);
    backdrop.addEventListener("click", function (e) { if (e.target === backdrop) closeM(); });

    var roleSel = backdrop.querySelector("#amzssa-nrp-role");
    var placeWrap = backdrop.querySelector("#amzssa-nrp-place-wrap");
    var placeSel = backdrop.querySelector("#amzssa-nrp-place");
    var placeCustomIn = backdrop.querySelector("#amzssa-nrp-place-custom");

    function syncVis() {
      var isProp = String(roleSel.value || "").indexOf("prop:") === 0;
      placeWrap.style.display = isProp ? "block" : "none";
      placeCustomIn.style.display = isProp && placeSel.value === "custom" ? "block" : "none";
    }
    roleSel.addEventListener("change", syncVis);
    placeSel.addEventListener("change", syncVis);
    syncVis();

    backdrop.querySelector("#amzssa-nrp-save").addEventListener("click", function () {
      var nextRole = roleSel.value || "prop:auto";
      var actualRole = nextRole === "prop:auto"
        ? "prop:decor/furniture prop (visually identify exact item shown and replace cleanly)"
        : nextRole;
      var nextPlace = placeSel.value || "auto";
      var nextCustom = nextPlace === "custom" ? (placeCustomIn.value || "").trim() : "";
      var pl = resolvePropPlacement(nextPlace, nextCustom);
      var patch = {
        amzssaRole: actualRole,
        amzssaPlacement: nextPlace,
        amzssaPlacementCustom: nextCustom,
      };
      if (typeof ctrl.patchNodeMeta === "function") {
        ctrl.patchNodeMeta(nodeId, patch);
      } else if (typeof ctrl.setNodes === "function") {
        ctrl.setNodes(function (prev) {
          return prev.map(function (n) {
            return n.id !== nodeId ? n : Object.assign({}, n, { metadata: Object.assign({}, n.metadata, patch) });
          });
        });
      }
      closeM();
      setTimeout(syncCanvasFoolproofButtons, 60);
      showToast("✅ 已锁死该参考图摆位：" + (String(actualRole).indexOf("prop:") === 0 ? ("📍 " + pl.shortZh) : "角色已更新") + "！点「重新生成」立即生效", 4200);
    });
  }

  function openCanvasRemovePropsModal() {
    closeActiveModals();
    var spec = getCanvasRemovePropsSpec();
    var selKeys = spec.keys.slice();

    var chipsHtml = AMZSSA_REMOVE_PROP_PRESETS.map(function (rp) {
      var active = selKeys.indexOf(rp.id) >= 0;
      return '<button type="button" class="amzssa-rm-chip' + (active ? " active" : "") + '" data-rm-id="' + rp.id + '">' + rp.zh + "</button>";
    }).join("");

    var backdrop = document.createElement("div");
    backdrop.className = "amzssa-modal-backdrop";
    backdrop.id = "amzssa-active-modal";
    backdrop.innerHTML =
      '<div class="amzssa-modal-card" style="max-width:580px;">' +
      '  <div class="amzssa-modal-header">' +
      '    <div class="amzssa-modal-title">🧹 去掉原场景不要的软装 / 杂物（当前画布自动生效）</div>' +
      '    <button type="button" class="amzssa-close-btn" id="amzssa-m-close">×</button>' +
      "  </div>" +
      '  <div style="font-size:12.5px;opacity:.82;line-height:1.6;margin-bottom:12px;">' +
      "    觉得原场景参考图里有多余的<b>单人椅、茶几、吊灯、墙上挂画、多余抱枕或桌面杂物</b>？勾选下方任意项目或直接手输，点保存后，本画布每次出图都会自动彻底擦除这些物体并干净还原背景墙面/地板（已上传「替换软装」的物品优先保留你的新软装）。" +
      "  </div>" +
      '  <div style="font-size:12px;font-weight:700;margin-bottom:4px;">① 点选要彻底去掉的原场景软装（可多选）：</div>' +
      '  <div class="amzssa-rm-chip-bar" id="amzssa-rm-modal-chips" style="margin-bottom:14px;">' + chipsHtml + "</div>" +
      '  <div class="amzssa-field">' +
      "    <label>② 手动补充要去掉的具体物品（可选，中英文皆可）</label>" +
      '    <input id="amzssa-rm-modal-custom" class="amzssa-input" value="' + String(spec.custom || "").replace(/"/g, "&quot;") + '" placeholder="例如：右侧白色单人休闲椅、黑色大理石圆茶几、墙上三幅抽象画、角落黑枝花瓶" />' +
      "  </div>" +
      '  <div class="amzssa-action-row">' +
      '    <button type="button" class="amzssa-action-btn" id="amzssa-rm-clear">清空全部</button>' +
      '    <button type="button" class="amzssa-action-btn primary" id="amzssa-rm-save">✅ 保存去软装规则</button>' +
      "  </div>" +
      "</div>";

    document.body.appendChild(backdrop);
    var closeM = function () { backdrop.remove(); };
    backdrop.querySelector("#amzssa-m-close").addEventListener("click", closeM);
    backdrop.addEventListener("click", function (e) { if (e.target === backdrop) closeM(); });

    backdrop.querySelectorAll("#amzssa-rm-modal-chips [data-rm-id]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-rm-id");
        var ix = selKeys.indexOf(id);
        if (ix >= 0) selKeys.splice(ix, 1);
        else selKeys.push(id);
        btn.classList.toggle("active", selKeys.indexOf(id) >= 0);
      });
    });

    backdrop.querySelector("#amzssa-rm-clear").addEventListener("click", function () {
      saveCanvasRemovePropsSpec({ keys: [], custom: "" });
      closeM();
      showToast("已清空当前画布的「去软装」规则");
    });

    backdrop.querySelector("#amzssa-rm-save").addEventListener("click", function () {
      var customVal = (backdrop.querySelector("#amzssa-rm-modal-custom").value || "").trim();
      var nextSpec = { keys: selKeys.slice(), custom: customVal };
      saveCanvasRemovePropsSpec(nextSpec);
      var cnt = countRemoveProps(nextSpec);
      closeM();
      showToast(
        cnt > 0
          ? ("🧹 已开启当前画布「去软装」（共 " + cnt + " 项）！点产出卡「重新生成」即彻底擦除所选多余软装")
          : "未选择需要去掉的软装，已恢复默认",
        4600
      );
    });
  }

  function getCanvasVideoNodeRatio(node) {
    var md = (node && node.metadata) || {};
    var vr = String(md.videoRatio || "").trim().toLowerCase();
    if (vr === "9:16" || vr === "portrait") return "9:16";
    if (vr === "16:9" || vr === "landscape") return "16:9";
    var sz = String(md.size || "").trim().toLowerCase();
    if (sz === "9:16" || sz === "portrait" || sz === "3:4" || sz === "2:3" || sz === "4:5") return "9:16";
    if (sz === "16:9" || sz === "landscape") return "16:9";
    var wh = sz.match(/^(\d+)x(\d+)$/);
    if (wh && Number(wh[2]) > Number(wh[1])) return "9:16";
    if (!vr && !sz && /9:16|竖屏/.test(String((node && node.title) || ""))) return "9:16";
    return "16:9";
  }

  function setCanvasVideoNodeRatio(nodeId, nextRatio) {
    var ctrl = window.__AMZSSA_ACTIVE_CANVAS__;
    if (!ctrl) return;
    var norm = nextRatio === "9:16" ? "9:16" : "16:9";
    if (typeof ctrl.patchNodeMeta === "function") {
      ctrl.patchNodeMeta(nodeId, { size: norm, videoRatio: norm });
    } else if (typeof ctrl.setNodes === "function") {
      ctrl.setNodes(function (prev) {
        return prev.map(function (n) {
          if (n.id !== nodeId) return n;
          return Object.assign({}, n, {
            metadata: Object.assign({}, n.metadata, { size: norm, videoRatio: norm }),
          });
        });
      });
    }
    setTimeout(syncCanvasFoolproofButtons, 30);
    showToast(
      norm === "9:16"
        ? "✅ 已切换当前视频为【📱 竖屏 9:16】（适合 TikTok / FB Reels）"
        : "✅ 已切换当前视频为【🖥️ 横屏 16:9】（适合 Amazon 主图 / 独立站）",
      3200
    );
  }

  var AMZSSA_VIDEO_DURATION_OPTIONS = [8, 12, 15, 30, 45, 60];

  function getCanvasVideoNodeSeconds(node) {
    var md = (node && node.metadata) || {};
    var raw = Number(md.seconds || md.videoSeconds || 8);
    if (!Number.isFinite(raw) || raw < 4) return 8;
    return Math.max(4, Math.min(60, Math.round(raw)));
  }

  function setCanvasVideoNodeSeconds(nodeId, nextSec) {
    var ctrl = window.__AMZSSA_ACTIVE_CANVAS__;
    if (!ctrl) return;
    var sec = Math.max(4, Math.min(60, Math.round(Number(nextSec) || 8)));
    var secStr = String(sec);
    if (typeof ctrl.patchNodeMeta === "function") {
      ctrl.patchNodeMeta(nodeId, { seconds: secStr, videoSeconds: secStr });
    } else if (typeof ctrl.setNodes === "function") {
      ctrl.setNodes(function (prev) {
        return prev.map(function (n) {
          if (n.id !== nodeId) return n;
          return Object.assign({}, n, {
            metadata: Object.assign({}, n.metadata, { seconds: secStr, videoSeconds: secStr }),
          });
        });
      });
    }
    setTimeout(syncCanvasFoolproofButtons, 30);
    var segs = Math.ceil(sec / 15);
    showToast(
      sec <= 15
        ? "✅ 已切换当前视频时长为【" + sec + "秒】（单段直出）"
        : "✅ 已切换当前视频时长为【" + sec + "秒】（自动分 " + segs + " 段尾帧无缝续拍 + 主机 FFmpeg 自动合成完整 MP4）",
      3800
    );
  }

  async function triggerOneClickNodeRun(nodeId) {
    var ctrl = window.__AMZSSA_ACTIVE_CANVAS__;
    if (!ctrl) {
      showToast("画布控制器未就绪，请按 Ctrl+F5 刷新页面");
      return;
    }
    var nodes = ctrl.getNodes() || [];
    var conns = ctrl.getConnections() || [];
    var node = nodes.find(function (n) { return n.id === nodeId; });
    if (!node) return;

    var upIds = conns.filter(function (c) { return c.toNodeId === nodeId; }).map(function (c) { return c.fromNodeId; });
    var upImgNodes = upIds
      .map(function (uid) { return nodes.find(function (x) { return x.id === uid; }); })
      .filter(function (x) { return x && x.type === "image"; });

    // Auto-chain Image -> Video when clicking Video node while its upstream generated first-frame image is still empty/failed
    if (node.type === "video" && upImgNodes.length > 0) {
      var missingUp = upImgNodes.find(function (u) { return !(u.metadata && u.metadata.content); });
      if (missingUp) {
        var upHasIncoming = conns.some(function (c) { return c.toNodeId === missingUp.id; });
        if (upHasIncoming) {
          var upStatus = (missingUp.metadata && missingUp.metadata.status) || "idle";
          if (upStatus !== "running" && upStatus !== "loading") {
            // Verify the intermediate image node's own source image is uploaded
            var grandUpImgs = conns
              .filter(function (c) { return c.toNodeId === missingUp.id; })
              .map(function (c) { return nodes.find(function (x) { return x.id === c.fromNodeId; }); })
              .filter(function (x) { return x && x.type === "image"; });
            if (grandUpImgs.length > 0 && grandUpImgs.every(function (x) { return !(x.metadata && x.metadata.content); })) {
              showToast("⚠️ 请先在左侧【母图】框上传自家沙发图，再点一键生成视频！", 4800);
              return;
            }
            showToast("⏳ 首帧图尚未生成，正在自动先出首帧图，完成后将无缝接力生成 8 秒 Flow 视频！", 5500);
            triggerOneClickNodeRun(missingUp.id);
          } else {
            showToast("⏳ 上游首帧图正在生成中，完成后将自动接力启动 Flow 视频...", 4500);
          }

          var pollCount = 0;
          var chainTimer = setInterval(function () {
            pollCount++;
            var curCtrl = window.__AMZSSA_ACTIVE_CANVAS__;
            if (!curCtrl || pollCount > 120) {
              clearInterval(chainTimer);
              return;
            }
            var curNodes = curCtrl.getNodes() || [];
            var curUp = curNodes.find(function (x) { return x.id === missingUp.id; });
            if (!curUp) {
              clearInterval(chainTimer);
              return;
            }
            var st = (curUp.metadata && curUp.metadata.status) || "idle";
            if (curUp.metadata && curUp.metadata.content && st !== "running" && st !== "loading" && st !== "error") {
              clearInterval(chainTimer);
              showToast("🎬 首帧图已就绪，已自动接力提交主机 Google Flow 生成视频！", 5000);
              triggerOneClickNodeRun(nodeId);
            } else if (st === "error") {
              clearInterval(chainTimer);
              showToast("⚠️ 上游首帧图生成失败，请先点击首帧图上的重试按钮。", 5200);
            }
          }, 1000);
          return;
        }
        showToast("⚠️ 请先在左侧首帧/尾帧框里点「📤 点击上传原图」放好图片，再生成视频！", 4800);
        return;
      }

      // v5.18 ISSUE-REF auto-upgrade: if operator locked a raw factory/white-bg 【母图】 directly as End frame,
      // auto-synthesize a matching same-room + same-aspect-ratio expanded end frame first so Flow never center-crops or distorts!
      var vInfo = getCanvasVideoImageConnections(nodeId, nodes, conns);
      if (
        vInfo.startNode &&
        vInfo.startNode.metadata &&
        vInfo.startNode.metadata.content &&
        vInfo.endNode &&
        vInfo.endNode.metadata &&
        vInfo.endNode.metadata.content &&
        isRawMotherEndNode(vInfo.endNode)
      ) {
        var targetRatioAuto = getCanvasVideoNodeRatio(node);
        showToast(
          "🎯 检测到尾帧锁的是【白底/异画幅母图】，正在自动合成同客厅 " + targetRatioAuto + " 完全展开尾帧（防裁切变形，约 12 秒）...",
          8000
        );
        try {
          var synthId = await synthesizeSameRoomExpandedEndFrame(
            nodeId,
            vInfo.endNode.metadata.content,
            vInfo.endNode.title || "自家本品"
          );
          if (synthId) {
            await new Promise(function (r) { setTimeout(r, 320); });
            nodes = ctrl.getNodes() || [];
            conns = ctrl.getConnections() || [];
            node = nodes.find(function (n) { return n.id === nodeId; }) || node;
            showToast("✅ 已自动升级为「同客厅 " + targetRatioAuto + " 展开尾帧」，正在提交首尾双帧防变形视频！", 5500);
          }
        } catch (synthErr) {
          showToast("⚠️ 自动合成同场景尾帧失败（将使用画幅防裁切模式继续生成）：" + (synthErr && synthErr.message ? synthErr.message : synthErr), 5000);
        }
      }
    }

    // Check if upstream image sources are still empty (prevent wasting calls before user uploads photo)
    if (upImgNodes.length > 0 && upImgNodes.every(function (x) { return !(x.metadata && x.metadata.content); })) {
      showToast("⚠️ 请先点左侧原图框里的「📤 点击上传原图」把产品照片放进去！", 4800);
      return;
    }

    var upTextNodes = upIds
      .map(function (uid) { return nodes.find(function (x) { return x.id === uid; }); })
      .filter(function (x) { return x && x.type === "text" && x.metadata && String(x.metadata.content || "").trim(); });

    var rawOwnPrompt = String((node.metadata && (node.metadata.prompt || (node.type === "text" ? node.metadata.content : ""))) || "").trim();
    var promptToUse = rawOwnPrompt || (upTextNodes.length ? "" : "Generate strictly based on the connected upstream prompt and reference image.");

    // Synchronously ensure canvas video nodes lock their chosen 16:9 / 9:16 orientation and duration (4-60s)
    if (node.type === "video") {
      var lockedRatio = getCanvasVideoNodeRatio(node);
      var lockedSec = String(getCanvasVideoNodeSeconds(node));
      if (typeof ctrl.patchNodeMeta === "function") {
        ctrl.patchNodeMeta(nodeId, { size: lockedRatio, videoRatio: lockedRatio, seconds: lockedSec, videoSeconds: lockedSec });
      }
    }

    // Synchronously reset node in-place BEFORE calling runNode so React ref Tn.current is already empty (0 duplicate cards!)
    var needsReset = Boolean(
      (node.type === "image" || node.type === "video") &&
      node.metadata &&
      (node.metadata.content || node.metadata.status === "error")
    );
    if (needsReset) {
      if (typeof ctrl.resetNodeForInPlace === "function") {
        ctrl.resetNodeForInPlace(nodeId);
      } else {
        ctrl.setNodes(function (prev) {
          return prev.map(function (n) {
            if (n.id !== nodeId) return n;
            return Object.assign({}, n, {
              metadata: Object.assign({}, n.metadata, {
                content: "",
                storageKey: undefined,
                status: "idle",
                errorDetails: undefined,
              }),
            });
          });
        });
      }
    }

    ctrl.runNode(nodeId, node.type, promptToUse);
    if (ctrl.clearSelection) {
      ctrl.clearSelection();
      setTimeout(function () { if (ctrl.clearSelection) ctrl.clearSelection(); }, 80);
    }
  }

  function triggerRunAllOutputs() {
    var ctrl = window.__AMZSSA_ACTIVE_CANVAS__;
    if (!ctrl) return;
    var nodes = ctrl.getNodes() || [];
    var conns = ctrl.getConnections() || [];
    var hasIncoming = {};
    conns.forEach(function (c) { hasIncoming[c.toNodeId] = true; });

    // First check source image nodes have at least one image uploaded
    var sourceImages = nodes.filter(function (n) { return n.type === "image" && !hasIncoming[n.id]; });
    if (sourceImages.length > 0 && sourceImages.every(function (n) { return !(n.metadata && n.metadata.content); })) {
      showToast("⚠️ 请先在左侧原图框点「📤 点击上传原图」把沙发照片放进去，再点一键全生成！", 5000);
      return;
    }

    // Find ready downstream nodes (prefer idle/error image or text nodes whose upstream is ready)
    var targets = nodes.filter(function (n) {
      if (!hasIncoming[n.id]) return false;
      if (n.type !== "image" && n.type !== "text" && n.type !== "video") return false;
      var st = n.metadata && n.metadata.status;
      if (st === "running" || st === "loading") return false;
      // Only fire nodes whose required upstream dependencies have content (optional empty scene/swatch/prop cards never block image generation)
      var ups = conns
        .filter(function (c) { return c.toNodeId === n.id; })
        .map(function (c) { return nodes.find(function (x) { return x.id === c.fromNodeId; }); })
        .filter(Boolean);
      var upImgs = ups.filter(function (u) { return u.type === "image"; });
      var upGenTexts = ups.filter(function (u) { return u.type === "text" && hasIncoming[u.id]; });
      var ready = true;
      if (n.type === "video") {
        ready = upImgs.length > 0 && upImgs.every(function (u) { return Boolean(u.metadata && u.metadata.content); });
      } else if (n.type === "image") {
        ready =
          (upImgs.length === 0 || upImgs.some(function (u) { return Boolean(u.metadata && u.metadata.content); })) &&
          upGenTexts.every(function (u) { return Boolean(u.metadata && u.metadata.content); });
      } else {
        ready = ups.every(function (u) { return Boolean(u.metadata && u.metadata.content); });
      }
      return ready && !(n.metadata && n.metadata.content);
    });

    if (!targets.length) {
      showToast("当前没有待生成的空产出框（如需重新生成，请点单张卡片右下角「🔄 重新生成」）", 4500);
      return;
    }

    showToast("🚀 已一键启动 " + targets.length + " 个节点并行极速出图（约 12～20 秒出成品）！", 4800);
    targets.forEach(function (t, idx) {
      setTimeout(function () {
        triggerOneClickNodeRun(t.id);
      }, idx * 250);
    });
  }

  function getCanvasVideoImageConnections(videoNodeId, nodes, conns) {
    var nodeMap = {};
    (nodes || []).forEach(function (n) { if (n && n.id) nodeMap[n.id] = n; });
    var vidNode = nodeMap[videoNodeId] || null;
    var lockedEndId = String((vidNode && vidNode.metadata && vidNode.metadata.amzssaLockedEndNodeId) || "").trim();
    var imgConns = (conns || []).filter(function (c) {
      if (!c || c.toNodeId !== videoNodeId) return false;
      var src = nodeMap[c.fromNodeId];
      return Boolean(src && src.type === "image");
    });

    var explicitEndConns = [];
    var sceneConns = [];
    var motherConns = [];
    var auxCharConns = [];

    imgConns.forEach(function (c) {
      var n = nodeMap[c.fromNodeId];
      if (!n) return;
      if (isVideoEndFrameCandidateNode(n, vidNode)) explicitEndConns.push(c);
      else if (isVideoAuxCharacterNode(n)) auxCharConns.push(c);
      else if (isRawMotherEndNode(n) && (!lockedEndId || n.id !== lockedEndId)) motherConns.push(c);
      else sceneConns.push(c);
    });

    explicitEndConns.sort(function (a, b) {
      var aExact = lockedEndId && a.fromNodeId === lockedEndId ? 0 : 1;
      var bExact = lockedEndId && b.fromNodeId === lockedEndId ? 0 : 1;
      return aExact - bExact;
    });

    var startConn = sceneConns[0] || motherConns[0] || (explicitEndConns.length > 1 ? explicitEndConns[1] : null) || auxCharConns[0] || null;
    var endConn = null;
    if (explicitEndConns.length > 0 && explicitEndConns[0] !== startConn) {
      endConn = explicitEndConns[0];
    } else if (sceneConns.length >= 2 && sceneConns[1] !== startConn) {
      endConn = sceneConns[1];
    } else if (motherConns.length > 0 && motherConns[0] !== startConn) {
      endConn = motherConns[0];
    }

    return {
      imgConns: imgConns,
      startConn: startConn,
      endConn: endConn,
      startNode: startConn ? nodeMap[startConn.fromNodeId] || null : null,
      endNode: endConn ? nodeMap[endConn.fromNodeId] || null : null,
    };
  }

  function bindCanvasVideoEndFrame(videoNodeId, endImageNodeId) {
    var ctrl = window.__AMZSSA_ACTIVE_CANVAS__;
    if (!ctrl || typeof ctrl.getNodes !== "function" || typeof ctrl.setConnections !== "function") {
      showToast("画布控制器未就绪，请按 Ctrl+F5 刷新一次");
      return false;
    }
    var nodes = ctrl.getNodes() || [];
    var conns = ctrl.getConnections() || [];
    var nodeMap = {};
    nodes.forEach(function (n) { if (n && n.id) nodeMap[n.id] = n; });
    var vidNode = nodeMap[videoNodeId];
    if (!vidNode) return false;

    var info = getCanvasVideoImageConnections(videoNodeId, nodes, conns);
    var startConn = info.startConn || info.imgConns[0] || null;
    var dropIds = {};
    info.imgConns.forEach(function (c) {
      if (!startConn || c.id !== startConn.id) dropIds[c.id] = true;
    });

    ctrl.setConnections(function (prev) {
      var filtered = prev.filter(function (c) { return !dropIds[c.id]; });
      if (endImageNodeId) {
        if (startConn && startConn.fromNodeId === endImageNodeId) {
          return filtered;
        }
        filtered = filtered.concat([
          {
            id: "c-end-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 5),
            fromNodeId: endImageNodeId,
            toNodeId: videoNodeId,
          },
        ]);
      }
      return filtered;
    });

    if (typeof ctrl.patchNodeMeta === "function") {
      ctrl.patchNodeMeta(videoNodeId, {
        videoMode: "frames",
        amzssaLockedEndNodeId: endImageNodeId || "",
      });
    }
    setTimeout(syncCanvasFoolproofButtons, 100);
    return true;
  }

  window.__AMZSSA_BIND_VIDEO_END_FRAME__ = bindCanvasVideoEndFrame;

  function isRawMotherEndNode(node) {
    if (!node) return false;
    if (node.metadata && node.metadata.amzssaEndSynthesized) return false;
    if (node.metadata && node.metadata.amzssaEndForceRaw) return false;
    if (node.id === "vc-mother-sofa" || node.id === "s1-src-photo") return true;
    if (node.metadata && node.metadata.amzssaRole === "main-product") return true;
    var title = String(node.title || "");
    return /【母图】|纯白底|白底母图|白底主图|实拍原图|工厂实拍/.test(title);
  }

  async function synthesizeSameRoomExpandedEndFrame(videoNodeId, productSrc, productLabel, opts) {
    var ctrl = window.__AMZSSA_ACTIVE_CANVAS__;
    if (!ctrl || typeof ctrl.getNodes !== "function") {
      throw new Error("画布控制器未就绪");
    }
    var nodes = ctrl.getNodes() || [];
    var conns = ctrl.getConnections() || [];
    var vidNode = nodes.find(function (n) { return n.id === videoNodeId; });
    if (!vidNode) throw new Error("未找到对应视频节点");
    var info = getCanvasVideoImageConnections(videoNodeId, nodes, conns);
    var startNode = info.startNode;
    if (!startNode || !startNode.metadata || !startNode.metadata.content) {
      throw new Error("该视频节点尚未生成或上传首帧场景图，请先完成首帧图再合成同场景尾帧");
    }
    var targetRatio = getCanvasVideoNodeRatio(vidNode);
    var dimDirective = buildDimensionLockDirective(getActiveDimSpec(), "image", "");

    // Measure authentic width-to-height aspect ratio of the hero product photo so 9:16 NEVER squashes a wide sofa into a tall cube!
    var prodAspect = 2.0;
    try {
      var prodDataUrl = await ensureDataUrlImage(productSrc, 1280, 0.9);
      prodAspect = await new Promise(function (resolve) {
        var im = new Image();
        im.onload = function () {
          resolve(im.naturalHeight > 0 ? im.naturalWidth / im.naturalHeight : 2.0);
        };
        im.onerror = function () { resolve(2.0); };
        im.src = prodDataUrl;
      });
    } catch (_) {}

    // Auto-detect if a person/reaction appears in this video shot
    var upTexts = conns
      .filter(function (c) { return c && c.toNodeId === videoNodeId; })
      .map(function (c) { return nodes.find(function (n) { return n && n.id === c.fromNodeId && n.type === "text"; }); })
      .filter(Boolean)
      .map(function (n) { return String((n.metadata && n.metadata.content) || ""); })
      .join(" ");
    var combinedVidTxt = String((vidNode.metadata && vidNode.metadata.prompt) || "") + " " + upTexts + " " + String((startNode.title) || "");
    var keepPerson =
      opts && typeof opts.keepPerson === "boolean"
        ? opts.keepPerson
        : /woman|man|person|girl|host|actor|hand|unbox|cut|shock|amaz|jaw|reaction|人物|女|男|惊讶|表情|拆箱|开箱/i.test(combinedVidTxt);

    var antiSquashRule =
      targetRatio === "9:16" && prodAspect >= 1.75
        ? "\n[9:16 VERTICAL ANTI-SQUASH PROPORTION LOCK — CRITICAL]\n" +
          "- Reference Image #1 is a WIDE, LOW-SLUNG sofa (authentic width-to-height aspect ratio ~" + prodAspect.toFixed(2) + ":1). In this vertical 9:16 frame, step the camera back slightly or angle the sofa at a natural 25-to-35-degree three-quarter living room perspective so BOTH wide armrests and the full low-slung width fit cleanly inside the 9:16 frame (occupying the lower-middle third with generous wall/window/chandelier headroom above and area rug foreground below).\n" +
          "- STRICTLY FORBIDDEN: NEVER horizontally compress or squash this wide sofa into a short, tall, narrow boxy cube, and NEVER exaggerate shallow stitched square grid lines into deep sunken pillow-buttons!"
        : "";

    var charNode = nodes.find(function (n) {
      return n && n.type === "image" && n.metadata && n.metadata.content &&
        (n.id === "vc-character-ref" || n.metadata.amzssaRole === "character-cast");
    });
    var useSeparateCharImg = Boolean(keepPerson && charNode && charNode.id !== startNode.id && charNode.metadata.content !== startNode.metadata.content);
    var charLockDir = keepPerson ? buildCharacterLockDirective(getCanvasCharacterLockSpec(), "image") : "";

    var personRule = keepPerson
      ? "MANDATORY HUMAN IDENTITY & WARDROBE PIXEL-CONTINUITY LOCK (ZERO OUTFIT CHANGE / ZERO FACE SWAP!): If a person appears in Reference Image #2 (the video's Start Frame), you MUST render 100% THE EXACT SAME INDIVIDUAL wearing 100% THE EXACT SAME CLOTHING from Reference Image #2 — identical face, ethnicity, age, hair color, hairstyle/ponytail, AND 100% PIXEL-IDENTICAL GARMENTS (exact same top cardigan/sweater/shirt/dress color, neckline, sleeve length, fabric, and exact same pants/dress/skirt/socks)! STRICTLY FORBIDDEN to swap dress into pants, change cardigan/shirt color, alter sleeve length, or change to another person! Keep her/him standing naturally beside or slightly behind the newly expanded sofa reacting with an exaggerated viral TikTok amazed expression — eyes wide open, jaw dropped in thrilled disbelief, hands raised to her cheeks or open in wonder! Completely remove the plastic-wrapped unboxed product, plastic film, shipping box, and scissors so only the crisp expanded sofa and the EXACT SAME amazed person in the EXACT SAME clothes remain."
      : "Completely remove the plastic-wrapped unboxed product, shipping box, scissors, and any person cutting/unboxing from the rug, leaving only the fully expanded plump Hero Product cleanly centered on the rug with realistic soft floor contact shadows and zero plastic wrap remaining.";

    var synthImgs = [productSrc, startNode.metadata.content];
    var charRefLine = "";
    if (useSeparateCharImg) {
      synthImgs.push(charNode.metadata.content);
      charRefLine =
        "\n- Reference Image #3 (100% LOCKED HUMAN ACTOR & WARDROBE PORTRAIT): Cross-check and strictly lock the person's exact face, hairstyle, AND exact top/bottom clothing colors & garment type to Reference Image #3 with ZERO outfit variation!";
    }

    var synthPrompt =
      "Photorealistic commercial interior photograph strictly locked to " +
      targetRatio +
      " framing, depicting the EXACT fully expanded, 100% demodern upholstered sofa/furniture piece from Reference Image #1 placed naturally inside the EXACT room scene from Reference Image #2.\n\n" +
      "[MULTI-IMAGE ROLE BINDING — STRICTLY FOLLOW REFERENCE IMAGE NUMBERS]\n" +
      "- Reference Image #1 (SOLE & ABSOLUTE HERO PRODUCT 3D STRUCTURE): Preserve 100% of this furniture's exact 3D silhouette, authentic width-to-height proportion (~" + prodAspect.toFixed(2) + ":1), wide low armrest curve/thickness, exact cushion count, low backrest height, throw pillows, exact shallow surface seam/grid depth (faithfully mirror Image #1 — NEVER puff up taller or exaggerate into deep sunken button-tufting), and exact fabric color & weave texture.\n" +
      "- Reference Image #2 (100% LOCKED TARGET ROOM SCENE, CAMERA ANGLE, LIGHTING & ACTOR CONTINUITY): Keep 100% identical room architecture, wood wall slats/paint, windows, ceiling chandelier/lights, area rug, side furniture, floor planks, and natural daylight direction as Reference Image #2. " +
      personRule +
      charRefLine +
      antiSquashRule +
      (charLockDir ? ("\n\n" + charLockDir) : "") +
      "\nCRITICAL RULES: Single unified full-frame photograph (" +
      targetRatio +
      "), ZERO split-screen, ZERO collage, ZERO text, ZERO watermark, ZERO horizontal sofa squashing, ZERO human outfit change or face swap." +
      (dimDirective ? "\n\n" + dimDirective : "");

    var gen = await callUnifiedImageGenerate({
      prompt: synthPrompt,
      images: synthImgs,
      aspectRatio: targetRatio,
      imageSize: "1K",
    });

    var curNodes = ctrl.getNodes() || [];
    var existingSynth = curNodes.find(function (n) {
      return n && n.type === "image" && n.metadata && n.metadata.amzssaEndSynthesizedFor === videoNodeId;
    });
    var synthId = existingSynth
      ? existingSynth.id
      : "amzssa-end-synth-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 5);
    var titleText = "🎯 同客厅展开尾帧（" + targetRatio + " 锁本品形状）";

    if (!existingSynth) {
      var vx = (vidNode.position && vidNode.position.x) || 1980;
      var vy = (vidNode.position && vidNode.position.y) || 40;
      var newNode = {
        id: synthId,
        type: "image",
        title: titleText,
        position: { x: vx, y: vy + 275 },
        width: 280,
        height: 205,
        metadata: {
          content: "",
          status: "idle",
          amzssaRole: "end-frame-scene",
          amzssaEndSynthesized: true,
          amzssaEndSynthesizedFor: videoNodeId,
          amzssaTargetRatio: targetRatio,
        },
      };
      ctrl.setNodes(function (prev) { return prev.concat([newNode]); });
    } else if (typeof ctrl.patchNodeMeta === "function") {
      ctrl.patchNodeMeta(synthId, {
        amzssaEndSynthesized: true,
        amzssaEndSynthesizedFor: videoNodeId,
        amzssaTargetRatio: targetRatio,
      });
    }

    var f = dataUrlToFile(gen.dataUrl, "amzssa-same-room-endframe");
    if (f) {
      await uploadFileIntoCanvasNode(synthId, f);
    }
    bindCanvasVideoEndFrame(videoNodeId, synthId);
    return synthId;
  }

  window.__AMZSSA_SYNTH_ENDFRAME__ = synthesizeSameRoomExpandedEndFrame;

  async function applyCharacterAnchorToCanvas(dataUrl, label, excludeTargetId) {
    var ctrl = window.__AMZSSA_ACTIVE_CANVAS__;
    if (!ctrl || typeof ctrl.getNodes !== "function") return null;
    var nodes = ctrl.getNodes() || [];
    var conns = ctrl.getConnections() || [];
    var incomingMap = {};
    conns.forEach(function (c) { incomingMap[c.toNodeId] = true; });

    var existingChar = nodes.find(function (n) {
      return n && n.type === "image" && (n.id === "vc-character-ref" || (n.metadata && n.metadata.amzssaRole === "character-cast"));
    });
    var charNodeId = existingChar ? existingChar.id : "vc-character-ref";
    var titleText = "👤 【主角定妆锁】" + String(label || "全片同人同衣锚点").slice(0, 24);

    if (!existingChar) {
      var sourceImgs = nodes.filter(function (n) { return n.type === "image" && !incomingMap[n.id]; });
      var baseX = sourceImgs.length ? Math.min.apply(null, sourceImgs.map(function (n) { return (n.position && n.position.x) || 40; })) : 40;
      var col0 = nodes.filter(function (n) { return Math.abs(((n.position && n.position.x) || 0) - baseX) < 180; });
      var maxBottom = col0.length
        ? Math.max.apply(null, col0.map(function (n) { return ((n.position && n.position.y) || 20) + (n.height || 230); }))
        : 20;
      var newCharNode = {
        id: charNodeId,
        type: "image",
        title: titleText,
        position: { x: baseX, y: maxBottom + 36 },
        width: 310,
        height: 205,
        metadata: { content: "", status: "idle", amzssaRole: "character-cast" },
      };
      ctrl.setNodes(function (prev) { return prev.concat([newCharNode]); });
    } else {
      ctrl.setNodes(function (prev) {
        return prev.map(function (n) {
          return n.id !== charNodeId
            ? n
            : Object.assign({}, n, {
                title: titleText,
                metadata: Object.assign({}, n.metadata, { amzssaRole: "character-cast" }),
              });
        });
      });
    }

    if (dataUrl) {
      var safeDataUrl = await ensureDataUrlImage(dataUrl, 1024, 0.88);
      var f = dataUrlToFile(safeDataUrl, "amzssa-character-anchor");
      if (f) {
        await uploadFileIntoCanvasNode(charNodeId, f);
      }
    }

    // Wire vc-character-ref to all downstream non-white-bg image generation nodes (excluding self & source anchor node if it was a generated frame)
    var latestNodes = ctrl.getNodes() || [];
    var latestConns = ctrl.getConnections() || [];
    var latestIn = {};
    latestConns.forEach(function (c) { latestIn[c.toNodeId] = true; });
    var targets = latestNodes.filter(function (n) {
      if (!n || n.type !== "image" || n.id === charNodeId) return false;
      if (excludeTargetId && n.id === excludeTargetId) return false;
      if (/纯白底|白底主图/.test(String(n.title || ""))) return false;
      return String(n.id || "").indexOf("vc-gen-img-") === 0 || latestIn[n.id];
    });
    var existingEdge = {};
    latestConns.forEach(function (c) {
      if (c.fromNodeId === charNodeId) existingEdge[c.toNodeId] = true;
    });
    var addEdges = targets
      .filter(function (t) { return !existingEdge[t.id]; })
      .map(function (t, i) {
        return { id: "c-ch-" + Date.now().toString(36) + "-" + i, fromNodeId: charNodeId, toNodeId: t.id };
      });
    if (addEdges.length) {
      ctrl.setConnections(function (prev) { return prev.concat(addEdges); });
    }
    setTimeout(syncCanvasFoolproofButtons, 120);
    return charNodeId;
  }

  function openCharacterLockModal(optionalVideoNodeId) {
    var ctrl = window.__AMZSSA_ACTIVE_CANVAS__;
    if (!ctrl || typeof ctrl.getNodes !== "function") {
      showToast("请先进入一个无限画布再使用「锁定人物与穿搭」功能");
      return;
    }
    closeActiveModals();
    var nodes = ctrl.getNodes() || [];
    var conns = ctrl.getConnections() || [];
    var curSpec = getCanvasCharacterLockSpec() || { enabled: false, presetId: "follow_frame", customText: "", labelZh: "" };

    var existingCharNode = nodes.find(function (n) {
      return n && n.type === "image" && (n.id === "vc-character-ref" || (n.metadata && n.metadata.amzssaRole === "character-cast")) && n.metadata && n.metadata.content;
    });
    var preferredStartId = "";
    if (optionalVideoNodeId) {
      var vInfo = getCanvasVideoImageConnections(optionalVideoNodeId, nodes, conns);
      if (vInfo && vInfo.startNode) preferredStartId = vInfo.startNode.id;
    }

    var candidateNodes = nodes
      .filter(function (n) {
        if (!n || n.type !== "image" || !n.metadata || !n.metadata.content) return false;
        if (n.id === "vc-mother-sofa" || n.id === "s1-src-photo" || n.metadata.amzssaRole === "main-product" || n.metadata.amzssaRole === "fabric-swatch") return false;
        return true;
      })
      .sort(function (a, b) {
        var score = function (x) {
          if (x.id === "vc-character-ref" || x.metadata.amzssaRole === "character-cast") return 0;
          if (preferredStartId && x.id === preferredStartId) return 1;
          if (x.id === "vc-gen-img-1") return 2;
          if (String(x.id || "").indexOf("vc-gen-img-") === 0) return 3;
          if (String(x.id || "").indexOf("vc-ref-") === 0) return 4;
          return 5;
        };
        return score(a) - score(b);
      })
      .slice(0, 8);

    function escC(s) {
      return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    var selectedAnchorUrl = existingCharNode ? existingCharNode.metadata.content : (candidateNodes[0] ? candidateNodes[0].metadata.content : "");
    var selectedAnchorNodeId = existingCharNode ? existingCharNode.id : (candidateNodes[0] ? candidateNodes[0].id : "");
    var selectedAnchorLabel = existingCharNode ? existingCharNode.title : (candidateNodes[0] ? candidateNodes[0].title : "");
    var selectedPresetId = curSpec.presetId || "follow_frame";
    var detectedDescZh = curSpec.autoDescZh || "";
    var detectedDescEn = curSpec.autoDescEn || "";
    var userTouchedCustomInput = Boolean(curSpec.customText);
    var synthEndNodesOnCanvas = nodes.filter(function (n) {
      return n && n.type === "image" && n.metadata && n.metadata.amzssaEndSynthesized && n.metadata.amzssaEndSynthesizedFor;
    });

    var anchorCardsHtml = candidateNodes.length
      ? candidateNodes.map(function (cn) {
          var isAct = cn.id === selectedAnchorNodeId;
          var badge = cn.id === "vc-character-ref" ? "当前定妆锚点" : (cn.id === preferredStartId ? "当前视频首帧" : (cn.id === "vc-gen-img-1" ? "分镜1首帧" : ""));
          return (
            '<button type="button" class="amzssa-char-anchor-card' + (isAct ? " active" : "") + '" data-char-node-id="' + escC(cn.id) + '">' +
            '  <img src="' + escC(cn.metadata.content) + '" alt="char" />' +
            '  <div class="amzssa-char-anchor-title">' + (badge ? ("[" + badge + "] ") : "") + escC(cn.title || cn.id) + "</div>" +
            "</button>"
          );
        }).join("")
      : '<div style="font-size:12px;opacity:.72;padding:6px 0;">画布内暂未检测到含人物的参考帧，请在下方直接 Ctrl+V 粘贴或上传一张模特/首帧截图。</div>';

    var presetChipsHtml = AMZSSA_CHARACTER_PRESETS.map(function (pr) {
      return (
        '<button type="button" class="amzssa-ac-preset-chip' + (pr.id === selectedPresetId ? " active" : "") + '" data-char-preset="' + escC(pr.id) + '">' +
        escC(pr.labelZh) +
        "</button>"
      );
    }).join("");

    var backdrop = document.createElement("div");
    backdrop.className = "amzssa-modal-backdrop";
    backdrop.id = "amzssa-active-modal";
    backdrop.innerHTML =
      '<div class="amzssa-modal-card" style="max-width:660px;">' +
      '  <div class="amzssa-modal-header">' +
      '    <div class="amzssa-modal-title">👤 锁定全片人物长相与穿搭（防止跨分镜与视频内换人/换衣服）</div>' +
      '    <button type="button" class="amzssa-close-btn" id="amzssa-m-close">×</button>' +
      "  </div>" +
      '  <div style="font-size:12.5px;opacity:.84;line-height:1.6;margin-bottom:10px;">' +
      "    选定一张<b>定妆锚点图</b>后，AI 会自动视觉提取精确发色与上下装颜色款式并置顶覆盖全部分镜旧穿搭词，同步锁死<b>所有生图 + 展开尾帧 + Google Flow 视频</b>（哪怕不手打一行字也不会再变装）！" +
      "  </div>" +
      '  <div style="font-size:12px;font-weight:700;">① 一键选当前画布已有图片作定妆锚点（或粘贴/上传模特照）：</div>' +
      '  <div class="amzssa-char-anchor-grid" id="amzssa-char-anchor-grid">' + anchorCardsHtml + "</div>" +
      '  <div class="amzssa-dropzone" id="amzssa-char-drop" style="padding:9px;margin-bottom:10px;">' +
      '    <div style="display:flex;gap:8px;width:100%;align-items:center;flex-wrap:wrap;">' +
      '      <div id="amzssa-char-paste-host" style="flex:1;min-width:200px;"></div>' +
      '      <button type="button" class="amzssa-inline-pick-btn" id="amzssa-char-pick" style="margin:0;">📁 上传独立模特/人物照</button>' +
      '      <input type="file" id="amzssa-char-file" accept="image/*" style="display:none" />' +
      "    </div>" +
      '    <div id="amzssa-char-upload-note" style="font-size:12px;color:var(--amzssa-text-emerald);margin-top:5px;display:none;"></div>' +
      "  </div>" +
      '  <div id="amzssa-char-vision-badge" class="amzssa-char-vision-badge" style="display:' + (detectedDescZh ? "block" : "none") + ';">' +
      (detectedDescZh ? ("✨ AI 已自动提取定妆穿搭特征：" + escC(detectedDescZh)) : "") +
      "  </div>" +
      '  <div style="font-size:12px;font-weight:700;margin:10px 0 6px;">② 人物长相与穿搭硬约束（最高优先级置顶覆盖旧提示词）：</div>' +
      '  <div class="amzssa-ac-preset-bar" id="amzssa-char-preset-bar" style="margin-bottom:10px;">' + presetChipsHtml + "</div>" +
      '  <div class="amzssa-field" style="margin-bottom:8px;">' +
      "    <label>精确穿搭与发型描述（选定锚点图后 AI 会自动填入，也可随时微调，中英文皆可）</label>" +
      '    <input id="amzssa-char-custom-text" class="amzssa-input" value="' + escC(curSpec.customText || detectedDescZh || "") + '" placeholder="AI 自动识别中，或手动输入：如 26岁棕发低马尾女生，穿祖母绿针织开衫 + 白色背心 + 米色长裤" />' +
      "  </div>" +
      '  <label style="display:flex;align-items:center;gap:6px;font-size:12px;cursor:pointer;margin-bottom:10px;color:var(--amzssa-ink-1);">' +
      '    <input type="checkbox" id="amzssa-char-rewrite-prompts" checked />' +
      "    <span>🔄 同步置顶覆盖画布内所有分镜提示词卡里的旧人物/旧衣服冲突描述（防止旧词打架，强烈推荐）</span>" +
      "  </label>" +
      '  <div class="amzssa-action-row">' +
      '    <button type="button" class="amzssa-action-btn" id="amzssa-char-clear">清空人物锁</button>' +
      (synthEndNodesOnCanvas.length
        ? '    <button type="button" class="amzssa-action-btn" id="amzssa-char-save-resynth">⚡ 保存锁 + 重合成匹配展开尾帧</button>'
        : "") +
      '    <button type="button" class="amzssa-action-btn primary" id="amzssa-char-save">✅ 保存并全画布锁死人物与穿搭</button>' +
      "  </div>" +
      "</div>";

    document.body.appendChild(backdrop);
    var closeM = function () { backdrop.remove(); };
    backdrop.querySelector("#amzssa-m-close").addEventListener("click", closeM);
    backdrop.addEventListener("click", function (e) { if (e.target === backdrop) closeM(); });

    var customInputEl = backdrop.querySelector("#amzssa-char-custom-text");
    var visionBadgeEl = backdrop.querySelector("#amzssa-char-vision-badge");
    if (customInputEl) {
      customInputEl.addEventListener("input", function () {
        userTouchedCustomInput = Boolean(customInputEl.value.trim());
      });
    }

    var visionReqSeq = 0;
    async function autoDetectAnchorCharacter(imgUrl, label) {
      if (!imgUrl || !visionBadgeEl) return null;
      var mySeq = ++visionReqSeq;
      visionBadgeEl.style.display = "block";
      visionBadgeEl.textContent = "🔍 正在用 AI 视觉自动识别定妆锚点的人物发型与上下装颜色款式...";
      var res = await describeCharacterFromImage(imgUrl, label);
      if (mySeq !== visionReqSeq || !document.getElementById("amzssa-active-modal")) return res;
      if (res && res.ok && res.hasPerson && (res.descZh || res.descEn)) {
        detectedDescZh = res.descZh || "";
        detectedDescEn = res.descEn || "";
        visionBadgeEl.textContent = "✨ AI 已自动识别并锁定穿搭特征：" + (detectedDescZh || detectedDescEn);
        if (customInputEl && (!userTouchedCustomInput || !customInputEl.value.trim())) {
          customInputEl.value = detectedDescZh || detectedDescEn;
        }
      } else if (res && res.ok && !res.hasPerson) {
        detectedDescZh = "";
        detectedDescEn = "";
        visionBadgeEl.textContent = "ℹ️ 该图未检测到出镜人物（如为纯家具图，可切换上方含人物的分镜图作定妆锚点，或手动填写穿搭）。";
      } else {
        visionBadgeEl.textContent = "⚠️ 自动识别暂时繁忙，保存时将按定妆锚点图与下方文字强锁人物穿搭。";
      }
      return res;
    }

    if (selectedAnchorUrl && (!detectedDescEn || !curSpec.customText)) {
      autoDetectAnchorCharacter(selectedAnchorUrl, selectedAnchorLabel);
    }

    backdrop.querySelectorAll("[data-char-node-id]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var cid = btn.getAttribute("data-char-node-id");
        var found = candidateNodes.find(function (x) { return x.id === cid; });
        if (!found) return;
        selectedAnchorNodeId = found.id;
        selectedAnchorUrl = found.metadata.content;
        selectedAnchorLabel = found.title || found.id;
        userTouchedCustomInput = false;
        backdrop.querySelectorAll("[data-char-node-id]").forEach(function (b) {
          b.classList.toggle("active", b.getAttribute("data-char-node-id") === cid);
        });
        var noteEl = backdrop.querySelector("#amzssa-char-upload-note");
        if (noteEl) noteEl.style.display = "none";
        autoDetectAnchorCharacter(selectedAnchorUrl, selectedAnchorLabel);
      });
    });

    function onCustomCharPhoto(dUrl, name) {
      selectedAnchorUrl = dUrl;
      selectedAnchorNodeId = "";
      selectedAnchorLabel = name || "自定义模特定妆照";
      userTouchedCustomInput = false;
      backdrop.querySelectorAll("[data-char-node-id]").forEach(function (b) { b.classList.remove("active"); });
      var noteEl = backdrop.querySelector("#amzssa-char-upload-note");
      if (noteEl) {
        noteEl.style.display = "block";
        noteEl.textContent = "✅ 已载入独立定妆照：" + selectedAnchorLabel + "（正在自动提取服装特征...）";
      }
      autoDetectAnchorCharacter(selectedAnchorUrl, selectedAnchorLabel);
    }

    backdrop.querySelector("#amzssa-char-paste-host").appendChild(createPasteBarElement({
      compact: true,
      placeholder: "📋 免下载：点此 Ctrl+V 粘贴模特/首帧人物截图",
      onImage: onCustomCharPhoto,
    }));
    var charFileIn = backdrop.querySelector("#amzssa-char-file");
    backdrop.querySelector("#amzssa-char-pick").addEventListener("click", function (e) { e.stopPropagation(); charFileIn.click(); });
    charFileIn.addEventListener("change", async function (e) {
      var f = e.target && e.target.files && e.target.files[0];
      if (f) onCustomCharPhoto(await fileToDataUrl(f), f.name);
      charFileIn.value = "";
    });

    backdrop.querySelectorAll("[data-char-preset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectedPresetId = btn.getAttribute("data-char-preset") || "follow_frame";
        backdrop.querySelectorAll("[data-char-preset]").forEach(function (b) {
          b.classList.toggle("active", b.getAttribute("data-char-preset") === selectedPresetId);
        });
      });
    });

    backdrop.querySelector("#amzssa-char-clear").addEventListener("click", function () {
      saveCanvasCharacterLockSpec(null);
      closeM();
      setTimeout(syncCanvasFoolproofButtons, 60);
      showToast("已清空当前画布的「人物与穿搭锁」");
    });

    async function commitCharacterLock(alsoResynthEndFrames) {
      var saveBtn = backdrop.querySelector("#amzssa-char-save");
      var resynthBtn = backdrop.querySelector("#amzssa-char-save-resynth");
      if (saveBtn) saveBtn.disabled = true;
      if (resynthBtn) resynthBtn.disabled = true;
      if (saveBtn) saveBtn.textContent = "⏳ 正在识别并绑定全画布定妆锁...";
      try {
        var customTxt = (customInputEl ? customInputEl.value : "").trim();
        if (selectedAnchorUrl && !detectedDescEn) {
          var quickDet = await describeCharacterFromImage(selectedAnchorUrl, selectedAnchorLabel);
          if (quickDet && quickDet.ok && quickDet.hasPerson) {
            detectedDescZh = quickDet.descZh || detectedDescZh;
            detectedDescEn = quickDet.descEn || detectedDescEn;
            if (!customTxt && detectedDescZh) customTxt = detectedDescZh;
          }
        }
        var presetObj = AMZSSA_CHARACTER_PRESETS.find(function (p) { return p.id === selectedPresetId; }) || AMZSSA_CHARACTER_PRESETS[0];
        var nextSpec = {
          enabled: true,
          presetId: selectedPresetId,
          customText: customTxt,
          autoDescZh: detectedDescZh,
          autoDescEn: detectedDescEn,
          labelZh: (customTxt || detectedDescZh) ? (customTxt || detectedDescZh).slice(0, 20) : presetObj.labelZh,
        };
        saveCanvasCharacterLockSpec(nextSpec);
        if (selectedAnchorUrl) {
          var excludeId = selectedAnchorNodeId && selectedAnchorNodeId !== "vc-character-ref" ? selectedAnchorNodeId : "";
          await applyCharacterAnchorToCanvas(selectedAnchorUrl, selectedAnchorLabel, excludeId);
        }
        var rewriteCb = backdrop.querySelector("#amzssa-char-rewrite-prompts");
        var rewrittenCnt = (rewriteCb && rewriteCb.checked) ? syncCharacterLockIntoCanvasPrompts(nextSpec) : 0;

        var resynthCnt = 0;
        if (alsoResynthEndFrames && synthEndNodesOnCanvas.length) {
          var curNodes = ctrl.getNodes() || [];
          var motherNode =
            curNodes.find(function (n) { return n && n.type === "image" && n.metadata && n.metadata.content && (n.id === "vc-mother-sofa" || n.id === "s1-src-photo"); }) ||
            curNodes.find(function (n) { return n && n.type === "image" && n.metadata && n.metadata.content && isRawMotherEndNode(n); }) ||
            null;
          var prodSrc = (motherNode && motherNode.metadata && motherNode.metadata.content) || lastOperatorProductDataUrl || "";
          if (prodSrc) {
            if (saveBtn) saveBtn.textContent = "⏳ 正在按新定妆锁重合成展开尾帧...";
            for (var si = 0; si < synthEndNodesOnCanvas.length; si++) {
              var targetVidId = synthEndNodesOnCanvas[si].metadata.amzssaEndSynthesizedFor;
              try {
                await synthesizeSameRoomExpandedEndFrame(targetVidId, prodSrc, (motherNode && motherNode.title) || "自家本品", { keepPerson: true });
                resynthCnt++;
              } catch (_) {}
            }
          }
        }
        closeM();
        setTimeout(syncCanvasFoolproofButtons, 80);
        showToast(
          "👤 已全画布强锁人物长相与穿搭" +
          (rewrittenCnt ? ("（已同步置顶覆盖 " + rewrittenCnt + " 张分镜提示词卡）") : "") +
          (resynthCnt ? ("，并已重合成 " + resynthCnt + " 张同穿搭展开尾帧") : "") +
          "！后续生图、尾帧与 Flow 视频都将严格保持同人同衣。",
          6000
        );
      } catch (err) {
        showToast("保存人物定妆锁失败：" + String((err && err.message) || err));
        if (saveBtn) {
          saveBtn.disabled = false;
          saveBtn.textContent = "✅ 保存并全画布锁死人物与穿搭";
        }
        if (resynthBtn) resynthBtn.disabled = false;
      }
    }

    backdrop.querySelector("#amzssa-char-save").addEventListener("click", function () {
      commitCharacterLock(false);
    });
    var saveResynthBtn = backdrop.querySelector("#amzssa-char-save-resynth");
    if (saveResynthBtn) {
      saveResynthBtn.addEventListener("click", function () {
        commitCharacterLock(true);
      });
    }
  }

  window.__AMZSSA_OPEN_CHAR_LOCK__ = openCharacterLockModal;

  // =========================================================================
  // 4A-2. ✅ 局部编辑 / 裁剪 / 放大结果一键替换原图并贯穿全流程（v5.36 · ISSUE-REF）
  // =========================================================================
  function isCanvasMaskOverlayNode(node) {
    if (!node || node.type !== "image") return false;
    if (node.metadata && node.metadata.amzssaIsMaskOverlay) return true;
    var t = String(node.title || "").trim();
    return /^(遮罩标注|Mask annotation|遮罩图|Mask)$/i.test(t);
  }

  function resolveEditedParentInfo(node, nodes, conns) {
    if (!node || node.type !== "image") return null;
    if (isCanvasMaskOverlayNode(node)) return null;
    var nodeMap = {};
    (nodes || []).forEach(function (n) { if (n && n.id) nodeMap[n.id] = n; });

    var explicitFrom = String((node.metadata && node.metadata.amzssaEditedFrom) || "").trim();
    var explicitMaskId = String((node.metadata && node.metadata.amzssaMaskNodeId) || "").trim();
    if (explicitFrom && nodeMap[explicitFrom] && nodeMap[explicitFrom].type === "image") {
      return {
        parentNode: nodeMap[explicitFrom],
        maskNode: explicitMaskId && nodeMap[explicitMaskId] ? nodeMap[explicitMaskId] : null,
        editKind: String((node.metadata && node.metadata.amzssaEditKind) || "mask"),
      };
    }

    // Backward-compatible detection for existing local-edit/crop/upscale result cards on already-open canvases
    var inConns = (conns || []).filter(function (c) { return c && c.toNodeId === node.id; });
    if (!inConns.length) return null;
    var inImgs = [];
    var inTexts = [];
    inConns.forEach(function (c) {
      var src = nodeMap[c.fromNodeId];
      if (!src) return;
      if (src.type === "image") inImgs.push(src);
      else if (src.type === "text") inTexts.push(src);
    });

    // Case A: Native mask local-edit creates edges [parentImage -> result] + [遮罩标注 -> result]
    if (inImgs.length === 2) {
      var maskNode = inImgs.find(isCanvasMaskOverlayNode);
      var parentNode = inImgs.find(function (x) { return x !== maskNode; });
      if (maskNode && parentNode && parentNode.id !== node.id) {
        return { parentNode: parentNode, maskNode: maskNode, editKind: "mask" };
      }
    }

    // Case B: Native Crop / Upscale / Quick-Edit single-parent leaf image card
    if (inImgs.length === 1 && inTexts.length === 0) {
      var pNode = inImgs[0];
      if (pNode && pNode.id !== node.id) {
        var title = String(node.title || "");
        var isKnownEditTitle = /(局部编辑结果|Local edit result|Cropped Image|Upscaled Image|裁剪|放大|重绘|局部修改)/i.test(title);
        var outFromSelf = (conns || []).filter(function (c) { return c && c.fromNodeId === node.id; }).length;
        var outFromParent = (conns || []).filter(function (c) { return c && c.fromNodeId === pNode.id && c.toNodeId !== node.id; }).length;
        var isEditGen = Boolean(node.metadata && node.metadata.generationType === "edit");
        if (isKnownEditTitle || (isEditGen && outFromSelf === 0 && outFromParent > 0)) {
          return {
            parentNode: pNode,
            maskNode: null,
            editKind: /Cropped|裁剪/i.test(title) ? "crop" : /Upscaled|放大/i.test(title) ? "upscale" : "edit",
          };
        }
      }
    }
    return null;
  }

  async function propagateEditedImageToWorkflow(editedNodeId, options) {
    var ctrl = window.__AMZSSA_ACTIVE_CANVAS__;
    if (!ctrl || typeof ctrl.getNodes !== "function") {
      throw new Error("画布控制器未就绪，请按 Ctrl+F5 刷新一次");
    }
    var opts = options || {};
    var nodes = ctrl.getNodes() || [];
    var conns = ctrl.getConnections() || [];
    var editedNode = nodes.find(function (n) { return n && n.id === editedNodeId; });
    if (!editedNode || !editedNode.metadata || !editedNode.metadata.content) {
      throw new Error("局部编辑结果卡片尚未生成图片");
    }
    var info = resolveEditedParentInfo(editedNode, nodes, conns);
    if (!info || !info.parentNode) {
      throw new Error("未找到该修改图对应的原图节点");
    }

    var parentId = info.parentNode.id;
    var maskId = info.maskNode ? info.maskNode.id : "";
    var newContent = editedNode.metadata.content;
    var newStorageKey = editedNode.metadata.storageKey;
    var newMime = editedNode.metadata.mimeType || "image/png";
    var newImages = Array.isArray(editedNode.metadata.images) ? editedNode.metadata.images : undefined;
    var newPrimaryId = editedNode.metadata.primaryImageId;

    // 1. Write edited image directly into parent node K (preserving K's id, role, prompt, position & ALL outgoing workflow wires!)
    ctrl.setNodes(function (prev) {
      return prev.map(function (n) {
        if (n.id !== parentId) return n;
        var nextMeta = Object.assign({}, n.metadata, {
          content: newContent,
          storageKey: newStorageKey,
          mimeType: newMime,
          status: "idle",
          errorDetails: undefined,
          amzssaLastPropagatedAt: Date.now(),
        });
        if (newImages) {
          nextMeta.images = newImages;
          nextMeta.primaryImageId = newPrimaryId;
        } else {
          delete nextMeta.images;
          delete nextMeta.primaryImageId;
        }
        return Object.assign({}, n, { metadata: nextMeta });
      });
    });

    // 2. Sync Hero product cache if K is main-product
    if (
      parentId === "vc-mother-sofa" ||
      parentId === "s1-src-photo" ||
      parentId === "s4-main-prod" ||
      (info.parentNode.metadata && info.parentNode.metadata.amzssaRole === "main-product")
    ) {
      try {
        lastOperatorProductDataUrl = await ensureDataUrlImage(newContent, 1280, 0.9);
      } catch (_) {}
    }

    // 3. Optionally sync vc-character-ref (👤 主角定妆锁) + refresh AI vision outfit text
    var syncedChar = false;
    if (opts.syncCharacterAnchor) {
      var latestNodes = ctrl.getNodes() || [];
      var charNode = latestNodes.find(function (n) {
        return n && n.type === "image" && (n.id === "vc-character-ref" || (n.metadata && n.metadata.amzssaRole === "character-cast"));
      });
      if (charNode && charNode.id !== parentId) {
        ctrl.setNodes(function (prev) {
          return prev.map(function (n) {
            if (n.id !== charNode.id) return n;
            var nextMeta = Object.assign({}, n.metadata, {
              content: newContent,
              storageKey: newStorageKey,
              mimeType: newMime,
              status: "idle",
              errorDetails: undefined,
            });
            if (newImages) {
              nextMeta.images = newImages;
              nextMeta.primaryImageId = newPrimaryId;
            }
            return Object.assign({}, n, { metadata: nextMeta });
          });
        });
        syncedChar = true;
      }
      var curCharSpec = getCanvasCharacterLockSpec();
      if (curCharSpec && curCharSpec.enabled) {
        try {
          var det = await describeCharacterFromImage(newContent, info.parentNode.title || "");
          if (det && det.ok && det.hasPerson && (det.descZh || det.descEn)) {
            curCharSpec.autoDescZh = det.descZh || curCharSpec.autoDescZh;
            curCharSpec.autoDescEn = det.descEn || curCharSpec.autoDescEn;
            saveCanvasCharacterLockSpec(curCharSpec);
            syncCharacterLockIntoCanvasPrompts(curCharSpec);
          }
        } catch (_) {}
      }
    }

    // 4. Collect downstream workflow nodes wired from parentId BEFORE cleanup
    var afterNodes = ctrl.getNodes() || [];
    var afterConns = ctrl.getConnections() || [];
    var removeNodeIds = {};
    if (opts.cleanupTempNodes !== false) {
      removeNodeIds[editedNodeId] = true;
      if (maskId) {
        var maskOtherOut = afterConns.some(function (c) {
          return c && c.fromNodeId === maskId && c.toNodeId !== editedNodeId;
        });
        if (!maskOtherOut) removeNodeIds[maskId] = true;
      }
      ctrl.setConnections(function (prev) {
        return prev.filter(function (c) {
          return c && !removeNodeIds[c.fromNodeId] && !removeNodeIds[c.toNodeId];
        });
      });
      ctrl.setNodes(function (prev) {
        return prev.filter(function (n) { return n && !removeNodeIds[n.id]; });
      });
    }

    var finalNodes = ctrl.getNodes() || [];
    var finalConns = ctrl.getConnections() || [];
    var finalNodeMap = {};
    finalNodes.forEach(function (n) { if (n && n.id) finalNodeMap[n.id] = n; });
    var downstreamNodes = finalConns
      .filter(function (c) { return c && c.fromNodeId === parentId; })
      .map(function (c) { return finalNodeMap[c.toNodeId]; })
      .filter(Boolean);

    // 5. Optional hands-free cascade: re-synthesize stale end-frames & re-run downstream image nodes
    var resynthedEndCnt = 0;
    var rerunImgCnt = 0;
    if (opts.rerunDownstream) {
      var downstreamVids = downstreamNodes.filter(function (d) { return d.type === "video"; });
      var motherNode =
        finalNodes.find(function (n) { return n && n.type === "image" && n.metadata && n.metadata.content && (n.id === "vc-mother-sofa" || n.id === "s1-src-photo"); }) ||
        finalNodes.find(function (n) { return n && n.type === "image" && n.metadata && n.metadata.content && isRawMotherEndNode(n); }) ||
        null;
      var prodSrc = (motherNode && motherNode.metadata && motherNode.metadata.content) || lastOperatorProductDataUrl || "";
      if (prodSrc) {
        for (var vi = 0; vi < downstreamVids.length; vi++) {
          var vNode = downstreamVids[vi];
          var hasSynthEnd = finalNodes.some(function (n) {
            return n && n.type === "image" && n.metadata && n.metadata.amzssaEndSynthesizedFor === vNode.id;
          });
          if (hasSynthEnd) {
            try {
              await synthesizeSameRoomExpandedEndFrame(vNode.id, prodSrc, (motherNode && motherNode.title) || "自家本品");
              resynthedEndCnt++;
            } catch (_) {}
          }
        }
      }
      var downstreamImgs = downstreamNodes.filter(function (d) {
        return d.type === "image" && d.id !== editedNodeId && !isCanvasMaskOverlayNode(d);
      });
      downstreamImgs.forEach(function (imgN, idx) {
        rerunImgCnt++;
        setTimeout(function () {
          triggerOneClickNodeRun(imgN.id);
        }, idx * 300);
      });
    }

    if (ctrl.clearSelection) {
      try { ctrl.clearSelection(); } catch (_) {}
    }
    setTimeout(syncCanvasFoolproofButtons, 100);
    return {
      parentId: parentId,
      parentTitle: info.parentNode.title || parentId,
      syncedChar: syncedChar,
      cleanedCount: Object.keys(removeNodeIds).length,
      downstreamCount: downstreamNodes.length,
      resynthedEndCnt: resynthedEndCnt,
      rerunImgCnt: rerunImgCnt,
    };
  }

  window.__AMZSSA_PROPAGATE_EDIT__ = propagateEditedImageToWorkflow;

  function openPropagateEditModal(editedNodeId) {
    var ctrl = window.__AMZSSA_ACTIVE_CANVAS__;
    if (!ctrl || typeof ctrl.getNodes !== "function") {
      showToast("画布控制器未就绪，请按 Ctrl+F5 刷新一次");
      return;
    }
    var nodes = ctrl.getNodes() || [];
    var conns = ctrl.getConnections() || [];
    var editedNode = nodes.find(function (n) { return n && n.id === editedNodeId; });
    if (!editedNode || !editedNode.metadata || !editedNode.metadata.content) {
      showToast("该修改卡片暂无成品图，请等出图完成后再替换贯穿");
      return;
    }
    var info = resolveEditedParentInfo(editedNode, nodes, conns);
    if (!info || !info.parentNode) {
      showToast("未检测到关联的原图节点");
      return;
    }
    closeActiveModals();

    var parentNode = info.parentNode;
    var nodeMap = {};
    nodes.forEach(function (n) { if (n && n.id) nodeMap[n.id] = n; });
    var downstream = conns
      .filter(function (c) { return c && c.fromNodeId === parentNode.id && c.toNodeId !== editedNodeId; })
      .map(function (c) { return nodeMap[c.toNodeId]; })
      .filter(function (d) { return d && !isCanvasMaskOverlayNode(d); });

    var charNode = nodes.find(function (n) {
      return n && n.type === "image" && (n.id === "vc-character-ref" || (n.metadata && n.metadata.amzssaRole === "character-cast"));
    });
    var shouldOfferCharSync = Boolean(
      (charNode && charNode.id !== parentNode.id) ||
      parentNode.id === "vc-gen-img-1" ||
      downstream.some(function (d) { return d.type === "video"; })
    );
    var defaultCharSync = Boolean(
      charNode && charNode.id !== parentNode.id && (
        parentNode.id === "vc-gen-img-1" ||
        downstream.some(function (d) { return d.type === "video"; }) ||
        Boolean(getCanvasCharacterLockSpec())
      )
    );
    var hasAutoRerunTargets = downstream.some(function (d) {
      if (d.type === "image") return true;
      if (d.type === "video") {
        return nodes.some(function (x) { return x && x.metadata && x.metadata.amzssaEndSynthesizedFor === d.id; });
      }
      return false;
    });

    function escP(s) {
      return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    var downstreamChipsHtml = downstream.length
      ? downstream.map(function (d) {
          var icon = d.type === "video" ? "🎬 " : d.type === "text" ? "🧠 " : "🖼️ ";
          return '<span class="amzssa-propagate-chip">' + icon + escP(String(d.title || d.id).slice(0, 22)) + "</span>";
        }).join("")
      : '<span style="font-size:12px;opacity:.75;">当前原图暂未连向下游卡片（替换后原位置与后续连线将直接生效）</span>';

    var kindLabel = info.editKind === "crop" ? "裁剪图" : info.editKind === "upscale" ? "高清放大图" : "局部编辑修改图";
    var backdrop = document.createElement("div");
    backdrop.className = "amzssa-modal-backdrop";
    backdrop.id = "amzssa-active-modal";
    backdrop.innerHTML =
      '<div class="amzssa-modal-card" style="max-width:620px;">' +
      '  <div class="amzssa-modal-header">' +
      '    <div class="amzssa-modal-title">✅ 替换原图并贯穿全流程（解决局部编辑断链）</div>' +
      '    <button type="button" class="amzssa-close-btn" id="amzssa-m-close">×</button>' +
      "  </div>" +
      '  <div style="font-size:12.5px;opacity:.85;line-height:1.6;margin-bottom:10px;">' +
      "    原生「局部编辑 / 裁剪 / 放大」只会生成一张独立副卡。点击下方确认后，系统会把这张<b>" + escP(kindLabel) + "</b>直接写回原节点「<b>" + escP(parentNode.title || parentNode.id) + "</b>」，<b>100% 保留原有连线</b>，让后续所有视频、尾帧与套图直接沿用修改后的新图！" +
      "  </div>" +
      '  <div class="amzssa-propagate-preview-row">' +
      '    <div class="amzssa-propagate-thumb-box">' +
      '      <img src="' + escP((parentNode.metadata && parentNode.metadata.content) || "") + '" alt="before" />' +
      '      <div class="amzssa-propagate-thumb-label">修改前原图：' + escP(parentNode.title || parentNode.id) + "</div>" +
      "    </div>" +
      '    <div class="amzssa-propagate-arrow">→</div>' +
      '    <div class="amzssa-propagate-thumb-box">' +
      '      <img src="' + escP(editedNode.metadata.content) + '" alt="after" />' +
      '      <div class="amzssa-propagate-thumb-label" style="color:var(--amzssa-text-emerald);">新图写回贯穿：' + escP(editedNode.title || kindLabel) + "</div>" +
      "    </div>" +
      "  </div>" +
      '  <div style="font-size:12px;font-weight:700;">🔗 替换后将自动贯穿生效的下游节点（共 ' + downstream.length + ' 处）：</div>' +
      '  <div class="amzssa-propagate-downstream-list">' + downstreamChipsHtml + "</div>" +
      (shouldOfferCharSync
        ? '  <label style="display:flex;align-items:center;gap:6px;font-size:12px;cursor:pointer;margin-bottom:7px;color:var(--amzssa-ink-1);">' +
          '    <input type="checkbox" id="amzssa-prop-sync-char"' + (defaultCharSync ? " checked" : "") + " />" +
          "    <span>👤 同步更新「主角定妆锁」锚点图并刷新 AI 穿搭特征（让全片分镜同步跟随新修改图）</span>" +
          "  </label>"
        : "") +
      '  <label style="display:flex;align-items:center;gap:6px;font-size:12px;cursor:pointer;margin-bottom:12px;color:var(--amzssa-ink-1);">' +
      '    <input type="checkbox" id="amzssa-prop-cleanup" checked />' +
      "    <span>🧹 写回成功后自动清理临时「遮罩标注」与本次局部编辑副卡，保持画布整洁</span>" +
      "  </label>" +
      '  <div id="amzssa-prop-status" style="font-size:12px;color:var(--amzssa-text-amber);margin-bottom:8px;display:none;"></div>' +
      '  <div class="amzssa-action-row">' +
      '    <button type="button" class="amzssa-action-btn" id="amzssa-prop-cancel">取消</button>' +
      (hasAutoRerunTargets
        ? '    <button type="button" class="amzssa-action-btn" id="amzssa-prop-confirm-rerun">⚡ 替换贯穿 + 自动同步重出下游图/尾帧</button>'
        : "") +
      '    <button type="button" class="amzssa-action-btn primary" id="amzssa-prop-confirm-btn">✅ 立即替换原图并贯穿全流程</button>' +
      "  </div>" +
      "</div>";

    document.body.appendChild(backdrop);
    var closeP = function () { backdrop.remove(); };
    backdrop.querySelector("#amzssa-m-close").addEventListener("click", closeP);
    backdrop.querySelector("#amzssa-prop-cancel").addEventListener("click", closeP);
    backdrop.addEventListener("click", function (e) { if (e.target === backdrop) closeP(); });

    async function runPropagate(rerunDownstream) {
      var confirmBtn = backdrop.querySelector("#amzssa-prop-confirm-btn");
      var rerunBtn = backdrop.querySelector("#amzssa-prop-confirm-rerun");
      var statusEl = backdrop.querySelector("#amzssa-prop-status");
      if (confirmBtn) confirmBtn.disabled = true;
      if (rerunBtn) rerunBtn.disabled = true;
      if (statusEl) {
        statusEl.style.display = "block";
        statusEl.textContent = rerunDownstream
          ? "⏳ 正在写回原图并同步刷新下游关联图/尾帧..."
          : "⏳ 正在把修改后的新图写回原节点并贯穿全流程...";
      }
      try {
        var syncCharCb = backdrop.querySelector("#amzssa-prop-sync-char");
        var cleanupCb = backdrop.querySelector("#amzssa-prop-cleanup");
        var res = await propagateEditedImageToWorkflow(editedNodeId, {
          syncCharacterAnchor: Boolean(syncCharCb && syncCharCb.checked),
          cleanupTempNodes: cleanupCb ? Boolean(cleanupCb.checked) : true,
          rerunDownstream: Boolean(rerunDownstream),
        });
        closeP();
        showToast(
          "✅ 已将修改后的图片成功写回「" + res.parentTitle + "」并贯穿至 " + res.downstreamCount + " 个下游节点" +
          (res.syncedChar ? "（已同步更新主角定妆锁）" : "") +
          (res.resynthedEndCnt ? ("，已重合成 " + res.resynthedEndCnt + " 张尾帧") : "") +
          (res.rerunImgCnt ? ("，已自动启动 " + res.rerunImgCnt + " 张下游图重绘") : "") +
          "！",
          6500
        );
      } catch (err) {
        if (statusEl) statusEl.textContent = "❌ 替换失败：" + String((err && err.message) || err);
        if (confirmBtn) confirmBtn.disabled = false;
        if (rerunBtn) rerunBtn.disabled = false;
      }
    }

    backdrop.querySelector("#amzssa-prop-confirm-btn").addEventListener("click", function () {
      runPropagate(false);
    });
    var rerunBtnEl = backdrop.querySelector("#amzssa-prop-confirm-rerun");
    if (rerunBtnEl) {
      rerunBtnEl.addEventListener("click", function () {
        runPropagate(true);
      });
    }
  }

  window.__AMZSSA_OPEN_PROPAGATE_EDIT__ = openPropagateEditModal;

  function openVideoEndFrameLockModal(videoNodeId) {
    var ctrl = window.__AMZSSA_ACTIVE_CANVAS__;
    if (!ctrl || typeof ctrl.getNodes !== "function") {
      showToast("画布控制器未就绪，请按 Ctrl+F5 刷新一次");
      return;
    }
    closeActiveModals();
    var nodes = ctrl.getNodes() || [];
    var conns = ctrl.getConnections() || [];
    var vidNode = nodes.find(function (n) { return n.id === videoNodeId; });
    if (!vidNode) return;
    var info = getCanvasVideoImageConnections(videoNodeId, nodes, conns);
    var startId = info.startNode ? info.startNode.id : "";
    var curEndId = info.endNode ? info.endNode.id : "";
    var curVidRatio = getCanvasVideoNodeRatio(vidNode);

    // Find hero product mother photo on canvas (or last uploaded)
    var motherNode =
      nodes.find(function (n) {
        return n && n.type === "image" && n.metadata && n.metadata.content && (n.id === "vc-mother-sofa" || n.id === "s1-src-photo");
      }) ||
      nodes.find(function (n) {
        return n && n.type === "image" && n.metadata && n.metadata.content && isRawMotherEndNode(n);
      }) ||
      null;
    var synthProductSrc = (motherNode && motherNode.metadata && motherNode.metadata.content) || lastOperatorProductDataUrl || "";
    var synthProductLabel = (motherNode && motherNode.title) || lastOperatorProductName || "自家产品母图";

    // Build candidate target end-frame image nodes (prioritize synthesized/same-scene downstream images first, demote raw mother photos)
    var incomingMap = {};
    conns.forEach(function (c) { incomingMap[c.toNodeId] = true; });
    var candidates = nodes
      .filter(function (n) {
        if (!n || n.type !== "image") return false;
        if (n.id === startId) return false;
        if (String(n.id || "").indexOf("vc-ref-") === 0) return false;
        if (n.id === "vc-custom-scene" || (n.metadata && n.metadata.amzssaRole === "comp-scene")) return false;
        return true;
      })
      .sort(function (a, b) {
        var score = function (n) {
          var s = 0;
          if (n.metadata && n.metadata.amzssaEndSynthesized) s += 80;
          if (String(n.id || "").indexOf("vc-gen-img-") === 0) s += 50;
          else if (incomingMap[n.id]) s += 35;
          if (n.metadata && n.metadata.content) s += 15;
          if (isRawMotherEndNode(n)) s -= 25;
          return s;
        };
        return score(b) - score(a);
      });

    var backdrop = document.createElement("div");
    backdrop.className = "amzssa-modal-backdrop";
    backdrop.id = "amzssa-active-modal";

    function escE(s) {
      return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    var hasStartImg = Boolean(info.startNode && info.startNode.metadata && info.startNode.metadata.content);

    backdrop.innerHTML =
      '<div class="amzssa-modal-card">' +
      '  <div class="amzssa-modal-header">' +
      '    <div class="amzssa-modal-title">🎯 锁定视频【同场景展开尾帧】（彻底解决开箱回弹产品变形）</div>' +
      '    <button type="button" class="amzssa-close-btn" id="amzssa-m-close">×</button>' +
      "  </div>" +
      '  <div class="amzssa-ef-synth-box" id="amzssa-ef-synth-box">' +
      '    <div style="font-size:13px;font-weight:700;color:var(--amzssa-text-emerald);margin-bottom:5px;">✨ 强烈推荐：AI 一键合成「同房间 + ' + curVidRatio + ' 同画幅」完全展开尾帧图（约 12 秒）</div>' +
      '    <div style="font-size:12px;opacity:.86;line-height:1.6;margin-bottom:9px;">' +
      "      <b>为什么直接锁【母图/白底宽图】产品还是会变形？</b>因为横版白底/工厂展厅母图塞进 " + curVidRatio + " 竖屏客厅视频尾帧时，Flow 会把左右扶手裁掉且硬切房间！点下方按钮，AI 自动把<b>你家母图产品 100% 原样放入当前首帧的同一个客厅与 " + curVidRatio + " 构图里</b>当尾帧，开箱回弹零变形！" +
      "    </div>" +
      '    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:7px;">' +
      (synthProductSrc ? '<img id="amzssa-ef-synth-thumb" src="' + escE(synthProductSrc) + '" style="width:68px;height:48px;object-fit:cover;border-radius:7px;border:1px solid rgba(52,211,153,.5);background:#fff;" />' : "") +
      '      <button type="button" class="amzssa-action-btn primary" id="amzssa-ef-synth-btn"' + (!hasStartImg ? " disabled" : "") + '>' +
      (synthProductSrc
        ? "✨ 立即用【" + escE(synthProductLabel.slice(0, 14)) + " + 当前首帧客厅】合成 " + curVidRatio + " 防挤扁精准尾帧"
        : "✨ 请先在画布左侧上传自家产品母图（或点下方点选）") +
      "      </button>" +
      "    </div>" +
      '    <label style="display:flex;align-items:center;gap:6px;font-size:12px;cursor:pointer;color:var(--amzssa-text-amber);">' +
      '      <input type="checkbox" id="amzssa-ef-keep-person" checked />' +
      "      <span>😲 保留首帧人物并在尾帧呈现「瞪眼张嘴捂脸」夸张惊喜反应（爆款开箱钩子必勾 · 严禁把宽沙发在 9:16 挤成高方墩）</span>" +
      "    </label>" +
      '    <div id="amzssa-ef-synth-status" style="font-size:12px;margin-top:6px;color:var(--amzssa-text-amber);display:none;"></div>' +
      "  </div>" +
      '  <div style="font-size:12px;font-weight:700;margin-bottom:6px;">📌 或点选当前画布里的一张图片设为尾帧（优先选同场景展开图，点白底母图将自动为您合成同客厅尾帧）：</div>' +
      '  <div class="amzssa-endframe-grid" id="amzssa-ef-grid"></div>' +
      '  <div class="amzssa-dropzone active-paste" id="amzssa-ef-drop" style="padding:12px;margin-bottom:10px;">' +
      '    <span class="amzssa-drop-badge" style="background:rgba(56,189,248,.18);color:var(--amzssa-text-sky);">或直接粘贴 / 上传一张新的【同场景展开尾帧图】</span>' +
      '    <div id="amzssa-ef-paste-host" style="width:100%;max-width:480px;margin:6px auto 4px;"></div>' +
      '    <button type="button" class="amzssa-inline-pick-btn" id="amzssa-ef-pick">📁 从电脑选择尾帧图</button>' +
      '    <input type="file" id="amzssa-ef-file" accept="image/*" style="display:none" />' +
      "  </div>" +
      '  <div class="amzssa-action-row">' +
      (curEndId ? '    <button type="button" class="amzssa-action-btn" id="amzssa-ef-unbind">× 解除尾帧锁定（恢复单首帧运镜）</button>' : "") +
      '    <button type="button" class="amzssa-action-btn" id="amzssa-ef-cancel">关闭</button>' +
      "  </div>" +
      "</div>";

    document.body.appendChild(backdrop);

    function cleanup() {
      window.removeEventListener("paste", onPasteEf);
      backdrop.remove();
    }
    backdrop.querySelector("#amzssa-m-close").addEventListener("click", cleanup);
    backdrop.querySelector("#amzssa-ef-cancel").addEventListener("click", cleanup);
    backdrop.addEventListener("click", function (e) { if (e.target === backdrop) cleanup(); });

    var synthBtn = backdrop.querySelector("#amzssa-ef-synth-btn");
    var synthStatus = backdrop.querySelector("#amzssa-ef-synth-status");

    async function runSynthesizeFlow(srcUrl, srcLabel) {
      if (!hasStartImg) {
        showToast("⚠️ 请先生成或上传该视频左侧的【首帧场景图】，再合成同客厅展开尾帧！", 4800);
        return;
      }
      if (!srcUrl) {
        showToast("⚠️ 尚未检测到自家产品母图，请在左侧上传自家沙发母图或在下方粘贴母图！", 4800);
        return;
      }
      if (synthBtn) synthBtn.disabled = true;
      if (synthStatus) {
        synthStatus.style.display = "block";
        synthStatus.textContent = "⏳ 正在将【" + srcLabel + "】100% 锁轮廓融入当前首帧客厅（" + curVidRatio + "），约 12～18 秒...";
      }
      try {
        var keepPersonCb = backdrop.querySelector("#amzssa-ef-keep-person");
        var keepPersonVal = keepPersonCb ? Boolean(keepPersonCb.checked) : true;
        await synthesizeSameRoomExpandedEndFrame(videoNodeId, srcUrl, srcLabel, { keepPerson: keepPersonVal });
        cleanup();
        showToast("✅ 已 AI 合成【防挤扁同客厅 " + curVidRatio + " 展开尾帧】并自动锁定！现在点视频卡「🔄 重新生成」即可 100% 还原产品形状与人物惊喜反应。", 6800);
      } catch (err) {
        if (synthStatus) {
          synthStatus.textContent = "❌ 合成失败：" + translateErrorMessage(err && err.message ? err.message : String(err));
        }
        if (synthBtn) synthBtn.disabled = false;
      }
    }

    if (synthBtn) {
      synthBtn.addEventListener("click", function () {
        runSynthesizeFlow(synthProductSrc, synthProductLabel);
      });
    }

    var grid = backdrop.querySelector("#amzssa-ef-grid");
    if (!candidates.length) {
      grid.innerHTML = '<div class="amzssa-info-card" style="grid-column:1/-1;">画布里暂无其他可选图片节点，请点上方「✨ AI 一键合成」或在下方粘贴展开成品图作为尾帧。</div>';
    } else {
      candidates.forEach(function (cand) {
        var isRawMother = isRawMotherEndNode(cand);
        var isSameSceneGood = Boolean((cand.metadata && cand.metadata.amzssaEndSynthesized) || String(cand.id || "").indexOf("vc-gen-img-") === 0);
        var card = document.createElement("div");
        card.className = "amzssa-endframe-card" + (cand.id === curEndId ? " active" : "") + (isRawMother ? " warn-mother" : "");
        card.setAttribute("data-ef-node-id", cand.id);
        var imgSrc = cand.metadata && cand.metadata.content ? cand.metadata.content : "";
        var thumbHtml = imgSrc
          ? '<img class="amzssa-endframe-thumb" src="' + escE(imgSrc) + '" alt="endframe" />'
          : '<div class="amzssa-endframe-thumb">待生图（点生成视频时会自动先出此图）</div>';
        var badgeHtml = isSameSceneGood
          ? '<div style="font-size:12px;color:var(--amzssa-text-emerald);font-weight:700;">✅ 同场景推荐</div>'
          : isRawMother
            ? '<div style="font-size:12px;color:var(--amzssa-text-amber);font-weight:700;line-height:1.35;">⚠️ 白底/异画幅母图（点击自动合成同客厅 ' + curVidRatio + ' 尾帧防变形）</div>'
            : "";
        card.innerHTML =
          thumbHtml +
          '<div class="amzssa-endframe-title">' + escE(cand.title || cand.id) + "</div>" +
          badgeHtml +
          (cand.id === curEndId ? '<div style="font-size:12px;color:var(--amzssa-text-emerald);font-weight:700;">✅ 当前已锁定尾帧</div>' : "") +
          (isRawMother ? '<button type="button" class="amzssa-ef-raw-link" data-raw-bind="1">仅强制原图直连</button>' : "");
        card.addEventListener("click", function (ev) {
          if (ev.target && ev.target.closest && ev.target.closest("[data-raw-bind]")) {
            ev.stopPropagation();
            if (typeof ctrl.patchNodeMeta === "function") {
              ctrl.patchNodeMeta(cand.id, { amzssaEndForceRaw: true });
            }
            if (bindCanvasVideoEndFrame(videoNodeId, cand.id)) {
              cleanup();
              showToast("⚠️ 已强制直连原图作为尾帧（已自动开启画幅防裁切保护）。", 5200);
            }
            return;
          }
          if (isRawMother && imgSrc && hasStartImg) {
            runSynthesizeFlow(imgSrc, cand.title || "自家母图");
            return;
          }
          if (bindCanvasVideoEndFrame(videoNodeId, cand.id)) {
            cleanup();
            showToast("✅ 已将【" + (cand.title || cand.id) + "】锁为展开尾帧！现在点该视频卡「🔄 重新生成 / 生成视频」即按首尾双帧精确回弹还原形状。", 6000);
          }
        });
        grid.appendChild(card);
      });
    }

    async function createCustomEndFrameAndBind(dataUrl, label) {
      var curNodes = ctrl.getNodes() || [];
      var curVid = curNodes.find(function (n) { return n.id === videoNodeId; });
      var vx = (curVid && curVid.position && curVid.position.x) || 1980;
      var vy = (curVid && curVid.position && curVid.position.y) || 40;
      var newId = "amzssa-end-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 5);
      var newNode = {
        id: newId,
        type: "image",
        title: "🎯 展开目标尾帧：" + (label || "本品展开图"),
        position: { x: vx, y: vy + 270 },
        width: 280,
        height: 195,
        metadata: { content: "", status: "idle", amzssaRole: "main-product" },
      };
      ctrl.setNodes(function (prev) { return prev.concat([newNode]); });
      var f = dataUrlToFile(dataUrl, "amzssa-end-frame");
      if (f) {
        await uploadFileIntoCanvasNode(newId, f);
      }
      bindCanvasVideoEndFrame(videoNodeId, newId);
      cleanup();
      showToast("✅ 已新建并锁定【展开目标尾帧】！现在点该视频卡「🔄 重新生成 / 生成视频」即可 100% 还原产品形状。", 6000);
    }

    var efPasteHost = backdrop.querySelector("#amzssa-ef-paste-host");
    if (efPasteHost) {
      efPasteHost.appendChild(createPasteBarElement({
        compact: true,
        placeholder: "📋 免下载：点此 Ctrl+V 或右键粘贴展开成品尾帧图/链接",
        onImage: function (dUrl, name) { createCustomEndFrameAndBind(dUrl, name || "展开成品图"); },
      }));
    }
    var efFile = backdrop.querySelector("#amzssa-ef-file");
    backdrop.querySelector("#amzssa-ef-pick").addEventListener("click", function (e) { e.stopPropagation(); efFile.click(); });
    backdrop.querySelector("#amzssa-ef-drop").addEventListener("click", function (e) {
      if (e.target && e.target.closest && e.target.closest(".amzssa-paste-bar, button, input")) return;
      efFile.click();
    });
    efFile.addEventListener("change", async function (e) {
      var f = e.target.files && e.target.files[0];
      if (f) await createCustomEndFrameAndBind(await fileToDataUrl(f), f.name);
      efFile.value = "";
    });

    var unbindBtn = backdrop.querySelector("#amzssa-ef-unbind");
    if (unbindBtn) {
      unbindBtn.addEventListener("click", function () {
        bindCanvasVideoEndFrame(videoNodeId, "");
        cleanup();
        showToast("已解除尾帧锁定，恢复单首帧自由运镜模式");
      });
    }

    async function onPasteEf(e) {
      if (!document.getElementById("amzssa-active-modal")) {
        window.removeEventListener("paste", onPasteEf);
        return;
      }
      if (e.target && e.target.closest && e.target.closest(".amzssa-paste-bar")) return;
      if (isTextEditingElement(e.target)) return;
      try {
        var res = await extractImageFromClipboardData(e.clipboardData);
        if (res && res.dataUrl) {
          e.preventDefault();
          await createCustomEndFrameAndBind(res.dataUrl, res.sourceName || "粘贴的尾帧图");
        }
      } catch (err) {
        showToast("粘贴图片失败：" + (err && err.message ? err.message : String(err)), 4500);
      }
    }
    window.addEventListener("paste", onPasteEf);
  }

  // =========================================================================
  // 4B. 🔥 画布视频卡一键【爆款钩子强化 + 清理冲突死板词】（v5.22 · ISSUE-REF）
  // =========================================================================
  var AMZSSA_XIAXIA_PHYSICS_CHIPS = [
    {
      id: "souffle_rise",
      label: "立体饱满质感呈现",
      zhMetaphor: "真空膜划开瞬间，30D海绵像刚出炉舒芙蕾由内向外饱满鼓胀定型",
      desc: "夏夏 28 字物理比喻：『真空膜划开瞬间，30D海绵像刚出炉舒芙蕾由内向外饱满鼓胀定型』，根治开箱视频软塌瘪腰",
      en: "PHYSICAL METAPHOR — 30D SOUFFLÉ OVEN-RISE: The instant the vacuum film parts, the compressed 30D high-density boneless foam core breathes in deeply and swells upward and outward like a freshly baked soufflé rising steadily to full, taut, plump architectural volume with zero limpness or sagging.",
      defaultOn: true,
    },
    {
      id: "slingshot_unfurl",
      label: "弹弓破袋蓄力舒展",
      zhMetaphor: "包装开箱状态像拉满的弹弓破袋释放蓄力，向两侧舒展并在地毯稳稳刹停",
      desc: "夏夏 28 字物理比喻：『包装开箱状态像拉满的弹弓破袋释放蓄力，向两侧舒展并在地毯稳稳刹停』，增强前 3 秒蓄力破袋张力",
      en: "PHYSICAL METAPHOR — SLINGSHOT RELEASE & TRAMPOLINE CATCH: The tightly rolled sofa releases stored elastic energy like a drawn slingshot the instant the seal breaks, unfurling briskly across the area rug and settling smoothly into its wide low-slung final silhouette as if softly caught by a trampoline.",
      defaultOn: false,
    },
    {
      id: "waterbed_rebound",
      label: "水床波纹阻尼回顶",
      zhMetaphor: "手掌深压坐垫像厚水床漾开一圈柔波，松手瞬间带阻尼秒回平挺原状",
      desc: "夏夏 28 字物理比喻：『手掌深压坐垫像厚水床漾开一圈柔波，松手瞬间带阻尼秒回平挺原状』，直击高密度海绵支撑卖点",
      en: "PHYSICAL METAPHOR — WATERBED DAMPED RIPPLE REBOUND: Under firm hand pressure the plush cushion yields with rich hydraulic damping like a thick luxury waterbed sending one soft fabric ripple outward, then snaps briskly back to a crisp, wrinkle-free taut surface the moment the hand lifts.",
      defaultOn: false,
    },
  ];

  var AMZSSA_VIDEO_HOOK_BOOSTERS = [
    {
      id: "souffle_rise",
      label: "立体饱满质感呈现",
      badge: "夏夏物理比喻",
      desc: "28字心法：真空膜划开瞬间，30D海绵像刚出炉舒芙蕾由内向外饱满鼓胀定型（防软塌）",
      en: AMZSSA_XIAXIA_PHYSICS_CHIPS[0].en,
      defaultOn: true,
    },
    {
      id: "slingshot_unfurl",
      label: "弹弓破袋蓄力舒展",
      badge: "夏夏物理比喻",
      desc: "28字心法：包装开箱状态像拉满的弹弓破袋释放蓄力，向两侧舒展并在地毯稳稳刹停",
      en: AMZSSA_XIAXIA_PHYSICS_CHIPS[1].en,
      defaultOn: false,
    },
    {
      id: "waterbed_rebound",
      label: "水床波纹阻尼回顶",
      badge: "夏夏物理比喻",
      desc: "28字心法：手掌深压坐垫像厚水床漾开一圈柔波，松手瞬间带阻尼秒回平挺原状",
      en: AMZSSA_XIAXIA_PHYSICS_CHIPS[2].en,
      defaultOn: false,
    },
    {
      id: "flower_bloom",
      label: "沙发像花一样绽放展开",
      desc: "真空卷破膜瞬间向四周如花瓣盛开般强力舒展回弹 → 精准定型为尾帧本品宽扁轮廓",
      en: "VIRAL FLOWER-BLOOM UNBOXING HOOK: As soon as the vacuum plastic wrap splits open, the compact modern upholstered sofa roll rapidly bursts, unfurls, and blooms outward radially like a flower opening petal-by-petal in dramatic, thrilling speed-ramp foam decompression, expanding smoothly into 100% of the exact wide low-slung sofa silhouette of the target End frame with zero horizontal squashing.",
      defaultOn: true,
    },
    {
      id: "exaggerated_face",
      label: "人物夸张震惊表情",
      desc: "瞪大双眼、张大嘴惊叹 OMG、双手捂脸不敢相信 → 兴奋扑坐体验弹性",
      en: "VIRAL EXAGGERATED HUMAN REACTION HOOK: The person standing beside the sofa reacts with dramatic, expressive TikTok-style astonishment — eyes popping wide open, jaw dropping in stunned disbelief, both hands flying up to her cheeks/mouth in amazed shock, then breaking into a huge delighted grin and joyfully leaning/flopping onto the plush newly bloomed sofa.",
      defaultOn: true,
    },
    {
      id: "scale_contrast",
      label: "瘦小真空卷 → 宽大沙发 5 倍反差",
      desc: "强调小体积包装开箱状态瞬间暴涨成宽大饱满全尺寸沙发的视觉反差冲击",
      en: "DRAMATIC SCALE-CONTRAST HOOK: Emphasize the jaw-dropping visual contrast from a compact slim upright vacuum roll into a full-size wide generous living room sofa filling the area rug with authentic low-back proportions.",
      defaultOn: false,
    },
    {
      id: "plush_bounce",
      label: "高质感饱满深压秒回顶",
      desc: "按压/坐下瞬间柔软下陷并立刻 Q 弹回顶，直击海绵支撑力卖点",
      en: "HIGH-RESILIENCE FOAM REBOUND HOOK: Showcase tangible 30D high-density foam springiness — plush cloud-like give under weight followed by crisp, instant elastic rebound.",
      defaultOn: false,
    },
  ];

  function stripContradictoryStaticRules(text) {
    return String(text || "")
      .replace(/FIXED\s+PRODUCT\s+RULE[:：\s]*(?:Fixed\s+product\s+rule[:：\s]*)?[^.\n。]*(?:completely\s+unchanged|never\s+changes?\s+shape|remains\s+unchanged)[^.\n。]*[.。]?/gi, "")
      .replace(/\bIt\s+never\s+changes?\s+shape[^.\n。]*[.。]?/gi, "")
      .replace(/\bThe\s+AMZSSA\s+sofa\s+remains\s+completely\s+unchanged\s+in\s+every\s+frame[.。]?/gi, "")
      .replace(/\bsmooth\s+slow\s+motion\b/gi, "weighted tactile real-time physics")
      .replace(/\[VIRAL\s+HOOK\s+BOOST\][\s\S]*?(?=\n\n|$)/gi, "")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  function openVideoHookBoosterModal(videoNodeId) {
    var ctrl = window.__AMZSSA_ACTIVE_CANVAS__;
    if (!ctrl || typeof ctrl.getNodes !== "function") {
      showToast("画布控制器未就绪，请按 Ctrl+F5 刷新一次");
      return;
    }
    closeActiveModals();
    var nodes = ctrl.getNodes() || [];
    var conns = ctrl.getConnections() || [];
    var vidNode = nodes.find(function (n) { return n.id === videoNodeId; });
    if (!vidNode) return;

    var upTextNodes = conns
      .filter(function (c) { return c && c.toNodeId === videoNodeId; })
      .map(function (c) { return nodes.find(function (n) { return n && n.id === c.fromNodeId && n.type === "text"; }); })
      .filter(Boolean);
    var curCombined =
      String((vidNode.metadata && vidNode.metadata.prompt) || "") +
      " " +
      upTextNodes.map(function (n) { return String((n.metadata && n.metadata.content) || ""); }).join(" ");
    var hasStaticConflict = /FIXED\s+PRODUCT\s+RULE|remains\s+completely\s+unchanged|never\s+changes?\s+shape/i.test(curCombined);

    var motherNode =
      nodes.find(function (n) { return n && n.type === "image" && n.metadata && n.metadata.content && (n.id === "vc-mother-sofa" || n.id === "s1-src-photo"); }) ||
      nodes.find(function (n) { return n && n.type === "image" && n.metadata && n.metadata.content && isRawMotherEndNode(n); }) ||
      null;

    function escH(s) {
      return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    var chipsHtml = AMZSSA_VIDEO_HOOK_BOOSTERS.map(function (hb) {
      return (
        '<label class="amzssa-hb-chip' + (hb.defaultOn ? " active" : "") + (hb.badge ? " is-physics" : "") + '" data-hb-id="' + escH(hb.id) + '">' +
        '  <input type="checkbox" value="' + escH(hb.id) + '"' + (hb.defaultOn ? " checked" : "") + " />" +
        '  <div><div style="font-weight:700;font-size:12.5px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;"><span>' + escH(hb.label) + "</span>" +
        (hb.badge ? '<span class="amzssa-phys-badge">' + escH(hb.badge) + "</span>" : "") +
        '</div><div style="font-size:12px;opacity:.78;margin-top:2px;">' + escH(hb.desc) + "</div></div>" +
        "</label>"
      );
    }).join("");

    var backdrop = document.createElement("div");
    backdrop.className = "amzssa-modal-backdrop";
    backdrop.id = "amzssa-active-modal";
    backdrop.innerHTML =
      '<div class="amzssa-modal-card">' +
      '  <div class="amzssa-modal-header">' +
      '    <div class="amzssa-modal-title">🔥 爆款视频钩子强化 &amp; 防开箱变形一键修复</div>' +
      '    <button type="button" class="amzssa-close-btn" id="amzssa-m-close">×</button>' +
      "  </div>" +
      (hasStaticConflict
        ? '  <div style="padding:8px 11px;border-radius:10px;background:rgba(239,68,68,.15);border:1px solid rgba(239,68,68,.45);color:#fca5a5;font-size:12px;line-height:1.55;margin-bottom:10px;">⚠️ <b>已揪出导致变形/不展开的元凶</b>：当前视频提示词里夹带了冲突的 <code>FIXED PRODUCT RULE: remains completely unchanged in every frame</code>（强行要求沙发每一帧都不变形，跟开箱绽放打架！）。点下方按钮将自动为您清理冲突死板词并注入钩子！</div>'
        : '  <div style="font-size:12px;opacity:.84;line-height:1.6;margin-bottom:10px;">勾选需要重点强化的爆款动作与人物表情，系统会自动改写该镜提示词（清理会阻碍展开的死板规则），并可选一键重新合成<b>防 9:16 挤扁 + 保留人物惊喜表情</b>的同客厅展开尾帧后直接重出视频！</div>') +
      '  <div class="amzssa-hb-grid">' + chipsHtml + "</div>" +
      '  <div class="amzssa-field" style="margin-top:10px;margin-bottom:8px;">' +
      "    <label>补充自定义爆款钩子动作/表情（可选，中英文皆可）</label>" +
      '    <input id="amzssa-hb-custom" class="amzssa-input" placeholder="如：剪开塑料膜后沙发像花朵一样向四周绽放展开，女生双手捂脸张大嘴震惊尖叫" />' +
      "  </div>" +
      '  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border-radius:9px;background:var(--amzssa-craft-soft);border:1px solid var(--amzssa-craft-border);margin-bottom:10px;font-size:12px;flex-wrap:wrap;">' +
      '    <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;font-weight:600;color:var(--amzssa-craft-ink);margin:0;">' +
      '      <input type="checkbox" id="amzssa-hb-lock-char" checked /> 👤 同步锁死首帧人物长相与同款衣服（防止尾帧和视频里换人/换衣服）' +
      "    </label>" +
      '    <button type="button" class="amzssa-action-btn" id="amzssa-hb-open-char" style="padding:3px 9px;font-size:12px;">去设全片定妆卡 →</button>' +
      "  </div>" +
      '  <div id="amzssa-hb-status" style="font-size:12px;color:var(--amzssa-text-amber);margin-bottom:8px;display:none;"></div>' +
      '  <div class="amzssa-action-row">' +
      '    <button type="button" class="amzssa-action-btn" id="amzssa-hb-apply">✍️ 仅注入钩子并清理冲突词</button>' +
      '    <button type="button" class="amzssa-action-btn primary" id="amzssa-hb-apply-run">🎬 一键注入钩子 + 合成防挤扁尾帧 + 立即重出视频</button>' +
      "  </div>" +
      "</div>";

    document.body.appendChild(backdrop);

    function cleanupHb() { backdrop.remove(); }
    backdrop.querySelector("#amzssa-m-close").addEventListener("click", cleanupHb);
    backdrop.addEventListener("click", function (e) { if (e.target === backdrop) cleanupHb(); });

    backdrop.querySelectorAll(".amzssa-hb-chip").forEach(function (lbl) {
      var cb = lbl.querySelector("input");
      cb.addEventListener("change", function () { lbl.classList.toggle("active", cb.checked); });
    });

    function buildHookBlock() {
      var picked = Array.from(backdrop.querySelectorAll(".amzssa-hb-chip input:checked")).map(function (i) { return i.value; });
      var lines = [];
      picked.forEach(function (id) {
        var found = AMZSSA_VIDEO_HOOK_BOOSTERS.find(function (x) { return x.id === id; });
        if (found) lines.push(found.en);
      });
      var custom = (backdrop.querySelector("#amzssa-hb-custom").value || "").trim();
      if (custom) lines.push("CUSTOM VIRAL HOOK ACTION: " + custom);
      return { picked: picked, block: lines.length ? "[VIRAL HOOK BOOST]\n" + lines.join(" ") : "" };
    }

    function applyHooksToNodes() {
      var hb = buildHookBlock();
      var latestNodes = ctrl.getNodes() || [];
      var latestConns = ctrl.getConnections() || [];
      var curVid = latestNodes.find(function (n) { return n.id === videoNodeId; });
      if (!curVid) return hb;

      var connectedTextIds = latestConns
        .filter(function (c) { return c && c.toNodeId === videoNodeId; })
        .map(function (c) { return c.fromNodeId; })
        .filter(function (fid) {
          var fn = latestNodes.find(function (x) { return x && x.id === fid; });
          return Boolean(fn && fn.type === "text");
        });

      if (connectedTextIds.length) {
        connectedTextIds.forEach(function (tid) {
          var tn = latestNodes.find(function (x) { return x && x.id === tid; });
          var cleaned = stripContradictoryStaticRules((tn && tn.metadata && tn.metadata.content) || "");
          var merged = hb.block ? (hb.block + (cleaned ? "\n\n" + cleaned : "")) : cleaned;
          ctrl.patchNodeMeta(tid, { content: merged });
        });
      }
      var cleanedVidP = stripContradictoryStaticRules((curVid.metadata && curVid.metadata.prompt) || "");
      var mergedVidP = connectedTextIds.length
        ? cleanedVidP
        : (hb.block ? (hb.block + (cleanedVidP ? "\n\n" + cleanedVidP : "")) : cleanedVidP);
      ctrl.patchNodeMeta(videoNodeId, { prompt: mergedVidP });
      return hb;
    }

    backdrop.querySelector("#amzssa-hb-open-char").addEventListener("click", function () {
      cleanupHb();
      openCharacterLockModal(videoNodeId);
    });

    backdrop.querySelector("#amzssa-hb-apply").addEventListener("click", function () {
      applyHooksToNodes();
      if (backdrop.querySelector("#amzssa-hb-lock-char") && backdrop.querySelector("#amzssa-hb-lock-char").checked && !getCanvasCharacterLockSpec()) {
        saveCanvasCharacterLockSpec({ enabled: true, presetId: "follow_frame", customText: "", labelZh: "沿用首帧人物与衣服" });
      }
      cleanupHb();
      showToast("✅ 已清理死板冲突词并注入爆款钩子与人物零换装锁！现在可点「🔄 重新生成」出片。", 5500);
    });

    backdrop.querySelector("#amzssa-hb-apply-run").addEventListener("click", async function () {
      var btnRun = backdrop.querySelector("#amzssa-hb-apply-run");
      var stEl = backdrop.querySelector("#amzssa-hb-status");
      var wantCharLock = Boolean(backdrop.querySelector("#amzssa-hb-lock-char") && backdrop.querySelector("#amzssa-hb-lock-char").checked);
      btnRun.disabled = true;
      var hb = applyHooksToNodes();
      var keepPerson = hb.picked.indexOf("exaggerated_face") >= 0 || wantCharLock;
      var vInfo = getCanvasVideoImageConnections(videoNodeId, ctrl.getNodes() || [], ctrl.getConnections() || []);
      if (wantCharLock && vInfo.startNode && vInfo.startNode.metadata && vInfo.startNode.metadata.content) {
        var curSpecHb = getCanvasCharacterLockSpec();
        if (!curSpecHb || (!curSpecHb.autoDescEn && !curSpecHb.customText)) {
          stEl.style.display = "block";
          stEl.textContent = "🔍 正在 AI 视觉提取首帧人物与穿搭特征（防止尾帧和视频换衣）...";
          var detHb = await describeCharacterFromImage(vInfo.startNode.metadata.content, vInfo.startNode.title || "");
          var nextHbSpec = {
            enabled: true,
            presetId: (curSpecHb && curSpecHb.presetId) || "follow_frame",
            customText: (curSpecHb && curSpecHb.customText) || (detHb && detHb.descZh) || "",
            autoDescZh: (detHb && detHb.descZh) || (curSpecHb && curSpecHb.autoDescZh) || "",
            autoDescEn: (detHb && detHb.descEn) || (curSpecHb && curSpecHb.autoDescEn) || "",
            labelZh: ((detHb && detHb.descZh) || "沿用首帧人物与衣服").slice(0, 20),
          };
          saveCanvasCharacterLockSpec(nextHbSpec);
          syncCharacterLockIntoCanvasPrompts(nextHbSpec);
        }
        var hasCharCard = (ctrl.getNodes() || []).some(function (n) {
          return n && n.type === "image" && (n.id === "vc-character-ref" || (n.metadata && n.metadata.amzssaRole === "character-cast")) && n.metadata && n.metadata.content;
        });
        if (!hasCharCard) {
          await applyCharacterAnchorToCanvas(vInfo.startNode.metadata.content, vInfo.startNode.title || "首帧人物锚点", vInfo.startNode.id);
        }
      } else if (wantCharLock && !getCanvasCharacterLockSpec()) {
        saveCanvasCharacterLockSpec({ enabled: true, presetId: "follow_frame", customText: "", labelZh: "沿用首帧人物与衣服" });
      }
      var prodSrc = (motherNode && motherNode.metadata && motherNode.metadata.content) || lastOperatorProductDataUrl || "";
      if (prodSrc && vInfo.startNode && vInfo.startNode.metadata && vInfo.startNode.metadata.content) {
        stEl.style.display = "block";
        stEl.textContent = "⏳ 正在按本品真实宽扁比例重新合成防挤扁同客厅展开尾帧（保留人物惊喜反应），约 14 秒...";
        try {
          await synthesizeSameRoomExpandedEndFrame(videoNodeId, prodSrc, (motherNode && motherNode.title) || "自家本品", { keepPerson: keepPerson });
        } catch (err) {
          stEl.textContent = "⚠️ 尾帧重合成提示：" + translateErrorMessage(err && err.message ? err.message : String(err)) + "（继续重出视频）";
        }
      }
      cleanupHb();
      showToast("🎬 钩子已注入且防挤扁同景尾帧已锁死，正在提交主机 Google Flow 重新生成视频！", 6000);
      triggerOneClickNodeRun(videoNodeId);
    });
  }

  function syncCanvasFoolproofButtons() {
    var ctrl = window.__AMZSSA_ACTIVE_CANVAS__;
    if (!ctrl) return;
    var nodes = ctrl.getNodes() || [];
    var conns = ctrl.getConnections() || [];
    if (!nodes.length) return;

    var incomingMap = {};
    conns.forEach(function (c) { incomingMap[c.toNodeId] = true; });
    var nodeMap = {};
    nodes.forEach(function (n) { nodeMap[n.id] = n; });

    var els = document.querySelectorAll("[data-node-id]");
    els.forEach(function (el) {
      var nid = el.getAttribute("data-node-id");
      var node = nodeMap[nid];
      if (!node) return;
      if (node.type !== "image" && node.type !== "video" && node.type !== "text") return;

      var hasIn = Boolean(incomingMap[nid]);
      var hasContent = Boolean(node.metadata && node.metadata.content);
      var status = (node.metadata && node.metadata.status) || "idle";
      var isRunning = status === "running" || status === "loading";
      var isMaskCard = isCanvasMaskOverlayNode(node);

      // Only decorate: (1) source image nodes (upload), or (2) downstream output nodes (1-click generate); skip mask overlay nodes
      var role = isMaskCard ? "" : (!hasIn && node.type === "image" ? "source-upload" : hasIn ? "downstream-gen" : "");
      var existingLayer = el.querySelector(".amzssa-node-cta-layer");
      var existingRunBanner = el.querySelector(".amzssa-node-running-banner");
      if (!role || isRunning) {
        if (existingLayer) existingLayer.remove();
        if (isRunning && node.type === "video") {
          var liveMap = (typeof window !== "undefined" && window.__AMZSSA_FLOW_LIVE_JOBS__) || {};
          var liveIds = Object.keys(liveMap);
          var latestLive = liveIds.length ? liveMap[liveIds[liveIds.length - 1]] : null;
          var bannerTxt = "";
          if (latestLive && latestLive.status === "queued" && latestLive.queuePosition >= 1) {
            var etaMin = Math.max(1, Math.round((latestLive.estimatedWaitSec || latestLive.queuePosition * 110) / 60));
            bannerTxt =
              "⏳ 主机排队第 " +
              latestLive.queuePosition +
              " 位（约 " +
              etaMin +
              " 分钟 · 请勿重复点击）｜点此看队列";
          } else if (latestLive && latestLive.status === "downloading") {
            bannerTxt = "⬇️ 主机渲染完成，正在传回高清 MP4...";
          } else if (latestLive && latestLive.status === "running") {
            bannerTxt =
              latestLive.segmentTotal > 1
                ? "🎬 自动续拍拼接中：" + (latestLive.progress || ("共 " + latestLive.segmentTotal + " 段")) + "｜点此看队列"
                : "🎬 主机 Flow 正在渲染" +
                  (latestLive.progress ? "：" + latestLive.progress : "（约 1.5~2.5 分钟）") +
                  "｜点此看队列";
          } else if (lastStatusCache && lastStatusCache.flow && lastStatusCache.flow.queuedJobs > 0) {
            bannerTxt =
              "⏳ 主机队列：运行" +
              lastStatusCache.flow.activeJobs +
              " / 排队" +
              lastStatusCache.flow.queuedJobs +
              "（请勿重复点）｜点此看详情";
          } else {
            bannerTxt = "🎬 正在连接主机 Google Flow 渲染（约 1.5~2.5 分钟）｜点此看队列";
          }
          if (!existingRunBanner) {
            existingRunBanner = document.createElement("div");
            existingRunBanner.className = "amzssa-node-running-banner";
            existingRunBanner.setAttribute("data-canvas-no-zoom", "true");
            ["mousedown", "mouseup", "pointerdown", "pointerup"].forEach(function (evName) {
              existingRunBanner.addEventListener(evName, function (ev) { ev.stopPropagation(); });
            });
            existingRunBanner.addEventListener("click", function (ev) {
              ev.stopPropagation();
              ev.preventDefault();
              openFlowQueueModal();
            });
            el.appendChild(existingRunBanner);
          }
          if (existingRunBanner.textContent !== bannerTxt) {
            existingRunBanner.textContent = bannerTxt;
          }
        } else if (existingRunBanner) {
          existingRunBanner.remove();
        }
        return;
      }
      if (existingRunBanner) existingRunBanner.remove();

      var curVidRatio = node.type === "video" ? getCanvasVideoNodeRatio(node) : "";
      var curVidSec = node.type === "video" ? getCanvasVideoNodeSeconds(node) : 0;
      var curVidImgInfo = node.type === "video" ? getCanvasVideoImageConnections(nid, nodes, conns) : null;
      var curEndId = curVidImgInfo && curVidImgInfo.endNode ? curVidImgInfo.endNode.id : "";
      var curAMZSSARole = String((node.metadata && node.metadata.amzssaRole) || "");
      var curPlaceKey = String((node.metadata && node.metadata.amzssaPlacement) || "auto");
      var curPlaceCustom = String((node.metadata && node.metadata.amzssaPlacementCustom) || "");
      var curCharLocked = node.type === "video"
        ? (Boolean(getCanvasCharacterLockSpec()) || nodes.some(function (n) {
            return n && n.type === "image" && (n.id === "vc-character-ref" || (n.metadata && n.metadata.amzssaRole === "character-cast")) && n.metadata && n.metadata.content;
          }))
        : false;
      var editParentInfo = (node.type === "image" && hasContent && role === "downstream-gen")
        ? resolveEditedParentInfo(node, nodes, conns)
        : null;
      var editFromSig = editParentInfo && editParentInfo.parentNode ? ("ed:" + editParentInfo.parentNode.id) : "";
      var sig = role + "|" + (hasContent ? "filled" : "empty") + "|" + status + "|" + node.type + "|" + curVidRatio + "|" + curVidSec + "|" + curEndId + "|" + curAMZSSARole + "|" + curPlaceKey + "|" + curPlaceCustom + "|" + (curCharLocked ? "cl1" : "cl0") + "|" + editFromSig;
      if (existingLayer && existingLayer.dataset.amzssaSig === sig) return;
      if (existingLayer) existingLayer.remove();

      var layer = document.createElement("div");
      var modeCls = hasContent
        ? (node.type === "video" ? " video-top-mode" : " corner-mode")
        : (node.type === "video" ? " video-idle-mode" : "");
      layer.className = "amzssa-node-cta-layer" + modeCls;
      layer.dataset.amzssaSig = sig;
      layer.setAttribute("data-canvas-no-zoom", "true");
      if (!el.classList.contains("amzssa-has-cta-overlay")) {
        el.classList.add("amzssa-has-cta-overlay");
      }
      if ((status === "error") !== el.classList.contains("amzssa-node-is-error")) {
        el.classList.toggle("amzssa-node-is-error", status === "error");
      }

      if (role === "source-upload") {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "amzssa-node-cta-btn" + (hasContent ? " mini" : "");
        btn.textContent = hasContent ? "🔄 换原图" : "📤 选电脑原图 / 拖入";
        var fileIn = document.createElement("input");
        fileIn.type = "file";
        fileIn.accept = "image/*";
        fileIn.style.display = "none";
        fileIn.addEventListener("change", function (ev) {
          var f = ev.target.files && ev.target.files[0];
          if (f) uploadFileIntoCanvasNode(nid, f);
          fileIn.value = "";
        });
        ["mousedown", "mouseup", "pointerdown", "pointerup"].forEach(function (evName) {
          btn.addEventListener(evName, function (ev) { ev.stopPropagation(); });
        });
        btn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          ev.preventDefault();
          fileIn.click();
        });
        layer.appendChild(btn);
        layer.appendChild(fileIn);

        var loadPastedIntoNode = function (dUrl, label) {
          var pastedFile = dataUrlToFile(dUrl, "amzssa-pasted-" + nid);
          if (pastedFile) {
            uploadFileIntoCanvasNode(nid, pastedFile);
            if (!node.metadata || !node.metadata.amzssaRole || node.metadata.amzssaRole === "main-product") {
              lastOperatorProductDataUrl = dUrl;
              lastOperatorProductName = label || "粘贴原图";
            }
          }
        };

        if (!hasContent) {
          var pasteBar = createPasteBarElement({
            compact: true,
            placeholder: "📋 免下载：点此 Ctrl+V 或右键粘贴图/链接",
            onFocusSlot: function () { lastActiveCanvasSourceNodeId = nid; },
            onImage: loadPastedIntoNode,
          });
          pasteBar.style.maxWidth = "270px";
          pasteBar.style.width = "92%";
          pasteBar.style.pointerEvents = "auto";
          layer.appendChild(pasteBar);
        } else {
          var pMini = document.createElement("button");
          pMini.type = "button";
          pMini.className = "amzssa-node-cta-btn mini";
          pMini.textContent = "📋 粘贴换图";
          pMini.title = "免下载直接粘贴网页复制图片、截图或图片网址替换此卡";
          ["mousedown", "mouseup", "pointerdown", "pointerup"].forEach(function (evName) {
            pMini.addEventListener(evName, function (ev) { ev.stopPropagation(); });
          });
          pMini.addEventListener("click", async function (ev) {
            ev.stopPropagation();
            ev.preventDefault();
            lastActiveCanvasSourceNodeId = nid;
            var direct = await tryReadSystemClipboardImage();
            if (direct && direct.dataUrl) {
              loadPastedIntoNode(direct.dataUrl, direct.sourceName);
              return;
            }
            var pop = el.querySelector(".amzssa-node-inline-paste-pop");
            if (pop) {
              var inp = pop.querySelector("input");
              if (inp) inp.focus();
              return;
            }
            pop = document.createElement("div");
            pop.className = "amzssa-node-inline-paste-pop";
            var pb = createPasteBarElement({
              compact: true,
              placeholder: "按 Ctrl+V 或右键→粘贴图片/链接",
              onImage: function (dUrl, label) {
                pop.remove();
                loadPastedIntoNode(dUrl, label);
              },
            });
            pop.appendChild(pb);
            layer.appendChild(pop);
            var inp2 = pb.querySelector("input");
            if (inp2) inp2.focus();
          });
          layer.appendChild(pMini);
        }

        // v5.32 ISSUE-REF: On-node 📍 placement pill for prop & unlabeled extra image cards
        var nodeRoleInfo = classifyNodeImageRole(node);
        if (nodeRoleInfo.kind === "prop" || !nodeRoleInfo.explicit) {
          var plObj = resolvePropPlacement(curPlaceKey, curPlaceCustom);
          var isPlaced = curPlaceKey && curPlaceKey !== "auto";
          var plBtn = document.createElement("button");
          plBtn.type = "button";
          plBtn.className = "amzssa-node-cta-btn mini" + (isPlaced ? " is-placed" : "");
          plBtn.setAttribute("data-amzssa-place-btn", nid);
          plBtn.textContent = isPlaced ? ("📍 " + plObj.shortZh) : "📍 摆位";
          plBtn.title = "点击锁死该软装的唯一摆放位置（防止乱跑或被复制到其他墙面/天花板）";
          ["mousedown", "mouseup", "pointerdown", "pointerup"].forEach(function (evName) {
            plBtn.addEventListener(evName, function (ev) { ev.stopPropagation(); });
          });
          plBtn.addEventListener("click", function (ev) {
            ev.stopPropagation();
            ev.preventDefault();
            openCanvasNodeRoleAndPlaceModal(nid);
          });
          layer.appendChild(plBtn);
        }

        // Enable direct drag-and-drop & hover-paste targeting onto this source image node card
        if (!el.dataset.amzssaDropWired) {
          el.dataset.amzssaDropWired = "1";
          el.addEventListener("mouseenter", function () { lastActiveCanvasSourceNodeId = nid; });
          el.addEventListener("click", function () { lastActiveCanvasSourceNodeId = nid; });
          el.addEventListener("dragover", function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
          });
          el.addEventListener("drop", function (ev) {
            var f = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
            if (f && f.type && f.type.indexOf("image/") === 0) {
              ev.preventDefault();
              ev.stopPropagation();
              uploadFileIntoCanvasNode(nid, f);
            }
          });
        }
      } else {
        if (node.type === "video") {
          var orientGroup = document.createElement("div");
          orientGroup.className = "amzssa-vid-orient-group";
          orientGroup.setAttribute("data-canvas-no-zoom", "true");
          [
            { val: "16:9", label: "🖥️ 横屏", title: "横屏 16:9（Amazon 主图视频 / 独立站 / YouTube）" },
            { val: "9:16", label: "📱 竖屏", title: "竖屏 9:16（TikTok / FB Reels / Shorts）" },
          ].forEach(function (opt) {
            var ob = document.createElement("button");
            ob.type = "button";
            ob.className = "amzssa-vid-orient-btn" + (curVidRatio === opt.val ? " active" : "");
            ob.textContent = opt.label;
            ob.title = opt.title;
            ob.setAttribute("data-amzssa-video-orient", opt.val);
            ob.setAttribute("aria-pressed", curVidRatio === opt.val ? "true" : "false");
            ["mousedown", "mouseup", "pointerdown", "pointerup"].forEach(function (evName) {
              ob.addEventListener(evName, function (ev) { ev.stopPropagation(); });
            });
            ob.addEventListener("click", function (ev) {
              ev.stopPropagation();
              ev.preventDefault();
              setCanvasVideoNodeRatio(nid, opt.val);
            });
            orientGroup.appendChild(ob);
          });
          layer.appendChild(orientGroup);

          var durGroup = document.createElement("div");
          durGroup.className = "amzssa-vid-dur-group";
          durGroup.setAttribute("data-canvas-no-zoom", "true");
          AMZSSA_VIDEO_DURATION_OPTIONS.forEach(function (secVal) {
            var db = document.createElement("button");
            db.type = "button";
            db.className = "amzssa-vid-dur-btn" + (curVidSec === secVal ? " active" : "");
            db.textContent = secVal + "秒";
            db.title =
              secVal <= 15
                ? secVal + "秒短视频（Google Flow 单段直出）"
                : secVal + "秒短视频（自动分 " + Math.ceil(secVal / 15) + " 段尾帧无缝续拍 + 主机 FFmpeg 自动拼接）";
            db.setAttribute("data-amzssa-video-sec", String(secVal));
            db.setAttribute("aria-pressed", curVidSec === secVal ? "true" : "false");
            ["mousedown", "mouseup", "pointerdown", "pointerup"].forEach(function (evName) {
              db.addEventListener(evName, function (ev) { ev.stopPropagation(); });
            });
            db.addEventListener("click", function (ev) {
              ev.stopPropagation();
              ev.preventDefault();
              setCanvasVideoNodeSeconds(nid, secVal);
            });
            durGroup.appendChild(db);
          });
          layer.appendChild(durGroup);

          var vidActionRow = document.createElement("div");
          vidActionRow.className = "amzssa-vid-action-row";

          var endLockBtn = document.createElement("button");
          endLockBtn.type = "button";
          var endNodeObj = curVidImgInfo && curVidImgInfo.endNode;
          endLockBtn.className = "amzssa-vid-endlock-btn" + (endNodeObj ? " locked" : "");
          endLockBtn.setAttribute("data-amzssa-endlock", nid);
          if (endNodeObj) {
            var shortEndTitle = String(endNodeObj.title || endNodeObj.id).replace(/^🎯\s*展开目标尾帧：/, "").slice(0, 12);
            endLockBtn.textContent = "🎯 尾帧: " + shortEndTitle;
            endLockBtn.title = "已绑定展开目标尾帧（首尾双帧精确回弹还原形状），点击可重新合成防挤扁同客厅尾帧或切换";
          } else {
            endLockBtn.textContent = "🎯 锁展开尾帧";
            endLockBtn.title = "开箱回弹防变形神器：点此合成防挤扁同客厅展开成品图作尾帧，100% 还原自家产品形状";
          }
          ["mousedown", "mouseup", "pointerdown", "pointerup"].forEach(function (evName) {
            endLockBtn.addEventListener(evName, function (ev) { ev.stopPropagation(); });
          });
          endLockBtn.addEventListener("click", function (ev) {
            ev.stopPropagation();
            ev.preventDefault();
            openVideoEndFrameLockModal(nid);
          });
          vidActionRow.appendChild(endLockBtn);

          var hookBtn = document.createElement("button");
          hookBtn.type = "button";
          hookBtn.className = "amzssa-vid-hook-btn";
          hookBtn.setAttribute("data-amzssa-hookboost", nid);
          hookBtn.textContent = "🔥 爆款钩子";
          hookBtn.title = "一键强化「沙发像花一样绽放展开 + 人物夸张震惊表情」并自动清理冲突死板词、重合成防挤扁尾帧";
          ["mousedown", "mouseup", "pointerdown", "pointerup"].forEach(function (evName) {
            hookBtn.addEventListener(evName, function (ev) { ev.stopPropagation(); });
          });
          hookBtn.addEventListener("click", function (ev) {
            ev.stopPropagation();
            ev.preventDefault();
            openVideoHookBoosterModal(nid);
          });
          vidActionRow.appendChild(hookBtn);

          var charBtn = document.createElement("button");
          charBtn.type = "button";
          charBtn.className = "amzssa-vid-char-btn" + (curCharLocked ? " locked" : "");
          charBtn.setAttribute("data-amzssa-charlock", nid);
          charBtn.textContent = curCharLocked ? "👤 人物已锁" : "👤 锁人物穿搭";
          charBtn.title = "全片锁死人物长相与同款衣服（防止跨分镜、展开尾帧与视频内换人/换衣服）";
          ["mousedown", "mouseup", "pointerdown", "pointerup"].forEach(function (evName) {
            charBtn.addEventListener(evName, function (ev) { ev.stopPropagation(); });
          });
          charBtn.addEventListener("click", function (ev) {
            ev.stopPropagation();
            ev.preventDefault();
            openCharacterLockModal(nid);
          });
          vidActionRow.appendChild(charBtn);

          layer.appendChild(vidActionRow);
        }
        if (editParentInfo && editParentInfo.parentNode) {
          var propBtn = document.createElement("button");
          propBtn.type = "button";
          propBtn.className = "amzssa-node-cta-btn mini amzssa-propagate-edit-btn";
          propBtn.setAttribute("data-amzssa-propagate-edit", nid);
          propBtn.textContent = "✅ 替换原图并贯穿全流程";
          propBtn.title = "把这张局部编辑/裁剪/放大后的新图直接写回「" + (editParentInfo.parentNode.title || editParentInfo.parentNode.id) + "」，保留全部下游连线，让后续视频/尾帧/分镜全部同步生效";
          ["mousedown", "mouseup", "pointerdown", "pointerup"].forEach(function (evName) {
            propBtn.addEventListener(evName, function (ev) { ev.stopPropagation(); });
          });
          propBtn.addEventListener("click", function (ev) {
            ev.stopPropagation();
            ev.preventDefault();
            openPropagateEditModal(nid);
          });
          layer.appendChild(propBtn);
        }
        var gbtn = document.createElement("button");
        gbtn.type = "button";
        var kindCls = node.type === "video" ? " vid" : " gen";
        gbtn.className = "amzssa-node-cta-btn" + (hasContent ? " mini" : kindCls);
        if (hasContent) {
          gbtn.textContent = "🔄 重新生成";
        } else if (node.type === "video") {
          gbtn.textContent = "🎬 点此一键生成视频";
        } else if (node.type === "text") {
          gbtn.textContent = "🧠 点此一键反推词";
        } else {
          gbtn.textContent = status === "error" ? "⚡ 点此一键重试生图" : "⚡ 点此一键生成图片";
        }
        ["mousedown", "mouseup", "pointerdown", "pointerup"].forEach(function (evName) {
          gbtn.addEventListener(evName, function (ev) { ev.stopPropagation(); });
        });
        gbtn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          ev.preventDefault();
          triggerOneClickNodeRun(nid);
        });
        layer.appendChild(gbtn);
        if (!hasContent) {
          var ghint = document.createElement("div");
          ghint.className = "amzssa-node-cta-hint";
          ghint.textContent =
            node.type === "video"
              ? "当前：" +
                (curVidRatio === "9:16" ? "📱 竖屏 9:16" : "🖥️ 横屏 16:9") +
                " · " +
                curVidSec +
                "秒" +
                (curVidSec > 15 ? "（自动" + Math.ceil(curVidSec / 15) + "段续拍拼接）" : "单段直出 · 主机 Flow")
              : "无需写词 · 闲时0元香蕉3 / 忙时极速并发";
          layer.appendChild(ghint);
        }
      }

      el.appendChild(layer);
    });
  }

  function openTutorialVideoModal() {
    closeActiveModals();
    var backdrop = document.createElement("div");
    backdrop.className = "amzssa-modal-backdrop";
    backdrop.id = "amzssa-active-modal";
    backdrop.innerHTML =
      '<div class="amzssa-modal-card wide">' +
      '  <div class="amzssa-modal-header">' +
      '    <div class="amzssa-modal-title">📖 卖家互助团 · AI 电商视觉工作台（3 分钟快速上手）</div>' +
      '    <button type="button" class="amzssa-close-btn" id="amzssa-m-close">×</button>' +
      "  </div>" +
      '  <div style="display:grid;gap:12px;line-height:1.65;font-size:13.5px;">' +
      '    <div class="amzssa-info-card"><b>1. 无限画布（/canvas）</b>：已预置 4 条跨境电商标准节点流，左侧拖入产品原图，点右上角「🚀 一键生成全部套图」即可并行出白底主图、生活场景图与卖点图。</div>' +
      '    <div class="amzssa-info-card"><b>2. 材质与颜色 100% 像素锁</b>：在「洗工厂母图」可点 <b>2 秒直出 100% 锁原材质纯白底</b>；在「模板库」和「竞品图反推」默认勾选原图真像素锁，零 AI 重绘产品本体；跨角度生图自动注入 1:1 微距切片 + CIE Lab 锁色。</div>' +
      '    <div class="amzssa-info-card"><b>3. 30 秒 SKU 材质指纹卡</b>：在「SKU 原片母库」上传 1 张正面主图 + 1 张手机 15cm 微距材质图，点击「锁此面料」即可全工作台共享该产品精确色准。</div>' +
      '    <div class="amzssa-info-card"><b>4. 开源配置说明</b>：复制仓库根目录 <code>.env.example</code> 为 <code>.env</code>，填入你的 Gemini / OpenAI API Key 即可开箱即用。欢迎 Star 支持卖家互助团（AMZSSA）开源项目！</div>' +
      "  </div>" +
      '  <div class="amzssa-action-row">' +
      '    <button type="button" class="amzssa-action-btn primary" id="amzssa-tut-ok">我知道了，开始创作</button>' +
      "  </div>" +
      "</div>";
    document.body.appendChild(backdrop);
    backdrop.querySelector("#amzssa-m-close").addEventListener("click", function () { backdrop.remove(); });
    backdrop.querySelector("#amzssa-tut-ok").addEventListener("click", function () { backdrop.remove(); });
    backdrop.addEventListener("click", function (e) { if (e.target === backdrop) backdrop.remove(); });
  }

  // =========================================================================
  // 4C. 零美工「⚡ 套我家产品出图」一键套用独立站模板弹窗（v5.6）
  // =========================================================================
  var lastOperatorProductDataUrl = "";
  var lastOperatorProductName = "";
  var lastActiveCanvasSourceNodeId = "";

  function openApplyTemplateModal(tpl) {
    if (!tpl || !tpl.prompt) {
      showToast("未读取到有效模板内容，请刷新页面后重试");
      return;
    }
    closeActiveModals();

    var isVideoTpl =
      tpl.sourceId === "amzssa-flow-videos" ||
      String(tpl.id || "").indexOf("amzssa-vid-") === 0;
    var isWhiteBgTpl =
      tpl.sourceId === "amzssa-white-bg" ||
      /#FFFFFF|pure\s+(?:seamless\s+)?white\s+background|纯白底/i.test(String(tpl.title || "") + " " + String(tpl.prompt || ""));
    var isCutawayOrDiagramTpl =
      /剖面|结构|对比|产品包装箱|3步|组合|尺寸|细节|微距|掀角|cutaway|cross-section|exploded|shipping\s+box|in-a-box/i.test(
        String(tpl.title || "") + " " + String(tpl.prompt || "")
      );
    var defaultRatio = tpl.imageSize || (isVideoTpl ? "16:9" : "4:3");
    var prodDataUrl = lastOperatorProductDataUrl || "";
    var prodName = lastOperatorProductName || "";

    function esc(s) {
      return String(s || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }

    var backdrop = document.createElement("div");
    backdrop.className = "amzssa-modal-backdrop";
    backdrop.id = "amzssa-active-modal";

    backdrop.innerHTML =
      '<div class="amzssa-modal-card">' +
      '  <div class="amzssa-modal-header">' +
      '    <div class="amzssa-modal-title">' + (isVideoTpl ? "🎬 一键套用独立站视频模板" : "⚡ 零美工一键套用独立站场景模板") + "</div>" +
      '    <button type="button" class="amzssa-close-btn" id="amzssa-m-close">×</button>' +
      "  </div>" +
      '  <div style="display:flex;gap:14px;align-items:center;padding:12px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);margin-bottom:14px;">' +
      (tpl.coverUrl ? '    <img src="' + esc(tpl.coverUrl) + '" style="width:96px;height:72px;object-fit:cover;border-radius:8px;flex-shrink:0;" />' : "") +
      '    <div style="min-width:0;flex:1;">' +
      '      <div style="font-size:14px;font-weight:700;color:var(--amzssa-text-amber);margin-bottom:4px;">' + esc(tpl.title) + "</div>" +
      '      <div style="font-size:12px;opacity:.78;line-height:1.5;">' + esc(tpl.description || "自动锁定自家产品轮廓与面料肌理，仅迁移该独立站的光影、空间与软装构图。") + "</div>" +
      "    </div>" +
      "  </div>" +
      (isVideoTpl
        ? '<div class="amzssa-info-card" style="margin-bottom:12px;">这是 Google Flow 动态视频模板：先选 <b>横屏 / 竖屏</b> 与 <b>短视频时长</b>（≤15 秒单镜直出；选 30/45/60 秒主机自动尾帧续拍并 FFmpeg 无缝拼接），再点下方按钮跳转「视频创作」台即可一键出片。</div>' +
          '  <div class="amzssa-tpl-vid-orient-grid" id="amzssa-tpl-vid-orient">' +
          '    <button type="button" class="amzssa-tpl-vid-orient-card' + (defaultRatio !== "9:16" ? " active" : "") + '" data-ratio="16:9"><span>🖥️ 横屏 16:9</span><small>Amazon 主图视频 / 独立站 / YouTube</small></button>' +
          '    <button type="button" class="amzssa-tpl-vid-orient-card' + (defaultRatio === "9:16" ? " active" : "") + '" data-ratio="9:16"><span>📱 竖屏 9:16</span><small>TikTok / FB Reels / Shorts</small></button>' +
          "  </div>" +
          '  <div class="amzssa-tpl-vid-dur-grid" id="amzssa-tpl-vid-dur">' +
          '    <button type="button" class="amzssa-tpl-vid-dur-card active" data-sec="8"><span>8秒</span><small>单段默认</small></button>' +
          '    <button type="button" class="amzssa-tpl-vid-dur-card" data-sec="12"><span>12秒</span><small>单段直出</small></button>' +
          '    <button type="button" class="amzssa-tpl-vid-dur-card" data-sec="15"><span>15秒</span><small>单段满长</small></button>' +
          '    <button type="button" class="amzssa-tpl-vid-dur-card" data-sec="30"><span>30秒</span><small>2段自动拼接</small></button>' +
          '    <button type="button" class="amzssa-tpl-vid-dur-card" data-sec="45"><span>45秒</span><small>3段自动拼接</small></button>' +
          '    <button type="button" class="amzssa-tpl-vid-dur-card" data-sec="60"><span>60秒</span><small>4段自动拼接</small></button>' +
          "  </div>" +
          buildInlineDimWidgetHtml("amzssa-tpl", { compact: true })
        : '  <div class="amzssa-dropzone active-paste" id="amzssa-tpl-drop" style="margin-bottom:12px;">' +
          '    <div style="font-size:13px;font-weight:700;color:var(--amzssa-text-amber);">📤 自家沙发或床垫母图（必选 · 支持免下载直接粘贴）</div>' +
          '    <div style="font-size:12px;opacity:.7;margin-top:4px;" id="amzssa-tpl-file-hint">' +
          (prodDataUrl ? "✅ 已自动沿用刚才上传的自家产品图（" + esc(prodName || "当前SKU") + "），可直接点下方按钮继续套图，或粘贴/选新图" : "不用先下载！网页右键复制图片后直接粘进下方框，传 1 次本会话连续套多张场景免重复传！") +
          "    </div>" +
          '    <div id="amzssa-tpl-paste-host" style="width:100%;max-width:520px;margin:8px auto 4px;"></div>' +
          '    <button type="button" class="amzssa-inline-pick-btn" id="amzssa-tpl-pick">📁 或选择电脑本地图片</button>' +
          '    <input type="file" id="amzssa-tpl-file" accept="image/*" style="display:none" />' +
          '    <img id="amzssa-tpl-preview" class="amzssa-preview-media" style="' + (prodDataUrl ? "display:block;max-height:160px;" : "display:none;max-height:160px;") + '" src="' + (prodDataUrl ? esc(prodDataUrl) : "") + '" />' +
          "  </div>" +
          '  <div class="amzssa-form-grid" style="margin-bottom:10px;">' +
          '    <div class="amzssa-field">' +
          "      <label>目标画幅比例（已按模板自动匹配）</label>" +
          '      <select id="amzssa-tpl-ratio" class="amzssa-select">' +
          '        <option value="1:1"' + (defaultRatio === "1:1" ? " selected" : "") + ">1:1（Amazon / Walmart 主图与特写）</option>" +
          '        <option value="4:3"' + (defaultRatio === "4:3" ? " selected" : "") + ">4:3（美式客厅 / 主卧 / Wayfair 场景）</option>" +
          '        <option value="16:9"' + (defaultRatio === "16:9" ? " selected" : "") + ">16:9（独立站首屏 Hero / A+ 宽幅）</option>" +
          '        <option value="3:4"' + (defaultRatio === "3:4" ? " selected" : "") + ">3:4（小红书 / Pinterest 竖图）</option>" +
          '        <option value="9:16"' + (defaultRatio === "9:16" ? " selected" : "") + ">9:16（TikTok / Reels 竖屏海报）</option>" +
          "      </select>" +
          "    </div>" +
          '    <div class="amzssa-field">' +
          "      <label>补充微调（可选，比如改抱枕/光影说明）</label>" +
          '      <input id="amzssa-tpl-note" class="amzssa-input" placeholder="留空即严格按模板原味出图（最稳）" />' +
          "    </div>" +
          "  </div>" +
          buildInlineDimWidgetHtml("amzssa-tpl", { compact: true }) +
          buildMultiCustomizeHtml("amzssa-tpl") +
          '  <label class="amzssa-rev-pixlock-box">' +
          '    <input type="checkbox" id="amzssa-tpl-pixel-lock"' + (!isCutawayOrDiagramTpl ? " checked" : "") + " />" +
          '    <span><strong>' + (isWhiteBgTpl ? "默认开启 · 2秒直出 100% 原面料纯白底" : "默认开启 · 100% 锁死原图面料像素（2K 换景不重画沙发）") + "</strong> — 同角度出图误差 0%；若需旋转沙发拍摄角度、换面料色卡或换软装，取消勾选即可（取消后后台仍自动走 1:1 微距切片 + Lab 锁色）</span>" +
          "  </label>") +
      '  <div class="amzssa-action-row">' +
      (isVideoTpl
        ? '    <button type="button" class="amzssa-action-btn primary" id="amzssa-tpl-go-video">🎬 复制运镜词并前往视频创作台</button>'
        : '    <button type="button" class="amzssa-action-btn" id="amzssa-tpl-send-only">🚀 带入生图台（先调参数再跑）</button>' +
          '    <button type="button" class="amzssa-action-btn primary" id="amzssa-tpl-run-now">⚡ 立即套同款直接出图</button>') +
      "  </div>" +
      "</div>";

    document.body.appendChild(backdrop);

    function cleanup() {
      window.removeEventListener("paste", onPasteTpl);
      backdrop.remove();
    }

    backdrop.querySelector("#amzssa-m-close").addEventListener("click", cleanup);
    backdrop.addEventListener("click", function (e) { if (e.target === backdrop) cleanup(); });

    async function onPasteTpl(e) {
      if (isVideoTpl || !document.getElementById("amzssa-active-modal")) return;
      if (e.target && e.target.closest && e.target.closest(".amzssa-paste-bar")) return;
      if (isTextEditingElement(e.target)) return;
      try {
        var res = await extractImageFromClipboardData(e.clipboardData);
        if (res && res.dataUrl) {
          e.preventDefault();
          setProdImg(res.dataUrl, res.sourceName);
          showToast("✅ 已免下载粘贴自家产品母图！", 3000);
        }
      } catch (err) {
        showToast("粘贴图片失败：" + (err && err.message ? err.message : String(err)), 4500);
      }
    }
    window.addEventListener("paste", onPasteTpl);

    if (isVideoTpl) {
      var tplVidDim = wireInlineDimWidget(backdrop, "amzssa-tpl", { autoPersist: true });
      var selectedVidRatio = defaultRatio === "9:16" ? "9:16" : "16:9";
      var selectedVidSec = 8;
      backdrop.querySelectorAll("#amzssa-tpl-vid-orient .amzssa-tpl-vid-orient-card").forEach(function (cardBtn) {
        cardBtn.addEventListener("click", function () {
          selectedVidRatio = cardBtn.getAttribute("data-ratio") === "9:16" ? "9:16" : "16:9";
          backdrop.querySelectorAll("#amzssa-tpl-vid-orient .amzssa-tpl-vid-orient-card").forEach(function (b) {
            b.classList.toggle("active", b === cardBtn);
          });
        });
      });
      backdrop.querySelectorAll("#amzssa-tpl-vid-dur .amzssa-tpl-vid-dur-card").forEach(function (durBtn) {
        durBtn.addEventListener("click", function () {
          selectedVidSec = Math.max(4, Math.min(60, Number(durBtn.getAttribute("data-sec")) || 8));
          backdrop.querySelectorAll("#amzssa-tpl-vid-dur .amzssa-tpl-vid-dur-card").forEach(function (b) {
            b.classList.toggle("active", b === durBtn);
          });
        });
      });
      backdrop.querySelector("#amzssa-tpl-go-video").addEventListener("click", function () {
        var targetVideoSize = selectedVidRatio === "9:16" ? "720x1280" : "1280x720";
        var targetVideoSec = String(selectedVidSec);
        try {
          if (window.__AMZSSA_AI_CONFIG__ && typeof window.__AMZSSA_AI_CONFIG__.getState === "function") {
            window.__AMZSSA_AI_CONFIG__.getState().updateConfig("size", targetVideoSize);
            window.__AMZSSA_AI_CONFIG__.getState().updateConfig("videoSeconds", targetVideoSec);
          }
          var rawCfg = localStorage.getItem("infinite-canvas:ai_config_store");
          if (rawCfg) {
            var parsedCfg = JSON.parse(rawCfg);
            if (parsedCfg && parsedCfg.state && parsedCfg.state.config) {
              parsedCfg.state.config.size = targetVideoSize;
              parsedCfg.state.config.videoSeconds = targetVideoSec;
              localStorage.setItem("infinite-canvas:ai_config_store", JSON.stringify(parsedCfg));
            }
          }
        } catch (_) {}
        var finalVidPrompt = applyDimensionLockToPrompt(tpl.prompt, "video");
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(finalVidPrompt).catch(function () {});
        }
        cleanup();
        if (window.__AMZSSA_ROUTER__ && typeof window.__AMZSSA_ROUTER__.navigate === "function") {
          window.__AMZSSA_ROUTER__.navigate("/video");
        } else {
          window.history.pushState({}, "", "/video");
          window.dispatchEvent(new PopStateEvent("popstate"));
        }
        if (window.__AMZSSA_CMD_STORE__ && typeof window.__AMZSSA_CMD_STORE__.getState === "function") {
          setTimeout(function () {
            var st = window.__AMZSSA_CMD_STORE__.getState();
            if (typeof st.dispatchVideo === "function") {
              st.dispatchVideo({ prompt: finalVidPrompt, run: false });
            }
          }, 80);
        }
        showToast(
          "🎬 已按【" +
            (selectedVidRatio === "9:16" ? "📱 竖屏 9:16" : "🖥️ 横屏 16:9") +
            " · " +
            targetVideoSec +
            "秒" +
            (selectedVidSec > 15 ? "自动续拍拼接" : "") +
            "】带入视频创作台并复制运镜词！",
          5000
        );
      });
      return;
    }

    var drop = backdrop.querySelector("#amzssa-tpl-drop");
    var fileIn = backdrop.querySelector("#amzssa-tpl-file");
    var prev = backdrop.querySelector("#amzssa-tpl-preview");
    var hint = backdrop.querySelector("#amzssa-tpl-file-hint");
    var tplDim = wireInlineDimWidget(backdrop, "amzssa-tpl", { autoPersist: true });
    var tplPixelLockChk = backdrop.querySelector("#amzssa-tpl-pixel-lock");
    var tplRunBtn = backdrop.querySelector("#amzssa-tpl-run-now");
    var tplMulti = wireMultiCustomizeSection(backdrop, "amzssa-tpl", {
      onChange: function (st) {
        if (tplRunBtn) {
          tplRunBtn.textContent =
            st.swatches.length >= 2
              ? "🎨 一键批量出齐 " + st.swatches.length + " 色同场景套图"
              : "⚡ 立即套同款直接出图";
        }
      },
    });

    function setProdImg(dataUrl, name) {
      prodDataUrl = dataUrl;
      prodName = name || "自家产品图";
      lastOperatorProductDataUrl = prodDataUrl;
      lastOperatorProductName = prodName;
      prev.src = dataUrl;
      prev.style.display = "block";
      hint.textContent = "✅ 已加载：" + prodName + "（本会话自动记住，换套其他场景无需重复上传）";
    }

    var tplPasteHost = backdrop.querySelector("#amzssa-tpl-paste-host");
    if (tplPasteHost) {
      tplPasteHost.appendChild(createPasteBarElement({
        compact: true,
        placeholder: "📋 免下载粘贴处：点此按 Ctrl+V，或右键→粘贴自家图/图片链接",
        onImage: function (dUrl, name) { setProdImg(dUrl, name); },
      }));
    }
    var tplPick = backdrop.querySelector("#amzssa-tpl-pick");
    if (tplPick) {
      tplPick.addEventListener("click", function (e) {
        e.stopPropagation();
        fileIn.click();
      });
    }
    drop.addEventListener("click", function (e) {
      if (e.target && e.target.closest && e.target.closest(".amzssa-paste-bar, button, input")) return;
      fileIn.click();
    });
    drop.addEventListener("dragover", function (e) { e.preventDefault(); });
    drop.addEventListener("drop", async function (e) {
      e.preventDefault();
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f && f.type && f.type.indexOf("image/") === 0) setProdImg(await fileToDataUrl(f), f.name);
    });
    fileIn.addEventListener("change", async function (e) {
      var f = e.target.files && e.target.files[0];
      if (f) setProdImg(await fileToDataUrl(f), f.name);
    });

    function launchApply(autoRun) {
      if (!prodDataUrl) {
        showToast("⚠️ 请先点上方虚线框上传（或 Ctrl+V 粘贴）你家沙发/床垫的实拍图或白底母图！");
        return;
      }
      var chosenRatio = (backdrop.querySelector("#amzssa-tpl-ratio").value || defaultRatio).trim();
      var extraNote = (backdrop.querySelector("#amzssa-tpl-note").value || "").trim();
      var finalPrompt = tpl.prompt;
      if (extraNote) {
        finalPrompt += "\nAdditional user product fidelity requirement: " + extraNote;
      }
      // Sync target aspect ratio into localStorage ai_config_store so /image matches template automatically
      try {
        var raw = localStorage.getItem("infinite-canvas:ai_config_store");
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && parsed.state && parsed.state.config) {
            parsed.state.config.size = chosenRatio;
            localStorage.setItem("infinite-canvas:ai_config_store", JSON.stringify(parsed));
          }
        }
      } catch (_) {}

      if (autoRun && tplMulti.swatches.length >= 2) {
        cleanup();
        openBatchSwatchRunnerModal({
          titleLabel: tpl.title || "独立站模板多色变体",
          basePrompt: finalPrompt,
          ownSofaDataUrl: prodDataUrl,
          compSceneDataUrl: "",
          swatches: tplMulti.swatches,
          propItems: tplMulti.propItems,
          aspectRatio: chosenRatio,
        });
        return;
      }

      if (
        autoRun &&
        tplPixelLockChk &&
        tplPixelLockChk.checked &&
        tplMulti.swatches.length === 0 &&
        tplMulti.propItems.length === 0
      ) {
        cleanup();
        openPixelLockSceneModal(prodDataUrl, {
          scenePrompt: finalPrompt,
          pureWhiteBg: isWhiteBgTpl,
          aspectRatio: chosenRatio,
          autoRun: true,
        });
        return;
      }

      cleanup();
      sendToImageStudio({
        prompt: finalPrompt,
        ownSofaDataUrl: prodDataUrl,
        swatchDataUrl: tplMulti.swatchDataUrl,
        propItems: tplMulti.propItems,
        autoRun: autoRun,
      });
      var extraCount = (tplMulti.swatchDataUrl ? 1 : 0) + tplMulti.propItems.length;
      showToast(
        autoRun
          ? "⚡ 已自动套用「" + tpl.title + "」（" + chosenRatio + (extraCount ? " · 含 " + extraCount + " 张色卡/软装图" : "") + "）并启动出图！"
          : "🚀 已带入快速生图台并挂好全部参考图，确认参数后点生成即可！",
        4800
      );
    }

    backdrop.querySelector("#amzssa-tpl-send-only").addEventListener("click", function () { launchApply(false); });
    backdrop.querySelector("#amzssa-tpl-run-now").addEventListener("click", function () { launchApply(true); });
  }

  window.__AMZSSA_APPLY_TEMPLATE__ = openApplyTemplateModal;

  // =========================================================================
  // =========================================================================
  // 4D. v5.47 二阶段非阻塞 Flow 轮询器 + /video 主机成片自动回填 + 120 条可搜索历史成片找回
  // =========================================================================
  var amzssaFlowTaskErrCounts = Object.create(null);
  var amzssaFlowTaskBaseIdx = Object.create(null);
  var AMZSSA_SYNCED_VIDEOS_KEY = "amzssa-video-logs-synced-v1";
  var amzssaSyncHostVideosBusy = false;

  function resolveAMZSSAFlowCandidateBases(task) {
    var list = [];
    var add = function (u) {
      var clean = String(u || "").replace(/\/+$/, "").replace(/\/v1$/i, "");
      if (clean && list.indexOf(clean) === -1) list.push(clean);
    };
    var meta = (task && task.amzssaFlow) || {};
    if (meta.activeBase) add(meta.activeBase);
    if (Array.isArray(meta.candidates)) meta.candidates.forEach(add);
    if (window.location && window.location.origin && /^https?:\/\//i.test(window.location.origin)) {
      add(window.location.origin + "/api/amzssa/proxy/flow");
    }
    if (window.location && window.location.hostname) {
      var host = window.location.hostname;
      if (host && host !== "localhost" && host !== "127.0.0.1" && host !== "::1") {
        add("http://" + host + ":8788");
      }
    }
    add("http://127.0.0.1:3000/api/amzssa/proxy/flow");
    add("http://127.0.0.1:8788");
    return list;
  }

  function publishAMZSSALiveFlowJob(jobId, info) {
    if (typeof window === "undefined") return;
    window.__AMZSSA_FLOW_LIVE_JOBS__ = window.__AMZSSA_FLOW_LIVE_JOBS__ || {};
    if (!info) {
      delete window.__AMZSSA_FLOW_LIVE_JOBS__[jobId];
    } else {
      window.__AMZSSA_FLOW_LIVE_JOBS__[jobId] = Object.assign({ jobId: jobId, updatedAt: Date.now() }, info);
    }
    try {
      window.dispatchEvent(new CustomEvent("amzssa-flow-progress", { detail: info || { jobId: jobId, done: true } }));
    } catch (_) {}
  }

  window.__AMZSSA_POLL_FLOW_TASK__ = async function (task, cfg, opts) {
    var jobId = String((task && task.id) || "").trim();
    if (!jobId) return { status: "failed", error: "缺少 Flow 任务 ID" };
    var signal = opts && opts.signal;
    if (signal && signal.aborted) throw new DOMException("已取消 Flow 视频生成", "AbortError");

    var meta = (task && task.amzssaFlow) || {};
    var bases = resolveAMZSSAFlowCandidateBases(task);
    var curIdx = Number(amzssaFlowTaskBaseIdx[jobId]) || 0;
    var activeBase = bases[curIdx % bases.length];
    var apiKey = meta.apiKey || (cfg && cfg.apiKey) || "amzssa-flow-local";
    var headers = { Authorization: "Bearer " + apiKey };

    var statusResp = null;
    try {
      var r = await fetch(activeBase + "/v1/flow/jobs/" + encodeURIComponent(jobId), {
        method: "GET",
        headers: headers,
        signal: signal,
      });
      var text = await r.text();
      var parsed = null;
      try { parsed = JSON.parse(text); } catch (_) {}
      if (!r.ok) {
        var errMsg = (parsed && parsed.error) || ("HTTP " + r.status);
        if (r.status === 401 || r.status === 403 || r.status === 404) {
          delete amzssaFlowTaskErrCounts[jobId];
          delete amzssaFlowTaskBaseIdx[jobId];
          publishAMZSSALiveFlowJob(jobId, null);
          return { status: "failed", error: errMsg };
        }
        throw new Error(errMsg);
      }
      statusResp = parsed || {};
      amzssaFlowTaskErrCounts[jobId] = 0;
    } catch (pollErr) {
      if (signal && signal.aborted) throw new DOMException("已取消 Flow 视频生成", "AbortError");
      if (pollErr && (pollErr.name === "AbortError" || pollErr.code === "ERR_CANCELED")) throw pollErr;
      var cnt = (Number(amzssaFlowTaskErrCounts[jobId]) || 0) + 1;
      amzssaFlowTaskErrCounts[jobId] = cnt;
      if (bases.length > 1) {
        amzssaFlowTaskBaseIdx[jobId] = (curIdx + 1) % bases.length;
      }
      if (cnt > 24) {
        delete amzssaFlowTaskErrCounts[jobId];
        delete amzssaFlowTaskBaseIdx[jobId];
        publishAMZSSALiveFlowJob(jobId, null);
        return {
          status: "failed",
          error:
            "轮询主机视频状态连续断连（约 60 秒）" +
            (pollErr && pollErr.message ? "：" + String(pollErr.message).slice(0, 120) : "") +
            "，请点顶部「Flow视频」查看后台成片（主机仍会自动拼接）",
        };
      }
      return { status: "pending" };
    }

    if (statusResp.status === "failed") {
      delete amzssaFlowTaskErrCounts[jobId];
      delete amzssaFlowTaskBaseIdx[jobId];
      publishAMZSSALiveFlowJob(jobId, null);
      return { status: "failed", error: statusResp.error || "Google Flow 视频生成失败" };
    }

    if (statusResp.status === "done" && statusResp.media_path) {
      publishAMZSSALiveFlowJob(jobId, {
        status: "downloading",
        progress: "100%",
        ratio: meta.finalRatio || "16:9",
        totalDuration: meta.finalDur || 8,
        segmentTotal: meta.segmentTotal || 1,
      });
      var dlBases = [activeBase].concat(bases.filter(function (b) { return b !== activeBase; }));
      var lastUrl = activeBase + statusResp.media_path + (apiKey ? "&key=" + encodeURIComponent(apiKey) : "");
      try {
        for (var i = 0; i < dlBases.length; i++) {
          var mediaUrl = dlBases[i] + statusResp.media_path + (apiKey ? "&key=" + encodeURIComponent(apiKey) : "");
          lastUrl = mediaUrl;
          try {
            var vr = await fetch(mediaUrl, { signal: signal });
            if (vr.ok) {
              var blob = await vr.blob();
              delete amzssaFlowTaskErrCounts[jobId];
              delete amzssaFlowTaskBaseIdx[jobId];
              publishAMZSSALiveFlowJob(jobId, null);
              return { status: "completed", result: { blob: blob } };
            }
          } catch (_) {}
        }
      } finally {
        delete amzssaFlowTaskErrCounts[jobId];
        delete amzssaFlowTaskBaseIdx[jobId];
        publishAMZSSALiveFlowJob(jobId, null);
      }
      return { status: "completed", result: { url: lastUrl, mimeType: "video/mp4" } };
    }

    publishAMZSSALiveFlowJob(jobId, {
      status: statusResp.status || "running",
      ratio: meta.finalRatio || "16:9",
      queuePosition: Number(statusResp.queue_position) || 0,
      runningCount: Number(statusResp.running_count) || 0,
      queuedCount: Number(statusResp.queued_count) || 0,
      progress: statusResp.progress || "",
      activeProgress: statusResp.active_progress || "",
      estimatedWaitSec: Number(statusResp.estimated_wait_sec) || 0,
      segmentIndex: Number(statusResp.segment_index) || 0,
      segmentTotal: Number(statusResp.segment_total) || meta.segmentTotal || 1,
      totalDuration: meta.finalDur || 8,
      pacing: statusResp.pacing || null,
    });
    return { status: "pending" };
  };

  window.__AMZSSA_SYNC_HOST_VIDEOS_TO_LOGS__ = async function (manual) {
    if (amzssaSyncHostVideosBusy) return 0;
    var db = window.__AMZSSA_VIDEO_LOGS_DB__;
    if (!db || typeof db.iterate !== "function" || typeof db.setItem !== "function") return 0;
    amzssaSyncHostVideosBusy = true;
    try {
      var r = await apiFetch("/api/amzssa/flow/queue?limit=120", { method: "GET" });
      var d = await r.json();
      if (!r.ok || !d || !Array.isArray(d.recentVideos)) return 0;

      function normVideoPromptKey(raw) {
        var s = String(raw || "").trim();
        if (!s) return "";
        s = s.replace(/^NO SUBTITLES,?\s*NO CAPTIONS,?\s*NO TEXT OF ANY KIND ON SCREEN\.?\s*/i, "");
        s = s.replace(/^\[Continuous Shot Part \d+ of \d+[^\]]*\]:?\s*/i, "");
        s = s.replace(/^(?:☁️\s*主机成片\s*·\s*|🎬\s*\d+s拼接\s*·\s*)/, "");
        s = s.replace(/\s+/g, " ").trim().toLowerCase();
        return s.slice(0, 42);
      }

      var existingLogs = [];
      await db.iterate(function (val) {
        if (val) existingLogs.push(val);
      });

      var existingIds = Object.create(null);
      var existingFiles = Object.create(null);
      var existingJobIds = Object.create(null);
      var nativeLogs = [];
      var hostLogs = [];
      var nativeFingerprints = [];

      existingLogs.forEach(function (lg) {
        if (lg.id) existingIds[lg.id] = 1;
        var isHostRec = Boolean(lg.amzssaHostSynced || /^amzssa-host-/.test(String(lg.id || "")));
        if (isHostRec) {
          hostLogs.push(lg);
          return;
        }
        nativeLogs.push(lg);
        if (lg.status === "success" || lg.status === "pending") {
          if (lg.amzssaFileName) existingFiles[lg.amzssaFileName] = 1;
          if (lg.amzssaJobId) existingJobIds[lg.amzssaJobId] = 1;
          if (lg.task && lg.task.id) existingJobIds[lg.task.id] = 1;
          if (lg.video && lg.video.url && lg.video.url.indexOf("path=") !== -1) {
            try {
              var m = decodeURIComponent(lg.video.url).match(/([^\\/]+\.mp4)/i);
              if (m) existingFiles[m[1]] = 1;
            } catch (_) {}
          }
          var pk = normVideoPromptKey(lg.prompt || lg.title);
          if (pk.length >= 10) {
            nativeFingerprints.push({ pKey: pk, ts: Number(lg.createdAt) || 0 });
          }
        }
      });

      function matchesNative(jobId, fileName, promptStr, tsMs) {
        if (jobId && existingJobIds[jobId]) return true;
        if (fileName && existingFiles[fileName]) return true;
        var pk = normVideoPromptKey(promptStr);
        if (pk.length >= 10 && nativeFingerprints.length) {
          var targetTs = Number(tsMs) || 0;
          for (var ni = 0; ni < nativeFingerprints.length; ni++) {
            var nf = nativeFingerprints[ni];
            if (nf.pKey.length < 10) continue;
            var textMatch = nf.pKey === pk || nf.pKey.indexOf(pk) === 0 || pk.indexOf(nf.pKey) === 0;
            if (!textMatch) continue;
            if (!targetTs || !nf.ts || Math.abs(nf.ts - targetTs) <= 25 * 60 * 1000) {
              return true;
            }
          }
        }
        return false;
      }

      // v5.48 ISSUE-REF: Auto-heal any native record that cached the wrong 6,348,027 B 720x1280 scene-293 blob
      var healed = 0;
      var v293 = d.recentVideos.find(function (v) {
        return v && v.fileName === "scene-293.mp4" && v.playUrl && Number(v.bytes) > 10000 && Number(v.bytes) !== 6348027;
      });
      if (v293) {
        for (var hi = 0; hi < nativeLogs.length; hi++) {
          var nlg = nativeLogs[hi];
          if (
            nlg &&
            nlg.video &&
            Number(nlg.video.bytes) === 6348027 &&
            Number(nlg.video.width) === 720 &&
            Number(nlg.video.height) === 1280
          ) {
            var patchedLog = Object.assign({}, nlg, {
              size: "1280x720",
              amzssaFileName: "scene-293.mp4",
              amzssaJobId: v293.jobId || "531ee9a2",
              video: Object.assign({}, nlg.video, {
                url: v293.playUrl,
                storageKey: "",
                width: 1280,
                height: 720,
                bytes: Number(v293.bytes) || 0,
                mimeType: "video/mp4",
              }),
            });
            await db.setItem(nlg.id, patchedLog);
            existingFiles["scene-293.mp4"] = 1;
            if (v293.jobId) existingJobIds[v293.jobId] = 1;
            healed++;
          }
        }
      }

      // v5.48: Auto-clean existing duplicate amzssa-host-* rows that collide with a native record or completed stitch
      var rawSegHiddenMap = Object.create(null);
      d.recentVideos.forEach(function (v) {
        if (v && v.fileName && v.parentStitchedReady) rawSegHiddenMap[v.fileName] = 1;
      });
      var removed = 0;
      if (typeof db.removeItem === "function") {
        for (var di = 0; di < hostLogs.length; di++) {
          var hl = hostLogs[di];
          var dupOfNative = matchesNative(hl.amzssaJobId, hl.amzssaFileName, hl.prompt, hl.createdAt);
          var supersededSeg = Boolean(hl.amzssaFileName && rawSegHiddenMap[hl.amzssaFileName]);
          if (dupOfNative || supersededSeg) {
            await db.removeItem(hl.id);
            delete existingIds[hl.id];
            removed++;
          } else {
            if (hl.amzssaFileName) existingFiles[hl.amzssaFileName] = 1;
            if (hl.amzssaJobId) existingJobIds[hl.amzssaJobId] = 1;
          }
        }
      }

      var syncedSet = Object.create(null);
      try {
        var prevArr = JSON.parse(localStorage.getItem(AMZSSA_SYNCED_VIDEOS_KEY) || "[]");
        if (Array.isArray(prevArr)) prevArr.forEach(function (fn) { syncedSet[fn] = 1; });
      } catch (_) {}

      var added = 0;
      var toSync = d.recentVideos.filter(function (v) {
        if (!v || !v.fileName || !v.playUrl) return false;
        // Skip raw intermediate segments when their full stitched long video is ready
        if (v.parentStitchedReady) return false;
        return true;
      });

      for (var i = 0; i < toSync.length; i++) {
        var v = toSync[i];
        var recId = "amzssa-host-" + String(v.fileName).replace(/[^a-zA-Z0-9_-]/g, "_");
        if (existingIds[recId] || matchesNative(v.jobId, v.fileName, v.prompt || v.promptPreview, v.mtimeMs)) {
          syncedSet[v.fileName] = 1;
          continue;
        }
        // Respect user deletions on auto-sync; manual click force-restores all missing host videos
        if (!manual && syncedSet[v.fileName]) continue;

        var isPortrait = v.aspectRatio === "9:16";
        var durSec = Number(v.duration) || (v.isStitched ? 30 : 15);
        var cleanLabel = (v.promptPreview || v.fileName).replace(/\s+/g, " ").trim();
        var prefix = v.isStitched ? "🎬 " + durSec + "s拼接 · " : "☁️ 主机成片 · ";
        var ts = Math.round(Number(v.mtimeMs) || Date.now());
        var logRecord = {
          id: recId,
          createdAt: ts,
          title: prefix + cleanLabel.slice(0, 14),
          prompt: v.prompt || v.promptPreview || ("主机已生成成片：" + v.fileName),
          time: new Date(ts).toLocaleString("zh-CN", { hour12: false }),
          model: v.model || "flow-omni-1.2-flash",
          config: {
            model: v.model || "flow-omni-1.2-flash",
            videoModel: v.model || "flow-omni-1.2-flash",
            size: isPortrait ? "720x1280" : "1280x720",
            vquality: "720",
            videoSeconds: String(durSec),
            videoGenerateAudio: "true",
            videoWatermark: "false",
            videoMode: "frames",
          },
          references: [],
          durationMs: 0,
          size: isPortrait ? "720x1280" : "1280x720",
          resolution: "720",
          seconds: String(durSec),
          status: "success",
          video: {
            id: "vid-" + recId,
            url: v.playUrl,
            storageKey: "",
            durationMs: 0,
            width: isPortrait ? 720 : 1280,
            height: isPortrait ? 1280 : 720,
            bytes: Number(v.bytes) || 0,
            mimeType: "video/mp4",
          },
          amzssaHostSynced: true,
          amzssaFileName: v.fileName,
          amzssaJobId: v.jobId || "",
        };
        await db.setItem(recId, logRecord);
        syncedSet[v.fileName] = 1;
        added++;
      }

      try {
        localStorage.setItem(AMZSSA_SYNCED_VIDEOS_KEY, JSON.stringify(Object.keys(syncedSet).slice(-400)));
      } catch (_) {}

      if ((added > 0 || removed > 0 || healed > 0) && typeof window.__AMZSSA_RELOAD_VIDEO_LOGS__ === "function") {
        await window.__AMZSSA_RELOAD_VIDEO_LOGS__();
      }
      if (manual) {
        showToast(
          added > 0 || removed > 0 || healed > 0
            ? "✅ 同步完成：" +
                (added > 0 ? "找回 " + added + " 条" : "无缺失记录") +
                (removed > 0 ? "，自动清理 " + removed + " 条重复项" : "") +
                (healed > 0 ? "，自动修复 " + healed + " 条错位成片" : "")
            : "✅ 左侧「生成记录」已是最新（主机共 " + toSync.length + " 条完整成片均已同步）"
        );
      }
      return added;
    } catch (err) {
      if (manual) showToast("同步主机成片失败：" + (err && err.message ? err.message : String(err)));
      return 0;
    } finally {
      amzssaSyncHostVideosBusy = false;
    }
  };

  function mountVideoLogsSyncButton(path) {
    var existing = document.getElementById("amzssa-video-logs-sync-bar");
    if (path !== "/video") {
      if (existing) existing.remove();
      return;
    }
    if (existing && existing.isConnected) return;
    var aside = document.querySelector("main aside");
    if (!aside) return;
    var bar = document.createElement("div");
    bar.id = "amzssa-video-logs-sync-bar";
    bar.style.cssText =
      "display:flex;gap:6px;align-items:center;margin-bottom:10px;padding:7px 9px;border-radius:10px;" +
      "background:rgba(245,158,11,0.10);border:1px solid rgba(245,158,11,0.32);font-size:12px;";
    bar.innerHTML =
      '<button type="button" id="amzssa-btn-sync-host-videos" class="amzssa-action-btn primary" style="flex:1;padding:4px 8px;font-size:12px;white-space:nowrap;">☁️ 同步主机历史视频</button>' +
      '<button type="button" id="amzssa-btn-open-flow-from-logs" class="amzssa-action-btn" style="padding:4px 8px;font-size:12px;white-space:nowrap;" title="打开 120 条可搜索历史成片找回中心">队列/搜索</button>';
    var anchor = aside.querySelector(".space-y-3");
    if (anchor && anchor.parentNode === aside) {
      aside.insertBefore(bar, anchor);
    } else {
      aside.insertBefore(bar, aside.firstChild);
    }
    bar.querySelector("#amzssa-btn-sync-host-videos").addEventListener("click", function () {
      window.__AMZSSA_SYNC_HOST_VIDEOS_TO_LOGS__(true);
    });
    bar.querySelector("#amzssa-btn-open-flow-from-logs").addEventListener("click", openFlowQueueModal);
  }

  function openFlowQueueModal() {
    closeActiveModals();
    var backdrop = document.createElement("div");
    backdrop.className = "amzssa-modal-backdrop";
    backdrop.id = "amzssa-active-modal";

    function escH(s) {
      return String(s || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }
    function fmtTime(iso) {
      if (!iso) return "";
      try {
        var d = new Date(iso);
        var p = function (n) { return String(n).padStart(2, "0"); };
        return p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
      } catch {
        return "";
      }
    }

    backdrop.innerHTML =
      '<div class="amzssa-modal-card wide" style="max-width:1020px;">' +
      '  <div class="amzssa-modal-header">' +
      '    <div class="amzssa-modal-title">📺 Google Flow 共享视频实时队列 &amp; 历史成片找回中心（最近 120 条）</div>' +
      '    <button type="button" class="amzssa-close-btn" id="amzssa-m-close">×</button>' +
      "  </div>" +
      '  <div class="amzssa-info-card" style="margin-bottom:12px;">' +
      "    <b>使用须知：</b>主机 Google Flow 采用单通道顺序高清出片，<b>超过 15 秒的长视频主机后台会自动续拍并无缝拼接</b>。切页、刷新或关掉网页都不影响后台出片与拼接，出好后可直接在下方检索下载，或在「视频创作」页左侧点「同步主机历史视频」一键找回！" +
      "  </div>" +
      '  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
      '    <div style="font-size:13.5px;font-weight:700;" id="amzssa-fq-summary">正在查询主机 Flow 队列状态...</div>' +
      '    <div style="display:flex;gap:6px;">' +
      '      <button type="button" class="amzssa-action-btn" id="amzssa-fq-sync-logs" style="padding:5px 12px;font-size:12px;">☁️ 同步到视频创作记录</button>' +
      '      <button type="button" class="amzssa-action-btn" id="amzssa-fq-refresh" style="padding:5px 12px;font-size:12px;">🔄 立即刷新</button>' +
      "    </div>" +
      "  </div>" +
      '  <div id="amzssa-fq-active" style="margin-bottom:14px;"></div>' +
      '  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px;">' +
      '    <div style="font-size:13.5px;font-weight:700;" id="amzssa-fq-recent-title">🎬 主机历史已生成 MP4 成片</div>' +
      '    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
      '      <button type="button" class="amzssa-action-btn primary" data-fq-filter="clean" style="padding:4px 10px;font-size:12px;">🎬 完整成片</button>' +
      '      <button type="button" class="amzssa-action-btn" data-fq-filter="today" style="padding:4px 10px;font-size:12px;">📅 今日生成</button>' +
      '      <button type="button" class="amzssa-action-btn" data-fq-filter="all" style="padding:4px 10px;font-size:12px;">📂 全部（含分段）</button>' +
      '      <input type="text" id="amzssa-fq-search" class="amzssa-input" placeholder="搜提示词 / scene-286..." style="width:200px;padding:4px 10px;font-size:12px;" />' +
      "    </div>" +
      "  </div>" +
      '  <div id="amzssa-fq-recent"></div>' +
      '  <div id="amzssa-fq-more-wrap" style="text-align:center;margin-top:12px;display:none;">' +
      '    <button type="button" class="amzssa-action-btn" id="amzssa-fq-more-btn">展开更多历史成片</button>' +
      "  </div>" +
      "</div>";

    document.body.appendChild(backdrop);

    var summaryEl = backdrop.querySelector("#amzssa-fq-summary");
    var activeEl = backdrop.querySelector("#amzssa-fq-active");
    var recentEl = backdrop.querySelector("#amzssa-fq-recent");
    var recentTitleEl = backdrop.querySelector("#amzssa-fq-recent-title");
    var refreshBtn = backdrop.querySelector("#amzssa-fq-refresh");
    var syncLogsBtn = backdrop.querySelector("#amzssa-fq-sync-logs");
    var searchInp = backdrop.querySelector("#amzssa-fq-search");
    var moreWrap = backdrop.querySelector("#amzssa-fq-more-wrap");
    var moreBtn = backdrop.querySelector("#amzssa-fq-more-btn");
    var filterBtns = Array.from(backdrop.querySelectorAll("[data-fq-filter]"));
    var pollTimer = null;

    var allRecentVideos = [];
    var activeFilter = "clean";
    var searchKeyword = "";
    var visibleLimit = 24;

    function cleanup() {
      if (pollTimer) clearInterval(pollTimer);
      backdrop.remove();
    }
    backdrop.querySelector("#amzssa-m-close").addEventListener("click", cleanup);
    backdrop.addEventListener("click", function (e) { if (e.target === backdrop) cleanup(); });

    function renderRecentVideos() {
      var nowD = new Date();
      var todayStart = new Date(nowD.getFullYear(), nowD.getMonth(), nowD.getDate()).getTime();
      var kw = searchKeyword.trim().toLowerCase();

      var filtered = allRecentVideos.filter(function (v) {
        if (activeFilter === "clean" && v.parentStitchedReady) return false;
        if (activeFilter === "today" && (Number(v.mtimeMs) || 0) < todayStart) return false;
        if (kw) {
          var hay = (
            String(v.fileName || "") + " " +
            String(v.promptPreview || "") + " " +
            String(v.prompt || "") + " " +
            String(v.jobId || "") + " " +
            String(v.segmentLabel || "")
          ).toLowerCase();
          if (hay.indexOf(kw) === -1) return false;
        }
        return true;
      });

      recentTitleEl.textContent =
        "🎬 主机历史已生成 MP4 成片（当前显示 " +
        Math.min(visibleLimit, filtered.length) +
        " / " +
        filtered.length +
        " 条 · 共扫描 " +
        allRecentVideos.length +
        " 条）";

      if (!filtered.length) {
        recentEl.innerHTML = '<div class="amzssa-info-card" style="opacity:.75;">当前筛选条件下暂无匹配的视频成片（可切至「全部（含分段）」或清空搜索词）。</div>';
        moreWrap.style.display = "none";
        return;
      }

      var slice = filtered.slice(0, visibleLimit);
      var grid = document.createElement("div");
      grid.className = "amzssa-flow-recent-grid";
      slice.forEach(function (v) {
        var card = document.createElement("div");
        card.className = "amzssa-flow-recent-card";
        var sizeMb = ((v.bytes || 0) / (1024 * 1024)).toFixed(2);
        var badges = [];
        if (v.isStitched) {
          badges.push('<span style="background:rgba(16,185,129,0.2);color:#10b981;padding:1px 6px;border-radius:6px;font-size:12px;font-weight:700;">🎬 ' + escH(v.duration ? v.duration + "s 完整拼接" : "完整拼接") + "</span>");
        } else if (v.segmentLabel) {
          badges.push('<span style="background:rgba(148,163,184,0.2);color:var(--amzssa-ink-2);padding:1px 6px;border-radius:6px;font-size:12px;">' + escH(v.segmentLabel) + "</span>");
        } else if (v.duration) {
          badges.push('<span style="background:rgba(245,158,11,0.16);color:var(--amzssa-text-amber);padding:1px 6px;border-radius:6px;font-size:12px;font-weight:700;">' + escH(v.duration + "s") + "</span>");
        }
        if (v.aspectRatio) {
          badges.push('<span style="opacity:.75;font-size:12px;">' + escH(v.aspectRatio) + "</span>");
        }
        var promptLine = v.promptPreview
          ? '<div style="font-size:12px;opacity:.8;line-height:1.4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;" title="' + escH(v.prompt || v.promptPreview) + '">' + escH(v.promptPreview) + "</div>"
          : "";
        card.innerHTML =
          '<video src="' + escH(v.playUrl) + '" controls preload="none" playsinline></video>' +
          '<div class="amzssa-flow-recent-meta">' +
          '  <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-bottom:2px;">' + badges.join("") + "</div>" +
          '  <div style="font-weight:700;font-size:12px;word-break:break-all;">' + escH(v.fileName) + "</div>" +
          promptLine +
          '  <div style="opacity:.7;font-size:12px;display:flex;justify-content:space-between;"><span>' + escH(fmtTime(v.mtimeIso)) + "</span><span>" + sizeMb + " MB</span></div>" +
          '  <a class="amzssa-action-btn primary" style="text-align:center;text-decoration:none;padding:5px 10px;font-size:12px;" href="' + escH(v.downloadUrl) + '" download="' + escH(v.fileName) + '">💾 下载高清 MP4</a>' +
          "</div>";
        grid.appendChild(card);
      });
      recentEl.innerHTML = "";
      recentEl.appendChild(grid);

      if (filtered.length > visibleLimit) {
        moreWrap.style.display = "block";
        moreBtn.textContent = "展开更多历史成片（剩余 " + (filtered.length - visibleLimit) + " 条）";
      } else {
        moreWrap.style.display = "none";
      }
    }

    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeFilter = btn.getAttribute("data-fq-filter") || "clean";
        visibleLimit = 24;
        filterBtns.forEach(function (b) { b.classList.toggle("primary", b === btn); });
        renderRecentVideos();
      });
    });
    searchInp.addEventListener("input", function () {
      searchKeyword = searchInp.value || "";
      visibleLimit = 24;
      renderRecentVideos();
    });
    moreBtn.addEventListener("click", function () {
      visibleLimit += 24;
      renderRecentVideos();
    });
    syncLogsBtn.addEventListener("click", function () {
      window.__AMZSSA_SYNC_HOST_VIDEOS_TO_LOGS__(true);
    });

    async function loadQueueData(skipRecentRerender) {
      try {
        var r = await apiFetch("/api/amzssa/flow/queue?limit=120", { method: "GET" });
        var d = await r.json();
        if (!r.ok || !d) throw new Error((d && d.error) || "HTTP " + r.status);

        if (!d.online) {
          summaryEl.textContent = "🔴 主机 Flow 网关当前离线（可查看下方历史成片）";
        } else if (d.runningCount > 0 || d.queuedCount > 0) {
          summaryEl.textContent =
            "🟠 实时状态：运行中 " + d.runningCount + " 个 / 排队中 " + d.queuedCount + " 个" +
            (d.pacing ? "（间隔缓冲中）" : "");
        } else {
          summaryEl.textContent = d.signedIn && d.inProject
            ? "🟢 实时状态：主机 Flow 空闲就绪（现在点生成无需排队！）"
            : "🟡 主机 Flow 待登录/未打开项目";
        }

        var activeJobs = Array.isArray(d.activeJobs) ? d.activeJobs : [];
        if (!activeJobs.length) {
          activeEl.innerHTML = '<div class="amzssa-info-card" style="opacity:.8;">当前没有运行中或排队中的视频任务。</div>';
        } else {
          activeEl.innerHTML = "";
          activeJobs.forEach(function (job) {
            var row = document.createElement("div");
            row.className = "amzssa-flow-job-row" + (job.status === "running" ? " running" : "");
            var badge =
              job.status === "running"
                ? "🎬 正在渲染" + (job.progress ? " (" + escH(job.progress) + ")" : "")
                : "⏳ 排队第 " + job.queuePosition + " 位（约 " + Math.max(1, Math.round((job.estimatedWaitSec || 120) / 60)) + " 分钟）";
            row.innerHTML =
              '<div style="min-width:0;flex:1;">' +
              '  <div style="font-weight:700;margin-bottom:2px;">' + badge + ' <span style="opacity:.55;font-weight:400;">#' + escH(job.id) + "</span></div>" +
              '  <div style="opacity:.74;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + escH(job.promptPreview || "视频任务") + "</div>" +
              "</div>" +
              (job.status === "queued"
                ? '<button type="button" class="amzssa-action-btn" style="padding:4px 10px;font-size:12px;white-space:nowrap;" data-cancel-id="' + escH(job.id) + '">取消排队</button>'
                : '<span style="font-size:12px;color:var(--amzssa-text-amber);font-weight:600;white-space:nowrap;">处理中</span>');
            var cBtn = row.querySelector("[data-cancel-id]");
            if (cBtn) {
              cBtn.addEventListener("click", async function () {
                cBtn.disabled = true;
                cBtn.textContent = "取消中...";
                try {
                  var cr = await apiFetch("/api/amzssa/flow/cancel", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ job_id: job.id }),
                  });
                  var cd = await cr.json();
                  if (!cr.ok || !cd.ok) throw new Error((cd && cd.error) || "取消失败");
                  showToast("✅ 已取消排队任务 #" + job.id);
                  loadQueueData(false);
                  refreshStatus();
                } catch (err) {
                  showToast("取消失败：" + (err && err.message ? err.message : String(err)));
                  cBtn.disabled = false;
                  cBtn.textContent = "取消排队";
                }
              });
            }
            activeEl.appendChild(row);
          });
        }

        var nextVids = Array.isArray(d.recentVideos) ? d.recentVideos : [];
        var prevSig = allRecentVideos.length + ":" + (allRecentVideos[0] ? allRecentVideos[0].fileName : "");
        var nextSig = nextVids.length + ":" + (nextVids[0] ? nextVids[0].fileName : "");
        allRecentVideos = nextVids;
        if (!skipRecentRerender || prevSig !== nextSig) {
          renderRecentVideos();
        }
      } catch (err) {
        summaryEl.textContent = "查询 Flow 队列失败：" + (err && err.message ? err.message : String(err));
      }
    }

    refreshBtn.addEventListener("click", function () { loadQueueData(false); });
    loadQueueData(false);
    pollTimer = setInterval(function () {
      if (!document.getElementById("amzssa-active-modal")) {
        clearInterval(pollTimer);
        return;
      }
      loadQueueData(true);
    }, 6000);
  }

  window.__AMZSSA_OPEN_FLOW_QUEUE__ = openFlowQueueModal;

  var amzssaModelCfgAutoOpened = false;

  async function openModelConfigModal(opts) {
    opts = opts || {};
    function escHtml(s) {
      return String(s == null ? "" : s)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }
    var old = document.getElementById("amzssa-active-modal");
    if (old) old.remove();
    closeAllPods();
    if (typeof closeActiveCustomSelect === "function") closeActiveCustomSelect();

    var storedPin = sessionStorage.getItem("amzssa-model-cfg-pin") || "";
    var hdrs = { "Content-Type": "application/json" };
    if (storedPin) hdrs["X-AMZSSA-Admin-Pin"] = storedPin;

    var cfgData = null;
    var needsPin = false;
    try {
      var r0 = await apiFetch("/api/amzssa/model-config", { method: "GET", headers: hdrs });
      var j0 = await r0.json();
      if (r0.status === 403 && j0 && j0.needsAdminPin) {
        needsPin = true;
      } else if (r0.ok && j0 && j0.ok) {
        cfgData = j0;
      }
    } catch {}

    var bd = document.createElement("div");
    bd.className = "amzssa-modal-backdrop";
    bd.id = "amzssa-active-modal";

    function closeModal() {
      if (typeof closeActiveCustomSelect === "function") closeActiveCustomSelect();
      bd.remove();
    }

    if (needsPin) {
      bd.innerHTML =
        '<div class="amzssa-modal-card" style="max-width:460px;">' +
        '  <div class="amzssa-modal-header">' +
        '    <div class="amzssa-modal-title">' + AMZSSA_ICONS.lockShield + "<span>局域网管理员身份校验</span></div>" +
        '    <button type="button" class="amzssa-close-btn" id="amzssa-mcfg-x" aria-label="关闭">×</button>' +
        "  </div>" +
        '  <div class="amzssa-mcfg-lead">您当前正在通过局域网访问主机工作台。为防止团队成员误改主机 API 密钥，请输入主机 .env 中的管理员口令（ADMIN_PIN，默认 amzssa-admin）。</div>' +
        '  <div class="amzssa-mcfg-field">' +
        '    <label class="amzssa-mcfg-lbl" for="amzssa-mcfg-pin-in">管理员口令</label>' +
        '    <input id="amzssa-mcfg-pin-in" type="password" class="amzssa-input" placeholder="输入 ADMIN_PIN..." autocomplete="off" />' +
        "  </div>" +
        '  <div id="amzssa-mcfg-pin-err" class="amzssa-mcfg-test-res"></div>' +
        '  <div class="amzssa-mcfg-foot">' +
        '    <button type="button" class="amzssa-action-btn" id="amzssa-mcfg-cancel">取消</button>' +
        '    <button type="button" class="amzssa-action-btn amzssa-mcfg-btn-save" id="amzssa-mcfg-pin-go">验证并打开模型配置</button>' +
        "  </div>" +
        "</div>";
      document.body.appendChild(bd);
      bd.querySelector("#amzssa-mcfg-x").onclick = closeModal;
      bd.querySelector("#amzssa-mcfg-cancel").onclick = closeModal;
      bd.addEventListener("click", function (ev) { if (ev.target === bd) closeModal(); });
      bd.querySelector("#amzssa-mcfg-pin-go").onclick = async function () {
        var pv = (bd.querySelector("#amzssa-mcfg-pin-in").value || "").trim();
        var errEl = bd.querySelector("#amzssa-mcfg-pin-err");
        if (!pv) {
          errEl.className = "amzssa-mcfg-test-res is-err";
          errEl.textContent = "请输入管理员口令";
          return;
        }
        var vr = await apiFetch("/api/amzssa/verify-admin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pin: pv }),
        });
        if (vr.ok) {
          sessionStorage.setItem("amzssa-model-cfg-pin", pv);
          closeModal();
          openModelConfigModal(opts);
        } else {
          errEl.className = "amzssa-mcfg-test-res is-err";
          errEl.textContent = "口令错误，请核对主机 .env 中的 ADMIN_PIN";
        }
      };
      return;
    }

    var state = cfgData || {
      preset: "relay",
      geminiBase: "https://generativelanguage.googleapis.com",
      imageBase: "https://generativelanguage.googleapis.com",
      imageProtocol: "auto",
      imageModel: "gemini-3-pro-image-preview",
      openaiBase: "https://api.openai.com/v1",
      textModel: "gpt-4.1",
      geminiModel: "gemini-2.5-pro",
      httpProxy: "",
      bindHost: "127.0.0.1",
      hasGeminiKey: false,
      hasOpenaiKey: false,
      hasImageKey: false,
      geminiKeyMasked: "",
      openaiKeyMasked: "",
      imageKeyMasked: "",
      imageReady: false,
      brainReady: false,
    };

    var curPreset = state.preset || "relay";
    var IMG_MODELS = [
      { v: "gemini-3-pro-image-preview", lb: "gemini-3-pro-image-preview（推荐 · 2K 高画质精修）" },
      { v: "gemini-3.1-flash-image-preview", lb: "gemini-3.1-flash-image-preview（1K 极速出图）" },
      { v: "gemini-2.5-flash-image-preview", lb: "gemini-2.5-flash-image-preview（经典稳定版）" },
      { v: "gpt-image-1", lb: "gpt-image-1（OpenAI 官方 / OpenAI 图像协议）" },
      { v: "dall-e-3", lb: "dall-e-3（OpenAI DALL-E 3）" },
      { v: "__custom__", lb: "自定义填写其他模型 ID..." },
    ];
    var TXT_MODELS = [
      { v: "gpt-4.1", lb: "gpt-4.1（推荐 · 竞品反推与脚本拆解）" },
      { v: "gpt-4o", lb: "gpt-4o（多模态识图通用）" },
      { v: "gpt-5.4-mini", lb: "gpt-5.4-mini（高性价比快速推理）" },
      { v: "gemini-2.5-pro", lb: "gemini-2.5-pro（Gemini 多模态长上下文）" },
      { v: "deepseek-chat", lb: "deepseek-chat（DeepSeek 文本模型）" },
      { v: "__custom__", lb: "自定义填写其他模型 ID..." },
    ];

    function buildModelSelectOptions(list, curVal) {
      var found = list.some(function (x) { return x.v === curVal; });
      return list.map(function (x) {
        var sel = (found ? x.v === curVal : x.v === "__custom__") ? " selected" : "";
        return '<option value="' + escHtml(x.v) + '"' + sel + ">" + escHtml(x.lb) + "</option>";
      }).join("");
    }

    var savedRelayBase =
      state.openaiBase && !/api\.openai\.com|googleapis\.com/i.test(state.openaiBase)
        ? state.openaiBase.replace(/\/v1$/i, "")
        : (state.geminiBase && !/googleapis\.com/i.test(state.geminiBase) ? state.geminiBase : "");
    var anyMaskedKey = state.imageKeyMasked || state.geminiKeyMasked || state.openaiKeyMasked || "";

    bd.innerHTML =
      '<div class="amzssa-modal-card" style="max-width:740px;">' +
      '  <div class="amzssa-modal-header">' +
      '    <div class="amzssa-modal-title">' + AMZSSA_ICONS.keySettings + "<span>AI 模型与 API 密钥一键配置（免改配置文件 · 保存即生效）</span></div>" +
      '    <button type="button" class="amzssa-close-btn" id="amzssa-mcfg-x" aria-label="关闭">×</button>' +
      "  </div>" +
      '  <div class="amzssa-mcfg-lead">' +
      (opts.reasonText
        ? "<b>" + escHtml(opts.reasonText) + "</b><br/>"
        : "") +
      "    直接选择您手头的接口类型，填入 API Key 点击<b>「保存并立即生效」</b>即可，系统会自动写入您电脑本地的 <code>.env</code> 文件，全程零记事本操作、绝不上传任何密钥。" +
      "  </div>" +
      '  <div class="amzssa-mcfg-presets" role="tablist" aria-label="选择 API 接入方式">' +
      '    <button type="button" class="amzssa-mcfg-preset" data-mcfg-preset="relay"><span class="amzssa-mcfg-preset-t">国内中转站（推荐）</span><span class="amzssa-mcfg-preset-s">1 个网址 + 1 个 Key 免梯子全搞定</span></button>' +
      '    <button type="button" class="amzssa-mcfg-preset" data-mcfg-preset="gemini_official"><span class="amzssa-mcfg-preset-t">Gemini 官方直连</span><span class="amzssa-mcfg-preset-s">1 个 AIzaSy Key 生图+反推全通</span></button>' +
      '    <button type="button" class="amzssa-mcfg-preset" data-mcfg-preset="openai_official"><span class="amzssa-mcfg-preset-t">OpenAI 官方直连</span><span class="amzssa-mcfg-preset-s">1 个 sk-proj Key 跑 gpt-image-1</span></button>' +
      '    <button type="button" class="amzssa-mcfg-preset" data-mcfg-preset="dual"><span class="amzssa-mcfg-preset-t">双渠道高级混搭</span><span class="amzssa-mcfg-preset-s">生图与文字大脑分别填不同接口</span></button>' +
      "  </div>" +
      '  <div id="amzssa-mcfg-body" class="amzssa-mcfg-section"></div>' +
      '  <div id="amzssa-mcfg-test-res" class="amzssa-mcfg-test-res"></div>' +
      '  <div class="amzssa-mcfg-foot">' +
      '    <label class="amzssa-mcfg-check" title="开启并重启一次后，同办公室局域网同事可通过您的电脑 IP 直接共用工作台">' +
      '      <input type="checkbox" id="amzssa-mcfg-lan"' + (state.bindHost === "0.0.0.0" ? " checked" : "") + ' />' +
      "      <span>允许同办公室局域网同事共用（0.0.0.0）</span>" +
      "    </label>" +
      '    <div class="amzssa-mcfg-foot-r">' +
      '      <button type="button" class="amzssa-action-btn" id="amzssa-mcfg-test">测试接口连通性</button>' +
      '      <button type="button" class="amzssa-action-btn amzssa-mcfg-btn-save" id="amzssa-mcfg-save">保存并立即生效</button>' +
      "    </div>" +
      "  </div>" +
      "</div>";

    document.body.appendChild(bd);
    var bodyEl = bd.querySelector("#amzssa-mcfg-body");
    var testResEl = bd.querySelector("#amzssa-mcfg-test-res");

    function bindCustomModelToggle(selId, custId) {
      var sel = bodyEl.querySelector("#" + selId);
      var cust = bodyEl.querySelector("#" + custId);
      if (!sel || !cust) return;
      function syncVis() {
        cust.style.display = sel.value === "__custom__" ? "block" : "none";
      }
      sel.addEventListener("change", syncVis);
      syncVis();
    }

    function renderPresetFields() {
      bd.querySelectorAll("[data-mcfg-preset]").forEach(function (b) {
        b.classList.toggle("is-active", b.getAttribute("data-mcfg-preset") === curPreset);
      });
      testResEl.className = "amzssa-mcfg-test-res";
      testResEl.textContent = "";

      var imgModelVal = state.imageModel || (curPreset === "openai_official" ? "gpt-image-1" : "gemini-3-pro-image-preview");
      if (curPreset === "openai_official" && /^gemini/i.test(imgModelVal)) imgModelVal = "gpt-image-1";
      if (curPreset === "gemini_official" && !/^gemini|imagen/i.test(imgModelVal)) imgModelVal = "gemini-3-pro-image-preview";
      var txtModelVal = state.textModel || "gpt-4.1";
      var isCustomImg = !IMG_MODELS.some(function (x) { return x.v === imgModelVal; });
      var isCustomTxt = !TXT_MODELS.some(function (x) { return x.v === txtModelVal; });

      if (curPreset === "relay") {
        bodyEl.innerHTML =
          '<div class="amzssa-mcfg-grid">' +
          '  <div class="amzssa-mcfg-field full">' +
          '    <label class="amzssa-mcfg-lbl" for="mcfg-relay-base"><span>中转站接口网址（Base URL）</span></label>' +
          '    <input id="mcfg-relay-base" class="amzssa-input" value="' + escHtml(savedRelayBase) + '" placeholder="例如：https://api.your-relay.com（无需填具体模型路径）" />' +
          "  </div>" +
          '  <div class="amzssa-mcfg-field full">' +
          '    <label class="amzssa-mcfg-lbl" for="mcfg-relay-key"><span>中转站 API Key</span>' +
          (anyMaskedKey ? '<span class="amzssa-mcfg-tag">已保存：' + escHtml(anyMaskedKey) + "（留空保持不变）</span>" : "") +
          "</label>" +
          '    <input id="mcfg-relay-key" type="password" class="amzssa-input" placeholder="' + (anyMaskedKey ? "已配置密钥，如需更换请粘贴新 Key..." : "粘贴您的 sk-... 密钥") + '" autocomplete="off" />' +
          "  </div>" +
          '  <div class="amzssa-mcfg-field">' +
          '    <label class="amzssa-mcfg-lbl" for="mcfg-img-model"><span>主力生图模型</span></label>' +
          '    <select id="mcfg-img-model" class="amzssa-input">' + buildModelSelectOptions(IMG_MODELS, imgModelVal) + "</select>" +
          '    <input id="mcfg-img-model-custom" class="amzssa-input" style="margin-top:6px;display:none;" value="' + escHtml(isCustomImg ? imgModelVal : "") + '" placeholder="输入中转站提供的生图模型名称..." />' +
          "  </div>" +
          '  <div class="amzssa-mcfg-field">' +
          '    <label class="amzssa-mcfg-lbl" for="mcfg-txt-model"><span>竞品图反推 / 文字大脑模型</span></label>' +
          '    <select id="mcfg-txt-model" class="amzssa-input">' + buildModelSelectOptions(TXT_MODELS, txtModelVal) + "</select>" +
          '    <input id="mcfg-txt-model-custom" class="amzssa-input" style="margin-top:6px;display:none;" value="' + escHtml(isCustomTxt ? txtModelVal : "") + '" placeholder="输入文字/多模态模型名称..." />' +
          "  </div>" +
          '  <div class="amzssa-mcfg-field full">' +
          '    <label class="amzssa-mcfg-lbl" for="mcfg-proxy"><span>本地代理地址（国内中转站通常留空）</span></label>' +
          '    <input id="mcfg-proxy" class="amzssa-input" value="' + escHtml(state.httpProxy || "") + '" placeholder="国内直连中转站请留空；若需代理填 http://127.0.0.1:7890" />' +
          "  </div>" +
          "</div>";
        bindCustomModelToggle("mcfg-img-model", "mcfg-img-model-custom");
        bindCustomModelToggle("mcfg-txt-model", "mcfg-txt-model-custom");
      } else if (curPreset === "gemini_official") {
        bodyEl.innerHTML =
          '<div class="amzssa-mcfg-grid">' +
          '  <div class="amzssa-mcfg-field full">' +
          '    <label class="amzssa-mcfg-lbl" for="mcfg-gem-key"><span>Google Gemini 官方 API Key</span>' +
          (state.geminiKeyMasked ? '<span class="amzssa-mcfg-tag">已保存：' + escHtml(state.geminiKeyMasked) + "（留空保持不变）</span>" : "") +
          "</label>" +
          '    <input id="mcfg-gem-key" type="password" class="amzssa-input" placeholder="' + (state.geminiKeyMasked ? "已配置密钥，如需更换请粘贴新 Key..." : "粘贴 AIzaSy... 官方密钥（从 aistudio.google.com 获取）") + '" autocomplete="off" />' +
          '    <span class="amzssa-mcfg-hint">1 个 Gemini Key 即可同时驱动 2K 生图与竞品图反推大脑，无需再配 OpenAI Key。</span>' +
          "  </div>" +
          '  <div class="amzssa-mcfg-field">' +
          '    <label class="amzssa-mcfg-lbl" for="mcfg-img-model"><span>Gemini 生图模型</span></label>' +
          '    <select id="mcfg-img-model" class="amzssa-input">' + buildModelSelectOptions(IMG_MODELS, imgModelVal) + "</select>" +
          '    <input id="mcfg-img-model-custom" class="amzssa-input" style="margin-top:6px;display:none;" value="' + escHtml(isCustomImg ? imgModelVal : "") + '" placeholder="输入自定义 Gemini 生图模型 ID..." />' +
          "  </div>" +
          '  <div class="amzssa-mcfg-field">' +
          '    <label class="amzssa-mcfg-lbl" for="mcfg-proxy"><span>本地代理地址（国内直连必填）</span></label>' +
          '    <input id="mcfg-proxy" class="amzssa-input" value="' + escHtml(state.httpProxy || "") + '" placeholder="例如：http://127.0.0.1:7890（海外电脑留空）" />' +
          "  </div>" +
          "</div>";
        bindCustomModelToggle("mcfg-img-model", "mcfg-img-model-custom");
      } else if (curPreset === "openai_official") {
        bodyEl.innerHTML =
          '<div class="amzssa-mcfg-grid">' +
          '  <div class="amzssa-mcfg-field full">' +
          '    <label class="amzssa-mcfg-lbl" for="mcfg-oai-key"><span>OpenAI 官方 API Key</span>' +
          (state.openaiKeyMasked ? '<span class="amzssa-mcfg-tag">已保存：' + escHtml(state.openaiKeyMasked) + "（留空保持不变）</span>" : "") +
          "</label>" +
          '    <input id="mcfg-oai-key" type="password" class="amzssa-input" placeholder="' + (state.openaiKeyMasked ? "已配置密钥，如需更换请粘贴新 Key..." : "粘贴您的 sk-proj-... 官方密钥") + '" autocomplete="off" />' +
          '    <span class="amzssa-mcfg-hint">后台自动将生图请求桥接至 OpenAI 图像接口（gpt-image-1 / dall-e-3），1 个 OpenAI Key 即可生图 + 反推！</span>' +
          "  </div>" +
          '  <div class="amzssa-mcfg-field">' +
          '    <label class="amzssa-mcfg-lbl" for="mcfg-img-model"><span>OpenAI 生图模型</span></label>' +
          '    <select id="mcfg-img-model" class="amzssa-input">' + buildModelSelectOptions(IMG_MODELS, imgModelVal) + "</select>" +
          '    <input id="mcfg-img-model-custom" class="amzssa-input" style="margin-top:6px;display:none;" value="' + escHtml(isCustomImg ? imgModelVal : "") + '" placeholder="输入 OpenAI 生图模型 ID..." />' +
          "  </div>" +
          '  <div class="amzssa-mcfg-field">' +
          '    <label class="amzssa-mcfg-lbl" for="mcfg-txt-model"><span>文字反推模型</span></label>' +
          '    <select id="mcfg-txt-model" class="amzssa-input">' + buildModelSelectOptions(TXT_MODELS, txtModelVal) + "</select>" +
          '    <input id="mcfg-txt-model-custom" class="amzssa-input" style="margin-top:6px;display:none;" value="' + escHtml(isCustomTxt ? txtModelVal : "") + '" placeholder="输入文字模型 ID，如 gpt-5.4-mini..." />' +
          "  </div>" +
          '  <div class="amzssa-mcfg-field full">' +
          '    <label class="amzssa-mcfg-lbl" for="mcfg-proxy"><span>本地代理地址（国内直连必填）</span></label>' +
          '    <input id="mcfg-proxy" class="amzssa-input" value="' + escHtml(state.httpProxy || "") + '" placeholder="例如：http://127.0.0.1:7890（海外电脑留空）" />' +
          "  </div>" +
          "</div>";
        bindCustomModelToggle("mcfg-img-model", "mcfg-img-model-custom");
        bindCustomModelToggle("mcfg-txt-model", "mcfg-txt-model-custom");
      } else {
        bodyEl.innerHTML =
          '<div class="amzssa-mcfg-grid">' +
          '  <div class="amzssa-mcfg-field">' +
          '    <label class="amzssa-mcfg-lbl" for="mcfg-img-base"><span>生图接口网址（IMAGE_BASE_URL）</span></label>' +
          '    <input id="mcfg-img-base" class="amzssa-input" value="' + escHtml(state.imageBase || state.geminiBase || "https://generativelanguage.googleapis.com") + '" />' +
          "  </div>" +
          '  <div class="amzssa-mcfg-field">' +
          '    <label class="amzssa-mcfg-lbl" for="mcfg-img-key"><span>生图 API Key</span>' +
          (state.imageKeyMasked ? '<span class="amzssa-mcfg-tag">' + escHtml(state.imageKeyMasked) + "</span>" : "") +
          "</label>" +
          '    <input id="mcfg-img-key" type="password" class="amzssa-input" placeholder="' + (state.imageKeyMasked ? "留空保持原密钥..." : "粘贴生图 API Key") + '" autocomplete="off" />' +
          "  </div>" +
          '  <div class="amzssa-mcfg-field">' +
          '    <label class="amzssa-mcfg-lbl" for="mcfg-img-proto"><span>生图接口协议</span></label>' +
          '    <select id="mcfg-img-proto" class="amzssa-input">' +
          '      <option value="auto"' + (state.imageProtocol === "auto" ? " selected" : "") + ">自动识别（推荐）</option>" +
          '      <option value="gemini"' + (state.imageProtocol === "gemini" ? " selected" : "") + ">Gemini 原生协议 (/v1beta/models)</option>" +
          '      <option value="openai"' + (state.imageProtocol === "openai" ? " selected" : "") + ">OpenAI 图像协议 (/v1/images/generations)</option>" +
          "    </select>" +
          "  </div>" +
          '  <div class="amzssa-mcfg-field">' +
          '    <label class="amzssa-mcfg-lbl" for="mcfg-img-model"><span>生图模型名称</span></label>' +
          '    <select id="mcfg-img-model" class="amzssa-input">' + buildModelSelectOptions(IMG_MODELS, imgModelVal) + "</select>" +
          '    <input id="mcfg-img-model-custom" class="amzssa-input" style="margin-top:6px;display:none;" value="' + escHtml(isCustomImg ? imgModelVal : "") + '" placeholder="自定义模型 ID..." />' +
          "  </div>" +
          '  <div class="amzssa-mcfg-field">' +
          '    <label class="amzssa-mcfg-lbl" for="mcfg-oai-base"><span>文字大脑网址（OPENAI_BASE_URL）</span></label>' +
          '    <input id="mcfg-oai-base" class="amzssa-input" value="' + escHtml(state.openaiBase || "https://api.openai.com/v1") + '" />' +
          "  </div>" +
          '  <div class="amzssa-mcfg-field">' +
          '    <label class="amzssa-mcfg-lbl" for="mcfg-oai-key"><span>文字大脑 API Key</span>' +
          (state.openaiKeyMasked ? '<span class="amzssa-mcfg-tag">' + escHtml(state.openaiKeyMasked) + "</span>" : "") +
          "</label>" +
          '    <input id="mcfg-oai-key" type="password" class="amzssa-input" placeholder="' + (state.openaiKeyMasked ? "留空保持原密钥..." : "粘贴 OpenAI / DeepSeek / 中转 Key") + '" autocomplete="off" />' +
          "  </div>" +
          '  <div class="amzssa-mcfg-field">' +
          '    <label class="amzssa-mcfg-lbl" for="mcfg-txt-model"><span>文字大脑模型</span></label>' +
          '    <select id="mcfg-txt-model" class="amzssa-input">' + buildModelSelectOptions(TXT_MODELS, txtModelVal) + "</select>" +
          '    <input id="mcfg-txt-model-custom" class="amzssa-input" style="margin-top:6px;display:none;" value="' + escHtml(isCustomTxt ? txtModelVal : "") + '" placeholder="自定义文字模型 ID..." />' +
          "  </div>" +
          '  <div class="amzssa-mcfg-field">' +
          '    <label class="amzssa-mcfg-lbl" for="mcfg-proxy"><span>本地代理地址（选填）</span></label>' +
          '    <input id="mcfg-proxy" class="amzssa-input" value="' + escHtml(state.httpProxy || "") + '" placeholder="如 http://127.0.0.1:7890" />' +
          "  </div>" +
          "</div>";
        bindCustomModelToggle("mcfg-img-model", "mcfg-img-model-custom");
        bindCustomModelToggle("mcfg-txt-model", "mcfg-txt-model-custom");
      }
      if (typeof enhanceModalSelects === "function") enhanceModalSelects(bd);
    }

    function collectFormPayload() {
      function readSelectOrCustom(selId, custId, fallback) {
        var sel = bodyEl.querySelector("#" + selId);
        if (!sel) return fallback;
        if (sel.value === "__custom__") {
          var c = bodyEl.querySelector("#" + custId);
          return ((c && c.value) || "").trim() || fallback;
        }
        return sel.value || fallback;
      }
      var p = {
        preset: curPreset,
        httpProxy: ((bodyEl.querySelector("#mcfg-proxy") && bodyEl.querySelector("#mcfg-proxy").value) || "").trim(),
        lanShare: Boolean(bd.querySelector("#amzssa-mcfg-lan") && bd.querySelector("#amzssa-mcfg-lan").checked),
        imageModel: readSelectOrCustom("mcfg-img-model", "mcfg-img-model-custom", curPreset === "openai_official" ? "gpt-image-1" : "gemini-3-pro-image-preview"),
        textModel: readSelectOrCustom("mcfg-txt-model", "mcfg-txt-model-custom", "gpt-4.1"),
      };
      if (curPreset === "relay") {
        p.relayBase = ((bodyEl.querySelector("#mcfg-relay-base") && bodyEl.querySelector("#mcfg-relay-base").value) || "").trim();
        p.relayKey = ((bodyEl.querySelector("#mcfg-relay-key") && bodyEl.querySelector("#mcfg-relay-key").value) || "").trim();
      } else if (curPreset === "gemini_official") {
        p.geminiKey = ((bodyEl.querySelector("#mcfg-gem-key") && bodyEl.querySelector("#mcfg-gem-key").value) || "").trim();
      } else if (curPreset === "openai_official") {
        p.openaiKey = ((bodyEl.querySelector("#mcfg-oai-key") && bodyEl.querySelector("#mcfg-oai-key").value) || "").trim();
      } else {
        p.imageBase = ((bodyEl.querySelector("#mcfg-img-base") && bodyEl.querySelector("#mcfg-img-base").value) || "").trim();
        p.imageKey = ((bodyEl.querySelector("#mcfg-img-key") && bodyEl.querySelector("#mcfg-img-key").value) || "").trim();
        p.imageProtocol = ((bodyEl.querySelector("#mcfg-img-proto") && bodyEl.querySelector("#mcfg-img-proto").value) || "auto").trim();
        p.openaiBase = ((bodyEl.querySelector("#mcfg-oai-base") && bodyEl.querySelector("#mcfg-oai-base").value) || "").trim();
        p.openaiKey = ((bodyEl.querySelector("#mcfg-oai-key") && bodyEl.querySelector("#mcfg-oai-key").value) || "").trim();
      }
      return p;
    }

    bd.querySelectorAll("[data-mcfg-preset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        curPreset = btn.getAttribute("data-mcfg-preset");
        renderPresetFields();
      });
    });

    bd.querySelector("#amzssa-mcfg-x").onclick = closeModal;
    bd.addEventListener("click", function (ev) { if (ev.target === bd) closeModal(); });

    bd.querySelector("#amzssa-mcfg-test").onclick = async function () {
      var btn = bd.querySelector("#amzssa-mcfg-test");
      btn.disabled = true;
      btn.textContent = "正在检测接口连通性...";
      testResEl.className = "amzssa-mcfg-test-res is-ok";
      testResEl.textContent = "正在向目标接口发送连通性测试，请稍候（最多 10 秒）...";
      try {
        var r = await apiFetch("/api/amzssa/model-config/test", {
          method: "POST",
          headers: hdrs,
          body: JSON.stringify(collectFormPayload()),
        });
        var d = await r.json();
        testResEl.className = "amzssa-mcfg-test-res " + (d && d.ok ? "is-ok" : "is-err");
        testResEl.textContent = (d && (d.message || d.error)) || ("HTTP " + r.status);
      } catch (e) {
        testResEl.className = "amzssa-mcfg-test-res is-err";
        testResEl.textContent = "测试请求失败：" + String(e && e.message ? e.message : e);
      } finally {
        btn.disabled = false;
        btn.textContent = "测试接口连通性";
      }
    };

    bd.querySelector("#amzssa-mcfg-save").onclick = async function () {
      var btn = bd.querySelector("#amzssa-mcfg-save");
      btn.disabled = true;
      btn.textContent = "正在写入 .env...";
      try {
        var r = await apiFetch("/api/amzssa/model-config", {
          method: "POST",
          headers: hdrs,
          body: JSON.stringify(collectFormPayload()),
        });
        var d = await r.json();
        if (!r.ok || !d.ok) {
          testResEl.className = "amzssa-mcfg-test-res is-err";
          testResEl.textContent = (d && d.error) || ("保存失败 HTTP " + r.status);
          return;
        }
        await refreshStatus();
        closeModal();
        showToast(
          d.needsRestartForBindHost
            ? "模型与密钥已保存并热生效！局域网共用开关将在下次重新双击启动后生效。"
            : "模型与密钥已保存并立即生效，现在可以直接生图啦！",
          4800
        );
      } catch (e) {
        testResEl.className = "amzssa-mcfg-test-res is-err";
        testResEl.textContent = "保存失败：" + String(e && e.message ? e.message : e);
      } finally {
        btn.disabled = false;
        btn.textContent = "保存并立即生效";
      }
    };

    renderPresetFields();
  }

  window.__AMZSSA_OPEN_MODEL_CONFIG__ = openModelConfigModal;


  // =========================================================================
  // 5. v5.24 分层毛玻璃下拉指令舱（Command Pods）+ 自定义下拉选择器 + Ctrl+K + 首屏交互展台
  // =========================================================================
  var activeCustomSelectCleanup = null;

  function closeAllPods(exceptPod) {
    document.querySelectorAll("#amzssa-studio-dock .amzssa-pod.is-open").forEach(function (pod) {
      if (exceptPod && pod === exceptPod) return;
      pod.classList.remove("is-open");
      var trig = pod.querySelector(".amzssa-pod-trigger");
      if (trig) trig.setAttribute("aria-expanded", "false");
    });
  }

  function menuItemHtml(opts) {
    var mediaHtml = opts.thumb
      ? '<img class="amzssa-menu-thumb" src="' + opts.thumb + '" alt="" loading="lazy" />'
      : '<span class="amzssa-menu-icon-well">' + AMZSSA_ICONS[opts.iconKey] + "</span>";
    return (
      '<button type="button" class="amzssa-menu-item' +
      (opts.extraCls ? " " + opts.extraCls : "") +
      '" id="' +
      opts.id +
      '"' +
      (opts.title ? ' title="' + opts.title + '"' : "") +
      ">" +
      mediaHtml +
      '<span class="amzssa-menu-copy">' +
      '  <span class="amzssa-menu-title amzssa-lbl-full">' +
      opts.label +
      "</span>" +
      '  <span class="amzssa-lbl-short" style="display:none">' +
      (opts.shortLabel || opts.label) +
      "</span>" +
      '  <span class="amzssa-menu-desc">' +
      opts.desc +
      "</span>" +
      "</span>" +
      (opts.kbd ? '<span class="amzssa-menu-kbd">' + opts.kbd + "</span>" : "") +
      "</button>"
    );
  }

  function mountDock() {
    if (document.getElementById("amzssa-studio-dock")) return;
    var dock = document.createElement("div");
    dock.id = "amzssa-studio-dock";
    dock.innerHTML =
      // 舱 1：双引擎实时遥测下拉面板
      '<div class="amzssa-pod" id="amzssa-pod-telemetry">' +
      '  <button type="button" class="amzssa-pod-trigger" aria-expanded="false" title="查看视觉大脑、生图容灾通道与 Google Flow 视频队列实时状态">' +
      '    <span class="amzssa-dot amzssa-dot-busy" id="amzssa-brain-dot"></span>' +
      '    <span id="amzssa-brain-text" class="amzssa-tabular">引擎检测中</span>' +
      '    <span class="amzssa-dot amzssa-dot-busy" id="amzssa-flow-dot" style="margin-left:2px;"></span>' +
      '    <span id="amzssa-flow-text" class="amzssa-tabular">Flow</span>' +
      '    <span class="amzssa-pod-chev">' + AMZSSA_ICONS.chevDown + "</span>" +
      "  </button>" +
      '  <div class="amzssa-pod-menu" style="min-width:310px;">' +
      '    <div class="amzssa-menu-hdr"><span>AMZSSA 实时三引擎路由</span><span>LAN :3000</span></div>' +
      '    <button type="button" class="amzssa-menu-item" id="amzssa-btn-model-cfg-menu">' +
      '      <span class="amzssa-menu-icon-well">' + AMZSSA_ICONS.keySettings + "</span>" +
      '      <span class="amzssa-menu-copy">' +
      '        <span class="amzssa-menu-title">AI 模型与 API 密钥一键配置</span>' +
      '        <span class="amzssa-menu-desc">网页内可视化选模型、粘贴 Key、一键测速（免改 .env）</span>' +
      "      </span>" +
      '      <span class="amzssa-menu-kbd">Alt+9</span>' +
      "    </button>" +
      '    <div class="amzssa-telemetry-row" id="amzssa-brain-pill"><span><b>视觉大脑</b> · GPT / LLM + Gemini</span><span class="amzssa-telemetry-tag" id="amzssa-tel-brain-tag">检测中</span></div>' +
      '    <div class="amzssa-telemetry-row"><span><b>4K 生图池</b> · Flow 0积分 / AMZSSA 容灾</span><span class="amzssa-telemetry-tag">自动分流</span></div>' +
      '    <button type="button" class="amzssa-menu-item" id="amzssa-flow-pill">' +
      '      <span class="amzssa-menu-icon-well">' + AMZSSA_ICONS.clapperVideo + "</span>" +
      '      <span class="amzssa-menu-copy">' +
      '        <span class="amzssa-menu-title">Google Flow 共享视频队列 & 历史成片</span>' +
      '        <span class="amzssa-menu-desc" id="amzssa-tel-flow-desc">查看实时排队进度与找回已出 MP4</span>' +
      "      </span>" +
      '      <span class="amzssa-menu-kbd">Alt+7</span>' +
      "    </button>" +
      '    <div class="amzssa-tel-receipt" id="amzssa-tel-receipt"><span>回执 · 暖石 · 极速 1K</span><span>LAN :3000</span></div>' +
      "  </div>" +
      "</div>" +
      // 舱 1.5：全局画质档位一键切换器（极速 1K ~12s vs 商业精修 2K Pro 高写实软装 ~26s）
      '<div id="amzssa-quality-seg" class="amzssa-quality-seg" role="group" aria-label="全局生图画质档位">' +
      '  <button type="button" class="amzssa-qual-opt amzssa-tabular active" data-amzssa-quality="fast" aria-pressed="true" title="极速试稿模式：1K 约 12 秒快出图看构图">极速 1K</button>' +
      '  <button type="button" class="amzssa-qual-opt is-pro amzssa-tabular" data-amzssa-quality="pro" aria-pressed="false" title="商业精修模式：2K (2048px) Pro 模型优先 + 高写实软装/毛绒地毯/真光影（约 26 秒）">精修 2K</button>' +
      "</div>" +
      '<button type="button" id="amzssa-btn-model-cfg" title="可视化配置您的 AI 生图与反推模型 API Key（免改配置文件 · Alt+9）">' +
      '  <span class="amzssa-ico">' + AMZSSA_ICONS.keySettings + "</span>" +
      '  <span id="amzssa-btn-model-cfg-lbl">模型配置</span>' +
      "</button>" +
      '<span class="amzssa-dock-sep" id="amzssa-sep-canvas"></span>' +
      // 舱 2（仅画布编辑页显示）：一键出全套 L1 主按钮 + 画布增效下拉子菜单
      '<div class="amzssa-dock-group" id="amzssa-grp-canvas">' +
      '  <button type="button" class="amzssa-btn amzssa-btn-runall" id="amzssa-btn-runall" style="display:none" title="上传左侧原图后，点一下自动触发全部右侧产出框极速生图">' +
      '    <span class="amzssa-ico">' + AMZSSA_ICONS.sparkPlay + "</span>" +
      '    <span class="amzssa-lbl-full">一键生成全部套图</span><span class="amzssa-lbl-short">一键出全套</span>' +
      "  </button>" +
      '  <button type="button" class="amzssa-btn amzssa-btn-secondary" id="amzssa-btn-remove-props" style="display:none" title="勾选或手输原场景里不要的多余软装（单椅/茶几/吊灯/挂画/多余抱枕等），生成时自动彻底擦除">' +
      '    <span class="amzssa-ico">' + AMZSSA_ICONS.eraserClean + "</span>" +
      '    <span>去软装</span>' +
      '    <span class="amzssa-pod-badge" id="amzssa-rm-dock-badge" style="display:none">0</span>' +
      "  </button>" +
      '  <div class="amzssa-pod" id="amzssa-pod-canvas-boost" style="display:none">' +
      '    <button type="button" class="amzssa-pod-trigger" aria-expanded="false" title="向当前画布一键追加场景参考、面料色卡、替换软装与去软装规则">' +
      '      <span class="amzssa-ico">' + AMZSSA_ICONS.slidersPod + "</span>" +
      "      <span>画布增效</span>" +
      '      <span class="amzssa-pod-badge">7</span>' +
      '      <span class="amzssa-pod-chev">' + AMZSSA_ICONS.chevDown + "</span>" +
      "    </button>" +
      '    <div class="amzssa-pod-menu">' +
      '      <div class="amzssa-menu-hdr"><span>节点画布一键追加</span><span>自动连线</span></div>' +
      menuItemHtml({
        id: "amzssa-btn-canvas-sku-load",
        iconKey: "folderLibrary",
        label: "从 SKU 母库装入当前画布",
        desc: "自动载入主产品原图、07 面料微距、开箱首尾帧与真实物理尺寸锁",
        kbd: "Alt+8",
        title: "打开公司 SKU 母库，将已建档 SKU 的原片、07 微距色卡与五维尺寸一键装入当前画布",
      }) +
      menuItemHtml({
        id: "amzssa-btn-add-scene",
        iconKey: "homePlus",
        thumb: "/amzssa-presets/thumbs/scene_westelm_loft.jpg",
        label: "+ 指定目标场景参考图",
        desc: "粘贴场景图或选独立站实景，自动替换全部分镜背景",
        title: "指定适配自家产品的目标场景参考图（支持粘贴上传或挑内置独立站场景），自动连线替换全部生图分镜背景",
      }) +
      menuItemHtml({
        id: "amzssa-btn-add-swatch",
        iconKey: "swatch",
        thumb: "/amzssa-presets/thumbs/sp_fabric_macro.jpg",
        label: "+ 批量面料色卡矩阵",
        desc: "传 1~8 张色卡自动连线，同客厅一键出全套变体色",
        title: "一键新建面料/颜色色卡输入卡片并自动连线到产出图，精准锁色不跑偏",
      }) +
      menuItemHtml({
        id: "amzssa-btn-add-prop",
        iconKey: "sofaProp",
        thumb: "/amzssa-presets/thumbs/cas_shop_the_room.jpg",
        label: "+ 替换茶几 / 挂画 / 地毯软装",
        desc: "自由增补单品软装参考节点（支持锁定唯一摆位）",
        title: "一键添加替换床头柜/挂画/茶几/地毯等软装参考图卡片（可加多张并锁摆位）",
      }) +
      menuItemHtml({
        id: "amzssa-btn-remove-props-menu",
        iconKey: "eraserClean",
        label: "去掉原场景不要的软装 / 杂物",
        desc: "点选彻底擦除原图多余单椅、茶几、吊灯、多余挂画或抱枕",
        title: "配置当前画布要彻底擦除的原场景多余软装与杂物",
      }) +
      menuItemHtml({
        id: "amzssa-btn-char-lock-menu",
        iconKey: "userCheck",
        label: "锁定全片人物长相与穿搭",
        desc: "选分镜1或模特照作定妆锚点，彻底防止跨分镜换人/换衣服",
        title: "锁定当前画布全部生图、尾帧与视频的人物长相及穿搭零变化",
      }) +
      menuItemHtml({
        id: "amzssa-btn-canvas-pixellock",
        iconKey: "lockShield",
        thumb: "/amzssa-presets/thumbs/scene_westelm_loft.jpg",
        label: "锁原图面料 · 2K 换景（直插画布）",
        desc: "读取当前画布主产品，100% 锁死面料织纹出 2K 高写实客厅图",
        title: "读取当前画布主产品，100% 锁死原图面料像素并 2K 精修换景",
      }) +
      "    </div>" +
      "  </div>" +
      "</div>" +
      '<span class="amzssa-dock-sep" id="amzssa-sep-workshops"></span>' +
      // 舱 2.5：公司 SKU 原片母库直达入口（摄影师 2 分钟入档 · 全工作台一键调取）
      '<button type="button" class="amzssa-btn amzssa-btn-secondary amzssa-btn-sku-dock" id="amzssa-btn-sku-master" title="公司 SKU 原片母库（摄影师建档入库 · 运营一键带入原图/07微距/尺寸锁 · Alt+8）">' +
      '  <span class="amzssa-ico">' + AMZSSA_ICONS.folderLibrary + "</span>" +
      '  <span class="amzssa-lbl-full">SKU 母库</span><span class="amzssa-lbl-short">SKU库</span>' +
      '  <span class="amzssa-pod-badge amzssa-tabular" id="amzssa-sku-dock-badge" style="display:none">0</span>' +
      "</button>" +
      // 舱 3：AI 图像精修工坊（带实拍缩略图与快捷键的富媒体下拉子菜单）
      '<div class="amzssa-pod" id="amzssa-pod-image-suite">' +
      '  <button type="button" class="amzssa-pod-trigger is-accent" aria-expanded="false" title="锁原图面料2K换景 / 洗白底母图 / 竞品图反推 / 多角度同景 / 多款组合海报">' +
      '    <span class="amzssa-ico">' + AMZSSA_ICONS.wandSpark + "</span>" +
      "    <span>AI 图像工坊</span>" +
      '    <span class="amzssa-pod-badge">5</span>' +
      '    <span class="amzssa-pod-chev">' + AMZSSA_ICONS.chevDown + "</span>" +
      "  </button>" +
      '  <div class="amzssa-pod-menu" style="min-width:366px;">' +
      '    <div class="amzssa-menu-hdr"><span>卖家互助团视觉精修工坊</span><span>Alt+0 ~ 4</span></div>' +
      menuItemHtml({
        id: "amzssa-btn-pixel-lock",
        iconKey: "lockShield",
        thumb: "/amzssa-presets/thumbs/scene_westelm_loft.jpg",
        label: "锁原图面料 · 2K 高写实换景",
        desc: "100% 锁死实拍沙发面料与形状，2K 精修换美式客厅/毛绒地毯与真阴影",
        kbd: "Alt+0",
        title: "本地 IS-Net 100% 锁死实拍原图面料像素 + 2K 商业精修换写实客厅与真实接触阴影",
      }) +
      menuItemHtml({
        id: "amzssa-btn-cleanse",
        iconKey: "sparklesClean",
        thumb: "/amzssa-presets/thumbs/wb_factory_cleanse.jpg",
        label: "洗工厂母图（纯净白底）",
        desc: "工厂展厅/带背板杂乱图，免抠图一键洗出 Amazon 合规主图",
        kbd: "Alt+1",
        title: "工厂展厅/带背板图免抠图一键洗纯净白底标准母图",
      }) +
      menuItemHtml({
        id: "amzssa-btn-reverse",
        iconKey: "scanSearch",
        thumb: "/amzssa-presets/thumbs/scene_koala_apt.jpg",
        label: "竞品爆款图反推 & 一键换景",
        desc: "GPT / LLM/Gemini 拆解光影构图，等比植入自家主推沙发/家居单品",
        kbd: "Alt+2",
        title: "上传或粘贴爆款竞品家居图，自动拆解布光构图并输出可直接生图提示词",
      }) +
      menuItemHtml({
        id: "amzssa-btn-angle-combo",
        iconKey: "layoutGrid",
        thumb: "/amzssa-presets/thumbs/sp_modular_combos.jpg",
        label: "多角度同景 & 沙发组合",
        desc: "同客厅出正/侧/45°套图，或单人+三人沙发自然同景摆拍",
        kbd: "Alt+3",
        title: "上传同一产品不同角度出100%同场景套图，或将单人+双人/三人沙发自然组合放进同一客厅场景",
      }) +
      menuItemHtml({
        id: "amzssa-btn-multi-poster",
        iconKey: "layersPoster",
        thumb: "/amzssa-presets/thumbs/cas_chaise_hero.jpg",
        label: "多款沙发组合宣传海报",
        desc: "2~6 款实拍自动抠图排版 + AI 自动生成英文标题与核心卖点",
        kbd: "Alt+4",
        title: "上传2~6张不同款沙发实拍图，自动抠图保留原样排版生成跨境电商组合宣传海报",
      }) +
      "  </div>" +
      "</div>" +
      // 舱 4：视频与比例尺下拉子菜单
      '<div class="amzssa-pod" id="amzssa-pod-video-suite">' +
      '  <button type="button" class="amzssa-pod-trigger" aria-expanded="false" title="爆款视频拆解拉片、真实尺寸与产品包装箱比例锁定">' +
      '    <span class="amzssa-ico">' + AMZSSA_ICONS.clapperVideo + "</span>" +
      "    <span>视频与尺标</span>" +
      '    <span class="amzssa-pod-badge" id="amzssa-pod-dim-badge" style="display:none">已锁</span>' +
      '    <span class="amzssa-pod-chev">' + AMZSSA_ICONS.chevDown + "</span>" +
      "  </button>" +
      '  <div class="amzssa-pod-menu" style="min-width:348px;">' +
      '    <div class="amzssa-menu-hdr"><span>动态视频与物理尺度</span><span>Alt+5 ~ 7</span></div>' +
      menuItemHtml({
        id: "amzssa-btn-viral-video",
        iconKey: "clapperVideo",
        thumb: "/amzssa-presets/thumbs/vid_unbox_expand.jpg",
        label: "TikTok / FB 爆款视频拆解",
        desc: "FFmpeg 自动抽帧拉片 + 尾帧续拍拼接，一键建复刻画布",
        kbd: "Alt+5",
        title: "上传TikTok/FB爆款短视频，FFmpeg抽帧拉片+一键生成画布复刻流+多镜拼接成片",
      }) +
      menuItemHtml({
        id: "amzssa-btn-dim-lock",
        iconKey: "rulerLock",
        thumb: "/amzssa-presets/thumbs/sp_dimension_base.jpg",
        label: "尺寸 / 产品开箱外箱比例锁",
        shortLabel: "尺寸比例",
        desc: "锁死沙发真实长宽高与产品包装箱尺寸，彻底防场景过小或膨胀变形",
        kbd: "Alt+6",
        title: "独立输入产品真实长宽高与开箱产品包装箱尺寸，防止生图和开箱视频在场景里过大、过小或膨胀变形",
      }) +
      menuItemHtml({
        id: "amzssa-btn-open-flow-menu",
        iconKey: "playGuide",
        thumb: "/amzssa-presets/thumbs/vid_foam_bounce.jpg",
        label: "Flow 视频队列 & 历史成片找回",
        desc: "实时看主机排单进度，误关页面也可直接找回高清 MP4",
        kbd: "Alt+7",
      }) +
      "  </div>" +
      "</div>" +
      // 舱 5：交付、教程与提单下拉子菜单
      '<div class="amzssa-pod align-right" id="amzssa-pod-ops-suite">' +
      '  <button type="button" class="amzssa-pod-trigger" aria-expanded="false" title="归档共享库、上手指南与恢复标准流">' +
      '    <span class="amzssa-ico">' + AMZSSA_ICONS.archiveBox + "</span>" +
      "    <span>交付与工具</span>" +
      '    <span class="amzssa-pod-chev">' + AMZSSA_ICONS.chevDown + "</span>" +
      "  </button>" +
      '  <div class="amzssa-pod-menu" style="min-width:320px;">' +
      '    <div class="amzssa-menu-hdr"><span>共享交付与支持</span><span>E 盘直连</span></div>' +
      menuItemHtml({
        id: "amzssa-btn-sku-master-menu",
        iconKey: "folderLibrary",
        label: "SKU 原片母库（建档 / 一键调取）",
        desc: "摄影师批量上传实拍原片+五维尺寸，全工作台一键调用",
        kbd: "Alt+8",
        title: "打开卖家互助团 SKU 原片母库",
      }) +
      menuItemHtml({
        id: "amzssa-btn-archive",
        iconKey: "archiveBox",
        label: "归档到共享资产库",
        desc: "按 SKU / 平台 / 图位自动归类落盘至主机共享库",
        title: "按 SKU / 平台 / 图位一键归档至主机共享库",
      }) +
      menuItemHtml({
        id: "amzssa-btn-restore-tpl",
        iconKey: "workflowTpl",
        label: "补齐 4 条官方标准节点流",
        desc: "自动补回空白标准流（已上传原图的画布绝不覆盖）",
        title: "在画布列表补回 4 条卖家互助团主推沙发/家居单品标准节点流",
      }) +
      menuItemHtml({
        id: "amzssa-btn-tutorial",
        iconKey: "playGuide",
        label: "3 分钟快速上手指南",
        desc: "涵盖 SKU 母库、2K 锁面料换景、52套模板与60秒视频全流程",
        title: "观看全功能中文语音实操演示视频",
      }) +
      "  </div>" +
      "</div>" +
      '<span class="amzssa-dock-sep"></span>' +
      // Ctrl+K 全局命令搜索舱按钮 + 直达提问题入口 + 画布内四色主题快切
      '<button type="button" class="amzssa-cmdk-trigger" id="amzssa-btn-cmdk" title="按下 Ctrl+K 或点击此钮，瞬时搜索并执行任意功能、标准流与主题">' +
      '  <span class="amzssa-ico">' + AMZSSA_ICONS.searchCmd + "</span>" +
      "  <span>命令搜索</span>" +
      "  <kbd>Ctrl+K</kbd>" +
      "</button>" +
      '<button type="button" class="amzssa-feedback-pill" id="amzssa-btn-feedback" title="遇到报错、效果不准或想要新功能，点击粘贴截图直接提交，AI 收到后自动修单并弹窗验收">' +
      '  <span class="amzssa-ico">' + AMZSSA_ICONS.messageBug + "</span>" +
      '  <span class="amzssa-fb-full">提问题 / 要新功能</span>' +
      '  <span class="amzssa-fb-short">提问题</span>' +
      "</button>" +
      '<div id="amzssa-canvas-theme-seg" role="group" aria-label="画布快速切换主题">' +
      ["warm", "emerald", "slate", "dark"]
        .map(function (tid) {
          return (
            '<button type="button" class="amzssa-canvas-theme-dot" data-amzssa-theme-btn="' +
            tid +
            '" title="切为' +
            AMZSSA_VALID_THEMES[tid] +
            '主题"><i style="background:' +
            AMZSSA_THEME_SWATCHES[tid] +
            ';"></i></button>'
          );
        })
        .join("") +
      "</div>";
    document.body.appendChild(dock);

    // 分层下拉舱交互：点击切换 + 悬停柔和展开（防抖 120ms）+ 视口防越界
    dock.querySelectorAll(".amzssa-pod").forEach(function (pod) {
      var trig = pod.querySelector(".amzssa-pod-trigger");
      var menu = pod.querySelector(".amzssa-pod-menu");
      if (!trig || !menu) return;
      var closeTimer = null;

      function openPod() {
        if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
        closeAllPods(pod);
        pod.classList.add("is-open");
        trig.setAttribute("aria-expanded", "true");
        AMZSSASfx.whoosh();
        // Clamp dropdown within viewport edges
        requestAnimationFrame(function () {
          var rect = menu.getBoundingClientRect();
          if (rect.right > window.innerWidth - 12) {
            pod.classList.add("align-right");
          }
        });
      }

      function scheduleClose() {
        if (closeTimer) clearTimeout(closeTimer);
        closeTimer = setTimeout(function () {
          pod.classList.remove("is-open");
          trig.setAttribute("aria-expanded", "false");
        }, 160);
      }

      trig.addEventListener("click", function (ev) {
        ev.stopPropagation();
        if (pod.classList.contains("is-open")) {
          closeAllPods();
        } else {
          openPod();
        }
      });

      pod.addEventListener("mouseenter", function () {
        if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
      });
      pod.addEventListener("mouseleave", function () {
        if (pod.classList.contains("is-open")) scheduleClose();
      });
      menu.addEventListener("click", function (ev) {
        if (ev.target && ev.target.closest && ev.target.closest(".amzssa-menu-item")) {
          closeAllPods();
        }
      });
    });

    document.addEventListener("click", function (ev) {
      if (!ev.target || !ev.target.closest || !ev.target.closest("#amzssa-studio-dock .amzssa-pod")) {
        closeAllPods();
      }
    });

    dock.querySelectorAll("[data-amzssa-theme-btn]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyAMZSSATheme(btn.getAttribute("data-amzssa-theme-btn"));
      });
    });
    dock.querySelectorAll("[data-amzssa-quality]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setAMZSSAQualityMode(btn.getAttribute("data-amzssa-quality"));
      });
    });
    dock.querySelector("#amzssa-btn-cmdk").addEventListener("click", openCommandPalette);
    dock.querySelector("#amzssa-btn-model-cfg").addEventListener("click", function () { openModelConfigModal(); });
    dock.querySelector("#amzssa-btn-model-cfg-menu").addEventListener("click", function () { openModelConfigModal(); });
    dock.querySelector("#amzssa-flow-pill").addEventListener("click", openFlowQueueModal);
    dock.querySelector("#amzssa-btn-open-flow-menu").addEventListener("click", openFlowQueueModal);
    dock.querySelector("#amzssa-btn-runall").addEventListener("click", triggerRunAllOutputs);
    dock.querySelector("#amzssa-btn-remove-props").addEventListener("click", openCanvasRemovePropsModal);
    dock.querySelector("#amzssa-btn-remove-props-menu").addEventListener("click", openCanvasRemovePropsModal);
    dock.querySelector("#amzssa-btn-char-lock-menu").addEventListener("click", function () { openCharacterLockModal(""); });
    dock.querySelector("#amzssa-btn-canvas-pixellock").addEventListener("click", async function () {
      var raw = getActiveCanvasMainProductUrl();
      var pre = raw ? await ensureDataUrlImage(raw, 2048, 0.94) : "";
      openPixelLockSceneModal(pre);
    });
    dock.querySelector("#amzssa-btn-pixel-lock").addEventListener("click", function () { openPixelLockSceneModal(""); });
    dock.querySelector("#amzssa-btn-sku-master").addEventListener("click", function () { openSkuMasterModal(); });
    dock.querySelector("#amzssa-btn-sku-master-menu").addEventListener("click", function () { openSkuMasterModal(); });
    dock.querySelector("#amzssa-btn-canvas-sku-load").addEventListener("click", function () { openSkuMasterModal({ tab: "browse" }); });
    dock.querySelector("#amzssa-btn-add-scene").addEventListener("click", openCanvasAddSceneModal);
    dock.querySelector("#amzssa-btn-dim-lock").addEventListener("click", openDimensionLockModal);
    dock.querySelector("#amzssa-btn-add-swatch").addEventListener("click", openCanvasSwatchBatchModal);
    dock.querySelector("#amzssa-btn-add-prop").addEventListener("click", openCanvasAddPropModal);
    dock.querySelector("#amzssa-btn-cleanse").addEventListener("click", openFactoryCleanseModal);
    dock.querySelector("#amzssa-btn-reverse").addEventListener("click", openReversePromptModal);
    dock.querySelector("#amzssa-btn-angle-combo").addEventListener("click", function () { openMultiAngleAndComboModal("angles"); });
    dock.querySelector("#amzssa-btn-multi-poster").addEventListener("click", openMultiSofaPosterModal);
    dock.querySelector("#amzssa-btn-viral-video").addEventListener("click", openViralVideoModal);
    dock.querySelector("#amzssa-btn-archive").addEventListener("click", openArchiveModal);
    dock.querySelector("#amzssa-btn-tutorial").addEventListener("click", openTutorialVideoModal);
    dock.querySelector("#amzssa-btn-feedback").addEventListener("click", openInlineFeedbackModal);
    dock.querySelector("#amzssa-btn-restore-tpl").addEventListener("click", function () {
      localStorage.removeItem(WORKFLOW_SEED_KEY);
      showToast("正在为您补齐 4 条卖家互助团主推沙发/家居单品标准节点流（已上传图的画布自动保留）...");
      setTimeout(function () {
        window.location.href = "/canvas";
      }, 300);
    });
    syncThemeControlsUI(getAMZSSATheme());
  }

  // -------------------------------------------------------------------------
  // 5B. 自定义毛玻璃下拉选择器（自动接管所有弹窗内原生 <select class="amzssa-select">）
  // -------------------------------------------------------------------------
  function closeActiveCustomSelect() {
    if (typeof activeCustomSelectCleanup === "function") {
      activeCustomSelectCleanup();
      activeCustomSelectCleanup = null;
    }
  }

  function enhanceModalSelects(rootEl) {
    var scope = rootEl || document.getElementById("amzssa-active-modal");
    if (!scope) return;
    scope.querySelectorAll("select.amzssa-select").forEach(function (sel) {
      if (sel.dataset.amzssaSelectEnhanced === "1") return;
      sel.dataset.amzssaSelectEnhanced = "1";

      var wrap = document.createElement("div");
      wrap.className = "amzssa-custom-select";
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "amzssa-custom-select-btn";
      var lbl = document.createElement("span");
      lbl.className = "amzssa-custom-select-label";
      var chev = document.createElement("span");
      chev.className = "amzssa-custom-select-chev";
      chev.innerHTML = AMZSSA_ICONS.chevDown;
      btn.appendChild(lbl);
      btn.appendChild(chev);

      function syncLabel() {
        var opt = sel.options[sel.selectedIndex];
        lbl.textContent = opt ? opt.textContent : "";
      }
      syncLabel();

      sel.parentNode.insertBefore(wrap, sel);
      wrap.appendChild(btn);
      sel.style.display = "none";

      sel.addEventListener("change", syncLabel);
      var optObs = new MutationObserver(syncLabel);
      optObs.observe(sel, { childList: true, subtree: true, attributes: true });

      btn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        var wasOpen = btn.classList.contains("is-open");
        closeActiveCustomSelect();
        if (wasOpen) return;

        var menu = document.createElement("div");
        menu.className = "amzssa-custom-select-menu";
        Array.from(sel.options).forEach(function (opt, idx) {
          var item = document.createElement("button");
          item.type = "button";
          item.className = "amzssa-custom-select-opt" + (idx === sel.selectedIndex ? " is-selected" : "");
          item.innerHTML =
            '<span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;">' +
            String(opt.textContent || "").replace(/</g, "&lt;") +
            '</span><span class="amzssa-custom-select-check">' +
            AMZSSA_ICONS.checkTick +
            "</span>";
          item.addEventListener("click", function (e2) {
            e2.stopPropagation();
            sel.selectedIndex = idx;
            sel.value = opt.value;
            syncLabel();
            sel.dispatchEvent(new Event("change", { bubbles: true }));
            closeActiveCustomSelect();
          });
          menu.appendChild(item);
        });

        document.body.appendChild(menu);
        var br = btn.getBoundingClientRect();
        var mh = Math.min(280, menu.scrollHeight + 12);
        var openUp = br.bottom + mh + 12 > window.innerHeight && br.top > mh + 16;
        menu.style.width = Math.max(br.width, 220) + "px";
        menu.style.left = Math.min(br.left, window.innerWidth - Math.max(br.width, 220) - 12) + "px";
        menu.style.top = (openUp ? Math.max(12, br.top - mh - 6) : br.bottom + 6) + "px";
        btn.classList.add("is-open");

        var onDocClick = function (e3) {
          if (!menu.contains(e3.target) && e3.target !== btn) closeActiveCustomSelect();
        };
        var onKey = function (e4) {
          if (e4.key === "Escape") closeActiveCustomSelect();
        };
        var modalCard = sel.closest(".amzssa-modal-card");
        var onScroll = function () { closeActiveCustomSelect(); };
        setTimeout(function () {
          document.addEventListener("click", onDocClick);
          document.addEventListener("keydown", onKey);
          if (modalCard) modalCard.addEventListener("scroll", onScroll, { passive: true });
        }, 0);

        activeCustomSelectCleanup = function () {
          btn.classList.remove("is-open");
          menu.remove();
          document.removeEventListener("click", onDocClick);
          document.removeEventListener("keydown", onKey);
          if (modalCard) modalCard.removeEventListener("scroll", onScroll);
        };
      });
    });
  }

  function openInlineFeedbackModal() {
    if (window.AMZSSAFeedback && typeof window.AMZSSAFeedback.open === "function") {
      window.AMZSSAFeedback.open({ line: "01", lastError: lastCapturedErrorText });
    } else {
      window.open("/feedback?line=01", "_blank", "noopener");
    }
  }

  // -------------------------------------------------------------------------
  // 5C. Linear / Raycast 级 Ctrl+K 全局命令舱 + Alt+1~7 快捷键
  // -------------------------------------------------------------------------
  function buildCommandItems() {
    var host = window.location && window.location.hostname ? window.location.hostname : "127.0.0.1";
    var lanHost = host === "localhost" || host === "127.0.0.1" ? "127.0.0.1" : host;
    return [
      { group: "AI 图像与视频工坊", icon: "keySettings", title: "AI 模型与 API 密钥一键配置（免改 .env）", desc: "在网页弹窗中选择中转站 / Gemini / OpenAI 官方并测试连通性", kbd: "Alt+9", kw: "模型 密钥 key api 配置 设置 env 中转站 gemini openai", run: function () { openModelConfigModal(); } },
      { group: "AI 图像与视频工坊", icon: "folderLibrary", title: "SKU 原片母库（摄影师建档 · 一键调取原图与尺寸）", desc: "导入 Excel 尺寸表、批量拖入工厂实拍文件夹，全工作台一键调用", kbd: "Alt+8", kw: "sku 母库 建档 摄影师 原片 入档 excel 文件夹", run: function () { openSkuMasterModal(); } },
      { group: "AI 图像与视频工坊", icon: "lockShield", title: "锁原图面料 · 2K 高写实换景工坊", desc: "100% 锁死实拍沙发面料与形状，2K 商业精修换写实客厅与真实阴影", kbd: "Alt+0", kw: "锁面料 锁像素 2k 换景 不变面料 seedream pixel lock", run: function () { openPixelLockSceneModal(""); } },
      { group: "AI 图像与视频工坊", icon: "sparklesClean", title: "洗工厂母图（纯净白底）", desc: "工厂实拍免抠图一键出 Amazon 纯白底主图", kbd: "Alt+1", kw: "洗母图 白底 主图 cleanse", run: openFactoryCleanseModal },
      { group: "AI 图像与视频工坊", icon: "scanSearch", title: "竞品爆款图反推 & 一键换景", desc: "GPT / LLM / Gemini 拆解光影构图并植入自家沙发", kbd: "Alt+2", kw: "竞品 反推 提示词 reverse prompt", run: openReversePromptModal },
      { group: "AI 图像与视频工坊", icon: "layoutGrid", title: "多角度同景 & 沙发组合摆拍", desc: "同一客厅出多角度套图或单+三人组合场景", kbd: "Alt+3", kw: "多角度 组合 同景 angle combo", run: function () { openMultiAngleAndComboModal("angles"); } },
      { group: "AI 图像与视频工坊", icon: "layersPoster", title: "多款沙发组合宣传海报", desc: "2~6 款实拍自动抠图排版 + AI 卖点文案", kbd: "Alt+4", kw: "多款 海报 组合 poster", run: openMultiSofaPosterModal },
      { group: "AI 图像与视频工坊", icon: "clapperVideo", title: "TikTok / FB 爆款视频拆解拉片", desc: "FFmpeg 抽帧拆解 + 尾帧续拍拼接复刻流", kbd: "Alt+5", kw: "视频 拉片 爆款 tiktok flow viral", run: openViralVideoModal },
      { group: "AI 图像与视频工坊", icon: "userCheck", title: "锁定全片人物长相与穿搭不变化", desc: "选分镜1或模特照为定妆锚点，彻底防换人/换衣服", kw: "人物 衣服 穿搭 定妆 模特 锁人物 character outfit", run: function () { openCharacterLockModal(""); } },
      { group: "AI 图像与视频工坊", icon: "eraserClean", title: "去掉原场景不要的软装 / 杂物清场", desc: "点选或手输要擦除的多余单椅、茶几、吊灯、多余挂画或抱枕", kw: "去软装 删除 擦除 杂物 清场 remove prop", run: openCanvasRemovePropsModal },
      { group: "AI 图像与视频工坊", icon: "rulerLock", title: "产品真实尺寸 & 产品开箱外箱比例锁", desc: "独立锁定沙发长宽高与产品包装箱尺寸防变形", kbd: "Alt+6", kw: "尺寸 比例 产品包装箱 dimension", run: openDimensionLockModal },
      { group: "AI 图像与视频工坊", icon: "playGuide", title: "查看 Google Flow 视频排队与历史 MP4", desc: "查看实时排单并找回主机已出成片", kbd: "Alt+7", kw: "flow 队列 mp4 下载 视频", run: openFlowQueueModal },
      { group: "卖家互助团官方标准画布流", icon: "workflowTpl", title: "【标准流 1】新品主推沙发/家居单品 · 一键出白底+客厅+卖点3件套", desc: "直接进入官方标准流 1 节点画布", kw: "标准流1 白底 客厅 3件套", run: function () { window.location.href = "/canvas/amzssa-tpl-01-sku-suite"; } },
      { group: "卖家互助团官方标准画布流", icon: "workflowTpl", title: "【标准流 2】竞品爆款图反推与同款场景复刻", desc: "直接进入官方标准流 2 节点画布", kw: "标准流2 竞品 复刻", run: function () { window.location.href = "/canvas/amzssa-tpl-02-competitor-clone"; } },
      { group: "卖家互助团官方标准画布流", icon: "workflowTpl", title: "【标准流 3】Product Unboxing & Lifestyle 开箱回弹膨胀首尾帧视频流", desc: "直接进入官方标准流 3 视频画布", kw: "标准流3 开箱 回弹 视频", run: function () { window.location.href = "/canvas/amzssa-tpl-03-flow-unbox-video"; } },
      { group: "视觉主题与工具", icon: "wandSpark", title: "切换画质：商业精修 2K（Pro 高写实软装与真阴影）", desc: "优先 2K Pro 模型 + 写实面料/毛绒地毯/挂画质感（约 26 秒）", kw: "画质 2k 精修 高清 写实 pro quality", run: function () { setAMZSSAQualityMode("pro"); } },
      { group: "视觉主题与工具", icon: "sparkPlay", title: "切换画质：极速试稿 1K（12 秒快出看构图）", desc: "适合批量测角度与草稿验证", kw: "画质 1k 极速 试稿 fast quality", run: function () { setAMZSSAQualityMode("fast"); } },
      { group: "视觉主题与工具", icon: "swatch", title: "切换主题：暖石画室（Warm Editorial）", desc: "高定日间柔和暖石背景 × 琥珀铜", kw: "主题 暖石 warm light", run: function () { applyAMZSSATheme("warm"); } },
      { group: "视觉主题与工具", icon: "swatch", title: "切换主题：松墨高定（Pine Emerald）", desc: "深松墨绿 × 熔岩陶橘质感皮肤", kw: "主题 松墨 emerald", run: function () { applyAMZSSATheme("emerald"); } },
      { group: "视觉主题与工具", icon: "swatch", title: "切换主题：深海精密（Precision Slate）", desc: "精密深海蓝高对比冷调皮肤", kw: "主题 深海 slate", run: function () { applyAMZSSATheme("slate"); } },
      { group: "视觉主题与工具", icon: "swatch", title: "切换主题：暗房校色（Obsidian Darkroom）", desc: "专业修图师暖黑曜石暗房模式", kw: "主题 暗房 暗色 dark obsidian", run: function () { applyAMZSSATheme("dark"); } },
      { group: "视觉主题与工具", icon: "messageBug", title: "粘贴截图提问题 / 要新功能", desc: "提交后自动唤醒 AI 研发线修单，修好自动弹窗验收", kw: "提问题 反馈 工单 bug 新功能 feedback", run: openInlineFeedbackModal },
      { group: "视觉主题与工具", icon: "archiveBox", title: "归档成品到 E 盘共享库", desc: "按 SKU / 平台 / 图位归类入库", kw: "归档 archive", run: openArchiveModal },
    ];
  }

  function openCommandPalette() {
    var existing = document.getElementById("amzssa-cmdk-backdrop");
    if (existing) {
      existing.remove();
      return;
    }
    closeAllPods();
    closeActiveCustomSelect();
    AMZSSASfx.whoosh();
    var allItems = buildCommandItems();
    var filtered = allItems.slice();
    var activeIdx = 0;

    var bd = document.createElement("div");
    bd.id = "amzssa-cmdk-backdrop";
    bd.innerHTML =
      '<div class="amzssa-cmdk-card" role="dialog" aria-label="卖家互助团全局命令搜索舱">' +
      '  <div class="amzssa-cmdk-input-row">' +
      AMZSSA_ICONS.searchCmd +
      '    <input type="text" class="amzssa-cmdk-input" id="amzssa-cmdk-input" placeholder="输入关键词瞬时直达：洗母图 / 反推 / 海报 / 视频 / 主题 / 运营台..." autocomplete="off" />' +
      '    <span class="amzssa-menu-kbd">ESC</span>' +
      "  </div>" +
      '  <div class="amzssa-cmdk-list" id="amzssa-cmdk-list"></div>' +
      '  <div class="amzssa-cmdk-footer">' +
      "    <span>↑↓ 选择 · Enter 立即执行 · Alt+0~8 快捷直开</span>" +
      "    <span>AMZSSA Visual Studio v1.2.0</span>" +
      "  </div>" +
      "</div>";
    document.body.appendChild(bd);

    var inputEl = bd.querySelector("#amzssa-cmdk-input");
    var listEl = bd.querySelector("#amzssa-cmdk-list");

    function close() {
      bd.remove();
    }

    function runItem(item) {
      close();
      if (item && typeof item.run === "function") item.run();
    }

    function render() {
      listEl.innerHTML = "";
      if (!filtered.length) {
        listEl.innerHTML = '<div style="padding:24px;text-align:center;font-size:12.5px;color:var(--amzssa-ink-3);">未找到匹配指令，试试输入「洗母图」「反推」「海报」「暗房」</div>';
        return;
      }
      var lastGroup = "";
      filtered.forEach(function (item, idx) {
        if (item.group !== lastGroup) {
          lastGroup = item.group;
          var gh = document.createElement("div");
          gh.className = "amzssa-cmdk-group";
          gh.textContent = lastGroup;
          listEl.appendChild(gh);
        }
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "amzssa-cmdk-item" + (idx === activeIdx ? " is-active" : "");
        btn.innerHTML =
          '<span class="amzssa-menu-icon-well" style="width:30px;height:30px;">' + AMZSSA_ICONS[item.icon] + "</span>" +
          '<span class="amzssa-menu-copy">' +
          '  <span class="amzssa-menu-title">' + item.title + "</span>" +
          '  <span class="amzssa-menu-desc">' + item.desc + "</span>" +
          "</span>" +
          (item.kbd ? '<span class="amzssa-menu-kbd">' + item.kbd + "</span>" : "");
        btn.addEventListener("mouseenter", function () {
          activeIdx = idx;
          listEl.querySelectorAll(".amzssa-cmdk-item").forEach(function (el, i) {
            el.classList.toggle("is-active", i === activeIdx);
          });
        });
        btn.addEventListener("click", function () { runItem(item); });
        listEl.appendChild(btn);
      });
    }

    inputEl.addEventListener("input", function () {
      var q = (inputEl.value || "").trim().toLowerCase();
      filtered = !q
        ? allItems.slice()
        : allItems.filter(function (it) {
            return (it.title + " " + it.desc + " " + it.group + " " + (it.kw || "")).toLowerCase().indexOf(q) >= 0;
          });
      activeIdx = 0;
      render();
    });

    inputEl.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") { ev.preventDefault(); close(); }
      else if (ev.key === "ArrowDown") {
        ev.preventDefault();
        if (filtered.length) { activeIdx = (activeIdx + 1) % filtered.length; render(); }
      } else if (ev.key === "ArrowUp") {
        ev.preventDefault();
        if (filtered.length) { activeIdx = (activeIdx - 1 + filtered.length) % filtered.length; render(); }
      } else if (ev.key === "Enter") {
        ev.preventDefault();
        if (filtered[activeIdx]) runItem(filtered[activeIdx]);
      }
    });

    bd.addEventListener("click", function (ev) {
      if (ev.target === bd) close();
    });

    render();
    setTimeout(function () { inputEl.focus(); }, 20);
  }

  // -------------------------------------------------------------------------
  // 5D. /canvas 首屏单排 4 列真实功能快捷栏 + 画布卡片实拍封面升级（v5.26 精简去静态展台）
  // -------------------------------------------------------------------------
  function mountCanvasHomeHero(mainContainer) {
    if (!mainContainer || document.getElementById("amzssa-canvas-hero")) return;
    var firstHeader = mainContainer.querySelector("header");
    if (!firstHeader) return;

    var hero = document.createElement("section");
    hero.id = "amzssa-canvas-hero";
    hero.setAttribute("aria-label", "卖家互助团高频视觉功能快捷入口");
    hero.innerHTML =
      '<div class="amzssa-hero-bento">' +
      '  <button type="button" class="amzssa-bento-card" data-hero-act="cleanse">' +
      '    <div><div class="amzssa-bento-top"><span class="amzssa-bento-num">01</span>' +
      '      <span class="amzssa-bento-micro" aria-hidden="true"><svg viewBox="0 0 34 22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><rect x="4" y="9" width="26" height="9" rx="3" opacity=".45"/><path d="M8 9V6.5A2.5 2.5 0 0 1 10.5 4h13A2.5 2.5 0 0 1 26 6.5V9" opacity=".55"/><line class="amzssa-micro-scan" x1="17" y1="2" x2="17" y2="20" stroke-width="2"/></svg></span>' +
      '      <span class="amzssa-menu-kbd">Alt+1</span></div>' +
      '    <div class="amzssa-bento-title">洗工厂纯净白底母图</div>' +
      '    <div class="amzssa-bento-desc">展厅实拍免抠图，12 秒直出 Amazon/Walmart 规范白底主图</div></div>' +
      '    <div class="amzssa-bento-foot"><span>立即洗母图</span><span>→</span></div>' +
      "  </button>" +
      '  <button type="button" class="amzssa-bento-card" data-hero-act="reverse">' +
      '    <div><div class="amzssa-bento-top"><span class="amzssa-bento-num">02</span>' +
      '      <span class="amzssa-bento-micro" aria-hidden="true"><svg viewBox="0 0 34 22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M5 7V4h4M25 4h4v3M29 15v3h-4M9 18H5v-3" opacity=".6"/><circle class="amzssa-micro-focus" cx="17" cy="11" r="4.5"/><circle cx="17" cy="11" r="1.3" fill="currentColor"/></svg></span>' +
      '      <span class="amzssa-menu-kbd">Alt+2</span></div>' +
      '    <div class="amzssa-bento-title">竞品爆款图反推换景</div>' +
      '    <div class="amzssa-bento-desc">拆解 West Elm/Koala 构图布光，等比植入自家主推沙发/家居单品</div></div>' +
      '    <div class="amzssa-bento-foot"><span>粘贴竞品图</span><span>→</span></div>' +
      "  </button>" +
      '  <button type="button" class="amzssa-bento-card" data-hero-act="poster">' +
      '    <div><div class="amzssa-bento-top"><span class="amzssa-bento-num">03</span>' +
      '      <span class="amzssa-bento-micro" aria-hidden="true"><svg viewBox="0 0 34 22" fill="none" stroke="currentColor" stroke-width="1.4"><rect class="amzssa-micro-card-l" x="8" y="4" width="11" height="14" rx="2.5" opacity=".45"/><rect class="amzssa-micro-card-r" x="15" y="4" width="11" height="14" rx="2.5" opacity=".45"/><rect x="11.5" y="3" width="11" height="15" rx="2.5" fill="var(--amzssa-bg-surface)"/></svg></span>' +
      '      <span class="amzssa-menu-kbd">Alt+4</span></div>' +
      '    <div class="amzssa-bento-title">多款沙发组合海报</div>' +
      '    <div class="amzssa-bento-desc">2~6 款自动抠图留原样排版，AI 一键写高转化英文卖点</div></div>' +
      '    <div class="amzssa-bento-foot"><span>做组合海报</span><span>→</span></div>' +
      "  </button>" +
      '  <button type="button" class="amzssa-bento-card" data-hero-act="video">' +
      '    <div><div class="amzssa-bento-top"><span class="amzssa-bento-num">04</span>' +
      '      <span class="amzssa-bento-micro" aria-hidden="true"><svg viewBox="0 0 34 22" fill="currentColor"><rect class="amzssa-micro-bar" x="7" y="6" width="3" height="12" rx="1.5" opacity=".75"/><rect class="amzssa-micro-bar b2" x="13" y="3" width="3" height="15" rx="1.5"/><rect class="amzssa-micro-bar b3" x="19" y="7" width="3" height="11" rx="1.5" opacity=".85"/><rect class="amzssa-micro-bar b4" x="25" y="5" width="3" height="13" rx="1.5" opacity=".65"/></svg></span>' +
      '      <span class="amzssa-menu-kbd">Alt+5</span></div>' +
      '    <div class="amzssa-bento-title">爆款开箱视频抽帧拉片</div>' +
      '    <div class="amzssa-bento-desc">传 TikTok/FB 爆款片自动分镜，Google Flow 尾帧续拍拼接</div></div>' +
      '    <div class="amzssa-bento-foot"><span>拆解爆款片</span><span>→</span></div>' +
      "  </button>" +
      "</div>";

    mainContainer.insertBefore(hero, firstHeader);

    hero.querySelectorAll("[data-hero-act]").forEach(function (card) {
      card.addEventListener("click", function () {
        var act = card.getAttribute("data-hero-act");
        if (act === "cleanse") openFactoryCleanseModal();
        else if (act === "reverse") openReversePromptModal();
        else if (act === "poster") openMultiSofaPosterModal();
        else if (act === "video") openViralVideoModal();
      });
    });
  }

  function enhanceCanvasGalleryCards() {
    var main = document.querySelector("main");
    if (!main) return;
    var container = main.firstElementChild;
    if (container) mountCanvasHomeHero(container);

    var coverPresets = [
      { match: "标准流 1", left: "/amzssa-presets/thumbs/wb_3quarter.jpg", right: "/amzssa-presets/thumbs/scene_westelm_loft.jpg", flow: "实拍原图 ➔ 白底 + West Elm 客厅 + 产品包装箱卖点" },
      { match: "标准流 2", left: "/amzssa-presets/thumbs/cas_chaise_hero.jpg", right: "/amzssa-presets/thumbs/scene_koala_apt.jpg", flow: "竞品参考 ➔ 大脑反推布光 ➔ 卖家互助团同款复刻" },
      { match: "标准流 3", left: "/amzssa-presets/thumbs/sp_unbox_3step.jpg", right: "/amzssa-presets/thumbs/vid_unbox_expand.jpg", flow: "包装开箱状态首帧 + 展开尾帧 ➔ Flow 8s 回弹视频" },
      { match: "标准流 4", left: "/amzssa-presets/thumbs/sp_fabric_macro.jpg", right: "/amzssa-presets/thumbs/scene_povison_luxury.jpg", flow: "场景 + 母图 + 色卡 + 软装 ➔ 高定多图融合" },
    ];

    main.querySelectorAll("article").forEach(function (art) {
      if (!art.classList.contains("amzssa-visual-card")) {
        art.classList.add("amzssa-visual-card");
      }
      if (art.querySelector(".amzssa-card-visual-cover")) return;
      var h2 = art.querySelector("h2");
      var titleTxt = h2 ? h2.textContent || "" : "";
      var preset = coverPresets.find(function (p) { return titleTxt.indexOf(p.match) >= 0; });

      var cover = document.createElement("div");
      cover.className = "amzssa-card-visual-cover";
      if (preset) {
        cover.innerHTML =
          '<img src="' + preset.left + '" alt="" loading="lazy" />' +
          '<img src="' + preset.right + '" alt="" loading="lazy" />' +
          '<span class="amzssa-card-flow-arrow">→</span>' +
          '<span class="amzssa-card-flow-pill">' + preset.flow + "</span>" +
          '<span class="amzssa-card-enter-chip">进入画布 →</span>';
      } else {
        cover.innerHTML =
          '<div class="amzssa-card-custom-grid">' +
          '<span class="amzssa-ico">' + AMZSSA_ICONS.workflowTpl + "</span>" +
          "<span>自定义节点创作流</span>" +
          "</div>" +
          '<span class="amzssa-card-enter-chip">进入画布 →</span>';
      }
      cover.addEventListener("click", function (ev) {
        ev.stopPropagation();
        var titleBtn = h2 && h2.closest("button");
        if (titleBtn) titleBtn.click();
        else art.click();
      });
      art.insertBefore(cover, art.firstChild);
    });
  }

  function installTactileInteractions() {
    if (window.__AMZSSA_TACTILE_WIRED__) return;
    window.__AMZSSA_TACTILE_WIRED__ = true;

    // 指针落点微光涟漪 + 清脆物理触感微音效
    document.addEventListener("pointerdown", function (ev) {
      var target = ev.target && ev.target.closest && ev.target.closest(".amzssa-pod-trigger, .amzssa-btn, .amzssa-action-btn, .amzssa-node-cta-btn, .amzssa-bento-card, .amzssa-custom-select-btn");
      if (!target || target.disabled) return;
      AMZSSASfx.click();
      var rect = target.getBoundingClientRect();
      var dot = document.createElement("span");
      dot.className = "amzssa-ripple-dot";
      dot.style.left = (ev.clientX - rect.left) + "px";
      dot.style.top = (ev.clientY - rect.top) + "px";
      if (getComputedStyle(target).overflow === "visible") target.style.overflow = "hidden";
      target.appendChild(dot);
      setTimeout(function () { dot.remove(); }, 360);
    }, { passive: true });

    // 光标追光聚光灯 + 12-ZDM 3D 光学微倾（rAF 节流零卡顿）
    var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var activeTiltEl = null;
    var rafPending = false;
    var lastEv = null;
    document.addEventListener("pointermove", function (ev) {
      lastEv = ev;
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(function () {
        rafPending = false;
        if (!lastEv) return;
        var card = lastEv.target && lastEv.target.closest && lastEv.target.closest(".amzssa-bento-card, main article.amzssa-visual-card, #amzssa-canvas-hero");
        if (activeTiltEl && activeTiltEl !== card) {
          activeTiltEl.style.setProperty("--tilt-x", "0deg");
          activeTiltEl.style.setProperty("--tilt-y", "0deg");
          activeTiltEl = null;
        }
        if (!card) return;
        var rect = card.getBoundingClientRect();
        var x = lastEv.clientX - rect.left;
        var y = lastEv.clientY - rect.top;
        card.style.setProperty("--mx", x.toFixed(1) + "px");
        card.style.setProperty("--my", y.toFixed(1) + "px");
        if (!reducedMotion && card.id !== "amzssa-canvas-hero") {
          var nx = (x / Math.max(1, rect.width)) - 0.5;
          var ny = (y / Math.max(1, rect.height)) - 0.5;
          card.style.setProperty("--tilt-x", (-ny * 4.4).toFixed(2) + "deg");
          card.style.setProperty("--tilt-y", (nx * 4.8).toFixed(2) + "deg");
          activeTiltEl = card;
        }
      });
    }, { passive: true });

    document.addEventListener("pointerleave", function () {
      if (activeTiltEl) {
        activeTiltEl.style.setProperty("--tilt-x", "0deg");
        activeTiltEl.style.setProperty("--tilt-y", "0deg");
        activeTiltEl = null;
      }
    });

    // 全局 Ctrl+K / Alt+1~7 效率快捷键
    window.addEventListener("keydown", function (ev) {
      if ((ev.ctrlKey || ev.metaKey) && (ev.key === "k" || ev.key === "K")) {
        ev.preventDefault();
        openCommandPalette();
        return;
      }
      if (ev.altKey && !ev.ctrlKey && !ev.metaKey) {
        if (ev.key === "0") { ev.preventDefault(); openPixelLockSceneModal(""); }
        else if (ev.key === "1") { ev.preventDefault(); openFactoryCleanseModal(); }
        else if (ev.key === "2") { ev.preventDefault(); openReversePromptModal(); }
        else if (ev.key === "3") { ev.preventDefault(); openMultiAngleAndComboModal("angles"); }
        else if (ev.key === "4") { ev.preventDefault(); openMultiSofaPosterModal(); }
        else if (ev.key === "5") { ev.preventDefault(); openViralVideoModal(); }
        else if (ev.key === "6") { ev.preventDefault(); openDimensionLockModal(); }
        else if (ev.key === "7") { ev.preventDefault(); openFlowQueueModal(); }
        else if (ev.key === "8") { ev.preventDefault(); openSkuMasterModal(); }
        else if (ev.key === "9") { ev.preventDefault(); openModelConfigModal(); }
      }
    });
  }

  async function refreshStatus() {
    try {
      var r = await apiFetch("/api/amzssa/status", { method: "GET" });
      if (!r.ok) return;
      var st = await r.json();
      lastStatusCache = st;
      if (typeof st.skuMasterCount === "number") {
        updateSkuDockBadge(st.skuMasterCount);
      }

      var imgReady = typeof st.imageReady === "boolean" ? st.imageReady : Boolean(st.amzssaReady);
      var brainDot = document.getElementById("amzssa-brain-dot");
      var brainText = document.getElementById("amzssa-brain-text");
      var brainTag = document.getElementById("amzssa-tel-brain-tag");
      if (brainDot && brainText) {
        if (imgReady && st.brainReady) {
          brainDot.className = "amzssa-dot amzssa-dot-ok";
          brainText.textContent = "模型已就绪";
          if (brainTag) brainTag.textContent = st.imageModel ? ("生图 " + st.imageModel) : "双引擎在线";
        } else if (imgReady || st.brainReady) {
          brainDot.className = "amzssa-dot amzssa-dot-busy";
          brainText.textContent = imgReady ? "生图就绪" : "缺生图Key";
          if (brainTag) brainTag.textContent = imgReady ? "生图已配" : "未配生图Key";
        } else {
          brainDot.className = "amzssa-dot amzssa-dot-off";
          brainText.textContent = "未配Key";
          if (brainTag) brainTag.textContent = "点上方按钮配置";
        }
      }

      var cfgBtn = document.getElementById("amzssa-btn-model-cfg");
      var cfgLbl = document.getElementById("amzssa-btn-model-cfg-lbl");
      if (cfgBtn && cfgLbl) {
        cfgBtn.classList.toggle("needs-setup", !imgReady);
        cfgLbl.textContent = imgReady ? "模型配置" : "未绑模型 · 点此配置";
      }

      if (!imgReady && !amzssaModelCfgAutoOpened && !sessionStorage.getItem("amzssa-mcfg-dismissed")) {
        amzssaModelCfgAutoOpened = true;
        sessionStorage.setItem("amzssa-mcfg-dismissed", "1");
        setTimeout(function () {
          if (!document.getElementById("amzssa-active-modal")) {
            openModelConfigModal({
              reasonText: "欢迎使用！检测到尚未绑定 AI 生图密钥，请先在下方选择渠道并粘贴 Key：",
            });
          }
        }, 450);
      }

      var flowDot = document.getElementById("amzssa-flow-dot");
      var flowText = document.getElementById("amzssa-flow-text");
      var flowDesc = document.getElementById("amzssa-tel-flow-desc");
      if (flowDot && flowText && st.flow) {
        if (!st.flow.online) {
          flowDot.className = "amzssa-dot amzssa-dot-off";
          flowText.textContent = "Flow 离线";
          if (flowDesc) flowDesc.textContent = "主机视频网关离线（仍可找回历史 MP4）";
        } else if (st.flow.activeJobs > 0 || st.flow.queuedJobs > 0) {
          flowDot.className = "amzssa-dot amzssa-dot-busy";
          flowText.textContent = "Flow " + st.flow.activeJobs + "/" + st.flow.queuedJobs;
          if (flowDesc) flowDesc.textContent = "运行 " + st.flow.activeJobs + " 个 / 排队 " + st.flow.queuedJobs + " 个（点此看详情）";
        } else {
          flowDot.className = "amzssa-dot amzssa-dot-ok";
          flowText.textContent = st.flow.loggedIn ? "Flow 就绪" : "Flow 待登";
          if (flowDesc) flowDesc.textContent = st.flow.loggedIn ? "空闲就绪 · 现在生成无需排队" : "待登录主机 Google Flow";
        }
      }
      var recEl = document.getElementById("amzssa-tel-receipt");
      if (recEl) {
        var curThemeLbl = AMZSSA_VALID_THEMES[getAMZSSATheme()] || "暖石";
        var curQualLbl = getAMZSSAQualityMode() === "pro" ? "精修 2K" : "极速 1K";
        var fState = st.flow && st.flow.online ? ((st.flow.activeJobs || 0) + "运行/" + (st.flow.queuedJobs || 0) + "排队") : "Flow离线";
        recEl.innerHTML =
          "<span>" + curThemeLbl + " · " + curQualLbl + " · " + fState + "</span>" +
          "<span>SKU " + (typeof st.skuMasterCount === "number" ? st.skuMasterCount : "-") + "</span>";
      }
    } catch {}
  }

  // =========================================================================
  // 6. 配置页托管保护锁 + 无用右键项清理 + 报错中文翻译
  // =========================================================================
  // v5.32 ISSUE-REF: LAN HTTP zero-download screenshot/image paste for /image & /video workbenches
  async function addPastedImageToWorkbench(dataUrl, sourceName) {
    if (!dataUrl) return false;
    var path = (window.location && window.location.pathname) || "/";
    var f = dataUrlToFile(dataUrl, sourceName || "amzssa-clipboard-paste");
    if (!f) return false;
    try {
      if (path === "/image" && typeof window.__AMZSSA_IMAGE_ADD_FILES__ === "function") {
        await window.__AMZSSA_IMAGE_ADD_FILES__([f]);
        showToast("✅ 已直接粘贴 1 张参考图到生图工作台！", 3200);
        return true;
      }
      if (path === "/video" && typeof window.__AMZSSA_VIDEO_ADD_FILES__ === "function") {
        await window.__AMZSSA_VIDEO_ADD_FILES__([f]);
        showToast("✅ 已直接粘贴 1 张参考图到视频创作台！", 3200);
        return true;
      }
    } catch (err) {
      showToast("粘贴参考图失败：" + String((err && err.message) || err), 4500);
    }
    return false;
  }

  function mountWorkbenchPasteBar(path) {
    var existing = document.getElementById("amzssa-wb-paste-host");
    if (path !== "/image" && path !== "/video") {
      if (existing) existing.remove();
      return;
    }
    if (existing && existing.isConnected && existing.dataset.route === path) return;
    if (existing) existing.remove();

    var mainEl = document.querySelector("main");
    if (!mainEl) return;
    var spans = mainEl.querySelectorAll("span");
    var refSpan = null;
    for (var i = 0; i < spans.length; i++) {
      var txt = (spans[i].textContent || "").trim();
      if (txt === "参考图" || txt === "References") {
        refSpan = spans[i];
        break;
      }
    }
    if (!refSpan) return;
    var headerRow = refSpan.parentElement;
    if (!headerRow || !headerRow.parentElement || !headerRow.nextElementSibling) return;

    var host = document.createElement("div");
    host.id = "amzssa-wb-paste-host";
    host.dataset.route = path;
    host.style.marginBottom = "8px";
    host.appendChild(createPasteBarElement({
      compact: true,
      placeholder: "📋 免下载直接粘贴：按 Ctrl+V 或在此框右键 → 粘贴截图 / 网页图片",
      onImage: function (dUrl, name) {
        addPastedImageToWorkbench(dUrl, name);
      },
    }));
    headerRow.parentElement.insertBefore(host, headerRow.nextElementSibling);
  }

  // v5.42 夏夏「28字物理比喻提示词法」一键强化芯片组（挂载于 /video 视频创作台提示词区）
  function setNativeTextareaValue(ta, nextValue) {
    if (!ta) return;
    var setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value");
    if (setter && typeof setter.set === "function") {
      setter.set.call(ta, nextValue);
    } else {
      ta.value = nextValue;
    }
    ta.dispatchEvent(new Event("input", { bubbles: true }));
    ta.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function mountVideoPhysicsChipsBar(path) {
    var existing = document.getElementById("amzssa-wb-physics-bar");
    if (path !== "/video") {
      if (existing) existing.remove();
      return;
    }
    if (existing && existing.isConnected) return;
    var mainEl = document.querySelector("main");
    if (!mainEl) return;
    var ta = mainEl.querySelector("textarea");
    if (!ta || !ta.parentElement) return;

    var bar = document.createElement("div");
    bar.id = "amzssa-wb-physics-bar";
    bar.className = "amzssa-wb-physics-bar";
    bar.innerHTML =
      '<div class="amzssa-wb-physics-head">' +
      '  <span class="amzssa-wb-physics-title">物理比喻防软塌一键注入（28字心法 · 清理冲突死板词）</span>' +
      "</div>" +
      '<div class="amzssa-wb-physics-chips">' +
      AMZSSA_XIAXIA_PHYSICS_CHIPS.map(function (c) {
        return (
          '<button type="button" class="amzssa-physics-chip" data-phys-id="' +
          c.id +
          '" title="中文物理心法：' +
          c.zhMetaphor +
          '">' +
          c.label +
          "</button>"
        );
      }).join("") +
      "</div>";

    bar.querySelectorAll("[data-phys-id]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var cid = btn.getAttribute("data-phys-id");
        var chip = AMZSSA_XIAXIA_PHYSICS_CHIPS.find(function (x) { return x.id === cid; });
        if (!chip) return;
        var liveTa = document.querySelector("main textarea");
        if (!liveTa) return;
        var cleaned = stripContradictoryStaticRules(liveTa.value || "");
        var marker = chip.en;
        var alreadyIn = cleaned.indexOf(marker) >= 0;
        var nextText;
        if (alreadyIn) {
          nextText = cleaned.replace(marker, "").replace(/\n{3,}/g, "\n\n").trim();
          btn.classList.remove("active");
          showToast("已移出物理比喻：" + chip.label, 2200);
        } else {
          nextText = cleaned ? cleaned + "\n\n" + marker : marker;
          btn.classList.add("active");
          showToast("已注入物理比喻【" + chip.label + "】并清理死板冲突词：" + chip.zhMetaphor, 3800);
        }
        setNativeTextareaValue(liveTa, nextText);
      });
    });

    ta.parentElement.insertBefore(bar, ta.nextSibling);
  }

  window.__AMZSSA_TRIGGER_WB_PASTE__ = function () {
    var path = (window.location && window.location.pathname) || "/";
    mountWorkbenchPasteBar(path);
    mountVideoPhysicsChipsBar(path);
    mountVideoLogsSyncButton(path);
    var host = document.getElementById("amzssa-wb-paste-host");
    var inp = host ? host.querySelector("input") : null;
    var bar = host ? host.querySelector(".amzssa-paste-bar") : null;
    if (inp) inp.focus();
    if (bar) {
      bar.style.boxShadow = "0 0 0 3px rgba(245, 158, 11, 0.48)";
      bar.style.borderColor = "#D97706";
      setTimeout(function () {
        if (bar && bar.isConnected) {
          bar.style.boxShadow = "";
          bar.style.borderColor = "";
        }
      }, 1800);
    }
    showToast("📋 局域网免下载粘贴：直接按键盘 Ctrl + V（或在下方高亮粘贴框右键 → 粘贴）即可贴入截图！", 5200);
  };

  function isAdminUnlocked() {
    return sessionStorage.getItem(ADMIN_UNLOCK_KEY) === "1";
  }

  function syncRouteEnhancements() {
    var path = (window.location && window.location.pathname) || "/";
    var isCanvasEditor = /^\/canvas\/[^/]+/.test(path);
    var isCanvasHome = path === "/" || path === "/canvas";
    if (isCanvasEditor !== document.body.classList.contains("amzssa-route-canvas-editor")) {
      document.body.classList.toggle("amzssa-route-canvas-editor", isCanvasEditor);
    }
    var dock = document.getElementById("amzssa-studio-dock");
    if (dock && isCanvasEditor !== dock.classList.contains("amzssa-dock-top")) {
      dock.classList.toggle("amzssa-dock-top", isCanvasEditor);
    }
    if (isCanvasEditor) {
      var hasCollapsedToggle = Boolean(document.querySelector('button[aria-label="展开面板"]'));
      if (hasCollapsedToggle !== document.body.classList.contains("amzssa-canvas-left-collapsed")) {
        document.body.classList.toggle("amzssa-canvas-left-collapsed", hasCollapsedToggle);
      }
    } else {
      document.body.classList.remove("amzssa-canvas-left-collapsed");
      mountHeaderControls();
    }

    var setDisp = function (id, show, mode) {
      var el = document.getElementById(id);
      if (!el) return;
      var d = show ? (mode || "inline-flex") : "none";
      if (el.style.display !== d) el.style.display = d;
    };
    setDisp("amzssa-btn-runall", isCanvasEditor, "inline-flex");
    setDisp("amzssa-btn-remove-props", isCanvasEditor, "inline-flex");
    setDisp("amzssa-pod-canvas-boost", isCanvasEditor, "inline-flex");
    setDisp("amzssa-btn-restore-tpl", isCanvasHome, "flex");

    syncDimDockButton();
    syncRemovePropsDockBadge();
    var dimBadge = document.getElementById("amzssa-pod-dim-badge");
    if (dimBadge) {
      var hasDim = Boolean(getActiveDimSpec());
      dimBadge.style.display = hasDim ? "inline-flex" : "none";
    }

    var grpCanvas = document.getElementById("amzssa-grp-canvas");
    var sepCanvas = document.getElementById("amzssa-sep-canvas");
    if (grpCanvas) grpCanvas.classList.toggle("amzssa-group-hidden", !isCanvasEditor);
    if (sepCanvas) sepCanvas.classList.toggle("amzssa-group-hidden", !isCanvasEditor);

    if (isCanvasEditor) {
      syncCanvasFoolproofButtons();
    } else if (isCanvasHome) {
      enhanceCanvasGalleryCards();
    }
    mountWorkbenchPasteBar(path);
    mountVideoPhysicsChipsBar(path);
    mountVideoLogsSyncButton(path);

    // 自动升级弹窗内全部原生 <select> 为自定义毛玻璃下拉菜单
    var activeModal = document.getElementById("amzssa-active-modal");
    if (activeModal) {
      enhanceModalSelects(activeModal);
    }

    // On localhost /config, open the visual Model Config modal directly; keep PIN lock only for LAN guests
    var existingLock = document.getElementById("amzssa-config-lock");
    var isLocalHostPage = /^(?:127\.0\.0\.1|localhost|\[::1\])$/i.test((window.location && window.location.hostname) || "");
    if (path === "/config" && isLocalHostPage) {
      if (existingLock) existingLock.remove();
      if (!document.getElementById("amzssa-active-modal")) {
        window.history.replaceState({}, "", "/canvas");
        openModelConfigModal();
      }
    } else if (path === "/config" && !isAdminUnlocked()) {
      if (!existingLock) {
        mountConfigLockOverlay();
      }
    } else if (existingLock && path !== "/config") {
      existingLock.remove();
    }
  }

  function mountConfigLockOverlay() {
    var lock = document.createElement("div");
    lock.id = "amzssa-config-lock";
    lock.innerHTML =
      '<div class="amzssa-modal-card" style="max-width:460px;text-align:center;">' +
      '  <div class="amzssa-lock-badge-icon" aria-hidden="true">' + AMZSSA_ICONS.lockShield + "</div>" +
      '  <div style="font-size:17px;font-weight:700;margin-bottom:8px;">卖家互助团 · AI 电商视觉工作台 · 企业统一托管模式</div>' +
      '  <div style="font-size:13px;opacity:.78;line-height:1.65;margin-bottom:16px;">' +
      "    主力 4K 生图（AMZSSA）、共享视频池（Google Flow）、大脑决策中枢（GPT / LLM / Gemini）及共享归档库均已由主机免配置托管，API 密钥全程隔离在主机端，一线同事无需配置即可直接创作。" +
      "  </div>" +
      '  <div style="display:flex;gap:8px;justify-content:center;margin-bottom:12px;">' +
      '    <input id="amzssa-admin-pin" type="password" class="amzssa-input" style="max-width:190px;" placeholder="管理员口令解锁" />' +
      '    <button type="button" class="amzssa-action-btn primary" id="amzssa-admin-unlock-btn">管理员解锁</button>' +
      "  </div>" +
      '  <button type="button" class="amzssa-action-btn" id="amzssa-back-canvas-btn">返回无限画布</button>' +
      "</div>";
    document.body.appendChild(lock);

    lock.querySelector("#amzssa-back-canvas-btn").addEventListener("click", function () {
      lock.remove();
      window.history.pushState({}, "", "/canvas");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    lock.querySelector("#amzssa-admin-unlock-btn").addEventListener("click", async function () {
      var pin = (lock.querySelector("#amzssa-admin-pin").value || "").trim();
      try {
        var r = await apiFetch("/api/amzssa/verify-admin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pin: pin }),
        });
        if (r.ok) {
          sessionStorage.setItem(ADMIN_UNLOCK_KEY, "1");
          lock.remove();
          showToast("管理员已解锁配置面板（仅本次浏览器会话有效）");
        } else {
          showToast("管理员口令错误");
        }
      } catch {
        showToast("无法连接主机校验口令");
      }
    });
  }

  function translateErrorMessage(raw) {
    var msg = String(raw || "").replace(/\x1b\[[0-9;]*m/g, "");
    if (/Internal error opening backing store|indexedDB\.open/i.test(msg)) {
      return "检测到本机浏览器本地缓存异常，系统已自动启用内存救援模式。请按 Ctrl+F5 刷新一次后即可正常生图。";
    }
    if (/subtree intercepts pointer events|cdk-overlay-container/i.test(msg)) {
      return "主机 Google Flow 页面浮层菜单刚被自动清理，请再点一次「🔄 重试 / 生成视频」即可正常出片。";
    }
    if (/413|entity too large|payload too large/i.test(msg)) {
      return "上传的参考图总体积太大（413），建议减少参考图张数后重试。";
    }
    if (/429|rate limit|too many requests/i.test(msg)) {
      return "当前渠道并发较满（429），请等待 10 秒后重试。";
    }
    if (/maxCreditsPerJob|积分|credits/i.test(msg)) {
      return "本次视频分段超出单段 45 积分安全上限，已自动拦截防扣费，请改用 flow-omni-1.2-flash 或选择 60 秒以内时长。";
    }
    if (/Failed to fetch|Network Error|ERR_CONNECTION_REFUSED/i.test(msg)) {
      return "连接主机网关出现网络波动（Network Error），请先点顶部「Flow视频」查看是否已在后台生成好 MP4；未生成请按 Ctrl+F5 后重试。";
    }
    if (/status code 503|HTTP 503|\b503\b/i.test(msg) && lastStatusCache && !lastStatusCache.imageReady) {
      setTimeout(function () {
        if (!document.getElementById("amzssa-active-modal")) {
          openModelConfigModal({ reasonText: "生图失败（503）：尚未绑定生图模型 API Key，请先在此填入密钥并保存：" });
        }
      }, 150);
      return "尚未绑定生图模型 API Key（503），已为您自动打开【模型配置】窗口！";
    }
    if (/status code 50[234]|HTTP 50[234]|\b50[234]\b/i.test(msg)) {
      return "上游生图网关短暂波动（502/503），系统已自动尝试重试并切备用通道，请稍等 5 秒再点一次重试即可。";
    }
    if (/401|403|unauthorized|forbidden/i.test(msg)) {
      return "鉴权异常（401/403），请联系主机管理员检查 .env 密钥余额或网关状态。";
    }
    return msg;
  }

  function pruneDynamicMenus() {
    // Clean any Audio node menu items in canvas right-click menus and lock config modal if opened
    var buttons = document.querySelectorAll('[role="menuitem"], [role="menu"] button, .ant-dropdown-menu-item');
    buttons.forEach(function (el) {
      var txt = (el.textContent || "").trim();
      if (txt === "音频" || txt === "Audio" || txt === "添加音频节点" || txt === "扩展节点") {
        el.style.display = "none";
      }
    });

    // Translate raw technical error messages inside Ant Design toast notifications & capture for 1-click feedback
    var notices = document.querySelectorAll(".ant-message-notice-content");
    notices.forEach(function (el) {
      var txt = (el.textContent || "").trim();
      if (/失败|错误|超时|Timeout|status code|Error|401|403|413|429|500|503/i.test(txt)) {
        lastCapturedErrorText = txt.slice(0, 300);
      }
      if (el.dataset.amzssaTranslated) return;
      if (/413|429|503|Failed to fetch|Network Error|ERR_CONNECTION_REFUSED|maxCreditsPerJob/i.test(txt)) {
        el.dataset.amzssaTranslated = "1";
        var span = el.querySelector("span:last-child");
        if (span) span.textContent = translateErrorMessage(txt);
      }
    });
  }

  function boot() {
    document.title = "卖家互助团 · AI 电商视觉工作台";
    var initTheme = getAMZSSATheme();
    document.documentElement.dataset.amzssaTheme = initTheme;
    mountAmbientStage();
    mountDock();
    setAMZSSAQualityMode(getAMZSSAQualityMode(), { silent: true });
    installTactileInteractions();
    refreshStatus();
    setInterval(refreshStatus, 12000);
    syncRouteEnhancements();

    // v5.32 ISSUE-REF: Notify operator once if browser IndexedDB backing store failed and RAM rescue took over
    var idbToastShown = false;
    function notifyIdbFallbackOnce() {
      if (idbToastShown) return;
      idbToastShown = true;
      showToast("🛡️ 检测到您电脑浏览器本地缓存异常，已自动切换「内存救援模式」保障上传与生图正常（成品图请及时点下载保存）", 7500);
    }
    if (window.__AMZSSA_IDB_MEM_FALLBACK__) {
      setTimeout(notifyIdbFallbackOnce, 600);
    }
    window.addEventListener("amzssa-idb-fallback", notifyIdbFallbackOnce);

    // 监听来自 :8800 / :8900 或其他标签页的主题同步切换
    window.addEventListener("storage", function (ev) {
      if (ev && ev.key === AMZSSA_THEME_KEY && ev.newValue && AMZSSA_VALID_THEMES[ev.newValue]) {
        applyAMZSSATheme(ev.newValue);
      }
    });

    // 双向监听原生太阳/月亮按钮对 html.dark 的切换
    var htmlThemeObs = new MutationObserver(function () {
      if (isApplyingAMZSSATheme) return;
      var isDark = document.documentElement.classList.contains("dark");
      var cur = document.documentElement.dataset.amzssaTheme || getAMZSSATheme();
      if (isDark && cur !== "dark") {
        document.documentElement.dataset.amzssaTheme = "dark";
        try { localStorage.setItem(AMZSSA_THEME_KEY, "dark"); } catch {}
        syncThemeControlsUI("dark");
      } else if (!isDark && cur === "dark") {
        var lastLight = "warm";
        try {
          var saved = localStorage.getItem(AMZSSA_LAST_LIGHT_KEY);
          if (saved && saved !== "dark" && AMZSSA_VALID_THEMES[saved]) lastLight = saved;
        } catch {}
        document.documentElement.dataset.amzssaTheme = lastLight;
        try { localStorage.setItem(AMZSSA_THEME_KEY, lastLight); } catch {}
        syncThemeControlsUI(lastLight);
      }
    });
    htmlThemeObs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    // Watch SPA route transitions
    var origPush = history.pushState;
    history.pushState = function () {
      var ret = origPush.apply(this, arguments);
      setTimeout(syncRouteEnhancements, 40);
      return ret;
    };
    window.addEventListener("popstate", function () {
      setTimeout(syncRouteEnhancements, 40);
    });

    var obs = new MutationObserver(function () {
      pruneDynamicMenus();
      syncRouteEnhancements();
    });
    obs.observe(document.body, { childList: true, subtree: true });
    setInterval(syncCanvasFoolproofButtons, 600);

    // v5.33 ISSUE-REF: Click any batch gallery image (.amzssa-bv-img) for full-screen Prev/Next lightbox
    document.addEventListener("click", function (ev) {
      var img = ev.target && ev.target.closest && ev.target.closest(".amzssa-bv-img");
      if (!img) return;
      var grid = img.closest(".amzssa-batch-var-grid");
      var allImgs = grid ? Array.from(grid.querySelectorAll(".amzssa-bv-img")) : [img];
      var items = allImgs.map(function (im, i) {
        var card = im.closest(".amzssa-batch-var-card");
        var nm = card ? card.querySelector(".amzssa-bv-name") : null;
        return { src: im.src, title: (nm && nm.textContent) || ("生成图 #" + (i + 1)) };
      }).filter(function (x) { return Boolean(x.src); });
      if (!items.length) return;
      var cur = Math.max(0, allImgs.indexOf(img));
      var old = document.getElementById("amzssa-gallery-lightbox");
      if (old) old.remove();

      var lb = document.createElement("div");
      lb.id = "amzssa-gallery-lightbox";
      lb.setAttribute("role", "dialog");
      lb.setAttribute("aria-modal", "true");
      lb.innerHTML =
        '<button type="button" class="amzssa-gl-close" aria-label="关闭预览">×</button>' +
        '<button type="button" class="amzssa-gl-nav prev" aria-label="上一张">‹</button>' +
        '<img class="amzssa-gl-img" alt="preview" />' +
        '<button type="button" class="amzssa-gl-nav next" aria-label="下一张">›</button>' +
        '<div class="amzssa-gl-bar">' +
        '  <span class="amzssa-gl-counter amzssa-tabular"></span>' +
        '  <span class="amzssa-gl-title" style="max-width:44vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"></span>' +
        '  <button type="button" class="amzssa-action-btn primary amzssa-gl-dl" style="padding:5px 12px;font-size:12px;">下载原图</button>' +
        "</div>";
      document.body.appendChild(lb);

      var imEl = lb.querySelector(".amzssa-gl-img");
      var prevB = lb.querySelector(".amzssa-gl-nav.prev");
      var nextB = lb.querySelector(".amzssa-gl-nav.next");
      var cntEl = lb.querySelector(".amzssa-gl-counter");
      var ttlEl = lb.querySelector(".amzssa-gl-title");
      var dlB = lb.querySelector(".amzssa-gl-dl");

      function renderLb() {
        var it = items[cur];
        imEl.src = it.src;
        cntEl.textContent = (cur + 1) + " / " + items.length;
        ttlEl.textContent = it.title;
        prevB.disabled = cur <= 0;
        nextB.disabled = cur >= items.length - 1;
        prevB.style.display = items.length > 1 ? "inline-flex" : "none";
        nextB.style.display = items.length > 1 ? "inline-flex" : "none";
      }
      function closeLb() {
        window.removeEventListener("keydown", onKeyLb);
        lb.remove();
      }
      function onKeyLb(ke) {
        if (ke.key === "Escape") { ke.preventDefault(); closeLb(); }
        else if (ke.key === "ArrowLeft" && cur > 0) { ke.preventDefault(); cur--; renderLb(); }
        else if (ke.key === "ArrowRight" && cur < items.length - 1) { ke.preventDefault(); cur++; renderLb(); }
      }

      prevB.addEventListener("click", function (e2) { e2.stopPropagation(); if (cur > 0) { cur--; renderLb(); } });
      nextB.addEventListener("click", function (e2) { e2.stopPropagation(); if (cur < items.length - 1) { cur++; renderLb(); } });
      lb.querySelector(".amzssa-gl-close").addEventListener("click", closeLb);
      dlB.addEventListener("click", function (e2) {
        e2.stopPropagation();
        triggerDataUrlDownload(items[cur].src, "卖家互助团套图_" + (cur + 1) + ".png");
      });
      lb.addEventListener("click", function (e2) { if (e2.target === lb) closeLb(); });
      window.addEventListener("keydown", onKeyLb);
      renderLb();
    });

    // Global Ctrl+V zero-download paste for /image, /video, and active /canvas/:id
    window.addEventListener("paste", async function (e) {
      if (document.getElementById("amzssa-active-modal") || document.getElementById("amzssa-fbw-modal")) return;
      if (e.target && e.target.closest && e.target.closest(".amzssa-paste-bar")) return;
      var path = (window.location && window.location.pathname) || "/";

      // v5.32 ISSUE-REF: /image and /video workbenches (supports LAN HTTP Ctrl+V anywhere!)
      if (path === "/image" || path === "/video") {
        var cd = e.clipboardData;
        if (!cd) return;
        var hasBinaryImg =
          Array.from(cd.items || []).some(function (it) { return it && it.type && it.type.indexOf("image/") === 0; }) ||
          Array.from(cd.files || []).some(function (f) { return f && f.type && f.type.indexOf("image/") === 0; });
        if (!hasBinaryImg && isTextEditingElement(e.target)) return;
        try {
          var wbRes = await extractImageFromClipboardData(cd);
          if (wbRes && wbRes.dataUrl) {
            e.preventDefault();
            await addPastedImageToWorkbench(wbRes.dataUrl, wbRes.sourceName);
          }
        } catch (err) {
          showToast("粘贴图片失败：" + (err && err.message ? err.message : String(err)), 4500);
        }
        return;
      }

      if (isTextEditingElement(e.target)) return;
      if (!/^\/canvas\/[^/]+/.test(path)) return;
      var ctrl = window.__AMZSSA_ACTIVE_CANVAS__;
      if (!ctrl) return;
      var nodes = ctrl.getNodes() || [];
      var conns = ctrl.getConnections() || [];
      var incomingMap = {};
      conns.forEach(function (c) { incomingMap[c.toNodeId] = true; });
      var targetNode = nodes.find(function (n) {
        return n.id === lastActiveCanvasSourceNodeId && n.type === "image" && !incomingMap[n.id];
      });
      if (!targetNode) {
        targetNode = nodes.find(function (n) {
          return n.type === "image" && !incomingMap[n.id] && !(n.metadata && n.metadata.content);
        });
      }
      if (!targetNode) return;
      try {
        var res = await extractImageFromClipboardData(e.clipboardData);
        if (res && res.dataUrl) {
          e.preventDefault();
          var f = dataUrlToFile(res.dataUrl, "amzssa-canvas-paste");
          if (f) uploadFileIntoCanvasNode(targetNode.id, f);
        }
      } catch (err) {
        showToast("粘贴图片失败：" + (err && err.message ? err.message : String(err)), 4500);
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
