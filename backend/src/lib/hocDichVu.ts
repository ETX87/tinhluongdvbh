/**
 * MAY HOC loai dich vu + su vu cap 1 cua ca loc nuoc CTV / Tram. Hoi quy logistic nhieu lop, tu viet (khong them thu vien).
 * Hoc tu ca da co ket qua CUOI (file da chot hoac nguoi da ra), KHONG hoc tu ca may tu chot. Ket qua quy tac (lib/deXuat.ts) la 1 dac trung dau vao.
 * Ky K chi dung mo hinh hoc tu ky < K -> ky da chot khong bao gio doi theo.
 */
export interface CaHoc {
  phan_loai_may: string | null; su_vu_may: string | null; luu_y_lk: string | null; loai_yeu_cau: string | null; nhom_yeu_cau: string | null; hinh_thuc_bh: string | null; san_pham: string | null;
  ve_karofi: string | null; do_uu_tien: string | null; ly_do_qua_han: string | null; cach_xu_ly: string | null; dt_lk: number | null; phi_dv: number | null; ktv_id: string | null;
}
export interface NhanDv { dv: string; sv: string }
export interface MoHinhDv { lop: NhanDv[]; tu: string[]; w: number[] }      // w: tu.length x lop.length
const low = (v: unknown) => (v == null ? "" : String(v).normalize("NFC").toLowerCase().split(/\s+/).filter(Boolean).join(" "));
const chu = (s: string) => s.match(/[\p{L}\p{M}\p{N}_]+/gu) ?? [];

export function dacTrungDv(c: CaHoc): string[] {
  const may = `${low(c.phan_loai_may)}|${low(c.su_vu_may)}`, lk = c.dt_lk ?? 0, dv = c.phi_dv ?? 0, xl = low(c.cach_xu_ly), t = chu(xl).slice(0, 60);
  const f = new Set<string>([`may=${may}`, `lk=${lk > 0}`, `pd=${Math.min(Math.floor(dv / 50_000), 12)}`, `lkpd=${lk > 0}${dv > 0}`, `lk2=${Math.min(Math.floor(lk / 100_000), 20)}`, `c0=${!xl}`, `u=${low(c.ktv_id)}`,
    `mayl=${may}${low(c.luu_y_lk)}`, `pdht=${dv > 0}${low(c.hinh_thuc_bh)}`]);
  for (const k of ["luu_y_lk", "loai_yeu_cau", "nhom_yeu_cau", "hinh_thuc_bh", "san_pham", "ve_karofi", "do_uu_tien", "ly_do_qua_han"] as const) f.add(`${k}=${low(c[k])}`);
  t.forEach((x, i) => { f.add(`w=${x}`); if (i) f.add(`b=${t[i - 1]}_${x}`); });
  for (const x of chu(low(c.luu_y_lk)).slice(0, 40)) f.add(`l=${x}`);
  return [...f];
}

/** Hoc (ket qua luon nhu nhau voi cung du lieu). ~9.000 ca / thang */
export function hocDv(ds: { ca: CaHoc; nhan: NhanDv }[], vong = 60, buoc = 0.5, phat = 2e-5): MoHinhDv {
  const lop: NhanDv[] = [], iLop = new Map<string, number>();
  const y = ds.map(({ nhan }) => { const k = `${low(nhan.dv)}|${low(nhan.sv)}`; if (!iLop.has(k)) { iLop.set(k, lop.length); lop.push(nhan); } return iLop.get(k)!; });
  const F = ds.map((x) => dacTrungDv(x.ca)), dem = new Map<string, number>();
  for (const f of F) for (const x of f) dem.set(x, (dem.get(x) ?? 0) + 1);
  const tu = [...dem].filter(([, n]) => n >= 3).map(([x]) => x), iTu = new Map(tu.map((x, i) => [x, i]));
  const X = F.map((f) => Int32Array.from(f.map((x) => iTu.get(x) ?? -1).filter((i) => i >= 0)));
  const K = lop.length, W = new Float64Array(tu.length * K), G = new Float64Array(tu.length * K).fill(1e-8), g = new Float64Array(tu.length * K), p = new Float64Array(K);
  for (let e = 0; e < vong; e++) {
    g.fill(0);
    for (let n = 0; n < X.length; n++) {
      const x = X[n], s = 1 / Math.sqrt(Math.max(x.length, 1));
      xacSuat(W, x, s, p);
      p[y[n]] -= 1;
      for (let i = 0; i < x.length; i++) for (let k = 0, a = x[i] * K; k < K; k++) g[a + k] += p[k] * s;
    }
    for (let i = 0; i < W.length; i++) { const d = g[i] + phat * X.length * W[i]; G[i] += d * d; W[i] -= (buoc * d) / Math.sqrt(G[i]); }
  }
  return { lop, tu, w: Array.from(W, (v) => Math.round(v * 1000) / 1000) };
}
function xacSuat(W: ArrayLike<number>, x: ArrayLike<number>, s: number, p: Float64Array) {
  const K = p.length; p.fill(0);
  for (let i = 0; i < x.length; i++) for (let k = 0, a = x[i] * K; k < K; k++) p[k] += W[a + k] * s;
  let m = -Infinity, t = 0;
  for (const v of p) if (v > m) m = v;
  for (let k = 0; k < K; k++) t += p[k] = Math.exp(p[k] - m);
  for (let k = 0; k < K; k++) p[k] /= t;
}
/** Bo doan dung cho ca ky */
export function boDoanDv(m: MoHinhDv): (c: CaHoc) => NhanDv & { tin_cay: number } {
  const iTu = new Map(m.tu.map((x, i) => [x, i])), p = new Float64Array(m.lop.length);
  return (c) => {
    const x = dacTrungDv(c).map((f) => iTu.get(f) ?? -1).filter((i) => i >= 0);
    xacSuat(m.w, x, 1 / Math.sqrt(Math.max(x.length, 1)), p);
    let k = 0;
    for (let i = 1; i < p.length; i++) if (p[i] > p[k]) k = i;
    return { ...m.lop[k], tin_cay: Math.round(p[k] * 10_000) / 10_000 };
  };
}
