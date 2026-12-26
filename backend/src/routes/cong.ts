/**
 * CONG CTV / TRAM (KE_HOACH_MAN_HINH_VAI_TRO.md M3) - KHONG dang nhap, xac thuc bang ma link ky HMAC (lib/congMa.ts). Gan o index.ts TRUOC /api.
 *  GET  /api/cong/:ma            so tam tinh (Tram, sau moc "May tinh") + phieu luong (sau moc "Trinh EO") + bang ke + phan hoi + the phat cua DUNG nguoi do
 *  POST /api/cong/:ma/phan-hoi   dong y / khieu nai (tam tinh den het ngay 9, phieu luong den het ngay 14) / khai hoa don (Tram)
 *  POST /api/cong/:ma/giai-trinh giai trinh the phat - 1 lan, khi the con "ghi nhan"
 * Ky da khoa -> chi xem.
 */
import { Hono, type Context } from "hono";
import type { Env } from "../types";
import { docMaCong } from "../lib/congMa";
import { hanMoc, homNayVN, kyKhoa, nowVN } from "../lib/ky";
import { bangTamTinh } from "../lib/tamTinh";
import { bangKeLN } from "../lib/bangKe";

type C = Context<{ Bindings: Env }>;
const app = new Hono<{ Bindings: Env }>();
const TOI_DA_PHAN_HOI = 30;   // chong gui tran: moi nguoi / ky
/** Cac khoan hien tren phieu luong (khoa: lib/tinhLuong.ts COT_LUONG) */
const KHOAN_PHIEU = ["kpi", "so_ca", "cong_ca_sau_kpi", "di_chuyen_sau_kpi", "do_pha", "q2", "thuong_som", "q3", "thuong_thang_quy", "truy_linh_thue", "truy_thu_thue",
  "tong_truoc_thue", "vat_ty_le", "tncn", "vat", "sau_thue", "truy_linh_khong_thue", "phat_the", "phi_dv", "truy_thu_khong_thue", "thu_ho", "coc", "mua_lk_thieu", "lk_thu_hoi",
  "cat_ma", "snk", "tong_giam_tru", "thuc_linh", "dh_so_ca", "kpi_dh", "dh_truoc_thue", "dh_tncn", "dh_vat", "dh_sau_thue", "dh_phi_dv", "dh_thuc_linh", "tong_thuc_linh"];

async function nguoi(c: C) {
  const m = await docMaCong(c.env.SESSION_SECRET, c.req.param("ma") ?? "");
  if (!m) return null;
  const ns = await c.env.DB.prepare("SELECT id, ten, loai FROM nhan_su WHERE LOWER(id) = LOWER(?)").bind(m.ktv_id).first<{ id: string; ten: string | null; loai: string | null }>();
  return { ...m, ten: ns?.ten ?? null, loai: ns?.loai ?? null };
}
async function trangThai(db: D1Database, ky: string) {
  const rs = (await db.prepare("SELECT moc FROM ky_moc WHERE ky = ? AND xong_luc IS NOT NULL").bind(ky).all()).results.map((x: any) => x.moc as string);
  const homNay = homNayVN(), hanTT = hanMoc(ky, 9), hanPL = hanMoc(ky, 14), khoa = rs.includes("chi_khoa");
  return { co_tam_tinh: rs.includes("may_tinh"), co_phieu: rs.includes("trinh_eo"), khoa, han_tam_tinh: hanTT, han_phieu: hanPL,
    mo_tam_tinh: !khoa && homNay <= hanTT, mo_phieu: !khoa && rs.includes("trinh_eo") && homNay <= hanPL };
}

app.get("/:ma", async (c) => {
  const n = await nguoi(c);
  if (!n) return c.json({ error: "LINK_HET_HAN" }, 404);
  const db = c.env.DB, tt = await trangThai(db, n.ky), tram = n.loai === "3. Trạm";
  const [ln, ph, tp, q3] = await db.batch([
    db.prepare("SELECT ket_qua FROM luong_nguoi WHERE ky = ? AND LOWER(ktv_id) = LOWER(?)").bind(n.ky, n.ktv_id),
    db.prepare("SELECT id, giai_doan, loai, noi_dung, ca_ids, so_hd, ngay_hd, so_tien, trang_thai, tra_loi, xu_ly_luc, tao_luc FROM phan_hoi WHERE ky = ? AND LOWER(ktv_id) = LOWER(?) ORDER BY id DESC").bind(n.ky, n.ktv_id),
    db.prepare("SELECT id, ca_id, loai_vi_pham, so_tien, mo_ta, trang_thai, giai_trinh, chot_tien, ly_do, tao_luc FROM the_phat WHERE ky = ? AND LOWER(ktv_id) = LOWER(?) ORDER BY id").bind(n.ky, n.ktv_id),
    db.prepare("SELECT q3, chenh, dt, du_lieu FROM q3_duyet WHERE ky = ? AND LOWER(ktv_id) = LOWER(?) AND trang_thai = 'da_duyet'").bind(n.ky, n.ktv_id),
  ]);
  const q = q3.results[0] as any, qn = q ? JSON.parse(q.du_lieu).nguoi : null;
  const kq = (ln.results[0] as any)?.ket_qua ? JSON.parse((ln.results[0] as any).ket_qua) : null;
  const tamTinh = tram && tt.co_tam_tinh ? (await bangTamTinh(db, n.ky)).filter((d) => d.ktv_id.toLowerCase() === n.ktv_id.toLowerCase()) : [];
  const bk = (tt.co_tam_tinh || tt.co_phieu) ? (await bangKeLN(db, n.ky, n.ktv_id)).get(n.ktv_id.toLowerCase()) ?? null : null;
  return c.json({
    ky: n.ky, ktv_id: n.ktv_id, ten: n.ten, loai: n.loai, tram, ...tt, hom_nay: homNayVN(),
    tam_tinh: tamTinh, phieu: tt.co_phieu && kq ? Object.fromEntries(KHOAN_PHIEU.map((k) => [k, kq[k] ?? null])) : null, bang_ke: bk,
    q3: tt.co_phieu && q ? { q3: q.q3, chenh: q.chenh, dt: q.dt, so_don: qn?.so_don ?? 0, loai: qn?.loai ?? null, moc: qn?.moc?.tien ?? 0 } : null,
    phan_hoi: ph.results.map((x: any) => ({ ...x, ca_ids: x.ca_ids ? JSON.parse(x.ca_ids) : [] })), the_phat: tp.results,
  });
});

app.post("/:ma/phan-hoi", async (c) => {
  const n = await nguoi(c);
  if (!n) return c.json({ error: "LINK_HET_HAN" }, 404);
  const b = await c.req.json<{ giai_doan: string; loai: string; noi_dung?: string; ca_ids?: unknown; so_hd?: string; ngay_hd?: string; so_tien?: unknown }>().catch(() => null);
  if (!b || !["tam_tinh", "phieu_luong"].includes(b.giai_doan) || !["dong_y", "khieu_nai", "hoa_don"].includes(b.loai)) return c.json({ error: "THAM_SO_SAI" }, 400);
  const db = c.env.DB, tt = await trangThai(db, n.ky);
  if (tt.khoa) return c.json({ error: "KY_DA_KHOA" }, 409);
  if (b.loai !== "hoa_don" && !(b.giai_doan === "tam_tinh" ? tt.mo_tam_tinh && tt.co_tam_tinh : tt.mo_phieu))
    return c.json({ error: "QUA_HAN", chi_tiet: `Hạn phản hồi ${b.giai_doan === "tam_tinh" ? "tạm tính" : "phiếu lương"} đã qua hoặc chưa mở — coi như đồng ý` }, 409);
  if (b.loai === "hoa_don" && n.loai !== "3. Trạm") return c.json({ error: "THAM_SO_SAI", chi_tiet: "Chỉ Trạm khai hoá đơn" }, 400);
  const noiDung = String(b.noi_dung ?? "").trim().slice(0, 2000);
  if (b.loai === "khieu_nai" && noiDung.length < 5) return c.json({ error: "THAM_SO_SAI", chi_tiet: "Nhập nội dung khiếu nại" }, 400);
  const caIds = Array.isArray(b.ca_ids) ? b.ca_ids.map((x) => String(x).trim()).filter((x) => /^[A-Za-z0-9._-]{3,40}$/.test(x)).slice(0, 50) : [];
  let soHd: string | null = null, ngayHd: string | null = null, soTien: number | null = null;
  if (b.loai === "hoa_don") {
    soHd = String(b.so_hd ?? "").trim().slice(0, 50); ngayHd = String(b.ngay_hd ?? ""); soTien = Number(b.so_tien);
    if (!soHd || !/^20\d{2}-\d{2}-\d{2}$/.test(ngayHd) || !Number.isFinite(soTien) || soTien <= 0) return c.json({ error: "THAM_SO_SAI", chi_tiet: "Cần số hoá đơn, ngày, số tiền" }, 400);
  }
  const dem = await db.prepare("SELECT COUNT(*) AS n FROM phan_hoi WHERE ky = ? AND LOWER(ktv_id) = LOWER(?)").bind(n.ky, n.ktv_id).first<{ n: number }>();
  if ((dem?.n ?? 0) >= TOI_DA_PHAN_HOI) return c.json({ error: "QUA_NHIEU", chi_tiet: "Đã gửi quá nhiều phản hồi kỳ này — liên hệ người làm lương" }, 429);
  await db.prepare(`INSERT INTO phan_hoi (ky, ktv_id, giai_doan, loai, noi_dung, ca_ids, so_hd, ngay_hd, so_tien, trang_thai, tao_luc) VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
    .bind(n.ky, n.ktv_id, b.giai_doan, b.loai, noiDung || null, caIds.length ? JSON.stringify(caIds) : null, soHd, ngayHd, soTien,
      b.loai === "dong_y" ? "xong" : "moi", nowVN()).run();
  return c.json({ ok: true });
});

app.post("/:ma/giai-trinh", async (c) => {
  const n = await nguoi(c);
  if (!n) return c.json({ error: "LINK_HET_HAN" }, 404);
  const b = await c.req.json<{ the_phat_id: number; noi_dung: string }>().catch(() => null);
  const noiDung = String(b?.noi_dung ?? "").trim().slice(0, 2000);
  if (!b || !Number.isInteger(b.the_phat_id) || noiDung.length < 5) return c.json({ error: "THAM_SO_SAI", chi_tiet: "Nhập nội dung giải trình" }, 400);
  const db = c.env.DB;
  if (await kyKhoa(db, n.ky)) return c.json({ error: "KY_DA_KHOA" }, 409);
  // dung the cua dung nguoi + con "ghi nhan" (giai trinh 1 lan)
  const rs = await db.prepare(`UPDATE the_phat SET trang_thai = 'da_giai_trinh', giai_trinh = ?, giai_trinh_luc = ? WHERE id = ? AND ky = ? AND LOWER(ktv_id) = LOWER(?) AND trang_thai = 'ghi_nhan'`)
    .bind(noiDung, nowVN(), b.the_phat_id, n.ky, n.ktv_id).run();
  if (!rs.meta.changes) return c.json({ error: "KHONG_DUOC", chi_tiet: "Thẻ không tồn tại, đã giải trình hoặc đã chốt" }, 409);
  return c.json({ ok: true });
});

export default app;
