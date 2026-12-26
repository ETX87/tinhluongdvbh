/**
 * CO CANH BAO Q3 - nguon dinh nghia DUY NHAT cua loai co, co nao chan duyet, cach xu ly (BRD buoc 4). Ham thuan.
 * Thu tu: apXuLy (sua tien / bo don theo quyet dinh) -> tinhQ3 -> taoCo.
 *  chan duyet: thieu_gia (khi nguoi dat bac hoac sat nguong) · lech_dvbh · sat_nguong · tk_la (khi co tien; chi don 0d thi khong chan)
 *  khong chan: khong_ma · khong_thay_ca · chua_kiem
 *  thieu_gia dong khi them gia o Bang gia Q3; tk_la dong khi gan / loai / xac nhan o danh sach nguoi xu ly rieng -> khong co dong trong q3_co_xu_ly.
 */
import type { ChinhSachQ3, NguoiQ3 } from "./chinhSachQ3";
import { trongPhamVi, type DonTinh, type KqNguoi } from "./tinhQ3";

export const CACH_CO: Record<string, string[]> = { lech_dvbh: ["lada", "dvbh"], sat_nguong: ["xac_nhan"], khong_ma: ["tinh", "bo"], khong_thay_ca: ["xac_nhan"] };
export interface XuLy { loai: string; khoa: string; cach: string; van_tay: string; ly_do: string; boi: string; luc: string }
export interface Co { loai: string; khoa: string; chan: boolean; nguoi: string[]; so_don: number; tien: number; noi_dung: string; van_tay: string; xu_ly: Omit<XuLy, "loai" | "khoa" | "van_tay"> | null; het_hieu_luc: boolean; du_lieu?: Record<string, number> }
/** don + ket qua so DVBH (routes/q3Don.ts donQ3) */
export interface DonKiem extends DonTinh { tong_dvbh: number | null; kiem: string }
export type DonApDung = DonKiem & { tong_lada: number; bo: boolean };

const tien = (n: number) => Math.round(n).toLocaleString("vi-VN");
const cong = <T>(ds: T[], f: (x: T) => number) => ds.reduce((s, x) => s + f(x), 0);
const nhom = <T>(ds: T[], f: (x: T) => string) => { const m = new Map<string, T[]>(); for (const x of ds) { const k = f(x); (m.get(k) ?? m.set(k, []).get(k)!).push(x); } return m; };
const vtLech = (ds: DonKiem[]) => `${cong(ds, (x) => x.tong)}|${ds[0].tong_dvbh}`;
const theoCa = (ds: DonKiem[]) => nhom(ds.filter((x) => x.con && x.ma_ca), (x) => x.ma_ca!);

/** Ap quyet dinh cua nguoi: chon tien DVBH -> phan chenh dat vao don lon nhat cua ca; bo don khong ma ca -> khong tinh */
export function apXuLy(rows: DonKiem[], xl: XuLy[]): DonApDung[] {
  const bo = new Set(xl.filter((x) => x.loai === "khong_ma" && x.cach === "bo").map((x) => x.khoa)), dvbh = new Map(xl.filter((x) => x.loai === "lech_dvbh" && x.cach === "dvbh").map((x) => [x.khoa, x.van_tay])), moi = new Map<string, number>();
  if (dvbh.size) for (const [ca, ds] of theoCa(rows)) {
    if (ds[0].kiem !== "lech" || dvbh.get(ca) !== vtLech(ds)) continue;
    let chenh = ds[0].tong_dvbh! - cong(ds, (x) => x.tong);
    for (const x of [...ds].sort((a, b) => b.tong - a.tong)) { const t = Math.max(0, x.tong + chenh); chenh -= t - x.tong; moi.set(x.id_lada, t); }
  }
  return rows.map((x) => ({ ...x, tong_lada: x.tong, tong: moi.get(x.id_lada) ?? x.tong, bo: !!x.con && !x.ma_ca && bo.has(x.tai_khoan) }));
}
export const donTinh = (ds: DonApDung[]): DonTinh[] => ds.filter((x) => !x.bo);

export function taoCo(goc: DonKiem[], cs: ChinhSachQ3, rieng: NguoiQ3[], kq: KqNguoi[], thieuGia: Map<string, string[]>, coNguoi: Set<string>, xl: XuLy[]): Co[] {
  const R = new Map(rieng.map((x) => [x.tai_khoan.toLowerCase(), x])), XL = new Map(xl.map((x) => [`${x.loai}|${x.khoa}`, x])), ve = (tk: string) => R.get(tk)?.tinh_cho?.toLowerCase() ?? tk, ra: Co[] = [];
  const ds = goc.filter((x) => trongPhamVi(x, cs) && R.get(x.tai_khoan)?.che_do !== "loai" && R.get(ve(x.tai_khoan))?.che_do !== "loai");
  const them = (c: Omit<Co, "xu_ly" | "het_hieu_luc">) => { const x = XL.get(`${c.loai}|${c.khoa}`), con = !!x && x.van_tay === c.van_tay; ra.push({ ...c, xu_ly: con ? { cach: x.cach, ly_do: x.ly_do, boi: x.boi, luc: x.luc } : null, het_hieu_luc: !!x && !con }); };
  const ng = (l: DonKiem[]) => [...new Set(l.map((x) => ve(x.tai_khoan)))].sort();

  // sat nguong: |doanh thu - nguong| <= ty le x nguong, moi bac cua moi giai doan + moc thuong
  const s = cs.canh_bao.sat_nguong, sat = new Set<string>();
  for (const k of kq) {
    if (!k.giai_doan.length) continue;
    const y: string[] = [], xet = (n: number, dt: number, t: string) => { if (dt > 0 && Math.abs(dt - n) <= n * s) y.push(dt >= n ? `vừa qua ${t} ${tien(dt - n)}đ` : `thiếu ${tien(n - dt)}đ tới ${t}`); };
    for (const g of k.giai_doan) g.nguong.forEach((n, i) => xet(n, g.dt, `bậc ${i + 1}${k.giai_doan.length > 1 ? (g.den ? ` (ngày ${g.tu}–${g.den})` : ` (từ ngày ${g.tu})`) : ""}`));
    for (const m of cs.vung[k.vung].moc) xet(m.tu, k.dt, `mốc thưởng ${tien(m.tu)}đ`);
    if (y.length) { sat.add(k.tai_khoan); them({ loai: "sat_nguong", khoa: k.tai_khoan, chan: true, nguoi: [k.tai_khoan], so_don: k.so_don, tien: k.dt, noi_dung: y.join(" · "), van_tay: `${k.giai_doan.map((g) => `${g.dt}/${g.nguong.join(",")}`).join("|")}|${k.q3}` }); }
  }
  // ma mang / Korihome chua co gia
  const dat = new Set(kq.filter((x) => x.q3 > 0).map((x) => x.tai_khoan)), M = new Map<string, DonKiem[]>();
  for (const x of ds) for (const m of new Set(thieuGia.get(x.id_lada) ?? [])) (M.get(m) ?? M.set(m, []).get(m)!).push(x);
  for (const [m, l] of M) { const n = ng(l), c = n.some((u) => dat.has(u) || sat.has(u)), ten = l[0].san_pham.find((z) => (z.ma ?? z.ten) === m)?.ten ?? ""; them({ loai: "thieu_gia", khoa: m, chan: c, nguoi: n, so_don: l.length, tien: cong(l, (x) => x.tong), noi_dung: `${ten || m} chưa có giá, đang tính như hàng thường / gói`, van_tay: "" }); }
  // tien Lada khac DVBH
  const trong = new Set(ds.map((x) => x.id_lada));
  for (const [ca, l] of theoCa(goc)) {
    if (!l.some((x) => trong.has(x.id_lada))) continue;
    const L = cong(l, (x) => x.tong);
    if (l[0].kiem === "lech") them({ loai: "lech_dvbh", khoa: ca, chan: true, nguoi: ng(l), so_don: l.length, tien: L - l[0].tong_dvbh!, noi_dung: `Lada ${tien(L)}đ · DVBH ${tien(l[0].tong_dvbh!)}đ`, van_tay: vtLech(l), du_lieu: { lada: L, dvbh: l[0].tong_dvbh! } });
    else if (l[0].kiem === "khong_thay") them({ loai: "khong_thay_ca", khoa: ca, chan: false, nguoi: ng(l), so_don: l.length, tien: L, noi_dung: "Có mã ca nhưng app không có ca này", van_tay: String(L) });
  }
  // tai khoan khong noi duoc nguoi: khong co trong nhan su, cung chua khai o danh sach nguoi xu ly rieng
  const boMa = new Set(xl.filter((x) => x.loai === "khong_ma" && x.cach === "bo").map((x) => x.khoa));
  for (const [tk, l] of nhom(ds.filter((x) => x.ma_ca || !boMa.has(x.tai_khoan)), (x) => x.tai_khoan)) {
    const nhan = ve(tk), biet = (u: string) => coNguoi.has(u) || R.has(u);
    if (nhan === tk ? biet(tk) : biet(nhan)) continue;                  // gan nham ten nguoi nhan (go sai) cung bat co
    them({ loai: "tk_la", khoa: tk, chan: l.some((x) => x.tong > 0), nguoi: [nhan], so_don: l.length, tien: cong(l, (x) => x.tong), noi_dung: nhan === tk ? l[0].ktv ?? tk : `Đang gán cho "${nhan}" nhưng không có người này`, van_tay: "" });
  }
  // don khong co ma ca, gom theo tai khoan. Quyet dinh ap cho ca ky, don moi cung theo (khong het hieu luc theo so don)
  for (const [tk, l] of nhom(ds.filter((x) => !x.ma_ca), (x) => x.tai_khoan)) them({ loai: "khong_ma", khoa: tk, chan: false, nguoi: ng(l), so_don: l.length, tien: cong(l, (x) => x.tong), noi_dung: `${l.length.toLocaleString("vi-VN")} đơn không có mã ca`, van_tay: "" });
  const chua = ds.filter((x) => x.kiem === "chua_co");
  if (chua.length) them({ loai: "chua_kiem", khoa: "*", chan: false, nguoi: [], so_don: chua.length, tien: cong(chua, (x) => x.tong), noi_dung: "App chưa có ca DVBH của kỳ này nên chưa so được tiền", van_tay: "" });
  return ra.sort((a, b) => Number(!!a.xu_ly) - Number(!!b.xu_ly) || Number(b.chan) - Number(a.chan) || a.loai.localeCompare(b.loai) || Math.abs(b.tien) - Math.abs(a.tien));
}
