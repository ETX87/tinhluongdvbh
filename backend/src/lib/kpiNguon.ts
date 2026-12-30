/**
 * DAU VAO KPI - nguon dinh nghia DUY NHAT cua cach tinh cac chi tieu tu ca (KPI tong: lib/kpi.ts). Chep sheet "Du lieu SLA", "SLA MLN", "10.KPI CTV, Tram" file cham cong T10/2026.
 *  May tinh (tu danh_gia_ca + ca_ky): dung han, 24h, RTAT, doanh thu, so ca, ty le 4 ngay cua dieu hoa. Nguoi nap file: CHI_TIEU_TAY.
 *  Doi chieu T10 (co gio cho linh kien): KPI tong khop tuyet doi 117/136 nguoi, 135/136 lech <= 1 diem.
 *  Nguong nam trong bang_tra: kpi_sla ("khu vuc|nhom loi" -> gio), kpi_rtat (khu vuc -> gio), kpi_dt_tinh ("tinh" hoac "huyen, tinh" -> dong / ca), kpi_24h (nguoi -> ty le), hang_so_kpi_nguon.
 */
import { boKpi, type HangSoKpi } from "./kpi";
import { nowVN } from "./ky";
import { gioXuLy, HANG_SO_THUONG_MAC_DINH } from "./thuong";

export interface HangSoKpiNguon {
  hai_long_ct: number; dung_han_ct: number; xl24_ct: number; lap_ct: number; bai_test_ct: number; dao_tao_ct: number; hen_lich_ct: number;
  doi_tac_tinh_dt: string[]; nhom_yc_khong_dt: string[]; nguoi_khong_dt: string[]; nhom_yc_khong_sla: string[]; hen_lai: string;
  /** Bo KPI tu T11/2026: ca B2B = nhom yeu cau hoac doi tac bat dau bang (khop file T11 792/794 ca); krf_gom_b2b: file T11 dem ca B2B vao ca chi tieu KRF */
  b2b_nhom_yc: string[]; b2b_doi_tac_dau: string; krf_gom_b2b: boolean;
}
export const HANG_SO_KPI_NGUON: HangSoKpiNguon = {
  hai_long_ct: 0.99, dung_han_ct: 0.93, xl24_ct: 0.85, lap_ct: 0.01, bai_test_ct: 0.75, dao_tao_ct: 0.9, hen_lich_ct: 0.9,
  doi_tac_tinh_dt: ["KAROFI", "ECOM", "3T"], nhom_yc_khong_dt: ["XLSC kho ĐMX"], nguoi_khong_dt: [], nhom_yc_khong_sla: ["XLSC Quầy-Kệ trưng bày"], hen_lai: "Quá hạn do khách hàng hẹn lại lịch",
  b2b_nhom_yc: ["Khảo sát Lắp máy Kinh doanh bán lẻ", "Sự cố B2B cho đối tác"], b2b_doi_tac_dau: "B2B-", krf_gom_b2b: true,
};
/** Chi tieu nguoi nap (ty le 0-1). nhom LN = loc nuoc, DH = dieu hoa */
export const CHI_TIEU_TAY: { nhom: "LN" | "DH"; k: string; l: string; toi_da: number }[] = [
  { nhom: "LN", k: "hai_long", l: "Hài lòng", toi_da: 1 }, { nhom: "LN", k: "lap", l: "Lỗi lặp", toi_da: 0.5 }, { nhom: "LN", k: "bai_test", l: "Bài test", toi_da: 1 },
  { nhom: "LN", k: "dao_tao", l: "Đào tạo", toi_da: 1 }, { nhom: "LN", k: "hen_lich", l: "Hẹn lịch 120'", toi_da: 1 },
  { nhom: "DH", k: "hai_long", l: "ĐH Tổng quan KTV", toi_da: 1 }, { nhom: "DH", k: "dap_ung", l: "ĐH Hài lòng", toi_da: 1 }, { nhom: "DH", k: "sla_4_ngay", l: "ĐH Đáp ứng 2 giờ", toi_da: 1 },
  { nhom: "DH", k: "hai_long_2", l: "ĐH Đúng hẹn", toi_da: 1 }, { nhom: "DH", k: "lap", l: "ĐH Lỗi lặp", toi_da: 0.5 },
];
/** Bo 2 khong con chi tieu tham gia dao tao; diem bai test la chi tieu "Dao tao" */
export const chiTieuTay = (bo: 1 | 2) => (bo === 2 ? CHI_TIEU_TAY.filter((t) => !(t.nhom === "LN" && t.k === "dao_tao")).map((t) => (t.nhom === "LN" && t.k === "bai_test" ? { ...t, l: "Đào tạo (điểm bài test)" } : t)) : CHI_TIEU_TAY);
export interface BangKpi { sla: Map<string, number>; rtat: Map<string, number>; dt_tinh: Map<string, number>; muc_24h: Map<string, number>; loi: Map<string, string | null>; h: HangSoKpiNguon }
export interface CaKpi { id: string; ktv_id: string | null; dhkk: string | null; loai_tru: string | null; khu_vuc: string | null; luu_y_lk: string | null; mang_ve_bh: string | null; ve_karofi: string | null; nhom_yeu_cau: string | null; ly_do_qua_han: string | null;
  tiep_nhan: string | null; hoan_thanh: string | null; hen_xu_ly: string | null; dt_lk: number | null; phi_dv: number | null; tinh: string | null; huyen: string | null; doi_tac: string | null; cho_lk_gio: number | null; gio_tru?: number | null }
const low = (v: unknown) => (v == null ? "" : String(v).trim().toLowerCase().normalize("NFC"));
export const tenTinh = (s: string | null) => low(s).replace(/^(tỉnh|thành phố|tp\.?) /, "").replace("hoà bình", "hòa bình").replace(/^thừa thiên - huế$|^huế$/, "thừa thiên huế").replace(" – ", " - ");
const ms = (s: string | null) => (s ? Date.parse(s.slice(0, 19).replace(" ", "T") + "Z") : NaN);
const co = (v: unknown, ds: string[]) => ds.some((x) => low(x) === low(v));

/** Chi tieu DVBH co san. Hai long: 5 muc that = mau so, "hai_long" + "rat_hai_long" = dat (giong Bao cao hai long DVBH). Nguoi nap tay thi giu so cua nguoi */
const MUC_KS = ["rat_khong_hai_long", "khong_hai_long", "binh_thuong", "hai_long", "rat_hai_long"], MUC_DAT = ["hai_long", "rat_hai_long"];
export interface CaKpiDvbh { ktv_id: string | null; dhkk: string | null; hai_long: string | null; lap_ra_soat: number | null; lap_loi: number | null; lap_ktv_id: string | null }
export function kpiTuDvbh(ds: CaKpiDvbh[], hen: { ktv_id: string; tiep_nhan: number; nghi_ngo: number }[]) {
  const coLap = ds.some((x) => x.lap_ra_soat != null), P = new Map<string, { ks: number; dat: number; ln: [number, number]; dh: [number, number]; hen: number | null }>();
  const lay = (u: string) => { let p = P.get(u); if (!p) P.set(u, (p = { ks: 0, dat: 0, ln: [0, 0], dh: [0, 0], hen: null })); return p; };
  for (const x of ds) {
    if (!x.ktv_id) continue;
    const p = lay(x.ktv_id), dh = low(x.dhkk) === "đhkk";
    if (!dh && MUC_KS.includes(x.hai_long ?? "")) { p.ks++; if (MUC_DAT.includes(x.hai_long!)) p.dat++; }
    if (x.lap_ra_soat) (dh ? p.dh : p.ln)[1]++;
    if (x.lap_loi) { const q = lay(x.lap_ktv_id ?? x.ktv_id); (dh ? q.dh : q.ln)[0]++; }
  }
  for (const x of hen) if (x.tiep_nhan > 0) lay(x.ktv_id).hen = (x.tiep_nhan - x.nghi_ngo) / x.tiep_nhan;
  const chia = ([a, b]: [number, number]) => (coLap && b ? a / b : null);
  return new Map([...P].map(([u, p]) => [u, { LN: { hai_long: p.ks ? p.dat / p.ks : null, lap: chia(p.ln), hen_lich: p.hen }, DH: { lap: chia(p.dh) == null ? null : 1 - chia(p.dh)! } }]));
}
/** So DVBH ghi de so cu cua may, KHONG ghi de so nguoi nap (tay) */
const ghep = (cu: any, moi: Record<string, number | null> | undefined) => Object.fromEntries(Object.entries(moi ?? {}).filter(([k, v]) => v != null && !(cu?.tay ?? []).includes(k)));

/** Gio xu ly tinh KPI: khach hen lai -> tinh tu gio hen; tru gio cho linh kien / gui kho */
export function gioKpi(c: CaKpi, h: HangSoKpiNguon): number | null {
  const x = ms(c.hoan_thanh), t = ms(c.tiep_nhan), e = ms(c.hen_xu_ly);
  if (!Number.isFinite(x) || !Number.isFinite(t)) return null;
  const g = low(c.ly_do_qua_han) === low(h.hen_lai) && Number.isFinite(e) ? Math.max(0, (x - e) / 3_600_000) : (x - t) / 3_600_000;
  return Math.max(0, g - (c.cho_lk_gio ?? 0));
}
export const laB2b = (c: Pick<CaKpi, "nhom_yeu_cau" | "doi_tac">, h: HangSoKpiNguon) => co(c.nhom_yeu_cau, h.b2b_nhom_yc) || (!!h.b2b_doi_tac_dau && low(c.doi_tac).startsWith(low(h.b2b_doi_tac_dau)));
const tb = (a: number[]) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);

export function tinhDauVaoKpi(ds: CaKpi[], tinhNguoi: Map<string, string | null>, b: BangKpi, bo: 1 | 2 = 1) {
  type Gom = { n: number; dh: number[]; x24: number[]; bDh: number[]; b24: number[]; gio: number[]; rt: number[]; dt: number; ct: number; d96: number[]; tinh: Map<string, number> };
  const P = new Map<string, Gom>();
  for (const c of ds) {
    if (!c.ktv_id) continue;
    const u = c.ktv_id, p: Gom = P.get(u) ?? { n: 0, dh: [], x24: [], bDh: [], b24: [], gio: [], rt: [], dt: 0, ct: 0, d96: [], tinh: new Map() }; P.set(u, p);
    p.dt += (c.dt_lk ?? 0) + (c.phi_dv ?? 0);
    const dieuHoa = low(c.dhkk) === "đhkk", kv = low(c.khu_vuc), mang = low(c.mang_ve_bh) === "thực sự mang về bảo hành", ke = co(c.nhom_yeu_cau, b.h.nhom_yc_khong_sla), t = tenTinh(c.tinh);
    p.tinh.set(t, (p.tinh.get(t) ?? 0) + 1);
    if (!dieuHoa && !mang && co(c.doi_tac, b.h.doi_tac_tinh_dt) && !co(c.nhom_yeu_cau, b.h.nhom_yc_khong_dt)) p.ct += b.dt_tinh.get(`${low(c.huyen)}, ${t}`) ?? b.dt_tinh.get(t) ?? 0;       // muc rieng theo huyen (neu co) truoc, roi toi tinh
    p.n++;                                                               // file T10 tinh ca ca trung / lap vao so ca va thoi gian
    // bo 2: gio nhu thuong ca (nhan sau 19h tinh tu 8h hom sau), khong tru cho linh kien, khong xet khach hen lai
    const g2 = bo === 2 ? gioXuLy({ tiep_nhan: c.tiep_nhan, hoan_thanh: c.hoan_thanh, gio_tru: c.gio_tru ?? null }, HANG_SO_THUONG_MAC_DINH) : null, g = bo === 2 ? g2 == null ? null : Math.max(0, g2) : gioKpi(c, b.h);
    if (g == null) continue;
    p.gio.push(g);
    const r = b.rtat.get(kv); if (r != null) p.rt.push(r);
    if (dieuHoa) { if (g <= 96 || !(mang || low(c.ve_karofi) === "có" || kv === "miền núi" || ke)) p.d96.push(g <= 96 ? 1 : 0); continue; }
    const han = b.sla.get(`${kv}|${low(b.loi.get(low(c.luu_y_lk)))}`);
    const b2b = bo === 2 && laB2b(c, b.h), krf = !b2b || b.h.krf_gom_b2b;
    if (!ke && han != null) { const v = g <= han ? 1 : 0; if (krf) p.dh.push(v); if (b2b) p.bDh.push(v); }
    if (g <= 24 || !(mang || kv === "miền núi" || ke)) { const v = g <= 24 ? 1 : 0; if (krf) p.x24.push(v); if (b2b) p.b24.push(v); }
  }
  type Kq = { LN: Record<string, number | null>; DH: { dung_hen: number | null } | null };
  return new Map<string, Kq>([...P].map(([u, p]): [string, Kq] => {
    const tinh = tenTinh(tinhNguoi.get(u) ?? null) || [...p.tinh].sort((x, y) => y[1] - x[1])[0]?.[0] || "", khongDt = co(u, b.h.nguoi_khong_dt) || !b.dt_tinh.has(tinh);     // tinh mien nui: khong giao chi tieu doanh thu
    if (bo === 2) return [u, { LN: { bo: 2, b2b_sla: tb(p.bDh), krf_sla: tb(p.dh), b2b_24: tb(p.b24), krf_24: tb(p.x24), dt_ct: khongDt ? null : p.ct, dt: p.dt, so_ca: p.n }, DH: p.d96.length ? { dung_hen: tb(p.d96) } : null }];
    return [u, { LN: { hai_long_ct: b.h.hai_long_ct, dung_han_ct: b.h.dung_han_ct, dung_han: tb(p.dh), xl24_ct: b.muc_24h.get(low(u)) ?? b.h.xl24_ct, xl24: tb(p.x24), lap_ct: b.h.lap_ct, dt_ct: khongDt ? null : p.ct, dt: p.dt,
      rtat_ct: tb(p.rt), rtat: tb(p.gio), bai_test_ct: b.h.bai_test_ct, dao_tao_ct: b.h.dao_tao_ct, hen_lich_ct: b.h.hen_lich_ct, so_ca: p.n }, DH: p.d96.length ? { dung_hen: tb(p.d96) } : null }];
  }));
}

export async function napBangKpi(db: D1Database, pb: string): Promise<BangKpi | null> {
  const rs = (await db.prepare("SELECT bang, khoa, gia_tri FROM bang_tra WHERE ky_hieu_luc = ? AND bang IN ('kpi_sla', 'kpi_rtat', 'kpi_dt_tinh', 'kpi_24h', 'hang_so_kpi_nguon', 'loi_lk')").bind(pb).all()).results as { bang: string; khoa: string; gia_tri: string }[];
  const m = (b: string) => new Map(rs.filter((x) => x.bang === b).map((x) => [low(x.khoa), JSON.parse(x.gia_tri)])), hs = rs.filter((x) => x.bang === "hang_so_kpi_nguon");
  if (hs.length < Object.keys(HANG_SO_KPI_NGUON).length) await db.batch(Object.entries(HANG_SO_KPI_NGUON).map(([k, v]) => db.prepare("INSERT OR IGNORE INTO bang_tra (ky_hieu_luc, bang, khoa, gia_tri) VALUES (?, 'hang_so_kpi_nguon', ?, ?)").bind(pb, k, JSON.stringify(v))));
  const b: BangKpi = { sla: m("kpi_sla"), rtat: m("kpi_rtat"), dt_tinh: m("kpi_dt_tinh"), muc_24h: m("kpi_24h"), loi: new Map([...m("loi_lk")].map(([k, v]) => [k, v?.nhom_loi ?? null])), h: { ...HANG_SO_KPI_NGUON, ...Object.fromEntries(hs.map((x) => [x.khoa, JSON.parse(x.gia_tri)])) } };
  return b.sla.size && b.rtat.size && b.dt_tinh.size ? b : null;
}

/** Tinh phan may tinh duoc cua ca ky va ghi kpi_dau_vao, GIU phan nguoi nap. Ky nap tu file chot / da khoa dau vao -> khong dung toi. */
/** Chi tieu cua bo cu: bo khoi ky dung bo 2 de man hinh khong hien so khong con tac dung */
const CHI_BO_1 = ["hai_long_ct", "dung_han_ct", "dung_han", "xl24_ct", "xl24", "lap_ct", "rtat_ct", "rtat", "bai_test_ct", "dao_tao_ct", "hen_lich_ct"];
export async function ghiKpiTuCa(db: D1Database, ky: string, hk: HangSoKpi): Promise<{ trang_thai: "ok" | "tu_file" | "da_khoa" | "thieu_bang"; so_nguoi: number }> {
  const k = await db.prepare("SELECT tham_so_ky, EXISTS (SELECT 1 FROM danh_gia_ca WHERE ky = ?1 AND nguon = 'excel') AS tep, EXISTS (SELECT 1 FROM kpi_dau_vao WHERE ky = ?1 AND khoa_luc IS NOT NULL) AS khoa FROM ky_luong WHERE ky = ?1").bind(ky).first<{ tham_so_ky: string | null; tep: number; khoa: number }>();
  if (!k?.tham_so_ky) return { trang_thai: "thieu_bang", so_nguoi: 0 };
  if (k.tep) return { trang_thai: "tu_file", so_nguoi: 0 };
  if (k.khoa) return { trang_thai: "da_khoa", so_nguoi: 0 };
  const b = await napBangKpi(db, k.tham_so_ky);
  if (!b) return { trang_thai: "thieu_bang", so_nguoi: 0 };
  const [ca, ns, cu, lap, hen] = await db.batch([
    db.prepare(`SELECT d.id, d.ktv_id, d.dhkk, d.loai_tru, d.khu_vuc, d.luu_y_lk, d.mang_ve_bh, d.ve_karofi, d.nhom_yeu_cau, d.ly_do_qua_han, d.tiep_nhan, d.hoan_thanh, d.dt_lk, d.phi_dv, d.tinh, d.huyen, d.cho_lk_gio, d.gio_tru, c.hen_xu_ly, c.kenh AS doi_tac
      FROM danh_gia_ca d LEFT JOIN ca_ky c ON c.ky = d.ky AND c.id = d.id WHERE d.ky = ? AND d.loai_nguoi IN ('2. CTV', '3. Trạm')`).bind(ky),
    db.prepare("SELECT id, tinh FROM nhan_su"), db.prepare("SELECT ktv_id, nhom, du_lieu FROM kpi_dau_vao WHERE ky = ?").bind(ky),
    db.prepare("SELECT d.ktv_id, d.dhkk, c.hai_long, c.lap_ra_soat, c.lap_loi, c.lap_ktv_id FROM danh_gia_ca d JOIN ca_ky c ON c.ky = d.ky AND c.id = d.id WHERE d.ky = ?").bind(ky),
    db.prepare("SELECT ktv_id, tiep_nhan, nghi_ngo FROM hen_lich_ky WHERE ky = ?").bind(ky)]);
  const dv = kpiTuDvbh(lap.results as unknown as CaKpiDvbh[], hen.results as any[]);
  const bo = boKpi(ky, hk);
  const vao = tinhDauVaoKpi(ca.results as unknown as CaKpi[], new Map((ns.results as { id: string; tinh: string | null }[]).map((x) => [x.id, x.tinh])), b, bo), C = new Map((cu.results as { ktv_id: string; nhom: string; du_lieu: string }[]).map((x) => [`${x.ktv_id}|${x.nhom}`, JSON.parse(x.du_lieu)])), ds: object[] = [];
  for (const v of C.values()) { if (bo === 2) for (const k of CHI_BO_1) delete v[k]; else { delete v.bo; for (const k of ["b2b_sla", "krf_sla", "b2b_24", "krf_24"]) delete v[k]; } }
  const coCaDH = new Set((ca.results as any[]).filter((x) => low(x.dhkk) === "đhkk").map((x) => x.ktv_id));
  for (const [u, v] of vao) { ds.push({ u, n: "LN", d: { ...C.get(`${u}|LN`), ...ghep(C.get(`${u}|LN`), dv.get(u)?.LN), ...v.LN } }); if (coCaDH.has(u)) ds.push({ u, n: "DH", d: { ...C.get(`${u}|DH`), ...ghep(C.get(`${u}|DH`), dv.get(u)?.DH), dung_hen: v.DH?.dung_hen ?? null } }); }
  const st: D1PreparedStatement[] = [];
  for (let i = 0; i < ds.length; i += 300) st.push(db.prepare(`INSERT INTO kpi_dau_vao (ky, ktv_id, nhom, du_lieu, nguon) SELECT ?1, json_extract(value,'$.u'), json_extract(value,'$.n'), json_extract(value,'$.d'), ?2 FROM json_each(?3) WHERE true
    ON CONFLICT (ky, ktv_id, nhom) DO UPDATE SET du_lieu = excluded.du_lieu, nguon = excluded.nguon`).bind(ky, `Máy tính từ ca ${nowVN().slice(0, 16)}`, JSON.stringify(ds.slice(i, i + 300))));
  if (st.length) await db.batch(st);
  return { trang_thai: "ok", so_nguoi: vao.size };
}
