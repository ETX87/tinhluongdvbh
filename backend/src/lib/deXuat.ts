/**
 * MAY DE XUAT danh gia ca (tang A) - nguon dinh nghia DUY NHAT (dot S2, 2026-12-17).
 * Chep dung cong thuc cot BR "3T - Dich vu (tu he thong)" + BS "Nhom su vu cap 1 (tu he thong)" sheet "0.0" file
 * "0.0 (TONG) Phi dich vu bao hanh Karofi - 10.2026" va bang "Nhom, Cong ca, DM" (cot X..AB: loi linh kien -> nhom loi / dich vu / su vu / van chuyen).
 * Da doi chieu T10: 17.755/17.755 ca khop ca 2 cot. So sanh chuoi khong phan biet hoa thuong (nhu Excel).
 * Ket qua cuoi = may, tru khi nguoi ra (TNGS) sua tren man Ra ngoai le.
 */
import { diemTheoTen, kmTheoHuyen, kmTheoTen } from "./tenXa";

export interface LoiLk { nhom_loi: string | null; dich_vu: string | null; su_vu: string | null; van_chuyen: string | null }
export interface HangSoDeXuat { dh_doi: string[];
  sp_hc18: string[]; tu_mach: string; mang_ve: string; loai_yc_quay_ke: string; ly_do_ve_hang: string;
  hinh_thuc_khao_sat: string[]; hinh_thuc_lap_may: string; cach_xu_ly_khong_loi: string[];
  dv_khao_sat: string; dv_bao_hanh: string; dv_lap_dat: string; dv_sua_quay_ke: string; su_vu_khong: string;
  /** Ra ngoai le: ty le ca LN co diem rui ro cao nhat dua vao danh sach; km lon; su vu luon ra */
  ra_ty_le: number; ra_km_nguong: number; ra_su_vu: string[];
  /** Co may hoc: ty le ca LN it tin cay nhat dua cho nguoi xem (thay ra_ty_le) */
  hoc_ty_le_xem: number;
}
export const HANG_SO_DE_XUAT_MAC_DINH: HangSoDeXuat = { dh_doi: ["Bảo hành tại nhà|Không=Khảo sát|Không", "|=Khảo sát|Không"],
  sp_hc18: ["Cây nóng lạnh KAROFI HC18", "Cây nóng lạnh KAROFI HC18RO"], tu_mach: "mạch", mang_ve: "Thực sự mang về bảo hành",
  loai_yc_quay_ke: "XLSC Quầy kệ", ly_do_ve_hang: "Mang máy về TTBH của hãng", hinh_thuc_khao_sat: ["Kiểm tra, tư vấn tại nhà", "Khảo sát"],
  hinh_thuc_lap_may: "Lắp máy",
  cach_xu_ly_khong_loi: ["Không lỗi kỹ thuật (tư vấn / khách quan / lắp đặt / bảo dưỡng)", "Máy không lỗi (Máy hoạt động bình thường không có lỗi)", "Máy không lỗi"],
  dv_khao_sat: "Khảo sát", dv_bao_hanh: "Bảo hành tại nhà", dv_lap_dat: "Lắp đặt", dv_sua_quay_ke: "Sửa quầy kệ", su_vu_khong: "Không",
  ra_ty_le: 0.33, hoc_ty_le_xem: 0.15, ra_km_nguong: 100, ra_su_vu: ["Nạp gas", "Thay block + Nạp gas"],
};

export interface DauVaoDeXuat {
  luu_y_lk: string | null; cach_xu_ly: string | null; hinh_thuc_bh: string | null; loai_yeu_cau: string | null; ly_do_qua_han: string | null;
  san_pham: string | null; mang_ve_bh: string | null; ve_karofi: string | null; dt_sp: number | null; dt_lk: number | null; phi_dv: number | null;
}

const low = (v: unknown) => (v == null ? "" : String(v).trim().toLowerCase());
const eq = (a: unknown, b: string) => low(a) === b.toLowerCase();
const coTrong = (v: unknown, ds: string[]) => ds.some((x) => eq(v, x));
const duong = (v: unknown) => typeof v === "number" && v > 0;

/** bang loi_lk: khoa = chu thuong cua "Luu y thong tin loi linh kien" */
export function deXuat(c: DauVaoDeXuat, bang: Map<string, LoiLk>, h: HangSoDeXuat): { phan_loai: string | null; su_vu: string | null; co: string[] } {
  const co: string[] = [];
  const R = c.luu_y_lk ?? "";
  const b = bang.get(low(R)) ?? null;
  let pl: string | null;
  if (eq(c.ve_karofi, "Có") && coTrong(c.san_pham, h.sp_hc18) && low(R).includes(h.tu_mach)) pl = h.dv_bao_hanh;
  else if (eq(c.mang_ve_bh, h.mang_ve)) pl = h.dv_khao_sat;
  else if (eq(c.loai_yeu_cau, h.loai_yc_quay_ke)) pl = h.dv_sua_quay_ke;
  else if (eq(c.ly_do_qua_han, h.ly_do_ve_hang)) pl = h.dv_khao_sat;
  else if (coTrong(c.hinh_thuc_bh, h.hinh_thuc_khao_sat)) pl = h.dv_khao_sat;
  else if (!R.trim() && !eq(c.hinh_thuc_bh, h.hinh_thuc_lap_may)) pl = h.dv_khao_sat;
  else if (eq(c.hinh_thuc_bh, h.hinh_thuc_lap_may)) pl = h.dv_lap_dat;
  else if (coTrong(c.cach_xu_ly, h.cach_xu_ly_khong_loi)) pl = h.dv_khao_sat;
  else if (!b) { pl = null; co.push("lỗi linh kiện chưa có trong bảng"); }
  else if (eq(b.dich_vu, h.dv_khao_sat) && (duong(c.phi_dv) || duong(c.dt_lk) || duong(c.dt_sp))) pl = h.dv_bao_hanh;
  else pl = b.dich_vu;
  const sv = pl != null && (eq(pl, h.dv_lap_dat) || eq(pl, h.dv_khao_sat)) ? h.su_vu_khong : b?.su_vu ?? null;
  if (sv == null && !co.length) co.push("lỗi linh kiện chưa có trong bảng");
  return { phan_loai: pl, su_vu: sv, co };
}

// ============ May tinh them (dot S2 tiep): vung, khu vuc, DMX / thay loi, diem di + km, ma DV ============
// Chep cot BX, BM, BH->BN, BJ/BI->BL, DQ/DO/DN/DP->DS sheet "0.0" file Phi DV T10. Doi chieu T10: 17.755/17.755 ca moi cot
// (ma DV 17.754 - 1 ca bang "Phan Ma" ghi #N/A, Excel cung loi).
export interface BangDiaDiem {
  noi_di_xa: Map<string, string>; noi_di_huyen: Map<string, string>; noi_di_fix: Map<string, string>;   // "TINH NOI DI" A / B / C -> F
  do_km: Map<string, number>;                                                                         // "Do KM": "diem di - diem den" -> km
  khu_vuc: Map<string, { khu_vuc: string | null; vung: string | null }>;                               // "Nguon PB" Z -> AB / AC
  km_rieng_ktv: Map<string, { khu_vuc: string | null; diem: string | null; tu_ngay: string | null }>;   // "TINH KM RIENG" A -> C, D, F
  km_rieng_kv: Map<string, string>;                                                                   // "TINH KM RIENG" B (user;huyen, tinh) -> D
  mn7_diem: Map<string, string>;                                                                      // "7 tinh MN" C -> D
  phan_ma_sp: Map<string, { nhom_tb: string | null; thiet_bi: string | null }>;                       // "Phan Ma" Q -> H, I
  phan_ma_ghep: Map<string, string>;                                                                  // "Phan Ma" L -> M
}
export interface HangSoDiaDiem {
  tinh_thanh_pho: string[]; tinh_bo_qua_thay_loi: string[]; loi_bao_duong: string[]; nguong_bao_duong: number; loai_yc_thay_loi: string[];
  nhom_yc_dmx: string; nguong_thay_loi_thap: number; nguong_thay_loi_cao: number; ca_trung: string; km_ten_lech: number;
}
export const HANG_SO_DIA_DIEM_MAC_DINH: HangSoDiaDiem = {
  tinh_thanh_pho: ["Hà Nội", "Hồ Chí Minh", "Đà Nẵng", "Hải Phòng", "Thành phố Hà Nội", "Thành phố Hồ Chí Minh", "Thành phố Đà Nẵng", "Thành phố Hải Phòng"],
  tinh_bo_qua_thay_loi: ["Hà Nội", "Thành phố Hà Nội", "Hồ Chí Minh", "Thành phố Hồ Chí Minh", "Bình Dương", "Tỉnh Bình Dương", "Đồng Nai", "Tỉnh Đồng Nai"],
  loi_bao_duong: ["[Bảo trì bảo dưỡng] [CNL] Bảo dưỡng thu phí", "[Bảo trì bảo dưỡng] [MNL] Bảo dưỡng thu phí", "[Bảo dưỡng thay thế] Thay linh kiện, lõi lọc không tính phí",
    "[Bảo dưỡng thay thế] Thay linh kiện, lõi lọc tính phí", "[Bảo trì bảo dưỡng] [CNL] Bảo dưỡng không thu phí", "[Bảo trì bảo dưỡng] [MLN] Bảo dưỡng thu phí",
    "[Bảo trì bảo dưỡng] [MNL] Bảo dưỡng không thu phí"],
  nguong_bao_duong: 395000,
  loai_yc_thay_loi: ["Thay thế lõi không sửa chữa", "Thay thế lõi và linh kiện không sửa chữa", "BTBD tính phí", "BTBD PTDV 3T", "BTBD miễn phí"],
  nhom_yc_dmx: "XLSC kho ĐMX", nguong_thay_loi_thap: 390000, nguong_thay_loi_cao: 1000000, ca_trung: "9. Ca Trùng, lặp, loại trừ",
  km_ten_lech: 3,      // cung 1 cap diem ghi 2 kieu ten ma km lech qua so nay -> khong tu lay, de nguoi xem
};

export interface DauVaoThem { tinh: string | null; huyen: string | null; xa: string | null; nhom_yeu_cau: string | null; loai_yeu_cau: string | null;
  luu_y_lk: string | null; xuat_hd: string | null; dt_lk: number | null; ktv_id: string | null; hoan_thanh: string | null; loai_tru: string | null }

/** Ten goc san pham: Excel RIGHT(M, LEN(M) - FIND("]") - 1) = bo moi thu den "]" va dung 1 ky tu sau no (khong trim) */
export const spGoc = (sp: string | null) => { const s = sp ?? ""; const i = s.indexOf("]"); return i >= 0 ? s.slice(i + 2) : s; };

export const CO_KM_UOC = "km máy ước theo huyện";
/** Dieu hoa: quy tac may -> dich vu tinh luong khi chua ai ra. T10/2026 nguoi ra doi "Bảo hành tại nhà | Không" thanh "Khảo sát" 20/26 ca, T11 19/25 ca */
export function dichVuDieuHoa(dv: string | null, sv: string | null, h: HangSoDeXuat): { dv: string | null; sv: string | null } {
  const k = low(`${dv ?? ""}|${sv ?? ""}`), d = h.dh_doi.find((x) => low(x.split("=")[0]) === k)?.split("=")[1]?.split("|");
  return d ? { dv: d[0], sv: d[1] } : { dv, sv };
}
export function deXuatThem(c: DauVaoThem, b: BangDiaDiem, h: HangSoDiaDiem) {
  const co: string[] = [];
  const D = c.tinh ?? "", E = c.huyen ?? "", F = c.xa ?? "";
  const BD = `${E}, ${D}`, BK = `${F}, ${E}, ${D}`;
  const kv = b.khu_vuc.get(low(BD));
  const vung = coTrong(D, h.tinh_thanh_pho) ? "Thành phố" : kv ? kv.vung : "Còn lại";
  const khu_vuc = eq(c.loai_tru, h.ca_trung) ? null : kv?.khu_vuc ?? null;
  // DMX / thay loi theo doanh thu linh kien
  const BF = typeof c.dt_lk === "number" ? c.dt_lk : 0;
  let BH: string;
  if (coTrong(D, h.tinh_bo_qua_thay_loi) || (c.xuat_hd ?? "") !== "") BH = "Bỏ qua";
  else if (coTrong(c.luu_y_lk, h.loi_bao_duong) && BF >= h.nguong_bao_duong) BH = "Tỉnh, có yêu cầu - Có dthu";
  else BH = (coTrong(c.loai_yeu_cau, h.loai_yc_thay_loi) ? "Tỉnh, có yêu cầu - " : "0") + (BF > 0 ? "Có dthu" : "0");
  const coYc = eq(BH, "Tỉnh, có yêu cầu - Có dthu");
  const dmx = eq(c.nhom_yeu_cau, h.nhom_yc_dmx) ? "ĐMX"
    : coYc && BF > h.nguong_thay_loi_thap && BF < h.nguong_thay_loi_cao ? "390K<Tỉnh<1M"
    : coYc && BF <= h.nguong_thay_loi_thap ? "Tỉnh<=390K" : coYc && BF >= h.nguong_thay_loi_cao ? "Tỉnh>=1M" : "còn lại";
  // diem xuat phat (BJ tinh rieng -> BI) + km
  const kr = b.km_rieng_ktv.get(low(c.ktv_id));
  const DA = !kr || !kr.tu_ngay ? "" : (c.hoan_thanh ?? "") >= kr.tu_ngay;   // "Ket thuc thu viec CTV 24h": tu ngay <= hoan thanh
  const DJ = b.mn7_diem.get(low(D)) ?? "";
  let BJ = "";
  if (DJ) BJ = DJ;
  else if (kr) BJ = DA !== false ? (eq(kr.khu_vuc, "ALL") ? kr.diem ?? "" : b.km_rieng_kv.get(low(`${c.ktv_id};${E}, ${D}`)) ?? "KHÔNG CÓ") : "";
  const diem_di = BJ === "" || BJ === "KHÔNG CÓ" ? b.noi_di_xa.get(low(BK)) ?? b.noi_di_huyen.get(low(BD)) ?? b.noi_di_fix.get(low(BD))
    ?? (F ? diemTheoTen(b.noi_di_xa, BK) : null) ?? diemTheoTen(b.noi_di_huyen, BD) : BJ;
  if (!diem_di) co.push("chưa có điểm xuất phát");
  let km = diem_di ? b.do_km.get(low(`${diem_di} - ${BK}`)) ?? (F ? kmTheoTen(b.do_km, `${diem_di} - ${BK}`, h.km_ten_lech) : null) : null;
  if (diem_di && km == null) {
    km = E && D ? kmTheoHuyen(b.do_km, diem_di, E, D) : null;
    co.push(km == null ? "chưa đo km cặp điểm này" : CO_KM_UOC);
  }
  return { vung, khu_vuc, dmx, diem_di, diem_den: BK, km, co };
}

/** Ma dich vu tieu chuan tu san pham + dich vu / su vu CUOI (sau ra soat) - "Phan Ma" Q -> thiet bi, L -> ma */
export function maDichVu(sanPham: string | null, phanLoai: string | null, suVu: string | null, b: BangDiaDiem) {
  const sp = b.phan_ma_sp.get(spGoc(sanPham).toLowerCase().trim());
  if (!sp) return null;
  const ghep = (eq(sp.thiet_bi, "Khác") ? `${sp.nhom_tb ?? ""}${sp.thiet_bi ?? ""}` : `${sp.thiet_bi ?? ""}`) + `${phanLoai ?? ""}${suVu ?? ""}`;
  return b.phan_ma_ghep.get(low(ghep)) ?? null;
}

/** Nap bang dia diem + phan ma tu bang_tra cua phien ban (khoa da la chu thuong) */
export async function napBangDiaDiem(db: D1Database, pb: string | null): Promise<BangDiaDiem | null> {
  if (!pb) return null;
  const rs = (await db.prepare(`SELECT bang, khoa, gia_tri FROM bang_tra WHERE ky_hieu_luc = ? AND bang IN
    ('noi_di_xa','noi_di_huyen','noi_di_fix','do_km','khu_vuc_huyen','km_rieng_ktv','km_rieng_kv','mn7_diem','phan_ma_sp','phan_ma_ghep')`).bind(pb).all()).results as any[];
  if (!rs.length) return null;
  const b: BangDiaDiem = { noi_di_xa: new Map(), noi_di_huyen: new Map(), noi_di_fix: new Map(), do_km: new Map(), khu_vuc: new Map(), km_rieng_ktv: new Map(),
    km_rieng_kv: new Map(), mn7_diem: new Map(), phan_ma_sp: new Map(), phan_ma_ghep: new Map() };
  const ten: Record<string, keyof BangDiaDiem> = { khu_vuc_huyen: "khu_vuc" } as any;
  for (const x of rs) (b[(ten[x.bang] ?? x.bang) as keyof BangDiaDiem] as Map<string, unknown>).set(x.khoa, JSON.parse(x.gia_tri));
  return b;
}
