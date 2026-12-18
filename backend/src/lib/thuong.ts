/**
 * THUONG CA + MANG VE BAO HANH - nguon dinh nghia DUY NHAT (dot S2, 2026-12-18).
 * Chep cot CA (gio xu ly), CE (dieu kien thuong), CJ (thuong nap gas nhanh), DD (he so thuong), CQ (thuong KH VIP), CF (tien thuong) va CH (mang ve BH)
 * sheet "0.0" file Phi DV T10 + bang "Gio thuong", "He so B2B" cot O. Doi chieu T10: 17.755/17.755 ca khop moi cot.
 * Thuong tinh lai MOI LAN TINH LUONG (phu thuoc dich vu / su vu / ma DV CUOI sau ra soat + ty le DMX <= 24h cua ca ky).
 */
export interface CaThuong {
  id: string; ktv_id: string | null; loai_nguoi: string | null; dhkk: string | null; loai_tru_goc: string | null; mien_ktv: string | null;
  nhom_yeu_cau: string | null; loai_yeu_cau: string | null; do_uu_tien: string | null; vung: string | null; su_vu_tngs: string | null; ma_dv: string | null;
  km: number | null; tiep_nhan: string | null; hoan_thanh: string | null; gio_tru: number | null; phong_ban: string | null; svip: string | null;
  ty_le_svip: number | null; khong_thuong_ca: string | null; thuong_bh019: number | null; xep_hang: number | null; dinh_muc: number | null;
  thu_viec_xong: boolean | null;
}
export interface BangThuong {
  nguong_gio: number[];                        // "Gio thuong" B2:I2 (giam dan)
  gio_thuong: Map<string, (number | null)[]>;  // nhan hang (chu thuong) -> tien theo cot nguong
  he_so: Map<string, number>;                  // ma DV (chu thuong) -> he so thuong ("He so B2B" O; tim thay ma o trong = 0)
}
export interface HangSoThuong {
  gio_toi: number; gio_hom_sau: number; ca_trung: string; mien_khong_thuong: string; loai_khong_thuong: string[]; nhom_yc_quay_ke: string;
  ty_le_dmx_24h: number; loai_yc_khong_thuong: string[]; dan_tem: string; svip_nguong: number; su_vu_nap_gas: string[];
  vung_nhanh: string[]; gio_nap_gas_nhanh: number; gio_nap_gas_cham: number; tien_nap_gas_nhanh: number;
  loai_yc_khong_vip: string[]; gio_vip: number; km_vip: number; phong_ban_vip: string[]; tien_vip_cao: number; tien_vip: number;
}
export const HANG_SO_THUONG_MAC_DINH: HangSoThuong = {
  gio_toi: 19, gio_hom_sau: 8, ca_trung: "9. Ca Trùng, lặp, loại trừ", mien_khong_thuong: "4. KTV Kinh doanh", loai_khong_thuong: ["1. KTV Văn phòng"],
  nhom_yc_quay_ke: "XLSC Quầy-Kệ trưng bày", ty_le_dmx_24h: 0.9,
  loai_yc_khong_thuong: ["Thay thế lõi không sửa chữa", "Thay thế lõi và linh kiện không sửa chữa", "BTBD tính phí", "BTBD PTDV 3T", "BTBD miễn phí"],
  dan_tem: "Dán tem tại siêu thị", svip_nguong: 0.7, su_vu_nap_gas: ["Thay block + Nạp gas", "Nạp gas"],
  vung_nhanh: ["Thành phố", "Trực thuộc tỉnh"], gio_nap_gas_nhanh: 48, gio_nap_gas_cham: 96, tien_nap_gas_nhanh: 50000,
  loai_yc_khong_vip: ["XLSC tại kho MT", "XLSC tại kho NSKX"], gio_vip: 12, km_vip: 30, phong_ban_vip: ["Minh Thành", "NSKX"], tien_vip_cao: 100000, tien_vip: 50000,
};

const low = (v: unknown) => (v == null ? "" : String(v).trim().toLowerCase());
const eq = (a: unknown, b: string) => low(a) === b.toLowerCase();
const coTrong = (v: unknown, ds: string[]) => ds.some((x) => eq(v, x));
const so = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const ms = (s: string | null) => (s ? Date.parse(s.replace(" ", "T") + "Z") : NaN);

/** So gio xu ly (CA): ca nhan tu 19h tinh tu 8h sang hom sau; tru gio app loi + gio gui hang B2B */
export function gioXuLy(c: { tiep_nhan: string | null; hoan_thanh: string | null; gio_tru: number | null }, h: HangSoThuong): number | null {
  const v = ms(c.tiep_nhan), x = ms(c.hoan_thanh);
  if (!Number.isFinite(v) || !Number.isFinite(x)) return null;
  const d = new Date(v);
  const bd = d.getUTCHours() >= h.gio_toi ? Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1, h.gio_hom_sau) : v;
  return x < bd ? 0 : (x - bd) / 3_600_000 - so(c.gio_tru);
}

/** INDEX("Gio thuong", MATCH(nhan, A, 0), MATCH(gio, nguong, -1)); o trong = 0; khong co nhan / khong khop = loi (null) */
function traGio(b: BangThuong, nhan: string, gio: number): number | null {
  const hang = b.gio_thuong.get(low(nhan));
  if (!hang) return null;
  let vt = -1;
  for (let i = 0; i < b.nguong_gio.length; i++) { if (b.nguong_gio[i] >= gio) vt = i; else break; }
  return vt < 0 ? null : so(hang[vt]);
}

/** Thuong ca (CF) cho ca ca ky. Tra Map id -> { thuong, gio, ...giai thich } */
export function tinhThuong(ds: CaThuong[], b: BangThuong, h: HangSoThuong) {
  const gioCa = new Map(ds.map((c) => [c.id, gioXuLy(c, h)]));
  // CI: ty le ca DMX xong <= 24h theo KTV
  const dmx = new Map<string, [number, number]>();
  for (const c of ds) if (eq(c.vung, "ĐMX")) { const v = dmx.get(c.ktv_id ?? "") ?? [0, 0]; v[1]++; if ((gioCa.get(c.id) ?? Infinity) <= 24) v[0]++; dmx.set(c.ktv_id ?? "", v); }
  const kq = new Map<string, { thuong: number; gio: number | null; dieu_kien: string; nap_gas_nhanh: number; he_so: number; vip: number }>();
  for (const c of ds) {
    const CA = gioCa.get(c.id) ?? null;
    const rg = coTrong(c.do_uu_tien, ["Gấp", "Rất gấp"]);
    const ty = eq(c.vung, "ĐMX") ? (() => { const v = dmx.get(c.ktv_id ?? "")!; return v[0] / v[1]; })() : null;
    const CE = eq(c.loai_tru_goc, h.ca_trung) || eq(c.mien_ktv, h.mien_khong_thuong) || coTrong(c.loai_nguoi, h.loai_khong_thuong) || eq(c.dhkk, "ĐHKK")
      || eq(c.nhom_yeu_cau, h.nhom_yc_quay_ke) || (ty != null && ty < h.ty_le_dmx_24h) || coTrong(c.loai_yeu_cau, h.loai_yc_khong_thuong)
      ? "Không được thưởng" : !rg && c.xep_hang != null && c.xep_hang <= so(c.dinh_muc) ? "Dưới định mức" : "Đủ KĐ";
    const CJ = !eq(c.dhkk, "Không") || CA == null ? 0 : coTrong(c.su_vu_tngs, h.su_vu_nap_gas)
      && ((CA <= h.gio_nap_gas_nhanh && coTrong(c.vung, h.vung_nhanh)) || (CA <= h.gio_nap_gas_cham && !coTrong(c.vung, h.vung_nhanh))) ? h.tien_nap_gas_nhanh : 0;
    const hsKey = low(c.ma_dv);
    const DD = eq(c.dhkk, "ĐHKK") ? 0 : b.he_so.has(hsKey) ? b.he_so.get(hsKey)! : 1;
    const CQ = CE === "Không được thưởng" || coTrong(c.loai_yeu_cau, h.loai_yc_khong_vip) || c.thu_viec_xong !== true || CA == null ? 0
      : CA <= h.gio_vip ? (!rg && so(c.km) > h.km_vip && coTrong(c.phong_ban, h.phong_ban_vip) ? h.tien_vip_cao : h.tien_vip) : 0;
    let v: number | null = 0;
    if (eq(c.loai_yeu_cau, h.dan_tem)) v = 0;                        // Excel: 2000 x "Nhom tinh luong" (chu) -> loi -> 0
    else if (CA == null) v = 0;
    else if (c.khong_thuong_ca) v = 0;
    else if ((eq(c.do_uu_tien, "Cao") && CE === "Dưới định mức") || CE === "Không được thưởng") v = 0;
    else if (eq(c.svip, "SVIP") && so(c.ty_le_svip) >= h.svip_nguong) v = traGio(b, (eq(c.vung, "Thành phố") ? "Thành phố " : "") + "SVIP>=70%", CA);
    else if (CJ > 0) v = CJ;
    else if (!eq(c.svip, "SVIP") && rg) v = traGio(b, (eq(c.vung, "Thành phố") ? "Thành phố " : "") + "Rất gấp, gấp", CA);
    else if (c.thu_viec_xong === true) v = 0;
    else v = traGio(b, c.vung ?? "", CA);
    const thuong = Math.max(v ?? 0, CQ) * DD + so(c.thuong_bh019);
    kq.set(c.id, { thuong, gio: CA, dieu_kien: CE, nap_gas_nhanh: CJ, he_so: DD, vip: CQ });
  }
  return kq;
}

/** "Thuc su Mang ve bao hanh" (CH): hinh thuc mang ve + (nhom loi 2 / 3, hoac cay nong lanh HC18 loi mach) + co trong du lieu sua tai kho */
export function mangVe(c: { hinh_thuc_bh: string | null; san_pham: string | null; luu_y_lk: string | null; ve_karofi: string | null }, nhomLoi: string | null) {
  const hc = coTrong(c.san_pham, ["Cây nóng lạnh KAROFI HC18", "Cây nóng lạnh KAROFI HC18RO"]) && low(c.luu_y_lk).includes("mạch");
  return coTrong(c.hinh_thuc_bh, ["Bảo hành tại Karofi", "Mang về bảo hành"]) && (coTrong(nhomLoi, ["Nhóm 2", "Nhóm 3"]) || hc) && eq(c.ve_karofi, "Có")
    ? "Thực sự Mang về bảo hành" : "Không";
}

/** Nap bang Gio thuong + he so thuong tu bang_tra */
export async function napBangThuong(db: D1Database, pb: string | null): Promise<BangThuong | null> {
  if (!pb) return null;
  const rs = (await db.prepare("SELECT bang, khoa, gia_tri FROM bang_tra WHERE ky_hieu_luc = ? AND bang IN ('gio_thuong', 'he_so_thuong')").bind(pb).all()).results as any[];
  if (!rs.length) return null;
  const b: BangThuong = { nguong_gio: [], gio_thuong: new Map(), he_so: new Map() };
  for (const x of rs) {
    const v = JSON.parse(x.gia_tri);
    if (x.bang === "he_so_thuong") b.he_so.set(x.khoa, v);
    else if (x.khoa === "__nguong__") b.nguong_gio = v;
    else b.gio_thuong.set(x.khoa, v);
  }
  return b;
}
