/**
 * CHINH SACH Q3 - nguon dinh nghia DUY NHAT cua cau truc chinh sach (migration 0012, BRD thiet-ke/tinh-q3-tu-lada.html).
 * KHONG viet nguong / ty le thuong vao day: kho cong khai, so chi nam trong DB. Tien = dong; ty le = so thap phan (0.01 = 1%).
 */
export interface Moc { tu: number; ty_le: number; ty_le_lv2: number | null }        // thuong moc: dat >= tu -> ty le x tong doanh thu; lv2 = hang LV2 / LV3
export interface VungQ3 {
  ten: string; tinh: string[];
  nguong: [number, number, number];                    // doanh thu toi thieu cua bac 1 / 2 / 3
  tach_ngay: number | null;                            // tu ngay nay xet bac rieng (giai doan 2); null = khong tach
  nguong_2: [number, number, number] | null;           // nguong giai doan 2
  goi_cao_tu: number;                                  // goi dich vu tu muc nay = "goi gia tri cao"
  moc: Moc[];
}
export const LOAI_DT = ["thuong", "goi_thuong", "goi_cao", "mang"] as const;           // mang = mang RO + loi Korihome
export type LoaiDT = (typeof LOAI_DT)[number];
export interface ChinhSachQ3 {
  vung: Record<"bac" | "nam", VungQ3>;
  ty_le: Record<LoaiDT, [number, number, number]>;     // theo bac 1 / 2 / 3, ap cho TOAN BO doanh thu loai do
  he_so_nguon: number; he_so_nang_suat: number;
  thu_viec: number;                                    // thu viec: ty le tren doanh thu giai doan CHUA dat nguong; dat thi tinh nhu chinh thuc
  nguon_lead: string[];                                // nguon lead tren Lada duoc tinh
  canh_bao: { sat_nguong: number; don_giam: number };
}
/** Tinh duoc ap Q3 - chu he thong chot 25/12/2026 */
export const TINH_Q3 = ["Hà Nội", "Hồ Chí Minh", "Bình Dương", "Đồng Nai"];

const so = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
/** Kiem du lieu nguoi gui; tra danh sach loi (rong = dung). Chan gia tri vo ly de khong ghi nham vao tinh tien. */
export function kiemChinhSach(d: any): string[] {
  const loi: string[] = [], T = 1e9;
  const tien = (v: unknown, t: string) => { if (!so(v) || v < 0 || v > T) loi.push(`${t}: cần số tiền từ 0 đến 1 tỷ`); };
  const tl = (v: unknown, t: string, max = 0.5) => { if (!so(v) || v < 0 || v > max) loi.push(`${t}: cần tỷ lệ từ 0 đến ${max * 100}%`); };
  const tang = (a: unknown, t: string) => {
    if (!Array.isArray(a) || a.length !== 3) return void loi.push(`${t}: cần đủ 3 bậc`);
    a.forEach((v, i) => tien(v, `${t} bậc ${i + 1}`));
    if (a.every(so) && !(a[0] < a[1] && a[1] < a[2])) loi.push(`${t}: bậc sau phải cao hơn bậc trước`);
  };
  if (!d || typeof d !== "object" || !d.vung || !d.ty_le || !d.canh_bao) return ["Thiếu phần chính sách (vùng / tỷ lệ / cảnh báo)"];
  const daCo = new Set<string>();
  for (const k of ["bac", "nam"] as const) {
    const v = d.vung[k], t = k === "bac" ? "Miền Bắc" : "Miền Nam";
    if (!v || typeof v !== "object") { loi.push(`${t}: thiếu`); continue; }
    if (typeof v.ten !== "string" || !v.ten.trim()) loi.push(`${t}: thiếu tên vùng`);
    if (!Array.isArray(v.tinh) || !v.tinh.length) loi.push(`${t}: cần ít nhất 1 tỉnh`);
    else for (const x of v.tinh) { if (!TINH_Q3.includes(x)) loi.push(`${t}: "${x}" không thuộc 4 tỉnh áp Q3`); else if (daCo.has(x)) loi.push(`${x} nằm ở cả 2 vùng`); daCo.add(x); }
    tang(v.nguong, `${t} · ngưỡng`);
    if (v.tach_ngay !== null && (!Number.isInteger(v.tach_ngay) || v.tach_ngay < 2 || v.tach_ngay > 28)) loi.push(`${t}: ngày tách từ 2 đến 28`);
    if (v.tach_ngay !== null) tang(v.nguong_2, `${t} · ngưỡng giai đoạn 2`);
    tien(v.goi_cao_tu, `${t} · mức gói giá trị cao`);
    if (!Array.isArray(v.moc) || v.moc.length > 12) loi.push(`${t}: tối đa 12 mốc thưởng`);
    else v.moc.forEach((m: any, i: number) => { tien(m?.tu, `${t} · mốc ${i + 1}`); tl(m?.ty_le, `${t} · tỷ lệ mốc ${i + 1}`, 0.2); if (m?.ty_le_lv2 !== null) tl(m?.ty_le_lv2, `${t} · tỷ lệ LV2/LV3 mốc ${i + 1}`, 0.2);
      if (i && so(m?.tu) && so(v.moc[i - 1]?.tu) && m.tu <= v.moc[i - 1].tu) loi.push(`${t}: mốc ${i + 1} phải cao hơn mốc trước`); });
  }
  for (const l of LOAI_DT) { const a = d.ty_le[l]; if (!Array.isArray(a) || a.length !== 3) loi.push(`Tỷ lệ ${l}: cần đủ 3 bậc`); else a.forEach((v: unknown, i: number) => tl(v, `Tỷ lệ ${l} bậc ${i + 1}`)); }
  for (const k of ["he_so_nguon", "he_so_nang_suat"]) if (!so(d[k]) || d[k] <= 0 || d[k] > 2) loi.push(`${k === "he_so_nguon" ? "Hệ số nguồn" : "Hệ số năng suất"}: lớn hơn 0, tối đa 2`);
  tl(d.thu_viec, "Tỷ lệ thử việc"); tl(d.canh_bao?.sat_nguong, "Cảnh báo sát ngưỡng"); tl(d.canh_bao?.don_giam, "Cảnh báo đơn giảm");
  if (!Array.isArray(d.nguon_lead) || !d.nguon_lead.length || d.nguon_lead.some((x: unknown) => typeof x !== "string" || !x.trim())) loi.push("Cần ít nhất 1 nguồn đơn Lada");
  return loi;
}
/** Chi giu dung cac truong cua cau truc (bo truong la) */
export function gonChinhSach(d: any): ChinhSachQ3 {
  const v = (x: any): VungQ3 => ({ ten: x.ten.trim(), tinh: [...x.tinh], nguong: x.nguong, tach_ngay: x.tach_ngay, nguong_2: x.tach_ngay === null ? null : x.nguong_2, goi_cao_tu: x.goi_cao_tu,
    moc: x.moc.map((m: any) => ({ tu: m.tu, ty_le: m.ty_le, ty_le_lv2: m.ty_le_lv2 })) });
  return { vung: { bac: v(d.vung.bac), nam: v(d.vung.nam) }, ty_le: Object.fromEntries(LOAI_DT.map((l) => [l, d.ty_le[l]])) as ChinhSachQ3["ty_le"], he_so_nguon: d.he_so_nguon,
    he_so_nang_suat: d.he_so_nang_suat, thu_viec: d.thu_viec, nguon_lead: d.nguon_lead.map((x: string) => x.trim()), canh_bao: { sat_nguong: d.canh_bao.sat_nguong, don_giam: d.canh_bao.don_giam } };
}

export interface NguoiQ3 { tai_khoan: string; tinh_cho: string | null; hang: string; che_do: string; ghi_chu: string | null }
/** Chinh sach ap cho `ky` (ban cua chinh ky do hoac ky gan nhat truoc) + danh sach nguoi cung ban */
export async function napChinhSach(db: D1Database, ky: string) {
  const r = await db.prepare("SELECT ky, du_lieu, tao_boi, tao_luc, sua_boi, sua_luc FROM q3_chinh_sach WHERE ky <= ? ORDER BY ky DESC LIMIT 1").bind(ky).first<{ ky: string; du_lieu: string; tao_boi: string; tao_luc: string; sua_boi: string | null; sua_luc: string | null }>();
  if (!r) return null;
  const nguoi = (await db.prepare(`SELECT q.tai_khoan, q.tinh_cho, q.hang, q.che_do, q.ghi_chu, q.sua_boi, q.sua_luc, n.ten FROM q3_nguoi q LEFT JOIN nhan_su n ON n.id = q.tai_khoan COLLATE NOCASE
    WHERE q.ky = ? ORDER BY q.tai_khoan`).bind(r.ky).all()).results as unknown as (NguoiQ3 & { ten: string | null; sua_boi: string; sua_luc: string })[];
  return { ...r, du_lieu: JSON.parse(r.du_lieu) as ChinhSachQ3, nguoi };
}
/** Ky da co chinh sach Q3 -> Q3 do may tinh + duyet, tat nhap tay khoan q3 (chot 25/12/2026). Ky chua co chinh sach: van nhap tay nhu cu. */
export const q3TuDong = async (db: D1Database, ky: string) => !!(await db.prepare("SELECT 1 FROM q3_chinh_sach WHERE ky <= ? LIMIT 1").bind(ky).first());
/** Ban chinh sach dang duoc ky luong DA KHOA dung -> khong sua */
export async function kyKhoaDungChinhSach(db: D1Database, ky: string) {
  return (await db.prepare(`SELECT m.ky FROM ky_moc m WHERE m.moc = 'chi_khoa' AND m.xong_luc IS NOT NULL AND m.ky >= ?1
    AND NOT EXISTS (SELECT 1 FROM q3_chinh_sach g WHERE g.ky > ?1 AND g.ky <= m.ky) ORDER BY m.ky LIMIT 1`).bind(ky).first<{ ky: string }>())?.ky ?? null;
}
