/**
 * PHAN HOI / KHIEU NAI CTV - TRAM (KE_HOACH_MAN_HINH_VAI_TRO.md M4). Xem: moi vai tro. Xu ly: quyen "phan_hoi" (Admin, Lam luong) - session.ts CAN_PHAN_HOI.
 * Chap nhan KHONG tu sua tien: nguoi lam luong sua o Ra ngoai le / Cac khoan roi tinh lai. Cau tra loi hien lai tren cong cua nguoi do (routes/cong.ts).
 * Duoc xu ly ca khi ky da khoa (ngoai le trong routes/api.ts).
 */
import type { Hono, Context } from "hono";
import type { Env } from "../types";
import { hanMoc, kyHopLe, nowVN } from "../lib/ky";
import { taoMaCong } from "../lib/congMa";

type C = Context<{ Bindings: Env }>;
const TRANG_THAI = ["dang_xu_ly", "chap_nhan", "tu_choi", "xong"];

export function dangKyPhanHoi(r: Hono<{ Bindings: Env }>, ghiNhatKy: (db: D1Database, x: any) => Promise<void>) {
  r.get("/phan-hoi", async (c: C) => {
    const ky = c.req.query("ky");
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    const rs = (await c.env.DB.prepare(`SELECT p.*, n.ten, n.loai AS loai_nguoi, n.email FROM phan_hoi p LEFT JOIN nhan_su n ON LOWER(n.id) = LOWER(p.ktv_id)
      WHERE p.ky = ? ORDER BY p.id DESC`).bind(ky).all()).results as any[];
    return c.json({ rows: rs.map((x) => ({ ...x, ca_ids: x.ca_ids ? JSON.parse(x.ca_ids) : [] })), han_tam_tinh: hanMoc(ky, 9), han_phieu: hanMoc(ky, 14) });
  });

  /** Link cong cua 1 nguoi (de Lam luong gui lai qua Zalo / xem nhu nguoi do thay) */
  r.get("/phan-hoi/link", async (c: C) => {
    const ky = c.req.query("ky"), ktv = c.req.query("ktv");
    if (!kyHopLe(ky) || !ktv) return c.json({ error: "THAM_SO_SAI" }, 400);
    const co = await c.env.DB.prepare("SELECT 1 FROM luong_nguoi WHERE ky = ? AND LOWER(ktv_id) = LOWER(?)").bind(ky, ktv).first();
    if (!co) return c.json({ error: "KHONG_TIM_THAY" }, 404);
    return c.json({ link: `${(c.env.FRONTEND_URL ?? "").replace(/\/$/, "")}/p/${await taoMaCong(c.env.SESSION_SECRET, ky, ktv)}` });
  });

  r.post("/phan-hoi/xu-ly", async (c: C) => {
    const b = await c.req.json<{ ids: number[]; trang_thai: string; tra_loi?: string }>();
    if (!Array.isArray(b.ids) || !b.ids.length || !TRANG_THAI.includes(b.trang_thai)) return c.json({ error: "THAM_SO_SAI" }, 400);
    const traLoi = (b.tra_loi ?? "").trim().slice(0, 2000);
    if (b.trang_thai === "tu_choi" && !traLoi) return c.json({ error: "THAM_SO_SAI", chi_tiet: "Từ chối cần câu trả lời" }, 400);
    const db = c.env.DB, u = c.get("user"), luc = nowVN();
    const rs = await db.prepare(`UPDATE phan_hoi SET trang_thai = ?, tra_loi = COALESCE(NULLIF(?, ''), tra_loi), xu_ly_boi = ?, xu_ly_luc = ?
      WHERE id IN (SELECT value FROM json_each(?)) AND loai IN ('khieu_nai', 'hoa_don')`).bind(b.trang_thai, traLoi, u.email, luc, JSON.stringify(b.ids)).run();
    await ghiNhatKy(db, { nguoi: u.email, hanh_dong: "Xử lý phản hồi CTV / Trạm", doi_tuong: b.ids.join(","), sau: { trang_thai: b.trang_thai, tra_loi: traLoi || null } });
    return c.json({ ok: true, so_dong: rs.meta.changes });
  });
}
