import * as XLSX from "xlsx";

const chuan = (s: unknown) => String(s ?? "").normalize("NFC").trim().toLowerCase().replace(/\s+/g, " ");

/** Doc sheet dau tien; tu tim dong tieu de (dong dau co du cac cot bat buoc). Tra mang object theo khoa (map tieu de -> khoa). */
export async function docFile(file: File, map: Record<string, string>, batBuoc: string[]): Promise<Record<string, unknown>[]> {
  const wb = XLSX.read(await file.arrayBuffer(), { type: "array", cellDates: true });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const aoa = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, raw: true, defval: null });
  const mapC = new Map(Object.entries(map).map(([k, v]) => [chuan(k), v]));
  const can = batBuoc.map(chuan);
  const hi = aoa.findIndex((r) => { const s = new Set((r ?? []).map(chuan)); return can.every((c) => s.has(c)); });
  if (hi < 0) throw new Error(`Không thấy dòng tiêu đề có đủ cột: ${batBuoc.join(", ")}`);
  const hd = (aoa[hi] ?? []).map((x) => mapC.get(chuan(x)) ?? null);
  const out: Record<string, unknown>[] = [];
  for (const r of aoa.slice(hi + 1)) {
    const o: Record<string, unknown> = {};
    let co = false;
    hd.forEach((k, i) => {
      if (!k) return;
      let v = r?.[i] ?? null;
      if (v instanceof Date) v = new Date(v.getTime() - v.getTimezoneOffset() * 60000).toISOString().slice(0, 19).replace("T", " ");
      if (v !== null && v !== "") co = true;
      o[k] = v;
    });
    if (co) out.push(o);
  }
  return out;
}

export const MAP_MISA: Record<string, string> = {
  "Ngày hạch toán": "ngay_ht", "Ngày chứng từ": "ngay_ct", "Số chứng từ": "so_ct", "Diễn giải": "dien_giai", "TK đối ứng": "tk_doi_ung",
  "Thu": "so_tien", "Mã đối tượng": "ma_dt", "Tên đối tượng": "ten_dt", "Mã nhân viên": "ma_nv", "Tên nhân viên": "ten_nv",
  "Mục thu/chi": "muc", "Tên mục thu/chi": "ten_muc",
};
export const MAP_DVBH: Record<string, string> = {
  "ID": "id", "Mã yêu cầu": "id", "KTV": "ktv", "Kỹ thuật viên": "ktv", "Khu vực": "khu_vuc", "Tỉnh": "tinh", "Quận/Huyện": "quan_huyen", "Quận/ huyện": "quan_huyen",
  "Thời gian tiếp nhận": "thoi_gian_tiep_nhan", "Thời gian CSKH tiếp nhận": "thoi_gian_tiep_nhan", "Thời gian hoàn thành": "thoi_gian_hoan_thanh",
  "DT sản phẩm": "dt_san_pham", "DT linh kiện": "dt_linh_kien", "DT dịch vụ": "dt_dich_vu", "Nhóm ca": "nhom_ca", "Xuất hóa đơn": "xuat_hoa_don",
  "Mô tả lỗi": "mo_ta_loi", "Mô tả tình trạng lỗi của sản phẩm": "mo_ta_loi", "Nhóm yêu cầu": "nhom_yeu_cau", "Loại yêu cầu": "loai_yeu_cau",
};
export const MAP_KHOAN: Record<string, string> = { "ID KTV": "id_ktv", "Số tiền": "so_tien", "Ghi chú": "ghi_chu", "Ngày": "ngay" };

export function taiMau(ten: string, tieuDe: string[], vd: unknown[][] = []) {
  const ws = XLSX.utils.aoa_to_sheet([tieuDe, ...vd]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Mau");
  XLSX.writeFile(wb, ten);
}
