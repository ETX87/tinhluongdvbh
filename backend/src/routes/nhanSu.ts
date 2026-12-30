/** Man Tham so > KTV / CTV / Tram. Xem: moi vai tro. Cap nhat tu Linh kien, sua, xac nhan loai: quyen "nhap". Logic: lib/nhanSu.ts. */
import type { Hono, Context } from "hono";
import type { Env } from "../types";
import { nowVN } from "../lib/ky";
import { ghiNhatKy } from "../lib/nhatKy";
import { LOAI_NGUOI, dongBoNhanSu, khacLoai } from "../lib/nhanSu";

type C = Context<{ Bindings: Env }>;
const low = (v: unknown) => (v == null ? "" : String(v).trim().toLowerCase());
/** Cap nhat nhan su tu app Linh kien + ghi log. Dung cho nut bam va luong tu chay. Nem ma loi */
export async function layNhanSu(env: Env, ai: string) {
  const db = env.DB, luc = nowVN(), log = (n: number, k: string) => db.prepare("INSERT INTO dong_bo_log (ky, nguon, luc, boi, so_dong, ket_qua) VALUES (NULL, 'linhkien', ?, ?, ?, ?)").bind(luc, ai, n, k).run();
  try {
    const k = await dongBoNhanSu(env);
    await log(k.so_nguoi, "ok");
    if (k.them || k.doi || k.mat) await ghiNhatKy(db, { nguoi: ai, hanh_dong: "Cập nhật nhân sự từ Linh kiện", sau: k });
    return k;
  } catch (e) {
    const ma = String((e as Error).message), biet = /^[A-Z0-9_]+$/.test(ma);
    if (!biet) console.error("dong bo nhan su", ma);
    await log(0, ma.slice(0, 200));
    throw new Error(biet ? ma : "LINHKIEN_LOI");
  }
}
export function dangKyNhanSu(r: Hono<{ Bindings: Env }>, _ghi?: unknown) {
  r.get("/nhan-su", async (c: C) => {
    const db = c.env.DB, [ds, ca, lan] = await Promise.all([db.prepare("SELECT * FROM nhan_su ORDER BY loai, tinh, id").all(), db.prepare("SELECT ktv_id, COUNT(*) AS n FROM ca_ky WHERE ky IN (SELECT ky FROM ky_luong ORDER BY ky DESC LIMIT 2) AND ktv_id IS NOT NULL GROUP BY 1").all(),
      db.prepare("SELECT luc, boi, so_dong, ket_qua FROM dong_bo_log WHERE nguon = 'linhkien' ORDER BY id DESC LIMIT 1").first()]);
    const coCa = new Map((ca.results as { ktv_id: string; n: number }[]).map((x) => [x.ktv_id, x.n]));       // nguoi moi chua co ca thi chua can xac nhan loai
    const rows = (ds.results as any[]).map((x) => ({ ...x, so_ca: coCa.get(x.id) ?? 0, lech: [x.cho_xac_nhan && coCa.has(x.id) ? "Chờ xác nhận loại" : null, khacLoai(x.loai, x.lk_vai_tro) ? "Loại khác Linh kiện" : null, x.email && x.lk_email && low(x.email) !== low(x.lk_email) ? "Email khác Linh kiện" : null, !x.loai && coCa.has(x.id) ? "Chưa có loại" : null].filter(Boolean) as string[] })).sort((a, b) => Number(b.lech.length > 0) - Number(a.lech.length > 0) || b.so_ca - a.so_ca);      // can xem truoc, roi nguoi nhieu ca
    return c.json({ rows, loai: LOAI_NGUOI, lan_cuoi: lan, co_khoa: !!c.env.LINHKIEN_API_KEY });
  });
  r.post("/nhan-su/dong-bo", async (c: C) => {
    try { return c.json({ ok: true, ...(await layNhanSu(c.env, c.get("user").email)) }); }
    catch (e) { return c.json({ error: String((e as Error).message) }, 502); }
  });
  /** Sua / them nguoi. Doi loai -> cap nhat luon bang danh gia ca cua cac ky CHUA khoa (tru ky nap tu file chot) */
  r.post("/nhan-su/sua", async (c: C) => {
    const b = await c.req.json<{ dong: { id: string; loai?: string; email?: string; ten?: string; tinh?: string }[]; them?: boolean; ly_do: string }>(), db = c.env.DB, lyDo = String(b.ly_do ?? "").trim().slice(0, 500);
    if (!Array.isArray(b.dong) || !b.dong.length || b.dong.length > 1000) return c.json({ error: "THAM_SO_SAI" }, 400);
    if (!lyDo) return c.json({ error: "CAN_LY_DO" }, 400);
    const cu = new Map(((await db.prepare("SELECT id, ten, loai, email, tinh, cho_xac_nhan FROM nhan_su WHERE lower(id) IN (SELECT value FROM json_each(?))").bind(JSON.stringify(b.dong.map((x) => low(x.id)))).all()).results as any[]).map((x) => [low(x.id), x])), loi: string[] = [];
    const ds = [...new Map(b.dong.map((x) => [low(x.id), x])).values()].map((x) => {
      const o = cu.get(low(x.id)), id = o?.id ?? String(x.id ?? "").trim(), s = (v: unknown, m = 200) => (v === undefined ? undefined : String(v ?? "").trim().slice(0, m) || null), d = { id, loai: s(x.loai), email: s(x.email)?.toLowerCase() ?? (x.email === undefined ? undefined : null), ten: s(x.ten), tinh: s(x.tinh) };
      if (!/^[A-Za-z0-9][A-Za-z0-9._-]{1,59}$/.test(id)) loi.push(`Mã "${id.slice(0, 30)}" không hợp lệ`);
      else if (b.them && o) loi.push(`${id} đã có trong danh sách`);
      else if (!b.them && !o) loi.push(`${id} không có trong danh sách`);
      if (d.loai !== undefined && !LOAI_NGUOI.includes(d.loai ?? "")) loi.push(`${id}: loại "${d.loai ?? ""}" không có`);
      if (b.them && !d.loai) loi.push(`${id}: cần chọn loại`);
      if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) loi.push(`${id}: email không hợp lệ`);
      return d;
    });
    if (loi.length) return c.json({ error: "DU_LIEU_LOI", loi: loi.map((l) => ({ loi: l })), chi_tiet: loi[0] }, 400);
    const luc = nowVN(), st: D1PreparedStatement[] = [], doiLoai: { id: string; loai: string }[] = [];
    for (const d of ds) {
      const o = cu.get(low(d.id));
      if (!o) { st.push(db.prepare("INSERT INTO nhan_su (id, ten, loai, email, tinh, tinh_trang, nguon, cap_nhat_luc) VALUES (?, ?, ?, ?, ?, '1. Làm', 'tay', ?)").bind(d.id, d.ten ?? null, d.loai!, d.email ?? null, d.tinh ?? null, luc)); doiLoai.push({ id: d.id, loai: d.loai! }); continue; }
      const v = (k: "ten" | "loai" | "email" | "tinh") => (d[k] === undefined ? o[k] : d[k]);
      st.push(db.prepare("UPDATE nhan_su SET ten = ?, loai = ?, email = ?, tinh = ?, cho_xac_nhan = ?, cap_nhat_luc = ? WHERE id = ?").bind(v("ten"), v("loai"), v("email"), v("tinh"), d.loai !== undefined ? 0 : o.cho_xac_nhan, luc, o.id));
      if (d.loai !== undefined && d.loai !== o.loai) doiLoai.push({ id: o.id, loai: d.loai! });
    }
    const ky = ((await db.prepare(`SELECT k.ky FROM ky_luong k WHERE NOT EXISTS (SELECT 1 FROM ky_moc m WHERE m.ky = k.ky AND m.moc = 'chi_khoa' AND m.xong_luc IS NOT NULL) AND NOT EXISTS (SELECT 1 FROM danh_gia_ca d WHERE d.ky = k.ky AND d.nguon = 'excel')`).all()).results as { ky: string }[]).map((x) => x.ky);
    const truoc = st.length;
    for (const k of ky) for (const d of doiLoai) st.push(db.prepare("UPDATE danh_gia_ca SET loai_nguoi = ? WHERE ky = ? AND ktv_id = ?").bind(d.loai, k, d.id));
    let ca = 0;
    for (let i = 0; i < st.length; i += 500) (await db.batch(st.slice(i, i + 500))).forEach((x, j) => { if (i + j >= truoc) ca += x.meta.changes ?? 0; });
    await ghiNhatKy(db, { nguoi: c.get("user").email, hanh_dong: b.them ? "Thêm nhân sự" : "Sửa nhân sự", doi_tuong: ds.map((x) => x.id).join(", ").slice(0, 500), truoc: ds.map((x) => cu.get(low(x.id))).filter(Boolean).slice(0, 100), sau: ds.slice(0, 100), ly_do: lyDo });
    return c.json({ ok: true, so_nguoi: ds.length, doi_loai: doiLoai.length, ca_cap_nhat: ca, can_tinh_lai: ca > 0 });
  });
}
