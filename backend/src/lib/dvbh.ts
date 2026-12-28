/**
 * Lay ca DVBH cho ky luong. Cong de xuat (PHIA DVBH CAN LAM - chua co, 2026-12-17), cung kieu /api/partner/mua-lk:
 *   GET {DVBH_API_BASE}/api/partner/tinh-luong/ca?tu=YYYY-MM-DD&den=YYYY-MM-DD&page=1&pageSize=5000   header X-API-Key = TINH_LUONG_API_KEY
 *   -> { total, page, pageSize, rows: CaDvbh[] }  (ca hoan thanh trong [tu, den], bo ca huy, CA LUU TRU VAN TRA - ky luong can ca thang truoc)
 * Mount o index.ts DVBH TRUOC router /api/partner (giong mua-lk). Goi qua Service Binding (loi 1042 khi fetch workers.dev cung tai khoan).
 * Ten truong = cot case_dvbh (migrations DVBH). Bang doi chieu truong can / co: TRUONG_CAN ben duoi (hien tren man "Nguon du lieu").
 */
import type { Env } from "../types";

export interface CaDvbh {
  id: string; ky_thuat_vien: string | null; doi_tac: string | null; tinh: string | null; quan_huyen: string | null; xa_moi: string | null;
  hang: string | null; san_pham_bao_hanh: string | null; seri_san_pham: string | null; nhom_yeu_cau: string | null; loai_yeu_cau: string | null;
  mo_ta_loi: string | null; luu_y_loi_linh_kien: string | null; cach_thuc_xu_ly: string | null; tien_do_hoan_thanh: string | null;
  hinh_thuc_bao_hanh: string | null; thoi_gian_cskh_tiep_nhan: string | null; thoi_gian_hen_xu_ly: string | null; thoi_gian_hoan_thanh: string;
  ly_do_qua_han: string | null; ngay_san_xuat: string | null; ngay_mua: string | null;
  dt_san_pham: number | null; dt_linh_kien: number | null; dt_dich_vu: number | null;
  xa_cu: string | null; muc_do: string | null; khach_khoa: string | null; ktv_trien_khai: string | null;
  // KPI (TDH-060 phan 5): cong DVBH ban cu khong tra cac truong nay
  hai_long?: string | null; lap_ra_soat?: number | null; lap_tinh_loi?: number | null; lap_ktv?: string | null; lap_xu_ly?: string | null; svip?: number | null;
}
export interface HenLichDvbh { ky_thuat_vien: string | null; ktv_trien_khai: string | null; tiep_nhan: number; nghi_ngo_120: number; goi_hen_duoc: number }

/** Truong can cho tinh luong (52 buoc) va cho lay trong DVBH. co: "co" = cot case_dvbh co san; "mot_phan"; "chua" = DVBH chua co. */
export const TRUONG_CAN: { truong: string; buoc: string; cot_dvbh: string; co: "co" | "mot_phan" | "chua"; ghi_chu: string }[] = [
  { truong: "Mã ca, KTV, tỉnh / huyện / xã", buoc: "B01, B02", cot_dvbh: "id, ky_thuat_vien, ktv_trien_khai, tinh, quan_huyen, xa_cu", co: "co", ghi_chu: "" },
  { truong: "Sản phẩm, hãng, seri", buoc: "B02, B27", cot_dvbh: "san_pham_bao_hanh, hang, seri_san_pham", co: "co", ghi_chu: "Ghép mã tiêu chuẩn theo tên sản phẩm gốc (bỏ tiền tố [KRF-…])" },
  { truong: "Nhóm / loại yêu cầu, cách xử lý, hình thức BH", buoc: "B02, B07", cot_dvbh: "nhom_yeu_cau, loai_yeu_cau, cach_thuc_xu_ly, hinh_thuc_bao_hanh", co: "co", ghi_chu: "Suy ra Dịch vụ + Nhóm sự vụ cấp 1 → cần logic phân loại công ca (S1)" },
  { truong: "Thời gian tiếp nhận / hẹn / hoàn thành, lý do quá hạn", buoc: "B03, B05", cot_dvbh: "thoi_gian_cskh_tiep_nhan, thoi_gian_hen_xu_ly, thoi_gian_hoan_thanh, ly_do_qua_han", co: "co", ghi_chu: "" },
  { truong: "Đúng hạn, xử lý 24h, lỗi 120'", buoc: "B03, B05", cot_dvbh: "dung_han, xu_ly_24h_bucket, loi_120p, loi_qua_han_24h", co: "co", ghi_chu: "DVBH đã tính sẵn — dùng thẳng, không tính lại" },
  { truong: "Doanh thu SP / LK / DV (đã sửa)", buoc: "B22, B23", cot_dvbh: "dt_san_pham, dt_linh_kien, dt_dich_vu (+ dt_*_crm gốc)", co: "co", ghi_chu: "Có cả số CRM gốc và số GS đã sửa" },
  { truong: "Ca lặp (ca trước, ngày)", buoc: "B10", cot_dvbh: "ca_lap_prior_id, ca_lap_prior_ht", co: "mot_phan", ghi_chu: "DVBH có ca lặp; cần thêm file lặp 2 năm + nguyên tắc tính lặp của Thiện" },
  { truong: "Nghi ngờ nạp gas", buoc: "B09", cot_dvbh: "nghi_ngo_nap_gas", co: "co", ghi_chu: "Dùng để chọn mẫu kiểm" },
  { truong: "Nhóm ca B2B / ĐMX / KRF", buoc: "B28, B46", cot_dvbh: "doi_tac + nhomCaExpr (lib/phanLoaiCa.ts DVBH)", co: "co", ghi_chu: "Cổng mới trả thêm nhom_ca như cổng mua-lk" },
  { truong: "Xuất hoá đơn", buoc: "B04", cot_dvbh: "case_hd_bh.xuat_hoa_don / don_hoa_don_lk", co: "co", ghi_chu: "Cổng mua-lk đã có logic — dùng lại" },
  { truong: "Số ảnh, link ảnh", buoc: "B11 (ĐMX)", cot_dvbh: "so_luong_anh, link_hinh_anh", co: "co", ghi_chu: "" },
  { truong: "Địa chỉ khách hàng (số nhà / toạ độ)", buoc: "B08 đo km", cot_dvbh: "—", co: "chua", ghi_chu: "DVBH chỉ có tỉnh / huyện / xã → tạm đo km theo tâm xã KH ↔ xã nhà KTV; cần thêm địa chỉ / toạ độ nếu muốn chính xác" },
  { truong: "Ca chở máy, ca đi 2 lần", buoc: "B07", cot_dvbh: "—", co: "chua", ghi_chu: "Chưa có cột — KTV khai trên app hoặc suy từ nội dung xử lý (S2)" },
  { truong: "Kho / địa chỉ nhà KTV", buoc: "B08", cot_dvbh: "— (sheet DS KTV)", co: "mot_phan", ghi_chu: "Nạp từ sheet DS KTV vào bảng Nhân sự" },
  { truong: "Ngày sản xuất, ngày mua", buoc: "B46", cot_dvbh: "ngay_san_xuat, ngay_mua", co: "co", ghi_chu: "" },
  { truong: "Điểm đào tạo, bài test", buoc: "B06", cot_dvbh: "—", co: "chua", ghi_chu: "Dữ liệu phòng đào tạo (Ms Hoa) — chưa có kết nối" },
  { truong: "Khảo sát hài lòng, thẻ phạt", buoc: "B17", cot_dvbh: "bảng khảo sát + vi_pham (DVBH)", co: "mot_phan", ghi_chu: "Có trong DVBH nhưng chưa có cổng đọc cho app lương" },
];

const CO_TRANG = 2500;      // 5.000 dong / trang doi luc bi DVBH tra 500 (28/12/2026)
/** 1 trang; loi thoang qua (5xx, 429, mat mang) -> thu lai, toi da 5 lan trong ~22 giay */
async function trangCa<T = CaDvbh>(env: Env, url: string): Promise<{ rows: T[]; total: number }> {
  let loi = "";
  for (let lan = 0; lan < 5; lan++) {
    if (lan) await new Promise((r) => setTimeout(r, 1500 * 2 ** (lan - 1)));
    let res: Response;
    try { res = await env.DVBH_SERVICE.fetch(url, { headers: { "X-API-Key": env.DVBH_TINH_LUONG_API_KEY! } }); } catch { loi = "DVBH_KHONG_KET_NOI"; continue; }
    const json = (res.headers.get("content-type") ?? "").includes("json");
    if (res.ok && json) return (await res.json()) as { rows: T[]; total: number };
    await res.body?.cancel();
    if (res.status === 404 || res.ok) throw new Error("DVBH_CHUA_MO_CONG");      // chua co cong: DVBH tra trang web 200
    loi = `DVBH_HTTP_${res.status}`;
    if (res.status < 500 && res.status !== 429) break;
  }
  throw new Error(loi);
}
/** Keo DU moi ca hoan thanh trong khoang; thieu dong / tra ve khong phai JSON -> nem loi (nguoi goi khong duoc ghi du lieu thieu) */
export async function keoCaDvbh(env: Env, tu: string, den: string): Promise<CaDvbh[]> {
  if (!env.DVBH_TINH_LUONG_API_KEY) throw new Error("CHUA_CO_KHOA_DVBH");
  const out = new Map<string, CaDvbh>();
  let total = 0;
  for (let page = 1; page < 60; page++) {
    const j = await trangCa(env, `${env.DVBH_API_BASE}/api/partner/tinh-luong/ca?tu=${tu}&den=${den}&page=${page}&pageSize=${CO_TRANG}`);
    for (const x of j.rows) out.set(x.id, x);
    total = j.total;
    if (!j.rows.length || page * CO_TRANG >= total) break;
  }
  if (out.size < total) throw new Error("DVBH_THIEU_DONG");       // ca doi trong luc keo lam lech trang -> keo lai
  return [...out.values()];
}

/** Hen lich 120' theo THANG TIEP NHAN. Cong chua co -> null (KPI hen lich nap file nhu cu), khong lam hong viec lay ca */
export async function keoHenLich(env: Env, thang: string): Promise<HenLichDvbh[] | null> {
  try { return (await trangCa<HenLichDvbh>(env, `${env.DVBH_API_BASE}/api/partner/tinh-luong/hen-lich?thang=${thang}`)).rows; }
  catch (e) { if ((e as Error).message === "DVBH_CHUA_MO_CONG") return null; throw e; }
}

/** "(abc.ns-123) KTV HCM - Nguyen Van A" -> "abc.ns-123" */
export const idKtv = (s: string | null | undefined) => (String(s ?? "").match(/^\s*\(([^)]+)\)/)?.[1] ?? "").trim() || null;

export function chuanCa(r: CaDvbh, ky: string, luc: string, nguoi: string | null = idKtv(r.ky_thuat_vien)) {
  return {
    ky, id: r.id, ktv_id: nguoi, ktv: r.ky_thuat_vien, kenh: r.doi_tac, bo_phan: null,
    tinh: r.tinh, huyen: r.quan_huyen, xa: r.xa_cu,   // dia gioi CU: bang do km lap theo tinh + huyen + xa truoc sap nhap
    hang: r.hang, san_pham: r.san_pham_bao_hanh, seri: r.seri_san_pham,
    nhom_yeu_cau: r.nhom_yeu_cau, loai_yeu_cau: r.loai_yeu_cau, mo_ta_loi: r.mo_ta_loi, luu_y_lk: r.luu_y_loi_linh_kien,
    cach_xu_ly: r.cach_thuc_xu_ly, tien_do: r.tien_do_hoan_thanh, hinh_thuc_bh: r.hinh_thuc_bao_hanh,
    tiep_nhan: r.thoi_gian_cskh_tiep_nhan, hen_xu_ly: r.thoi_gian_hen_xu_ly, hoan_thanh: r.thoi_gian_hoan_thanh, ly_do_qua_han: r.ly_do_qua_han,
    ngay_sx: r.ngay_san_xuat, ngay_mua: r.ngay_mua, dt_sp: Number(r.dt_san_pham ?? 0), dt_lk: Number(r.dt_linh_kien ?? 0), dt_dv: Number(r.dt_dich_vu ?? 0),
    phan_loai_cong_ca: null, nguon: "dvbh", dong_bo_luc: luc, muc_do: r.muc_do, khach_khoa: r.khach_khoa,
    hai_long: r.hai_long ?? null, lap_ra_soat: r.lap_ra_soat ?? null, lap_loi: r.lap_tinh_loi ?? null, lap_ktv_id: null as string | null, lap_xu_ly: r.lap_xu_ly ?? null, svip_dvbh: r.svip ?? null,
  };
}

const COT_CA = ["ky", "id", "ktv_id", "ktv", "kenh", "bo_phan", "tinh", "huyen", "xa", "hang", "san_pham", "seri", "nhom_yeu_cau", "loai_yeu_cau",
  "mo_ta_loi", "luu_y_lk", "cach_xu_ly", "tien_do", "hinh_thuc_bh", "tiep_nhan", "hen_xu_ly", "hoan_thanh", "ly_do_qua_han", "ngay_sx", "ngay_mua",
  "dt_sp", "dt_lk", "dt_dv", "phan_loai_cong_ca", "nguon", "dong_bo_luc", "hai_long", "lap_ra_soat", "lap_loi", "lap_ktv_id", "lap_xu_ly", "svip_dvbh"] as const;

/** Cac cau ghi de toan bo ca cua ky (1 bind JSON / lo 500 dong - D1 gioi han 100 tham so); nguoi goi chay trong 1 db.batch */
export function cauGhiCa(db: D1Database, ky: string, ds: ReturnType<typeof chuanCa>[]) {
  const st: D1PreparedStatement[] = [db.prepare("DELETE FROM ca_ky WHERE ky = ?").bind(ky)];
  const sql = `INSERT OR REPLACE INTO ca_ky (${COT_CA.join(", ")}) SELECT ${COT_CA.map((c) => `json_extract(value,'$.${c}')`).join(", ")} FROM json_each(?)`;
  for (let i = 0; i < ds.length; i += 500) st.push(db.prepare(sql).bind(JSON.stringify(ds.slice(i, i + 500))));
  return st;
}
