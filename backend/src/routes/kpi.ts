/** Man Ky luong > KPI. Xem: moi vai tro. Tinh: quyen "nhap". Nap file, sua: quyen "kpi_nap" (Dao tao chi 2 chi tieu CUA_DAO_TAO). Cach tinh dau vao: lib/kpiNguon.ts; KPI tong: lib/kpi.ts. */
import type { Hono, Context } from "hono";
import type { Env } from "../types";
import { kyHopLe } from "../lib/ky";
import { boKpi, cotLn, kpiDH, kpiLN, type HangSoKpi } from "../lib/kpi";
import { chiTieuTay, ghiKpiTuCa } from "../lib/kpiNguon";
import { hangSoKpi } from "./luong";

type C = Context<{ Bindings: Env }>;
/** Vai tro Dao tao chi duoc nhap 2 chi tieu nay */
const CUA_DAO_TAO = ["LN.bai_test", "LN.dao_tao"];
const laSo = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
export async function xemKpi(db: D1Database, ky: string) {
  const k = await db.prepare("SELECT tham_so_ky FROM ky_luong WHERE ky = ?").bind(ky).first<{ tham_so_ky: string | null }>(), h: HangSoKpi = await hangSoKpi(db, k?.tham_so_ky ?? null);
  const bo = boKpi(ky, h), TAY = chiTieuTay(bo);
  const [vao, ng] = await db.batch([db.prepare("SELECT ktv_id, nhom, du_lieu, nguon, khoa_luc FROM kpi_dau_vao WHERE ky = ?").bind(ky),
    db.prepare(`SELECT d.ktv_id, MAX(d.loai_nguoi) AS loai, MAX(n.ten) AS ten, SUM(d.dhkk IS NOT 'ĐHKK') AS so_ln, SUM(d.dhkk = 'ĐHKK') AS so_dh FROM danh_gia_ca d LEFT JOIN nhan_su n ON n.id = d.ktv_id
      WHERE d.ky = ? AND d.loai_nguoi IN ('2. CTV', '3. Trạm') AND d.ktv_id IS NOT NULL AND (d.loai_tru IS NULL OR d.loai_tru = 'Không') GROUP BY d.ktv_id`).bind(ky)]);
  const V = new Map((vao.results as any[]).map((x) => [`${x.ktv_id}|${x.nhom}`, x]));
  const rows = (ng.results as { ktv_id: string; loai: string; ten: string | null; so_ln: number; so_dh: number }[]).map((x) => {
    const a = V.get(`${x.ktv_id}|LN`), b = V.get(`${x.ktv_id}|DH`), ln = a ? JSON.parse(a.du_lieu) : null, dh = b ? JSON.parse(b.du_lieu) : null, L = ln ? kpiLN(ln, h) : null, Dh = x.so_dh ? kpiDH(dh ?? {}, x.so_dh, h) : null;
    return { ...x, ln, dh, kpi: L?.tong ?? null, dat: L?.chi_tieu ?? null, kpi_dh: Dh?.tong ?? null, nguon: a?.nguon ?? null, thieu: ln ? TAY.filter((t) => t.nhom === "LN" && (ln[t.k] == null || ln[t.k] === "") && !(bo === 2 && t.k === "bai_test" && x.so_ln + x.so_dh < h.ln_bai_test_so_ca)).map((t) => t.l) : [] };
  }).sort((a, b) => b.so_ln + b.so_dh - a.so_ln - a.so_dh);
  const chuaKpi = rows.filter((x) => (x.so_ln && x.kpi == null) || (x.so_dh && x.kpi_dh == null)).map((x) => x.ktv_id);
  const thieuNguon = rows.length ? TAY.filter((t) => t.nhom === "LN" && !rows.some((x) => laSo(x.ln?.[t.k]))).map((t) => t.l) : [];     // ca ky khong ai co so -> chua nap file, khac voi "nguoi nay khong co khao sat"
  return { rows, chua_kpi: chuaKpi, thieu_nguon: thieuNguon, khoa: (vao.results as any[]).some((x) => x.khoa_luc), bo, cot_ln: cotLn(bo, h).map((x) => ({ ...x, ct: bo === 2 && x.k !== "dt" ? h.bo2[x.k].ct : null })), tay: TAY, bai_test_so_ca: h.ln_bai_test_so_ca };
}

export function dangKyKpi(r: Hono<{ Bindings: Env }>, ghiNhatKy: (db: D1Database, x: any) => Promise<void>) {
  r.get("/ky/:ky/kpi", async (c: C) => {
    const ky = c.req.param("ky")!;
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    const db = c.env.DB, [k, tep] = await Promise.all([xemKpi(db, ky), db.prepare("SELECT 1 AS co FROM danh_gia_ca WHERE ky = ? AND nguon = 'excel' LIMIT 1").bind(ky).first()]);
    return c.json({ ...k, tu_file: !!tep, tay: undefined, chi_tieu: c.get("user").vai_tro === "Dao tao" ? k.tay.filter((t) => CUA_DAO_TAO.includes(`${t.nhom}.${t.k}`)) : k.tay });
  });
  r.post("/ky/:ky/kpi/tinh", async (c: C) => {
    const ky = c.req.param("ky")!;
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    const p = await c.env.DB.prepare("SELECT tham_so_ky FROM ky_luong WHERE ky = ?").bind(ky).first<{ tham_so_ky: string | null }>(), k = await ghiKpiTuCa(c.env.DB, ky, await hangSoKpi(c.env.DB, p?.tham_so_ky ?? null));
    if (k.trang_thai !== "ok") return c.json({ error: { tu_file: "KY_NAP_TU_FILE", da_khoa: "KPI_DA_KHOA", thieu_bang: "CHUA_CO_BANG_KPI" }[k.trang_thai] }, 409);
    await ghiNhatKy(c.env.DB, { nguoi: c.get("user").email, hanh_dong: "Tính KPI từ ca", ky, sau: k });
    return c.json({ ok: true, so_nguoi: k.so_nguoi });
  });
  /** Nap cac chi tieu nguoi cung cap: file nhieu dong hoac sua 1 nguoi. o trong = giu nguyen; "-" = xoa. Co dong loi -> khong nap gi. */
  r.post("/ky/:ky/kpi/nap", async (c: C) => {
    const ky = c.req.param("ky")!, b = await c.req.json<{ nguon?: string; dong: Record<string, unknown>[] }>(), db = c.env.DB;
    if (!kyHopLe(ky) || !Array.isArray(b.dong) || !b.dong.length || b.dong.length > 5000) return c.json({ error: "THAM_SO_SAI" }, 400);
    if (await db.prepare("SELECT 1 FROM kpi_dau_vao WHERE ky = ? AND khoa_luc IS NOT NULL LIMIT 1").bind(ky).first()) return c.json({ error: "KPI_DA_KHOA" }, 409);
    if (await db.prepare("SELECT 1 FROM danh_gia_ca WHERE ky = ? AND nguon = 'excel' LIMIT 1").bind(ky).first()) return c.json({ error: "KY_NAP_TU_FILE" }, 409);
    const [ns, cu] = await db.batch([db.prepare("SELECT id FROM nhan_su"), db.prepare("SELECT ktv_id, nhom, du_lieu FROM kpi_dau_vao WHERE ky = ?").bind(ky)]);
    const id = new Map((ns.results as { id: string }[]).map((x) => [x.id.toLowerCase(), x.id])), C0 = new Map((cu.results as any[]).map((x) => [`${x.ktv_id}|${x.nhom}`, JSON.parse(x.du_lieu)])), loi: { dong: number; loi: string }[] = [], moi = new Map<string, Record<string, unknown>>();
    const pk = await db.prepare("SELECT tham_so_ky FROM ky_luong WHERE ky = ?").bind(ky).first<{ tham_so_ky: string | null }>(), TAY = chiTieuTay(boKpi(ky, await hangSoKpi(db, pk?.tham_so_ky ?? null)));
    let soO = 0; const chiDt = c.get("user").vai_tro === "Dao tao";
    b.dong.forEach((d, i) => {
      const u = id.get(String(d.ktv_id ?? "").trim().toLowerCase());
      if (!u) return void loi.push({ dong: i + 1, loi: `ID "${String(d.ktv_id ?? "").slice(0, 40)}" không có trong danh sách` });
      const lay = (n: string) => { const k = `${u}|${n}`; if (!moi.has(k)) moi.set(k, { ...(C0.get(k) ?? {}) }); return moi.get(k)!; };
      for (const t of TAY) {
        const g = d[`${t.nhom}.${t.k}`], s = String(g ?? "").trim();
        if (!s) continue;
        if (chiDt && !CUA_DAO_TAO.includes(`${t.nhom}.${t.k}`)) { loi.push({ dong: i + 1, loi: `${u}: vai trò Đào tạo không được nhập "${t.l}"` }); continue; }
        soO++;
        const o = lay(t.nhom), tay = new Set((o.tay as string[]) ?? []);        // "tay": may khong ghi de; "-" = tra lai cho may
        if (s === "-") { o[t.k] = null; tay.delete(t.k); o.tay = [...tay]; continue; }
        const pt = s.endsWith("%"), n = typeof g === "number" ? g : Number(s.replace("%", "").replace(",", ".")), v = pt || n > 1 ? n / 100 : n;       // 98% · 98 · 0,98
        if (!Number.isFinite(v) || v < 0 || v > t.toi_da) { loi.push({ dong: i + 1, loi: `${u}: ${t.l} "${s}" không hợp lệ (cần từ 0 đến ${t.toi_da * 100}%)` }); continue; }
        o[t.k] = t.nhom === "DH" && t.k === "lap" ? 1 - v : v; tay.add(t.k); o.tay = [...tay];            // cong thuc dieu hoa dung "ty le KHONG lap"
      }
      if (d.ghi_chu !== undefined && String(d.ghi_chu ?? "").trim()) { if (chiDt) return void loi.push({ dong: i + 1, loi: `${u}: vai trò Đào tạo không được ghi chú KPI (ghi chú có thể đổi KPI)` }); soO++; const s = String(d.ghi_chu).trim().slice(0, 200); lay("LN").ghi_chu = s === "-" ? null : s; }
    });
    if (loi.length) return c.json({ error: "DU_LIEU_LOI", loi: loi.slice(0, 200), so_loi: loi.length, chi_tiet: loi[0].loi }, 400);
    if (!soO) return c.json({ error: "THAM_SO_SAI", chi_tiet: "Không có ô nào có số" }, 400);
    const ds = [...moi].map(([k, d]) => ({ u: k.split("|")[0], n: k.split("|")[1], d })), st: D1PreparedStatement[] = [];
    for (let i = 0; i < ds.length; i += 300) st.push(db.prepare(`INSERT INTO kpi_dau_vao (ky, ktv_id, nhom, du_lieu, nguon) SELECT ?1, json_extract(value,'$.u'), json_extract(value,'$.n'), json_extract(value,'$.d'), ?2 FROM json_each(?3) WHERE true
      ON CONFLICT (ky, ktv_id, nhom) DO UPDATE SET du_lieu = excluded.du_lieu`).bind(ky, String(b.nguon ?? "tay").slice(0, 120), JSON.stringify(ds.slice(i, i + 300))));
    await db.batch(st);
    await ghiNhatKy(db, { nguoi: c.get("user").email, hanh_dong: "Nạp chỉ tiêu KPI", ky, doi_tuong: String(b.nguon ?? "tay").slice(0, 120), truoc: ds.length <= 5 ? ds.map((x) => [x.u, C0.get(`${x.u}|${x.n}`) ?? null]) : undefined, sau: ds.length <= 5 ? ds.map((x) => [x.u, x.d]) : { so_nguoi: b.dong.length, so_o: soO } });
    return c.json({ ok: true, so_nguoi: new Set(ds.map((x) => x.u)).size, so_o: soO, can_tinh_lai: true });
  });
}
