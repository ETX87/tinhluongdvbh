"""Nap du lieu doi chung ky T10/2026 tu file Excel lam tay -> seed/*.sql (seed/ KHONG commit: ten KTV, so tien).

Chay (tu thu muc goc repo):
  python scripts/nap_t10.py
  npx wrangler d1 execute DB --local --persist-to .wrangler/state --file seed/t10_tham_so.sql   (tuong tu t10_nhan_su.sql, t10_ca.sql)

Nguon:
  - "1. Phan nhom san pham, ma dich vu ... thang 10.2026.xlsx": sheet "2026.07.10 - Bang ma goc" -> ma_dich_vu, "1. Ma tieu chuan" -> ma_tieu_chuan
  - "1. Cham cong, KPI, SLA,the - loc nuoc, dieu hoa - T10.2026 - 1CTV.xlsb": sheet "DS KTV" -> nhan_su, "Du lieu SLA" -> ca_ky (ky 202610)
Thu tu khoa don gia: DON_GIA (phai khop backend/src/lib/thamSo.ts DON_GIA_NHAN).
"""
import datetime as dt
import json
import sys
from pathlib import Path

import openpyxl
from pyxlsb import open_workbook

sys.stdout.reconfigure(encoding="utf-8")
GOC = Path(__file__).resolve().parent.parent
SEED = GOC / "seed"
SEED.mkdir(exist_ok=True)
KY = "202610"
LUC = (dt.datetime.now(dt.timezone.utc).replace(tzinfo=None) + dt.timedelta(hours=7)).strftime("%Y-%m-%d %H:%M:%S")
BOI = "nap_t10.py"
LO = 20  # so dong / cau INSERT (D1 gioi han do dai 1 cau lenh ~100 KB)
F_MA = GOC / "1. Phân nhóm sản phẩm, mã dịch vụ tính phí đối tác, tính lương KTV, CTV, Trạm - Khối bảo hành - tháng 10.2026.xlsx"
F_CC = GOC / "1. Chấm công, KPI, SLA,thẻ - lọc nước, điều hòa - T10.2026 - 1CTV.xlsb"

DON_GIA = ["gia_san_hn", "gia_san_hcm", "bh_ctv_gross", "bh_phap_nhan", "bh_cong_vuot_ktv", "bh_he_so_thuong", "bh_muc_thuong",
           "b2b_ctv_hn_cong", "b2b_ctv_hn_thuong", "b2b_ctv_hn_tong", "b2b_ctv_hcm_cong", "b2b_ctv_hcm_thuong", "b2b_ctv_hcm_tong",
           "b2b_pn_hn_cong", "b2b_pn_hn_thuong", "b2b_pn_hn_tong", "b2b_pn_hcm_cong", "b2b_pn_hcm_thuong", "b2b_pn_hcm_tong",
           "ns_giao_lap", "ns_lap_ko_giao", "ns_nhieu_may", "ns_sctk", "gia_eu_hn", "gia_eu_hcm"]
assert len(DON_GIA) == 25


def chu(v):
    if v is None:
        return None
    if isinstance(v, float) and v.is_integer():
        v = int(v)
    s = str(v).strip()
    return None if s in ("", "0", "#N/A", "NULL", "#VALUE!", "#REF!") else s


def so(v):
    try:
        x = float(v)
        return x
    except (TypeError, ValueError):
        return None


def ngay(v):
    """Excel serial / datetime -> 'YYYY-MM-DD HH:MM:SS' (None neu trong / 0)."""
    if v in (None, "", 0, 0.0):
        return None
    if isinstance(v, dt.datetime):
        return v.strftime("%Y-%m-%d %H:%M:%S")
    x = so(v)
    if x is None or x < 20000:
        return chu(v)
    d = dt.datetime(1899, 12, 30) + dt.timedelta(days=x)
    d = d.replace(microsecond=0) + dt.timedelta(seconds=round(d.microsecond / 1e6)) if d.microsecond else d
    return d.strftime("%Y-%m-%d %H:%M:%S")


def q(v):
    if v is None:
        return "NULL"
    if isinstance(v, (int, float)):
        return repr(v)
    return "'" + str(v).replace("'", "''") + "'"


def ghi(ten, bang, cot, dong, dau=""):
    with open(SEED / ten, "w", encoding="utf-8") as f:
        f.write(dau)
        for i in range(0, len(dong), LO):
            f.write(f"INSERT INTO {bang} ({', '.join(cot)}) VALUES\n")
            f.write(",\n".join("(" + ", ".join(q(r[c]) for c in cot) + ")" for r in dong[i:i + LO]))
            f.write(";\n")
    print(f"  {ten}: {len(dong)} dong -> {bang}")


def bo_tien_to(sp):
    """'[KRF-Livotec] Bep tu ...' -> 'Bep tu ...' (giong cot 'Ham phu (ten goc SP)')."""
    s = (sp or "").strip()
    while s.startswith("["):
        j = s.find("]")
        if j < 0:
            break
        s = s[j + 1:].strip()
    return s


def nap_tham_so():
    wb = openpyxl.load_workbook(F_MA, read_only=True, data_only=True)
    ma = []
    for r in wb["2026.07.10 - Bảng mã gốc"].iter_rows(min_row=3, values_only=True):
        m = chu(r[0])
        if not m or not m.startswith("."):
            continue
        dg = {k: so(r[11 + i]) for i, k in enumerate(DON_GIA) if so(r[11 + i]) is not None}
        ma.append(dict(ky_hieu_luc=KY, ma=m, ma_3t=chu(r[1]), thiet_bi=chu(r[2]), doi_tac=chu(r[3]), ma_doi_tac=chu(r[4]), nhom_tb=chu(r[5]),
                       dich_vu=chu(r[6]), su_vu_1=chu(r[7]), su_vu_2=chu(r[8]), dvt=chu(r[9]), ghi_chu=chu(r[10]), don_gia=json.dumps(dg, ensure_ascii=False)))
    trung = len(ma) - len({x["ma"] for x in ma})
    if trung:  # giu dong dau tien moi ma
        seen, kq = set(), []
        for x in ma:
            if x["ma"] not in seen:
                seen.add(x["ma"]); kq.append(x)
        print(f"  ! Bang ma goc co {trung} ma trung - giu dong dau")
        ma = kq
    tc = []
    for r in wb["1. Mã tiêu chuẩn"].iter_rows(min_row=2, values_only=True):
        sp = chu(r[0])
        if not sp:
            continue
        tc.append(dict(ky_hieu_luc=KY, san_pham=sp, san_pham_goc=chu(r[16]) or bo_tien_to(sp), hang=chu(r[1]), nhom_hang=chu(r[2]), dhkk=chu(r[3]),
                       tinh_dt=chu(r[4]), nhom_tb_doi_tac=chu(r[6]), nhom_tb_3t=chu(r[7]), thiet_bi_3t=chu(r[8]), dich_vu=chu(r[9]), su_vu_1=chu(r[10]),
                       ma_dv=chu(r[12]), he_so_thuong=so(r[13]), cong_ca_ctv=so(r[18]), thang_phan_loai=chu(r[19]), ghi_chu=chu(r[15])))
    dau = (f"DELETE FROM ma_dich_vu WHERE ky_hieu_luc = '{KY}';\nDELETE FROM ma_tieu_chuan WHERE ky_hieu_luc = '{KY}';\n"
           f"INSERT OR REPLACE INTO tham_so_phien_ban (ky_hieu_luc, nguon, nap_luc, nap_boi, ghi_chu) VALUES "
           f"('{KY}', {q(F_MA.name)}, '{LUC}', '{BOI}', 'Bảng mã gốc 2026.07.10 + Mã tiêu chuẩn T10');\n")
    ghi("t10_tham_so.sql", "ma_dich_vu", list(ma[0]), ma, dau)
    with open(SEED / "t10_tham_so.sql", "a", encoding="utf-8") as f:
        for i in range(0, len(tc), LO):
            cot = list(tc[0])
            f.write(f"INSERT INTO ma_tieu_chuan ({', '.join(cot)}) VALUES\n")
            f.write(",\n".join("(" + ", ".join(q(r[c]) for c in cot) + ")" for r in tc[i:i + LO]) + ";\n")
    print(f"  t10_tham_so.sql: {len(tc)} dong -> ma_tieu_chuan")


def doc_xlsb(sheet):
    with open_workbook(str(F_CC)) as wb:
        with wb.get_sheet(sheet) as sh:
            for r in sh.rows():
                yield {c.c: c.v for c in r if c.v not in (None, "")}


def nap_nhan_su():
    ds, seen = [], set()
    for i, r in enumerate(doc_xlsb("DS KTV")):
        if i == 0:
            continue
        id_ = chu(r.get(0))
        if not id_ or id_ in seen:
            continue
        seen.add(id_)
        ds.append(dict(id=id_, ten=chu(r.get(1)), loai=chu(r.get(4)), mien=chu(r.get(2)), tinh=chu(r.get(3)), email=chu(r.get(5)), user_dvbh=chu(r.get(7)),
                       tinh_trang=chu(r.get(8)), ma_ns=chu(r.get(10)), ma_nv=chu(r.get(11)), ma_hd=chu(r.get(12)), truong_nhom=chu(r.get(16)),
                       huyen_nha=chu(r.get(17)), xa_nha=chu(r.get(18)), dia_chi_nha=chu(r.get(19)), ngay_bat_dau=(ngay(r.get(21)) or "")[:10] or None,
                       ngay_nghi=(ngay(r.get(35)) or "")[:10] or None, thue_suat=so(r.get(37)), nguon="DS KTV T10", cap_nhat_luc=LUC))
    ghi("t10_nhan_su.sql", "nhan_su", list(ds[0]), ds, "DELETE FROM nhan_su;\n")


def nap_ca():
    ds, seen, thang = [], set(), {}
    for i, r in enumerate(doc_xlsb("Dữ liệu SLA")):
        if i == 0:
            continue
        id_ = chu(r.get(0))
        if not id_ or id_ in seen:
            continue
        seen.add(id_)
        ktv = chu(r.get(1))
        ht = ngay(r.get(23))
        if ht:
            thang[ht[:7]] = thang.get(ht[:7], 0) + 1
        ds.append(dict(ky=KY, id=id_, ktv_id=chu(r.get(50)) or (ktv.split(")")[0].lstrip("(") if ktv and ktv.startswith("(") else None), ktv=ktv,
                       kenh=chu(r.get(7)), bo_phan=chu(r.get(10)), tinh=chu(r.get(3)), huyen=chu(r.get(4)), xa=chu(r.get(5)), hang=chu(r.get(11)),
                       san_pham=chu(r.get(12)), seri=chu(r.get(13)), nhom_yeu_cau=chu(r.get(14)), loai_yeu_cau=chu(r.get(15)), mo_ta_loi=chu(r.get(16)),
                       luu_y_lk=chu(r.get(17)), cach_xu_ly=chu(r.get(18)), tien_do=chu(r.get(19)), hinh_thuc_bh=chu(r.get(20)),
                       tiep_nhan=ngay(r.get(21)), hen_xu_ly=ngay(r.get(22)), hoan_thanh=ht, ly_do_qua_han=chu(r.get(24)),
                       ngay_sx=(ngay(r.get(25)) or "")[:10] or None, ngay_mua=(ngay(r.get(26)) or "")[:10] or None,
                       dt_sp=so(r.get(28)) or 0, dt_lk=so(r.get(29)) or 0, dt_dv=so(r.get(30)) or 0, phan_loai_cong_ca=chu(r.get(32)),
                       nguon="excel", dong_bo_luc=LUC))
    print("  Ca theo thang hoan thanh:", dict(sorted(thang.items())))
    dau = (f"DELETE FROM ca_ky WHERE ky = '{KY}';\n"
           f"INSERT OR IGNORE INTO ky_luong (ky, tham_so_ky, mo_luc, mo_boi, ghi_chu) VALUES ('{KY}', '{KY}', '{LUC}', '{BOI}', 'Kỳ đối chứng: nạp từ file làm tay T10');\n"
           f"INSERT OR REPLACE INTO ky_moc (ky, moc, xong_luc, xong_boi, ghi_chu) VALUES ('{KY}', 'nhan_du_lieu', '{LUC}', '{BOI}', 'Nạp file Excel Dữ liệu SLA T10');\n"
           f"INSERT INTO dong_bo_log (ky, nguon, luc, boi, so_dong, ket_qua) VALUES ('{KY}', 'excel', '{LUC}', '{BOI}', {len(ds)}, 'ok');\n")
    ghi("t10_ca.sql", "ca_ky", list(ds[0]), ds, dau)


if __name__ == "__main__":
    print("Tham so:"); nap_tham_so()
    print("Nhan su:"); nap_nhan_su()
    print("Ca T10:"); nap_ca()
