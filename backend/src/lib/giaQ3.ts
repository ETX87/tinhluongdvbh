/**
 * BANG GIA LINH KIEN TINH Q3 - nguon dinh nghia DUY NHAT (migration 0011). Q3 co ty le rieng theo loai linh kien; Lada chi co ma + so luong + tong don
 * nen can gia tung ma de tach tien mang RO / Korihome / goi dich vu khoi tong don.
 * Moi ky 1 bang; ky chua co bang -> dung bang ky gan nhat truoc do (kyGiaQ3). Gia dung = theo cai dat cua ky (cot_gia), o trong thi lui ve gia con lai.
 */
export const LOAI_GIA_Q3 = ["thuong", "mang_ro", "korihome", "goi_dv", "phi_dv"] as const;
export type LoaiGiaQ3 = (typeof LOAI_GIA_Q3)[number];
export type CotGiaQ3 = "dong_hanh" | "niem_yet";
export interface DongGiaQ3 { ma: string; ten: string | null; dvt: string | null; loai: LoaiGiaQ3; gia_ny: number | null; gia_dh: number | null }

/** Tu nhan loai theo ma + ten (chi goi y khi nhap ma moi; nguoi sua lai duoc). Dau ma 201201 = nhom mang RO. */
export function loaiTheoTen(ma: string, ten: string | null): LoaiGiaQ3 {
  const t = (ten ?? "").normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
  if (ma === "10002" || t === "phí dịch vụ") return "phi_dv";
  if (t.includes("gói dịch vụ")) return "goi_dv";
  if (/mô hình|tem |hdsd|thùng carton|vỏ màng/.test(t)) return "thuong";
  if (/^201201\d{4}$/.test(ma) || /^(màng (lọc )?ro|lõi lọc ro) /.test(t)) return "mang_ro";
  if (/^lõi .*korihome/.test(t)) return "korihome";
  return "thuong";
}

/** Ky co bang gia ap cho `ky` (chinh no hoac ky gan nhat truoc) */
export async function kyGiaQ3(db: D1Database, ky: string) {
  return db.prepare("SELECT ky, cot_gia, nguon, tao_boi, tao_luc FROM gia_q3_ky WHERE ky <= ? ORDER BY ky DESC LIMIT 1").bind(ky)
    .first<{ ky: string; cot_gia: CotGiaQ3; nguon: string | null; tao_boi: string; tao_luc: string }>();
}
/** Bang gia ky dang duoc 1 ky luong DA KHOA dung (truc tiep hoac do ky do chua co bang rieng) -> khong sua nua */
export async function kyKhoaDungGia(db: D1Database, ky: string) {
  return (await db.prepare(`SELECT m.ky FROM ky_moc m WHERE m.moc = 'chi_khoa' AND m.xong_luc IS NOT NULL AND m.ky >= ?1
    AND NOT EXISTS (SELECT 1 FROM gia_q3_ky g WHERE g.ky > ?1 AND g.ky <= m.ky) ORDER BY m.ky LIMIT 1`).bind(ky).first<{ ky: string }>())?.ky ?? null;
}
/** Gia dung tinh Q3 cua 1 dong theo cai dat ky */
export const giaDung = (d: Pick<DongGiaQ3, "gia_ny" | "gia_dh">, cot: CotGiaQ3) => (cot === "dong_hanh" ? d.gia_dh ?? d.gia_ny : d.gia_ny ?? d.gia_dh);

export async function napGiaQ3(db: D1Database, ky: string) {
  const k = await kyGiaQ3(db, ky);
  if (!k) return null;
  const rows = (await db.prepare("SELECT ma, ten, dvt, loai, gia_ny, gia_dh, cap_nhat_boi, cap_nhat_luc FROM gia_q3 WHERE ky = ? ORDER BY CASE loai WHEN 'mang_ro' THEN 1 WHEN 'korihome' THEN 2 WHEN 'goi_dv' THEN 3 WHEN 'phi_dv' THEN 4 ELSE 5 END, ma").bind(k.ky).all()).results as any[];
  return { ...k, rows: rows.map((r) => ({ ...r, gia_dung: giaDung(r, k.cot_gia) })) as (DongGiaQ3 & { gia_dung: number | null; cap_nhat_boi: string; cap_nhat_luc: string })[] };
}
