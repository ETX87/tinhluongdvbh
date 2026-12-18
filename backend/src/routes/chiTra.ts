/**
 * CHI TRA (KE_HOACH_MAN_HINH_VAI_TRO.md M1): ghi nhan da chi luong tung nguoi. Quyen "chi" (Admin, Lam luong, HCNS) - middleware/session.ts CAN_CHI.
 * So tien ghi = tong thuc linh (LN + DH) tai luc ghi nhan. Ghi duoc ca khi ky da khoa (ngoai le trong routes/api.ts).
 */
import type { Hono, Context } from "hono";
import type { Env } from "../types";
import { kyHopLe, kyKhoa, nowVN } from "../lib/ky";

type C = Context<{ Bindings: Env }>;
const ngayHopLe = (s: unknown): s is string => typeof s === "string" && /^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(s);

export function dangKyChiTra(r: Hono<{ Bindings: Env }>, ghiNhatKy: (db: D1Database, x: any) => Promise<void>) {
  r.get("/chi-tra", async (c: C) => {
    const ky = c.req.query("ky");
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    const db = c.env.DB;
    const rs = (await db.prepare(`SELECT l.ktv_id, l.loai, l.ket_qua, n.ten, n.email, n.mien, n.ma_ns, t.so_tien AS da_chi, t.ngay_chi, t.chung_tu, t.ghi_boi, t.ghi_luc
      FROM luong_nguoi l LEFT JOIN nhan_su n ON LOWER(n.id) = LOWER(l.ktv_id) LEFT JOIN chi_tra t ON t.ky = l.ky AND t.ktv_id = l.ktv_id
      WHERE l.ky = ? ORDER BY l.ktv_id`).bind(ky).all()).results as any[];
    const rows = rs.map((x) => {
      const kq = JSON.parse(x.ket_qua), tl = Math.round(Number(kq.tong_thuc_linh) || 0);
      return { ktv_id: x.ktv_id, loai: x.loai, ten: x.ten, email: x.email, mien: x.mien, ma_ns: x.ma_ns, thuc_linh: tl,
        da_chi: x.da_chi, ngay_chi: x.ngay_chi, chung_tu: x.chung_tu, ghi_boi: x.ghi_boi, ghi_luc: x.ghi_luc,
        lech: x.da_chi != null && Math.round(x.da_chi) !== tl };   // luong tinh lai sau khi da ghi chi
    });
    return c.json({ rows, khoa: await kyKhoa(db, ky) });
  });

  /** Ghi nhan da chi cho danh sach nguoi (ngay chi + so chung tu). Ghi de lan ghi truoc. */
  r.post("/chi-tra/ghi", async (c: C) => {
    const b = await c.req.json<{ ky: string; ktv_ids: string[]; ngay_chi: string; chung_tu?: string }>();
    if (!kyHopLe(b.ky) || !Array.isArray(b.ktv_ids) || !b.ktv_ids.length || !ngayHopLe(b.ngay_chi)) return c.json({ error: "THAM_SO_SAI" }, 400);
    const db = c.env.DB, u = c.get("user"), luc = nowVN();
    const ds = (await db.prepare("SELECT ktv_id, ket_qua FROM luong_nguoi WHERE ky = ? AND ktv_id IN (SELECT value FROM json_each(?))")
      .bind(b.ky, JSON.stringify(b.ktv_ids)).all()).results as any[];
    if (ds.length !== new Set(b.ktv_ids).size) return c.json({ error: "KHONG_TIM_THAY", chi_tiet: "Có người không có trong bảng lương kỳ này" }, 404);
    const chungTu = (b.chung_tu ?? "").trim().slice(0, 100) || null;
    await db.batch(ds.map((x) => db.prepare(`INSERT INTO chi_tra (ky, ktv_id, so_tien, ngay_chi, chung_tu, ghi_boi, ghi_luc) VALUES (?,?,?,?,?,?,?)
      ON CONFLICT (ky, ktv_id) DO UPDATE SET so_tien = excluded.so_tien, ngay_chi = excluded.ngay_chi, chung_tu = excluded.chung_tu, ghi_boi = excluded.ghi_boi, ghi_luc = excluded.ghi_luc`)
      .bind(b.ky, x.ktv_id, Math.round(Number(JSON.parse(x.ket_qua).tong_thuc_linh) || 0), b.ngay_chi, chungTu, u.email, luc)));
    await ghiNhatKy(db, { nguoi: u.email, hanh_dong: "Ghi nhận đã chi", ky: b.ky, sau: { so_nguoi: ds.length, ngay_chi: b.ngay_chi, chung_tu: chungTu } });
    return c.json({ ok: true, so_nguoi: ds.length });
  });

  /** Bo ghi nhan (ghi nham) - bat buoc ly do. Ky da khoa: chi Quan tri. */
  r.post("/chi-tra/bo", async (c: C) => {
    const b = await c.req.json<{ ky: string; ktv_ids: string[]; ly_do: string }>();
    if (!kyHopLe(b.ky) || !Array.isArray(b.ktv_ids) || !b.ktv_ids.length || !(b.ly_do ?? "").trim()) return c.json({ error: "THAM_SO_SAI" }, 400);
    const db = c.env.DB, u = c.get("user");
    if (u.vai_tro !== "Admin" && (await kyKhoa(db, b.ky))) return c.json({ error: "KY_DA_KHOA", ky: b.ky }, 409);
    const truoc = (await db.prepare("SELECT ktv_id, so_tien, ngay_chi, chung_tu FROM chi_tra WHERE ky = ? AND ktv_id IN (SELECT value FROM json_each(?))")
      .bind(b.ky, JSON.stringify(b.ktv_ids)).all()).results;
    const rs = await db.prepare("DELETE FROM chi_tra WHERE ky = ? AND ktv_id IN (SELECT value FROM json_each(?))").bind(b.ky, JSON.stringify(b.ktv_ids)).run();
    await ghiNhatKy(db, { nguoi: u.email, hanh_dong: "Bỏ ghi nhận đã chi", ky: b.ky, truoc, ly_do: b.ly_do.trim() });
    return c.json({ ok: true, so_nguoi: rs.meta.changes });
  });
}
