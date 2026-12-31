/**
 * MAY TINH Q3 - nguon dinh nghia DUY NHAT cua cach tach tien + ra bac + ra tien (BRD thiet-ke/tinh-q3-tu-lada.html buoc 3). Ham thuan: khong doc DB, khong co nguong / ty le trong ma.
 * Q3 = Σ (doanh thu tung loai x ty le cua bac) x he so nguon x he so nang suat + thuong moc (ty le moc x tong doanh thu).
 *  - Ty le cua bac dat duoc ap cho TOAN BO doanh thu loai do (khong luy tien). Vung co tach_ngay: xet bac rieng 2 giai doan; thuong moc xet tren ca thang.
 *  - thu_viec (chot 31/12/2026, theo van ban 3TE-207529 PL06): dat nguong -> tinh nhu chinh thuc (bac + moc); giai doan duoi nguong -> ty le thu viec x doanh thu giai doan do. ho_tro: duoi nguong van huong bac 1. loai: khong tinh.
 *  - Moi dong tien lam tron toi dong roi moi cong -> bang "vi sao ra so nay" cong lai dung bang tong.
 */
import { LOAI_DT, type ChinhSachQ3, type LoaiDT, type NguoiQ3 } from "./chinhSachQ3";
import { loaiTheoTen, type LoaiGiaQ3 } from "./giaQ3";
import type { SanPham } from "./lada";

export type TienLoai = Record<LoaiDT, number>;
export interface DonTinh { id_lada: string; ma_ca: string | null; tai_khoan: string; ktv: string | null; tinh: string; ngay_hen: string; nguon_lead: string | null; san_pham: SanPham[]; tong: number; con: number }
export type BangGia = Map<string, { loai: LoaiGiaQ3; gia: number | null }>;
export interface DongTien { loai: LoaiDT; dt: number; ty_le: number; he_so?: number; tien: number }      // tien = lam tron(dt x ty_le x he_so); he_so = he so nguon x nang suat, thu viec = 1
export interface GiaiDoan { tu: number; den: number | null; dt: number; nguong: [number, number, number]; bac: number; ho_tro: boolean; thu_viec: boolean; con_thieu: number | null; dong: DongTien[] }   // bac 0 = duoi nguong; con_thieu = toi bac ke
export interface KqNguoi {
  tai_khoan: string; ktv: string | null; vung: "bac" | "nam"; hang: string; che_do: string; gom: string[]; so_don: number; so_khong_ma: number; so_thieu_gia: number; dt: number; loai: TienLoai;
  giai_doan: GiaiDoan[]; thu_viec: { ty_le: number; tien: number } | null; /* tong phan thu viec, DA nam trong giai_doan */ moc: { tu: number; ty_le: number; tien: number; lv2?: boolean } | null; moc_ke: { tu: number; con_thieu: number } | null; q3: number;
  /** can cu de giai thich (lib/giaiThichQ3.ts); ban chup truoc 31/12/2026 khong co */
  tk?: { tai_khoan: string; so_don: number; dt: number }[]; don_vung?: { bac: number; nam: number };
}
/** Tung buoc tach tien 1 don: mon = ma mang / Korihome; mang_goc = tong theo gia (truoc khi chan boi tong don) */
export interface BuocTach { mon: { ma: string | null; ten: string; loai: LoaiGiaQ3; gia: number | null; sl: number; tien: number }[]; mang_goc: number; goi: string[]; con: number; con_la: LoaiDT; goi_cao_tu: number }
const khong = (): TienLoai => ({ thuong: 0, goi_thuong: 0, goi_cao: 0, mang: 0 });
const cong = (a: TienLoai, b: TienLoai) => { for (const l of LOAI_DT) a[l] += b[l]; };
const vungCua = (cs: ChinhSachQ3, tinh: string) => (cs.vung.bac.tinh.includes(tinh) ? "bac" : cs.vung.nam.tinh.includes(tinh) ? "nam" : null);

/** Tach tien 1 don. Mang RO + Korihome = gia x so luong (khong vuot tong don); don co goi dich vu -> phan con lai la tien goi; khong co goi -> hang thuong.
 *  thieu_gia = ma mang / Korihome chua co gia (tien cua no dang nam o loai con lai) */
export function tachDon(d: Pick<DonTinh, "san_pham" | "tong">, gia: BangGia, goiCaoTu: number): { loai: TienLoai; thieu_gia: string[]; buoc: BuocTach } {
  const ra = khong(), thieu: string[] = [], tong = Math.max(0, d.tong);
  const mon: BuocTach["mon"] = [], goi: string[] = [];
  let mang = 0;
  for (const s of d.san_pham) {
    const g = s.ma ? gia.get(s.ma) : undefined, l = g?.loai ?? loaiTheoTen(s.ma ?? "", s.ten);
    if (l === "goi_dv") goi.push(s.ten);
    else if (l === "mang_ro" || l === "korihome") { const t = g?.gia == null ? 0 : g.gia * s.sl; if (g?.gia == null) thieu.push(s.ma ?? s.ten); mang += t; mon.push({ ma: s.ma, ten: s.ten, loai: l, gia: g?.gia ?? null, sl: s.sl, tien: t }); }
  }
  ra.mang = Math.min(mang, tong);
  const con = tong - ra.mang;
  const conLa: LoaiDT = !goi.length ? "thuong" : con >= goiCaoTu ? "goi_cao" : "goi_thuong";
  ra[conLa] = con;
  return { loai: ra, thieu_gia: tong > 0 ? thieu : [], buoc: { mon, mang_goc: mang, goi, con, con_la: conLa, goi_cao_tu: goiCaoTu } };     // don 0 dong: thieu gia khong anh huong
}
export function trongPhamVi(d: Pick<DonTinh, "con" | "tinh" | "nguon_lead">, cs: ChinhSachQ3) {
  return lyDoNgoai(d, cs) === null;
}
/** Vi sao 1 don khong duoc tinh (null = trong pham vi). Don bi bo o tab Co va tai khoan "loai" xet rieng */
export function lyDoNgoai(d: Pick<DonTinh, "con" | "tinh" | "nguon_lead">, cs: ChinhSachQ3): "mat" | "tinh" | "nguon" | null {
  return !d.con ? "mat" : !vungCua(cs, d.tinh) ? "tinh" : cs.nguon_lead.some((x) => x.trim().toLowerCase() === (d.nguon_lead ?? "").trim().toLowerCase()) ? null : "nguon";
}
export const mucGoiCao = (cs: ChinhSachQ3, tinh: string) => cs.vung[vungCua(cs, tinh) ?? "nam"].goi_cao_tu;

export function tinhQ3(ds: DonTinh[], cs: ChinhSachQ3, nguoi: NguoiQ3[], gia: BangGia): KqNguoi[] {
  const rieng = new Map(nguoi.map((x) => [x.tai_khoan.toLowerCase(), x]));
  const P = new Map<string, { ktv: string | null; gom: Set<string>; don: { tk: string; v: "bac" | "nam"; ngay: number; loai: TienLoai; ma: boolean; thieu: boolean }[] }>();
  for (const d of ds) {
    if (!trongPhamVi(d, cs)) continue;
    const goc = d.tai_khoan.toLowerCase(), r = rieng.get(goc), id = r?.che_do !== "loai" && r?.tinh_cho ? r.tinh_cho.toLowerCase() : goc, v = vungCua(cs, d.tinh)!;   // tai khoan bi loai thi khong chuyen doanh thu di dau
    const p = P.get(id) ?? { ktv: null, gom: new Set<string>(), don: [] }, t = tachDon(d, gia, cs.vung[v].goi_cao_tu);
    P.set(id, p); p.gom.add(goc); if (!p.ktv || goc === id) p.ktv = d.ktv;
    p.don.push({ tk: goc, v, ngay: Number(d.ngay_hen.slice(8, 10)), loai: t.loai, ma: !!d.ma_ca, thieu: t.thieu_gia.length > 0 });
  }
  return [...P].map(([id, p]) => {
    const r = rieng.get(id), hang = r?.hang ?? "LV1", cheDo = r?.che_do ?? "chinh_thuc";
    const bac = p.don.filter((x) => x.v === "bac").length, vung = bac * 2 >= p.don.length ? "bac" : "nam", V = cs.vung[vung];   // vung cua nguoi = noi co nhieu don hon
    const loai = khong(), hai = khong();
    for (const x of p.don) { cong(loai, x.loai); if (V.tach_ngay !== null && x.ngay >= V.tach_ngay) cong(hai, x.loai); }
    const cua = (t: TienLoai) => LOAI_DT.reduce((s, l) => s + t[l], 0), dt = cua(loai);
    const kq: KqNguoi = { tai_khoan: id, ktv: p.ktv, vung, hang, che_do: cheDo, gom: [...p.gom].sort(), so_don: p.don.length, so_khong_ma: p.don.filter((x) => !x.ma).length, so_thieu_gia: p.don.filter((x) => x.thieu).length,
      dt, loai, giai_doan: [], thu_viec: null, moc: null, moc_ke: null, q3: 0,
      tk: [...p.gom].sort().map((u) => { const l = p.don.filter((x) => x.tk === u); return { tai_khoan: u, so_don: l.length, dt: l.reduce((s, x) => s + cua(x.loai), 0) }; }), don_vung: { bac, nam: p.don.length - bac } };
    if (cheDo === "loai") return kq;
    const gd = (tu: number, den: number | null, t: TienLoai, nguong: [number, number, number]) => {
      const n = cua(t), dat = nguong.filter((x) => n >= x).length, hoTro = dat === 0 && cheDo === "ho_tro" && n > 0, thuViec = dat === 0 && cheDo === "thu_viec" && n > 0, bacTinh = hoTro ? 1 : dat;
      kq.giai_doan.push({ tu, den, dt: n, nguong, bac: dat, ho_tro: hoTro, thu_viec: thuViec, con_thieu: dat < 3 ? nguong[dat] - n : null,
        dong: LOAI_DT.filter((l) => t[l] > 0).map((l) => { const ty = thuViec ? cs.thu_viec : bacTinh ? cs.ty_le[l][bacTinh - 1] : 0, hs = thuViec ? 1 : cs.he_so_nguon * cs.he_so_nang_suat; return { loai: l, dt: t[l], ty_le: ty, he_so: hs, tien: Math.round(t[l] * ty * hs) }; }) });
    };
    if (V.tach_ngay === null) gd(1, null, loai, V.nguong);
    else { const mot = khong(); for (const l of LOAI_DT) mot[l] = loai[l] - hai[l]; gd(1, V.tach_ngay - 1, mot, V.nguong); gd(V.tach_ngay, null, hai, V.nguong_2!); }
    const tv = kq.giai_doan.filter((g) => g.thu_viec);
    if (tv.length) kq.thu_viec = { ty_le: cs.thu_viec, tien: tv.reduce((s, g) => s + g.dong.reduce((z, x) => z + x.tien, 0), 0) };
    const m = V.moc.filter((x) => dt >= x.tu).at(-1), ke = V.moc.find((x) => dt < x.tu);
    if (m) { const lv2 = hang !== "LV1" && m.ty_le_lv2 !== null, ty = lv2 ? m.ty_le_lv2! : m.ty_le; kq.moc = { tu: m.tu, ty_le: ty, tien: Math.round(dt * ty), lv2 }; }
    if (ke) kq.moc_ke = { tu: ke.tu, con_thieu: ke.tu - dt };
    kq.q3 = kq.giai_doan.reduce((s, g) => s + g.dong.reduce((z, x) => z + x.tien, 0), 0) + (kq.moc?.tien ?? 0);
    return kq;
  }).sort((a, b) => b.q3 - a.q3 || b.dt - a.dt || a.tai_khoan.localeCompare(b.tai_khoan));
}
