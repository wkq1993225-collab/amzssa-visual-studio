#!/usr/bin/env python3
r"""卖家互助团 · AI 电商视觉工作台（AMZSSA Visual Studio v5.40）· 像素级前景锁死与频率分离重光照引擎。

原理（计算机视觉 + 2K 商业精修双阶段闭环）：
1. stage：使用本地开源 IS-Net (DIS, Apache-2.0) ONNX 高精度分割提取自家产品原图，
   执行 1px 锐利去边 + 白底定点白边剔除 + 最近邻内部原色边缘去污染（绝不柔焦内部织纹），
   并 1:1 无畸变放置于 2048px 目标画幅灰底模板上；
2. fuse ：接收 2K 商业精修模型围绕该位置生成的真实房间与接触阴影，
   (a) 采用两级多尺度掩膜模板匹配（RGB + Sobel 梯度，1/4 粗配准 + 1/2 精配准至 ±1px）
       精准套准 AI 房间中的沙发位置与等比尺度，天然免疫绿植/边桌/台灯干扰；
   (b) 仅对与原沙发同色系的残余外露边缘，采用纯外部墙面/地板像素单向填充自愈（绝对不把内部沙发色涂抹到墙面）；
       若 AI 严重跑偏导致外露过多，返回 needsEmptyRoomFallback 交由网关自动触发零沙发空房兜底；
   (c) 在产品底部接触轮廓上叠加物理双层环境光遮蔽阴影（彻底杜绝悬浮贴纸感）；
   (d) 采用频率分离重光照：100.0% 原封不动锁死原图全部中高频面料织纹/灯芯绒条/缝线像素，
       仅在极低频光照包络（sigma=42）按 relightStrength（默认 16%，限幅 ±12%）融合环境光色温。

模型默认读取 ./models/isnet-general-use.onnx（或环境变量 AMZSSA_ISNET_MODEL_PATH / ~/.u2net/isnet-general-use.onnx）
"""

from __future__ import annotations

import json
import math
import os
import sys
from pathlib import Path

import cv2
import numpy as np
import onnxruntime as ort
from PIL import Image, ImageOps

DEFAULT_MODEL_PATH = Path(os.environ.get("AMZSSA_ISNET_MODEL_PATH") or (Path(__file__).resolve().parent / "models" / "isnet-general-use.onnx"))
ASPECT_CANVAS_2K = {
    "1:1": (2048, 2048),
    "4:3": (2048, 1536),
    "3:4": (1536, 2048),
    "16:9": (2048, 1152),
    "9:16": (1152, 2048),
    "3:2": (2048, 1365),
    "2:3": (1365, 2048),
    "4:5": (1638, 2048),
    "5:4": (2048, 1638),
}


def load_rgb(path: str) -> np.ndarray:
    im = Image.open(path)
    im = ImageOps.exif_transpose(im).convert("RGB")
    return np.array(im, dtype=np.uint8)


def propagate_nearest_rgb(rgb: np.ndarray, valid_mask: np.ndarray) -> np.ndarray:
    """Fill invalid (valid_mask == 0) pixels with exact RGB of nearest valid_mask == 1 pixel (zero scipy, <10ms)."""
    valid_u8 = (valid_mask > 0).astype(np.uint8)
    to_fill = (1 - valid_u8).astype(np.uint8)
    if not np.any(to_fill) or not np.any(valid_u8):
        return rgb.copy()
    _, labels = cv2.distanceTransformWithLabels(to_fill, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    zero_yx = np.column_stack(np.where(to_fill == 0))
    coords = zero_yx[np.clip(labels - 1, 0, len(zero_yx) - 1)]
    return rgb[coords[:, :, 0], coords[:, :, 1]]


def create_isnet_session(model_path: Path) -> ort.InferenceSession:
    if not model_path.is_file():
        raise FileNotFoundError(f"IS-Net 模型不存在：{model_path}")
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = max(2, min(8, (os.cpu_count() or 4)))
    opts.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
    return ort.InferenceSession(str(model_path), sess_options=opts, providers=["CPUExecutionProvider"])


def run_isnet_alpha(sess: ort.InferenceSession, rgb: np.ndarray) -> np.ndarray:
    """Return float32 alpha matte in [0, 1] matching rgb.shape[:2]."""
    h, w = rgb.shape[:2]
    inp_meta = sess.get_inputs()[0]
    in_size = 1024
    if isinstance(inp_meta.shape, (list, tuple)) and len(inp_meta.shape) == 4:
        if isinstance(inp_meta.shape[2], int) and inp_meta.shape[2] > 0:
            in_size = inp_meta.shape[2]
    resized = cv2.resize(rgb, (in_size, in_size), interpolation=cv2.INTER_AREA).astype(np.float32) / 255.0
    norm = (resized - 0.5) / 1.0
    tensor = np.transpose(norm, (2, 0, 1))[None, :, :, :].astype(np.float32)
    outs = sess.run(None, {inp_meta.name: tensor})
    pred = np.squeeze(outs[0]).astype(np.float32)
    if pred.ndim == 3:
        pred = pred[0]
    pmin, pmax = float(pred.min()), float(pred.max())
    if pmin < -0.05 or pmax > 1.05:
        pred = 1.0 / (1.0 + np.exp(-np.clip(pred, -20.0, 20.0)))
        pmin, pmax = float(pred.min()), float(pred.max())
    if pmax - pmin > 1e-5:
        pred = (pred - pmin) / (pmax - pmin)
    else:
        pred = np.zeros_like(pred, dtype=np.float32)
    alpha = cv2.resize(pred, (w, h), interpolation=cv2.INTER_LINEAR)
    return np.clip(alpha, 0.0, 1.0).astype(np.float32)


def refine_foreground_matte(rgb: np.ndarray, raw_alpha: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Crisp 1px anti-halo matte + targeted white-sliver kill + nearest-interior RGB fringe decontamination."""
    bin_mask = (raw_alpha >= 0.48).astype(np.uint8)
    num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(bin_mask, connectivity=8)
    if num_labels > 1:
        areas = stats[1:, cv2.CC_STAT_AREA]
        max_area = int(areas.max()) if len(areas) else 0
        keep = np.zeros_like(bin_mask)
        min_keep = max(64, int(max_area * 0.015))
        for idx in range(1, num_labels):
            if stats[idx, cv2.CC_STAT_AREA] >= min_keep:
                keep[labels == idx] = 1
        keep_dil = cv2.dilate(keep, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
        alpha = raw_alpha * keep_dil.astype(np.float32)
    else:
        alpha = raw_alpha.copy()

    # Fill tiny interior pinholes inside the sofa body
    solid = (alpha >= 0.5).astype(np.uint8)
    solid = cv2.morphologyEx(solid, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    alpha = np.maximum(alpha, solid.astype(np.float32) * 0.995)

    # Crisp 1px erosion ONLY (preserves razor-sharp silhouettes without soft halo)
    k3 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    eroded = cv2.erode(alpha, k3, iterations=1)

    # Targeted white/off-white studio-background sliver removal on outer 5px border when furniture body is darker
    core_sample = eroded >= 0.95
    if np.any(core_sample):
        core_luma = float(np.median(rgb[core_sample].mean(axis=1)))
        if core_luma < 205.0:
            inner = cv2.erode((eroded >= 0.5).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))
            rim = (eroded > 0.01) & (inner == 0)
            rgb_min = rgb.min(axis=2)
            rgb_max = rgb.max(axis=2)
            luma_cut = 188 if core_luma < 175.0 else 216
            white_sliver = rim & (rgb_min >= luma_cut) & ((rgb_max - rgb_min) <= 30)
            if np.any(white_sliver):
                eroded[white_sliver] = 0.0

    # Smooth 1.05px anti-aliased edge while keeping solid interior at exact 1.0
    soft = cv2.GaussianBlur(eroded, (0, 0), sigmaX=1.05, sigmaY=1.05)
    interior = (eroded >= 0.92).astype(np.float32)
    refined = np.where(interior > 0.5, 1.0, soft)
    refined = np.clip((refined - 0.06) / 0.94, 0.0, 1.0).astype(np.float32)

    # Sharp nearest-interior RGB fringe decontamination (NEVER touches refined >= 0.98 interior fabric!)
    clean_rgb = rgb.copy()
    deep_core = cv2.erode((refined >= 0.97).astype(np.uint8), k3, iterations=1)
    fringe = (refined > 0.002) & (refined < 0.98)
    if np.any(fringe) and np.any(deep_core):
        nearest_core_rgb = propagate_nearest_rgb(rgb, deep_core)
        clean_rgb[fringe] = nearest_core_rgb[fringe]
    return clean_rgb, refined


def do_stage(job: dict) -> dict:
    model_path = Path(job.get("modelPath") or DEFAULT_MODEL_PATH)
    sess = create_isnet_session(model_path)

    rgb = load_rgb(job["productPath"])
    raw_alpha = run_isnet_alpha(sess, rgb)
    clean_rgb, alpha = refine_foreground_matte(rgb, raw_alpha)

    ys, xs = np.where(alpha >= 0.25)
    if len(xs) < 32 or len(ys) < 32:
        raise RuntimeError("未能从原图中检测到清晰的家具主体，请确认原图完整包含产品")
    x0, x1 = int(xs.min()), int(xs.max()) + 1
    y0, y1 = int(ys.min()), int(ys.max()) + 1
    pad = 4
    h, w = rgb.shape[:2]
    x0, y0 = max(0, x0 - pad), max(0, y0 - pad)
    x1, y1 = min(w, x1 + pad), min(h, y1 + pad)

    crop_rgb = clean_rgb[y0:y1, x0:x1]
    crop_a = alpha[y0:y1, x0:x1]
    cw_src, ch_src = crop_rgb.shape[1], crop_rgb.shape[0]

    ratio = str(job.get("aspectRatio") or "4:3").strip()
    canvas_w, canvas_h = ASPECT_CANVAS_2K.get(ratio, (2048, 1536))
    scale_ratio = float(job.get("scaleRatio") or 0.68)
    scale_ratio = max(0.42, min(0.84, scale_ratio))
    vertical_pos = float(job.get("verticalPos") or 0.81)
    vertical_pos = max(0.68, min(0.90, vertical_pos))

    max_w = int(round(canvas_w * scale_ratio))
    max_h = int(round(canvas_h * min(0.72, scale_ratio + 0.04)))
    s = min(max_w / float(cw_src), max_h / float(ch_src))
    tw = max(64, int(round(cw_src * s)))
    th = max(64, int(round(ch_src * s)))

    interp = cv2.INTER_AREA if s < 1.0 else cv2.INTER_LANCZOS4
    placed_rgb = cv2.resize(crop_rgb, (tw, th), interpolation=interp)
    placed_a = np.clip(cv2.resize(crop_a, (tw, th), interpolation=cv2.INTER_LINEAR), 0.0, 1.0)

    px = max(0, (canvas_w - tw) // 2)
    py = max(16, min(canvas_h - th - 16, int(round(canvas_h * vertical_pos)) - th))

    rgba = np.zeros((canvas_h, canvas_w, 4), dtype=np.uint8)
    rgba[py : py + th, px : px + tw, :3] = placed_rgb
    rgba[py : py + th, px : px + tw, 3] = np.round(placed_a * 255.0).astype(np.uint8)

    # Neutral studio warm-gray backdrop (#D8D4CC) so 2K Pro model paints crisp walls/rugs/shadows around exact sofa position
    bg = np.zeros((canvas_h, canvas_w, 3), dtype=np.uint8)
    bg[:, :] = (216, 212, 204)
    floor_y = py + th
    if floor_y < canvas_h:
        bg[floor_y:, :] = (202, 197, 189)
    a3 = rgba[:, :, 3:4].astype(np.float32) / 255.0
    staged = np.clip(rgba[:, :, :3].astype(np.float32) * a3 + bg.astype(np.float32) * (1.0 - a3), 0, 255).astype(np.uint8)

    Image.fromarray(rgba, mode="RGBA").save(job["outRgbaPath"], format="PNG", compress_level=4)
    Image.fromarray(staged, mode="RGB").save(job["outStagingPath"], format="JPEG", quality=93)

    meta = {
        "canvasW": canvas_w,
        "canvasH": canvas_h,
        "bbox": [px, py, tw, th],
        "aspectRatio": ratio,
        "scaleRatio": scale_ratio,
        "verticalPos": vertical_pos,
    }
    Path(job["outMetaPath"]).write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    return {"ok": True, "meta": meta}


def _sobel_mag_u8(rgb: np.ndarray) -> np.ndarray:
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype(np.float32)
    gx = cv2.Sobel(gray, cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(gray, cv2.CV_32F, 0, 1, ksize=3)
    mag = np.sqrt(gx * gx + gy * gy)
    mmax = float(mag.max())
    if mmax > 1e-5:
        mag = (mag / mmax) * 255.0
    return np.clip(mag, 0, 255).astype(np.uint8)


def align_locked_rgba_multiscale(
    locked_rgba: np.ndarray,
    gen_rgb: np.ndarray,
    empty_room_mode: bool = False,
) -> tuple[np.ndarray, dict]:
    """Two-stage masked RGB+Sobel multi-scale alignment (immune to room plants/lamps/tables; ±1px precision)."""
    h, w = locked_rgba.shape[:2]
    if empty_room_mode:
        return locked_rgba, {
            "mode": "empty_room",
            "scale": 1.0,
            "dx": 0.0,
            "dy": 0.0,
            "templateScore": 1.0,
            "matrix": [[1.0, 0.0, 0.0], [0.0, 1.0, 0.0]],
        }

    ys, xs = np.where(locked_rgba[:, :, 3] >= 128)
    if len(xs) < 64 or len(ys) < 64:
        return locked_rgba, {
            "mode": "identity",
            "scale": 1.0,
            "dx": 0.0,
            "dy": 0.0,
            "templateScore": 0.0,
            "matrix": [[1.0, 0.0, 0.0], [0.0, 1.0, 0.0]],
        }

    x0, x1 = int(xs.min()), int(xs.max()) + 1
    y0, y1 = int(ys.min()), int(ys.max()) + 1
    bw, bh = x1 - x0, y1 - y0
    crop_rgb = locked_rgba[y0:y1, x0:x1, :3]
    crop_a = locked_rgba[y0:y1, x0:x1, 3]
    crop_grad = _sobel_mag_u8(crop_rgb)
    gen_grad = _sobel_mag_u8(gen_rgb)

    # Stage 1: Coarse search at 1/4 resolution (~512x384, <35ms)
    s1 = 0.25
    sw1 = max(128, int(round(w * s1)))
    sh1 = max(96, int(round(h * s1)))
    gen_rgb_1 = cv2.resize(gen_rgb, (sw1, sh1), interpolation=cv2.INTER_AREA)
    gen_grad_1 = cv2.resize(gen_grad, (sw1, sh1), interpolation=cv2.INTER_AREA)
    orig_cx1 = (x0 + bw * 0.5) * s1
    orig_cy1 = (y0 + bh * 0.5) * s1
    k3 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))

    best_c_obj = -2.0
    best_c = (1.0, x0 * s1, y0 * s1, -1.0)
    scales_coarse = (0.86, 0.89, 0.92, 0.95, 0.98, 1.00, 1.02, 1.05, 1.08, 1.11, 1.14)
    for sc in scales_coarse:
        tw1 = max(16, int(round(bw * s1 * sc)))
        th1 = max(16, int(round(bh * s1 * sc)))
        if tw1 >= sw1 - 2 or th1 >= sh1 - 2:
            continue
        tpl_rgb = cv2.resize(crop_rgb, (tw1, th1), interpolation=cv2.INTER_AREA)
        tpl_grad = cv2.resize(crop_grad, (tw1, th1), interpolation=cv2.INTER_AREA)
        tpl_a = cv2.resize(crop_a, (tw1, th1), interpolation=cv2.INTER_NEAREST)
        tpl_m = cv2.erode((tpl_a >= 180).astype(np.uint8), k3, iterations=1) * 255
        if int((tpl_m > 0).sum()) < 48:
            continue
        res_rgb = cv2.matchTemplate(gen_rgb_1, tpl_rgb, cv2.TM_CCOEFF_NORMED, mask=tpl_m)
        res_grad = cv2.matchTemplate(gen_grad_1, tpl_grad, cv2.TM_CCOEFF_NORMED, mask=tpl_m)
        score = 0.60 * np.nan_to_num(res_rgb, nan=-1.0, posinf=-1.0, neginf=-1.0) + 0.40 * np.nan_to_num(
            res_grad, nan=-1.0, posinf=-1.0, neginf=-1.0
        )
        # Gentle spatial prior so ties favor staying near staged origin without blocking +70~200px shifts
        rh, rw = score.shape
        yy, xx = np.mgrid[0:rh, 0:rw]
        cx_grid = xx + tw1 * 0.5
        cy_grid = yy + th1 * 0.5
        dist_pen = 0.03 * np.hypot((cx_grid - orig_cx1) / float(sw1), (cy_grid - orig_cy1) / float(sh1))
        obj = score - dist_pen
        _, max_obj, _, max_loc = cv2.minMaxLoc(obj.astype(np.float32))
        raw_sc = float(score[max_loc[1], max_loc[0]])
        if max_obj > best_c_obj:
            best_c_obj = float(max_obj)
            best_c = (sc, float(max_loc[0]), float(max_loc[1]), raw_sc)

    # Stage 2: Fine search at 1/2 resolution (~1024x768) in local ±24px window around coarse peak (±1px on 2K!)
    sc_c, lx1, ly1, _ = best_c
    s2 = 0.5
    sw2 = max(256, int(round(w * s2)))
    sh2 = max(192, int(round(h * s2)))
    gen_rgb_2 = cv2.resize(gen_rgb, (sw2, sh2), interpolation=cv2.INTER_AREA)
    gen_grad_2 = cv2.resize(gen_grad, (sw2, sh2), interpolation=cv2.INTER_AREA)
    est_x2 = int(round(lx1 * (s2 / s1)))
    est_y2 = int(round(ly1 * (s2 / s1)))
    orig_cx2 = (x0 + bw * 0.5) * s2
    orig_cy2 = (y0 + bh * 0.5) * s2

    best_f_obj = -2.0
    best_f = (sc_c, float(est_x2), float(est_y2), best_c[3])
    win_pad = 24
    for dsc in (-0.02, -0.01, 0.0, 0.01, 0.02):
        sc = round(sc_c + dsc, 3)
        if sc < 0.84 or sc > 1.16:
            continue
        tw2 = max(32, int(round(bw * s2 * sc)))
        th2 = max(32, int(round(bh * s2 * sc)))
        if tw2 >= sw2 - 2 or th2 >= sh2 - 2:
            continue
        # Center-preserving adjustment when scale changes slightly
        rx_center = est_x2 + int(round((bw * s2 * (sc_c - sc)) * 0.5))
        ry_center = est_y2 + int(round((bh * s2 * (sc_c - sc)) * 0.5))
        sx0 = max(0, rx_center - win_pad)
        sy0 = max(0, ry_center - win_pad)
        sx1 = min(sw2, rx_center + tw2 + win_pad)
        sy1 = min(sh2, ry_center + th2 + win_pad)
        if sx1 - sx0 <= tw2 or sy1 - sy0 <= th2:
            continue
        roi_rgb = gen_rgb_2[sy0:sy1, sx0:sx1]
        roi_grad = gen_grad_2[sy0:sy1, sx0:sx1]
        tpl_rgb = cv2.resize(crop_rgb, (tw2, th2), interpolation=cv2.INTER_AREA)
        tpl_grad = cv2.resize(crop_grad, (tw2, th2), interpolation=cv2.INTER_AREA)
        tpl_a = cv2.resize(crop_a, (tw2, th2), interpolation=cv2.INTER_NEAREST)
        tpl_m = cv2.erode((tpl_a >= 180).astype(np.uint8), k3, iterations=1) * 255
        if int((tpl_m > 0).sum()) < 100:
            continue
        res_rgb = cv2.matchTemplate(roi_rgb, tpl_rgb, cv2.TM_CCOEFF_NORMED, mask=tpl_m)
        res_grad = cv2.matchTemplate(roi_grad, tpl_grad, cv2.TM_CCOEFF_NORMED, mask=tpl_m)
        score = 0.60 * np.nan_to_num(res_rgb, nan=-1.0, posinf=-1.0, neginf=-1.0) + 0.40 * np.nan_to_num(
            res_grad, nan=-1.0, posinf=-1.0, neginf=-1.0
        )
        rh, rw = score.shape
        yy, xx = np.mgrid[0:rh, 0:rw]
        cx_grid = (sx0 + xx) + tw2 * 0.5
        cy_grid = (sy0 + yy) + th2 * 0.5
        dist_pen = 0.025 * np.hypot((cx_grid - orig_cx2) / float(sw2), (cy_grid - orig_cy2) / float(sh2))
        obj = score - dist_pen
        _, max_obj, _, max_loc = cv2.minMaxLoc(obj.astype(np.float32))
        raw_sc = float(score[max_loc[1], max_loc[0]])
        if max_obj > best_f_obj:
            best_f_obj = float(max_obj)
            best_f = (sc, float(sx0 + max_loc[0]), float(sy0 + max_loc[1]), raw_sc)

    best_sc, tx2, ty2, best_score = best_f
    target_x0 = tx2 / s2
    target_y0 = ty2 / s2
    # Affine mapping: x' = best_sc * (x - x0) + target_x0 = best_sc * x + (target_x0 - best_sc * x0)
    m02 = target_x0 - best_sc * float(x0)
    m12 = target_y0 - best_sc * float(y0)
    dx_center = (target_x0 + bw * best_sc * 0.5) - (x0 + bw * 0.5)
    dy_center = (target_y0 + bh * best_sc * 0.5) - (y0 + bh * 0.5)

    if best_score >= 0.36 and (abs(best_sc - 1.0) > 1e-3 or abs(dx_center) > 1.0 or abs(dy_center) > 1.0):
        M_full = np.array([[best_sc, 0.0, m02], [0.0, best_sc, m12]], dtype=np.float32)
        aligned = cv2.warpAffine(
            locked_rgba,
            M_full,
            (w, h),
            flags=cv2.INTER_LANCZOS4,
            borderMode=cv2.BORDER_CONSTANT,
            borderValue=(0, 0, 0, 0),
        )
        return aligned, {
            "mode": "multiscale_aligned",
            "scale": round(float(best_sc), 4),
            "dx": round(float(dx_center), 1),
            "dy": round(float(dy_center), 1),
            "templateScore": round(float(best_score), 4),
            "matrix": [[round(float(best_sc), 6), 0.0, round(float(m02), 3)], [0.0, round(float(best_sc), 6), round(float(m12), 3)]],
        }

    return locked_rgba, {
        "mode": "identity",
        "scale": 1.0,
        "dx": 0.0,
        "dy": 0.0,
        "templateScore": round(float(best_score), 4),
        "matrix": [[1.0, 0.0, 0.0], [0.0, 1.0, 0.0]],
    }


def build_contact_shadow_multiplier(alpha_f: np.ndarray) -> np.ndarray:
    """Create a physically grounded dual-band floor ambient-occlusion contact shadow strictly below the sofa base."""
    h, w = alpha_f.shape
    bin_m = (alpha_f >= 0.5).astype(np.uint8)
    ys, xs = np.where(bin_m > 0)
    if len(ys) < 20:
        return np.ones((h, w, 1), dtype=np.float32)

    bottom_edge = np.zeros((h, w), dtype=np.float32)
    y_max_global = int(ys.max())
    y_min_global = int(ys.min())
    base_threshold = y_max_global - max(18, int((y_max_global - y_min_global) * 0.14))

    rev = bin_m[::-1, :]
    has_col = rev.any(axis=0)
    bottom_y = (h - 1) - np.argmax(rev, axis=0)
    for x in np.where(has_col)[0]:
        by = int(bottom_y[x])
        if by >= base_threshold:
            y_end = min(h, by + 5)
            bottom_edge[max(0, by - 1) : y_end, x] = 1.0

    M_tight = np.array([[1, 0, 0], [0, 1, 3]], dtype=np.float32)
    M_wide = np.array([[1, 0, 0], [0, 1, 10]], dtype=np.float32)
    tight_band = cv2.warpAffine(bottom_edge, M_tight, (w, h), borderValue=0)
    wide_band = cv2.warpAffine(bottom_edge, M_wide, (w, h), borderValue=0)

    tight_blur = cv2.GaussianBlur(tight_band, (0, 0), sigmaX=7.0, sigmaY=3.2)
    wide_blur = cv2.GaussianBlur(wide_band, (0, 0), sigmaX=24.0, sigmaY=10.5)
    if tight_blur.max() > 1e-5:
        tight_blur /= tight_blur.max()
    if wide_blur.max() > 1e-5:
        wide_blur /= wide_blur.max()

    outside = 1.0 - np.clip(alpha_f, 0.0, 1.0)
    shadow_strength = np.clip(tight_blur * 0.36 + wide_blur * 0.16, 0.0, 0.46) * outside
    mult = (1.0 - shadow_strength)[:, :, None].astype(np.float32)
    return mult


def frequency_separated_relight(orig_rgb: np.ndarray, gen_rgb: np.ndarray, alpha_f: np.ndarray, strength: float) -> np.ndarray:
    """Keep 100.0% original high/mid-frequency fabric threads untouched; gently harmonize ultra-low-freq ambient light."""
    strength = float(max(0.0, min(0.30, strength)))
    if strength <= 0.001:
        return orig_rgb.copy()

    mask = (alpha_f >= 0.45).astype(np.float32)[:, :, None]
    orig_f = orig_rgb.astype(np.float32)
    gen_f = gen_rgb.astype(np.float32)

    sigma = 42.0
    m_blur = np.maximum(cv2.GaussianBlur(mask[:, :, 0], (0, 0), sigmaX=sigma, sigmaY=sigma)[:, :, None], 1e-4)
    orig_low = cv2.GaussianBlur(orig_f * mask, (0, 0), sigmaX=sigma, sigmaY=sigma) / m_blur
    gen_low = cv2.GaussianBlur(gen_f * mask, (0, 0), sigmaX=sigma, sigmaY=sigma) / m_blur

    ratio = np.clip(gen_low / np.maximum(orig_low, 26.0), 0.88, 1.12)
    gain = 1.0 + strength * (ratio - 1.0)
    relit = np.clip(orig_f * gain, 0.0, 255.0).astype(np.uint8)
    return relit


def do_fuse(job: dict) -> dict:
    model_path = Path(job.get("modelPath") or DEFAULT_MODEL_PATH)
    meta = json.loads(Path(job["metaPath"]).read_text(encoding="utf-8"))
    canvas_w = int(meta["canvasW"])
    canvas_h = int(meta["canvasH"])
    empty_room_mode = bool(job.get("emptyRoomMode"))

    locked_rgba = np.array(Image.open(job["lockedRgbaPath"]).convert("RGBA"), dtype=np.uint8)
    gen_im = ImageOps.exif_transpose(Image.open(job["generatedRoomPath"])).convert("RGB")
    if gen_im.size != (canvas_w, canvas_h):
        gen_im = gen_im.resize((canvas_w, canvas_h), Image.Resampling.LANCZOS)
    gen_rgb = np.array(gen_im, dtype=np.uint8)

    aligned_rgba, align_info = align_locked_rgba_multiscale(locked_rgba, gen_rgb, empty_room_mode=empty_room_mode)
    orig_rgb = aligned_rgba[:, :, :3]
    alpha_f = aligned_rgba[:, :, 3].astype(np.float32) / 255.0

    bg_room = gen_rgb.copy()
    healed_px = 0
    protruding_ratio = 0.0

    if not empty_room_mode:
        sess = create_isnet_session(model_path)
        gen_alpha = run_isnet_alpha(sess, gen_rgb)

        ys, _ = np.where(alpha_f >= 0.45)
        locked_bin = (alpha_f >= 0.20).astype(np.uint8)
        locked_area = int(locked_bin.sum())
        if len(ys) > 20 and locked_area > 100:
            y_bottom = int(ys.max())
            locked_dil = cv2.dilate(locked_bin, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
            near_band = cv2.dilate(locked_dil, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (131, 131)))

            # Only flag protruding foreground pixels whose color matches the nearby locked sofa upholstery!
            nearest_sofa_rgb = propagate_nearest_rgb(orig_rgb, (alpha_f >= 0.85).astype(np.uint8))
            color_dist = np.linalg.norm(gen_rgb.astype(np.float32) - nearest_sofa_rgb.astype(np.float32), axis=2)

            protruding = (
                (gen_alpha >= 0.42)
                & (locked_dil == 0)
                & (near_band > 0)
                & (color_dist <= 44.0)
            ).astype(np.uint8)
            shadow_cut_y = max(0, y_bottom - 18)
            protruding[shadow_cut_y:, :] = 0

            healed_px = int(protruding.sum())
            protruding_ratio = float(healed_px) / float(locked_area)
            align_info["alignedIou"] = round(max(0.0, 1.0 - protruding_ratio), 4)

            # Quality gate: if Gemini drastically shifted/morphed the sofa, trigger zero-sofa empty-room fallback!
            if align_info["templateScore"] < 0.38 or protruding_ratio > 0.085:
                return {
                    "ok": False,
                    "needsEmptyRoomFallback": True,
                    "protrudingRatio": round(protruding_ratio, 4),
                    "healedProtrudingPixels": healed_px,
                    "align": align_info,
                }

            # Pure-exterior-only background healing (0% interior sofa color can bleed outward!)
            if healed_px >= 16:
                all_sofa_zone = ((alpha_f >= 0.03) | (protruding > 0)).astype(np.uint8)
                clean_ext_fill = propagate_nearest_rgb(gen_rgb, (all_sofa_zone == 0).astype(np.uint8))
                bg_work = gen_rgb.copy()
                # Replace interior sofa zone in bg_work with clean exterior wall/rug color BEFORE TELEA inpaint!
                bg_work[alpha_f >= 0.03] = clean_ext_fill[alpha_f >= 0.03]
                heal_mask = cv2.dilate(protruding, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))) * 255
                healed_work = cv2.inpaint(bg_work, heal_mask, 5, cv2.INPAINT_TELEA)
                bg_room[heal_mask > 0] = healed_work[heal_mask > 0]
    else:
        align_info["alignedIou"] = 1.0

    # Reinforce grounded physical floor contact shadow beneath the sofa base
    shadow_mult = build_contact_shadow_multiplier(alpha_f)
    bg_shadowed = np.clip(bg_room.astype(np.float32) * shadow_mult, 0.0, 255.0)

    # Frequency-separated relight: 100.0% original high/mid-freq fabric threads locked!
    relight_strength = float(job.get("relightStrength") if job.get("relightStrength") is not None else 0.15)
    relit_orig = frequency_separated_relight(orig_rgb, gen_rgb, alpha_f, relight_strength)

    # Direct crisp alpha composite (ZERO second erosion!)
    a3 = alpha_f[:, :, None]
    final_rgb = np.clip(relit_orig.astype(np.float32) * a3 + bg_shadowed * (1.0 - a3), 0.0, 255.0).astype(np.uint8)

    out_path = str(job["outFinalPath"])
    if out_path.lower().endswith(".png"):
        Image.fromarray(final_rgb, mode="RGB").save(out_path, format="PNG", compress_level=4)
    else:
        Image.fromarray(final_rgb, mode="RGB").save(out_path, format="JPEG", quality=95, subsampling=0)

    return {
        "ok": True,
        "width": canvas_w,
        "height": canvas_h,
        "relightStrength": relight_strength,
        "healedProtrudingPixels": healed_px,
        "protrudingRatio": round(protruding_ratio, 4),
        "emptyRoomFallbackUsed": empty_room_mode,
        "align": align_info,
    }


def do_white_bg(job: dict) -> dict:
    """2-second 100%-pixel-locked 2K pure #FFFFFF Amazon/Walmart packshot (0% AI redraw of sofa fabric)."""
    model_path = Path(job.get("modelPath") or DEFAULT_MODEL_PATH)
    sess = create_isnet_session(model_path)

    rgb = load_rgb(job["productPath"])
    raw_alpha = run_isnet_alpha(sess, rgb)
    clean_rgb, alpha = refine_foreground_matte(rgb, raw_alpha)

    ys, xs = np.where(alpha >= 0.25)
    if len(xs) < 32 or len(ys) < 32:
        raise RuntimeError("未能从原图中检测到清晰的家具主体，请确认原图完整包含产品")
    x0, x1 = int(xs.min()), int(xs.max()) + 1
    y0, y1 = int(ys.min()), int(ys.max()) + 1
    pad = 4
    h, w = rgb.shape[:2]
    x0, y0 = max(0, x0 - pad), max(0, y0 - pad)
    x1, y1 = min(w, x1 + pad), min(h, y1 + pad)

    crop_rgb = clean_rgb[y0:y1, x0:x1].copy()
    crop_a = alpha[y0:y1, x0:x1]

    # Optional gentle warm showroom light neutralization for light neutral fabrics (preserves 100% L* weave)
    if bool(job.get("neutralizeWarmCast")):
        core = crop_a >= 0.90
        if int(core.sum()) >= 200:
            lab_f = cv2.cvtColor(crop_rgb, cv2.COLOR_RGB2LAB).astype(np.float32)
            med_l = float(np.median(lab_f[:, :, 0][core]))
            med_a = float(np.median(lab_f[:, :, 1][core]))
            med_b = float(np.median(lab_f[:, :, 2][core]))
            chroma = math.hypot(med_a - 128.0, med_b - 128.0)
            if med_l >= 145.0 and chroma <= 22.0 and med_b > 142.0:
                shift_b = (131.0 - med_b) * 0.30
                lab_f[:, :, 2] = np.clip(lab_f[:, :, 2] + shift_b * np.clip(crop_a, 0.0, 1.0), 0.0, 255.0)
                crop_rgb = cv2.cvtColor(lab_f.astype(np.uint8), cv2.COLOR_LAB2RGB)

    cw_src, ch_src = crop_rgb.shape[1], crop_rgb.shape[0]
    ratio = str(job.get("aspectRatio") or "1:1").strip()
    canvas_w, canvas_h = ASPECT_CANVAS_2K.get(ratio, (2048, 2048))
    scale_ratio = float(job.get("scaleRatio") or 0.84)
    scale_ratio = max(0.55, min(0.88, scale_ratio))
    vertical_pos = float(job.get("verticalPos") or 0.0)

    max_w = int(round(canvas_w * scale_ratio))
    max_h = int(round(canvas_h * min(0.82, scale_ratio)))
    s = min(max_w / float(cw_src), max_h / float(ch_src))
    tw = max(64, int(round(cw_src * s)))
    th = max(64, int(round(cw_src * 0 + ch_src * s)))

    interp = cv2.INTER_AREA if s < 1.0 else cv2.INTER_LANCZOS4
    placed_rgb = cv2.resize(crop_rgb, (tw, th), interpolation=interp)
    placed_a = np.clip(cv2.resize(crop_a, (tw, th), interpolation=cv2.INTER_LINEAR), 0.0, 1.0).astype(np.float32)

    px = max(0, (canvas_w - tw) // 2)
    if vertical_pos > 0.1:
        py = max(16, min(canvas_h - th - 24, int(round(canvas_h * max(0.55, min(0.90, vertical_pos)))) - th))
    else:
        # Amazon/Walmart hero packshot optical centering (slightly below dead-center for grounded floor shadow balance)
        py = max(16, min(canvas_h - th - 28, int(round((canvas_h - th) * 0.54))))

    full_rgb = np.full((canvas_h, canvas_w, 3), 255, dtype=np.uint8)
    full_a = np.zeros((canvas_h, canvas_w), dtype=np.float32)
    full_rgb[py : py + th, px : px + tw] = placed_rgb
    full_a[py : py + th, px : px + tw] = placed_a

    # Pure #FFFFFF backdrop with soft grounded floor contact shadow strictly inside 16px safe margin
    shadow_mult = build_contact_shadow_multiplier(full_a)
    shadow_mult = 1.0 - (1.0 - shadow_mult) * 0.72
    shadow_mult[:16, :, :] = 1.0
    shadow_mult[-16:, :, :] = 1.0
    shadow_mult[:, :16, :] = 1.0
    shadow_mult[:, -16:, :] = 1.0

    bg_white = np.clip(np.full((canvas_h, canvas_w, 3), 255.0, dtype=np.float32) * shadow_mult, 0.0, 255.0)
    a3 = full_a[:, :, None]
    final_rgb = np.clip(full_rgb.astype(np.float32) * a3 + bg_white * (1.0 - a3), 0.0, 255.0).astype(np.uint8)

    out_path = str(job["outFinalPath"])
    if out_path.lower().endswith(".png"):
        Image.fromarray(final_rgb, mode="RGB").save(out_path, format="PNG", compress_level=4)
    else:
        Image.fromarray(final_rgb, mode="RGB").save(out_path, format="JPEG", quality=96, subsampling=0)

    return {
        "ok": True,
        "width": canvas_w,
        "height": canvas_h,
        "pureWhiteBg": True,
        "relightStrength": 0.0,
        "healedProtrudingPixels": 0,
        "protrudingRatio": 0.0,
        "emptyRoomFallbackUsed": False,
        "align": {"mode": "pure_white_exact", "scale": 1.0, "dx": 0.0, "dy": 0.0, "alignedIou": 1.0},
    }


def do_extract_fabric(job: dict) -> dict:
    """Extract lossless 512x512 1:1 macro fabric weave patch + deterministic CIE Lab / HEX / weave fingerprint."""
    source_path = str(job.get("sourcePath") or job.get("productPath") or "").strip()
    out_patch_path = str(job.get("outPatchPath") or "").strip()
    is_swatch = bool(job.get("isSwatch"))
    if not source_path or not Path(source_path).is_file():
        raise FileNotFoundError(f"原图不存在：{source_path}")

    rgb = load_rgb(source_path)
    h, w = rgb.shape[:2]

    if is_swatch:
        my0, my1 = int(round(h * 0.08)), max(int(round(h * 0.92)), int(round(h * 0.08)) + 8)
        mx0, mx1 = int(round(w * 0.08)), max(int(round(w * 0.92)), int(round(w * 0.08)) + 8)
        valid_mask = np.zeros((h, w), dtype=np.uint8)
        valid_mask[my0:my1, mx0:mx1] = 1
    else:
        model_path = Path(job.get("modelPath") or DEFAULT_MODEL_PATH)
        sess = create_isnet_session(model_path)
        raw_alpha = run_isnet_alpha(sess, rgb)
        fg_ratio = float((raw_alpha >= 0.60).mean())
        if fg_ratio < 0.025:
            return {"ok": False, "skip": True, "reason": "no_salient_furniture"}
        erode_r = max(5, min(h, w) // 32)
        k_er = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (erode_r * 2 + 1, erode_r * 2 + 1))
        valid_mask = cv2.erode((raw_alpha >= 0.94).astype(np.uint8), k_er, iterations=1)
        if int(valid_mask.sum()) < 600:
            k_sm = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
            valid_mask = cv2.erode((raw_alpha >= 0.84).astype(np.uint8), k_sm, iterations=1)
        if int(valid_mask.sum()) < 200:
            return {"ok": False, "skip": True, "reason": "interior_mask_too_small"}

    lab_f = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).astype(np.float32)
    l_ch = lab_f[:, :, 0]
    a_ch = lab_f[:, :, 1]
    b_ch = lab_f[:, :, 2]

    in_sel = valid_mask > 0
    l_vals = l_ch[in_sel]
    p25, p82 = np.percentile(l_vals, [25.0, 82.0])
    mid_sel = in_sel & (l_ch >= p25) & (l_ch <= p82)
    if int(mid_sel.sum()) < 100:
        mid_sel = in_sel

    med_l_cv = float(np.median(l_ch[mid_sel]))
    med_a_cv = float(np.median(a_ch[mid_sel]))
    med_b_cv = float(np.median(b_ch[mid_sel]))
    std_a_cv = float(np.std(a_ch[mid_sel]))
    std_b_cv = float(np.std(b_ch[mid_sel]))

    med_r = int(round(float(np.median(rgb[:, :, 0][mid_sel]))))
    med_g = int(round(float(np.median(rgb[:, :, 1][mid_sel]))))
    med_b_rgb = int(round(float(np.median(rgb[:, :, 2][mid_sel]))))
    hex_str = f"#{med_r:02X}{med_g:02X}{med_b_rgb:02X}"

    l_cie = round(med_l_cv * 100.0 / 255.0, 1)
    a_cie = round(med_a_cv - 128.0, 1)
    b_cie = round(med_b_cv - 128.0, 1)

    l_cie_img = l_ch * (100.0 / 255.0)
    hp = l_cie_img - cv2.GaussianBlur(l_cie_img, (0, 0), sigmaX=2.2, sigmaY=2.2)
    hf_std = float(np.std(hp[mid_sel]))
    gx = cv2.Sobel(hp, cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(hp, cv2.CV_32F, 0, 1, ksize=3)
    gx_e = float(np.mean(np.abs(gx[mid_sel])))
    gy_e = float(np.mean(np.abs(gy[mid_sel])))
    aniso = float(max(gx_e, gy_e) / max(min(gx_e, gy_e), 1e-4))

    if aniso >= 1.48 and hf_std >= 1.6:
        weave_desc = "distinct directional ribbed/corduroy wale upholstery weave"
    elif hf_std >= 2.6:
        weave_desc = "high-relief tactile nubby bouclé / heavy textured chenille weave"
    elif hf_std >= 1.25:
        weave_desc = "visible fine-yarn woven chenille / slub linen upholstery weave"
    else:
        weave_desc = "tightly-woven smooth matte technical fabric / micro-velvet upholstery (strictly matte diffuse, zero leather or vinyl shine)"

    ys, xs = np.where(in_sel)
    by0, by1 = int(ys.min()), int(ys.max()) + 1
    bx0, bx1 = int(xs.min()), int(xs.max()) + 1
    bw, bh = bx1 - bx0, by1 - by0
    patch_side = min(512, max(128, int(round(min(bw, bh) * (0.78 if is_swatch else 0.34)))))
    patch_side = min(patch_side, h, w)

    l_low = cv2.GaussianBlur(l_ch, (0, 0), sigmaX=18.0, sigmaY=18.0)
    best_score = -1e9
    best_box = (
        max(0, min(w - patch_side, bx0 + (bw - patch_side) // 2)),
        max(0, min(h - patch_side, by0 + (bh - patch_side) // 2)),
    )

    xs_cand = np.linspace(max(0, bx0), max(0, min(w - patch_side, bx1 - patch_side)), num=7, dtype=int)
    ys_cand = np.linspace(max(0, by0), max(0, min(h - patch_side, by1 - patch_side)), num=7, dtype=int)

    for cy in np.unique(ys_cand):
        for cx in np.unique(xs_cand):
            cy_i, cx_i = int(cy), int(cx)
            m_win = valid_mask[cy_i : cy_i + patch_side, cx_i : cx_i + patch_side]
            cov = float(m_win.mean())
            if cov < 0.72:
                continue
            a_win = a_ch[cy_i : cy_i + patch_side, cx_i : cx_i + patch_side]
            b_win = b_ch[cy_i : cy_i + patch_side, cx_i : cx_i + patch_side]
            ll_win = l_low[cy_i : cy_i + patch_side, cx_i : cx_i + patch_side]
            hp_win = hp[cy_i : cy_i + patch_side, cx_i : cx_i + patch_side]

            chroma_dev = math.hypot(float(a_win.mean()) - med_a_cv, float(b_win.mean()) - med_b_cv)
            illum_std = float(ll_win.std())
            tex_detail = min(5.0, float(hp_win.std()))
            cov_bonus = 40.0 if cov >= 0.96 else cov * 25.0
            score = cov_bonus + tex_detail * 2.2 - chroma_dev * 1.8 - illum_std * 0.45
            if score > best_score:
                best_score = score
                best_box = (cx_i, cy_i)

    px0, py0 = best_box
    patch_rgb = rgb[py0 : py0 + patch_side, px0 : px0 + patch_side]
    if patch_rgb.shape[0] != 512 or patch_rgb.shape[1] != 512:
        patch_512 = cv2.resize(patch_rgb, (512, 512), interpolation=cv2.INTER_LANCZOS4)
        if patch_side < 320:
            blur = cv2.GaussianBlur(patch_512.astype(np.float32), (0, 0), sigmaX=0.9, sigmaY=0.9)
            patch_512 = np.clip(patch_512.astype(np.float32) * 1.12 - blur * 0.12, 0.0, 255.0).astype(np.uint8)
    else:
        patch_512 = patch_rgb

    if out_patch_path:
        Path(out_patch_path).parent.mkdir(parents=True, exist_ok=True)
        Image.fromarray(patch_512, mode="RGB").save(out_patch_path, format="PNG", compress_level=3)

    prompt_spec_en = (
        "[MANDATORY 1:1 MACRO FABRIC WEAVE & CIE LAB COLOR LOCK]\n"
        "- The final attached lossless 512x512 reference image is a 1:1 macro weave swatch of OUR EXACT upholstery fabric. "
        "Reproduce this exact thread weave, rib/wale pitch, tactile fiber depth, and matte diffuse reflectance across 100% of the hero furniture upholstery "
        "(STRICTLY ZERO waxy plastic smoothing, ZERO leather/vinyl specular shine).\n"
        f"- Locked measured upholstery color fingerprint: sRGB {hex_str} (CIE Lab L*={l_cie}, a*={a_cie}, b*={b_cie}; surface: {weave_desc}). "
        "Maintain exact dye hue and saturation under natural daylight with zero yellow, orange, or cool-blue color cast drift."
    )

    return {
        "ok": True,
        "patchPath": out_patch_path,
        "patchSourceSide": int(patch_side),
        "isSwatch": is_swatch,
        "fingerprint": {
            "hex": hex_str,
            "rgb": [med_r, med_g, med_b_rgb],
            "lab": [l_cie, a_cie, b_cie],
            "labCv": [round(med_l_cv, 2), round(med_a_cv, 2), round(med_b_cv, 2)],
            "labStdCv": [round(std_a_cv, 2), round(std_b_cv, 2)],
            "hfStd": round(hf_std, 3),
            "anisotropy": round(aniso, 3),
            "weaveDesc": weave_desc,
            "promptSpecEn": prompt_spec_en,
        },
    }


def do_lock_color(job: dict) -> dict:
    """Chroma-gated post-generation CIE Lab color anchoring + subtle anti-plastic textile micro-grain lock."""
    gen_path = str(job.get("genPath") or "").strip()
    out_path = str(job.get("outPath") or gen_path).strip()
    target_lab = job.get("targetLabCv")
    if not gen_path or not Path(gen_path).is_file() or not isinstance(target_lab, list) or len(target_lab) < 3:
        return {"ok": True, "applied": False, "reason": "missing_inputs"}

    target_a = float(target_lab[1])
    target_b = float(target_lab[2])
    target_hf = float(job.get("targetHfStd") or 0.0)
    strength = max(0.0, min(0.95, float(job.get("strength") if job.get("strength") is not None else 0.82)))

    gen_rgb = load_rgb(gen_path)
    model_path = Path(job.get("modelPath") or DEFAULT_MODEL_PATH)
    sess = create_isnet_session(model_path)
    gen_alpha = run_isnet_alpha(sess, gen_rgb)

    if float((gen_alpha >= 0.60).mean()) < 0.03:
        if out_path != gen_path:
            Image.fromarray(gen_rgb, mode="RGB").save(out_path, format="JPEG", quality=95, subsampling=0)
        return {"ok": True, "applied": False, "reason": "no_foreground"}

    gen_lab = cv2.cvtColor(gen_rgb, cv2.COLOR_RGB2LAB).astype(np.float32)
    delta_ab = np.hypot(gen_lab[:, :, 1] - target_a, gen_lab[:, :, 2] - target_b)

    # Strict chromatic gate: ONLY calibrate pixels already in the sofa upholstery color family (protects skin, wood, plants, accent pillows)
    core = (gen_alpha >= 0.72) & (delta_ab <= 18.0) & (gen_lab[:, :, 0] >= 24.0) & (gen_lab[:, :, 0] <= 245.0)
    if int(core.sum()) < 400:
        if out_path != gen_path:
            Image.fromarray(gen_rgb, mode="RGB").save(out_path, format="JPEG", quality=95, subsampling=0)
        return {"ok": True, "applied": False, "reason": "no_matching_upholstery_core"}

    cur_a = float(np.median(gen_lab[:, :, 1][core]))
    cur_b = float(np.median(gen_lab[:, :, 2][core]))
    da = float(np.clip((target_a - cur_a) * strength, -11.0, 11.0))
    db = float(np.clip((target_b - cur_b) * strength, -11.0, 11.0))

    # Smooth quartic chromatic gate: 100% inside sofa upholstery, ~0% on contrasting skin/wood/foliage/pillows
    w_px = np.clip(gen_alpha, 0.0, 1.0) * np.exp(-np.power(delta_ab / 17.0, 4.0))
    w_px = cv2.GaussianBlur(w_px.astype(np.float32), (0, 0), sigmaX=1.5, sigmaY=1.5)

    # Preserve 100% of L* 3D lighting & shadows; lock ONLY chromaticity a*, b*
    gen_lab[:, :, 1] = np.clip(gen_lab[:, :, 1] + da * w_px, 0.0, 255.0)
    gen_lab[:, :, 2] = np.clip(gen_lab[:, :, 2] + db * w_px, 0.0, 255.0)

    # Subtle anti-plastic textile micro-grain restoration if AI over-smoothed the upholstery
    grain_added = 0.0
    if target_hf >= 1.3:
        l_cie_gen = gen_lab[:, :, 0] * (100.0 / 255.0)
        hp_gen = l_cie_gen - cv2.GaussianBlur(l_cie_gen, (0, 0), sigmaX=2.2, sigmaY=2.2)
        strong_sel = w_px >= 0.65
        if int(strong_sel.sum()) >= 400:
            cur_hf = float(np.std(hp_gen[strong_sel]))
            if cur_hf < target_hf * 0.78:
                amp = min(1.6, (target_hf - cur_hf) * 0.55)
                rng = np.random.default_rng(42)
                noise = rng.normal(0.0, 1.0, size=gen_lab.shape[:2]).astype(np.float32)
                band = cv2.GaussianBlur(noise, (0, 0), sigmaX=0.8, sigmaY=0.8) - cv2.GaussianBlur(
                    noise, (0, 0), sigmaX=2.4, sigmaY=2.4
                )
                b_std = float(band.std())
                if b_std > 1e-5:
                    band = (band / b_std) * (amp * 2.55)
                    mid_mask = ((gen_lab[:, :, 0] >= 28.0) & (gen_lab[:, :, 0] <= 242.0)).astype(np.float32)
                    gen_lab[:, :, 0] = np.clip(gen_lab[:, :, 0] + band * w_px * mid_mask, 0.0, 255.0)
                    grain_added = round(amp, 3)

    final_rgb = cv2.cvtColor(gen_lab.astype(np.uint8), cv2.COLOR_LAB2RGB)
    if out_path.lower().endswith(".png"):
        Image.fromarray(final_rgb, mode="RGB").save(out_path, format="PNG", compress_level=4)
    else:
        Image.fromarray(final_rgb, mode="RGB").save(out_path, format="JPEG", quality=95, subsampling=0)

    return {
        "ok": True,
        "applied": True,
        "shiftLab": [round(da, 2), round(db, 2)],
        "beforeLabAb": [round(cur_a, 2), round(cur_b, 2)],
        "targetLabAb": [round(target_a, 2), round(target_b, 2)],
        "grainAdded": grain_added,
    }


def main() -> None:
    if len(sys.argv) < 3:
        print(json.dumps({"ok": False, "error": "Usage: amzssa_pixel_lock_worker.py <stage|fuse|white_bg|extract_fabric|lock_color> <job.json>"}))
        sys.exit(2)
    mode = sys.argv[1].strip().lower()
    job = json.loads(Path(sys.argv[2]).read_text(encoding="utf-8"))
    if mode == "stage":
        out = do_stage(job)
    elif mode == "fuse":
        out = do_fuse(job)
    elif mode == "white_bg":
        out = do_white_bg(job)
    elif mode == "extract_fabric":
        out = do_extract_fabric(job)
    elif mode == "lock_color":
        out = do_lock_color(job)
    else:
        raise ValueError(f"Unsupported mode: {mode}")
    print(json.dumps(out, ensure_ascii=False))


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(json.dumps({"ok": False, "error": str(exc)}, ensure_ascii=False))
        sys.exit(1)
