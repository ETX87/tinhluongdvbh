/**
 * Ky luong + moc - nguon dinh nghia DUY NHAT cho backend. Ban sao FE: frontend/src/lib/ky.tsx (doi 1 ben phai doi ben kia).
 *  - Ky 'YYYYMM' = ca hoan thanh trong thang (01 -> cuoi thang, gio VN).
 *  - Moc + han (ngay cua thang N+1) theo phuong an da duyet: du lieu ngay 1, ra cong ca ngay 4, chi CTV/Tram ngay 15.
 */
export function nowVN(): string {
  return new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 19).replace("T", " ");
}
export const homNayVN = () => nowVN().slice(0, 10);

const pad = (n: number) => String(n).padStart(2, "0");
export const kyHopLe = (k: unknown): k is string => typeof k === "string" && /^20\d{2}(0[1-9]|1[0-2])$/.test(k);

export function kyCong(ky: string, d: number): string {
  let y = +ky.slice(0, 4), m = +ky.slice(4) + d;
  while (m > 12) { m -= 12; y++; }
  while (m < 1) { m += 12; y--; }
  return `${y}${pad(m)}`;
}
/** [tu, den] YYYY-MM-DD (tinh ca 2 dau) cua ca thuoc ky */
export function khoangKy(ky: string): [string, string] {
  const y = +ky.slice(0, 4), m = +ky.slice(4);
  const cuoi = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return [`${y}-${pad(m)}-01`, `${y}-${pad(m)}-${pad(cuoi)}`];
}
export const kyCuaNgay = (ngay: string) => ngay.slice(0, 4) + ngay.slice(5, 7);

/** 8 moc cua 1 ky luong CTV / Tram. han = ngay trong thang N+1. */
/** 8 moc ky luong. vai_tro = vai tro (ngoai Admin + Lam luong) duoc danh dau xong moc do (routes/api.ts /ky/:ky/moc/:moc). */
export const MOC: readonly { k: string; l: string; han: number; vai_tro?: readonly string[] }[] = [
  { k: "nhan_du_lieu", l: "Nhận dữ liệu", han: 1 },
  { k: "may_tinh", l: "Máy tính", han: 2 },
  { k: "ra_ngoai_le", l: "Rà ngoại lệ", han: 4, vai_tro: ["Ra cong ca"] },
  { k: "chot_bo_phan", l: "Chốt bộ phận", han: 9 },
  { k: "hcns_kiem", l: "HCNS kiểm", han: 11, vai_tro: ["HCNS"] },
  { k: "trinh_eo", l: "Trình EO", han: 12 },
  { k: "gui_khieu_nai", l: "Gửi · khiếu nại", han: 14 },
  { k: "chi_khoa", l: "Chi · khoá kỳ", han: 15 },
];
/** Ky da khoa = moc "Chi · khoa ky" da xong. Moi thao tac ghi gan ky bi chan o routes/api.ts (chanKyKhoa). */
export const kyKhoa = async (db: D1Database, ky: string) =>
  !!(await db.prepare("SELECT 1 FROM ky_moc WHERE ky = ? AND moc = 'chi_khoa' AND xong_luc IS NOT NULL").bind(ky).first());
export const duocDanhMoc = (vaiTro: string | null | undefined, moc: string) =>
  vaiTro === "Admin" || vaiTro === "Lam luong" || !!MOC.find((m) => m.k === moc)?.vai_tro?.includes(vaiTro ?? "");
export const hanMoc = (ky: string, han: number) => { const n = kyCong(ky, 1); return `${n.slice(0, 4)}-${n.slice(4)}-${pad(han)}`; };
/** Han dang ap dung cua 1 moc: moc Ra ngoai le theo han xac nhan ca (Lam luong lui duoc, ky mo muon thi may tu lui - lib/choXacNhan.ts), moc khac theo hanMoc */
export const hanApDung = (ky: string, m: { k: string; han: number }, hanXacNhan: string | null | undefined) => (m.k === "ra_ngoai_le" && hanXacNhan ? hanXacNhan.slice(0, 10) : hanMoc(ky, m.han));
