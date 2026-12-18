/**
 * LOI TINH LUONG CTV / TRAM LOC NUOC - nguon dinh nghia DUY NHAT (dot S1, 2026-12-17).
 * Chep dung cong thuc file "2026.10 - C. Bang luong, KPI cho CTV Tram - LN, DH (chot)":
 *   - sheet "10.Data LN" (tung ca, cot AQ..CN) -> tinhCa()
 *   - sheet "10.Luong LN" (theo nguoi, 2 bo cong thuc CTV / Tram) + "Tinh thuong" -> tinhNguoi()
 * Da doi chieu T10: 8.759 ca LN + 73 ca DH, 142/142 nguoi lech 0d o moi cot tien (man "Doi chieu so chot", GET /api/doi-chieu).
 * Luong dieu hoa: sheet "10.Data DH" (AK..BM) -> tinhCaDH(), "10.Luong DH" -> phan dh_* trong tinhNguoi().
 * Quy uoc Excel giu nguyen: so sanh chuoi KHONG phan biet hoa thuong; ROUND = 15 chu so co nghia, .5 lam tron xa 0.
 * Moi hang so / nguong nam trong bang_tra (khong viet cung) - mac dinh HANG_SO_MAC_DINH chi de nap phien ban dau.
 */

// ---------- kieu du lieu ----------
export interface DanhGiaCa {
  id: string; ktv_id: string | null; loai_nguoi: string | null; dhkk: string | null; loai_tru: string | null; do_uu_tien: string | null;
  khach_khoa: string | null; loai_yeu_cau: string | null; phan_loai: string | null; su_vu_1: string | null; ma_dv: string | null; km: number | null;
  dmx_thay_loi: string | null; mang_ve_bh: string | null; sp_mang_ve: string | null; cho_may: string | null; di_2_lan: number | null;
  ho_tro_tt: number | null; phi_dv: number | null; xuat_hd: string | null; thuong: number | null; hoan_thanh: string | null; tinh: string | null; huyen: string | null;
  tiep_nhan?: string | null; san_pham?: string | null; phan_loai_tngs?: string | null; su_vu_tngs?: string | null; vung?: string | null;
  khu_vuc?: string | null; tien_gas?: number | null; khong_thuong?: string | null;
}
export interface BangTra {
  di_chuyen: { tu_km: number; nhan: string; tien: number }[];   // dai km (VLOOKUP gan dung theo tu_km)
  cong_ca_phan_loai: Record<string, number>;                  // phan loai -> cong ca CTV/Tram (khi ma DV khong co trong bang B2B)
  cong_ca_ma: Record<string, number>;                         // ma DV -> cong ca CTV ("He so B2B" cot M)
  mien_nui: Record<string, { trong_ds: boolean; dac_biet: number }>; // tinh -> co trong 7 tinh mien nui (tinh di chuyen rieng) / luong dac biet 160-200K
  vat_tram: Record<string, number>;                           // user tram -> thue suat VAT
  tinh_rieng: string[];                                       // user tinh rieng (Q2, phi DV lay tu khoan tinh_rieng_*)
  dh_di_chuyen: { tu_km: number; tien: number }[];            // "Di chuyen DH" F:G (VLOOKUP gan dung)
  dh_loai_may: Record<string, string>;                        // san pham -> loai may ("Di chuyen DH" AR -> AX)
  cong_ca_ghep: Record<string, number>;                       // loai may & dich vu & su vu (chu thuong) -> cong ca ("He so B2B" A -> M)
  dh_thuong_tp: { tu_gio: number; tien: number }[];           // thuong hoan thanh som DH - thanh pho
  dh_thuong_tinh: { tu_gio: number; tien: number }[];         // ... cac tinh con lai
  hang_so: HangSo;
}
export interface HangSo {
  kpi_san: number; cong_nap_gas: number; cong_sua_quay_ke: number; tien_cho_may: number;
  km_tren_100_goc: number; km_tren_100_moi_km: number; nhan_tren_100: string;
  mn7_den_10: number; mn7_den_20: number; mn7_moi_km_tren_20: number;
  san_mn_khao_sat: number; san_mn_khac: number;
  nguong_tncn: number; thue_tncn: number;
  tinh_khong_tru_phi_dv: string[]; uu_tien_thuong: string[]; loai_khong_thuong: string[];
  dmx_khong_cong: string[]; dmx_0d: string; dmx_50: string; dmx_50_km_toi_da: number;
  loai_yc_nhieu_may: string[]; loai_yc_quay_ke: string[]; phan_loai_kpi_100: string[];
  khong_di_chuyen: { tinh: string; huyen: string }[]; tinh_khong_cho_may: string; sp_cho_may: string[];
  mn_huyen_dac_biet: { tinh: string; huyen: string[] }[]; su_vu_x2: string[]; su_vu_x3: string;
  dh_km_tren_100_moi_km: number; dh_tien_van_chuyen: number; dh_gio_toi: number; dh_gio_bat_dau_hom_sau: number;
  dh_thuong_them: number; dh_thuong_them_gio: number; dh_doi_moi: string[]; dh_noi_thanh_tinh: string[]; dh_vung_thanh_pho: string;
}
export const HANG_SO_MAC_DINH: HangSo = {
  kpi_san: 0.7, cong_nap_gas: 300000, cong_sua_quay_ke: 340000, tien_cho_may: 50000,
  km_tren_100_goc: 285000, km_tren_100_moi_km: 3000, nhan_tren_100: "Từ 101 km trở lên",
  mn7_den_10: 50000, mn7_den_20: 70000, mn7_moi_km_tren_20: 5000,
  san_mn_khao_sat: 160000, san_mn_khac: 200000,
  nguong_tncn: 5000000, thue_tncn: 0.1,
  tinh_khong_tru_phi_dv: ["Hà Nội", "Hồ Chí Minh", "Bình Dương", "Đồng Nai", "Thành phố Hà Nội", "Thành phố Hồ Chí Minh", "Tỉnh Bình Dương", "Tỉnh Đồng Nai"],
  uu_tien_thuong: ["Cao", "Rất gấp", "Gấp"], loai_khong_thuong: ["1. KTV văn phòng", "B2B"],
  dmx_khong_cong: ["Tỉnh>=1M", "390K<Tỉnh<1M", "Tỉnh<=390K"], dmx_0d: "Tỉnh>=1M", dmx_50: "390K<Tỉnh<1M", dmx_50_km_toi_da: 30,
  loai_yc_nhieu_may: ["XLSC tại kho NSKX", "Xử lý nhiều máy", "Xử lý nhiều máy tại ST/NPP/ĐL/KH", "CT bảo hành miễn phí (nhiều sản phẩm)",
    "Xử lý nhiều máy chương trình bảo hành NSKX 1", "XLSC tại kho MT"],
  loai_yc_quay_ke: ["Khảo sát quầy kệ", "XLSC Quầy kệ"], phan_loai_kpi_100: ["XLSC Quầy kệ", "Khảo sát quầy kệ"],
  khong_di_chuyen: [{ tinh: "Lạng Sơn", huyen: "Lộc Bình" }], tinh_khong_cho_may: "Hồ Chí Minh", sp_cho_may: ["Nhóm cây nóng lạnh", "Nhóm máy lọc nước"],
  mn_huyen_dac_biet: [{ tinh: "Quảng Ninh", huyen: ["Tiên Yên", "Đầm Hà"] }], su_vu_x2: ["Nạp gas", "Thay block + Nạp gas"], su_vu_x3: "Thay block + Nạp gas",
  dh_km_tren_100_moi_km: 3000, dh_tien_van_chuyen: 50000, dh_gio_toi: 19, dh_gio_bat_dau_hom_sau: 8,
  dh_thuong_them: 50000, dh_thuong_them_gio: 48, dh_doi_moi: ["Lắp đặt đổi mới", "Đổi mới không lắp đặt"], dh_noi_thanh_tinh: ["Hà Nội", "Hồ Chí Minh"],
  dh_vung_thanh_pho: "Thành phố",
};

/** Loai khoan theo nguoi (bang khoan_ky) <-> cot "10.Luong LN". */
export const KHOAN: Record<string, string> = {
  q3: "Q3", thuong_thang_quy: "Thưởng tháng, quý", truy_linh_thue: "Truy lĩnh (có tính thuế)", truy_thu_thue: "Truy thu (có tính thuế)", tru_truoc_thue: "Trừ trước thuế (cột P \"Bỏ\" trong file)",
  truy_linh_khong_thue: "Truy lĩnh không tính thuế", phat_the: "Vi phạm KS (phạt thẻ)", truy_thu_khong_thue: "Truy thu không tính thuế",
  thu_ho: "Doanh thu sản phẩm thu hộ", coc: "Tiền cọc", mua_lk_thieu: "Doanh thu linh kiện mua thiếu", lk_thu_hoi: "Linh kiện cần thu hồi",
  cat_ma: "Truy thu linh kiện cắt mã", snk: "Trừ tiền linh kiện Sanaky",
  tinh_rieng_q2: "Q2 tính riêng", tinh_rieng_phi_dv: "Phí DV tính riêng",
  dh_truy_linh: "Điều hoà: truy lĩnh trước thuế", dh_truy_thu: "Điều hoà: truy thu trước thuế",
};

/** Cot ket qua theo nguoi (thu tu hien thi) - ma cot Excel "10.Luong LN" de doi chieu. */
export const COT_LUONG: [string, string, string][] = [
  ["kpi", "KPI", "I"], ["so_ca", "Số ca", "AJ"], ["cong_ca_sau_kpi", "Công ca sau KPI", "AX"], ["di_chuyen_sau_kpi", "Di chuyển sau KPI", "AY"],
  ["do_pha", "Đò phà (đã duyệt, trong di chuyển)", "—"], ["q2", "Q2 (sau KPI)", "J"], ["thuong_som", "Thưởng hoàn thành sớm", "K"], ["q3", "Q3", "L"], ["thuong_thang_quy", "Thưởng tháng, quý", "M"],
  ["truy_linh_thue", "Truy lĩnh có thuế", "N"], ["truy_thu_thue", "Truy thu có thuế", "O"], ["tru_truoc_thue", "Trừ trước thuế", "P"], ["tong_truoc_thue", "Tổng trước thuế", "Q"],
  ["vat_ty_le", "VAT trạm (%)", "R"], ["tncn", "Thuế TNCN", "S"], ["vat", "VAT trạm", "T"], ["sau_thue", "Thu nhập sau thuế", "U"],
  ["truy_linh_khong_thue", "Truy lĩnh không thuế", "V"], ["phat_the", "Phạt thẻ", "W"], ["phi_dv", "Phí DV / di chuyển thu KH", "X"],
  ["truy_thu_khong_thue", "Truy thu không thuế", "Y"], ["thu_ho", "Thu hộ", "Z"], ["coc", "Tiền cọc", "AA"], ["mua_lk_thieu", "LK mua thiếu", "AB"],
  ["lk_thu_hoi", "LK thu hồi", "AC"], ["cat_ma", "LK cắt mã", "AD"], ["snk", "LK Sanaky", "AE"], ["tong_giam_tru", "Tổng giảm trừ", "AF"],
  ["thuc_linh", "Thực lĩnh lọc nước", "AG"],
  ["dh_so_ca", "ĐH · số ca", "ĐH!H"], ["kpi_dh", "ĐH · KPI điều chỉnh", "ĐH!G"], ["dh_di_chuyen", "ĐH · di chuyển", "ĐH!I"], ["dh_cong_ca", "ĐH · công ca × KPI", "ĐH!J"],
  ["dh_gas", "ĐH · gas", "ĐH!K"], ["dh_thuong", "ĐH · thưởng", "ĐH!L"], ["dh_van_chuyen", "ĐH · vận chuyển", "ĐH!M"], ["dh_truy_linh", "ĐH · truy lĩnh", "ĐH!N"],
  ["dh_truy_thu", "ĐH · truy thu", "ĐH!Y"], ["dh_truoc_thue", "ĐH · tổng trước thuế", "ĐH!O"], ["dh_tncn", "ĐH · thuế TNCN", "ĐH!Q"], ["dh_vat", "ĐH · VAT trạm", "ĐH!R"],
  ["dh_sau_thue", "ĐH · sau thuế", "ĐH!S"], ["dh_phi_dv", "ĐH · phí DV", "ĐH!T"], ["dh_thuc_linh", "ĐH · thực lĩnh", "ĐH!U"],
  ["tong_thuc_linh", "Tổng thực lĩnh (LN + ĐH)", "BA"],
];

// ---------- ham Excel ----------
const low = (v: unknown) => (v == null ? "" : String(v).trim().toLowerCase());
const eq = (a: unknown, b: string) => low(a) === b.toLowerCase();
const coTrong = (v: unknown, ds: string[]) => ds.some((x) => eq(v, x));
const so = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
/** ROUND(x, 0) cua Excel: 15 chu so co nghia, .5 lam tron xa 0 */
export const rnd = (x: number) => { const a = Number(Math.abs(x).toPrecision(15)); return Math.sign(x) * Math.round(a); };
/** thu tu sap xep cua Excel (SORTBY): so truoc, chu sau (khong phan biet hoa thuong) */
const soSanhMa = (a: string, b: string) => {
  const na = /^\d+(\.\d+)?$/.test(a), nb = /^\d+(\.\d+)?$/.test(b);
  if (na && nb) return Number(a) - Number(b);
  if (na !== nb) return na ? -1 : 1;
  return low(a) < low(b) ? -1 : low(a) > low(b) ? 1 : 0;
};

export interface KetQuaCa {
  nhom?: "LN" | "DH"; id: string; ktv_id: string; di_chuyen: number; cong_ca: number; tong_truoc_kpi: number; kpi: number | null; sau_kpi: number;
  cong_ca_sau_kpi: number; di_chuyen_sau_kpi: number; thuong: number; phi_dv_tru: number; co: string[]; giai_thich: Record<string, unknown>;
}

/** Ca nao vao bang luong loc nuoc CTV / Tram */
export function vaoBangLuongLN(c: DanhGiaCa, bt: BangTra) {
  return (eq(c.loai_nguoi, "2. CTV") || eq(c.loai_nguoi, "3. Trạm")) && !eq(c.dhkk, "ĐHKK")
    && (!c.loai_tru || eq(c.loai_tru, "Không")) && !!c.ktv_id && !bt.tinh_rieng.some((u) => eq(c.ktv_id, u));
}

/** Tang B tung ca ("10.Data LN" AQ..CN). kpiCua(user) = KPI tong cua nguoi (10. KPI LN cot AP). */
export function tinhCa(ds: DanhGiaCa[], bt: BangTra, kpiCua: (u: string) => number | null): KetQuaCa[] {
  const h = bt.hang_so;
  // "ca duy nhat" (sheet Sort): ca DMX / xu ly nhieu may cung ngay + KTV + khach -> chi ca dau tien (theo ma ca) tinh di chuyen
  const loc = ds.filter((c) => eq(c.dmx_thay_loi, "ĐMX") || coTrong(c.loai_yeu_cau, h.loai_yc_nhieu_may))
    .sort((a, b) => soSanhMa(a.id, b.id));
  const duyNhat = new Map<string, boolean>(); const daGap = new Set<string>();
  for (const c of loc) { const k = low(`${(c.hoan_thanh ?? "").slice(0, 10)}|${c.ktv_id}|${c.khach_khoa}`); duyNhat.set(c.id, !daGap.has(k)); daGap.add(k); }
  const dai = [...bt.di_chuyen].sort((a, b) => a.tu_km - b.tu_km);
  const mnTinh = (t: string | null) => Object.entries(bt.mien_nui).find(([k]) => eq(t, k))?.[1];

  return ds.map((c) => {
    const co: string[] = [];
    const km = so(c.km);
    const band = km >= 1 ? [...dai].reverse().find((b) => b.tu_km <= km) ?? null : null;
    if (!band) co.push("thiếu km");
    const AP = duyNhat.has(c.id) ? duyNhat.get(c.id)! : null;
    const AQ = AP === false || eq(c.dmx_thay_loi, h.dmx_0d) || coTrong(c.loai_yeu_cau, h.loai_yc_quay_ke)
      || (eq(c.dmx_thay_loi, h.dmx_50) && km <= h.dmx_50_km_toi_da) ? "0d" : eq(c.dmx_thay_loi, h.dmx_50) ? "50" : "du";
    const mn = mnTinh(c.tinh);
    const CE = mn?.trong_ds ? (km <= 10 ? h.mn7_den_10 : km <= 20 ? h.mn7_den_20 : h.mn7_den_20 + h.mn7_moi_km_tren_20 * (km - 20)) : 0;
    let ar: number;
    if (h.khong_di_chuyen.some((x) => eq(c.tinh, x.tinh) && eq(c.huyen, x.huyen)) || AQ === "0d") ar = 0;
    else if (!band || !eq(band.nhan, h.nhan_tren_100)) ar = (band?.tien ?? 0) * (AQ === "50" ? 0.5 : 1);
    else ar = (h.km_tren_100_goc + (km - 100) * h.km_tren_100_moi_km) * (AQ === "50" ? 0.5 : 1);
    const AR = Math.max(ar, CE);
    const AS = coTrong(c.su_vu_1, h.su_vu_x2) || eq(c.mang_ve_bh, "Thực sự Mang về bảo hành") || c.di_2_lan === 2
      ? AR + (eq(c.su_vu_1, h.su_vu_x3) ? AR : 0) + (eq(c.su_vu_1, "Nạp gas") ? AR : 0) : 0;
    const AT = eq(c.cho_may, "Có vận chuyển") ? h.tien_cho_may
      : eq(c.mang_ve_bh, "Thực sự Mang về bảo hành") && !eq(c.tinh, h.tinh_khong_cho_may) && coTrong(c.sp_mang_ve, h.sp_cho_may) ? h.tien_cho_may : 0;
    const AU = AR + AS + AT;
    let BZ: number | null;
    if (coTrong(c.su_vu_1, h.su_vu_x2)) BZ = h.cong_nap_gas;
    else if (eq(c.su_vu_1, "Sửa Quầy kệ")) BZ = h.cong_sua_quay_ke;
    else if (c.ma_dv && c.ma_dv in bt.cong_ca_ma) BZ = bt.cong_ca_ma[c.ma_dv];
    else { const k = Object.keys(bt.cong_ca_phan_loai).find((x) => eq(c.phan_loai, x)); BZ = k ? bt.cong_ca_phan_loai[k] : null; }
    if (BZ == null) co.push("không tra được công ca");
    const AV = coTrong(c.dmx_thay_loi, h.dmx_khong_cong) ? 0 : so(BZ);
    const AW = AU + AV + so(c.ho_tro_tt);
    const AX = coTrong(c.phan_loai, h.phan_loai_kpi_100) ? 1 : kpiCua(c.ktv_id ?? "");
    if (AX == null) co.push("thiếu KPI");
    const CO = so(mn?.dac_biet) + (h.mn_huyen_dac_biet.some((x) => eq(c.tinh, x.tinh) && coTrong(c.huyen, x.huyen)) ? 1 : 0);
    const CP = CO === 1 ? (eq(c.phan_loai, "Khảo sát") ? h.san_mn_khao_sat : h.san_mn_khac) : 0;
    const k = AX ?? 0;
    const AY = AX == null ? 0 : k < h.kpi_san ? AW * h.kpi_san : Math.max(AW * k, CP);
    const CM = AY === 0 ? 0 : Math.max(AV * k, AV * h.kpi_san);
    const BB = CO === 1 && AY === h.san_mn_khac ? 0 : so(c.thuong);
    const truPhi = !c.xuat_hd && !coTrong(c.tinh, h.tinh_khong_tru_phi_dv) ? so(c.phi_dv) : 0;
    return {
      id: c.id, ktv_id: c.ktv_id ?? "", di_chuyen: AU, cong_ca: AV, tong_truoc_kpi: AW, kpi: AX, sau_kpi: AY, cong_ca_sau_kpi: CM, di_chuyen_sau_kpi: AY - CM,
      thuong: BB, phi_dv_tru: truPhi, co,
      giai_thich: { km, dai_km: band?.nhan ?? null, che_do_di_chuyen: AQ, di_chuyen_co_ban: AR, them_mang_ve: AS, cho_may: AT, cong_ca: BZ, ho_tro_tt: so(c.ho_tro_tt),
        san_mien_nui: CP, ca_duy_nhat: AP },
    };
  });
}

/** Ca nao vao bang luong dieu hoa CTV / Tram */
export function vaoBangLuongDH(c: DanhGiaCa) {
  return (eq(c.loai_nguoi, "2. CTV") || eq(c.loai_nguoi, "3. Trạm")) && eq(c.dhkk, "ĐHKK") && (!c.loai_tru || eq(c.loai_tru, "Không")) && !!c.ktv_id;
}
const gio = (s: string | null | undefined) => (s ? Date.parse(s.replace(" ", "T") + "Z") : NaN);
const traGanDung = <T extends { tien: number }>(ds: T[], khoa: (x: T) => number, x: number) => { let kq: T | null = null; for (const d of ds) if (khoa(d) <= x) kq = d; return kq; };

/** Tung ca dieu hoa ("10.Data DH" AK..BM). Thu tu: gio hoan thanh GIAM dan (giong thu tu dong trong file) - ca dau nhom duoc tinh di chuyen. */
export function tinhCaDH(ds: DanhGiaCa[], bt: BangTra, kpiDhCua: (u: string) => number | null): KetQuaCa[] {
  const h = bt.hang_so;
  const thuTu = [...ds].sort((a, b) => (b.hoan_thanh ?? "").localeCompare(a.hoan_thanh ?? "") || soSanhMa(a.id, b.id));
  const dem = new Map<string, number>();
  const daiKm = [...bt.dh_di_chuyen].sort((a, b) => a.tu_km - b.tu_km);
  const tp = [...bt.dh_thuong_tp].sort((a, b) => a.tu_gio - b.tu_gio), tinh = [...bt.dh_thuong_tinh].sort((a, b) => a.tu_gio - b.tu_gio);
  return thuTu.map((c) => {
    const co: string[] = [];
    const khoa = low(`${c.ktv_id}|${c.khach_khoa}|${(c.hoan_thanh ?? "").slice(0, 10)}`);
    const BQ = (dem.get(khoa) ?? 0) + 1; dem.set(khoa, BQ);
    const km = so(c.km);
    const AK = BQ !== 1 ? 0 : traGanDung(daiKm, (x) => x.tu_km, km)?.tien ?? 0;
    const AL = km > 100 ? (km - 100) * h.dh_km_tren_100_moi_km : 0;
    const AM = eq(c.mang_ve_bh, "Thực sự mang về bảo hành") ? (AK + AL) * 2 : AK + AL;
    const loaiMay = Object.entries(bt.dh_loai_may).find(([k]) => eq(c.san_pham, k))?.[1] ?? null;
    const AP = bt.cong_ca_ghep[low(`${loaiMay ?? ""}${c.phan_loai_tngs ?? ""}${c.su_vu_tngs ?? ""}`)];
    if (AP == null) co.push("không tra được công ca ĐH");
    const tn = gio(c.tiep_nhan), ht = gio(c.hoan_thanh);
    const gioTn = new Date(tn).getUTCHours();
    const batDau = gioTn >= h.dh_gio_toi ? Date.UTC(new Date(tn).getUTCFullYear(), new Date(tn).getUTCMonth(), new Date(tn).getUTCDate() + 1, h.dh_gio_bat_dau_hom_sau) : tn;
    const AS = (ht - batDau) / 3_600_000;
    const AT = kpiDhCua(c.ktv_id ?? "");
    if (AT == null) co.push("thiếu KPI ĐH");
    const AU = AP == null || AT == null ? 0 : AT >= h.kpi_san ? AP * AT : AP * h.kpi_san;
    const AW = so(c.tien_gas);
    const AX = eq(c.cho_may, "Có vận chuyển") ? h.dh_tien_van_chuyen : 0;
    const thanhPho = eq(c.vung, h.dh_vung_thanh_pho);
    // Excel: chi ca THU 2 trong nhom mat thuong (dem = 2), ca thu 3+ van thuong - giu nguyen de khop so da chi (nghi van, xem TONG_HOP_LOGIC)
    const BG = (BQ === 2 ? "Không được thưởng hoàn thành sớm" : "") + (c.khong_thuong ?? "");
    const BH = BG === "Không được thưởng hoàn thành sớm" || !Number.isFinite(AS) ? 0 : traGanDung(thanhPho ? tp : tinh, (x) => x.tu_gio, AS)?.tien ?? 0;
    const khongThem = (eq(c.khu_vuc, "Nội thành") && coTrong(c.tinh, h.dh_noi_thanh_tinh)) || BG === "Không được thưởng hoàn thành sớm";
    const BJ = khongThem ? 0 : AS <= h.dh_thuong_them_gio && (AW > 0 || coTrong(c.phan_loai_tngs, h.dh_doi_moi)) ? h.dh_thuong_them : 0;
    const BK = BH + BJ;
    const BM = AM + AU + AW + AX + BK;
    return {
      nhom: "DH" as const, id: c.id, ktv_id: c.ktv_id ?? "", di_chuyen: AM, cong_ca: so(AP), tong_truoc_kpi: AM + so(AP) + AW + AX + BK, kpi: AT, sau_kpi: BM,
      cong_ca_sau_kpi: AU, di_chuyen_sau_kpi: AM, thuong: BK, phi_dv_tru: so(c.phi_dv), co,
      giai_thich: { km, thu_tu_trong_nhom: BQ, loai_may: loaiMay, gio_sua: Number.isFinite(AS) ? Math.round(AS * 100) / 100 : null, thuong_som: BH, thuong_them: BJ,
        gas: AW, van_chuyen: AX, vung: thanhPho ? "Thành phố" : "Còn lại" },
    };
  });
}

/** Tang tong hop theo nguoi: "10.Luong LN" + "10.Luong DH" + "Tinh thuong". tatCaCa = moi ca cua ky (ke ca KTV / DH) de cong thuong hoan thanh som LN.
 *  Nguong thue cheo: TNCN LN xet (truoc thue LN + truoc thue DH) >= nguong; TNCN DH xet (truoc thue DH + truoc thue LN) > nguong (DH khong lam tron). */
export function tinhNguoi(
  caLN: KetQuaCa[], caDH: KetQuaCa[], tatCaCa: DanhGiaCa[], loaiCua: (u: string) => string | null,
  khoan: { ktv_id: string; loai: string; so_tien: number }[], kpiCua: (u: string) => number | null, kpiDhCua: (u: string) => number | null, bt: BangTra,
  doPha: { ktv_id: string; nhom: string; so_tien: number }[] = [],
) {
  const h = bt.hang_so;
  const gom = new Map<string, { so_ca: number; q2: number; cm: number; cn: number; phi: number }>();
  for (const c of caLN) {
    const g = gom.get(c.ktv_id) ?? { so_ca: 0, q2: 0, cm: 0, cn: 0, phi: 0 };
    g.so_ca++; g.q2 += c.sau_kpi; g.cm += c.cong_ca_sau_kpi; g.cn += c.di_chuyen_sau_kpi; g.phi += c.phi_dv_tru; gom.set(c.ktv_id, g);
  }
  const gomDH = new Map<string, { n: number; dc: number; cc: number; gas: number; th: number; vc: number; phi: number }>();
  for (const c of caDH) {
    const g = gomDH.get(c.ktv_id) ?? { n: 0, dc: 0, cc: 0, gas: 0, th: 0, vc: 0, phi: 0 };
    const gt = c.giai_thich as any;
    g.n++; g.dc += c.di_chuyen; g.cc += c.cong_ca_sau_kpi; g.gas += gt.gas; g.th += c.thuong; g.vc += gt.van_chuyen; g.phi += c.phi_dv_tru; gomDH.set(c.ktv_id, g);
  }
  // Tien do pha DA DUYET -> cong vao di chuyen (chu he thong 17/12/2026 "cho vao cot phi di chuyen"), khong nhan KPI
  const dp = new Map<string, { ln: number; dh: number }>();
  for (const x of doPha) { const v = dp.get(x.ktv_id) ?? { ln: 0, dh: 0 }; if (x.nhom === "DH") v.dh += x.so_tien; else v.ln += x.so_tien; dp.set(x.ktv_id, v); }
  const thuong = new Map<string, number>();
  for (const c of tatCaCa) if (c.ktv_id && coTrong(c.do_uu_tien, h.uu_tien_thuong)) thuong.set(c.ktv_id, (thuong.get(c.ktv_id) ?? 0) + so(c.thuong));
  const kh = new Map<string, Record<string, number>>();
  for (const x of khoan) { const m = kh.get(x.ktv_id) ?? {}; m[x.loai] = (m[x.loai] ?? 0) + x.so_tien; kh.set(x.ktv_id, m); }
  const nguoi = new Set<string>([...gom.keys(), ...gomDH.keys(), ...bt.tinh_rieng, ...dp.keys()]);
  return [...nguoi].sort().map((u) => {
    const g = gom.get(u) ?? { so_ca: 0, q2: 0, cm: 0, cn: 0, phi: 0 };
    const d = { ...(gomDH.get(u) ?? { n: 0, dc: 0, cc: 0, gas: 0, th: 0, vc: 0, phi: 0 }) };
    const doPhaLN = dp.get(u)?.ln ?? 0, doPhaDH = dp.get(u)?.dh ?? 0;
    d.dc += doPhaDH;
    const k = kh.get(u) ?? {};
    const loai = loaiCua(u);
    const tram = eq(loai, "3. Trạm");
    const rieng = bt.tinh_rieng.some((x) => eq(u, x));
    const vatTyLe = tram ? (Object.entries(bt.vat_tram).find(([x]) => eq(u, x))?.[1] ?? 0) : 0;
    // --- loc nuoc: tong truoc thue
    const q2 = (rieng ? so(k.tinh_rieng_q2) : g.q2) + doPhaLN;
    const phi = rieng ? so(k.tinh_rieng_phi_dv) : g.phi;
    const thuongSom = coTrong(loai, h.loai_khong_thuong) ? 0 : thuong.get(u) ?? 0;
    const q3 = so(k.q3), ttq = so(k.thuong_thang_quy), tl = so(k.truy_linh_thue), tt = so(k.truy_thu_thue), tru = so(k.tru_truoc_thue);
    const Q = rnd(q2 + thuongSom + q3 + ttq + tl - tt - tru);
    // --- dieu hoa: tong truoc thue (O) -> thue (Q, R) -> thuc linh (U)
    const dO = rnd(d.dc + d.cc + d.gas + d.th + d.vc + so(k.dh_truy_linh) - so(k.dh_truy_thu));
    const dTncn = !tram && dO + Q > h.nguong_tncn ? dO * h.thue_tncn : 0;
    const dVat = tram ? rnd(vatTyLe * dO) : 0;
    const dS = dO - dTncn + dVat;
    const dU = dS - d.phi;
    // --- loc nuoc: thue + thuc linh
    const S = tram ? 0 : Q + dO < h.nguong_tncn ? 0 : rnd(Q * h.thue_tncn);
    const T = tram ? rnd(Q * vatTyLe) : 0;
    const U = tram ? Q + T : rnd(Q - S);
    // Tram: tong giam tru KHONG gom phat the (phat the tru rieng o cot "Tru vi pham" khi nap App luong HCNS)
    const giamTru = (tram ? 0 : so(k.phat_the)) + phi + so(k.truy_thu_khong_thue) + so(k.thu_ho) + so(k.coc) + so(k.mua_lk_thieu)
      + so(k.lk_thu_hoi) + so(k.cat_ma) + so(k.snk);
    const thucLinh = rnd(U + so(k.truy_linh_khong_thue) - giamTru);
    return {
      ktv_id: u, loai, so_ca: g.so_ca + d.n,
      ket_qua: {
        kpi: kpiCua(u), so_ca: g.so_ca, cong_ca_sau_kpi: rieng ? null : g.cm, di_chuyen_sau_kpi: rieng ? (doPhaLN || null) : g.cn + doPhaLN, do_pha: doPhaLN, dh_do_pha: doPhaDH, q2, thuong_som: thuongSom, q3,
        thuong_thang_quy: ttq, truy_linh_thue: tl, truy_thu_thue: tt, tru_truoc_thue: tru, tong_truoc_thue: Q, vat_ty_le: vatTyLe, tncn: S, vat: T, sau_thue: U,
        truy_linh_khong_thue: so(k.truy_linh_khong_thue), phat_the: so(k.phat_the), phi_dv: phi, truy_thu_khong_thue: so(k.truy_thu_khong_thue),
        thu_ho: so(k.thu_ho), coc: so(k.coc), mua_lk_thieu: so(k.mua_lk_thieu), lk_thu_hoi: so(k.lk_thu_hoi), cat_ma: so(k.cat_ma), snk: so(k.snk),
        tong_giam_tru: giamTru, thuc_linh: thucLinh, tinh_rieng: rieng,
        dh_so_ca: d.n, kpi_dh: d.n ? kpiDhCua(u) : null, dh_di_chuyen: d.dc, dh_cong_ca: d.cc, dh_gas: d.gas, dh_thuong: d.th, dh_van_chuyen: d.vc,
        dh_truy_linh: so(k.dh_truy_linh), dh_truy_thu: so(k.dh_truy_thu), dh_truoc_thue: dO, dh_tncn: dTncn, dh_vat: dVat, dh_sau_thue: dS, dh_phi_dv: d.phi,
        dh_thuc_linh: dU, tong_thuc_linh: thucLinh + dU,
      } as Record<string, number | boolean | null>,
    };
  });
}
