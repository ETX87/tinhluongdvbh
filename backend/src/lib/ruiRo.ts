/**
 * DIEM RUI RO "TNGS se sua ket qua may" (dot S2). Naive Bayes dem tu tren: chu "Cach xu ly" + "Luu y loi LK" (tu don + cap tu),
 * dich vu / su vu may, co doanh thu LK / DV, KTV, hinh thuc BH.
 * Hoc tu cac ky da ra (nhan = ket qua cuoi khac ket qua may). Ky K dung mo hinh hoc tu ky < K (moi nhat).
 * Kiem thu T10 (hoc ngay 1-15, thu ngay 16-31, 4.603 ca LN CTV/Tram, 493 ca TNGS sua):
 *   ra 22% ca diem cao nhat bat 69% ca can sua · ra 33% bat 83% · ra 43% bat 89%.
 */
export interface CaRuiRo { cach_xu_ly: string | null; luu_y_lk: string | null; phan_loai_may: string | null; su_vu_may: string | null;
  dt_lk: number | null; phi_dv: number | null; ktv_id: string | null; hinh_thuc_bh: string | null }

const low = (v: unknown) => (v == null ? "" : String(v).trim().toLowerCase());
export function dacTrung(c: CaRuiRo): string[] {
  const t = (low(c.cach_xu_ly) + " " + low(c.luu_y_lk)).match(/[\p{L}\p{M}\p{N}_]+/gu) ?? [];
  const f = new Set<string>(t);
  for (let i = 0; i + 1 < t.length; i++) f.add(`${t[i]}_${t[i + 1]}`);
  f.add("BR=" + low(c.phan_loai_may)); f.add("BS=" + low(c.su_vu_may));
  f.add("LK=" + ((c.dt_lk ?? 0) > 0 ? "True" : "False")); f.add("DV=" + ((c.phi_dv ?? 0) > 0 ? "True" : "False"));
  f.add("KTV=" + String(c.ktv_id ?? "")); f.add("U=" + low(c.hinh_thuc_bh));
  return [...f];
}

export interface MoHinh { tong_doi: number; tong_giu: number; dem: Map<string, [number, number]> }
/** Hoc: dem dac trung theo nhan (doi / giu) */
export function hoc(ds: { ca: CaRuiRo; doi: boolean }[]): MoHinh {
  const dem = new Map<string, [number, number]>(); let td = 0, tg = 0;
  for (const x of ds) {
    if (x.doi) td++; else tg++;
    for (const f of dacTrung(x.ca)) { const d = dem.get(f) ?? [0, 0]; d[x.doi ? 0 : 1]++; dem.set(f, d); }
  }
  return { tong_doi: td, tong_giu: tg, dem };
}
/** Diem = log-odds (cang cao cang de bi TNGS sua) */
export function diem(m: MoHinh, c: CaRuiRo): number {
  let s = Math.log((m.tong_doi + 1) / (m.tong_giu + 1));
  for (const f of dacTrung(c)) {
    const [d, g] = m.dem.get(f) ?? [0, 0];
    s += Math.log((d + 1) / (m.tong_doi + 2)) - Math.log((g + 1) / (m.tong_giu + 2));
  }
  return s;
}
