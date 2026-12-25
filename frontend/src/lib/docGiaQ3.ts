import * as XLSX from "xlsx";

export const TEN_LOAI: Record<string, string> = { thuong: "Linh kiện thường", mang_ro: "Màng RO", korihome: "Lõi Korihome", goi_dv: "Gói dịch vụ", phi_dv: "Phí dịch vụ" };
export interface DongFile { ma: string; ten?: string; dvt?: string; loai?: string; gia_ny?: unknown; gia_dh?: unknown }
const chuan = (s: unknown) => String(s ?? "").normalize("NFC").trim().toLowerCase().replace(/\s+/g, " ");
const so = (v: unknown) => (typeof v === "number" ? v : Number(String(v ?? "").replace(/[\s.,]/g, "")) || 0);

/**
 * Doc file bang gia Q3 - nhan 2 dang, tu nhan theo tieu de, quet MOI sheet (ke ca sheet an):
 *  1. Mau cua app (cung cot voi nut Excel tren man): Ma | Ten | DVT | Loai | Gia niem yet | Gia Dong Hanh
 *  2. File "BANG GIA PTDV" cua cong ty: sheet co "Ma vat tu/ma catalog" + "Gia NY" (gia niem yet) va sheet co "Ma SP" + "Gia De Xuat" (chi lay goi dich vu, phi dich vu)
 * Dong khong co gia nao bi bo qua (tra so dong bo). Ma lap: giu dong doc truoc.
 */
export async function docBangGiaQ3(file: File): Promise<{ dong: DongFile[]; bo_qua: number; sheet: string[] }> {
  const wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
  const loaiNguoc = Object.fromEntries(Object.entries(TEN_LOAI).flatMap(([k, v]) => [[chuan(v), k], [k, k]]));
  const m = new Map<string, DongFile>(), sheet: string[] = [];
  let boQua = 0;
  const doc: { can: (h: string[]) => boolean; dong: (h: string[], r: unknown[]) => DongFile | null }[] = [
    { can: (h) => h.includes("mã") && h.includes("giá niêm yết"),
      dong: (h, r) => { const g = (n: string) => (h.includes(n) ? r[h.indexOf(n)] ?? null : undefined);
        const l = chuan(g("loại")); return { ma: String(g("mã") ?? ""), ten: String(g("tên") ?? ""), dvt: String(g("đvt") ?? ""), loai: l ? loaiNguoc[l] ?? l : undefined, gia_ny: g("giá niêm yết"), gia_dh: g("giá đồng hành") }; } },
    { can: (h) => h.some((x) => x.startsWith("mã vật tư")) && h.some((x) => x.startsWith("giá ny")),
      dong: (h, r) => ({ ma: String(r[h.findIndex((x) => x.startsWith("mã vật tư"))] ?? ""), ten: String(r[h.findIndex((x) => x.startsWith("tên"))] ?? ""), dvt: String(r[h.indexOf("đvt")] ?? ""), gia_ny: r[h.findIndex((x) => x.startsWith("giá ny"))] ?? null }) },
    { can: (h) => h.includes("mã sp") && h.includes("giá đề xuất"),
      dong: (h, r) => { const ten = String(r[h.indexOf("tên sp")] ?? "");
        return /gói dịch vụ|^phí dịch vụ/i.test(ten.normalize("NFC").trim()) ? { ma: String(r[h.indexOf("mã sp")] ?? ""), ten, gia_ny: r[h.indexOf("đơn giá")] ?? null, gia_dh: r[h.indexOf("giá đề xuất")] ?? null } : null; } },
  ];
  for (const n of wb.SheetNames) {
    const aoa = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[n], { header: 1, raw: true, defval: null });
    const hi = aoa.slice(0, 15).findIndex((r) => { const h = (r ?? []).map(chuan); return doc.some((d) => d.can(h)); });
    if (hi < 0) continue;
    const h = (aoa[hi] ?? []).map(chuan), d = doc.find((x) => x.can(h))!;
    sheet.push(n);
    for (const r of aoa.slice(hi + 1)) {
      const x = d.dong(h, r ?? []);
      if (!x) continue;
      x.ma = x.ma.trim().replace(/\.0$/, "");
      if (!x.ma) continue;
      if (so(x.gia_ny) <= 0 && so(x.gia_dh) <= 0) { boQua++; continue; }
      if (!m.has(x.ma)) m.set(x.ma, x);
    }
  }
  if (!sheet.length) throw new Error("Không thấy sheet bảng giá — cần cột Mã + Giá niêm yết (file mẫu), hoặc file BẢNG GIÁ PTDV của công ty");
  return { dong: [...m.values()], bo_qua: boQua, sheet };
}
