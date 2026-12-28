"""Cap nhat bang tra theo ca (km, noi di, loi linh kien, phan ma, khu vuc, KM rieng, 7 tinh MN) tu file "0.0 (TONG) Phi dich vu ..." cua thang moi
-> seed/bang_ca_<ky>.sql (khong commit: co ma nguoi). Phien ban tham so <ky> phai co truoc (Tham so > Phien ban > Tao tu ban truoc).
Dung: python scripts/nap_bang_ca.py "<file .xlsb>" 202611      Chi THEM / DOI khoa co trong file, khong xoa khoa cu."""
import json, sys
from concurrent.futures import ProcessPoolExecutor
from datetime import datetime, timedelta
import pyxlsb
from openpyxl.utils import column_index_from_string as CI

LOI = {"0x0", "0x7", "0xf", "0x17", "0x1d", "0x24", "0x2a"}     # pyxlsb tra ma loi Excel dang chu


def chu(v):
    if v is None: return None
    s = str(int(v) if isinstance(v, float) and v.is_integer() else v).strip()
    return None if not s or s in LOI or s.startswith("#") else s


so = lambda v: float(v) if isinstance(v, (int, float)) and not isinstance(v, bool) else None
ngay = lambda v: (datetime(1899, 12, 30) + timedelta(days=v)).strftime("%Y-%m-%d %H:%M:%S") if isinstance(v, float) else None
BANG = {   # bang -> (sheet, cot khoa, dong dau, gia tri). Giong scripts/nap_t10_luong.py
    "noi_di_xa": ("TÍNH NƠI ĐI", "A", 1, lambda g: chu(g("F"))), "noi_di_huyen": ("TÍNH NƠI ĐI", "B", 1, lambda g: chu(g("F"))), "noi_di_fix": ("TÍNH NƠI ĐI", "C", 1, lambda g: chu(g("F"))),
    "do_km": ("Đo KM", "C", 1, lambda g: so(g("D"))), "khu_vuc_huyen": ("Nguồn PB, ĐC, TG", "Z", 1, lambda g: {"khu_vuc": chu(g("AB")), "vung": chu(g("AC"))}),
    "km_rieng_ktv": ("TÍNH KM RIÊNG", "A", 1, lambda g: {"khu_vuc": chu(g("C")), "diem": chu(g("D")), "tu_ngay": ngay(g("F"))}), "km_rieng_kv": ("TÍNH KM RIÊNG", "B", 1, lambda g: chu(g("D"))),
    "mn7_diem": ("7 tỉnh MN", "C", 1, lambda g: chu(g("D"))), "phan_ma_sp": ("Phân Mã", "Q", 1, lambda g: {"nhom_tb": chu(g("H")), "thiet_bi": chu(g("I"))}), "phan_ma_ghep": ("Phân Mã", "L", 1, lambda g: chu(g("M"))),
    "loi_lk": ("Nhóm, Công ca,ĐM", "X", 3, lambda g: {"nhom_loi": chu(g("Y")), "dich_vu": chu(g("Z")), "su_vu": chu(g("AA")), "van_chuyen": chu(g("AB"))}),
}


def doc(a):
    tep, sheet = a
    ra = {b: {} for b, x in BANG.items() if x[0] == sheet}
    with pyxlsb.open_workbook(tep) as wb, wb.get_sheet(sheet) as sh:
        for r in sh.rows(sparse=True):
            d = {c.c: c.v for c in r if c.v is not None}
            if not d: continue
            g, n = (lambda c: d.get(CI(c) - 1)), next(iter(r)).r + 1
            for b in ra:
                _, k, dau, f = BANG[b]
                k = (chu(g(k)) or "").lower()
                if n < dau or not k or k in ra[b]: continue
                v = f(g)
                if v is not None: ra[b][k] = v
    return ra


def main():
    tep, ky = sys.argv[1], sys.argv[2]
    m = {}
    with ProcessPoolExecutor(4) as e:
        for x in e.map(doc, [(tep, s) for s in dict.fromkeys(x[0] for x in BANG.values())]): m |= x
    q = lambda s: "'" + str(s).replace("'", "''") + "'"
    dong = [(b, k, json.dumps(v, ensure_ascii=False)) for b, x in m.items() for k, v in x.items()]
    with open(f"seed/bang_ca_{ky}.sql", "w", encoding="utf-8") as f:
        for i in range(0, len(dong), 20):
            f.write("INSERT OR REPLACE INTO bang_tra (ky_hieu_luc, bang, khoa, gia_tri) VALUES\n" + ",\n".join(f"({q(ky)}, {q(b)}, {q(k)}, {q(v)})" for b, k, v in dong[i:i + 20]) + ";\n")
    print({b: len(x) for b, x in m.items()})


if __name__ == "__main__":
    main()
