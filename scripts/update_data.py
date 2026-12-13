#!/usr/bin/env python3
"""每週更新銀行分行資料（GitHub Actions 排程執行，也可本機手動跑）。

官方來源：中央銀行於政府資料開放平臺的「總分支機構位置」查詢一覽表
（資料集 24323，由財金資訊公司每日更新），CSV 檔 R2_Location.csv。
腳本先問 data.gov.tw API 取得最新下載網址，失敗時退回財金公司固定網址。

更新範圍（只動分行資料，不動介面與查詢邏輯）：
- assets/data.js 的 BANKS（機構名稱以官方為準更新／新增；既有但官方
  已無的機構保留，避免查詢突然查不到，舊銀行別名在 app.js 不受影響）
- assets/data.js 的 BRANCH_DATA（分行代碼、名稱、地址以官方為準重建；
  電話官方 CSV 沒有，沿用既有資料以 7 碼代碼對照，新分行電話留空）
- index.html 頁尾「資料異動」日期（僅在分行資料真的有異動時更新；
  data.js 註解不含日期、不參與異動判定）
- index.html 頁尾「資料更新」日期（每次成功檢查都更新，無異動也寫檔）

抓取失敗或資料異常
（筆數過少、範例分行消失）時以非 0 結束且不寫檔，避免壞資料上線。
"""
import csv
import io
import json
import re
import sys
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_JS = ROOT / "assets" / "data.js"
INDEX_HTML = ROOT / "index.html"
DATASET_API = "https://data.gov.tw/api/v2/rest/dataset/24323"
FALLBACK_CSV = "https://www.fisc.com.tw/TC/OPENDATA/R2_Location.csv"
UA = {"User-Agent": "Mozilla/5.0"}  # 財金公司網站對特殊 UA 會回 400
# 安全門檻：官方分支機構約 4,990 筆，低於此視為資料異常
MIN_BRANCHES = 4000
# 驗證範例：中信敦北、淡信營業部（總社）
EXAMPLES = {"8220015": "敦北", "1200016": "營業部"}


def fetch(url: str) -> bytes:
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=60) as resp:
        return resp.read()


def csv_url() -> str:
    try:
        meta = json.loads(fetch(DATASET_API).decode("utf-8"))
        for dist in meta["result"]["distribution"]:
            url = dist.get("resourceDownloadUrl", "")
            if url.lower().endswith(".csv"):
                return url
    except Exception as exc:  # API 失敗就用固定網址
        print(f"data.gov.tw API 取得下載網址失敗（{exc}），改用固定網址")
    return FALLBACK_CSV


def normalize(text: str) -> str:
    """全形英數字與減號轉半形、去頭尾空白；分隔符改全形避免破壞格式。"""
    out = []
    for ch in (text or "").strip():
        code = ord(ch)
        if 0xFF10 <= code <= 0xFF19 or 0xFF21 <= code <= 0xFF3A or 0xFF41 <= code <= 0xFF5A:
            out.append(chr(code - 0xFEE0))
        elif ch == "－":
            out.append("-")
        elif ch == "（":
            out.append("(")
        elif ch == "）":
            out.append(")")
        elif ch == "～":
            out.append("~")
        elif ch == "．":
            out.append(".")
        elif ch == "，":
            out.append(",")
        elif ch == "|":
            out.append("｜")
        elif ch == ";":
            out.append("；")
        else:
            out.append(ch)
    return "".join(out).strip()


def parse_existing():
    text = DATA_JS.read_text(encoding="utf-8")
    banks = json.loads(re.search(r"var BANKS = (\{.*?\});", text, re.S).group(1))
    branch_data = json.loads(re.search(r"var BRANCH_DATA = (\[.*\]);", text, re.S).group(1))
    phones = {}
    for bank_code, packed in branch_data:
        for entry in packed.split(";"):
            parts = entry.split("|")
            if len(parts) == 4 and parts[3]:
                phones[bank_code + parts[0]] = parts[3]
    header = text[: text.index("var BANKS")]
    return banks, branch_data, phones, header


def build(csv_text: str, old_banks: dict, phones: dict):
    rows = list(csv.DictReader(io.StringIO(csv_text)))
    banks = dict(old_banks)  # 保留既有機構，官方名稱覆寫／新增
    branches = {}  # 銀行代碼 -> [分行字串]
    seen = set()
    for row in rows:
        bank_code = normalize(row.get("銀行代號/總機構代碼", ""))
        branch_code = normalize(row.get("分支機構代號", ""))
        bank_name = normalize(row.get("金融機構名稱", ""))
        branch_name = normalize(row.get("分支機構名稱", ""))
        address = normalize(row.get("地址", ""))
        if not bank_code:
            continue
        if not branch_code:  # 總機構列
            if bank_name and bank_code not in seen:
                banks[bank_code] = bank_name
                seen.add(bank_code)
            continue
        phone = phones.get(bank_code + branch_code, "")
        branches.setdefault(bank_code, []).append(
            f"{branch_code}|{branch_name}|{address}|{phone}"
        )
    branch_data = [[code, ";".join(branches[code])] for code in sorted(branches)]
    return banks, branch_data


def main() -> int:
    dry_run = "--dry-run" in sys.argv
    url = csv_url()
    print(f"官方來源：{url}")
    csv_text = fetch(url).decode("utf-8-sig")
    old_banks, old_branch_data, phones, header = parse_existing()
    banks, branch_data = build(csv_text, old_banks, phones)

    total = sum(len(packed.split(";")) for _, packed in branch_data)
    print(f"機構 {len(banks)} 家、分支機構 {total} 筆")
    if total < MIN_BRANCHES:
        print(f"分支機構筆數異常（{total} < {MIN_BRANCHES}），不更新", file=sys.stderr)
        return 1
    flat = {
        code + entry.split("|")[0]: entry
        for code, packed in branch_data
        for entry in packed.split(";")
    }
    for code7, expect in EXAMPLES.items():
        entry = flat.get(code7, "")
        print(f"範例 {code7}：{entry}")
        if expect not in entry:
            print(f"範例 {code7} 驗證失敗，不更新", file=sys.stderr)
            return 1

    old_flat = {
        code + entry.split("|")[0]: entry
        for code, packed in old_branch_data
        for entry in packed.split(";")
    }
    today = datetime.now(timezone(timedelta(hours=8))).strftime("%Y/%m/%d")
    # 以機構名稱與逐筆分行內容判定異動；註解、排序等格式差異不算異動
    if banks == old_banks and flat == old_flat:
        if dry_run:
            print("資料無異動（--dry-run，未寫檔）")
            return 0
        html = INDEX_HTML.read_text(encoding="utf-8")
        html_new = re.sub(r"資料更新：\d{4}/\d{2}/\d{2}", f"資料更新：{today}", html)
        if html_new != html:
            INDEX_HTML.write_text(html_new, encoding="utf-8")
        print(f"資料無異動，已更新資料更新日期 {today}")
        return 0

    added = sorted(set(flat) - set(old_flat))
    removed = sorted(set(old_flat) - set(flat))
    changed = sorted(k for k in set(flat) & set(old_flat) if flat[k] != old_flat[k])
    bank_changed = sorted(k for k in set(banks) | set(old_banks) if banks.get(k) != old_banks.get(k))
    print(f"異動：新增 {len(added)}、移除 {len(removed)}、變更 {len(changed)} 筆分行；機構名稱變更 {len(bank_changed)} 家")
    for code in bank_changed[:20]:
        print(f"  機構 {code} {old_banks.get(code, '')} -> {banks.get(code, '')}")
    for label, codes in (("新增", added), ("移除", removed), ("變更", changed)):
        for code7 in codes[:20]:
            print(f"  {label} {code7} {flat.get(code7, old_flat.get(code7, ''))}")

    if dry_run:
        print("（--dry-run，未寫檔）")
        return 0

    # 註解不寫日期，避免註解日期被誤判為資料異動
    new_header = re.sub(r"（\d{4}-\d{2}-\d{2} 下載）", "（下載）", header)
    new_header = new_header.replace("頁尾「資料更新」日期", "頁尾「資料異動」日期")
    DATA_JS.write_text(
        new_header
        + "var BANKS = " + json.dumps(banks, ensure_ascii=False, separators=(",", ":")) + ";\n"
        + "var BRANCH_DATA = " + json.dumps(branch_data, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8",
    )
    html = INDEX_HTML.read_text(encoding="utf-8")
    html_new = re.sub(r"資料異動：\d{4}/\d{2}/\d{2}", f"資料異動：{today}", html)
    html_new = re.sub(r"資料更新：\d{4}/\d{2}/\d{2}", f"資料更新：{today}", html_new)
    if html_new != html:
        INDEX_HTML.write_text(html_new, encoding="utf-8")
    print(f"已更新 assets/data.js，資料日期 {today}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
