/**
 * Man Tham so > Bang gia Q3. Xem: moi vai tro. Ghi: quyen "nhap" (Admin, Lam luong - mac dinh middleware). Logic: lib/giaQ3.ts.
 * Nhap file luon qua 2 buoc: xem_truoc (khong ghi) -> ghi. File khong co cot nao thi giu gia tri cu cua cot do.
 */
import type { Hono, Context } from "hono";
import type { Env } from "../types";
import { kyHopLe, nowVN } from "../lib/ky";
import { LOAI_GIA_Q3, kyKhoaDungGia, loaiTheoTen, napGiaQ3, type DongGiaQ3, type LoaiGiaQ3 } from "../lib/giaQ3";

type C = Context<{ Bindings: Env }>;
const TOI_DA_GIA = 100_000_000, TOI_DA_DONG = 8000;
/** undefined = khong gui (giu cu) · null = de trong · NaN = sai */
const gia = (v: unknown): number | null | undefined => {
  if (v === undefined) return undefined;
  if (v === null || String(v).trim() === "") return null;
  const n = typeof v === "number" ? v : Number(String(v).replace(/[\s.,đ]/gi, ""));
  return Number.isFinite(n) && n >= 0 && n <= TOI_DA_GIA ? Math.round(n) : NaN;
};
const maChuan = (v: unknown) => String(v ?? "").trim().replace(/\.0$/, "");
const maHopLe = (m: string) => /^[A-Za-z0-9._-]{2,30}$/.test(m);

export function dangKyGiaQ3(r: Hono<{ Bindings: Env }>, ghiNhatKy: (db: D1Database, x: any) => Promise<void>) {
  const loiKhoa = async (c: C, ky: string) => {
    const k = await kyKhoaDungGia(c.env.DB, ky);
    return k ? c.json({ error: "KY_DA_KHOA", ky: k, chi_tiet: `Bảng giá đang dùng cho kỳ đã khoá ${k} — sao sang kỳ mới để sửa` }, 409) : null;
  };
  const ghi = (db: D1Database, ky: string, ds: DongGiaQ3[], ai: string, luc: string) => {
    const st: D1PreparedStatement[] = [];
    for (let i = 0; i < ds.length; i += 500) st.push(db.prepare(`INSERT INTO gia_q3 (ky, ma, ten, dvt, loai, gia_ny, gia_dh, cap_nhat_boi, cap_nhat_luc)
      SELECT ?1, json_extract(value,'$.ma'), json_extract(value,'$.ten'), json_extract(value,'$.dvt'), json_extract(value,'$.loai'), json_extract(value,'$.gia_ny'), json_extract(value,'$.gia_dh'), ?2, ?3
      FROM json_each(?4) WHERE true ON CONFLICT (ky, ma) DO UPDATE SET ten = excluded.ten, dvt = excluded.dvt, loai = excluded.loai, gia_ny = excluded.gia_ny,
      gia_dh = excluded.gia_dh, cap_nhat_boi = excluded.cap_nhat_boi, cap_nhat_luc = excluded.cap_nhat_luc`).bind(ky, ai, luc, JSON.stringify(ds.slice(i, i + 500))));
    return st;
  };

  r.get("/gia-q3", async (c: C) => {
    const db = c.env.DB;
    const cac = (await db.prepare("SELECT g.ky, g.cot_gia, g.nguon, g.tao_boi, g.tao_luc, (SELECT COUNT(*) FROM gia_q3 x WHERE x.ky = g.ky) AS so_ma FROM gia_q3_ky g ORDER BY g.ky DESC").all()).results as any[];
    const ky = c.req.query("ky") ?? cac[0]?.ky;
    if (!ky) return c.json({ cac_ky: [], bang: null, khoa_boi: null });
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    const bang = await napGiaQ3(db, ky);
    return c.json({ cac_ky: cac, bang, khoa_boi: bang ? await kyKhoaDungGia(db, bang.ky) : null });
  });

  /** Nhap file: them ma moi, cap nhat ma cu; khong xoa ma vang mat trong file */
  r.post("/gia-q3/nhap", async (c: C) => {
    const b = await c.req.json<{ ky: string; nguon?: string; xem_truoc?: boolean; ly_do?: string; dong: Record<string, unknown>[] }>();
    if (!kyHopLe(b.ky) || !Array.isArray(b.dong) || !b.dong.length) return c.json({ error: "THAM_SO_SAI" }, 400);
    if (b.dong.length > TOI_DA_DONG) return c.json({ error: "QUA_NHIEU_DONG" }, 400);
    const kh = await loiKhoa(c, b.ky); if (kh) return kh;
    const db = c.env.DB, ai = c.get("user").email, luc = nowVN();
    const cu = new Map(((await db.prepare("SELECT ma, ten, dvt, loai, gia_ny, gia_dh FROM gia_q3 WHERE ky = ?").bind(b.ky).all()).results as unknown as DongGiaQ3[]).map((x) => [x.ma, x]));
    const loi: { dong: number; loi: string }[] = [], moi = new Map<string, DongGiaQ3>();
    b.dong.forEach((d, i) => {
      const ma = maChuan(d.ma), ny = gia(d.gia_ny), dh = gia(d.gia_dh), truoc = cu.get(ma);
      const loaiGui = d.loai == null || d.loai === "" ? null : String(d.loai);
      if (!maHopLe(ma)) return void loi.push({ dong: i + 1, loi: `Mã "${ma.slice(0, 20)}" không hợp lệ` });
      if (moi.has(ma)) return void loi.push({ dong: i + 1, loi: `Mã ${ma} lặp trong file` });
      if (Number.isNaN(ny) || Number.isNaN(dh)) return void loi.push({ dong: i + 1, loi: `Mã ${ma}: giá phải là số từ 0 đến 100 triệu` });
      if (loaiGui && !LOAI_GIA_Q3.includes(loaiGui as LoaiGiaQ3)) return void loi.push({ dong: i + 1, loi: `Mã ${ma}: loại "${loaiGui}" không có` });
      const ten = String(d.ten ?? "").trim().slice(0, 200) || truoc?.ten || null;
      moi.set(ma, { ma, ten, dvt: String(d.dvt ?? "").trim().slice(0, 20) || truoc?.dvt || null, loai: (loaiGui as LoaiGiaQ3) ?? truoc?.loai ?? loaiTheoTen(ma, ten),
        gia_ny: ny === undefined || (ny === null && truoc) ? truoc?.gia_ny ?? null : ny, gia_dh: dh === undefined || (dh === null && truoc) ? truoc?.gia_dh ?? null : dh });
    });
    if (loi.length) return c.json({ error: "DU_LIEU_LOI", loi: loi.slice(0, 50), so_loi: loi.length }, 400);
    const them = [...moi.values()].filter((x) => !cu.has(x.ma));
    const doi = [...moi.values()].filter((x) => { const t = cu.get(x.ma); return t && (["ten", "dvt", "loai", "gia_ny", "gia_dh"] as const).some((k) => (t[k] ?? null) !== (x[k] ?? null)); });
    const doiGia = doi.map((x) => ({ x, t: cu.get(x.ma)! })).filter(({ x, t }) => x.gia_ny !== t.gia_ny || x.gia_dh !== t.gia_dh || x.loai !== t.loai)
      .map(({ x, t }) => ({ ma: x.ma, ten: x.ten, truoc: { gia_ny: t.gia_ny, gia_dh: t.gia_dh, loai: t.loai }, sau: { gia_ny: x.gia_ny, gia_dh: x.gia_dh, loai: x.loai } }));
    const demLoai = Object.fromEntries(LOAI_GIA_Q3.map((l) => [l, [...moi.values()].filter((x) => x.loai === l).length]));
    const kq = { them: them.length, doi: doi.length, giu: moi.size - them.length - doi.length, vang: [...cu.keys()].filter((m) => !moi.has(m)).length, doi_gia: doiGia.slice(0, 200), so_doi_gia: doiGia.length, theo_loai: demLoai };
    if (b.xem_truoc) return c.json({ ok: true, xem_truoc: true, ...kq });
    if (!(b.ly_do ?? "").trim()) return c.json({ error: "CAN_LY_DO" }, 400);
    await db.batch([db.prepare("INSERT OR IGNORE INTO gia_q3_ky (ky, nguon, tao_boi, tao_luc) VALUES (?, ?, ?, ?)").bind(b.ky, (b.nguon ?? "file").slice(0, 150), ai, luc),
      ...ghi(db, b.ky, [...them, ...doi], ai, luc)]);
    await ghiNhatKy(db, { nguoi: ai, hanh_dong: "Nhập bảng giá Q3", ky: b.ky, doi_tuong: b.nguon ?? null, truoc: doiGia.slice(0, 200).map((x) => [x.ma, x.truoc]), sau: { ...kq, doi_gia: doiGia.slice(0, 200).map((x) => [x.ma, x.sau]) }, ly_do: b.ly_do!.trim() });
    return c.json({ ok: true, ...kq });
  });

  /** Sua / them 1 ma */
  r.post("/gia-q3/sua", async (c: C) => {
    const b = await c.req.json<{ ky: string; ma: string; ten?: string; loai?: string; gia_ny?: unknown; gia_dh?: unknown; ly_do: string }>();
    const ma = maChuan(b.ma), ny = gia(b.gia_ny), dh = gia(b.gia_dh);
    if (!kyHopLe(b.ky) || !maHopLe(ma) || (b.loai && !LOAI_GIA_Q3.includes(b.loai as LoaiGiaQ3))) return c.json({ error: "THAM_SO_SAI" }, 400);
    if (!(b.ly_do ?? "").trim()) return c.json({ error: "CAN_LY_DO" }, 400);
    if (Number.isNaN(ny) || Number.isNaN(dh)) return c.json({ error: "DU_LIEU_LOI", chi_tiet: "Giá phải là số từ 0 đến 100 triệu" }, 400);
    const kh = await loiKhoa(c, b.ky); if (kh) return kh;
    const db = c.env.DB, ai = c.get("user").email, luc = nowVN();
    if (!(await db.prepare("SELECT 1 FROM gia_q3_ky WHERE ky = ?").bind(b.ky).first())) return c.json({ error: "KHONG_TIM_THAY", chi_tiet: "Kỳ này chưa có bảng giá riêng" }, 404);
    const t = await db.prepare("SELECT ma, ten, dvt, loai, gia_ny, gia_dh FROM gia_q3 WHERE ky = ? AND ma = ?").bind(b.ky, ma).first<DongGiaQ3>();
    const ten = (b.ten ?? "").trim().slice(0, 200) || t?.ten || null;
    const x: DongGiaQ3 = { ma, ten, dvt: t?.dvt ?? null, loai: (b.loai as LoaiGiaQ3) || t?.loai || loaiTheoTen(ma, ten), gia_ny: ny === undefined ? t?.gia_ny ?? null : ny, gia_dh: dh === undefined ? t?.gia_dh ?? null : dh };
    if (!t && (!x.ten || (x.gia_ny == null && x.gia_dh == null))) return c.json({ error: "THAM_SO_SAI", chi_tiet: "Mã mới cần tên và ít nhất 1 giá" }, 400);
    await db.batch(ghi(db, b.ky, [x], ai, luc));
    await ghiNhatKy(db, { nguoi: ai, hanh_dong: t ? "Sửa giá Q3" : "Thêm mã giá Q3", ky: b.ky, doi_tuong: ma, truoc: t ?? undefined, sau: x, ly_do: b.ly_do.trim() });
    return c.json({ ok: true });
  });

  /** Tao bang gia ky moi = sao tu ky da co */
  r.post("/gia-q3/sao", async (c: C) => {
    const b = await c.req.json<{ tu: string; den: string }>();
    if (!kyHopLe(b.tu) || !kyHopLe(b.den) || b.tu === b.den) return c.json({ error: "THAM_SO_SAI" }, 400);
    const db = c.env.DB, ai = c.get("user").email, luc = nowVN();
    if (await db.prepare("SELECT 1 FROM ky_moc WHERE ky >= ?1 AND moc = 'chi_khoa' AND xong_luc IS NOT NULL AND NOT EXISTS (SELECT 1 FROM gia_q3_ky g WHERE g.ky > ?1 AND g.ky <= ky_moc.ky)").bind(b.den).first())
      return c.json({ error: "KY_DA_KHOA", ky: b.den }, 409);
    if (await db.prepare("SELECT 1 FROM gia_q3_ky WHERE ky = ?").bind(b.den).first()) return c.json({ error: "DA_CO", chi_tiet: "Kỳ này đã có bảng giá" }, 409);
    if (!(await db.prepare("SELECT 1 FROM gia_q3_ky WHERE ky = ?").bind(b.tu).first())) return c.json({ error: "KHONG_TIM_THAY" }, 404);
    const rs = await db.batch([
      db.prepare("INSERT INTO gia_q3_ky (ky, cot_gia, nguon, tao_boi, tao_luc) SELECT ?1, cot_gia, ?2, ?3, ?4 FROM gia_q3_ky WHERE ky = ?5").bind(b.den, `sao từ ${b.tu}`, ai, luc, b.tu),
      db.prepare("INSERT INTO gia_q3 (ky, ma, ten, dvt, loai, gia_ny, gia_dh, cap_nhat_boi, cap_nhat_luc) SELECT ?1, ma, ten, dvt, loai, gia_ny, gia_dh, ?2, ?3 FROM gia_q3 WHERE ky = ?4").bind(b.den, ai, luc, b.tu),
    ]);
    await ghiNhatKy(db, { nguoi: ai, hanh_dong: "Tạo bảng giá Q3 kỳ mới", ky: b.den, sau: { sao_tu: b.tu, so_ma: rs[1].meta.changes } });
    return c.json({ ok: true, so_ma: rs[1].meta.changes });
  });

  /** Chon cot gia dung de tach tien: Dong Hanh / niem yet */
  r.post("/gia-q3/cai-dat", async (c: C) => {
    const b = await c.req.json<{ ky: string; cot_gia: string; ly_do: string }>();
    if (!kyHopLe(b.ky) || !["dong_hanh", "niem_yet"].includes(b.cot_gia)) return c.json({ error: "THAM_SO_SAI" }, 400);
    if (!(b.ly_do ?? "").trim()) return c.json({ error: "CAN_LY_DO" }, 400);
    const kh = await loiKhoa(c, b.ky); if (kh) return kh;
    const db = c.env.DB, t = await db.prepare("SELECT cot_gia FROM gia_q3_ky WHERE ky = ?").bind(b.ky).first<{ cot_gia: string }>();
    if (!t) return c.json({ error: "KHONG_TIM_THAY", chi_tiet: "Kỳ này chưa có bảng giá riêng" }, 404);
    await db.prepare("UPDATE gia_q3_ky SET cot_gia = ? WHERE ky = ?").bind(b.cot_gia, b.ky).run();
    await ghiNhatKy(db, { nguoi: c.get("user").email, hanh_dong: "Đổi cột giá tính Q3", ky: b.ky, truoc: t.cot_gia, sau: b.cot_gia, ly_do: b.ly_do.trim() });
    return c.json({ ok: true });
  });
}
