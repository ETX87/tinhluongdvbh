/** Man Tham so > Chinh sach Q3. Xem: moi vai tro. Ghi: quyen "nhap" (Admin, Lam luong). Cau truc + kiem: lib/chinhSachQ3.ts. */
import type { Hono, Context } from "hono";
import type { Env } from "../types";
import { kyHopLe, nowVN } from "../lib/ky";
import { TINH_Q3, gonChinhSach, kiemChinhSach, kyKhoaDungChinhSach, napChinhSach, type NguoiQ3 } from "../lib/chinhSachQ3";

type C = Context<{ Bindings: Env }>;
const HANG = ["LV1", "LV2", "LV3"], CHE_DO = ["chinh_thuc", "thu_viec", "ho_tro", "loai"];
const idHopLe = (s: string) => /^[a-z0-9][a-z0-9._-]{1,49}$/.test(s);
const chuanId = (v: unknown) => String(v ?? "").trim().toLowerCase();

export function dangKyChinhSachQ3(r: Hono<{ Bindings: Env }>, ghiNhatKy: (db: D1Database, x: any) => Promise<void>) {
  const chanKhoa = async (c: C, ky: string) => {
    const k = await kyKhoaDungChinhSach(c.env.DB, ky);
    return k ? c.json({ error: "KY_DA_KHOA", ky: k, chi_tiet: `Chính sách đang dùng cho kỳ đã khoá ${k} — tạo bản cho kỳ mới để sửa` }, 409) : null;
  };
  const coBan = (db: D1Database, ky: string) => db.prepare("SELECT du_lieu FROM q3_chinh_sach WHERE ky = ?").bind(ky).first<{ du_lieu: string }>();

  r.get("/q3-chinh-sach", async (c: C) => {
    const db = c.env.DB;
    const cac = (await db.prepare("SELECT ky, tao_luc FROM q3_chinh_sach ORDER BY ky DESC").all()).results as { ky: string }[];
    const ky = c.req.query("ky") ?? cac[0]?.ky;
    if (!ky) return c.json({ cac_ky: [], ban: null, khoa_boi: null, tinh: TINH_Q3 });
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    const ban = await napChinhSach(db, ky);
    return c.json({ cac_ky: cac.map((x) => x.ky), ban, khoa_boi: ban ? await kyKhoaDungChinhSach(db, ban.ky) : null, tinh: TINH_Q3 });
  });

  /** Ghi ca bo chinh sach cua 1 ky (tao moi hoac sua) */
  r.post("/q3-chinh-sach/ghi", async (c: C) => {
    const b = await c.req.json<{ ky: string; du_lieu: unknown; ly_do: string }>();
    if (!kyHopLe(b.ky)) return c.json({ error: "KY_SAI" }, 400);
    if (!(b.ly_do ?? "").trim()) return c.json({ error: "CAN_LY_DO" }, 400);
    const loi = kiemChinhSach(b.du_lieu);
    if (loi.length) return c.json({ error: "DU_LIEU_LOI", loi: loi.map((l) => ({ loi: l })), chi_tiet: loi[0] }, 400);
    const kh = await chanKhoa(c, b.ky); if (kh) return kh;
    const db = c.env.DB, ai = c.get("user").email, luc = nowVN(), cu = await coBan(db, b.ky), moi = JSON.stringify(gonChinhSach(b.du_lieu));
    if (cu?.du_lieu === moi) return c.json({ ok: true, khong_doi: true });
    await db.prepare(`INSERT INTO q3_chinh_sach (ky, du_lieu, tao_boi, tao_luc) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (ky) DO UPDATE SET du_lieu = excluded.du_lieu, sua_boi = ?3, sua_luc = ?4`)
      .bind(b.ky, moi, ai, luc).run();
    await ghiNhatKy(db, { nguoi: ai, hanh_dong: cu ? "Sửa chính sách Q3" : "Tạo chính sách Q3", ky: b.ky, truoc: cu ? JSON.parse(cu.du_lieu) : undefined, sau: JSON.parse(moi), ly_do: b.ly_do.trim() });
    return c.json({ ok: true });
  });

  /** Tao ban ky moi = sao chinh sach + danh sach nguoi */
  r.post("/q3-chinh-sach/sao", async (c: C) => {
    const b = await c.req.json<{ tu: string; den: string }>();
    if (!kyHopLe(b.tu) || !kyHopLe(b.den) || b.tu === b.den) return c.json({ error: "THAM_SO_SAI" }, 400);
    const kh = await chanKhoa(c, b.den); if (kh) return kh;
    const db = c.env.DB, ai = c.get("user").email, luc = nowVN();
    if (await coBan(db, b.den)) return c.json({ error: "DA_CO", chi_tiet: "Kỳ này đã có chính sách riêng" }, 409);
    if (!(await coBan(db, b.tu))) return c.json({ error: "KHONG_TIM_THAY" }, 404);
    await db.batch([
      db.prepare("INSERT INTO q3_chinh_sach (ky, du_lieu, tao_boi, tao_luc) SELECT ?1, du_lieu, ?2, ?3 FROM q3_chinh_sach WHERE ky = ?4").bind(b.den, ai, luc, b.tu),
      db.prepare("INSERT INTO q3_nguoi (ky, tai_khoan, tinh_cho, hang, che_do, ghi_chu, sua_boi, sua_luc) SELECT ?1, tai_khoan, tinh_cho, hang, che_do, ghi_chu, ?2, ?3 FROM q3_nguoi WHERE ky = ?4").bind(b.den, ai, luc, b.tu),
    ]);
    await ghiNhatKy(db, { nguoi: ai, hanh_dong: "Tạo chính sách Q3 kỳ mới", ky: b.den, sau: { sao_tu: b.tu } });
    return c.json({ ok: true });
  });

  /** Them / sua nguoi can xu ly rieng (nhieu dong) */
  r.post("/q3-chinh-sach/nguoi", async (c: C) => {
    const b = await c.req.json<{ ky: string; ly_do: string; dong: Record<string, unknown>[] }>();
    if (!kyHopLe(b.ky) || !Array.isArray(b.dong) || !b.dong.length || b.dong.length > 500) return c.json({ error: "THAM_SO_SAI" }, 400);
    if (!(b.ly_do ?? "").trim()) return c.json({ error: "CAN_LY_DO" }, 400);
    const kh = await chanKhoa(c, b.ky); if (kh) return kh;
    const db = c.env.DB, ai = c.get("user").email, luc = nowVN();
    if (!(await coBan(db, b.ky))) return c.json({ error: "KHONG_TIM_THAY", chi_tiet: "Kỳ này chưa có chính sách riêng" }, 404);
    const cu = new Map(((await db.prepare("SELECT tai_khoan, tinh_cho, hang, che_do, ghi_chu FROM q3_nguoi WHERE ky = ?").bind(b.ky).all()).results as unknown as NguoiQ3[]).map((x) => [x.tai_khoan, x]));
    const loi: { dong: number; loi: string }[] = [], ds = new Map<string, NguoiQ3>();
    b.dong.forEach((d, i) => {
      const id = chuanId(d.tai_khoan), cho = chuanId(d.tinh_cho) || null, hang = String(d.hang || "LV1"), cheDo = String(d.che_do || "chinh_thuc");
      if (!idHopLe(id)) return void loi.push({ dong: i + 1, loi: `Tài khoản "${id.slice(0, 30)}" không hợp lệ (vd ten.mb1)` });
      if (ds.has(id)) return void loi.push({ dong: i + 1, loi: `Tài khoản ${id} lặp` });
      if (cho && (!idHopLe(cho) || cho === id)) return void loi.push({ dong: i + 1, loi: `${id}: người nhận doanh thu không hợp lệ` });
      if (!HANG.includes(hang) || !CHE_DO.includes(cheDo)) return void loi.push({ dong: i + 1, loi: `${id}: hạng hoặc chế độ không có` });
      ds.set(id, { tai_khoan: id, tinh_cho: cho, hang, che_do: cheDo, ghi_chu: String(d.ghi_chu ?? "").trim().slice(0, 200) || null });
    });
    // khong gan vong / gan chuoi: nguoi nhan khong duoc la tai khoan da gan di noi khac
    const sau = new Map([...cu, ...ds]);
    for (const x of ds.values()) if (x.tinh_cho && sau.get(x.tinh_cho)?.tinh_cho) loi.push({ dong: 0, loi: `${x.tai_khoan} → ${x.tinh_cho}: người nhận lại đang được gán sang người khác` });
    for (const x of cu.values()) if (!ds.has(x.tai_khoan) && x.tinh_cho && ds.get(x.tinh_cho)?.tinh_cho) loi.push({ dong: 0, loi: `${x.tinh_cho} đang nhận doanh thu của ${x.tai_khoan}, không gán đi nơi khác được` });
    if (loi.length) return c.json({ error: "DU_LIEU_LOI", loi, chi_tiet: loi[0].loi }, 400);
    await db.prepare(`INSERT INTO q3_nguoi (ky, tai_khoan, tinh_cho, hang, che_do, ghi_chu, sua_boi, sua_luc) SELECT ?1, json_extract(value,'$.tai_khoan'), json_extract(value,'$.tinh_cho'), json_extract(value,'$.hang'),
      json_extract(value,'$.che_do'), json_extract(value,'$.ghi_chu'), ?2, ?3 FROM json_each(?4) WHERE true ON CONFLICT (ky, tai_khoan) DO UPDATE SET tinh_cho = excluded.tinh_cho, hang = excluded.hang,
      che_do = excluded.che_do, ghi_chu = excluded.ghi_chu, sua_boi = excluded.sua_boi, sua_luc = excluded.sua_luc`).bind(b.ky, ai, luc, JSON.stringify([...ds.values()])).run();
    await ghiNhatKy(db, { nguoi: ai, hanh_dong: "Sửa người tính Q3", ky: b.ky, doi_tuong: [...ds.keys()].slice(0, 20).join(", "), truoc: [...ds.keys()].map((k) => cu.get(k)).filter(Boolean), sau: [...ds.values()], ly_do: b.ly_do.trim() });
    return c.json({ ok: true, so_dong: ds.size });
  });
  r.post("/q3-chinh-sach/nguoi-xoa", async (c: C) => {
    const b = await c.req.json<{ ky: string; tai_khoan: string[]; ly_do: string }>();
    if (!kyHopLe(b.ky) || !Array.isArray(b.tai_khoan) || !b.tai_khoan.length) return c.json({ error: "THAM_SO_SAI" }, 400);
    if (!(b.ly_do ?? "").trim()) return c.json({ error: "CAN_LY_DO" }, 400);
    const kh = await chanKhoa(c, b.ky); if (kh) return kh;
    const db = c.env.DB, ids = JSON.stringify(b.tai_khoan.map(chuanId));
    const cu = (await db.prepare("SELECT tai_khoan, tinh_cho, hang, che_do, ghi_chu FROM q3_nguoi WHERE ky = ? AND tai_khoan IN (SELECT value FROM json_each(?))").bind(b.ky, ids).all()).results;
    if (!cu.length) return c.json({ error: "KHONG_TIM_THAY" }, 404);
    await db.prepare("DELETE FROM q3_nguoi WHERE ky = ? AND tai_khoan IN (SELECT value FROM json_each(?))").bind(b.ky, ids).run();
    await ghiNhatKy(db, { nguoi: c.get("user").email, hanh_dong: "Bỏ người khỏi danh sách riêng Q3", ky: b.ky, truoc: cu, ly_do: b.ly_do.trim() });
    return c.json({ ok: true, so_dong: cu.length });
  });
}
