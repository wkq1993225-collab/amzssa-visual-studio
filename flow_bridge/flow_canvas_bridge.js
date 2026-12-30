#!/usr/bin/env node
"use strict";

/**
 * 卖家互助团（AMZSSA）Google Flow -> 无限画布（Infinite Canvas）共享积分桥接网关
 *
 * 核心职责：
 * 1. 自动托管本机 ./flow-mcp（端口 8787），强制将 Chrome 配置与成片目录隔离到 E 盘；
 * 2. 提供完整 CORS 跨域头与团队共享口令鉴权，解决无限画布（localhost:3000 或局域网同事电脑）直连 flow-mcp 被拦截问题；
 * 3. 将无限画布的首尾帧/多参考图 dataURL 上传到 flow-mcp，按安全积分上限排队提交，并代理返回高清 MP4/图片流。
 */

const http = require("node:http");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn, execFile } = require("node:child_process");

const CONFIG_PATH = path.join(__dirname, "bridge.config.json");
const cfg = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));

const BRIDGE_HOST = process.env.FLOW_BRIDGE_HOST || cfg.bridgeHost || "0.0.0.0";
const BRIDGE_PORT = Number(process.env.FLOW_BRIDGE_PORT || cfg.bridgePort || 8788);
const TEAM_API_KEY = String(process.env.FLOW_BRIDGE_KEY || cfg.teamApiKey || "").trim();
const MAX_CREDITS_CAP = Number(process.env.FLOW_BRIDGE_MAX_CREDITS || cfg.maxCreditsPerJob || 120);
const FFMPEG_BIN =
  process.env.FLOW_MCP_FFMPEG ||
  process.env.FFMPEG_BIN ||
  (fs.existsSync("C:\\ffmpeg-8.1.2-essentials_build\\bin\\ffmpeg.exe")
    ? "C:\\ffmpeg-8.1.2-essentials_build\\bin\\ffmpeg.exe"
    : "ffmpeg");
const FFPROBE_BIN =
  process.env.FLOW_MCP_FFPROBE ||
  process.env.FFPROBE_BIN ||
  (fs.existsSync("C:\\ffmpeg-8.1.2-essentials_build\\bin\\ffprobe.exe")
    ? "C:\\ffmpeg-8.1.2-essentials_build\\bin\\ffprobe.exe"
    : "ffprobe");
const DEFAULT_PROJECT = String(cfg.defaultProject || "amzssa-canvas");
const FLOW_MCP_REPO = String(process.env.FLOW_MCP_REPO || cfg.flowMcpRepo || "./flow-mcp");
const FLOW_MCP_PORT = Number(process.env.FLOW_MCP_PORT || cfg.flowMcpPort || 8787);
const FLOW_HOME_DIR = String(process.env.FLOW_MCP_HOME || cfg.flowHomeDir || "./data/flow-mcp-data");
const FLOW_OUTPUT_DIR = String(process.env.FLOW_MCP_OUTPUT || cfg.flowOutputDir || "./data/flow");
const TOKEN_CANDIDATES = [
  path.join(FLOW_HOME_DIR, "token"),
  "./data/flow-mcp-data\\token",
  "./data/flow",
  path.join(os.homedir(), ".flow-mcp", "token"),
];
const NO_AUTOSTART = process.env.FLOW_BRIDGE_NO_AUTOSTART_MCP === "1";

const MAX_JSON_BODY = 120 * 1024 * 1024; // 120 MB for multi-image base64 reference uploads

const MODEL_MAP = {
  "flow-omni-1.2-flash": {
    type: "video",
    flowModel: "Omni 1.2 Flash",
    supportsDuration: true,
    supportsResolution: true,
    defaultDownloadQuality: "original",
  },
  "flow-veo-3.1-lite": {
    type: "video",
    flowModel: "Veo 3.1 - Lite",
    supportsDuration: false,
    supportsResolution: false,
    defaultDownloadQuality: "upscaled",
  },
  "flow-veo-3.1-fast": {
    type: "video",
    flowModel: "Omni 1.2 Flash",
    supportsDuration: true,
    supportsResolution: true,
    defaultDownloadQuality: "original",
  },
  "flow-nano-banana-free": {
    type: "image",
    flowModel: undefined,
    supportsDuration: false,
    supportsResolution: false,
    maxCreditsOverride: 0,
    defaultDownloadQuality: "upscaled",
  },
  "nano-banana-3-free": {
    type: "image",
    flowModel: undefined,
    supportsDuration: false,
    supportsResolution: false,
    maxCreditsOverride: 0,
    defaultDownloadQuality: "original",
  },
};

const IMAGE_ASPECTS = new Set([
  "21:9", "16:9", "4:3", "3:2", "5:4", "4:1", "8:1",
  "9:16", "3:4", "2:3", "4:5", "1:4", "1:8", "1:1",
]);

let managedFlowProc = null;
const recentSubmissions = new Map();
const compositeJobs = new Map();
const videoHistory = new Map();
const DEDUP_WINDOW_MS = 10 * 60 * 1000;
const COMPOSITE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days so multi-segment jobs never expire after 3h
const VIDEO_HISTORY_MAX = 500;
const COMPOSITE_STORE_PATH = path.join(FLOW_HOME_DIR, "composite-jobs.json");
const VIDEO_HISTORY_STORE_PATH = path.join(FLOW_HOME_DIR, "video-history.json");

function cleanDisplayPrompt(raw) {
  let s = String(raw || "").trim();
  if (!s) return "";
  s = s.replace(/^NO SUBTITLES,?\s*NO CAPTIONS,?\s*NO TEXT OF ANY KIND ON SCREEN\.?\s*/i, "");
  s = s.replace(/^\[Continuous Shot Part \d+ of \d+[^\]]*\]:?\s*/i, "");
  s = s.replace(/\s*Dual-frame Start-to-End[\s\S]*$/i, "");
  s = s.replace(/\s*Character\s*&\s*wardrobe continuity lock:[\s\S]*$/i, "");
  s = s.replace(/\s*Continuous steady camera progression[\s\S]*$/i, "");
  s = s.replace(/\s*\[PHYSICAL SCALE LOCK[^\]]*\][\s\S]*$/i, "");
  s = s.replace(/\s+/g, " ").trim();
  return s;
}

function loadCompositeJobs() {
  try {
    if (!fs.existsSync(COMPOSITE_STORE_PATH)) return;
    const raw = JSON.parse(fs.readFileSync(COMPOSITE_STORE_PATH, "utf8"));
    const nowTs = Date.now();
    for (const item of Array.isArray(raw) ? raw : []) {
      if (!item || !item.id || !Array.isArray(item.subJobIds)) continue;
      if (nowTs - (Number(item.createdAt) || 0) > COMPOSITE_TTL_MS) continue;
      if (item.stitchStatus === "stitching") item.stitchStatus = "pending";
      compositeJobs.set(item.id, item);
    }
  } catch {}
}

function saveCompositeJobs() {
  try {
    fs.mkdirSync(FLOW_HOME_DIR, { recursive: true });
    const nowTs = Date.now();
    const list = [];
    for (const [cid, c] of compositeJobs.entries()) {
      if (!c || nowTs - (Number(c.createdAt) || 0) > COMPOSITE_TTL_MS) {
        compositeJobs.delete(cid);
        continue;
      }
      list.push(c);
    }
    const tmp = COMPOSITE_STORE_PATH + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(list, null, 2), "utf8");
    fs.renameSync(tmp, COMPOSITE_STORE_PATH);
  } catch {}
}

function loadVideoHistory() {
  try {
    if (!fs.existsSync(VIDEO_HISTORY_STORE_PATH)) return;
    const raw = JSON.parse(fs.readFileSync(VIDEO_HISTORY_STORE_PATH, "utf8"));
    for (const item of Array.isArray(raw) ? raw : []) {
      if (!item || !item.jobId) continue;
      videoHistory.set(item.jobId, item);
    }
  } catch {}
}

function saveVideoHistory() {
  try {
    fs.mkdirSync(FLOW_HOME_DIR, { recursive: true });
    const list = Array.from(videoHistory.values())
      .sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0))
      .slice(0, VIDEO_HISTORY_MAX);
    videoHistory.clear();
    for (const item of list) videoHistory.set(item.jobId, item);
    const tmp = VIDEO_HISTORY_STORE_PATH + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(list, null, 2), "utf8");
    fs.renameSync(tmp, VIDEO_HISTORY_STORE_PATH);
  } catch {}
}

function upsertVideoHistory(patch) {
  if (!patch || !patch.jobId) return null;
  const prev = videoHistory.get(patch.jobId) || {};
  const promptStr = cleanDisplayPrompt(patch.prompt || prev.prompt || "");
  const merged = Object.assign({}, prev, patch, {
    prompt: promptStr || prev.prompt || "",
    promptPreview: (promptStr || prev.prompt || "").slice(0, 120),
    createdAt: Number(prev.createdAt) || Number(patch.createdAt) || Date.now(),
    updatedAt: Date.now(),
  });
  videoHistory.set(patch.jobId, merged);
  saveVideoHistory();
  return merged;
}

function reconcileVideoHistoryFromMcpJobs(mcpJobs) {
  if (!Array.isArray(mcpJobs) || !mcpJobs.length) return false;
  let changed = false;
  const subToComp = new Map();
  for (const c of compositeJobs.values()) {
    if (c && Array.isArray(c.subJobIds)) {
      c.subJobIds.forEach((sid, idx) => subToComp.set(sid, { comp: c, idx }));
    }
  }
  for (const j of mcpJobs) {
    if (!j || !j.id) continue;
    const prev = videoHistory.get(j.id) || {};
    const files = Array.isArray(j.files) && j.files.length ? j.files : prev.files || [];
    const primaryFile = files[0] || prev.primaryFile || "";
    const promptStr = prev.prompt || cleanDisplayPrompt(j.prompt || "");
    const status = String(j.status || prev.status || "queued");
    const subInfo = subToComp.get(j.id);
    const next = Object.assign({}, prev, {
      jobId: j.id,
      isComposite: false,
      subJobIds: [],
      createdAt: Number(prev.createdAt) || Date.now(),
      updatedAt: Date.now(),
      model: prev.model || "flow-omni-1.2-flash",
      aspectRatio: prev.aspectRatio || (subInfo ? subInfo.comp.aspectRatio : ""),
      duration: prev.duration || (subInfo ? Number((subInfo.comp.segDurs || [])[subInfo.idx]) || 15 : 0),
      segments: 1,
      credits: j.credits ?? prev.credits ?? null,
      prompt: promptStr,
      promptPreview: promptStr.slice(0, 120),
      status,
      primaryFile,
      files,
      error: j.error ? cleanFlowError(j.error) : prev.error || "",
    });
    if (subInfo) {
      next.parentChainId = subInfo.comp.id;
      next.segmentIndex = subInfo.idx + 1;
      next.segmentTotal = subInfo.comp.subJobIds.length;
    }
    if (
      prev.status !== next.status ||
      prev.primaryFile !== next.primaryFile ||
      (!prev.prompt && next.prompt) ||
      prev.parentChainId !== next.parentChainId
    ) {
      videoHistory.set(j.id, next);
      changed = true;
    }
  }
  for (const c of compositeJobs.values()) {
    if (!c || !c.id) continue;
    const prev = videoHistory.get(c.id) || {};
    const firstSub = videoHistory.get((c.subJobIds || [])[0]);
    const promptStr = prev.prompt || (firstSub && firstSub.prompt) || "";
    const sf = c.stitchedFile || prev.primaryFile || "";
    const subFiles = (c.subJobIds || [])
      .map((sid) => {
        const h = videoHistory.get(sid);
        return h && h.primaryFile ? h.primaryFile : "";
      })
      .filter(Boolean);
    const status =
      c.stitchStatus === "done" && sf
        ? "done"
        : c.stitchStatus === "failed"
          ? "failed"
          : "running";
    const next = Object.assign({}, prev, {
      jobId: c.id,
      isComposite: true,
      subJobIds: c.subJobIds || [],
      createdAt: Number(c.createdAt) || Number(prev.createdAt) || Date.now(),
      updatedAt: Date.now(),
      model: prev.model || "flow-omni-1.2-flash",
      aspectRatio: c.aspectRatio || prev.aspectRatio || "9:16",
      duration: Number(c.totalDuration) || Number(prev.duration) || 30,
      segments: (c.subJobIds || []).length,
      prompt: promptStr,
      promptPreview: promptStr.slice(0, 120),
      status,
      primaryFile: sf,
      files: sf ? [sf, ...subFiles] : subFiles,
      subFiles,
      error: c.stitchError || prev.error || "",
    });
    if (
      prev.status !== next.status ||
      prev.primaryFile !== next.primaryFile ||
      (!prev.prompt && next.prompt) ||
      (prev.subFiles || []).length !== subFiles.length
    ) {
      videoHistory.set(c.id, next);
      changed = true;
    }
  }
  if (changed) saveVideoHistory();
  return changed;
}

loadCompositeJobs();
loadVideoHistory();

function cleanFlowError(msg) {
  const raw = String(msg || "").replace(/\x1b\[[0-9;]*m/g, "").trim();
  if (!raw) return "";
  const quoteMatch = raw.match(/Flow quotes\s+(\d+)\s+credits\s+for this scene,\s*above\s+max_credits=(\d+)/i);
  if (quoteMatch) {
    return `当前单段视频预估消耗 ${quoteMatch[1]} 积分，超出安全上限 ${quoteMatch[2]} 积分（未扣费）`;
  }
  if (/Call log:/i.test(raw)) {
    const firstLine = raw.split(/\r?\n/)[0].trim();
    if (/Settings trigger|Asset list|filechooser|Upload media|Remove command/i.test(raw)) {
      return `${firstLine}（Flow 网页控件瞬时繁忙，已自动重试仍未响应，请稍等 10 秒再点一次生成）`;
    }
    return firstLine;
  }
  return raw;
}

function execFileAsync(bin, args, timeoutMs = 120000) {
  return new Promise((resolve, reject) => {
    execFile(bin, args, { timeout: timeoutMs, maxBuffer: 16 * 1024 * 1024, windowsHide: true }, (err, stdout, stderr) => {
      if (err) {
        reject(new Error(`${path.basename(bin)} failed: ${stderr || err.message}`));
        return;
      }
      resolve({ stdout: String(stdout || ""), stderr: String(stderr || "") });
    });
  });
}

function splitDurationSegments(totalSec, maxSegSec = 15) {
  const cap = Math.max(3, Math.min(15, Number(maxSegSec) || 15));
  const clamped = Math.max(3, Math.min(60, Math.round(Number(totalSec) || 8)));
  if (clamped <= cap) return [clamped];
  const count = Math.ceil(clamped / cap);
  const base = Math.floor(clamped / count);
  const rem = clamped % count;
  const out = [];
  for (let i = 0; i < count; i++) {
    out.push(Math.max(3, Math.min(cap, base + (i < rem ? 1 : 0))));
  }
  return out;
}

function buildChainedSegmentPrompt(basePrompt, idx, total, hasDualEndFrame) {
  let clean = String(basePrompt || "").trim();
  if (total <= 1) return clean;
  clean = clean
    .replace(/\b(?:[3-9]|1[0-5])-?second(?:s)?\b/gi, "continuous")
    .replace(/\b0\.0s\s*(?:to|-|–)\s*(?:[3-9]|1[0-5])\.0s\b/gi, "from 0.0s through the final frame");
  let prefix = "";
  let suffix = "";
  if (idx === 0) {
    prefix = `[Continuous Shot Part 1 of ${total} — Smooth Opening & Initial Progression]: `;
    if (hasDualEndFrame) {
      suffix = " Begin naturally from the exact opening frame and progress smoothly partway without prematurely finishing the final end state.";
    }
  } else if (idx < total - 1) {
    prefix = `[Continuous Shot Part ${idx + 1} of ${total} — Seamless Mid-Shot Continuation]: Continue seamlessly as one uninterrupted shot from the exact opening frame with identical lighting, camera feel, and product geometry. `;
  } else {
    prefix = `[Continuous Shot Part ${total} of ${total} — Seamless Final Progression]: Continue seamlessly from the exact opening frame${hasDualEndFrame ? " and smoothly complete the transformation into the exact final target frame. " : " with steady natural motion through the final frame. "}`;
  }
  const merged = (prefix + clean + suffix).replace(/\s{2,}/g, " ").trim();
  return merged.length > 1400 ? merged.slice(0, 1400).trim() : merged;
}

function buildVideoScenes({ spec, finalPrompt, normAspect, segDurs, normMode, uploadedPaths, maxCreditsFinal, downloadQuality, quality, resolution }) {
  const total = segDurs.length;
  const hasDualEndFrame = total >= 2 && normMode !== "reference" && uploadedPaths.length === 2;
  return segDurs.map((segSec, idx) => {
    const sc = {
      prompt: buildChainedSegmentPrompt(finalPrompt, idx, total, hasDualEndFrame),
      type: "video",
      max_credits: maxCreditsFinal,
      download_quality: downloadQuality,
      retries: 2,
      aspect_ratio: normAspect,
    };
    if (spec.flowModel) sc.model = spec.flowModel;
    if (spec.supportsDuration) sc.duration = segSec;
    if (spec.supportsResolution) sc.resolution = normalizeResolution(quality, resolution);

    if (total === 1) {
      if (uploadedPaths.length > 0) {
        if (normMode !== "reference" && uploadedPaths.length <= 2) {
          sc.first_frame = uploadedPaths[0];
          if (uploadedPaths.length === 2) sc.last_frame = uploadedPaths[1];
        } else {
          sc.reference_images = uploadedPaths.slice(0, 3);
        }
      }
    } else if (idx === 0) {
      if (uploadedPaths.length > 0) {
        if (normMode !== "reference" && uploadedPaths.length <= 2) {
          sc.first_frame = uploadedPaths[0];
        } else {
          sc.reference_images = uploadedPaths.slice(0, 3);
        }
      }
    } else {
      sc.chain_previous = true;
      if (idx === total - 1 && hasDualEndFrame) {
        sc.last_frame = uploadedPaths[1];
      }
    }
    return sc;
  });
}

async function probeMediaClip(filePath) {
  const { stdout } = await execFileAsync(
    FFPROBE_BIN,
    ["-v", "quiet", "-print_format", "json", "-show_format", "-show_streams", filePath],
    20000
  );
  const parsed = JSON.parse(stdout || "{}");
  const streams = Array.isArray(parsed.streams) ? parsed.streams : [];
  const v = streams.find((s) => s.codec_type === "video") || {};
  const a = streams.find((s) => s.codec_type === "audio");
  const vDur = Number(v.duration || (parsed.format && parsed.format.duration) || 8);
  return {
    width: Number(v.width) || 1280,
    height: Number(v.height) || 720,
    duration: Number.isFinite(vDur) && vDur > 0.2 ? vDur : 8,
    hasAudio: Boolean(a),
  };
}

async function stitchCompositeClips(comp, clipPaths, customOutFile) {
  if (!Array.isArray(clipPaths) || clipPaths.length < 2) {
    throw new Error("自动拼接至少需要 2 段视频文件");
  }
  const metas = [];
  for (const cp of clipPaths) {
    if (!fs.existsSync(cp)) throw new Error(`待拼接分段视频不存在：${cp}`);
    metas.push(await probeMediaClip(cp));
  }
  const isPortrait = comp.aspectRatio === "9:16" || metas[0].height > metas[0].width;
  const maxLong = Math.max(...metas.map((m) => Math.max(m.width, m.height)));
  const is1080 = maxLong >= 1600;
  const outW = isPortrait ? (is1080 ? 1080 : 720) : is1080 ? 1920 : 1280;
  const outH = isPortrait ? (is1080 ? 1920 : 1280) : is1080 ? 1080 : 720;

  const outDir = customOutFile ? path.dirname(customOutFile) : path.join(FLOW_OUTPUT_DIR, comp.project || DEFAULT_PROJECT);
  fs.mkdirSync(outDir, { recursive: true });
  const outFile =
    customOutFile ||
    path.join(outDir, `stitched-${comp.totalDuration || 30}s-${(comp.subJobIds && comp.subJobIds[0]) || Date.now()}.mp4`);

  const args = ["-y"];
  for (const cp of clipPaths) {
    args.push("-i", cp);
  }

  const filterParts = [];
  const concatInputs = [];
  for (let i = 0; i < clipPaths.length; i++) {
    const m = metas[i];
    const durStr = m.duration.toFixed(3);
    filterParts.push(
      `[${i}:v]scale=${outW}:${outH}:force_original_aspect_ratio=decrease,pad=${outW}:${outH}:(ow-iw)/2:(oh-ih)/2:black,setsar=1,fps=24,format=yuv420p,setpts=PTS-STARTPTS[v${i}]`
    );
    if (m.hasAudio) {
      filterParts.push(
        `[${i}:a]atrim=0:${durStr},asetpts=PTS-STARTPTS,aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo[a${i}]`
      );
    } else {
      filterParts.push(
        `anullsrc=channel_layout=stereo:sample_rate=48000,atrim=0:${durStr},asetpts=PTS-STARTPTS[a${i}]`
      );
    }
    concatInputs.push(`[v${i}][a${i}]`);
  }
  filterParts.push(`${concatInputs.join("")}concat=n=${clipPaths.length}:v=1:a=1[outv][outa]`);

  args.push(
    "-filter_complex",
    filterParts.join(";"),
    "-map",
    "[outv]",
    "-map",
    "[outa]",
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    "18",
    "-pix_fmt",
    "yuv420p",
    "-c:a",
    "aac",
    "-b:a",
    "160k",
    "-movflags",
    "+faststart",
    outFile
  );

  await execFileAsync(FFMPEG_BIN, args, 180000);
  if (!fs.existsSync(outFile) || fs.statSync(outFile).size < 10000) {
    throw new Error("FFmpeg 自动拼接输出文件为空");
  }
  return outFile;
}

function sanitizeVideoPrompt(rawPrompt) {
  let s = String(rawPrompt || "").trim();
  if (!s) return "";
  // Extract fenced prompt block if user connected a GPT/Gemini Markdown report node directly into a Flow video node
  const fenceMatches = [...s.matchAll(/```(?:prompt|text|english|en)?\s*\r?\n([\s\S]*?)```/gi)];
  const bestFence = fenceMatches
    .map((m) => String(m[1] || "").trim())
    .find((body) => body.length >= 60);
  if (bestFence) {
    s = bestFence;
  }
  s = s.replace(/^你是卖家互助团（AMZSSA）跨境电商品牌与家居生活[\s\S]*?精准提示词。\s*/g, "");
  s = s.replace(/^【文本\d+】\s*/gm, "");
  s = s.replace(/^参考图片(?:编号)?[：:][^\n]*\s*/gm, "");
  s = s.replace(/^任务说明[：:]\s*/gm, "");
  s = s.replace(/^#{1,6}\s+.*$/gm, "");
  s = s.replace(/^\|.*\|$/gm, "");
  s = s.replace(/\s*\n+\s*/g, " ").replace(/\s{2,}/g, " ").trim();
  if (s.length > 1400) {
    const cut = s.slice(0, 1400);
    const lastPeriod = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("。"));
    s = (lastPeriod > 700 ? cut.slice(0, lastPeriod + 1) : cut).trim();
  }
  return s;
}

function computeSubmissionFingerprint(parts) {
  const h = crypto.createHash("sha256");
  for (const p of parts) {
    h.update(String(p || ""));
    h.update("\x00");
  }
  return h.digest("hex");
}

function buildFileMetaLookup() {
  const byFull = new Map();
  const byBase = new Map();
  const subToComp = new Map();
  for (const c of compositeJobs.values()) {
    if (c && Array.isArray(c.subJobIds)) {
      const ready = Boolean(c.stitchStatus === "done" && c.stitchedFile && fs.existsSync(c.stitchedFile));
      c.subJobIds.forEach((sid, idx) => {
        subToComp.set(sid, {
          chainId: c.id,
          segIdx: idx + 1,
          segTotal: c.subJobIds.length,
          totalDuration: Number(c.totalDuration) || 0,
          aspectRatio: c.aspectRatio || "",
          stitchedReady: ready,
          stitchedFileName: c.stitchedFile ? path.basename(c.stitchedFile) : "",
        });
      });
    }
  }

  for (const h of videoHistory.values()) {
    if (!h) continue;
    const primary = h.primaryFile || (Array.isArray(h.files) ? h.files[0] : "");
    if (!primary) continue;
    const subInfo = !h.isComposite ? subToComp.get(h.jobId) : null;
    const rec = {
      jobId: h.jobId,
      prompt: h.prompt || "",
      promptPreview: h.promptPreview || (h.prompt || "").slice(0, 120),
      model: h.model || "flow-omni-1.2-flash",
      duration: Number(h.duration) || (subInfo ? 15 : 0),
      aspectRatio: h.aspectRatio || (subInfo ? subInfo.aspectRatio : ""),
      credits: h.credits ?? null,
      isStitched: Boolean(h.isComposite || /^stitched-/i.test(path.basename(primary))),
      parentChainId: subInfo ? subInfo.chainId : h.parentChainId || "",
      segmentLabel: subInfo ? `${subInfo.totalDuration || 30}秒长片分段 ${subInfo.segIdx}/${subInfo.segTotal}` : "",
      parentStitchedReady: Boolean(subInfo && subInfo.stitchedReady),
      parentStitchedFileName: subInfo ? subInfo.stitchedFileName : "",
    };
    byFull.set(path.resolve(primary).toLowerCase(), rec);
    byBase.set(path.basename(primary).toLowerCase(), rec);
  }
  return { byFull, byBase };
}

function listRecentMp4Files(limit = 120) {
  const safeLimit = Math.max(12, Math.min(300, Number(limit) || 120));
  const seen = new Set();
  const found = [];
  const { byFull, byBase } = buildFileMetaLookup();

  function walk(dir, depth) {
    if (depth > 2 || !dir || !fs.existsSync(dir)) return;
    let entries = [];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const ent of entries) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        if (!ent.name.startsWith("_")) walk(full, depth + 1);
      } else if (ent.isFile() && /\.mp4$/i.test(ent.name)) {
        const key = path.resolve(full).toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        try {
          const st = fs.statSync(full);
          if (st.size > 10000) {
            const meta = byFull.get(key) || byBase.get(ent.name.toLowerCase()) || null;
            const stitchedMatch = ent.name.match(/^stitched-(\d+)s-([a-z0-9]+)/i);
            const isStitched = Boolean((meta && meta.isStitched) || stitchedMatch);
            const inferredDur = (meta && meta.duration) || (stitchedMatch ? Number(stitchedMatch[1]) : 0);
            found.push({
              fileName: ent.name,
              project: path.basename(dir),
              fullPath: full,
              bytes: st.size,
              mtimeMs: st.mtimeMs,
              mtimeIso: st.mtime.toISOString(),
              media_path: `/v1/flow/media?path=${encodeURIComponent(full)}`,
              jobId: (meta && meta.jobId) || (stitchedMatch ? `chain-${stitchedMatch[2]}` : ""),
              prompt: (meta && meta.prompt) || "",
              promptPreview: (meta && meta.promptPreview) || "",
              model: (meta && meta.model) || "flow-omni-1.2-flash",
              duration: inferredDur,
              aspectRatio: (meta && meta.aspectRatio) || "",
              isStitched,
              parentChainId: (meta && meta.parentChainId) || "",
              segmentLabel: (meta && meta.segmentLabel) || "",
              parentStitchedReady: Boolean(meta && meta.parentStitchedReady),
              parentStitchedFileName: (meta && meta.parentStitchedFileName) || "",
            });
          }
        } catch {}
      }
    }
  }

  const scanRoots = Array.from(
    new Set(
      [FLOW_OUTPUT_DIR, "./data/flow", "./data/flow"]
        .filter(Boolean)
        .map((p) => path.resolve(p))
    )
  );
  for (const root of scanRoots) walk(root, 0);
  found.sort((a, b) => b.mtimeMs - a.mtimeMs);
  return found.slice(0, safeLimit);
}

function ensureDirs() {
  fs.mkdirSync(FLOW_HOME_DIR, { recursive: true });
  fs.mkdirSync(FLOW_OUTPUT_DIR, { recursive: true });
}

function getLanIps() {
  const ips = [];
  const nets = os.networkInterfaces();
  for (const list of Object.values(nets)) {
    for (const net of list || []) {
      if (net.family === "IPv4" && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

function setCorsHeaders(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, Range");
  res.setHeader("Access-Control-Expose-Headers", "Content-Range, Content-Length, Accept-Ranges, Content-Type");
}

function sendJson(res, statusCode, payload) {
  setCorsHeaders(res);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(payload));
}

function readBodyBuffer(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error(`请求体过大（上限 ${Math.round(maxBytes / 1024 / 1024)} MB）`));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function checkAuth(req, urlObj) {
  if (!TEAM_API_KEY) return true;
  const authHeader = String(req.headers.authorization || "");
  const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const queryKey = String(urlObj.searchParams.get("key") || "").trim();
  return bearer === TEAM_API_KEY || queryKey === TEAM_API_KEY;
}

function readFlowToken() {
  for (const cand of TOKEN_CANDIDATES) {
    if (cand && fs.existsSync(cand)) {
      const tok = fs.readFileSync(cand, "utf8").trim();
      if (tok) return tok;
    }
  }
  throw new Error(
    `未找到 flow-mcp 运行令牌（已检查 ${TOKEN_CANDIDATES.join(" / ")}）。请先运行 一键启动_局域网无限画布与Flow视频总服务.bat。`
  );
}

function flowHttpRequest(method, apiPath, bodyBuffer, extraHeaders = {}, timeoutMs = 30000) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: "127.0.0.1",
        port: FLOW_MCP_PORT,
        path: apiPath,
        method,
        headers: {
          Host: `127.0.0.1:${FLOW_MCP_PORT}`,
          ...extraHeaders,
        },
        timeout: timeoutMs,
      },
      (resp) => {
        const chunks = [];
        resp.on("data", (c) => chunks.push(c));
        resp.on("end", () => {
          resolve({
            status: resp.statusCode || 500,
            headers: resp.headers,
            body: Buffer.concat(chunks),
          });
        });
      }
    );
    req.on("timeout", () => {
      req.destroy(new Error(`请求本机 flow-mcp 超时（${apiPath}）`));
    });
    req.on("error", reject);
    if (bodyBuffer && bodyBuffer.length > 0) {
      req.write(bodyBuffer);
    }
    req.end();
  });
}

async function isFlowMcpAlive() {
  try {
    const r = await flowHttpRequest("GET", "/api/health", null, {}, 2500);
    if (r.status !== 200) return false;
    const data = JSON.parse(r.body.toString("utf8"));
    return data && data.name === "flow-mcp";
  } catch {
    return false;
  }
}

async function ensureFlowMcpRunning() {
  if (await isFlowMcpAlive()) return true;
  if (NO_AUTOSTART) return false;

  const studioJs = path.join(FLOW_MCP_REPO, "dist", "studio.js");
  if (!fs.existsSync(studioJs)) {
    throw new Error(`未找到 flow-mcp 编译文件：${studioJs}`);
  }

  ensureDirs();
  console.log(`[flow-bridge] 正在拉起本机 flow-mcp 服务 (port ${FLOW_MCP_PORT})...`);
  managedFlowProc = spawn(process.execPath, [studioJs], {
    cwd: FLOW_MCP_REPO,
    env: {
      ...process.env,
      FLOW_MCP_PORT: String(FLOW_MCP_PORT),
      FLOW_MCP_CDP_PORT: process.env.FLOW_MCP_CDP_PORT || "9334",
      FLOW_MCP_HOME: FLOW_HOME_DIR,
      FLOW_MCP_OUTPUT: FLOW_OUTPUT_DIR,
      FLOW_MCP_NO_OPEN: "1",
      FLOW_MCP_PAUSE_MIN_S: process.env.FLOW_MCP_PAUSE_MIN_S || "6",
      FLOW_MCP_PAUSE_MAX_S: process.env.FLOW_MCP_PAUSE_MAX_S || "14",
      FLOW_MCP_FFMPEG: FFMPEG_BIN,
      FLOW_MCP_FFPROBE: FFPROBE_BIN,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  managedFlowProc.stdout.on("data", (d) => {
    const s = d.toString("utf8").trim();
    if (s) console.log(`[flow-mcp] ${s}`);
  });
  managedFlowProc.stderr.on("data", (d) => {
    const s = d.toString("utf8").trim();
    if (s) console.error(`[flow-mcp:err] ${s}`);
  });
  managedFlowProc.on("exit", (code) => {
    console.log(`[flow-bridge] flow-mcp 子进程已退出 (code=${code})`);
    managedFlowProc = null;
  });

  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 500));
    if (await isFlowMcpAlive()) {
      console.log(`[flow-bridge] flow-mcp 已就绪：http://127.0.0.1:${FLOW_MCP_PORT}`);
      return true;
    }
  }
  throw new Error(`启动 flow-mcp 超时（端口 ${FLOW_MCP_PORT} 未响应）`);
}

let consecutiveMcpTimeouts = 0;
let lastCdpSelfHealAt = 0;
let cdpSelfHealing = false;
const CDP_SELF_HEAL_COOLDOWN_MS = 5 * 60 * 1000;
const FLOW_CDP_PORT = Number(process.env.FLOW_MCP_CDP_PORT || 9334);
const FLOW_CLIENT_LAUNCHER = "./data/flow";

function resolveActiveFlowProfileDir() {
  try {
    const ptr = path.join(FLOW_HOME_DIR, "active-profile-dir.txt");
    if (fs.existsSync(ptr)) {
      const sub = fs.readFileSync(ptr, "utf8").trim();
      if (sub) return path.join(FLOW_HOME_DIR, sub);
    }
  } catch {}
  return path.join(FLOW_HOME_DIR, "chrome-profile");
}

function isFlowCdpAliveDualStack(port = FLOW_CDP_PORT, timeoutMs = 1800) {
  const probeHost = (host) =>
    new Promise((resolve) => {
      const req = http.request(
        { host, port, path: "/json/version", method: "GET", agent: false, timeout: timeoutMs },
        (res) => {
          const chunks = [];
          res.on("data", (c) => chunks.push(c));
          res.on("end", () => {
            try {
              const obj = JSON.parse(Buffer.concat(chunks).toString("utf8"));
              resolve(res.statusCode === 200 && Boolean(obj && obj.webSocketDebuggerUrl));
            } catch {
              resolve(false);
            }
          });
        }
      );
      req.on("error", () => resolve(false));
      req.on("timeout", () => {
        try { req.destroy(); } catch {}
        resolve(false);
      });
      req.end();
    });
  return probeHost("127.0.0.1").then((ok) => (ok ? true : probeHost("::1")));
}

function triggerWedgedFlowSelfHeal(reason) {
  const now = Date.now();
  if (cdpSelfHealing || now - lastCdpSelfHealAt < CDP_SELF_HEAL_COOLDOWN_MS) return;
  cdpSelfHealing = true;
  lastCdpSelfHealAt = now;
  consecutiveMcpTimeouts = 0;
  const activeProfileEsc = resolveActiveFlowProfileDir().replace(/'/g, "''");
  isFlowCdpAliveDualStack(FLOW_CDP_PORT, 1800)
    .then((cdpAlive) => {
      // If the standalone Flow Chrome window on :9334 (IPv4 or IPv6 ::1) is still healthy, ONLY recycle :8787 node — NEVER kill the user's signed-in desktop Flow window!
      console.error(
        cdpAlive
          ? `[flow-bridge] 检测到 flow-mcp 连续超时（${reason}），但 Flow 桌面端 :${FLOW_CDP_PORT} 仍在线，仅热重启 :${FLOW_MCP_PORT} 保留登录窗口...`
          : `[flow-bridge] 检测到 Flow Chrome :${FLOW_CDP_PORT} 无响应且连续超时（${reason}），启动自动回收自愈（Profile=${activeProfileEsc}）...`
      );
      const killChromePart = cdpAlive
        ? ""
        : `$c = Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -like '*${activeProfileEsc}*' }; ` +
          `foreach ($p in $c) { & taskkill /F /T /PID $p.ProcessId 2>$null | Out-Null }; `;
      const ps =
        killChromePart +
        `$n = Get-NetTCPConnection -LocalPort ${FLOW_MCP_PORT} -State Listen -ErrorAction SilentlyContinue; ` +
        `foreach ($x in $n) { if ($x.OwningProcess -gt 4) { Stop-Process -Id $x.OwningProcess -Force -ErrorAction SilentlyContinue } }; ` +
        `Start-Sleep -Seconds 2; ` +
        `if (Test-Path '${FLOW_CLIENT_LAUNCHER}') { ` +
        `  $cmd = '"' + '${process.execPath.replace(/'/g, "''")}' + '" "' + '${FLOW_CLIENT_LAUNCHER}' + '"'; ` +
        `  Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = $cmd } | Out-Null ` +
        `}`;
      execFile(
        "powershell.exe",
        ["-NoProfile", "-WindowStyle", "Hidden", "-Command", ps],
        { timeout: 30000, windowsHide: true },
        (err) => {
          cdpSelfHealing = false;
          if (err) {
            console.error("[flow-bridge] 自动回收自愈脚本异常:", err.message);
          } else {
            console.log(`[flow-bridge] 自动回收自愈已触发，等待 :${FLOW_CDP_PORT} 与 flow-mcp :${FLOW_MCP_PORT} 就绪。`);
          }
        }
      );
    })
    .catch(() => {
      cdpSelfHealing = false;
    });
}

async function callFlowApi(apiPath, jsonBody, timeoutMs = 45000) {
  const token = readFlowToken();
  const buf = Buffer.from(JSON.stringify(jsonBody || {}), "utf8");
  let resp;
  try {
    resp = await flowHttpRequest(
      "POST",
      apiPath,
      buf,
      {
        "Content-Type": "application/json",
        "Content-Length": String(buf.length),
        "x-flow-token": token,
      },
      timeoutMs
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/请求本机 flow-mcp 超时|connect_over_cdp/i.test(msg)) {
      consecutiveMcpTimeouts++;
      if (consecutiveMcpTimeouts >= 3) {
        triggerWedgedFlowSelfHeal(`${apiPath} 连续超时 ${consecutiveMcpTimeouts} 次`);
      }
    }
    throw err;
  }
  const text = resp.body.toString("utf8");
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text };
  }
  if (resp.status >= 400) {
    const errText = data.error || `flow-mcp 返回 HTTP ${resp.status}: ${text.slice(0, 300)}`;
    if (/connect_over_cdp|Timeout 30000ms exceeded/i.test(errText)) {
      consecutiveMcpTimeouts++;
      if (consecutiveMcpTimeouts >= 3) {
        triggerWedgedFlowSelfHeal(`${apiPath} CDP 卡死 ${consecutiveMcpTimeouts} 次`);
      }
    }
    throw new Error(errText);
  }
  consecutiveMcpTimeouts = 0;
  return data;
}

function decodeDataUrl(dataUrl) {
  const m = String(dataUrl || "").match(/^data:([^;]+);base64,(.*)$/s);
  if (!m) return null;
  const mime = m[1].toLowerCase().trim();
  const b64 = m[2].replace(/\s+/g, "");
  let ext = ".png";
  if (mime.includes("jpeg") || mime.includes("jpg")) ext = ".jpg";
  else if (mime.includes("webp")) ext = ".webp";
  return { mime, ext, buffer: Buffer.from(b64, "base64") };
}

async function uploadImageToFlow(dataUrl, index) {
  const decoded = decodeDataUrl(dataUrl);
  if (!decoded) {
    throw new Error(`第 ${index + 1} 张参考图不是有效的 Base64 DataURL 格式`);
  }
  const token = readFlowToken();
  const fileName = `canvas-ref-${Date.now()}-${index + 1}${decoded.ext}`;
  const resp = await flowHttpRequest(
    "POST",
    `/api/upload?name=${encodeURIComponent(fileName)}`,
    decoded.buffer,
    {
      "Content-Type": decoded.mime,
      "Content-Length": String(decoded.buffer.length),
      "x-flow-token": token,
    },
    30000
  );
  const data = JSON.parse(resp.body.toString("utf8") || "{}");
  if (resp.status >= 400 || !data.path) {
    throw new Error(data.error || `参考图上传到 flow-mcp 失败 (HTTP ${resp.status})`);
  }
  return data.path;
}

function normalizeVideoAspect(rawRatio, rawSize) {
  const r = String(rawRatio || "").trim().toLowerCase();
  if (r === "9:16" || r === "portrait" || r === "3:4" || r === "2:3" || r === "4:5" || r === "tall") {
    return "9:16";
  }
  if (r === "16:9" || r === "landscape" || r === "4:3" || r === "3:2" || r === "21:9" || r === "widescreen") {
    return "16:9";
  }
  const s = String(rawSize || "").trim().toLowerCase();
  const wh = s.match(/^(\d+)x(\d+)$/);
  if (wh) {
    return Number(wh[2]) > Number(wh[1]) ? "9:16" : "16:9";
  }
  if (s === "portrait" || s === "tall") return "9:16";
  return "16:9";
}

function normalizeImageAspect(rawRatio, rawSize) {
  const r = String(rawRatio || "").trim();
  if (IMAGE_ASPECTS.has(r)) return r;
  const s = String(rawSize || "").trim();
  if (IMAGE_ASPECTS.has(s)) return s;
  const wh = s.match(/^(\d+)x(\d+)$/i);
  if (wh) {
    const target = Number(wh[1]) / Number(wh[2]);
    let best = "1:1";
    let bestDiff = Infinity;
    for (const candidate of IMAGE_ASPECTS) {
      const [rw, rh] = candidate.split(":").map(Number);
      const diff = Math.abs(rw / rh - target);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = candidate;
      }
    }
    return best;
  }
  return "1:1";
}

function normalizeResolution(rawQuality, rawRes) {
  const v = String(rawRes || rawQuality || "").trim().toLowerCase();
  if (v.includes("360") || v === "low") return "360p";
  return "720p";
}

async function handleSubmit(req, res) {
  const rawBuf = await readBodyBuffer(req, MAX_JSON_BODY);
  const body = JSON.parse(rawBuf.toString("utf8") || "{}");

  const prompt = String(body.prompt || "").trim();
  if (!prompt) {
    return sendJson(res, 400, { error: "请填写提示词（prompt 不能为空）" });
  }

  const alive = await ensureFlowMcpRunning();
  if (!alive) {
    return sendJson(res, 503, { error: "本机 flow-mcp 未运行，请先双击 2_启动Flow共享视频网关.bat" });
  }

  const modelAlias = String(body.model || "flow-omni-1.2-flash").trim();
  const spec = MODEL_MAP[modelAlias] || {
    type: body.type === "image" ? "image" : "video",
    flowModel: modelAlias.startsWith("flow-") ? undefined : modelAlias,
    supportsDuration: true,
    supportsResolution: true,
    defaultDownloadQuality: cfg.defaultDownloadQuality || "original",
  };

  const finalPrompt = spec.type === "video" ? sanitizeVideoPrompt(prompt) || prompt.slice(0, 1400) : prompt;
  const rawImages = Array.isArray(body.images) ? body.images.filter((x) => typeof x === "string" && x.startsWith("data:")) : [];
  const normAspect =
    spec.type === "video"
      ? normalizeVideoAspect(body.aspect_ratio || body.ratio, body.size)
      : normalizeImageAspect(body.aspect_ratio || body.ratio, body.size);
  const requestedDur =
    spec.type === "video"
      ? Math.max(3, Math.min(60, Math.round(Number(body.duration) || 8)))
      : "";
  const maxSegSec = spec.supportsDuration ? 15 : 8;
  const segDurs = spec.type === "video" ? splitDurationSegments(requestedDur, maxSegSec) : [0];
  const normMode = spec.type === "video" ? String(body.mode || "frames").trim().toLowerCase() : "image";
  const maxCreditsFinal = typeof spec.maxCreditsOverride === "number" ? spec.maxCreditsOverride : MAX_CREDITS_CAP;
  const project = String(body.project || DEFAULT_PROJECT).replace(/[^\w.-]+/g, "_") || DEFAULT_PROJECT;

  // Prune expired dedup & composite caches & check if identical active submission is already queued or running
  const nowTs = Date.now();
  for (const [k, v] of recentSubmissions.entries()) {
    if (!v || nowTs - v.ts > DEDUP_WINDOW_MS) recentSubmissions.delete(k);
  }
  for (const [cid, c] of compositeJobs.entries()) {
    if (!c || nowTs - c.createdAt > COMPOSITE_TTL_MS) compositeJobs.delete(cid);
  }
  const imgSigs = rawImages.slice(0, 3).map((s) => `${s.length}:${s.slice(0, 128)}:${s.slice(-128)}`).join("|");
  const fingerprint = computeSubmissionFingerprint([spec.type, modelAlias, normAspect, requestedDur, normMode, finalPrompt, imgSigs]);
  const prevSub = recentSubmissions.get(fingerprint);
  if (prevSub && nowTs - prevSub.ts <= DEDUP_WINDOW_MS) {
    try {
      const liveSt = await callFlowApi("/api/status", { detailed: false }, 6000);
      const liveJobs = Array.isArray(liveSt.jobs) ? liveSt.jobs : [];
      const compPrev = compositeJobs.get(prevSub.jobId);
      if (compPrev) {
        const anyActive =
          compPrev.stitchStatus === "stitching" ||
          compPrev.subJobIds.some((sid) => {
            const j = liveJobs.find((x) => x && x.id === sid);
            return j && (j.status === "queued" || j.status === "running");
          });
        if (anyActive) {
          return sendJson(res, 200, {
            job_id: compPrev.id,
            status: "running",
            deduplicated: true,
            segments: compPrev.subJobIds.length,
            total_duration: compPrev.totalDuration,
            project,
            model: modelAlias,
            max_credits: maxCreditsFinal,
          });
        }
      } else {
        const existingJob = liveJobs.find((j) => j && j.id === prevSub.jobId && (j.status === "queued" || j.status === "running"));
        if (existingJob) {
          return sendJson(res, 200, {
            job_id: existingJob.id,
            status: existingJob.status,
            deduplicated: true,
            segments: 1,
            total_duration: requestedDur || 0,
            project,
            model: modelAlias,
            max_credits: maxCreditsFinal,
          });
        }
      }
    } catch {}
  }

  const uploadedPaths = [];
  for (let i = 0; i < Math.min(rawImages.length, 3); i++) {
    uploadedPaths.push(await uploadImageToFlow(rawImages[i], i));
  }

  const downloadQuality = body.download_quality || spec.defaultDownloadQuality || "original";
  let scenes = [];
  if (spec.type === "video") {
    scenes = buildVideoScenes({
      spec,
      finalPrompt,
      normAspect,
      segDurs,
      normMode,
      uploadedPaths,
      maxCreditsFinal,
      downloadQuality,
      quality: body.quality,
      resolution: body.resolution,
    });
  } else {
    const imgScene = {
      prompt: finalPrompt,
      type: "image",
      max_credits: maxCreditsFinal,
      download_quality: downloadQuality,
      retries: 2,
      aspect_ratio: normAspect,
    };
    if (spec.flowModel) imgScene.model = spec.flowModel;
    if (uploadedPaths.length > 0) imgScene.reference_images = uploadedPaths.slice(0, 3);
    scenes = [imgScene];
  }

  const generated = await callFlowApi("/api/generate", { project, scenes }, 45000);
  const genJobs = Array.isArray(generated.jobs) ? generated.jobs : [];
  const job = genJobs[0] || null;
  if (!job || !job.id) {
    return sendJson(res, 502, { error: "flow-mcp 未返回有效任务 ID", raw: generated });
  }
  const displayPrompt = cleanDisplayPrompt(body.raw_prompt || prompt || finalPrompt);
  const clientIp = String(req.headers["x-forwarded-for"] || (req.socket && req.socket.remoteAddress) || "").split(",")[0].trim();

  if (genJobs.length >= 2) {
    const compId = `chain-${job.id}`;
    compositeJobs.set(compId, {
      id: compId,
      subJobIds: genJobs.map((j) => j.id),
      segDurs,
      totalDuration: requestedDur,
      aspectRatio: normAspect,
      project,
      prompt: displayPrompt,
      model: modelAlias,
      stitchStatus: "pending",
      stitchedFile: "",
      stitchError: "",
      createdAt: Date.now(),
    });
    saveCompositeJobs();
    if (spec.type === "video") {
      upsertVideoHistory({
        jobId: compId,
        isComposite: true,
        subJobIds: genJobs.map((j) => j.id),
        clientIp,
        model: modelAlias,
        aspectRatio: normAspect,
        duration: requestedDur,
        segments: genJobs.length,
        prompt: displayPrompt,
        status: job.status || "queued",
      });
      genJobs.forEach((sj, sIdx) => {
        upsertVideoHistory({
          jobId: sj.id,
          isComposite: false,
          subJobIds: [],
          parentChainId: compId,
          segmentIndex: sIdx + 1,
          segmentTotal: genJobs.length,
          clientIp,
          model: modelAlias,
          aspectRatio: normAspect,
          duration: segDurs[sIdx] || 15,
          segments: 1,
          prompt: displayPrompt,
          status: sj.status || "queued",
        });
      });
    }
    recentSubmissions.set(fingerprint, { jobId: compId, ts: Date.now() });
    return sendJson(res, 200, {
      job_id: compId,
      status: job.status || "queued",
      deduplicated: false,
      segments: genJobs.length,
      total_duration: requestedDur,
      project,
      model: modelAlias,
      max_credits: maxCreditsFinal,
    });
  }

  if (spec.type === "video") {
    upsertVideoHistory({
      jobId: job.id,
      isComposite: false,
      subJobIds: [],
      clientIp,
      model: modelAlias,
      aspectRatio: normAspect,
      duration: requestedDur || 8,
      segments: 1,
      prompt: displayPrompt,
      status: job.status || "queued",
    });
  }

  recentSubmissions.set(fingerprint, { jobId: job.id, ts: Date.now() });

  return sendJson(res, 200, {
    job_id: job.id,
    status: job.status || "queued",
    deduplicated: false,
    segments: 1,
    total_duration: requestedDur || 0,
    project,
    model: modelAlias,
    max_credits: maxCreditsFinal,
  });
}

async function handleCompositeJobStatus(res, comp) {
  let waited = null;
  let subJobs = [];
  try {
    waited = await callFlowApi("/api/wait", { job_ids: comp.subJobIds, timeout_seconds: 5 }, 20000);
    subJobs = Array.isArray(waited && waited.jobs) ? waited.jobs : [];
  } catch (waitErr) {
    // Fallback to /api/status snapshot so composite polling never returns HTTP 500 on wait schema hiccups
    const snap = await callFlowApi("/api/status", { detailed: false }, 8000);
    const allSnap = Array.isArray(snap && snap.jobs) ? snap.jobs : [];
    subJobs = comp.subJobIds
      .map((sid) => allSnap.find((j) => j && j.id === sid))
      .filter(Boolean);
    waited = { jobs: subJobs, pacing: (snap && snap.pacing) || null };
  }
  const totalSegs = comp.subJobIds.length;
  if (!subJobs.length) {
    return sendJson(res, 404, { error: `分段任务不存在或已过期：${comp.id}` });
  }

  const failedSub = subJobs.find((j) => j && (j.status === "failed" || j.status === "cancelled"));
  if (failedSub) {
    for (const j of subJobs) {
      if (j && j.status === "queued") {
        callFlowApi("/api/cancel", { job_id: j.id }, 5000).catch(() => {});
      }
    }
    comp.stitchStatus = "failed";
    comp.stitchError = cleanFlowError(failedSub.error || failedSub.note || "多段续拍中有分段生成失败");
    saveCompositeJobs();
    return sendJson(res, 200, {
      id: comp.id,
      status: "failed",
      segment_total: totalSegs,
      error: comp.stitchError,
    });
  }

  const allDone = subJobs.length === totalSegs && subJobs.every((j) => j && j.status === "done");
  if (allDone) {
    if (comp.stitchStatus === "done" && comp.stitchedFile) {
      const totalCredits = subJobs.reduce((acc, j) => acc + (Number(j.credits) || 0), 0);
      return sendJson(res, 200, {
        id: comp.id,
        status: "done",
        credits: totalCredits,
        progress: 100,
        segment_index: totalSegs,
        segment_total: totalSegs,
        files: [comp.stitchedFile],
        media_path: `/v1/flow/media?path=${encodeURIComponent(comp.stitchedFile)}`,
        all_media_paths: [`/v1/flow/media?path=${encodeURIComponent(comp.stitchedFile)}`],
      });
    }
    if (comp.stitchStatus === "failed") {
      return sendJson(res, 200, {
        id: comp.id,
        status: "failed",
        error: cleanFlowError(comp.stitchError || "FFmpeg 自动拼接分段视频失败"),
      });
    }
    if (comp.stitchStatus === "pending") {
      const clipPaths = subJobs.map((j) => (Array.isArray(j.files) ? j.files[0] : "")).filter(Boolean);
      if (clipPaths.length < totalSegs) {
        comp.stitchStatus = "failed";
        comp.stitchError = "分段视频已结束但缺少成品 MP4 文件";
        saveCompositeJobs();
        return sendJson(res, 200, { id: comp.id, status: "failed", error: comp.stitchError });
      }
      comp.stitchStatus = "stitching";
      saveCompositeJobs();
      stitchCompositeClips(comp, clipPaths)
        .then((outFile) => {
          comp.stitchedFile = outFile;
          comp.stitchStatus = "done";
          saveCompositeJobs();
          upsertVideoHistory({
            jobId: comp.id,
            isComposite: true,
            subJobIds: comp.subJobIds,
            duration: comp.totalDuration,
            aspectRatio: comp.aspectRatio,
            status: "done",
            primaryFile: outFile,
            files: [outFile, ...clipPaths],
            subFiles: clipPaths,
          });
        })
        .catch((err) => {
          comp.stitchError = cleanFlowError(err instanceof Error ? err.message : String(err));
          comp.stitchStatus = "failed";
          saveCompositeJobs();
          upsertVideoHistory({ jobId: comp.id, status: "failed", error: comp.stitchError });
        });
    }
    return sendJson(res, 200, {
      id: comp.id,
      status: "running",
      progress: `FFmpeg 正在自动拼接 ${comp.totalDuration}秒 完整成片...`,
      segment_index: totalSegs,
      segment_total: totalSegs,
      queue_position: 0,
    });
  }

  const doneCount = subJobs.filter((j) => j && j.status === "done").length;
  const runningSub = subJobs.find((j) => j && j.status === "running");
  const segIdx = Math.min(totalSegs, doneCount + 1);
  let queuePosition = 0;
  let runningCount = runningSub ? 1 : 0;
  let queuedCount = subJobs.filter((j) => j && j.status === "queued").length;
  try {
    const st = await callFlowApi("/api/status", { detailed: false }, 6000);
    const allJobs = Array.isArray(st.jobs) ? st.jobs : [];
    const running = allJobs.filter((j) => j && j.status === "running");
    const queued = allJobs.filter((j) => j && j.status === "queued");
    runningCount = running.length;
    queuedCount = queued.length;
    if (doneCount === 0 && !runningSub) {
      const qIdx = queued.findIndex((j) => j && j.id === comp.subJobIds[0]);
      queuePosition = qIdx >= 0 ? qIdx + 1 : 1;
    }
  } catch {}

  const isStillQueued = doneCount === 0 && !runningSub;
  const subProg = runningSub && runningSub.progress ? ` · ${runningSub.progress}` : doneCount > 0 ? "（尾帧无缝接力中）" : "";
  const remainingSegs = totalSegs - doneCount;
  const estimatedWaitSec = isStillQueued
    ? queuePosition * 110 + (runningCount > 0 ? 75 : 0)
    : remainingSegs * 120;

  return sendJson(res, 200, {
    id: comp.id,
    status: isStillQueued ? "queued" : "running",
    progress: isStillQueued ? "" : `第 ${segIdx}/${totalSegs} 段${subProg}`,
    segment_index: segIdx,
    segment_total: totalSegs,
    pacing: waited.pacing || null,
    queue_position: queuePosition,
    running_count: runningCount,
    queued_count: queuedCount,
    active_progress: runningSub && runningSub.progress ? String(runningSub.progress) : "",
    estimated_wait_sec: estimatedWaitSec,
  });
}

async function handleJobStatus(req, res, jobId) {
  if (!(await isFlowMcpAlive())) {
    return sendJson(res, 503, { error: "本机 flow-mcp 离线" });
  }
  const comp = compositeJobs.get(jobId);
  if (comp) {
    return await handleCompositeJobStatus(res, comp);
  }
  const waited = await callFlowApi("/api/wait", { job_ids: [jobId], timeout_seconds: 5 }, 20000);
  const job = Array.isArray(waited.jobs) ? waited.jobs[0] : null;
  if (!job) {
    return sendJson(res, 404, { error: `任务不存在或已过期：${jobId}` });
  }

  if (job.status === "done") {
    const files = Array.isArray(job.files) ? job.files : [];
    if (!files.length) {
      return sendJson(res, 200, {
        id: job.id,
        status: "failed",
        error: job.note || "Flow 任务已完成，但未下载到成品文件，请检查主机 Flow 窗口。",
      });
    }
    upsertVideoHistory({
      jobId: job.id,
      status: "done",
      credits: job.credits ?? null,
      primaryFile: files[0],
      files,
    });
    return sendJson(res, 200, {
      id: job.id,
      status: "done",
      credits: job.credits,
      progress: 100,
      files,
      media_path: `/v1/flow/media?path=${encodeURIComponent(files[0])}`,
      all_media_paths: files.map((f) => `/v1/flow/media?path=${encodeURIComponent(f)}`),
    });
  }

  if (job.status === "failed" || job.status === "cancelled") {
    return sendJson(res, 200, {
      id: job.id,
      status: "failed",
      error: cleanFlowError(job.error || job.note || "Google Flow 生成失败（请确认主机 Chrome 已登录 Google Flow 且剩余积分充足）"),
    });
  }

  let queuePosition = job.status === "running" ? 0 : 1;
  let runningCount = job.status === "running" ? 1 : 0;
  let queuedCount = job.status === "queued" ? 1 : 0;
  let activeProgress = typeof job.progress === "string" ? job.progress : "";
  try {
    const st = await callFlowApi("/api/status", { detailed: false }, 6000);
    const jobs = Array.isArray(st.jobs) ? st.jobs : [];
    const running = jobs.filter((j) => j && j.status === "running");
    const queued = jobs.filter((j) => j && j.status === "queued");
    runningCount = running.length;
    queuedCount = queued.length;
    if (running[0] && running[0].progress) activeProgress = String(running[0].progress);
    if (job.status === "running") {
      queuePosition = 0;
    } else {
      const qIdx = queued.findIndex((j) => j && j.id === job.id);
      queuePosition = qIdx >= 0 ? qIdx + 1 : queuedCount || 1;
    }
  } catch {}
  const estimatedWaitSec =
    job.status === "running"
      ? 90
      : queuePosition * 105 + (runningCount > 0 ? 75 : 0);

  return sendJson(res, 200, {
    id: job.id,
    status: job.status || "running",
    progress: job.progress || 0,
    pacing: waited.pacing || null,
    queue_position: queuePosition,
    running_count: runningCount,
    queued_count: queuedCount,
    active_progress: activeProgress,
    estimated_wait_sec: estimatedWaitSec,
  });
}

let compositeSweepBusy = false;
async function sweepPendingCompositeJobs() {
  if (compositeSweepBusy) return;
  const pendingComps = [];
  for (const c of compositeJobs.values()) {
    if (!c || !Array.isArray(c.subJobIds) || !c.subJobIds.length) continue;
    if (c.stitchStatus === "pending") {
      if (c.stitchedFile && fs.existsSync(c.stitchedFile) && fs.statSync(c.stitchedFile).size > 10000) {
        c.stitchStatus = "done";
        saveCompositeJobs();
        upsertVideoHistory({ jobId: c.id, status: "done", primaryFile: c.stitchedFile });
        continue;
      }
      pendingComps.push(c);
    }
  }
  if (!pendingComps.length) return;
  compositeSweepBusy = true;
  try {
    let mcpJobs = [];
    if (await isFlowMcpAlive()) {
      try {
        const snap = await callFlowApi("/api/status", { detailed: false }, 6000);
        mcpJobs = Array.isArray(snap && snap.jobs) ? snap.jobs : [];
        reconcileVideoHistoryFromMcpJobs(mcpJobs);
      } catch {}
    }
    for (const comp of pendingComps) {
      if (comp.stitchStatus !== "pending") continue;
      const totalSegs = comp.subJobIds.length;
      const subJobs = comp.subJobIds.map((sid) => {
        const live = mcpJobs.find((j) => j && j.id === sid);
        if (live) return live;
        const hist = videoHistory.get(sid);
        if (hist && hist.primaryFile && fs.existsSync(hist.primaryFile)) {
          return { id: sid, status: hist.status || "done", files: [hist.primaryFile] };
        }
        return null;
      }).filter(Boolean);

      if (subJobs.length < totalSegs) continue;
      const failedSub = subJobs.find((j) => j.status === "failed" || j.status === "cancelled");
      if (failedSub) {
        for (const j of subJobs) {
          if (j && j.status === "queued") {
            callFlowApi("/api/cancel", { job_id: j.id }, 5000).catch(() => {});
          }
        }
        comp.stitchStatus = "failed";
        comp.stitchError = cleanFlowError(failedSub.error || failedSub.note || "多段续拍中有分段生成失败");
        saveCompositeJobs();
        upsertVideoHistory({ jobId: comp.id, status: "failed", error: comp.stitchError });
        continue;
      }

      const allDone = subJobs.every((j) => j.status === "done");
      if (!allDone) continue;
      const clipPaths = subJobs.map((j) => (Array.isArray(j.files) ? j.files[0] : "")).filter((p) => p && fs.existsSync(p));
      if (clipPaths.length < totalSegs) continue;

      console.log(`[flow-bridge] 后台自动拼接启动：${comp.id} (${totalSegs} 段 -> ${comp.totalDuration}s)...`);
      comp.stitchStatus = "stitching";
      saveCompositeJobs();
      try {
        const outFile = await stitchCompositeClips(comp, clipPaths);
        comp.stitchedFile = outFile;
        comp.stitchStatus = "done";
        comp.stitchError = "";
        saveCompositeJobs();
        upsertVideoHistory({
          jobId: comp.id,
          isComposite: true,
          subJobIds: comp.subJobIds,
          duration: comp.totalDuration,
          aspectRatio: comp.aspectRatio,
          status: "done",
          primaryFile: outFile,
          files: [outFile, ...clipPaths],
          subFiles: clipPaths,
        });
        console.log(`[flow-bridge] 后台自动拼接完成：${comp.id} -> ${outFile}`);
      } catch (err) {
        comp.stitchError = cleanFlowError(err instanceof Error ? err.message : String(err));
        comp.stitchStatus = "failed";
        saveCompositeJobs();
        upsertVideoHistory({ jobId: comp.id, status: "failed", error: comp.stitchError });
        console.error(`[flow-bridge] 后台自动拼接失败：${comp.id}:`, comp.stitchError);
      }
    }
  } finally {
    compositeSweepBusy = false;
  }
}

async function handleFlowQueue(req, res, urlObj) {
  const reqLimit = urlObj ? Number(urlObj.searchParams.get("limit")) || 120 : 120;
  const mcpAlive = await isFlowMcpAlive();
  if (!mcpAlive) {
    const recentVideos = listRecentMp4Files(reqLimit);
    return sendJson(res, 200, {
      ok: true,
      online: false,
      signedIn: false,
      inProject: false,
      pacing: null,
      runningCount: 0,
      queuedCount: 0,
      activeJobs: [],
      recentFailed: [],
      recentVideos,
      totalRecentCount: recentVideos.length,
    });
  }
  const st = await callFlowApi("/api/status", { detailed: false }, 8000);
  const flow = st.flow || {};
  const jobs = Array.isArray(st.jobs) ? st.jobs : [];
  reconcileVideoHistoryFromMcpJobs(jobs);
  const recentVideos = listRecentMp4Files(reqLimit);
  const running = jobs.filter((j) => j && j.status === "running");
  const queued = jobs.filter((j) => j && j.status === "queued");
  const recentFailed = jobs
    .filter((j) => j && j.status === "failed")
    .slice(-5)
    .reverse()
    .map((j) => ({
      id: j.id,
      status: j.status,
      error: cleanFlowError(j.error || "生成失败"),
      promptPreview: cleanDisplayPrompt(j.prompt || "").slice(0, 90),
    }));
  const activeJobs = [
    ...running.map((j) => ({
      id: j.id,
      status: "running",
      queuePosition: 0,
      progress: j.progress || "",
      credits: j.credits ?? null,
      promptPreview: cleanDisplayPrompt(j.prompt || "").slice(0, 90),
    })),
    ...queued.map((j, idx) => ({
      id: j.id,
      status: "queued",
      queuePosition: idx + 1,
      progress: "",
      credits: j.credits ?? null,
      estimatedWaitSec: (idx + 1) * 105 + (running.length > 0 ? 75 : 0),
      promptPreview: cleanDisplayPrompt(j.prompt || "").slice(0, 90),
    })),
  ];
  return sendJson(res, 200, {
    ok: true,
    online: true,
    signedIn: Boolean(flow.signedIn),
    inProject: Boolean(flow.inProject),
    pacing: st.pacing || null,
    runningCount: running.length,
    queuedCount: queued.length,
    activeJobs,
    recentFailed,
    recentVideos,
    totalRecentCount: recentVideos.length,
  });
}

async function handleFlowCancel(req, res) {
  const rawBuf = await readBodyBuffer(req, 64 * 1024);
  const body = JSON.parse(rawBuf.toString("utf8") || "{}");
  const jobId = String(body.job_id || body.jobId || "").trim();
  if (!jobId) {
    return sendJson(res, 400, { ok: false, error: "缺少 job_id" });
  }
  if (!(await isFlowMcpAlive())) {
    return sendJson(res, 503, { ok: false, error: "本机 flow-mcp 离线" });
  }
  const comp = compositeJobs.get(jobId);
  if (comp) {
    const results = [];
    for (const sid of comp.subJobIds) {
      try {
        results.push(await callFlowApi("/api/cancel", { job_id: sid }, 8000));
      } catch {}
    }
    return sendJson(res, 200, { ok: true, jobs: results });
  }
  const cancelled = await callFlowApi("/api/cancel", { job_id: jobId }, 10000);
  return sendJson(res, 200, { ok: true, job: cancelled });
}

function handleMediaProxy(req, res, filePath) {
  if (!filePath) {
    return sendJson(res, 400, { error: "缺少 path 参数" });
  }
  let token;
  try {
    token = readFlowToken();
  } catch (err) {
    return sendJson(res, 503, { error: err.message });
  }

  const upstreamHeaders = {
    Host: `127.0.0.1:${FLOW_MCP_PORT}`,
    "x-flow-token": token,
  };
  if (req.headers.range) {
    upstreamHeaders.Range = req.headers.range;
  }

  const upstreamReq = http.request(
    {
      hostname: "127.0.0.1",
      port: FLOW_MCP_PORT,
      path: `/media?path=${encodeURIComponent(filePath)}`,
      method: "GET",
      headers: upstreamHeaders,
      timeout: 60000,
    },
    (upstreamRes) => {
      setCorsHeaders(res);
      const outHeaders = { "Cache-Control": "no-store" };
      for (const h of ["content-type", "content-length", "content-range", "accept-ranges"]) {
        if (upstreamRes.headers[h]) outHeaders[h] = upstreamRes.headers[h];
      }
      res.writeHead(upstreamRes.statusCode || 200, outHeaders);
      if (req.method === "HEAD") {
        upstreamRes.destroy();
        return res.end();
      }
      upstreamRes.pipe(res);
    }
  );
  upstreamReq.on("error", (err) => {
    if (!res.headersSent) {
      sendJson(res, 502, { error: `代理拉取媒体失败：${err.message}` });
    }
  });
  upstreamReq.end();
}

async function handleHealth(req, res) {
  const mcpAlive = await isFlowMcpAlive();
  sendJson(res, 200, {
    ok: true,
    service: "amzssa-flow-canvas-bridge",
    bridgePort: BRIDGE_PORT,
    flowMcpAlive: mcpAlive,
    flowMcpPort: FLOW_MCP_PORT,
    flowHomeDir: FLOW_HOME_DIR,
    flowOutputDir: FLOW_OUTPUT_DIR,
    maxCreditsPerJob: MAX_CREDITS_CAP,
    models: Object.keys(MODEL_MAP),
    lanUrls: getLanIps().map((ip) => `http://${ip}:${BRIDGE_PORT}`),
  });
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === "OPTIONS") {
      setCorsHeaders(res);
      res.writeHead(204);
      return res.end();
    }

    const urlObj = new URL(req.url || "/", `http://${req.headers.host || "127.0.0.1"}`);
    const pathname = urlObj.pathname;

    if (req.method === "GET" && (pathname === "/health" || pathname === "/")) {
      return await handleHealth(req, res);
    }

    if (!checkAuth(req, urlObj)) {
      return sendJson(res, 401, { error: "口令无效或未提供 Authorization: Bearer <teamApiKey>" });
    }

    if (req.method === "GET" && pathname === "/v1/flow/status") {
      await ensureFlowMcpRunning();
      const st = await callFlowApi("/api/status", { detailed: true }, 25000);
      return sendJson(res, 200, st);
    }

    if (req.method === "GET" && pathname === "/v1/flow/queue") {
      return await handleFlowQueue(req, res, urlObj);
    }

    if (req.method === "POST" && pathname === "/v1/flow/cancel") {
      return await handleFlowCancel(req, res);
    }

    if (req.method === "POST" && pathname === "/v1/flow/submit") {
      return await handleSubmit(req, res);
    }

    const jobMatch = pathname.match(/^\/v1\/flow\/jobs\/([^/]+)$/);
    if (req.method === "GET" && jobMatch) {
      return await handleJobStatus(req, res, decodeURIComponent(jobMatch[1]));
    }

    if ((req.method === "GET" || req.method === "HEAD") && pathname === "/v1/flow/media") {
      return handleMediaProxy(req, res, urlObj.searchParams.get("path") || "");
    }

    return sendJson(res, 404, { error: `未知路由：${req.method} ${pathname}` });
  } catch (err) {
    console.error("[flow-bridge] 请求异常:", err);
    return sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) });
  }
});

async function main() {
  ensureDirs();
  if (!NO_AUTOSTART) {
    try {
      await ensureFlowMcpRunning();
    } catch (err) {
      console.warn(`[flow-bridge] 启动提示：${err.message}（将在收到任务时重试）`);
    }
  }

  server.listen(BRIDGE_PORT, BRIDGE_HOST, () => {
    const lanIps = getLanIps();
    console.log("============================================================");
    console.log("  卖家互助团 Google Flow -> 无限画布 共享视频网关已启动");
    console.log(`  本机地址：http://127.0.0.1:${BRIDGE_PORT}`);
    if (lanIps.length) {
      for (const ip of lanIps) {
        console.log(`  同事局域网地址：http://${ip}:${BRIDGE_PORT}`);
      }
    }
    console.log(`  E盘登录配置目录：${FLOW_HOME_DIR}`);
    console.log(`  E盘视频输出目录：${FLOW_OUTPUT_DIR}`);
    console.log(`  单次安全积分上限：${MAX_CREDITS_CAP} credits`);
    console.log("  保持本窗口开启即可，关闭窗口将停止服务。");
    console.log("============================================================");
    setTimeout(() => { sweepPendingCompositeJobs().catch(() => {}); }, 1500);
    setInterval(() => { sweepPendingCompositeJobs().catch(() => {}); }, 8000);
  });
}

function shutdown() {
  if (managedFlowProc) {
    try {
      managedFlowProc.kill();
    } catch {}
  }
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1500);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

if (require.main === module) {
  main();
} else {
  module.exports = {
    splitDurationSegments,
    buildChainedSegmentPrompt,
    buildVideoScenes,
    stitchCompositeClips,
    sanitizeVideoPrompt,
  };
}
