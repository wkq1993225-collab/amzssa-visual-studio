#!/usr/bin/env python3
"""Zero-dependency Excel (.xlsx) parser for AMZSSA SKU 5D Master Archiving Workbook.

Usage:
    python amzssa_sku_excel_parser.py <path-to-xlsx>

Outputs UTF-8 JSON:
    {"ok": true, "sheetName": "...", "rows": [...]}
"""

from __future__ import annotations

import json
import re
import sys
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

NS_MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
NS_REL_DOC = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
NS_REL_PKG = "http://schemas.openxmlformats.org/package/2006/relationships"


def _col_letters(cell_ref: str) -> str:
    m = re.match(r"^([A-Za-z]+)", str(cell_ref or "").strip())
    return m.group(1).upper() if m else ""


def _parse_float(val: object) -> float:
    if val is None:
        return 0.0
    s = str(val).strip()
    if not s:
        return 0.0
    m = re.search(r"-?\d+(?:\.\d+)?", s)
    if not m:
        return 0.0
    try:
        n = float(m.group(0))
        if n < 0:
            return 0.0
        return round(n, 2)
    except Exception:
        return 0.0


def _parse_int(val: object) -> int:
    f = _parse_float(val)
    return int(round(f)) if f > 0 else 0


def _infer_category(sub_cat: str, name: str, l: float, w: float, h: float) -> str:
    joined = f"{sub_cat} {name}".lower()
    if any(k in joined for k in ("床垫", "topper", "mattress", "垫层", "薄垫")):
        return "mattress"
    if h > 0 and h <= 45 and l >= 170 and w >= 80 and not any(k in joined for k in ("沙发", "sofa", "凳", "ottoman")):
        return "mattress"
    return "sofa"


def _find_target_sheet_path(zf: zipfile.ZipFile) -> tuple[str, str]:
    names = set(zf.namelist())
    sheet_name = "Sheet1"
    target_path = "xl/worksheets/sheet1.xml"

    if "xl/workbook.xml" not in names:
        return sheet_name, target_path

    rel_map: dict[str, str] = {}
    if "xl/_rels/workbook.xml.rels" in names:
        rels_root = ET.fromstring(zf.read("xl/_rels/workbook.xml.rels"))
        for rel in rels_root.findall(f"{{{NS_REL_PKG}}}Relationship"):
            rid = rel.attrib.get("Id", "")
            tgt = rel.attrib.get("Target", "").lstrip("/")
            if rid and tgt:
                if not tgt.startswith("xl/"):
                    tgt = f"xl/{tgt}"
                rel_map[rid] = tgt

    wb_root = ET.fromstring(zf.read("xl/workbook.xml"))
    sheets = wb_root.findall(f".//{{{NS_MAIN}}}sheets/{{{NS_MAIN}}}sheet")
    chosen = None
    for s in sheets:
        nm = s.attrib.get("name", "")
        if "SKU" in nm.upper() or "五维" in nm or "建档总表" in nm or nm.startswith("01_"):
            chosen = s
            break
    if chosen is None and sheets:
        chosen = sheets[0]

    if chosen is not None:
        sheet_name = chosen.attrib.get("name", sheet_name)
        rid = chosen.attrib.get(f"{{{NS_REL_DOC}}}id", "")
        if rid and rid in rel_map and rel_map[rid] in names:
            target_path = rel_map[rid]

    if target_path not in names:
        for cand in sorted(names):
            if cand.startswith("xl/worksheets/sheet") and cand.endswith(".xml"):
                target_path = cand
                break
    return sheet_name, target_path


def _load_shared_strings(zf: zipfile.ZipFile) -> list[str]:
    if "xl/sharedStrings.xml" not in zf.namelist():
        return []
    root = ET.fromstring(zf.read("xl/sharedStrings.xml"))
    out: list[str] = []
    for si in root.findall(f"{{{NS_MAIN}}}si"):
        out.append("".join(si.itertext()))
    return out


def parse_sku_excel(xlsx_path: Path) -> dict:
    if not xlsx_path.is_file():
        return {"ok": False, "error": f"文件不存在：{xlsx_path}"}

    with zipfile.ZipFile(xlsx_path, "r") as zf:
        sheet_name, sheet_path = _find_target_sheet_path(zf)
        shared_strings = _load_shared_strings(zf)
        sheet_root = ET.fromstring(zf.read(sheet_path))

    raw_rows: list[tuple[int, dict[str, str]]] = []
    for row_el in sheet_root.findall(f".//{{{NS_MAIN}}}sheetData/{{{NS_MAIN}}}row"):
        try:
            rnum = int(row_el.attrib.get("r", "0"))
        except Exception:
            rnum = 0
        cells: dict[str, str] = {}
        for c_el in row_el.findall(f"{{{NS_MAIN}}}c"):
            col = _col_letters(c_el.attrib.get("r", ""))
            if not col:
                continue
            ctype = c_el.attrib.get("t", "")
            val = ""
            if ctype == "s":
                v_el = c_el.find(f"{{{NS_MAIN}}}v")
                if v_el is not None and v_el.text is not None:
                    try:
                        idx = int(v_el.text.strip())
                        if 0 <= idx < len(shared_strings):
                            val = shared_strings[idx]
                    except Exception:
                        val = ""
            elif ctype == "inlineStr":
                is_el = c_el.find(f"{{{NS_MAIN}}}is")
                if is_el is not None:
                    val = "".join(is_el.itertext())
            elif ctype == "b":
                v_el = c_el.find(f"{{{NS_MAIN}}}v")
                val = "TRUE" if (v_el is not None and v_el.text == "1") else "FALSE"
            else:
                v_el = c_el.find(f"{{{NS_MAIN}}}v")
                if v_el is not None and v_el.text is not None:
                    val = v_el.text
            val = str(val or "").strip()
            if val:
                cells[col] = val
        if cells:
            raw_rows.append((rnum, cells))

    # Locate header row (defaults to row 4 in standard AMZSSA workbook)
    header_row_num = 4
    col_map = {
        "sku": "C",
        "subCategory": "D",
        "name": "E",
        "fabricType": "F",
        "fabricGsm": "G",
        "colorZh": "H",
        "colorEn": "I",
        "l": "J",
        "w": "K",
        "h": "L",
        "seatH": "M",
        "seatD": "N",
        "boxL": "O",
        "boxW": "P",
        "boxH": "Q",
        "weightKg": "R",
        "notes": "Y",
    }

    for rnum, cells in raw_rows:
        if rnum > 12:
            break
        if len(cells) < 8:
            continue
        vals = list(cells.values())
        has_sku = any("SKU" in v.upper() for v in vals)
        has_color = any("颜色" in v for v in vals)
        has_dim = any(("展开长" in v) or ("展开宽" in v) or ("长度" in v) for v in vals)
        if has_sku and (has_color or has_dim):
            header_row_num = rnum
            for col, text in cells.items():
                t = re.sub(r"\s+", "", text).lower()
                if "sku" in t and ("编码" in t or "货号" in t or t == "sku"):
                    col_map["sku"] = col
                elif "品类" in t:
                    col_map["subCategory"] = col
                elif "简称" in t or "款式" in t or "品名" in t:
                    col_map["name"] = col
                elif "面料" in t and "基础" not in t:
                    col_map["fabricType"] = col
                elif "克重" in t or "gsm" in t:
                    col_map["fabricGsm"] = col
                elif "颜色中文" in t or t == "颜色":
                    col_map["colorZh"] = col
                elif "颜色英文" in t:
                    col_map["colorEn"] = col
                elif "展开长" in t:
                    col_map["l"] = col
                elif "展开宽" in t or "展开深" in t:
                    col_map["w"] = col
                elif "展开总高" in t or "展开高" in t:
                    col_map["h"] = col
                elif "座高" in t or "厚度" in t:
                    col_map["seatH"] = col
                elif "座深" in t:
                    col_map["seatD"] = col
                elif "箱长" in t:
                    col_map["boxL"] = col
                elif "箱宽" in t:
                    col_map["boxW"] = col
                elif "箱高" in t:
                    col_map["boxH"] = col
                elif "毛重" in t and "lb" not in t:
                    col_map["weightKg"] = col
                elif "防呆" in t or "备注" in t:
                    col_map["notes"] = col
            break

    parsed_rows: list[dict] = []
    seen_skus: set[str] = set()
    for rnum, cells in raw_rows:
        if rnum <= header_row_num:
            continue
        sku = cells.get(col_map["sku"], "").strip()
        if not sku:
            continue
        # Skip repeated header or summary/footer lines
        if sku.upper() in ("SKU", "SKU编码") or "合计" in sku or "总计" in sku or "说明" in sku:
            continue

        sub_cat = cells.get(col_map["subCategory"], "").strip()
        name = cells.get(col_map["name"], "").strip()
        fabric_type = cells.get(col_map["fabricType"], "").strip()
        fabric_gsm = _parse_int(cells.get(col_map["fabricGsm"], ""))
        color_zh = cells.get(col_map["colorZh"], "").strip()
        color_en = cells.get(col_map["colorEn"], "").strip()
        l_val = _parse_float(cells.get(col_map["l"], ""))
        w_val = _parse_float(cells.get(col_map["w"], ""))
        h_val = _parse_float(cells.get(col_map["h"], ""))
        seat_h = _parse_float(cells.get(col_map["seatH"], ""))
        seat_d = _parse_float(cells.get(col_map["seatD"], ""))
        box_l = _parse_float(cells.get(col_map["boxL"], ""))
        box_w = _parse_float(cells.get(col_map["boxW"], ""))
        box_h = _parse_float(cells.get(col_map["boxH"], ""))
        weight_kg = _parse_float(cells.get(col_map["weightKg"], ""))
        notes = cells.get(col_map["notes"], "").strip()

        category = _infer_category(sub_cat, name, l_val, w_val, h_val)
        is_sample = ("示例" in name) or ("示例" in sku) or ("示例" in notes) or ("sample" in name.lower())

        sku_key = sku.upper()
        if sku_key in seen_skus:
            continue
        seen_skus.add(sku_key)

        parsed_rows.append(
            {
                "rowNumber": rnum,
                "sku": sku,
                "subCategory": sub_cat,
                "category": category,
                "name": name,
                "fabricType": fabric_type,
                "fabricGsm": fabric_gsm,
                "colorZh": color_zh,
                "colorEn": color_en,
                "l": l_val,
                "w": w_val,
                "h": h_val,
                "seatH": seat_h,
                "seatD": seat_d,
                "boxL": box_l,
                "boxW": box_w,
                "boxH": box_h,
                "weightKg": weight_kg,
                "notes": notes,
                "isSample": is_sample,
            }
        )

    return {
        "ok": True,
        "sheetName": sheet_name,
        "headerRow": header_row_num,
        "count": len(parsed_rows),
        "rows": parsed_rows,
    }


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8")
        sys.stderr.reconfigure(encoding="utf-8")
    except Exception:
        pass

    if len(sys.argv) < 2:
        print(json.dumps({"ok": False, "error": "缺少 .xlsx 文件路径参数"}, ensure_ascii=False))
        return 1

    target = Path(sys.argv[1])
    try:
        result = parse_sku_excel(target)
        print(json.dumps(result, ensure_ascii=False))
        return 0 if result.get("ok") else 1
    except zipfile.BadZipFile:
        print(json.dumps({"ok": False, "error": "无效的 .xlsx 文件（请确认上传标准 Excel .xlsx 工作簿）"}, ensure_ascii=False))
        return 1
    except Exception as exc:
        print(json.dumps({"ok": False, "error": f"解析 Excel 失败：{exc}"}, ensure_ascii=False))
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
