/**
 * TAM TINH TRAM + CHENH LECH THANG N-1 (sheet "Bang tong hop cac thang" + "10.Tram tam tinh (value)" file luong CTV / Tram).
 *
 * Ngay 5 trung tam gui tram so TAM TINH thang N de tram xuat hoa don. Den khi chot luong, so CHUAN co the khac tam tinh ->
 * phan chenh (chuan - tam tinh) duoc cong / tru vao so tam tinh thang SAU:
 *   chenh N-1 (truoc VAT) K = chuan N-1 truoc VAT - tam tinh N-1 truoc VAT
 *   chenh VAT L = K x thue suat · chenh sau VAT M = K + L · chenh giam tru N = chuan - tam tinh · chenh thuc linh O = M - N
 *   de nghi thang N: truoc VAT U = K + P · VAT V = L + Q · sau VAT (= gia tri hoa don) W = M + R · giam tru X = N + S · thuc linh Y = O + T
 * Moi tram tach 2 dong LN (loc nuoc) va DH (dieu hoa). Chi "3. Tram".
 *
 * Nguon tam tinh N-1: bang tam_tinh_ky (chot khi len lich mail tam tinh, hoac nap Excel). Nguon chuan N-1: luong_nguoi ky N-1.
 * Ky N-1 khong co trong app -> dung chenh_ky (nap tu Excel).
 */
import { kyCong } from "./ky";

export const SO_TT = ["truoc_vat", "vat", "sau_vat", "giam_tru", "thuc_linh"] as const;
export type BoSo = Record<(typeof SO_TT)[number], number>;
export type LoaiTT = "LN" | "DH";
const so = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : Number(v) || 0);
const rong = (): BoSo => ({ truoc_vat: 0, vat: 0, sau_vat: 0, giam_tru: 0, thuc_linh: 0 });
const coSo = (b: BoSo) => SO_TT.some((k) => Math.abs(b[k]) >= 0.5);

/** 5 so cua 1 nhom lay tu ket qua luong (luong_nguoi.ket_qua, khoa: lib/tinhLuong.ts COT_LUONG) */
export function tuKetQua(kq: Record<string, any>, loai: LoaiTT): BoSo {
  return loai === "LN"
    ? { truoc_vat: so(kq.tong_truoc_thue), vat: so(kq.vat), sau_vat: so(kq.sau_thue), giam_tru: so(kq.tong_giam_tru), thuc_linh: so(kq.thuc_linh) }
    : { truoc_vat: so(kq.dh_truoc_thue), vat: so(kq.dh_vat), sau_vat: so(kq.dh_sau_thue), giam_tru: so(kq.dh_phi_dv), thuc_linh: so(kq.dh_thuc_linh) };
}

/** Chenh = chuan - tam tinh, theo dung cach Excel (VAT chenh = chenh truoc VAT x thue suat, khong lay hieu 2 so VAT) */
export function tinhChenh(chuan: BoSo, tam: BoSo, thueSuat: number): BoSo {
  const K = chuan.truoc_vat - tam.truoc_vat, L = K * thueSuat, M = K + L, N = chuan.giam_tru - tam.giam_tru;
  return { truoc_vat: K, vat: L, sau_vat: M, giam_tru: N, thuc_linh: M - N };
}
/**
 * De nghi = tam tinh N + chenh N-1, cong tung cot (U = K + P, V = L + Q, W = M + R, X = N + S, Y = O + T) - dung cong thuc 69/71 dong T10, 65/66 dong T9
 * cua file lam tay (1 dong le Hang tinh lai VAT = ROUND(U x thue suat)). Chenh VAT L = K x thue suat co the le dong -> lam tron khi hien / gui.
 */
export const deNghi = (tam: BoSo, chenh: BoSo): BoSo => ({ truoc_vat: tam.truoc_vat + chenh.truoc_vat, vat: tam.vat + chenh.vat, sau_vat: tam.sau_vat + chenh.sau_vat,
  giam_tru: tam.giam_tru + chenh.giam_tru, thuc_linh: tam.thuc_linh + chenh.thuc_linh });

export interface DongTamTinh {
  ktv_id: string; loai: LoaiTT; thue_suat: number;
  tam_tinh: BoSo; nguon_tam_tinh: "da_chot_app" | "da_chot_excel" | "chua_chot";   // chua_chot = so hien tai cua app (chua gui tram)
  chenh: BoSo; nguon_chenh: "may" | "excel" | "khong_co";                           // khong_co = ky N-1 chua co tam tinh trong app
  de_nghi: BoSo;   // = tam tinh + chenh (sau_vat = gia tri hoa don, cong tung cot)
}

const khoa = (id: string, l: string) => `${id.toLowerCase()}|${l}`;

/** Bang tam tinh moi tram ky N (ca tram khong co ca thang N nhung con chenh N-1) */
export async function bangTamTinh(db: D1Database, ky: string): Promise<DongTamTinh[]> {
  const truoc = kyCong(ky, -1);
  const [ln, lnTruoc, tt, ttTruoc, ch] = await db.batch([
    db.prepare("SELECT ktv_id, loai, ket_qua FROM luong_nguoi WHERE ky = ?").bind(ky),
    db.prepare("SELECT ktv_id, loai, ket_qua FROM luong_nguoi WHERE ky = ?").bind(truoc),
    db.prepare("SELECT * FROM tam_tinh_ky WHERE ky = ?").bind(ky),
    db.prepare("SELECT * FROM tam_tinh_ky WHERE ky = ?").bind(truoc),
    db.prepare("SELECT * FROM chenh_ky WHERE ky = ?").bind(ky),
  ]);
  const kqN = new Map<string, any>(), kqTruoc = new Map<string, any>(), tramN = new Set<string>(), ten = new Map<string, string>();
  for (const x of ln.results as any[]) { const kq = JSON.parse(x.ket_qua); kqN.set(x.ktv_id.toLowerCase(), kq); ten.set(x.ktv_id.toLowerCase(), x.ktv_id); if (x.loai === "3. Trạm") tramN.add(x.ktv_id.toLowerCase()); }
  const tramTruoc = new Set<string>();
  for (const x of lnTruoc.results as any[]) { kqTruoc.set(x.ktv_id.toLowerCase(), JSON.parse(x.ket_qua)); ten.set(x.ktv_id.toLowerCase(), ten.get(x.ktv_id.toLowerCase()) ?? x.ktv_id); if (x.loai === "3. Trạm") tramTruoc.add(x.ktv_id.toLowerCase()); }
  // ky N-1 da chot tam tinh (co it nhat 1 dong) -> tram co luong chuan N-1 ma khong co trong tam tinh = tam tinh 0, chenh = ca so chuan
  const daChotTruoc = (ttTruoc.results as any[]).length > 0;
  const ttN = new Map<string, any>(), ttT = new Map<string, any>(), chN = new Map<string, any>();
  for (const x of tt.results as any[]) { ttN.set(khoa(x.ktv_id, x.loai), x); ten.set(x.ktv_id.toLowerCase(), ten.get(x.ktv_id.toLowerCase()) ?? x.ktv_id); }
  for (const x of ttTruoc.results as any[]) { ttT.set(khoa(x.ktv_id, x.loai), x); ten.set(x.ktv_id.toLowerCase(), ten.get(x.ktv_id.toLowerCase()) ?? x.ktv_id); }
  for (const x of ch.results as any[]) { chN.set(khoa(x.ktv_id, x.loai), x); ten.set(x.ktv_id.toLowerCase(), ten.get(x.ktv_id.toLowerCase()) ?? x.ktv_id); }

  const ids = new Set<string>([...tramN, ...(daChotTruoc ? tramTruoc : []), ...[...ttN.keys(), ...ttT.keys(), ...chN.keys()].map((k) => k.split("|")[0])]);
  const ra: DongTamTinh[] = [];
  for (const id of ids) {
    for (const loai of ["LN", "DH"] as LoaiTT[]) {
      const k = khoa(id, loai), kq = kqN.get(id), snap = ttN.get(k), snapT = ttT.get(k), nhap = chN.get(k);
      const thueSuat = snap ? so(snap.thue_suat) : kq ? so(kq.vat_ty_le) : snapT ? so(snapT.thue_suat) : 0;
      const tam = snap ? (Object.fromEntries(SO_TT.map((s) => [s, so(snap[s])])) as BoSo) : kq && tramN.has(id) ? tuKetQua(kq, loai) : rong();
      let chenh = rong(), nguonChenh: DongTamTinh["nguon_chenh"] = "khong_co";
      if (nhap) { chenh = Object.fromEntries(SO_TT.map((s) => [s, so(nhap[s])])) as BoSo; nguonChenh = "excel"; }
      else if (snapT || (daChotTruoc && tramTruoc.has(id))) {
        const tamT = snapT ? (Object.fromEntries(SO_TT.map((s) => [s, so(snapT[s])])) as BoSo) : rong();
        const kqT = kqTruoc.get(id);
        chenh = tinhChenh(kqT ? tuKetQua(kqT, loai) : rong(), tamT, snapT ? so(snapT.thue_suat) : so(kqT?.vat_ty_le)); nguonChenh = "may";
      }
      if (!coSo(tam) && !coSo(chenh)) continue;
      ra.push({ ktv_id: ten.get(id) ?? id, loai, thue_suat: thueSuat, tam_tinh: tam,
        nguon_tam_tinh: snap ? (snap.nguon === "excel" ? "da_chot_excel" : "da_chot_app") : "chua_chot", chenh, nguon_chenh: nguonChenh, de_nghi: deNghi(tam, chenh) });
    }
  }
  return ra.sort((a, b) => a.ktv_id.localeCompare(b.ktv_id) || a.loai.localeCompare(b.loai));
}

/** Chot so tam tinh (khi len lich mail tam tinh) cho danh sach tram: ghi de so cu, nguon 'app' */
export function lenhChotTamTinh(db: D1Database, ky: string, dong: DongTamTinh[], boi: string, luc: string): D1PreparedStatement[] {
  return dong.map((d) =>
    db.prepare(`INSERT INTO tam_tinh_ky (ky, ktv_id, loai, thue_suat, truoc_vat, vat, sau_vat, giam_tru, thuc_linh, nguon, chot_luc, chot_boi)
      VALUES (?,?,?,?,?,?,?,?,?, 'app', ?, ?) ON CONFLICT (ky, ktv_id, loai) DO UPDATE SET thue_suat = excluded.thue_suat, truoc_vat = excluded.truoc_vat,
      vat = excluded.vat, sau_vat = excluded.sau_vat, giam_tru = excluded.giam_tru, thuc_linh = excluded.thuc_linh, nguon = 'app', chot_luc = excluded.chot_luc, chot_boi = excluded.chot_boi`)
      .bind(ky, d.ktv_id, d.loai, d.thue_suat, d.tam_tinh.truoc_vat, d.tam_tinh.vat, d.tam_tinh.sau_vat, d.tam_tinh.giam_tru, d.tam_tinh.thuc_linh, luc, boi));
}
