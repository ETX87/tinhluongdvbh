/**
 * THE PHAT (KE_HOACH_MAN_HINH_VAI_TRO.md M5). Xem: moi vai tro. Ghi: quyen "the_phat" (Admin, KSNB) - session.ts CAN_THE_PHAT.
 * Luong: KSNB ghi nhan -> CTV / Tram giai trinh 1 lan tren cong (routes/cong.ts) -> KSNB chot (giu / sua tien) hoac huy (ly do).
 * Chot -> 1 dong khoan_ky loai "phat_the" nguon "the_phat:<id>" (tinh luong doc khoan nhu moi khoan khac); huy / chot lai -> dong khoan doi theo.
 * Khoan phat the nhap tay cu (nguon khac) giu nguyen. Luu y: voi Tram, phat the KHONG tru trong thuc linh (giong file lam tay - tru rieng).
 */
import type { Hono, Context } from "hono";
import type { Env } from "../types";
import { kyHopLe, nowVN } from "../lib/ky";

type C = Context<{ Bindings: Env }>;
const TOI_DA = 5_000_000;
const so = (v: unknown) => (typeof v === "number" ? v : Number(String(v ?? "").replace(/[\s.,]/g, "")));

export function dangKyThePhat(r: Hono<{ Bindings: Env }>, ghiNhatKy: (db: D1Database, x: any) => Promise<void>) {
  r.get("/the-phat", async (c: C) => {
    const ky = c.req.query("ky");
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    const rs = await c.env.DB.prepare(`SELECT t.*, n.ten, n.loai AS loai_nguoi FROM the_phat t LEFT JOIN nhan_su n ON LOWER(n.id) = LOWER(t.ktv_id) WHERE t.ky = ? ORDER BY t.id DESC`).bind(ky).all();
    return c.json({ rows: rs.results });
  });

  /** Ghi nhan 1 hoac nhieu the (tay / Excel): ktv_id phai co trong danh ba */
  r.post("/the-phat/them", async (c: C) => {
    const b = await c.req.json<{ ky: string; dong: { ktv_id?: unknown; ca_id?: unknown; loai_vi_pham?: unknown; so_tien?: unknown; mo_ta?: unknown }[] }>();
    if (!kyHopLe(b.ky) || !Array.isArray(b.dong) || !b.dong.length || b.dong.length > 2000) return c.json({ error: "THAM_SO_SAI" }, 400);
    const db = c.env.DB, u = c.get("user"), luc = nowVN();
    const ids = new Map(((await db.prepare("SELECT id FROM nhan_su").all()).results as any[]).map((x) => [String(x.id).toLowerCase(), x.id as string]));
    const loi: { dong: number; loi: string }[] = [], ok: any[] = [];
    b.dong.forEach((d, i) => {
      const id = ids.get(String(d.ktv_id ?? "").trim().toLowerCase()), tien = so(d.so_tien), lvp = String(d.loai_vi_pham ?? "").trim();
      if (!id) loi.push({ dong: i + 1, loi: "ID không có trong danh bạ" });
      else if (!lvp) loi.push({ dong: i + 1, loi: "Thiếu loại vi phạm" });
      else if (!Number.isFinite(tien) || tien <= 0 || tien > TOI_DA) loi.push({ dong: i + 1, loi: "Số tiền phải > 0 và ≤ 5 triệu" });
      else ok.push({ ktv_id: id, ca_id: String(d.ca_id ?? "").trim() || null, loai_vi_pham: lvp.slice(0, 100), so_tien: tien, mo_ta: String(d.mo_ta ?? "").trim().slice(0, 500) || null });
    });
    if (loi.length) return c.json({ error: "DU_LIEU_LOI", loi }, 400);
    await db.batch(ok.map((x) => db.prepare("INSERT INTO the_phat (ky, ktv_id, ca_id, loai_vi_pham, so_tien, mo_ta, tao_boi, tao_luc) VALUES (?,?,?,?,?,?,?,?)")
      .bind(b.ky, x.ktv_id, x.ca_id, x.loai_vi_pham, x.so_tien, x.mo_ta, u.email, luc)));
    await ghiNhatKy(db, { nguoi: u.email, hanh_dong: "Ghi nhận thẻ phạt", ky: b.ky, sau: { so_the: ok.length, tong: ok.reduce((s, x) => s + x.so_tien, 0) } });
    return c.json({ ok: true, so_the: ok.length });
  });

  /** Chot: the -> khoan phat the. so_tien (tuy chon, chi khi chot 1 the) = sua muc phat sau giai trinh */
  r.post("/the-phat/chot", async (c: C) => {
    const b = await c.req.json<{ ky: string; ids: number[]; so_tien?: unknown; ly_do?: string }>();
    if (!kyHopLe(b.ky) || !Array.isArray(b.ids) || !b.ids.length) return c.json({ error: "THAM_SO_SAI" }, 400);
    const sua = b.so_tien != null && b.so_tien !== "" ? so(b.so_tien) : null;
    if (sua != null && (b.ids.length !== 1 || !Number.isFinite(sua) || sua <= 0 || sua > TOI_DA || !(b.ly_do ?? "").trim()))
      return c.json({ error: "THAM_SO_SAI", chi_tiet: "Sửa mức phạt: chọn đúng 1 thẻ, số tiền > 0, có lý do" }, 400);
    const db = c.env.DB, u = c.get("user"), luc = nowVN();
    const ds = (await db.prepare(`SELECT * FROM the_phat WHERE ky = ? AND id IN (SELECT value FROM json_each(?)) AND trang_thai IN ('ghi_nhan', 'da_giai_trinh', 'chot')`)
      .bind(b.ky, JSON.stringify(b.ids)).all()).results as any[];
    if (!ds.length) return c.json({ error: "KHONG_TIM_THAY" }, 404);
    const st: D1PreparedStatement[] = [];
    for (const x of ds) {
      const tien = sua ?? x.chot_tien ?? x.so_tien, nguon = `the_phat:${x.id}`;
      st.push(db.prepare("UPDATE the_phat SET trang_thai = 'chot', chot_tien = ?, ly_do = COALESCE(?, ly_do), chot_boi = ?, chot_luc = ? WHERE id = ?").bind(tien, (b.ly_do ?? "").trim() || null, u.email, luc, x.id),
        db.prepare("DELETE FROM khoan_ky WHERE ky = ? AND nguon = ?").bind(b.ky, nguon),
        db.prepare("INSERT INTO khoan_ky (ky, ktv_id, loai, so_tien, ghi_chu, nguon, tao_boi, tao_luc) VALUES (?, ?, 'phat_the', ?, ?, ?, ?, ?)")
          .bind(b.ky, x.ktv_id, tien, `Thẻ phạt #${x.id}: ${x.loai_vi_pham}${x.ca_id ? ` · ${x.ca_id}` : ""}`, nguon, u.email, luc));
    }
    await db.batch(st);
    await ghiNhatKy(db, { nguoi: u.email, hanh_dong: "Chốt thẻ phạt", ky: b.ky, doi_tuong: ds.map((x) => x.id).join(","), sau: { so_the: ds.length, sua_tien: sua }, ly_do: b.ly_do ?? null });
    return c.json({ ok: true, so_the: ds.length, can_tinh_lai: true });
  });

  r.post("/the-phat/huy", async (c: C) => {
    const b = await c.req.json<{ ky: string; ids: number[]; ly_do: string }>();
    if (!kyHopLe(b.ky) || !Array.isArray(b.ids) || !b.ids.length || !(b.ly_do ?? "").trim()) return c.json({ error: "THAM_SO_SAI" }, 400);
    const db = c.env.DB, u = c.get("user"), luc = nowVN();
    const ds = (await db.prepare(`SELECT id FROM the_phat WHERE ky = ? AND id IN (SELECT value FROM json_each(?)) AND trang_thai <> 'huy'`).bind(b.ky, JSON.stringify(b.ids)).all()).results as any[];
    if (!ds.length) return c.json({ error: "KHONG_TIM_THAY" }, 404);
    await db.batch(ds.flatMap((x) => [
      db.prepare("UPDATE the_phat SET trang_thai = 'huy', ly_do = ?, chot_boi = ?, chot_luc = ? WHERE id = ?").bind(b.ly_do.trim(), u.email, luc, x.id),
      db.prepare("DELETE FROM khoan_ky WHERE ky = ? AND nguon = ?").bind(b.ky, `the_phat:${x.id}`),
    ]));
    await ghiNhatKy(db, { nguoi: u.email, hanh_dong: "Huỷ thẻ phạt", ky: b.ky, doi_tuong: ds.map((x) => x.id).join(","), ly_do: b.ly_do.trim() });
    return c.json({ ok: true, so_the: ds.length, can_tinh_lai: true });
  });
}
