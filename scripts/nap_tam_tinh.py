"""Nap so TAM TINH tram + CHENH LECH thang N-1 tu sheet "Bang tong hop cac thang" (file luong CTV / Tram da chot, ban .xlsx da chuyen).

Chay (tu goc repo, sau scripts/nap_t10_luong.py vi can seed/luong_ctv_t10.xlsx):
  python scripts/nap_tam_tinh.py [file.xlsx] [ky]          # mac dinh seed/luong_ctv_t10.xlsx 202610
  npx wrangler d1 execute DB --local --persist-to .wrangler/state --file seed/t10_tam_tinh.sql

Ghi:
  tam_tinh_ky (ky, nguon 'excel')  <- cot J (thue suat), P..T (tam tinh thang N)
  chenh_ky    (ky, nguon 'excel')  <- cot K..O (chenh N-1 = chuan - tam tinh, Hang tinh tay vi ky N-1 khong co trong app)
  seed/<ky>_tam_tinh_doi_chieu.json <- cot U..Y (de nghi = tam tinh + chenh) de doi chieu voi app (lech 0d)
Logic: backend/src/lib/tamTinh.ts.
"""
import datetime as dt
import json
import sys
from pathlib import Path

import openpyxl

GOC = Path(__file__).resolve().parent.parent
SEED = GOC / "seed"
FILE = Path(sys.argv[1]) if len(sys.argv) > 1 else SEED / "luong_ctv_t10.xlsx"
KY = sys.argv[2] if len(sys.argv) > 2 else "202610"
LUC = dt.datetime.now(dt.timezone(dt.timedelta(hours=7))).strftime("%Y-%m-%d %H:%M:%S")
BOI = "excel:Bang tong hop cac thang"
SO = ("truoc_vat", "vat", "sau_vat", "giam_tru", "thuc_linh")


def so(v):
    return float(v) if isinstance(v, (int, float)) else 0.0


def q(v):
    if v is None:
        return "NULL"
    if isinstance(v, (int, float)):
        return repr(float(v))
    return "'" + str(v).replace("'", "''") + "'"


def chen(f, bang, dong):
    for i in range(0, len(dong), 20):
        lo = dong[i:i + 20]
        cot = list(lo[0].keys())
        f.write(f"INSERT INTO {bang} ({', '.join(cot)}) VALUES\n" + ",\n".join("(" + ", ".join(q(d[c]) for c in cot) + ")" for d in lo) + ";\n")


def main():
    ws = openpyxl.load_workbook(FILE, read_only=True, data_only=True)["Bảng tổng hợp các tháng"]
    tam, chenh, doi = [], [], []
    for r in ws.iter_rows(min_row=4, values_only=True):
        if str(r[1]).strip() != KY or r[5] in (None, "Tổng") or r[3] not in ("LN", "ĐH"):
            continue
        id_, loai = str(r[5]).strip(), "LN" if r[3] == "LN" else "DH"
        tam.append(dict(ky=KY, ktv_id=id_, loai=loai, thue_suat=so(r[9]), **{s: so(r[15 + i]) for i, s in enumerate(SO)}, nguon="excel", chot_luc=LUC, chot_boi=BOI))
        chenh.append(dict(ky=KY, ktv_id=id_, loai=loai, **{s: so(r[10 + i]) for i, s in enumerate(SO)}, nguon="excel", ghi_luc=LUC, ghi_boi=BOI))
        # vai dong file lam tay THIEU cong thuc U..Y (vd 1 trạm khác T10) -> tinh lai nhu cong thuc chung U = K + P, V = L + Q, W = M + R, X = N + S, Y = O + T
        thieu = r[20] is None
        if thieu:
            dn = dict(truoc_vat=so(r[10]) + so(r[15]), vat=so(r[11]) + so(r[16]), sau_vat=so(r[12]) + so(r[17]), giam_tru=so(r[13]) + so(r[18]), thuc_linh=so(r[14]) + so(r[19]))
            print(f"  ! {id_} {loai}: file thieu cong thuc cot U..Y -> tinh lai: thuc linh {dn['thuc_linh']:,.0f}")
        else:
            dn = {s: so(r[20 + i]) for i, s in enumerate(SO)}
        doi.append(dict(ktv_id=id_, loai=loai, thieu_cong_thuc=thieu, **dn))
    tra = {}
    wt = openpyxl.load_workbook(FILE, read_only=True, data_only=True)["10.Trạm tạm tính (value)"]
    for r in wt.iter_rows(min_row=3, values_only=True):
        if str(r[1]).strip() == KY and r[5]:
            k = (str(r[5]).strip().lower(), "LN" if r[3] == "LN" else "DH")
            tra[k] = tra.get(k, 0) + so(r[9])
    for x in doi:
        x["thuc_tra"] = tra.get((x["ktv_id"].lower(), x["loai"]))
    out = SEED / f"t{KY[4:].lstrip('0')}_tam_tinh.sql"
    with open(out, "w", encoding="utf-8") as f:
        f.write(f"DELETE FROM tam_tinh_ky WHERE ky = '{KY}';\nDELETE FROM chenh_ky WHERE ky = '{KY}';\n")
        chen(f, "tam_tinh_ky", tam)
        chen(f, "chenh_ky", chenh)
    (SEED / f"{KY}_tam_tinh_doi_chieu.json").write_text(json.dumps(doi, ensure_ascii=False), encoding="utf-8")
    print(f"{KY}: {len(tam)} dong tam tinh (LN {sum(1 for x in tam if x['loai'] == 'LN')}, DH {sum(1 for x in tam if x['loai'] == 'DH')}) -> {out.name}")
    print(f"  tong de nghi sau VAT (hoa don): {sum(x['sau_vat'] for x in doi):,.0f} · thuc linh: {sum(x['thuc_linh'] for x in doi):,.0f}")


if __name__ == "__main__":
    main()
