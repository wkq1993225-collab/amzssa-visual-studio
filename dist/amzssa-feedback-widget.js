/**
 * 卖家互助团全岗位 AI 系统 · 五线通用一键反馈挂件 SDK (v5.8)
 *
 * 任意业务线网页（01 视觉工作台 :3000 / 02 运营底座 :8800 / 03 独立站 / 04 控制中台 / 05 社媒矩阵）
 * 只需插入一行：
 *   <script defer src="http://127.0.0.1:3000/amzssa-feedback-widget.js" data-line="02"></script>
 * 即可立即获得右下角「💬 提问题 / 要新功能」悬浮按钮、Ctrl+V 贴图直提与 AI 修复上线主动弹窗提醒！
 */
(function () {
  if (typeof window === "undefined" || window.__AMZSSA_FEEDBACK_WIDGET_LOADED__) return;
  window.__AMZSSA_FEEDBACK_WIDGET_LOADED__ = true;

  var scriptEl = document.currentScript;
  var defaultLine = (scriptEl && scriptEl.getAttribute("data-line")) || "01";
  var noFab = Boolean(scriptEl && scriptEl.getAttribute("data-no-fab") === "1");
  var hostAttr = (scriptEl && scriptEl.getAttribute("data-host")) || "";
  var LAN_TOKEN = "amzssa-studio-local";
  var REPORTERS = ["运营同事A", "运营同事B", "美工同事C", "运营同事D", "设计同事E", "视觉设计师F"];
  var REPORTER_ROLES = { "视觉设计师F": "美工" };
  var CATEGORIES = ["🐛 报错/功能用不了", "🎨 出图/效果不好", "💡 想要加新功能/模板", "🐢 速度慢/卡住", "❓ 操作疑问"];

  function resolveHubBase() {
    if (hostAttr) return hostAttr.replace(/\/+$/, "");
    if (scriptEl && scriptEl.src) {
      try {
        return new URL(scriptEl.src).origin;
      } catch {}
    }
    if (window.location && window.location.port === "3000") {
      return window.location.origin;
    }
    return "http://127.0.0.1:3000";
  }

  var HUB_BASE = resolveHubBase();
  var lastCapturedError = "";

  window.addEventListener("error", function (ev) {
    if (ev && ev.message) lastCapturedError = String(ev.message).slice(0, 300);
  });
  window.addEventListener("unhandledrejection", function (ev) {
    if (ev && ev.reason) lastCapturedError = String(ev.reason.message || ev.reason).slice(0, 300);
  });

  function injectStyles() {
    if (document.getElementById("amzssa-fbw-style")) return;
    var style = document.createElement("style");
    style.id = "amzssa-fbw-style";
    style.textContent =
      "#amzssa-fbw-fab{position:fixed;right:18px;bottom:18px;z-index:2100;padding:10px 16px;border-radius:999px;border:1px solid rgba(255,255,255,.16);background:#9a3412;color:#ffffff;font-size:13px;font-weight:700;cursor:pointer;box-shadow:0 1px 2px -1px rgba(0,0,0,.18),0 2px 4px -2px rgba(0,0,0,.14),0 4px 8px -3px rgba(0,0,0,.12),0 8px 16px -6px rgba(0,0,0,.12),0 16px 32px -12px rgba(0,0,0,.14),0 24px 48px -18px rgba(0,0,0,.16);font-family:'PingFang SC','Noto Sans SC','HarmonyOS Sans SC','Microsoft YaHei UI',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;transition:background-color .16s ease,transform .16s cubic-bezier(.22,1,.36,1);}" +
      "#amzssa-fbw-fab:hover{background:#7c2d12;transform:translateY(-1px);}" +
      ".amzssa-fbw-mask{position:fixed;inset:0;z-index:2600;background:rgba(11,12,14,.68);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;font-family:'PingFang SC','Noto Sans SC','HarmonyOS Sans SC','Microsoft YaHei UI',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;}" +
      ".amzssa-fbw-card{width:min(580px,95vw);max-height:90vh;overflow-y:auto;border-radius:20px;background:#111317;color:#f5f5f4;border:1px solid rgba(255,255,255,.12);box-shadow:0 1px 2px -1px rgba(0,0,0,.32),0 2px 4px -2px rgba(0,0,0,.28),0 4px 8px -3px rgba(0,0,0,.26),0 8px 16px -6px rgba(0,0,0,.28),0 16px 32px -12px rgba(0,0,0,.32),0 28px 56px -20px rgba(0,0,0,.42);padding:20px 22px;}" +
      ".amzssa-fbw-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding-bottom:12px;margin-bottom:12px;border-bottom:1px solid rgba(255,255,255,.1);}" +
      ".amzssa-fbw-title{font-size:15px;font-weight:700;}" +
      ".amzssa-fbw-close{border:none;background:transparent;color:#a8a29e;font-size:20px;cursor:pointer;}" +
      ".amzssa-fbw-lbl{display:block;font-size:12px;font-weight:600;color:#d6d3d1;margin:10px 0 6px;}" +
      ".amzssa-fbw-chips{display:flex;flex-wrap:wrap;gap:6px;}" +
      ".amzssa-fbw-chip{padding:5px 10px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:#181b21;color:#e7e5e4;font-size:12px;font-weight:600;cursor:pointer;}" +
      ".amzssa-fbw-chip.active{background:#9a3412;border-color:#9a3412;color:#ffffff;}" +
      ".amzssa-fbw-in,.amzssa-fbw-sel,.amzssa-fbw-ta{width:100%;box-sizing:border-box;border-radius:10px;border:1px solid rgba(168,162,158,.32);background:#181b21;color:#f5f5f4;padding:8px 11px;font-size:13px;outline:none;font-family:inherit;}" +
      ".amzssa-fbw-ta{min-height:86px;resize:vertical;}" +
      ".amzssa-fbw-drop{border:1.5px dashed rgba(245,158,11,.55);border-radius:10px;padding:11px;text-align:center;font-size:12px;cursor:pointer;background:rgba(245,158,11,.06);}" +
      ".amzssa-fbw-shots{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;}" +
      ".amzssa-fbw-shot{position:relative;width:64px;height:64px;border-radius:8px;overflow:hidden;border:1px solid rgba(255,255,255,.15);}" +
      ".amzssa-fbw-shot img{width:100%;height:100%;object-fit:cover;}" +
      ".amzssa-fbw-shot button{position:absolute;top:2px;right:2px;width:20px;height:20px;border-radius:50%;border:none;background:rgba(11,12,14,.82);color:#fff;font-size:12px;line-height:1;cursor:pointer;}" +
      ".amzssa-fbw-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-top:14px;}" +
      ".amzssa-fbw-btn{padding:10px 16px;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:#20242c;color:#f5f5f4;font-size:12.5px;font-weight:700;cursor:pointer;text-decoration:none;}" +
      ".amzssa-fbw-btn.primary{background:#9a3412;border-color:#9a3412;color:#ffffff;}" +
      ".amzssa-fbw-btn.primary:hover{background:#7c2d12;border-color:#7c2d12;}" +
      ".amzssa-fbw-toast{position:fixed;top:66px;right:18px;z-index:2800;padding:11px 16px;border-radius:12px;background:#14532d;color:#dcfce7;border:1px solid rgba(34,197,94,.55);box-shadow:0 1px 2px -1px rgba(0,0,0,.22),0 4px 8px -3px rgba(0,0,0,.18),0 16px 32px -12px rgba(0,0,0,.26);font-size:13px;max-width:440px;font-family:'PingFang SC','Noto Sans SC','HarmonyOS Sans SC','Microsoft YaHei UI',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;}";
    document.head.appendChild(style);
  }

  function showBanner(msg, ms) {
    var old = document.querySelector(".amzssa-fbw-toast");
    if (old) old.remove();
    var el = document.createElement("div");
    el.className = "amzssa-fbw-toast";
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.remove(); }, ms || 5200);
  }

  function fileToDataUrl(f) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () { resolve(String(r.result || "")); };
      r.onerror = function () { reject(new Error("读取图片失败")); };
      r.readAsDataURL(f);
    });
  }

  function trackMyTicket(id) {
    try {
      var arr = JSON.parse(localStorage.getItem("amzssa-fb:my_tickets") || "[]");
      if (arr.indexOf(id) < 0) arr.unshift(id);
      localStorage.setItem("amzssa-fb:my_tickets", JSON.stringify(arr.slice(0, 20)));
    } catch {}
  }

  function openFeedbackModal(opts) {
    injectStyles();
    var old = document.getElementById("amzssa-fbw-modal");
    if (old) old.remove();

    var useLine = (opts && opts.line) || defaultLine || "01";
    var useErr = (opts && opts.lastError) || lastCapturedError || "";
    var reporter = localStorage.getItem("amzssa-fb:reporter") || "";
    var category = CATEGORIES[0];
    var shots = [];

    var mask = document.createElement("div");
    mask.className = "amzssa-fbw-mask";
    mask.id = "amzssa-fbw-modal";
    mask.innerHTML =
      '<div class="amzssa-fbw-card">' +
      '  <div class="amzssa-fbw-head">' +
      '    <div class="amzssa-fbw-title">💬 快速提问题 / 要新功能（直达 AI 工程师自动修复）</div>' +
      '    <button type="button" class="amzssa-fbw-close" id="amzssa-fbw-x">×</button>' +
      "  </div>" +
      '  <div style="font-size:12px;color:#a8a29e;line-height:1.55;">不用截图发微信找老板中转！在这里粘贴截图写一句话，AI 会自动接单定位代码并修复上线。</div>' +
      '  <label class="amzssa-fbw-lbl">我是谁（点一下记住）</label>' +
      '  <div class="amzssa-fbw-chips" id="amzssa-fbw-reps"></div>' +
      '  <input class="amzssa-fbw-in" id="amzssa-fbw-rep-in" style="margin-top:6px;" placeholder="或者输入你的名字..." />' +
      '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">' +
      '    <div><label class="amzssa-fbw-lbl">所属业务线</label>' +
      '      <select class="amzssa-fbw-sel" id="amzssa-fbw-line">' +
      '        <option value="01"' + (useLine === "01" ? " selected" : "") + '>01 · 美工与视觉工作台</option>' +
      '        <option value="02"' + (useLine === "02" ? " selected" : "") + '>02 · 运营 Skill 底座</option>' +
      '        <option value="03"' + (useLine === "03" ? " selected" : "") + '>03 · 独立站与 GEO</option>' +
      '        <option value="04"' + (useLine === "04" ? " selected" : "") + '>04 · 80% 自动化中台</option>' +
      '        <option value="05"' + (useLine === "05" ? " selected" : "") + '>05 · 社媒短视频矩阵</option>' +
      '        <option value="00"' + (useLine === "00" ? " selected" : "") + '>00 · 全局/跨线建议</option>' +
      "      </select></div>" +
      '    <div><label class="amzssa-fbw-lbl">紧急程度</label>' +
      '      <select class="amzssa-fbw-sel" id="amzssa-fbw-prio">' +
      '        <option value="🔥 急用（正在卡干活）">🔥 急用（正在卡干活）</option>' +
      '        <option value="📌 常规优化">📌 常规优化</option>' +
      "      </select></div>" +
      "  </div>" +
      '  <label class="amzssa-fbw-lbl">问题类型</label>' +
      '  <div class="amzssa-fbw-chips" id="amzssa-fbw-cats"></div>' +
      '  <label class="amzssa-fbw-lbl">一句话说明情况</label>' +
      '  <textarea class="amzssa-fbw-ta" id="amzssa-fbw-desc" placeholder="比如：点击生成按钮一直转圈失败 / 想在这里增加一个批量导出按钮..."></textarea>' +
      (useErr ? '<div style="font-size:11.5px;color:#fca5a5;margin-top:5px;">已自动附带当前页面报错：' + useErr.replace(/</g, "&lt;") + "</div>" : "") +
      '  <label class="amzssa-fbw-lbl">粘贴或上传报错截图（最多 4 张，直接按 Ctrl+V 即可粘贴）</label>' +
      '  <div class="amzssa-fbw-drop" id="amzssa-fbw-drop">📸 点击选图 / 拖拽截图 / 直接按 <b>Ctrl + V</b> 粘贴截图<input type="file" id="amzssa-fbw-file" accept="image/*" multiple style="display:none" /></div>' +
      '  <div class="amzssa-fbw-shots" id="amzssa-fbw-shots"></div>' +
      '  <div class="amzssa-fbw-row">' +
      '    <a class="amzssa-fbw-btn" id="amzssa-fbw-my-link" href="' + HUB_BASE + '/feedback?line=' + encodeURIComponent(useLine) + (reporter ? '&reporter=' + encodeURIComponent(reporter) : '') + '" target="_blank" rel="noopener">📋 查看我的工单进度</a>' +
      '    <button type="button" class="amzssa-fbw-btn primary" id="amzssa-fbw-send">🚀 提交并自动派给 AI 修复</button>' +
      "  </div>" +
      "</div>";
    document.body.appendChild(mask);

    var repIn = mask.querySelector("#amzssa-fbw-rep-in");
    var myLink = mask.querySelector("#amzssa-fbw-my-link");
    var lineSel = mask.querySelector("#amzssa-fbw-line");
    function syncMyLink() {
      if (!myLink) return;
      var ln = (lineSel && lineSel.value) || useLine || "01";
      var rp = (reporter || (repIn && repIn.value.trim()) || "").trim();
      myLink.href = HUB_BASE + "/feedback?line=" + encodeURIComponent(ln) + (rp ? "&reporter=" + encodeURIComponent(rp) : "");
    }
    if (lineSel) lineSel.onchange = syncMyLink;

    function renderReps() {
      var box = mask.querySelector("#amzssa-fbw-reps");
      box.innerHTML = "";
      REPORTERS.forEach(function (n) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "amzssa-fbw-chip" + (reporter === n ? " active" : "");
        b.textContent = REPORTER_ROLES[n] ? (n + " · " + REPORTER_ROLES[n]) : n;
        b.onclick = function () {
          reporter = n;
          localStorage.setItem("amzssa-fb:reporter", n);
          repIn.value = "";
          renderReps();
          syncMyLink();
        };
        box.appendChild(b);
      });
      if (reporter && REPORTERS.indexOf(reporter) < 0) repIn.value = reporter;
      syncMyLink();
    }
    repIn.oninput = function () {
      var v = repIn.value.trim();
      if (v) {
        reporter = v;
        localStorage.setItem("amzssa-fb:reporter", v);
        mask.querySelectorAll("#amzssa-fbw-reps .amzssa-fbw-chip").forEach(function (c) { c.classList.remove("active"); });
      }
      syncMyLink();
    };

    function renderCats() {
      var box = mask.querySelector("#amzssa-fbw-cats");
      box.innerHTML = "";
      CATEGORIES.forEach(function (c) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "amzssa-fbw-chip" + (category === c ? " active" : "");
        b.textContent = c;
        b.onclick = function () { category = c; renderCats(); };
        box.appendChild(b);
      });
    }

    function renderShots() {
      var box = mask.querySelector("#amzssa-fbw-shots");
      box.innerHTML = "";
      shots.forEach(function (s, idx) {
        var d = document.createElement("div");
        d.className = "amzssa-fbw-shot";
        d.innerHTML = '<img src="' + s + '" /><button type="button">×</button>';
        d.querySelector("button").onclick = function () { shots.splice(idx, 1); renderShots(); };
        box.appendChild(d);
      });
    }

    async function addFiles(list) {
      var arr = Array.from(list || []);
      for (var i = 0; i < arr.length; i++) {
        if (shots.length >= 4) break;
        if (!arr[i].type || arr[i].type.indexOf("image/") !== 0) continue;
        shots.push(await fileToDataUrl(arr[i]));
      }
      renderShots();
    }

    var drop = mask.querySelector("#amzssa-fbw-drop");
    var fileIn = mask.querySelector("#amzssa-fbw-file");
    drop.onclick = function () { fileIn.click(); };
    drop.ondragover = function (e) { e.preventDefault(); };
    drop.ondrop = function (e) { e.preventDefault(); addFiles(e.dataTransfer && e.dataTransfer.files); };
    fileIn.onchange = function (e) { addFiles(e.target.files); fileIn.value = ""; };

    function onPaste(e) {
      if (!document.getElementById("amzssa-fbw-modal")) {
        window.removeEventListener("paste", onPaste);
        return;
      }
      var items = (e.clipboardData && e.clipboardData.items) || [];
      var fs = [];
      for (var i = 0; i < items.length; i++) {
        if (items[i].type && items[i].type.indexOf("image/") === 0) {
          var f = items[i].getAsFile();
          if (f) fs.push(f);
        }
      }
      if (fs.length) { e.preventDefault(); addFiles(fs); }
    }
    window.addEventListener("paste", onPaste);

    function close() {
      window.removeEventListener("paste", onPaste);
      mask.remove();
    }
    mask.querySelector("#amzssa-fbw-x").onclick = close;
    mask.onclick = function (e) { if (e.target === mask) close(); };

    mask.querySelector("#amzssa-fbw-send").onclick = async function () {
      var btn = this;
      var desc = (mask.querySelector("#amzssa-fbw-desc").value || "").trim();
      var rep = reporter || repIn.value.trim();
      if (!rep) { showBanner("⚠️ 请先选一下或输入你的名字"); return; }
      if (!desc) { showBanner("⚠️ 请先用一句话写清楚遇到的问题或需求"); return; }
      btn.disabled = true;
      btn.textContent = "提交并唤醒 AI 中...";
      try {
        var r = await fetch(HUB_BASE + "/api/amzssa/feedback/tickets", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + LAN_TOKEN },
          body: JSON.stringify({
            reporter: rep,
            line: mask.querySelector("#amzssa-fbw-line").value,
            category: category,
            priority: mask.querySelector("#amzssa-fbw-prio").value,
            description: desc,
            screenshots: shots,
            pageContext: {
              url: window.location.href,
              route: window.location.pathname,
              lastError: useErr,
            },
          }),
        });
        var data = await r.json();
        if (!r.ok || !data.ok) throw new Error((data && data.error) || "HTTP " + r.status);
        if (data.ticket && data.ticket.id) trackMyTicket(data.ticket.id);
        close();
        showBanner("✅ " + (data.message || "已提交并派给 AI 工程师！修好后页面会自动提醒你。"), 6000);
      } catch (err) {
        showBanner("提交失败：" + (err && err.message ? err.message : String(err)), 5000);
      } finally {
        btn.disabled = false;
        btn.textContent = "🚀 提交并自动派给 AI 修复";
      }
    };

    renderReps();
    renderCats();
  }

  async function pollResolvedNotifications() {
    var tracked = [];
    try { tracked = JSON.parse(localStorage.getItem("amzssa-fb:my_tickets") || "[]"); } catch {}
    if (!tracked.length) return;
    var seen = {};
    try { seen = JSON.parse(localStorage.getItem("amzssa-fb:notified_resolved") || "{}"); } catch {}
    var rep = "";
    try { rep = (localStorage.getItem("amzssa-fb:reporter") || "").trim(); } catch {}
    try {
      var qs = "?scope=mine&ids=" + encodeURIComponent(tracked.join(",")) + (rep ? "&reporter=" + encodeURIComponent(rep) : "");
      var r = await fetch(HUB_BASE + "/api/amzssa/feedback/tickets" + qs, {
        headers: { Authorization: "Bearer " + LAN_TOKEN },
      });
      if (!r.ok) return;
      var d = await r.json();
      var list = (d && d.tickets) || [];
      for (var i = 0; i < list.length; i++) {
        var t = list[i];
        if (tracked.indexOf(t.id) >= 0 && t.status === "resolved" && !seen[t.id]) {
          seen[t.id] = true;
          localStorage.setItem("amzssa-fb:notified_resolved", JSON.stringify(seen));
          showBanner("🎉 你提交的工单 " + t.id + " 已由 AI 修复上线！按 Ctrl+F5 刷新即可体验：" + (t.resolution || ""), 9000);
          break;
        }
      }
    } catch {}
  }

  window.AMZSSAFeedback = {
    open: openFeedbackModal,
    hubUrl: HUB_BASE + "/feedback",
  };

  function boot() {
    injectStyles();
    if (!noFab && !document.getElementById("amzssa-fbw-fab")) {
      var fab = document.createElement("button");
      fab.id = "amzssa-fbw-fab";
      fab.type = "button";
      fab.textContent = "💬 提问题 / 要新功能";
      fab.onclick = function () { openFeedbackModal({ line: defaultLine, lastError: lastCapturedError }); };
      document.body.appendChild(fab);
    }
    setInterval(pollResolvedNotifications, 15000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
