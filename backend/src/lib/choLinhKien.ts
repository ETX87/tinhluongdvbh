/**
 * GIO CHO LINH KIEN (tru khi tinh KPI thoi gian): tu luc dat don toi luc KTV nhan linh kien, chi phan nam trong [tiep nhan, hoan thanh]; nhieu don chong gio thi chi tinh 1 lan.
 * Nguon: app Linh kien, POST /api/partner/v1/truy-vet-ca (<= 500 ca / luot, chi doc). Don chua co luc nhan -> khong tru.
 * Doi chieu T10/2026: 127/136 nguoi lech KPI <= 1 diem (khong tru: 119; file tay: 131 - file ghi trung binh 1.096 gio / ca, gan nhu xoa het thoi gian).
 * Nguoi nhap tay (loai "cho_lk") thi giu so cua nguoi.
 */
import type { Env } from "../types";
import { daNhapTay } from "./danhSachCa";

export interface DonLk { ngay_tao: string | null; nhan_luc: string | null; loai_don?: string | null }
const ms = (s: string | null) => (s && s.length >= 16 ? Date.parse(s.slice(0, 19).replace(" ", "T") + (s.length < 19 ? ":00Z" : "Z")) : NaN);
export function gioCho(don: DonLk[], tiepNhan: string | null, hoanThanh: string | null): number {
  const A = ms(tiepNhan), B = ms(hoanThanh);
  if (!(B > A)) return 0;
  const k = don.map((d) => [Math.max(ms(d.ngay_tao), A), Math.min(ms(d.nhan_luc), B)] as const).filter(([a, b]) => b > a).sort((x, y) => x[0] - y[0]);
  let t = 0, cuoi = -Infinity;
  for (const [a, b] of k) { if (b <= cuoi) continue; t += b - Math.max(a, cuoi); cuoi = b; }
  return Math.round((t / 3_600_000) * 100) / 100;
}
async function truyVet(env: Env, ca: string[]): Promise<{ case_id: string; don: DonLk[] }[]> {
  let loi = "";
  for (let lan = 0; lan < 3; lan++) {
    if (lan) await new Promise((r) => setTimeout(r, 2000 * lan));
    let res: Response;
    try { res = await env.LINHKIEN_SERVICE.fetch(`${env.LINHKIEN_API_BASE}/api/partner/v1/truy-vet-ca`, { method: "POST", headers: { "X-API-Key": env.LINHKIEN_API_KEY!, "Content-Type": "application/json" }, body: JSON.stringify({ ca }) }); } catch { loi = "LINHKIEN_KHONG_KET_NOI"; continue; }
    if (res.ok && (res.headers.get("content-type") ?? "").includes("json")) return ((await res.json()) as { rows: { case_id: string; don: DonLk[] }[] }).rows;
    await res.body?.cancel(); loi = `LINHKIEN_HTTP_${res.status}`;
    if (res.status < 500 && res.status !== 429) break;
  }
  throw new Error(loi);
}
/** Ghi cho_lk_gio cho ca CTV / Tram xu ly qua 12 gio (ngan hon thi khong anh huong KPI). Loi giua chung -> khong ghi gi */
export async function capNhatChoLk(env: Env, ky: string): Promise<{ da_hoi: number; ca_cho: number; doi: number }> {
  if (!env.LINHKIEN_API_KEY) throw new Error("CHUA_CO_KHOA_LINHKIEN");
  const ds = (await env.DB.prepare(`SELECT id, tiep_nhan, hoan_thanh, cho_lk_gio, ds_tay FROM danh_gia_ca WHERE ky = ? AND nguon <> 'excel' AND loai_nguoi IN ('2. CTV', '3. Trạm')
    AND (hoan_thanh > datetime(tiep_nhan, '+12 hours') OR cho_lk_gio IS NOT NULL)`).bind(ky).all()).results as { id: string; tiep_nhan: string; hoan_thanh: string; cho_lk_gio: number | null; ds_tay: string | null }[];
  const hoi = ds.filter((x) => !daNhapTay(x, "cho_lk")), don = new Map<string, DonLk[]>();
  for (let i = 0; i < hoi.length; i += 500) for (const r of await truyVet(env, hoi.slice(i, i + 500).map((x) => x.id))) don.set(r.case_id, r.don.filter((d) => d.loai_don !== "tra_hang"));
  const st: D1PreparedStatement[] = []; let co = 0;
  for (const x of hoi) {
    const g = gioCho(don.get(x.id) ?? [], x.tiep_nhan, x.hoan_thanh) || null; if (g) co++;
    if (g !== x.cho_lk_gio) st.push(env.DB.prepare("UPDATE danh_gia_ca SET cho_lk_gio = ? WHERE ky = ? AND id = ?").bind(g, ky, x.id));
  }
  for (let i = 0; i < st.length; i += 500) await env.DB.batch(st.slice(i, i + 500));
  return { da_hoi: hoi.length, ca_cho: co, doi: st.length };
}
