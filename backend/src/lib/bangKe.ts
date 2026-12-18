/**
 * BANG KE CHI TIET LOC NUOC theo nhom cong viec x khoang di chuyen (sheet "0.Email LN" / "0.Email LN tam tinh" cot H..DC, file luong CTV / Tram).
 * Moi nguoi: so ca + tien (cot "3. TONG CHI TRA" = di chuyen + cong + ho tro thoi tiet, TRUOC KPI) cua tung o (nhom, khoang km).
 *   Kiem tra, tu van  : phan loai = "Khảo sát"
 *   Sua chua          : phan loai = "Bảo hành tại nhà" VA su vu cap 1 = "Không"
 *   Lap dat           : phan loai = "Lắp đặt"
 *   Thay block + nap gas : su vu cap 1 = "Thay block + Nạp gas" HOAC "Nạp gas"
 * Ca khong roi vao nhom nao (vd bao hanh tai nha co su vu khac) khong hien o bang ke, ca roi vao 2 nhom dem 2 lan - deu nhu file lam tay.
 * Nguon: danh_gia_ca (phan_loai, su_vu_1, mang_ve_bh) + luong_ca (tong_truoc_kpi, giai_thich.dai_km, giai_thich.cho_may).
 */
export const DAI_KM = ["Từ 1 - 10 km", "Từ 11 - 20 km", "Từ 21 - 30 km", "Từ 31 - 40 km", "Từ 41 - 50 km", "Từ 51 - 60 km", "Từ 61 - 70 km",
  "Từ 71 - 80 km", "Từ 81 - 90 km", "Từ 91 - 100 km", "Từ 101 km trở lên"] as const;
export const NHOM_BK = [
  { k: "kiem_tra", l: "Kiểm tra, tư vấn" }, { k: "sua_chua", l: "Sửa chữa" }, { k: "lap_dat", l: "Lắp đặt" }, { k: "nap_gas", l: "Thay block + Nạp gas" },
] as const;
export type NhomBK = (typeof NHOM_BK)[number]["k"];

const low = (v: unknown) => String(v ?? "").trim().toLowerCase();
/** Cac nhom 1 ca roi vao - COUNTIFS doc lap nhu file: ca "Lắp đặt" / "Khảo sát" co su vu nap gas duoc dem o CA 2 nhom */
export function nhomBangKe(phanLoai: unknown, suVu: unknown): NhomBK[] {
  const p = low(phanLoai), s = low(suVu), ra: NhomBK[] = [];
  if (p === "khảo sát") ra.push("kiem_tra");
  if (p === "bảo hành tại nhà" && s === "không") ra.push("sua_chua");
  if (p === "lắp đặt") ra.push("lap_dat");
  if (s === "thay block + nạp gas" || s === "nạp gas") ra.push("nap_gas");
  return ra;
}

export interface BangKeNguoi {
  o: Record<NhomBK, Record<string, [number, number]>>;   // [so ca, tien truoc KPI] theo dai km
  tong: Record<NhomBK, [number, number]>;
  tong_ca: number; ca_mang_ve: number; ca_van_chuyen: number; tien_truoc_kpi: number;
}
const moi = (): BangKeNguoi => ({
  o: { kiem_tra: {}, sua_chua: {}, lap_dat: {}, nap_gas: {} }, tong: { kiem_tra: [0, 0], sua_chua: [0, 0], lap_dat: [0, 0], nap_gas: [0, 0] },
  tong_ca: 0, ca_mang_ve: 0, ca_van_chuyen: 0, tien_truoc_kpi: 0,
});

/** Bang ke loc nuoc ky (tat ca nguoi, khoa = ktv_id chu thuong) */
export async function bangKeLN(db: D1Database, ky: string, ktv?: string): Promise<Map<string, BangKeNguoi>> {
  const rs = (await db.prepare(`SELECT l.ktv_id, l.tong_truoc_kpi, json_extract(l.giai_thich, '$.dai_km') AS dai, json_extract(l.giai_thich, '$.cho_may') AS cho,
      d.phan_loai, d.su_vu_1, d.mang_ve_bh FROM luong_ca l JOIN danh_gia_ca d ON d.ky = l.ky AND d.id = l.id
      WHERE l.ky = ? AND json_extract(l.giai_thich, '$.dai_km') IS NOT NULL${ktv ? " AND LOWER(l.ktv_id) = ?" : ""}`).bind(...(ktv ? [ky, ktv.toLowerCase()] : [ky])).all()).results as any[];
  const ra = new Map<string, BangKeNguoi>();
  for (const x of rs) {
    const id = low(x.ktv_id);
    const b = ra.get(id) ?? moi(); ra.set(id, b);
    const tien = Number(x.tong_truoc_kpi) || 0;
    b.tien_truoc_kpi += tien;
    if (low(x.mang_ve_bh) === "thực sự mang về bảo hành") b.ca_mang_ve++;
    if (Number(x.cho) > 0) b.ca_van_chuyen++;
    for (const n of nhomBangKe(x.phan_loai, x.su_vu_1)) {
      const o = b.o[n][x.dai] ?? [0, 0];
      o[0]++; o[1] += tien; b.o[n][x.dai] = o;
      b.tong[n][0]++; b.tong[n][1] += tien; b.tong_ca++;
    }
  }
  return ra;
}
