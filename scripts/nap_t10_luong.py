"""Nap du lieu tinh luong CTV / Tram ky T10/2026 tu file luong DA CHOT -> seed/t10_luong.sql (seed/ KHONG commit).

Chay (tu goc repo, can Excel tren may de chuyen .xlsb):
  python scripts/nap_t10_luong.py
  npx wrangler d1 execute DB --local --persist-to .wrangler/state --file seed/t10_luong.sql

Nap vao:
  danh_gia_ca  <- sheet "0.0" (tang A: phan loai, su vu, km, ma DV, thuong, phi DV, ... da qua TNGS ra)
  kpi_ky       <- "10. KPI LN" cot AP (KPI tong)
  khoan_ky     <- "10.Luong LN" cac cot do bo phan khac cung cap (Q3, truy linh / thu, phat the, LK ...)
  bang_tra     <- "DG di chuyen,Q1", "He so B2B", "7 tinh mien nui" (phien ban 202610)
  chot_nguoi   <- "10.Luong LN" (so da chot, de doi chieu)      chot_ca <- "10.Data LN" (AY, CM, CN)
Cot Excel <-> truong: xem tung ham ben duoi. Logic tinh: backend/src/lib/tinhLuong.ts.
"""
import datetime as dt
import hashlib
import json
import subprocess
import sys
from pathlib import Path

import openpyxl
from openpyxl.utils import column_index_from_string as CI

sys.stdout.reconfigure(encoding="utf-8")
GOC = Path(__file__).resolve().parent.parent
SEED = GOC / "seed"; SEED.mkdir(exist_ok=True)
NGUON = GOC / "2026.10 - C. Bảng lương, KPI cho CTV Trạm - LN, ĐH - 2CTV - (chốt).xlsb"
XLSX = SEED / "luong_ctv_t10.xlsx"
NGUON_PDV = GOC / "Phân nhóm sản phẩm, mã dịch vụ tính phí đối tác, tính lương" / "2. App lương" / "0.0 (TỔNG) Phí dịch vụ bảo hành Karofi - 10.2026 - 2 chốt CTV.xlsb"
XLSX_PDV = SEED / "phidv_t10.xlsx"   # bang "Nhom, Cong ca,DM" (loi linh kien -> dich vu / su vu) cho may de xuat
KY = "202610"
LO = 20
LUC = dt.datetime.now(dt.timezone.utc).replace(tzinfo=None) + dt.timedelta(hours=7)
LUC = LUC.strftime("%Y-%m-%d %H:%M:%S")
BOI = "nap_t10_luong.py"

# cot "10.Luong LN" -> loai khoan (khop backend/src/lib/tinhLuong.ts KHOAN)
COT_KHOAN = {"L": "q3", "M": "thuong_thang_quy", "N": "truy_linh_thue", "O": "truy_thu_thue", "P": "tru_truoc_thue", "V": "truy_linh_khong_thue", "W": "phat_the",
             "Y": "truy_thu_khong_thue", "Z": "thu_ho", "AA": "coc", "AB": "mua_lk_thieu", "AC": "lk_thu_hoi", "AD": "cat_ma", "AE": "snk"}
# tram tinh o sheet rieng (vd "10.Thu Ngoc-XT"): id tram doc tu seed/tinh_rieng.json (gitignore, khong dua id that len git), vd {"<id tram>": {"J": "tinh_rieng_q2", "X": "tinh_rieng_phi_dv"}}
TINH_RIENG = json.loads((SEED / "tinh_rieng.json").read_text(encoding="utf-8")) if (SEED / "tinh_rieng.json").exists() else {}
# cot ket qua de doi chieu (khop COT_LUONG)
COT_CHOT = {"I": "kpi", "AJ": "so_ca", "AX": "cong_ca_sau_kpi", "AY": "di_chuyen_sau_kpi", "J": "q2", "K": "thuong_som", "L": "q3", "M": "thuong_thang_quy",
            "N": "truy_linh_thue", "O": "truy_thu_thue", "P": "tru_truoc_thue", "Q": "tong_truoc_thue", "R": "vat_ty_le", "S": "tncn", "T": "vat", "U": "sau_thue",
            "V": "truy_linh_khong_thue", "W": "phat_the", "X": "phi_dv", "Y": "truy_thu_khong_thue", "Z": "thu_ho", "AA": "coc", "AB": "mua_lk_thieu",
            "AC": "lk_thu_hoi", "AD": "cat_ma", "AE": "snk", "AF": "tong_giam_tru", "AG": "thuc_linh", "BA": "tong_thuc_linh"}
# cot "10.Luong DH" -> khoa ket qua (khop COT_LUONG, tien to dh_)
COT_CHOT_DH = {"H": "dh_so_ca", "G": "kpi_dh", "I": "dh_di_chuyen", "J": "dh_cong_ca", "K": "dh_gas", "L": "dh_thuong", "M": "dh_van_chuyen", "N": "dh_truy_linh",
               "Y": "dh_truy_thu", "O": "dh_truoc_thue", "Q": "dh_tncn", "R": "dh_vat", "S": "dh_sau_thue", "T": "dh_phi_dv", "U": "dh_thuc_linh"}
# dau vao KPI: lay tu bang KPI TRONG FILE LUONG CHOT ("10. KPI LN" / "10. KPI DH" - so da dung de tra), KHONG lay file cham cong
# (file cham cong co the cap nhat sau khi chot - T10: lap DH cua 1 trạm them sau -> KPI DH lech). Cung bo cuc cot voi file cham cong.
COT_KPI_LN = {"F": "hai_long_ct", "G": "hai_long", "J": "dung_han_ct", "K": "dung_han", "N": "xl24_ct", "O": "xl24", "R": "lap_ct", "S": "lap", "V": "dt_ct",
              "W": "dt", "Z": "rtat_ct", "AA": "rtat", "AD": "bai_test_ct", "AE": "bai_test", "AH": "dao_tao_ct", "AI": "dao_tao", "AL": "hen_lich_ct",
              "AM": "hen_lich", "AR": "ghi_chu", "AT": "so_ca"}
COT_KPI_DH = {"C": "hai_long", "E": "dap_ung", "G": "sla_4_ngay", "I": "dung_hen", "K": "hai_long_2", "O": "lap"}


def chu(v):
    if v is None: return None
    if isinstance(v, float) and v.is_integer(): v = int(v)
    s = str(v).strip()
    return None if s in ("", "#N/A", "#VALUE!", "#REF!", "None") else s


def so(v):
    return float(v) if isinstance(v, (int, float)) and not isinstance(v, bool) else None


def q(v):
    if v is None: return "NULL"
    if isinstance(v, bool): return "1" if v else "0"
    if isinstance(v, (int, float)): return repr(v)
    return "'" + str(v).replace("'", "''") + "'"


def chen(f, bang, dong, lenh="INSERT"):
    if not dong: return
    cot = list(dong[0])
    for i in range(0, len(dong), LO):
        f.write(f"{lenh} INTO {bang} ({', '.join(cot)}) VALUES\n" + ",\n".join("(" + ", ".join(q(r[c]) for c in cot) + ")" for r in dong[i:i + LO]) + ";\n")
    print(f"  {bang}: {len(dong)}")


def main():
    if not XLSX.exists():
        print("Chuyen .xlsb -> .xlsx bang Excel ...")
        subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(GOC / "scripts" / "chuyen_xlsb.ps1"), str(NGUON), str(XLSX)], check=True)
    if not XLSX_PDV.exists():
        subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(GOC / "scripts" / "chuyen_xlsb.ps1"), str(NGUON_PDV), str(XLSX_PDV)], check=True)
    wb = openpyxl.load_workbook(XLSX, read_only=True, data_only=True)
    g = lambda r, col: r[CI(col) - 1] if CI(col) - 1 < len(r) else None

    gio = lambda v: v.strftime("%Y-%m-%d %H:%M:%S") if isinstance(v, dt.datetime) else chu(v)
    gas = {chu(g(r, "A")): so(g(r, "G")) for r in wb["10.Gas Thủ công"].iter_rows(min_row=4, values_only=True) if chu(g(r, "A")) and so(g(r, "G"))}
    kthuong = {chu(g(r, "B")): chu(g(r, "D")) for r in wb["Không thưởng ĐH thủ công"].iter_rows(min_row=4, values_only=True) if chu(g(r, "B"))}
    # ---- tang A
    dg = []
    for r in wb["0.0"].iter_rows(min_row=2, values_only=True):
        id_ = chu(r[0])
        if not id_ or id_ == "Mã yêu cầu": continue
        ht = g(r, "X")
        kh = chu(g(r, "C")) or ""
        dg.append(dict(ky=KY, id=id_, ktv_id=chu(g(r, "BO")), loai_nguoi=chu(g(r, "DG")), dhkk=chu(g(r, "AN")), loai_tru=chu(g(r, "BP")),
                       do_uu_tien=chu(g(r, "G")), khach_khoa=hashlib.sha1(kh.lower().encode()).hexdigest()[:16], loai_yeu_cau=chu(g(r, "P")),
                       phan_loai=chu(g(r, "BV")), su_vu_1=chu(g(r, "BW")), ma_dv=chu(g(r, "DS")), km=so(g(r, "BL")), dmx_thay_loi=chu(g(r, "BN")),
                       mang_ve_bh=chu(g(r, "CH")), sp_mang_ve=chu(g(r, "CO")), cho_may=chu(g(r, "BQ")), di_2_lan=so(g(r, "EI")), ho_tro_tt=so(g(r, "CL")),
                       phi_dv=so(g(r, "BG")), xuat_hd=chu(g(r, "AY")), thuong=so(g(r, "CF")),
                       hoan_thanh=ht.strftime("%Y-%m-%d %H:%M:%S") if isinstance(ht, dt.datetime) else chu(ht), tinh=chu(g(r, "D")), huyen=chu(g(r, "E")),
                       tiep_nhan=gio(g(r, "V")), san_pham=chu(g(r, "M")), phan_loai_tngs=chu(g(r, "BT")), su_vu_tngs=chu(g(r, "BU")),
                       vung=chu(g(r, "BX")), khu_vuc=chu(g(r, "BM")), tien_gas=gas.get(id_), khong_thuong=kthuong.get(id_),
                       luu_y_lk=chu(g(r, "R")), cach_xu_ly=chu(g(r, "S")), hinh_thuc_bh=chu(g(r, "U")), ly_do_qua_han=chu(g(r, "Y")),
                       dt_sp=so(g(r, "BE")), dt_lk=so(g(r, "BF")), ve_karofi=chu(g(r, "CG")),
                       xa=chu(g(r, "F")), nhom_yeu_cau=chu(g(r, "O")),
                       gio_tru=(so(g(r, "ET")) or 0) + (so(g(r, "EV")) or 0), phong_ban=chu(g(r, "AW")), svip=chu(g(r, "DF")), ty_le_svip=so(g(r, "DH")),
                       khong_thuong_ca=chu(g(r, "CK")), thuong_bh019=so(g(r, "CM")), xep_hang=so(g(r, "CC")), dinh_muc=so(g(r, "CD")), loai_tru_goc=chu(g(r, "BP")),
                       nguon="excel", ly_do=None))
    # Ca co trong "10.Data LN" (danh sach ca DA TRA luong) ma "0.0" ghi trung / lap / loai tru -> giu theo so da tra (ghi ly do).
    # T10: 3 ca (nghi van: co the tra nham, can lam luong xac nhan).
    trong_ln = {chu(r[0]) for r in wb["10.Data LN"].iter_rows(min_row=2, values_only=True) if chu(r[0])}
    for x in dg:
        if x["id"] in trong_ln and x["loai_tru"] and x["loai_tru"] != "Không":
            x["ly_do"] = f"0.0 ghi '{x['loai_tru']}' nhưng ca có trong 10.Data LN (đã trả lương) — giữ theo số đã trả, cần xác nhận"
            x["loai_tru"] = None
            print("  ! ca loai tru nhung da tra luong:", x["id"], x["ktv_id"])
    # ---- KPI
    kpi = [dict(ky=KY, ktv_id=chu(r[1]), kpi=so(g(r, "AP")), chi_tiet=None, nguon="excel")
           for r in wb["10. KPI LN"].iter_rows(values_only=True) if chu(r[1]) and so(g(r, "AP")) is not None]
    kpi = list({x["ktv_id"]: x for x in reversed(kpi)}.values())  # VLOOKUP = dong dau tien
    loi = lambda v: None if isinstance(v, str) and v.startswith("#") else (v.strip() if isinstance(v, str) else v)
    kdv = {}
    for r in wb["10. KPI LN"].iter_rows(min_row=7, values_only=True):
        u = chu(r[1])
        if u and (u, "LN") not in kdv:
            kdv[(u, "LN")] = dict(ky=KY, ktv_id=u, nhom="LN", du_lieu=json.dumps({k: loi(g(r, c)) for c, k in COT_KPI_LN.items()}, ensure_ascii=False, default=str), nguon="Lương chốt T10 · 10. KPI LN")
    for r in wb["10. KPI ĐH"].iter_rows(min_row=7, values_only=True):
        u = chu(r[1])
        if u and (u, "DH") not in kdv:
            kdv[(u, "DH")] = dict(ky=KY, ktv_id=u, nhom="DH", du_lieu=json.dumps({k: loi(g(r, c)) for c, k in COT_KPI_DH.items()}, ensure_ascii=False, default=str), nguon="Lương chốt T10 · 10. KPI ĐH")
    kpi_dau_vao = list(kdv.values())
    # ---- khoan + so chot theo nguoi
    khoan, chot = [], {}
    for r in wb["10.Lương LN"].iter_rows(min_row=9, values_only=True):
        u = chu(g(r, "E"))
        if not u or u in ("Tên Bitrix",): continue
        for col, loai in {**COT_KHOAN, **TINH_RIENG.get(u, {})}.items():
            v = so(g(r, col))
            if v: khoan.append(dict(ky=KY, ktv_id=u, loai=loai, so_tien=v, ghi_chu=f"10.Lương LN cột {col}", nguon="excel", tao_boi=BOI, tao_luc=LUC))
        chot[u] = {k: so(g(r, c)) for c, k in COT_CHOT.items()}
    for r in wb["10.Lương ĐH"].iter_rows(min_row=6, values_only=True):
        u = chu(g(r, "B"))
        if not u or u == "ID KTV": continue
        chot.setdefault(u, {}).update({k: so(g(r, c)) for c, k in COT_CHOT_DH.items()})
    for r in wb["10.Truy thu ĐH"].iter_rows(min_row=5, values_only=True):
        u = chu(g(r, "B"))
        if not u: continue
        for c, loai in (("C", "dh_truy_linh"), ("D", "dh_truy_thu")):
            if so(g(r, c)): khoan.append(dict(ky=KY, ktv_id=u, loai=loai, so_tien=so(g(r, c)), ghi_chu=f"10.Truy thu ĐH cột {c}: {chu(g(r, 'E')) or ''}", nguon="excel", tao_boi=BOI, tao_luc=LUC))
    chot = [dict(ky=KY, ktv_id=u, ket_qua=json.dumps(v), nguon="10.Lương LN + ĐH (chốt)") for u, v in chot.items()]
    chot_ca = [dict(ky=KY, nhom="LN", id=chu(r[0]), sau_kpi=so(g(r, "AY")), cong_ca_sau_kpi=so(g(r, "CM")), di_chuyen_sau_kpi=so(g(r, "CN")), nguon="10.Data LN (chốt)")
               for r in wb["10.Data LN"].iter_rows(min_row=2, values_only=True) if chu(r[0])]
    chot_ca += [dict(ky=KY, nhom="DH", id=chu(r[0]), sau_kpi=so(g(r, "BM")), cong_ca_sau_kpi=so(g(r, "AU")), di_chuyen_sau_kpi=so(g(r, "AM")), nguon="10.Data ĐH (chốt)")
                for r in wb["10.Data ĐH"].iter_rows(min_row=2, values_only=True) if chu(r[0])]
    # ---- bang tra
    bt = []
    dgc = list(wb["ĐG di chuyển,Q1"].iter_rows(min_row=1, max_row=200, values_only=True))
    for r in dgc[1:12]:
        if isinstance(g(r, "C"), (int, float)):
            bt.append(dict(bang="di_chuyen", khoa=str(int(g(r, "C"))), gia_tri=json.dumps({"tu_km": g(r, "C"), "nhan": g(r, "E"), "tien": g(r, "D")}, ensure_ascii=False)))
    vat, cpl = {}, {}
    for r in dgc[1:]:
        if chu(g(r, "S")) and chu(g(r, "S")) not in vat: vat[chu(g(r, "S"))] = so(g(r, "T")) or 0
        if chu(g(r, "V")) and chu(g(r, "V")) not in cpl and so(g(r, "X")) is not None: cpl[chu(g(r, "V"))] = so(g(r, "X"))
    bt += [dict(bang="vat_tram", khoa=k, gia_tri=json.dumps(v)) for k, v in vat.items()]
    bt += [dict(bang="cong_ca_phan_loai", khoa=k, gia_tri=json.dumps(v)) for k, v in cpl.items()]
    cm = {}
    for r in wb["Hệ số B2B"].iter_rows(min_row=2, values_only=True):
        k = chu(g(r, "B"))
        if k and k not in cm and so(g(r, "M")) is not None: cm[k] = so(g(r, "M"))
    bt += [dict(bang="cong_ca_ma", khoa=k, gia_tri=json.dumps(v)) for k, v in cm.items()]
    mn = {}
    for i, r in enumerate(wb["7 tỉnh miền núi"].iter_rows(min_row=1, max_row=40, values_only=True), 1):
        t = chu(g(r, "C"))
        if not t or i < 3: continue
        x = mn.setdefault(t, {"trong_ds": False, "dac_biet": so(g(r, "H")) or 0})
        if 3 <= i <= 19: x["trong_ds"] = True
    mn = {k: v for k, v in mn.items() if v["trong_ds"] or v["dac_biet"]}
    bt += [dict(bang="mien_nui", khoa=k, gia_tri=json.dumps(v)) for k, v in mn.items()]
    bt += [dict(bang="tinh_rieng", khoa=k, gia_tri=json.dumps({"ghi_chu": "Q2 + phí DV lấy từ sheet riêng (10.Thu Ngọc-XT)"}, ensure_ascii=False)) for k in TINH_RIENG]
    # bang tra dieu hoa
    dcd = list(wb["Di chuyển ĐH"].iter_rows(min_row=1, max_row=1000, values_only=True))
    bt += [dict(bang="dh_di_chuyen", khoa=str(int(g(r, "F"))), gia_tri=json.dumps({"tu_km": g(r, "F"), "tien": g(r, "G")}))
           for r in dcd if so(g(r, "F")) is not None and so(g(r, "G")) is not None]
    lm = {}
    for r in dcd:
        if chu(g(r, "AR")) and chu(g(r, "AR")) not in lm and chu(g(r, "AX")): lm[chu(g(r, "AR"))] = chu(g(r, "AX"))
    bt += [dict(bang="dh_loai_may", khoa=k, gia_tri=json.dumps(v, ensure_ascii=False)) for k, v in lm.items()]
    gh = {}
    for r in wb["Hệ số B2B"].iter_rows(min_row=2, values_only=True):
        k = chu(g(r, "A"))
        if k and k.lower() not in gh and so(g(r, "M")) is not None: gh[k.lower()] = so(g(r, "M"))
    bt += [dict(bang="cong_ca_ghep", khoa=k, gia_tri=json.dumps(v)) for k, v in gh.items()]
    cs = list(wb["CS Thưởng điều hòa"].iter_rows(min_row=1, max_row=12, values_only=True))
    for bang, dong in (("dh_thuong_tp", cs[1:4]), ("dh_thuong_tinh", cs[6:10])):
        bt += [dict(bang=bang, khoa=str(g(r, "J")), gia_tri=json.dumps({"tu_gio": g(r, "J"), "tien": g(r, "K")})) for r in dong if so(g(r, "J")) is not None]
    # bang loi linh kien -> nhom loi / dich vu / su vu / van chuyen (may de xuat, lib/deXuat.ts)
    pdv = openpyxl.load_workbook(XLSX_PDV, read_only=True, data_only=True)
    loi = {}
    for r in pdv["Nhóm, Công ca,ĐM"].iter_rows(min_row=3, values_only=True):
        k = g(r, "X")
        if k is not None and str(k).strip() and str(k).strip().lower() not in loi:
            loi[str(k).strip().lower()] = {"nhom_loi": chu(g(r, "Y")), "dich_vu": chu(g(r, "Z")), "su_vu": chu(g(r, "AA")), "van_chuyen": chu(g(r, "AB"))}
    bt += [dict(bang="loi_lk", khoa=k, gia_tri=json.dumps(v, ensure_ascii=False)) for k, v in loi.items()]
    # bang dia diem + phan ma cho may tinh km / DMX / vung / khu vuc / ma DV (lib/deXuat.ts deXuatThem, maDichVu). Khoa = chu thuong, bo khoang trang 2 dau.
    def tra(sheet, khoa, gia, dau=1):
        m = {}
        for r in pdv[sheet].iter_rows(min_row=dau, values_only=True):
            k = g(r, khoa)
            if k is None or (isinstance(k, str) and (not k.strip() or k.startswith("#"))): continue
            k = (str(int(k)) if isinstance(k, float) and k.is_integer() else str(k)).strip().lower()
            if k in m: continue
            v = gia(r)
            if v is None: continue
            m[k] = v
        return m
    ngay = lambda v: v.strftime("%Y-%m-%d %H:%M:%S") if isinstance(v, dt.datetime) else None
    them = {
        "noi_di_xa": tra("TÍNH NƠI ĐI", "A", lambda r: chu(g(r, "F"))), "noi_di_huyen": tra("TÍNH NƠI ĐI", "B", lambda r: chu(g(r, "F"))),
        "noi_di_fix": tra("TÍNH NƠI ĐI", "C", lambda r: chu(g(r, "F"))), "do_km": tra("Đo KM", "C", lambda r: so(g(r, "D"))),
        "khu_vuc_huyen": tra("Nguồn PB, ĐC, TG", "Z", lambda r: {"khu_vuc": chu(g(r, "AB")), "vung": chu(g(r, "AC"))}),
        "km_rieng_ktv": tra("TÍNH KM RIÊNG", "A", lambda r: {"khu_vuc": chu(g(r, "C")), "diem": chu(g(r, "D")), "tu_ngay": ngay(g(r, "F"))}),
        "km_rieng_kv": tra("TÍNH KM RIÊNG", "B", lambda r: chu(g(r, "D"))), "mn7_diem": tra("7 tỉnh MN", "C", lambda r: chu(g(r, "D"))),
        "phan_ma_sp": tra("Phân Mã", "Q", lambda r: {"nhom_tb": chu(g(r, "H")), "thiet_bi": chu(g(r, "I"))}), "phan_ma_ghep": tra("Phân Mã", "L", lambda r: chu(g(r, "M"))),
    }
    # bang "Gio thuong" (nguong gio B2:I2 + hang A3:A14) + he so thuong ("He so B2B" B -> O; tim thay ma ma o trong = 0)
    gt = list(pdv["Giờ thưởng"].iter_rows(min_row=1, max_row=14, values_only=True))
    bt.append(dict(bang="gio_thuong", khoa="__nguong__", gia_tri=json.dumps([gt[1][i] for i in range(1, 9)])))
    for r in gt[2:14]:
        if chu(r[0]): bt.append(dict(bang="gio_thuong", khoa=str(r[0]).strip().lower(), gia_tri=json.dumps([so(r[i]) for i in range(1, 9)])))
    hst = {}
    for r in pdv["Hệ số B2B"].iter_rows(min_row=2, values_only=True):
        k = chu(g(r, "B"))
        if k and k.lower() not in hst: hst[k.lower()] = so(g(r, "O")) or 0
    bt += [dict(bang="he_so_thuong", khoa=k, gia_tri=json.dumps(v)) for k, v in hst.items()]
    print(f"  bang_tra gio_thuong: {sum(1 for x in bt if x['bang'] == 'gio_thuong')} · he_so_thuong: {len(hst)}")
    for b_, m in them.items():
        bt += [dict(bang=b_, khoa=k, gia_tri=json.dumps(v, ensure_ascii=False)) for k, v in m.items()]
        print(f"  bang_tra {b_}: {len(m)}")
    for x in bt: x["ky_hieu_luc"] = KY

    with open(SEED / "t10_luong.sql", "w", encoding="utf-8") as f:
        for b in ("danh_gia_ca", "kpi_ky", "khoan_ky", "chot_nguoi", "chot_ca", "luong_ca", "luong_nguoi"):
            f.write(f"DELETE FROM {b} WHERE ky = '{KY}';\n")
        # dau vao KPI da khoa (POST /ky/:ky/khoa-kpi) -> giu nguyen, khong ghi de
        f.write(f"DELETE FROM kpi_dau_vao WHERE ky = '{KY}' AND khoa_luc IS NULL;\n")
        f.write(f"DELETE FROM bang_tra WHERE ky_hieu_luc = '{KY}' AND bang NOT IN ('hang_so', 'hang_so_kpi', 'hang_so_de_xuat', 'hang_so_dia_diem', 'hang_so_thuong', 'hang_so_do_pha');\n")
        chen(f, "danh_gia_ca", dg); chen(f, "kpi_ky", kpi); chen(f, "kpi_dau_vao", kpi_dau_vao, "INSERT OR IGNORE"); chen(f, "khoan_ky", khoan); chen(f, "chot_nguoi", chot); chen(f, "chot_ca", chot_ca)
        chen(f, "bang_tra", [{k: x[k] for k in ("ky_hieu_luc", "bang", "khoa", "gia_tri")} for x in bt])
        f.write(f"INSERT INTO dong_bo_log (ky, nguon, luc, boi, so_dong, ket_qua) VALUES ('{KY}', 'excel', '{LUC}', '{BOI}', {len(dg)}, 'ok: đánh giá ca + khoản + số chốt');\n")
    print("Xong -> seed/t10_luong.sql")


if __name__ == "__main__":
    main()
