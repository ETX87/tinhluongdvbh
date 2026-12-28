/**
 * DANH SACH NHAN SU tu app Linh kien (GET /api/partner/v1/danh-ba-kho, khoa LINHKIEN_API_KEY). Nguon dinh nghia DUY NHAT cua cach ghep + loai nguoi.
 *  - Nguoi MOI: them, loai = theo vai tro Linh kien, cho_xac_nhan = 1. Nguoi CU: chi ghi cot lk_* va dien o trong (email, ten, khu vuc); KHONG de loai / email dang dung tinh luong
 *    (12/2026: 37 Tram trong bang luong ben Linh kien ghi CTV - Tram tinh VAT, CTV tru TNCN).
 */
import type { Env } from "../types";
import { nowVN } from "./ky";

export const LOAI_NGUOI = ["1. KTV", "1. KTV Văn phòng", "2. CTV", "3. Trạm", "4. KTV Kinh doanh", "5. KTV KD chạy BH", "6. KTV B2B", "B2B", "KRF", "TNGS"];
const THEO_VAI_TRO: Record<string, string> = { KTV: "1. KTV", CTV: "2. CTV", Tram: "3. Trạm" };
interface KtvLk { ma_ktv: string; ten: string | null; vai_tro_ktv: string | null; khu_vuc_ma: string | null; email: string | null; dang_lam: number }
const low = (v: unknown) => (v == null ? "" : String(v).trim().toLowerCase());
/** Loai trong bang luong va vai tro Linh kien co cung nhom khong (KTV ben Linh kien gom moi loai KTV / B2B / TNGS cua bang luong) */
export function khacLoai(loai: string | null, vaiTro: string | null) {
  if (!loai || !vaiTro) return false;
  return (loai === "2. CTV" ? "CTV" : loai === "3. Trạm" ? "Tram" : "KTV") !== vaiTro;
}
/** "(ab.c1) KTV HCM - Nguyen Van A" -> "Nguyen Van A" */
export const tenGon = (s: string | null) => { const t = (s ?? "").replace(/^\s*\([^)]*\)\s*/, "").trim(), i = t.lastIndexOf(" - "); return (i > 0 ? t.slice(i + 3) : t).trim() || null; };

async function keoLinhKien(env: Env): Promise<KtvLk[]> {
  if (!env.LINHKIEN_API_KEY) throw new Error("CHUA_CO_KHOA_LINHKIEN");
  let loi = "";
  for (let lan = 0; lan < 3; lan++) {
    if (lan) await new Promise((r) => setTimeout(r, 1500 * lan));
    let res: Response;
    try { res = await env.LINHKIEN_SERVICE.fetch(`${env.LINHKIEN_API_BASE}/api/partner/v1/danh-ba-kho`, { headers: { "X-API-Key": env.LINHKIEN_API_KEY } }); } catch { loi = "LINHKIEN_KHONG_KET_NOI"; continue; }
    if (res.ok && (res.headers.get("content-type") ?? "").includes("json")) {
      const ktv = ((await res.json()) as { ktv?: KtvLk[] }).ktv;
      if (!Array.isArray(ktv) || !ktv.length) throw new Error("LINHKIEN_TRONG");
      return ktv.filter((x) => x.ma_ktv?.trim());
    }
    await res.body?.cancel();
    loi = `LINHKIEN_HTTP_${res.status}`;
    if (res.status < 500 && res.status !== 429) break;
  }
  throw new Error(loi);
}

export async function dongBoNhanSu(env: Env) {
  const db = env.DB, luc = nowVN(), lk = await keoLinhKien(env), cu = new Map(((await db.prepare("SELECT * FROM nhan_su").all()).results as Record<string, any>[]).map((x) => [low(x.id), x]));
  const coLk = [...cu.values()].filter((x) => x.lk_vai_tro || x.lk_luc).length;
  if (coLk >= 100 && lk.length < coLk * 0.7) throw new Error("LINHKIEN_THIEU_NGUOI");       // tra thieu bat thuong -> khong ghi
  const M = new Map(lk.map((x) => [low(x.ma_ktv), x])), them: Record<string, unknown>[] = [], sua: Record<string, unknown>[] = [];
  for (const [k, x] of M) {
    const c = cu.get(k), email = x.email?.trim().toLowerCase() || null, m = { lk_vai_tro: x.vai_tro_ktv || null, lk_email: email, lk_khu_vuc: x.khu_vuc_ma || null, lk_dang_lam: x.dang_lam ? 1 : 0 };
    if (!c) them.push({ id: x.ma_ktv.trim(), ten: tenGon(x.ten), loai: THEO_VAI_TRO[x.vai_tro_ktv ?? ""] ?? null, mien: m.lk_khu_vuc, email, tinh_trang: x.dang_lam ? "1. Làm" : "3. Nghỉ", nguon: "linhkien", ...m });
    else {
      const d = { ...m, email: c.email || email, ten: c.ten || tenGon(x.ten), mien: c.mien || m.lk_khu_vuc };
      if (Object.entries(d).some(([a, b]) => (c[a] ?? null) !== (b ?? null))) sua.push({ id: c.id, ...d });
    }
  }
  const mat = [...cu.values()].filter((x) => x.lk_luc && !M.has(low(x.id))).map((x) => x.id as string);
  const st: D1PreparedStatement[] = [], C1 = ["id", "ten", "loai", "mien", "email", "tinh_trang", "nguon", "lk_vai_tro", "lk_email", "lk_khu_vuc", "lk_dang_lam"], C2 = ["lk_vai_tro", "lk_email", "lk_khu_vuc", "lk_dang_lam", "email", "ten", "mien"];
  for (let i = 0; i < them.length; i += 500) st.push(db.prepare(`INSERT INTO nhan_su (${C1.join(", ")}, lk_luc, cap_nhat_luc, cho_xac_nhan) SELECT ${C1.map((c) => `json_extract(value,'$.${c}')`).join(", ")}, ?1, ?1, 1 FROM json_each(?2)`).bind(luc, JSON.stringify(them.slice(i, i + 500))));
  for (const x of sua) st.push(db.prepare(`UPDATE nhan_su SET ${C2.map((c) => `${c} = ?`).join(", ")}, lk_luc = ?, cap_nhat_luc = ? WHERE id = ?`).bind(...C2.map((c) => (x[c] ?? null) as string | null), luc, luc, x.id as string));
  if (mat.length) st.push(db.prepare("UPDATE nhan_su SET lk_vai_tro = NULL, lk_email = NULL, lk_khu_vuc = NULL, lk_dang_lam = NULL, lk_luc = NULL WHERE id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(mat)));
  if (st.length) await db.batch(st);
  return { so_nguoi: M.size, them: them.length, doi: sua.length, mat: mat.length };
}
