/**
 * SUA THAM SO TREN APP (KE_HOACH_MAN_HINH_VAI_TRO.md M2). Quyen "nhap" (Admin, Lam luong) - mac dinh cua middleware cho thao tac ghi.
 *  - Hang so + bang nho trong bang_tra (BANG_SUA): sua GIA TRI, giu dung kieu (so / chu / dung / doi tuong cung bo khoa), bat buoc ly do, ghi nhat ky truoc / sau.
 *  - Don gia ma dich vu (ma_dich_vu.don_gia, khoa: lib/thamSo.ts DON_GIA_NHAN).
 *  - Tao phien ban moi (sao bang_tra + ma_dich_vu + ma_tieu_chuan) va gan phien ban cho ky.
 * Phien ban dang duoc 1 ky DA KHOA dung -> chi xem (khong sua nguoc so da chi). Bang lon (do km, dia diem...) van nap bang file.
 */
import type { Hono, Context } from "hono";
import type { Env } from "../types";
import { kyHopLe, nowVN } from "../lib/ky";
import { DON_GIA_NHAN } from "../lib/thamSo";

type C = Context<{ Bindings: Env }>;

/** Bang duoc sua tren app: [ma bang, ten, mo ta] */
export const BANG_SUA: [string, string, string][] = [
  ["hang_so", "Hằng số lương CTV / Trạm", "Sàn KPI, công nạp gas, tiền chở máy, km trên 100…"],
  ["hang_so_kpi", "Hằng số KPI", "Trọng số, ngưỡng, chỉ tiêu mặc định"],
  ["hang_so_kpi_nguon", "KPI · chỉ tiêu và loại trừ", "Chỉ tiêu từng mục, đối tác được tính doanh thu, người không giao chỉ tiêu"],
  ["kpi_sla", "KPI · hạn xử lý (giờ)", "Theo khu vực và nhóm lỗi"],
  ["kpi_rtat", "KPI · RTAT mục tiêu (giờ)", "Theo khu vực; chỉ dùng cho kỳ trước 11/2026"],
  ["kpi_dt_tinh", "KPI · chỉ tiêu doanh thu / ca", "Theo tỉnh; tỉnh không có trong bảng thì không giao chỉ tiêu"],
  ["kpi_24h", "KPI · chỉ tiêu 24h từng người", "Người không có trong bảng dùng mức chung"],
  ["hang_so_thuong", "Thưởng ca", "Mức thưởng, hệ số, ngưỡng giờ"],
  ["hang_so_do_pha", "Đò phà", "Mức duyệt 50K / 200K, người duyệt"],
  ["hang_so_de_xuat", "Máy đề xuất / rủi ro", "Ngưỡng điểm rủi ro, tỷ lệ rà"],
  ["hang_so_ds_ca", "Danh sách theo ca", "SVIP: từ ngày, số tháng, số giờ; số ca máy gợi ý chở máy, đi 2 lần, ca trùng"],
  ["hang_so_dia_diem", "Km / địa điểm", "Ngưỡng km, quy tắc vùng"],
  ["di_chuyen", "Đơn giá di chuyển lọc nước", "Theo khoảng km"],
  ["dh_di_chuyen", "Đơn giá di chuyển điều hoà", "Theo khoảng km"],
  ["cong_ca_phan_loai", "Công ca theo phân loại", "Khảo sát, bảo hành tại nhà, lắp đặt…"],
  ["vat_tram", "VAT trạm", "Thuế suất từng trạm"],
  ["mien_nui", "Tỉnh miền núi", "Có trong danh sách / đặc biệt"],
  ["gio_thuong", "Giờ thưởng", "Ngưỡng giờ theo mức ưu tiên"],
  ["dh_thuong_tp", "Thưởng điều hoà · thành phố", ""],
  ["dh_thuong_tinh", "Thưởng điều hoà · tỉnh", ""],
  ["dh_loai_may", "Điều hoà · loại máy", "Công ca theo loại máy"],
  ["nguon_dvbh", "Ca lấy từ DVBH", "Tiến độ được tính, tài khoản dùng chung, gán tài khoản phụ về người nhận lương (dạng tài khoản phụ=ID)"],
  ["tinh_rieng", "Người tính riêng", "Q2 / phí DV nhập tay"],
];
const MA_BANG = BANG_SUA.map((x) => x[0]);

/** Phien ban bi khoa: co ky da xong moc chi_khoa dang dung phien ban nay */
async function pbKhoa(db: D1Database, pb: string) {
  return (await db.prepare(`SELECT k.ky FROM ky_luong k JOIN ky_moc m ON m.ky = k.ky AND m.moc = 'chi_khoa' AND m.xong_luc IS NOT NULL
    WHERE k.tham_so_ky = ? LIMIT 1`).bind(pb).first<{ ky: string }>())?.ky ?? null;
}
const kieu = (v: unknown) => (v === null ? "null" : Array.isArray(v) ? "mang" : typeof v);
/** Gia tri moi phai cung kieu gia tri cu; doi tuong phai cung bo khoa va tung khoa cung kieu (khong them / bot truong lam hong cong thuc) */
function cungKieu(cu: unknown, moi: unknown): string | null {
  if (kieu(cu) !== kieu(moi)) return `cần kiểu ${kieu(cu)}, nhận ${kieu(moi)}`;
  if (typeof moi === "number" && !Number.isFinite(moi)) return "số không hợp lệ";
  if (kieu(cu) === "object") {
    const a = Object.keys(cu as object).sort().join(","), b = Object.keys(moi as object).sort().join(",");
    if (a !== b) return `cần đúng các trường: ${a}`;
    for (const k of Object.keys(cu as object)) { const l = cungKieu((cu as any)[k], (moi as any)[k]); if (l) return `${k}: ${l}`; }
  }
  if (kieu(cu) === "mang") for (const x of moi as unknown[]) if (["object", "mang"].includes(kieu(x))) return "danh sách chỉ gồm số / chữ";
  return null;
}

export function dangKyThamSoSua(r: Hono<{ Bindings: Env }>, ghiNhatKy: (db: D1Database, x: any) => Promise<void>) {
  r.get("/tham-so/bang", async (c: C) => {
    const pb = c.req.query("pb");
    if (!kyHopLe(pb)) return c.json({ error: "THAM_SO_SAI" }, 400);
    const db = c.env.DB;
    const rs = (await db.prepare(`SELECT bang, khoa, gia_tri FROM bang_tra WHERE ky_hieu_luc = ? AND bang IN (SELECT value FROM json_each(?)) ORDER BY bang, khoa`)
      .bind(pb, JSON.stringify(MA_BANG)).all()).results as any[];
    const dungBoi = (await db.prepare("SELECT ky FROM ky_luong WHERE tham_so_ky = ? ORDER BY ky").bind(pb).all()).results.map((x: any) => x.ky);
    return c.json({ pb, khoa_boi: await pbKhoa(db, pb), dung_boi: dungBoi, bang: BANG_SUA,
      rows: rs.map((x) => ({ bang: x.bang, khoa: x.khoa, gia_tri: JSON.parse(x.gia_tri) })) });
  });

  r.post("/tham-so/sua", async (c: C) => {
    const b = await c.req.json<{ pb: string; bang: string; khoa: string; gia_tri: unknown; ly_do: string }>();
    if (!kyHopLe(b.pb) || !MA_BANG.includes(b.bang) || typeof b.khoa !== "string" || !(b.ly_do ?? "").trim()) return c.json({ error: "THAM_SO_SAI" }, 400);
    const db = c.env.DB, u = c.get("user");
    const khoaBoi = await pbKhoa(db, b.pb);
    if (khoaBoi) return c.json({ error: "KY_DA_KHOA", ky: khoaBoi, chi_tiet: `Phiên bản đang dùng cho kỳ đã khoá ${khoaBoi} — tạo phiên bản mới để sửa` }, 409);
    const cu = await db.prepare("SELECT gia_tri FROM bang_tra WHERE ky_hieu_luc = ? AND bang = ? AND khoa = ?").bind(b.pb, b.bang, b.khoa).first<{ gia_tri: string }>();
    if (!cu) return c.json({ error: "KHONG_TIM_THAY" }, 404);
    const truoc = JSON.parse(cu.gia_tri), loi = cungKieu(truoc, b.gia_tri);
    if (loi) return c.json({ error: "DU_LIEU_LOI", chi_tiet: loi }, 400);
    if (JSON.stringify(truoc) === JSON.stringify(b.gia_tri)) return c.json({ ok: true, khong_doi: true });
    await db.prepare("UPDATE bang_tra SET gia_tri = ? WHERE ky_hieu_luc = ? AND bang = ? AND khoa = ?").bind(JSON.stringify(b.gia_tri), b.pb, b.bang, b.khoa).run();
    await ghiNhatKy(db, { nguoi: u.email, hanh_dong: "Sửa tham số", doi_tuong: `${b.pb} · ${b.bang} · ${b.khoa}`, truoc, sau: b.gia_tri, ly_do: b.ly_do.trim() });
    return c.json({ ok: true, can_tinh_lai: true });
  });

  /** Sua don gia 1 ma dich vu (chi cac khoa DON_GIA_NHAN, so >= 0) */
  r.post("/tham-so/ma-dich-vu/sua", async (c: C) => {
    const b = await c.req.json<{ pb: string; ma: string; don_gia: Record<string, unknown>; ly_do: string }>();
    if (!kyHopLe(b.pb) || typeof b.ma !== "string" || !b.don_gia || typeof b.don_gia !== "object" || !(b.ly_do ?? "").trim()) return c.json({ error: "THAM_SO_SAI" }, 400);
    const hop = new Set(DON_GIA_NHAN.map((x) => x[0]));
    for (const [k, v] of Object.entries(b.don_gia)) {
      if (!hop.has(k)) return c.json({ error: "DU_LIEU_LOI", chi_tiet: `Không có cột đơn giá "${k}"` }, 400);
      if (v !== null && (typeof v !== "number" || !Number.isFinite(v) || v < 0)) return c.json({ error: "DU_LIEU_LOI", chi_tiet: `${k}: cần số ≥ 0 hoặc để trống` }, 400);
    }
    const db = c.env.DB, u = c.get("user");
    const khoaBoi = await pbKhoa(db, b.pb);
    if (khoaBoi) return c.json({ error: "KY_DA_KHOA", ky: khoaBoi }, 409);
    const cu = await db.prepare("SELECT don_gia FROM ma_dich_vu WHERE ky_hieu_luc = ? AND ma = ?").bind(b.pb, b.ma).first<{ don_gia: string | null }>();
    if (!cu) return c.json({ error: "KHONG_TIM_THAY" }, 404);
    const truoc = JSON.parse(cu.don_gia ?? "{}"), sau = { ...truoc };
    for (const [k, v] of Object.entries(b.don_gia)) { if (v === null) delete sau[k]; else sau[k] = v; }
    await db.prepare("UPDATE ma_dich_vu SET don_gia = ? WHERE ky_hieu_luc = ? AND ma = ?").bind(JSON.stringify(sau), b.pb, b.ma).run();
    await ghiNhatKy(db, { nguoi: u.email, hanh_dong: "Sửa đơn giá mã dịch vụ", doi_tuong: `${b.pb} · ${b.ma}`, truoc, sau, ly_do: b.ly_do.trim() });
    return c.json({ ok: true, can_tinh_lai: true });
  });

  /** Tao phien ban moi = sao toan bo bang tra + ma DV + ma tieu chuan cua phien ban `tu` */
  r.post("/tham-so/phien-ban", async (c: C) => {
    const b = await c.req.json<{ tu: string; den: string; ghi_chu?: string }>();
    if (!kyHopLe(b.tu) || !kyHopLe(b.den) || b.den <= b.tu) return c.json({ error: "THAM_SO_SAI", chi_tiet: "Kỳ hiệu lực mới phải sau phiên bản gốc" }, 400);
    const db = c.env.DB, u = c.get("user"), luc = nowVN();
    if (!(await db.prepare("SELECT 1 FROM tham_so_phien_ban WHERE ky_hieu_luc = ?").bind(b.tu).first())) return c.json({ error: "KHONG_TIM_THAY" }, 404);
    if (await db.prepare("SELECT 1 FROM tham_so_phien_ban WHERE ky_hieu_luc = ?").bind(b.den).first()) return c.json({ error: "DA_CO", chi_tiet: "Đã có phiên bản này" }, 409);
    const rs = await db.batch([
      db.prepare("INSERT INTO tham_so_phien_ban (ky_hieu_luc, nguon, nap_luc, nap_boi, ghi_chu) VALUES (?, ?, ?, ?, ?)").bind(b.den, `sao từ ${b.tu}`, luc, u.email, b.ghi_chu ?? null),
      db.prepare("INSERT INTO bang_tra (ky_hieu_luc, bang, khoa, gia_tri) SELECT ?, bang, khoa, gia_tri FROM bang_tra WHERE ky_hieu_luc = ?").bind(b.den, b.tu),
      db.prepare(`INSERT INTO ma_dich_vu (ky_hieu_luc, ma, ma_3t, thiet_bi, doi_tac, ma_doi_tac, nhom_tb, dich_vu, su_vu_1, su_vu_2, dvt, ghi_chu, don_gia)
        SELECT ?, ma, ma_3t, thiet_bi, doi_tac, ma_doi_tac, nhom_tb, dich_vu, su_vu_1, su_vu_2, dvt, ghi_chu, don_gia FROM ma_dich_vu WHERE ky_hieu_luc = ?`).bind(b.den, b.tu),
      db.prepare(`INSERT INTO ma_tieu_chuan (ky_hieu_luc, san_pham, san_pham_goc, hang, nhom_hang, dhkk, tinh_dt, nhom_tb_doi_tac, nhom_tb_3t, thiet_bi_3t, dich_vu, su_vu_1, ma_dv,
        he_so_thuong, cong_ca_ctv, thang_phan_loai, ghi_chu) SELECT ?, san_pham, san_pham_goc, hang, nhom_hang, dhkk, tinh_dt, nhom_tb_doi_tac, nhom_tb_3t, thiet_bi_3t, dich_vu,
        su_vu_1, ma_dv, he_so_thuong, cong_ca_ctv, thang_phan_loai, ghi_chu FROM ma_tieu_chuan WHERE ky_hieu_luc = ?`).bind(b.den, b.tu),
    ]);
    const sl = { bang_tra: rs[1].meta.changes, ma_dich_vu: rs[2].meta.changes, ma_tieu_chuan: rs[3].meta.changes };
    await ghiNhatKy(db, { nguoi: u.email, hanh_dong: "Tạo phiên bản tham số", doi_tuong: b.den, sau: { tu: b.tu, ...sl }, ly_do: b.ghi_chu ?? null });
    return c.json({ ok: true, ...sl });
  });

  /** Gan phien ban tham so cho 1 ky (ky da khoa bi chan o middleware chung) */
  r.post("/ky/:ky/tham-so", async (c: C) => {
    const ky = c.req.param("ky"), b = await c.req.json<{ pb: string }>();
    if (!kyHopLe(ky) || !kyHopLe(b.pb)) return c.json({ error: "THAM_SO_SAI" }, 400);
    const db = c.env.DB;
    if (!(await db.prepare("SELECT 1 FROM tham_so_phien_ban WHERE ky_hieu_luc = ?").bind(b.pb).first())) return c.json({ error: "KHONG_TIM_THAY" }, 404);
    const cu = await db.prepare("SELECT tham_so_ky FROM ky_luong WHERE ky = ?").bind(ky).first<{ tham_so_ky: string | null }>();
    if (!cu) return c.json({ error: "KY_CHUA_MO" }, 404);
    await db.prepare("UPDATE ky_luong SET tham_so_ky = ? WHERE ky = ?").bind(b.pb, ky).run();
    await ghiNhatKy(db, { nguoi: c.get("user").email, hanh_dong: "Gán phiên bản tham số cho kỳ", ky, truoc: cu.tham_so_ky, sau: b.pb });
    return c.json({ ok: true, can_tinh_lai: true });
  });
}
