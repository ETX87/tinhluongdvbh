"""Ca da co ket qua cuoi cua 1 thang (sheet "0.0" file "0.0 (TONG) Phi dich vu ...") -> seed/ca_<ky>.sql, lam MAU HOC cho may hoc dich vu (khong commit: co ma nguoi).
Dung: python scripts/nap_ca_thang.py "<file .xlsb>" 202611 ; mo ky tren app truoc khi nap, nap xong: Ra ngoai le > May de xuat > Hoc mo hinh tu ky nay.
Ky nap kieu nay co nguon 'excel': khong keo de tu DVBH duoc. File khong co KPI / khoan nen KHONG dung de tra luong."""
import datetime as dt, hashlib, sys
import pyxlsb
from openpyxl.utils import column_index_from_string as CI

LOI = {"0x0", "0x7", "0xf", "0x17", "0x1d", "0x24", "0x2a"}
CHU = dict(ktv_id="BO", loai_nguoi="DG", dhkk="AN", loai_tru="BP", loai_tru_goc="BP", do_uu_tien="G", loai_yeu_cau="P", nhom_yeu_cau="O", phan_loai="BV", su_vu_1="BW", ma_dv="DS", dmx_thay_loi="BN", mang_ve_bh="CH", sp_mang_ve="CO",
           cho_may="BQ", xuat_hd="AY", tinh="D", huyen="E", xa="F", san_pham="M", phan_loai_tngs="BT", su_vu_tngs="BU", vung="BX", khu_vuc="BM", luu_y_lk="R", cach_xu_ly="S", hinh_thuc_bh="U", ly_do_qua_han="Y", ve_karofi="CG",
           phong_ban="AW", svip="DF", khong_thuong_ca="CK")
SO = dict(km="BL", di_2_lan="EI", ho_tro_tt="CL", phi_dv="BG", thuong="CF", dt_sp="BE", dt_lk="BF", ty_le_svip="DH", thuong_bh019="CM", xep_hang="CC", dinh_muc="CD", gio_tru="EV")
GIO = dict(tiep_nhan="V", hoan_thanh="X")


def chu(v):
    if v is None: return None
    s = str(int(v) if isinstance(v, float) and v.is_integer() else v).strip()
    return None if not s or s in LOI or s.startswith("#") else s


def so(v):
    if isinstance(v, str) and v.endswith("%"):      # ty le SVIP T11 dan dang chu "16.7%"
        try: return round(float(v[:-1].replace(",", ".")) / 100, 6)
        except ValueError: return None
    return float(v) if isinstance(v, (int, float)) and not isinstance(v, bool) else None


gio = lambda v: (dt.datetime(1899, 12, 30) + dt.timedelta(seconds=round(v * 86400))).strftime("%Y-%m-%d %H:%M:%S") if isinstance(v, float) else chu(v)
q = lambda v: "NULL" if v is None else repr(v) if isinstance(v, float) else "'" + v.replace("'", "''") + "'"


def main():
    tep, ky = sys.argv[1], sys.argv[2]
    dong = {}
    with pyxlsb.open_workbook(tep) as wb, wb.get_sheet("0.0") as sh:
        for r in sh.rows(sparse=True):
            d = {c.c: c.v for c in r if c.v is not None}
            ma = chu(d.get(0))
            if not ma or ma == "Mã yêu cầu" or ma in dong: continue
            g = lambda c: d.get(CI(c) - 1)
            dong[ma] = {"ky": ky, "id": ma, "nguon": "excel", "khach_khoa": hashlib.sha1((chu(g("C")) or "").lower().encode()).hexdigest()[:16],
                        **{k: chu(g(c)) for k, c in CHU.items()}, **{k: so(g(c)) for k, c in SO.items()}, **{k: gio(g(c)) for k, c in GIO.items()}}
    ds = list(dong.values()); cot = list(ds[0])
    if {x["hoan_thanh"][:7].replace("-", "") for x in ds if x["hoan_thanh"]} != {ky}: sys.exit("File khong dung thang " + ky)
    with open(f"seed/ca_{ky}.sql", "w", encoding="utf-8") as f:
        f.write(f"DELETE FROM danh_gia_ca WHERE ky = '{ky}';\n")
        for i in range(0, len(ds), 20):
            f.write(f"INSERT INTO danh_gia_ca ({', '.join(cot)}) VALUES\n" + ",\n".join("(" + ", ".join(q(x[c]) for c in cot) + ")" for x in ds[i:i + 20]) + ";\n")
    print(len(ds), "ca")


if __name__ == "__main__":
    main()
