/**
 * Cac khoan theo nguoi do bo phan khac cung cap (dot S2): Q3, tru tien linh kien (HCNS), truy linh / truy thu, phat the, ...
 * Thay file gui qua Zalo / mail (buoc B35, B38, B39). Nhap tay hoac file Excel mau; co dong loi thi KHONG nap gi (bao loi tung dong).
 * Quyen (middleware CAN_KHOAN -> 'khoan'): Admin + Lam luong moi loai; HCNS chi LOAI_HCNS. Ky da qua moc "Chi · khoa ky" -> khoa.
 */
import type { Hono, Context } from "hono";
import type { Env } from "../types";
import { kyHopLe, nowVN, kyKhoa } from "../lib/ky";
import { KHOAN } from "../lib/tinhLuong";
import { q3TuDong } from "../lib/chinhSachQ3";
import { laNguonQ3 } from "../lib/duyetQ3";

type C = Context<{ Bindings: Env }>;
export const LOAI_HCNS = ["q3", "mua_lk_thieu", "lk_thu_hoi", "cat_ma", "snk", "coc", "thu_ho"];
const duocNhap = (vaiTro: string | null, loai: string) => vaiTro === "Admin" || vaiTro === "Lam luong" || (vaiTro === "HCNS" && LOAI_HCNS.includes(loai));


export function dangKyKhoan(r: Hono<{ Bindings: Env }>, ghiNhatKy: (db: D1Database, x: any) => Promise<void>) {
  r.get("/khoan", async (c: C) => {
    const ky = c.req.query("ky");
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    const vt = c.get("user").vai_tro;
    const rs = await c.env.DB.prepare(
      `SELECT k.*, n.ten, n.loai AS loai_nguoi FROM khoan_ky k LEFT JOIN nhan_su n ON n.id = k.ktv_id WHERE k.ky = ? ORDER BY k.loai, k.ktv_id`).bind(ky).all();
    const q3May = await q3TuDong(c.env.DB, ky);
    return c.json({ q3_tu_dong: q3May, rows: rs.results, ten_khoan: KHOAN, loai_duoc_nhap: Object.keys(KHOAN).filter((l) => duocNhap(vt, l) && !(l === "q3" && q3May)), khoa: await kyKhoa(c.env.DB, ky) });
  });

  /** Them nhieu dong (tay: 1 dong; Excel: nhieu dong). Kiem tung dong, co loi -> tra danh sach loi, khong ghi. */
  r.post("/khoan/them", async (c: C) => {
    const b = await c.req.json<{ ky: string; nguon?: string; dong: { ktv_id?: unknown; loai?: unknown; so_tien?: unknown; ghi_chu?: unknown }[] }>();
    if (!kyHopLe(b.ky) || !Array.isArray(b.dong) || !b.dong.length) return c.json({ error: "THAM_SO_SAI" }, 400);
    if (b.dong.length > 5000) return c.json({ error: "QUA_NHIEU_DONG", toi_da: 5000 }, 400);
    const db = c.env.DB;
    if (await kyKhoa(db, b.ky)) return c.json({ error: "KY_DA_KHOA" }, 409);
    const vt = c.get("user").vai_tro, q3May = await q3TuDong(db, b.ky);
    const ns = new Map(((await db.prepare("SELECT id FROM nhan_su").all()).results as any[]).map((x) => [String(x.id).toLowerCase(), x.id as string]));
    const tenLoai = new Map(Object.entries(KHOAN).flatMap(([k, l]) => [[k, k], [l.toLowerCase(), k]]));
    const loi: { dong: number; loi: string }[] = []; const tot: { ktv_id: string; loai: string; so_tien: number; ghi_chu: string | null }[] = [];
    b.dong.forEach((d, i) => {
      const so = i + 1;
      const id = ns.get(String(d.ktv_id ?? "").trim().toLowerCase());
      const loai = tenLoai.get(String(d.loai ?? "").trim().toLowerCase());
      const tien = typeof d.so_tien === "number" ? d.so_tien : Number(String(d.so_tien ?? "").replace(/[.\s]/g, "").replace(",", "."));
      if (!id) loi.push({ dong: so, loi: `ID KTV "${d.ktv_id ?? ""}" không có trong danh bạ` });
      if (!loai) loi.push({ dong: so, loi: `Loại khoản "${d.loai ?? ""}" không hợp lệ` });
      else if (!duocNhap(vt, loai)) loi.push({ dong: so, loi: `Vai trò của bạn không được nhập loại "${KHOAN[loai]}"` });
      else if (loai === "q3" && q3May) loi.push({ dong: so, loi: "Q3 kỳ này do máy tính và duyệt ở Kỳ lương › Q3 doanh thu, không nhập tay" });
      if (!Number.isFinite(tien) || tien === 0) loi.push({ dong: so, loi: "Số tiền phải là số khác 0" });
      if (id && loai && Number.isFinite(tien) && tien !== 0) tot.push({ ktv_id: id, loai, so_tien: tien, ghi_chu: d.ghi_chu == null ? null : String(d.ghi_chu).slice(0, 500) });
    });
    if (loi.length) return c.json({ error: "DU_LIEU_LOI", loi: loi.slice(0, 200), so_loi: loi.length }, 400);
    const luc = nowVN(), ai = c.get("user").email, nguon = (b.nguon ?? "tay").slice(0, 120).replace(/^(the_phat|q3|q3_chenh):/, "tay:");
    const st: D1PreparedStatement[] = [];
    for (let i = 0; i < tot.length; i += 300) st.push(db.prepare(
      `INSERT INTO khoan_ky (ky, ktv_id, loai, so_tien, ghi_chu, nguon, tao_boi, tao_luc)
       SELECT ?1, json_extract(value,'$.ktv_id'), json_extract(value,'$.loai'), json_extract(value,'$.so_tien'), json_extract(value,'$.ghi_chu'), ?2, ?3, ?4 FROM json_each(?5)`)
      .bind(b.ky, nguon, ai, luc, JSON.stringify(tot.slice(i, i + 300))));
    await db.batch(st);
    await ghiNhatKy(db, { nguoi: ai, hanh_dong: "Nhập khoản theo người", ky: b.ky, doi_tuong: nguon,
      sau: { so_dong: tot.length, tong: tot.reduce((s, x) => s + x.so_tien, 0), loai: [...new Set(tot.map((x) => x.loai))] } });
    return c.json({ ok: true, so_dong: tot.length });
  });

  /** Xoa khoan (bat buoc ly do, ghi nhat ky so cu) */
  r.post("/khoan/xoa", async (c: C) => {
    const b = await c.req.json<{ ky: string; ids: number[]; ly_do: string }>();
    if (!kyHopLe(b.ky) || !b.ids?.length) return c.json({ error: "THAM_SO_SAI" }, 400);
    if (!String(b.ly_do ?? "").trim()) return c.json({ error: "CAN_LY_DO" }, 400);
    const db = c.env.DB;
    if (await kyKhoa(db, b.ky)) return c.json({ error: "KY_DA_KHOA" }, 409);
    const ds = (await db.prepare("SELECT * FROM khoan_ky WHERE ky = ?1 AND id IN (SELECT value FROM json_each(?2))").bind(b.ky, JSON.stringify(b.ids)).all()).results as any[];
    const vt = c.get("user").vai_tro;
    const cam = ds.filter((x) => !duocNhap(vt, x.loai));
    if (cam.length) return c.json({ error: "KHONG_DU_QUYEN", chi_tiet: `${cam.length} khoản không thuộc quyền của bạn` }, 403);
    // khoan sinh tu the phat (routes/thePhat.ts) chi doi qua man The phat - tranh lech the <-> khoan
    const tuThe = ds.filter((x) => String(x.nguon ?? "").startsWith("the_phat:"));
    if (tuThe.length) return c.json({ error: "KHONG_DUOC", chi_tiet: `${tuThe.length} khoản sinh từ thẻ phạt — huỷ ở màn Thẻ phạt` }, 409);
    const tuQ3 = ds.filter((x) => laNguonQ3(x.nguon));
    if (tuQ3.length) return c.json({ error: "KHONG_DUOC", chi_tiet: `${tuQ3.length} khoản Q3 đã duyệt — Quản trị bỏ duyệt ở Kỳ lương › Q3 doanh thu` }, 409);
    await db.prepare("DELETE FROM khoan_ky WHERE ky = ?1 AND id IN (SELECT value FROM json_each(?2))").bind(b.ky, JSON.stringify(ds.map((x) => x.id))).run();
    await ghiNhatKy(db, { nguoi: c.get("user").email, hanh_dong: "Xoá khoản theo người", ky: b.ky, doi_tuong: `${ds.length} khoản`,
      truoc: ds.map((x) => [x.ktv_id, x.loai, x.so_tien, x.nguon]), ly_do: b.ly_do.trim() });
    return c.json({ ok: true, so_dong: ds.length });
  });
}
