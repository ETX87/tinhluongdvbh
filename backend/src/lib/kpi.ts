/**
 * KPI CTV / TRAM - nguon dinh nghia DUY NHAT (dot S1). Chep cong thuc file "1. Cham cong, KPI, SLA, the ... T10":
 *   - LN: sheet "10.KPI CTV, Tram" (9 chi tieu, KPI tong = tong diem / tong trong so cua cac chi tieu CO du lieu)
 *   - DH: sheet "10.KPI DHKK" (6 ty le; < 10 ca DH -> 100%, < 70% -> 70%)
 * Da doi chieu T10: KPI LN 135/135 nguoi khop voi file cham cong va voi KPI dung trong file luong chot.
 * Dau vao (chi tieu / thuc dat tung muc) hien nap tu file cham cong; dot sau tinh tu du lieu DVBH (SLA, 24h, lap, hen lich...).
 */
export interface KpiLnVao {
  hai_long_ct?: unknown; hai_long?: unknown; dung_han_ct?: unknown; dung_han?: unknown; xl24_ct?: unknown; xl24?: unknown;
  lap_ct?: unknown; lap?: unknown; dt_ct?: unknown; dt?: unknown; rtat_ct?: unknown; rtat?: unknown;
  bai_test_ct?: unknown; bai_test?: unknown; dao_tao_ct?: unknown; dao_tao?: unknown; hen_lich_ct?: unknown; hen_lich?: unknown;
  ghi_chu?: unknown; so_ca?: unknown;
  bo?: unknown; b2b_sla?: unknown; krf_sla?: unknown; b2b_24?: unknown; krf_24?: unknown;      // bo 2 (tu T11/2026)
}
export interface KpiDhVao { hai_long?: unknown; dap_ung?: unknown; sla_4_ngay?: unknown; dung_hen?: unknown; hai_long_2?: unknown; lap?: unknown }
export interface HangSoKpi {
  ln_trong_so: Record<string, number>; ln_lap_dat: number; ln_lap_nguong_nhieu_ca: number; ln_lap_nguong_it_ca: number; ln_lap_so_ca: number;
  ln_bai_test_so_ca: number; ln_bai_test_min: number; ln_it_ca: number; ln_ghi_chu_100: string;
  dh_trong_so: Record<string, number>; dh_it_ca: number; dh_san: number;
  /** Quy dinh KPI CTV / Tram ap tu 01/11/2026: ky >= bo2_tu_ky dung bo2 (ct = chi tieu giao, w = trong so). Ky truoc giu bo cu */
  bo2_tu_ky: string; bo2: Record<string, { ct: number; w: number }>;
}
export const HANG_SO_KPI_MAC_DINH: HangSoKpi = {
  ln_trong_so: { hai_long: 0.1, dung_han: 0.15, xl24: 0.15, lap: 0.1, dt: 0.2, rtat: 0.1, bai_test: 0.05, dao_tao: 0.05, hen_lich: 0.1 },
  ln_lap_dat: 0.01, ln_lap_nguong_nhieu_ca: 0.02, ln_lap_nguong_it_ca: 0.03, ln_lap_so_ca: 50,
  ln_bai_test_so_ca: 50, ln_bai_test_min: 0.75, ln_it_ca: 5, ln_ghi_chu_100: "Chủ yếu làm ĐMX",
  bo2_tu_ky: "202611",
  bo2: { hai_long: { ct: 0.99, w: 0.1 }, b2b_sla: { ct: 0.71, w: 0.1 }, krf_sla: { ct: 0.8, w: 0.15 }, b2b_24: { ct: 0.57, w: 0.05 }, krf_24: { ct: 0.7, w: 0.15 }, bai_test: { ct: 0.8, w: 0.05 }, dt: { ct: 1, w: 0.2 }, hen_lich: { ct: 0.9, w: 0.1 }, lap: { ct: 0.01, w: 0.1 } },
  dh_trong_so: { hai_long: 0.1, dap_ung: 0.3, sla_4_ngay: 0.1, dung_hen: 0.25, hai_long_2: 0.1, lap: 0.15 }, dh_it_ca: 10, dh_san: 0.7,
};
export const TEN_CHI_TIEU_LN: Record<string, string> = {
  hai_long: "Hài lòng KH", dung_han: "Đúng hạn", xl24: "Xử lý trong 24h", lap: "Lỗi lặp", dt: "Doanh thu linh kiện", rtat: "RTAT (giờ xử lý)",
  bai_test: "Bài test", dao_tao: "Tham gia đào tạo", hen_lich: "Hẹn lịch",
  b2b_sla: "B2B đúng cam kết", krf_sla: "KRF đúng cam kết", b2b_24: "B2B trong 24h", krf_24: "KRF trong 24h",
};
export const boKpi = (ky: string, h: HangSoKpi): 1 | 2 => (ky >= h.bo2_tu_ky ? 2 : 1);
/** Cot chi tieu loc nuoc cua ky, cho man KPI. may = may tinh tu ca; kieu hien: ty le / ty le 2 so le / tien / gio */
export interface CotLn { k: string; l: string; w: number; may: boolean; kieu: "pt" | "pt2" | "tien" | "gio" }
export function cotLn(bo: 1 | 2, h: HangSoKpi): CotLn[] {
  const M = ["dung_han", "xl24", "dt", "rtat", "b2b_sla", "krf_sla", "b2b_24", "krf_24"], K: Record<string, CotLn["kieu"]> = { lap: "pt2", dt: "tien", rtat: "gio" };
  return Object.entries(bo === 2 ? Object.fromEntries(Object.entries(h.bo2).map(([k, v]) => [k, v.w])) : h.ln_trong_so).map(([k, w]) => ({ k, w: Math.round(w * 1000) / 10, may: M.includes(k), kieu: K[k] ?? "pt",
    l: bo === 2 && k === "bai_test" ? "Đào tạo (điểm bài test)" : k === "lap" ? "Lỗi lặp (càng thấp càng tốt)" : TEN_CHI_TIEU_LN[k] }));
}

const laSo = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const tyLe = (thuc: unknown, ct: unknown) => (laSo(thuc) && laSo(ct) ? Math.min(1, thuc / ct) : null);

/** KPI loc nuoc. Tra ve tong + % dat tung chi tieu (null = khong co du lieu -> bo khoi mau so). */
export function kpiLN(x: KpiLnVao, h: HangSoKpi) {
  if (x.bo === 2) return kpiLN2(x, h);
  const soCa = laSo(x.so_ca) ? x.so_ca : 0;
  const d: Record<string, number | null> = {};
  d.hai_long = tyLe(x.hai_long, x.hai_long_ct);
  d.dung_han = tyLe(x.dung_han, x.dung_han_ct);
  d.xl24 = tyLe(x.xl24, x.xl24_ct);
  const nguong = soCa >= h.ln_lap_so_ca ? h.ln_lap_nguong_nhieu_ca : h.ln_lap_nguong_it_ca;
  d.lap = laSo(x.lap) ? (x.lap <= h.ln_lap_dat ? 1 : x.lap > nguong ? 0 : (nguong - x.lap) / (nguong - (laSo(x.lap_ct) ? x.lap_ct : h.ln_lap_dat))) : null;
  d.dt = !laSo(x.dt_ct) || x.dt_ct === 0 ? null : laSo(x.dt) ? Math.min(1, x.dt / x.dt_ct) : null;
  d.rtat = laSo(x.rtat) && laSo(x.rtat_ct) ? (x.rtat / x.rtat_ct < 1 ? 1 : x.rtat_ct / x.rtat) : null;
  // CHUA NHAP (null) khac KHONG THI ("Không có bài test" / 0): chua nhap thi bo khoi mau so, khong cham 0
  // bai test: >= 50 ca: co bai thi lay diem, khong co bai = 0; < 50 ca: chi tinh khi diem >= 75% (Excel: chu > so -> "Khong co bai test" bi bo qua)
  const bt = x.bai_test;
  const coBai = bt != null && !(typeof bt === "string" && bt.trim().toLowerCase() === "không có bài test");
  const av = bt == null || bt === "" ? null : soCa >= h.ln_bai_test_so_ca ? (coBai ? bt : 0) : (laSo(bt) && bt >= h.ln_bai_test_min ? bt : null);
  d.bai_test = laSo(av) && laSo(x.bai_test_ct) ? Math.min(1, av / x.bai_test_ct) : null;
  d.dao_tao = typeof x.dao_tao === "string" && x.dao_tao.trim().toLowerCase() === "không xét" ? null : tyLe(x.dao_tao, x.dao_tao_ct);
  d.hen_lich = tyLe(laSo(x.hen_lich) ? Math.max(0, x.hen_lich) : x.hen_lich, x.hen_lich_ct);
  let tong: number;
  if (String(x.ghi_chu ?? "") === h.ln_ghi_chu_100 || soCa < h.ln_it_ca) tong = 1;
  else {
    let ts = 0, diem = 0;
    for (const [k, w] of Object.entries(h.ln_trong_so)) if (d[k] != null) { ts += w; diem += d[k]! * w; }
    tong = ts ? diem / ts : 1;
  }
  return { tong, chi_tieu: d };
}

/** Bo KPI tu T11/2026. Doi chieu sheet "11.KPI CTV, Tram": 141/141 nguoi khop. Dao tao = diem bai test: >= 50 ca lay diem (khong thi = 0), < 50 ca chi tinh khi dat chi tieu; CHUA NHAP thi bo qua */
function kpiLN2(x: KpiLnVao, h: HangSoKpi) {
  const soCa = laSo(x.so_ca) ? x.so_ca : 0, d: Record<string, number | null> = {}, v = x as Record<string, unknown>;
  for (const k of ["hai_long", "b2b_sla", "krf_sla", "b2b_24", "krf_24", "hen_lich"]) d[k] = laSo(v[k]) ? Math.min(1, Math.max(0, v[k] as number) / h.bo2[k].ct) : null;
  const ng = soCa >= h.ln_lap_so_ca ? h.ln_lap_nguong_nhieu_ca : h.ln_lap_nguong_it_ca, dat = h.bo2.lap.ct;
  d.lap = laSo(x.lap) ? (x.lap <= dat ? 1 : x.lap > ng ? 0 : (ng - x.lap) / (ng - dat)) : null;
  d.dt = !laSo(x.dt_ct) || x.dt_ct === 0 ? null : laSo(x.dt) ? Math.min(1, x.dt / x.dt_ct) : null;
  const bt = typeof x.bai_test === "string" && x.bai_test.trim().toLowerCase() === "không có bài test" ? 0 : x.bai_test, ct = h.bo2.bai_test.ct;
  d.bai_test = !laSo(bt) ? null : soCa >= h.ln_bai_test_so_ca || bt >= ct ? Math.min(1, bt / ct) : null;
  let ts = 0, diem = 0;
  for (const [k, { w }] of Object.entries(h.bo2)) if (d[k] != null) { ts += w; diem += d[k]! * w; }
  return { tong: String(x.ghi_chu ?? "") === h.ln_ghi_chu_100 || soCa < h.ln_it_ca || !ts ? 1 : diem / ts, chi_tieu: d };
}

/** KPI dieu hoa (KPI duoc dieu chinh). soCaDH = so ca DH khong trung / lap cua nguoi trong ky. */
export function kpiDH(x: KpiDhVao, soCaDH: number, h: HangSoKpi) {
  let ts = 0, diem = 0;
  const d: Record<string, number | null> = {};
  for (const [k, w] of Object.entries(h.dh_trong_so)) { const v = (x as any)[k]; d[k] = laSo(v) ? v : null; if (laSo(v)) { ts += w; diem += v * w; } }
  const goc = ts ? diem / ts : NaN;   // Excel #DIV/0! khi khong co chi tieu nao
  const tong = soCaDH < h.dh_it_ca ? 1 : !Number.isFinite(goc) ? null : goc < h.dh_san ? h.dh_san : goc;
  return { tong, goc: Number.isFinite(goc) ? goc : null, chi_tieu: d };
}
