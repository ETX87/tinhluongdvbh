/**
 * DANH SACH THEO CA TU DONG.
 *  - SVIP + ty le SVIP: may TINH theo quy tac QL NSKX cua DVBH (ca NSKX mua trong N thang toi ngay tiep nhan). Nguoi nhap tay thi giu so nguoi (danh_gia_ca.ds_tay).
 *  - Cho may, di 2 lan, ca trung: it mau (15-50 ca / thang) nen may chi GOI Y (goi_y_ca); chua ai tra loi "Co" thi KHONG tinh.
 * Thu T10 -> T11/2026: cho may 100 ca dau bat 28/45; di 2 lan 60 ca dau 9/16; ca trung (cung khach + may + nguoi + loi, mo sau khi ca truoc xong, <= 7 ngay) 53 ca bat 5/24 - yeu, nguon dung la ket luan QC ca lap cua DVBH.
 * Ky nap tu file da chot (nguon = 'excel'): khong dung toi.
 */
import { boDoanDv, hocDv, type MoHinhDv } from "./hocDichVu";
import { nowVN } from "./ky";
import { gioXuLy, HANG_SO_THUONG_MAC_DINH } from "./thuong";

export interface HangSoDsCa { svip_tu_ngay: string; svip_thang: number; svip_doi_tac: string[]; svip_gio: number; yc_cho_may: string; goi_y_cho_may: number; goi_y_2_lan: number; trung_ngay: number }
export const HANG_SO_DS_CA_MAC_DINH: HangSoDsCa = { svip_tu_ngay: "2026-11-01", svip_thang: 2, svip_doi_tac: ["NSKX", "[NSKX]"], svip_gio: 6, yc_cho_may: "có vận chuyển", goi_y_cho_may: 100, goi_y_2_lan: 60, trung_ngay: 7 };
export const LOAI_GOI_Y = ["cho_may", "di_2_lan", "ca_trung"] as const;
type LoaiHoc = "cho_may" | "di_2_lan";
const LA_CO: Record<LoaiHoc, (x: any) => boolean> = { cho_may: (x) => x.cho_may === "Có vận chuyển", di_2_lan: (x) => x.di_2_lan === 2 };
const low = (v: unknown) => (v == null ? "" : String(v).trim().toLowerCase());
const CTV_TRAM = ["2. CTV", "3. Trạm"];
export const daNhapTay = (x: { ds_tay?: string | null }, loai: string) => !!x.ds_tay?.includes(`,${loai},`);

export async function hangSoDsCa(db: D1Database, pb: string): Promise<HangSoDsCa> {
  const rs = (await db.prepare("SELECT khoa, gia_tri FROM bang_tra WHERE ky_hieu_luc = ? AND bang = 'hang_so_ds_ca'").bind(pb).all()).results as { khoa: string; gia_tri: string }[];
  if (rs.length < Object.keys(HANG_SO_DS_CA_MAC_DINH).length) await db.batch(Object.entries(HANG_SO_DS_CA_MAC_DINH).map(([k, v]) => db.prepare("INSERT OR IGNORE INTO bang_tra (ky_hieu_luc, bang, khoa, gia_tri) VALUES (?, 'hang_so_ds_ca', ?, ?)").bind(pb, k, JSON.stringify(v))));
  return { ...HANG_SO_DS_CA_MAC_DINH, ...Object.fromEntries(rs.map((x) => [x.khoa, JSON.parse(x.gia_tri)])) };
}

/** Lui N thang lich, giong date(x, '-N months') cua SQLite (31/12 lui 1 thang -> 01/12) */
export function luiThang(ngay: string, n: number): string {
  const [y, m, d] = ngay.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 - n, d)).toISOString().slice(0, 10);
}
export function laSvip(c: { doi_tac: string | null; ngay_mua: string | null; tiep_nhan: string | null; svip_dvbh?: number | null }, h: HangSoDsCa): boolean {
  if (c.svip_dvbh != null) return !!c.svip_dvbh && (c.tiep_nhan ?? "") >= h.svip_tu_ngay;      // DVBH da tinh (gom ca nhom khach SVIP)
  if (!c.ngay_mua || !c.tiep_nhan || c.tiep_nhan < h.svip_tu_ngay) return false;
  return h.svip_doi_tac.some((x) => low(x) === low(c.doi_tac)) && c.ngay_mua.slice(0, 10) >= luiThang(c.tiep_nhan, h.svip_thang);
}

const CA_TRUNG = "9. Ca Trùng, lặp, loại trừ";
export const dvbhKhongTinhLuong = (xuLy: string | null | undefined) => /khong tinh luong/i.test(xuLy ?? "");
/** DVBH ra ca lap ket luan "khong tinh luong" -> may loai khoi luong; DVBH doi ket luan -> may tra lai. Nguoi da tra loi / nhap tay thi giu.
 *  Doi chieu file tay: T11/2026 18/18 ca, T10 16/18 ca cung bi loai */
export async function capNhatTrung(db: D1Database, ky: string): Promise<{ loai: number; doi: number }> {
  const ds = (await db.prepare(`SELECT d.id, d.loai_tru, d.ds_tay, c.lap_xu_ly FROM danh_gia_ca d JOIN ca_ky c ON c.ky = d.ky AND c.id = d.id
    WHERE d.ky = ?1 AND d.nguon <> 'excel' AND (c.lap_xu_ly IS NOT NULL OR d.loai_tru = ?2)`).bind(ky, CA_TRUNG).all()).results as { id: string; loai_tru: string | null; ds_tay: string | null; lap_xu_ly: string | null }[];
  const st: D1PreparedStatement[] = []; let n = 0;
  for (const x of ds) {
    if (daNhapTay(x, "ca_trung")) continue;
    const v = dvbhKhongTinhLuong(x.lap_xu_ly) ? CA_TRUNG : "Không"; if (v === CA_TRUNG) n++;
    if (v !== (x.loai_tru ?? "Không")) st.push(db.prepare("UPDATE danh_gia_ca SET loai_tru = ?, loai_tru_goc = ? WHERE ky = ? AND id = ?").bind(v, v, ky, x.id));
  }
  for (let i = 0; i < st.length; i += 500) await db.batch(st.slice(i, i + 500));
  return { loai: n, doi: st.length };
}

/** Tinh lai co SVIP + ty le SVIP theo nguoi; chi ghi dong doi. Goi truoc khi tinh luong va sau khi may de xuat */
export async function capNhatSvip(db: D1Database, ky: string, pb: string): Promise<{ svip: number; doi: number }> {
  const h = await hangSoDsCa(db, pb);
  const ds = (await db.prepare(`SELECT d.id, d.ktv_id, d.svip, d.ty_le_svip, d.ds_tay, d.tiep_nhan, d.hoan_thanh, d.gio_tru, d.loai_tru, c.kenh AS doi_tac, c.ngay_mua, c.svip_dvbh FROM danh_gia_ca d JOIN ca_ky c ON c.ky = d.ky AND c.id = d.id
    WHERE d.ky = ? AND d.nguon <> 'excel'`).bind(ky).all()).results as any[];
  const svip = new Map<string, string | null>(ds.map((x) => [x.id, daNhapTay(x, "svip") ? x.svip : laSvip(x, h) ? "SVIP" : null]));
  const dem = new Map<string, [number, number]>(), tay = new Map<string, number>();
  for (const x of ds) {
    const u = low(x.ktv_id);
    if (daNhapTay(x, "ty_le_svip")) tay.set(u, x.ty_le_svip ?? 0);
    if (!svip.get(x.id)) continue;
    const g = gioXuLy(x, HANG_SO_THUONG_MAC_DINH), v = dem.get(u) ?? [0, 0];
    v[1]++; if (g != null && g <= h.svip_gio) v[0]++;
    dem.set(u, v);
  }
  const st: D1PreparedStatement[] = []; let n = 0;
  for (const x of ds) {
    const u = low(x.ktv_id), s = svip.get(x.id) ?? null, d = dem.get(u); if (s) n++;
    const tl = tay.has(u) ? tay.get(u)! : s && d ? d[0] / d[1] : null;
    if (s !== (x.svip ?? null) || Math.abs((tl ?? 0) - (x.ty_le_svip ?? 0)) > 1e-9) st.push(db.prepare("UPDATE danh_gia_ca SET svip = ?, ty_le_svip = ? WHERE ky = ? AND id = ?").bind(s, tl, ky, x.id));
  }
  for (let i = 0; i < st.length; i += 500) await db.batch(st.slice(i, i + 500));
  return { svip: n, doi: st.length };
}

/** Hoc cho goi y: ky nap file = nhan day du; ky chay tren app = chi ca da co nguoi tra loi / nhap tay. Ca "khong" lay mau thua vi rat nhieu */
export async function hocDanhSach(db: D1Database, ky: string, mau: any[]) {
  for (const loai of Object.keys(LA_CO) as LoaiHoc[]) {
    const nhan = mau.filter((x) => x.nguon === "excel" || daNhapTay(x, loai)), co = nhan.filter(LA_CO[loai]), khong = nhan.filter((x) => !LA_CO[loai](x)), buoc = Math.max(1, Math.floor(khong.length / 4000));
    if (co.length < 10) continue;
    const m = hocDv([...co.map((ca) => ({ ca, nhan: { dv: "co", sv: "" } })), ...khong.filter((_, i) => i % buoc === 0).map((ca) => ({ ca, nhan: { dv: "khong", sv: "" } }))], 40);
    await db.prepare("INSERT OR REPLACE INTO mo_hinh_ds (phien_ban, loai, du_lieu, so_co, tao_luc) VALUES (?, ?, ?, ?, ?)").bind(ky, loai, JSON.stringify(m), co.length, nowVN()).run();
  }
}

export interface GoiY { id: string; loai: string; diem: number; ly_do: string }
/** Ham thuan: ca nghi ngo cua 1 ky */
export function timGoiY(ds: any[], mh: Partial<Record<LoaiHoc, MoHinhDv>>, h: HangSoDsCa): GoiY[] {
  const o: GoiY[] = [], ln = ds.filter((x) => CTV_TRAM.includes(x.loai_nguoi));
  for (const [loai, sl] of [["cho_may", h.goi_y_cho_may], ["di_2_lan", h.goi_y_2_lan]] as [LoaiHoc, number][]) {
    const ung = new Map<string, GoiY>();
    if (loai === "cho_may") for (const x of ln) { const y = low(x.loai_yeu_cau); if (y.includes(low(h.yc_cho_may))) ung.set(x.id, { id: x.id, loai, diem: 1, ly_do: `Loại yêu cầu: ${x.loai_yeu_cau}` }); }
    const m = mh[loai];
    if (m) {
      const d = boDoanDv(m);
      const xep = ln.filter((x) => !ung.has(x.id)).map((x) => { const y = d(x); return { id: x.id as string, p: y.dv === "co" ? y.tin_cay : 1 - y.tin_cay }; }).sort((a, b) => b.p - a.p);
      for (const x of xep.slice(0, Math.max(0, sl - ung.size))) ung.set(x.id, { id: x.id, loai, diem: x.p, ly_do: "Giống ca các tháng trước" });
    }
    o.push(...ung.values());
  }
  // DVBH da ket luan "khong tinh luong": may tu loai (capNhatTrung), chi hoi khi chua loai
  const qc = new Set<string>();
  for (const x of ln) if (dvbhKhongTinhLuong(x.lap_xu_ly)) { qc.add(x.id); o.push({ id: x.id, loai: "ca_trung", diem: 1, ly_do: "DVBH rà ca lặp: không tính lương" }); }
  const nhom = new Map<string, any[]>();
  for (const x of ln) if (x.khach_khoa && x.hoan_thanh) { const k = [x.khach_khoa, low(x.ktv_id), low(x.san_pham)].join("|"), a = nhom.get(k); if (a) a.push(x); else nhom.set(k, [x]); }
  for (const a of nhom.values()) {
    a.sort((x, y) => (x.hoan_thanh < y.hoan_thanh ? -1 : 1));
    for (let i = 1; i < a.length; i++) {
      const ngay = (Date.parse(a[i].hoan_thanh.replace(" ", "T") + "Z") - Date.parse(a[i - 1].hoan_thanh.replace(" ", "T") + "Z")) / 86_400_000;
      if (!qc.has(a[i].id) && ngay <= h.trung_ngay && a[i].tiep_nhan >= a[i - 1].hoan_thanh && low(a[i].luu_y_lk) === low(a[i - 1].luu_y_lk)) o.push({ id: a[i].id, loai: "ca_trung", diem: 1 - ngay / (h.trung_ngay + 1), ly_do: `Cùng khách, máy, lỗi, người làm với ${a[i - 1].id} (cách ${Math.round(ngay * 10) / 10} ngày)`.replace(/(\d)\.(\d) ngày/, "$1,$2 ngày") });
    }
  }
  return o;
}
/** Lap lai goi y cua ky. Ca nguoi da tra loi giu nguyen; ca da co trong danh sach / da nhap tay khong hoi nua */
export async function lapGoiY(db: D1Database, ky: string, pb: string): Promise<number> {
  const h = await hangSoDsCa(db, pb);
  const ds = (await db.prepare("SELECT d.*, c.lap_xu_ly FROM danh_gia_ca d LEFT JOIN ca_ky c ON c.ky = d.ky AND c.id = d.id WHERE d.ky = ? AND d.nguon <> 'excel'").bind(ky).all()).results as any[];
  if (!ds.length) return 0;
  const mh: Partial<Record<LoaiHoc, MoHinhDv>> = {};
  for (const loai of Object.keys(LA_CO) as LoaiHoc[]) { const m = await db.prepare("SELECT du_lieu FROM mo_hinh_ds WHERE loai = ? AND phien_ban < ? ORDER BY phien_ban DESC LIMIT 1").bind(loai, ky).first<{ du_lieu: string }>(); if (m) mh[loai] = JSON.parse(m.du_lieu); }
  const ca = new Map(ds.map((x) => [x.id, x])), dangCo = (x: any, l: string) => (l === "ca_trung" ? low(x.loai_tru).startsWith("9.") : LA_CO[l as LoaiHoc](x));
  const gy = timGoiY(ds, mh, h).filter((g) => !daNhapTay(ca.get(g.id), g.loai) && !dangCo(ca.get(g.id), g.loai));
  const st = [db.prepare("DELETE FROM goi_y_ca WHERE ky = ? AND tra_loi IS NULL").bind(ky)];
  for (let i = 0; i < gy.length; i += 500) st.push(db.prepare(`INSERT OR IGNORE INTO goi_y_ca (ky, id, loai, diem, ly_do) SELECT ?1, json_extract(value,'$.id'), json_extract(value,'$.loai'), json_extract(value,'$.diem'), json_extract(value,'$.ly_do') FROM json_each(?2)`).bind(ky, JSON.stringify(gy.slice(i, i + 500))));
  await db.batch(st);
  return gy.length;
}
