/**
 * VIEC CHO THEO VAI TRO (BRD thiet-ke/viec-theo-vai-tro.html). Nguon dinh nghia DUY NHAT cua: vai tro nao co nhanh viec nao, dem ra sao, han nao.
 *  - Moi nhanh theo ca co DUNG 1 dieu kien SQL (DK_CA): so tren menu va danh sach mo ra dung chung -> luon bang nhau.
 *  - 1 ca vuong nhieu ly do nam o nhieu nhanh, nhung so cua VAI TRO chi dem 1 lan.
 *  - Chi dem, khong chan luong: may van tu tinh het.
 */
import { hanApDung, homNayVN, kyKhoa, MOC } from "./ky";
import { napChinhSach } from "./chinhSachQ3";
import { tinhKyQ3 } from "../routes/q3Don";

export type NhanhCa = "cong_ca" | "nap_gas" | "dieu_hoa" | "km" | "doanh_thu";
/** Dieu kien tren danh_gia_ca d. Viet lien ve chi muc rieng (migration 0023) nen giu nguyen 2 ve "can_ra IS NOT NULL AND trang_thai_ra IS NULL" */
const CHO = "d.can_ra IS NOT NULL AND d.trang_thai_ra IS NULL AND d.nguon <> 'excel' AND d.loai_nguoi IN ('2. CTV', '3. Trạm')";
const CO = (s: string) => `d.can_ra LIKE '%${s}%'`;
const KM = `(d.km IS NULL OR (d.nguon = 'may' AND (${CO("km máy ước")} OR ${CO("Km > ")} OR ${CO("chưa có điểm xuất phát")})))`;       // nguoi da nhap km (nguon = 'nguoi') -> xong phan km
export const DK_CA: Record<NhanhCa, string> = {
  nap_gas: `${CHO} AND ${CO("Nạp gas")}`,
  dieu_hoa: `${CHO} AND ${CO("Điều hoà")}`,
  km: `${CHO} AND ${KM}`,
  // moi ly do con lai -> khong ca nao dang cho ma khong nam o nhanh nao
  cong_ca: `${CHO} AND (${CO("Máy học chưa chắc")} OR ${CO("Rủi ro cao")} OR ${CO("lỗi linh kiện")} OR NOT (${CO("Nạp gas")} OR ${CO("Điều hoà")} OR ${KM}))`,
  doanh_thu: "d.dt_lk > 0 AND d.phan_loai = 'Khảo sát' AND d.trang_thai_ra IS NULL AND d.nguon <> 'excel' AND d.dhkk <> 'ĐHKK' AND d.loai_nguoi IN ('2. CTV', '3. Trạm')",
};
export const laNhanhCa = (k: unknown): k is NhanhCa => typeof k === "string" && k in DK_CA;

/** Khu vuc cua tai khoan: [] = thay tat ca */
export const tachKv = (s: string | null | undefined) => (s ?? "").split(",").map((x) => x.trim()).filter(Boolean);
export const KHU_VUC = ["MB1", "MB2", "MB3", "MN1", "MN2", "MN3"];
/** Loc theo khu vuc nguoi lam. Ma khu vuc da kiem trong KHU_VUC nen ghep thang duoc */
export const dkKv = (kv: string[], cot = "d.ktv_id") => { const s = kv.filter((x) => KHU_VUC.includes(x)); return s.length ? ` AND ${cot} IN (SELECT id FROM nhan_su WHERE lk_khu_vuc IN (${s.map((x) => `'${x}'`).join(", ")}))` : ""; };

export interface NhanhViec { k: string; l: string; so: number; moc: string; moc_ten: string; han: string; qua_han: boolean; hau_qua: string }
export interface VaiViec { k: string; l: string; vai_tro: string; so: number; qua_han: boolean; nhanh: NhanhViec[] }
const VAI: { k: string; l: string; vai_tro: string }[] = [
  { k: "lam_luong", l: "Làm lương", vai_tro: "Lam luong" }, { k: "giam_sat", l: "Giám sát", vai_tro: "Ra cong ca" }, { k: "b2b", l: "B2B", vai_tro: "B2B" }, { k: "dao_tao", l: "Đào tạo", vai_tro: "Dao tao" },
  { k: "ksnb", l: "KSNB", vai_tro: "KSNB" }, { k: "duyet", l: "Quản lý duyệt", vai_tro: "Duyet" }, { k: "hcns", l: "HCNS", vai_tro: "HCNS" }, { k: "quan_tri", l: "Quản trị", vai_tro: "Admin" },
];
const NHANH: { vai: string; k: string; l: string; moc: string; hau_qua: string }[] = [
  { vai: "lam_luong", k: "nguoi_la", l: "Người chưa có trong danh sách", moc: "nhan_du_lieu", hau_qua: "Ca của họ không vào lương" },
  { vai: "lam_luong", k: "loai_nguoi", l: "Chưa xác nhận loại người", moc: "nhan_du_lieu", hau_qua: "Thuế và VAT có thể sai" },
  { vai: "lam_luong", k: "loi_may", l: "Máy báo lỗi", moc: "may_tinh", hau_qua: "Số liệu chưa cập nhật" },
  { vai: "giam_sat", k: "cong_ca", l: "Công ca máy chưa chắc", moc: "ra_ngoai_le", hau_qua: "Hết hạn thì tính theo máy đề xuất" },
  { vai: "giam_sat", k: "nap_gas", l: "Nạp gas", moc: "ra_ngoai_le", hau_qua: "Hết hạn thì tính theo máy đề xuất" },
  { vai: "giam_sat", k: "dieu_hoa", l: "Điều hoà", moc: "ra_ngoai_le", hau_qua: "Hết hạn thì tính theo máy đề xuất" },
  { vai: "giam_sat", k: "km", l: "Km ước, km xa, thiếu km", moc: "ra_ngoai_le", hau_qua: "Ca thiếu km bị tính 0đ di chuyển" },
  { vai: "giam_sat", k: "danh_sach", l: "Chở máy, đi 2 lần, ca trùng", moc: "ra_ngoai_le", hau_qua: "Chưa trả lời thì không tính" },
  { vai: "giam_sat", k: "doanh_thu", l: "Doanh thu không khớp công ca", moc: "ra_ngoai_le", hau_qua: "Có tiền linh kiện mà chỉ tính Khảo sát" },
  { vai: "giam_sat", k: "q3_co", l: "Đơn Q3 có cảnh báo", moc: "chot_bo_phan", hau_qua: "Còn cảnh báo chặn thì không duyệt được Q3" },
  { vai: "b2b", k: "bh019", l: "Thưởng BH019 / ATG", moc: "ra_ngoai_le", hau_qua: "Nhập khi có chương trình" },
  { vai: "dao_tao", k: "bai_test", l: "Bài test", moc: "chot_bo_phan", hau_qua: "KPI tính thiếu chỉ tiêu này" },
  { vai: "dao_tao", k: "dao_tao", l: "Tham gia đào tạo", moc: "chot_bo_phan", hau_qua: "KPI tính thiếu chỉ tiêu này" },
  { vai: "ksnb", k: "the_phat", l: "Thẻ phạt chờ chốt", moc: "chot_bo_phan", hau_qua: "Chưa chốt thì chưa trừ lương" },
  { vai: "duyet", k: "do_pha", l: "Tiền đò phà chờ duyệt", moc: "chot_bo_phan", hau_qua: "Chưa duyệt thì chưa cộng" },
  { vai: "duyet", k: "q3_duyet", l: "Q3 chờ duyệt", moc: "chot_bo_phan", hau_qua: "Chưa duyệt thì chưa vào bảng lương" },
  { vai: "hcns", k: "khoan_hcns", l: "Các khoản trừ, thu hộ, cọc", moc: "chot_bo_phan", hau_qua: "Kỳ này chưa có khoản nào, thực lĩnh chưa trừ" },
  { vai: "lam_luong", k: "phan_hoi", l: "Phản hồi CTV / Trạm", moc: "gui_khieu_nai", hau_qua: "Khiếu nại chưa được trả lời" },
  { vai: "lam_luong", k: "moc_lam_luong", l: "Mốc của kỳ chờ đánh dấu xong", moc: "chot_bo_phan", hau_qua: "Bước sau chưa bắt đầu được" },
  { vai: "hcns", k: "moc_hcns", l: "HCNS kiểm bảng lương", moc: "hcns_kiem", hau_qua: "Chưa trình EO được" },
  { vai: "hcns", k: "chi_tra", l: "Người chưa ghi nhận đã chi", moc: "chi_khoa", hau_qua: "Chưa khoá kỳ được" },
  { vai: "quan_tri", k: "tai_khoan", l: "Tài khoản chờ duyệt", moc: "nhan_du_lieu", hau_qua: "Người mới chưa vào được app" },
];
export const vaiCuaNhanh = (k: string) => VAI.find((v) => v.k === NHANH.find((n) => n.k === k)?.vai);

const LA_KHOAN_HCNS = "loai IN ('mua_lk_thieu', 'lk_thu_hoi', 'cat_ma', 'snk', 'coc', 'thu_ho')";
/** Nguoi moi, loai do may dien, co ca trong ky ?1 */
const DK_CHO_LOAI = "n.cho_xac_nhan = 1 AND EXISTS (SELECT 1 FROM danh_gia_ca d WHERE d.ky = ?1 AND d.ktv_id = n.id)";
export const nguoiChoLoai = async (db: D1Database, ky: string) => ((await db.prepare(`SELECT n.id FROM nhan_su n WHERE ${DK_CHO_LOAI}`).bind(ky).all()).results as { id: string }[]).map((x) => x.id);
/** Nguoi co ca trong ky ma khong co trong danh sach. Nhay theo chi muc (ky, ktv_id): ~200 buoc, khong quet ca ky */
export const nguoiLa = async (db: D1Database, ky: string) => ((await db.prepare(`WITH RECURSIVE u(id) AS (SELECT MIN(ktv_id) FROM danh_gia_ca WHERE ky = ?1 UNION ALL SELECT (SELECT MIN(ktv_id) FROM danh_gia_ca WHERE ky = ?1 AND ktv_id > u.id) FROM u WHERE u.id IS NOT NULL)
  SELECT u.id, (SELECT COUNT(*) FROM danh_gia_ca d WHERE d.ky = ?1 AND d.ktv_id = u.id) AS so_ca FROM u WHERE u.id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM nhan_su n WHERE n.id = u.id) ORDER BY 2 DESC`).bind(ky).all()).results as { id: string; so_ca: number }[]);

/** Dem moi nhanh cua 1 ky. kv = khu vuc dang xem ([] = tat ca), chi ap cho viec cua Giam sat */
export async function demViec(db: D1Database, ky: string, kv: string[]): Promise<{ vai: VaiViec[]; tong: number; khoa: boolean; ky_khac: { ky: string; so: number }[] }> {
  const K = dkKv(kv), kyRow = await db.prepare("SELECT han_xac_nhan FROM ky_luong WHERE ky = ?").bind(ky).first<{ han_xac_nhan: string | null }>(), khoa = await kyKhoa(db, ky);
  const so: Record<string, number> = {};
  if (kyRow && !khoa) {
    const dem = (s: string, ...b: unknown[]) => db.prepare(s).bind(ky, ...b);
    const CA = Object.keys(DK_CA) as NhanhCa[], tuCa = CA.filter((k) => k !== "doanh_thu"), gop = `SELECT d.id FROM danh_gia_ca d WHERE d.ky = ?1 AND (${CHO})${K} UNION SELECT d.id FROM danh_gia_ca d WHERE d.ky = ?1 AND ${DK_CA.doanh_thu}${K}
      UNION SELECT g.id FROM goi_y_ca g JOIN danh_gia_ca d ON d.ky = g.ky AND d.id = g.id WHERE g.ky = ?1 AND g.tra_loi IS NULL${K}`;
    const [ca, dt, gy, gs, kpi, le, moc] = await db.batch([
      dem(`SELECT ${tuCa.map((k) => `COALESCE(SUM(${DK_CA[k]}), 0) AS ${k}`).join(", ")} FROM danh_gia_ca d WHERE d.ky = ?1 AND d.can_ra IS NOT NULL AND d.trang_thai_ra IS NULL${K}`),
      dem(`SELECT COUNT(*) AS n FROM danh_gia_ca d WHERE d.ky = ?1 AND ${DK_CA.doanh_thu}${K}`),
      dem(`SELECT COUNT(*) AS n FROM goi_y_ca g JOIN danh_gia_ca d ON d.ky = g.ky AND d.id = g.id WHERE g.ky = ?1 AND g.tra_loi IS NULL${K}`),
      dem(`SELECT COUNT(*) AS n FROM (${gop})`),
      dem("SELECT COALESCE(SUM(json_extract(du_lieu,'$.bai_test') IS NULL AND (json_extract(du_lieu,'$.bo') IS NULL OR json_extract(du_lieu,'$.so_ca') >= 50)), 0) AS bai_test, COALESCE(SUM(json_extract(du_lieu,'$.dao_tao') IS NULL AND json_extract(du_lieu,'$.bo') IS NULL), 0) AS dao_tao FROM kpi_dau_vao WHERE ky = ?1 AND nhom = 'LN' AND khoa_luc IS NULL AND nguon LIKE 'Máy tính%'"),
      dem(`SELECT (SELECT COUNT(*) FROM nhan_su n WHERE ${DK_CHO_LOAI}) AS loai_nguoi, (SELECT COUNT(*) FROM tu_dong WHERE ky = ?1 AND bat = 1 AND loi IS NOT NULL) AS loi_may,
        (SELECT COUNT(*) FROM phan_hoi WHERE ky = ?1 AND trang_thai IN ('moi', 'dang_xu_ly') AND loai <> 'dong_y') AS phan_hoi, (SELECT COUNT(*) FROM the_phat WHERE ky = ?1 AND trang_thai IN ('ghi_nhan', 'da_giai_trinh')) AS the_phat,
        (SELECT COUNT(*) FROM do_pha WHERE ky = ?1 AND trang_thai = 'cho_duyet') AS do_pha, (SELECT COUNT(*) FROM q3_duyet WHERE ky = ?1 AND trang_thai = 'cho_duyet') AS q3_duyet,
        (SELECT COUNT(*) FROM users WHERE trang_thai_duyet = 'Cho duyet') AS tai_khoan, (SELECT COUNT(*) FROM luong_nguoi WHERE ky = ?1) AS co_luong, (SELECT COUNT(*) FROM khoan_ky WHERE ky = ?1 AND ${LA_KHOAN_HCNS}) AS khoan,
        (SELECT COUNT(*) FROM luong_nguoi l WHERE l.ky = ?1 AND NOT EXISTS (SELECT 1 FROM chi_tra c WHERE c.ky = l.ky AND c.ktv_id = l.ktv_id)) AS chua_chi`),
      dem("SELECT moc FROM ky_moc WHERE ky = ?1 AND xong_luc IS NOT NULL"),
    ]);
    const c = ca.results[0] as Record<string, number>, n = (r: D1Result) => (r.results[0] as { n: number }).n, L = le.results[0] as Record<string, number>, xong = new Set((moc.results as { moc: string }[]).map((x) => x.moc)), dang = MOC.find((m) => !xong.has(m.k))?.k;
    Object.assign(so, c, { doanh_thu: n(dt), danh_sach: n(gy), giam_sat: n(gs), bai_test: (kpi.results[0] as any).bai_test, dao_tao: (kpi.results[0] as any).dao_tao, loai_nguoi: L.loai_nguoi, loi_may: L.loi_may, phan_hoi: L.phan_hoi, the_phat: L.the_phat, do_pha: L.do_pha, q3_duyet: L.q3_duyet,
      tai_khoan: L.tai_khoan, khoan_hcns: L.co_luong && !L.khoan ? 1 : 0, chi_tra: xong.has("gui_khieu_nai") ? L.chua_chi : 0, moc_hcns: dang === "hcns_kiem" ? 1 : 0,
      moc_lam_luong: dang && ["chot_bo_phan", "trinh_eo", "gui_khieu_nai", "chi_khoa"].includes(dang) ? 1 : 0, nguoi_la: (await nguoiLa(db, ky)).length });
    if (await napChinhSach(db, ky)) so.q3_co = ((await tinhKyQ3(db, ky))?.co ?? []).filter((x) => x.chan && (!x.xu_ly || x.het_hieu_luc)).length;      // Q3 chua bat (chua nap chinh sach) -> 0
  }
  const nay = homNayVN(), ten = new Map(MOC.map((m) => [m.k, m]));
  const vai = VAI.map((v) => {
    const nhanh = NHANH.filter((x) => x.vai === v.k).map((x): NhanhViec => { const m = ten.get(x.moc)!, han = hanApDung(ky, m, kyRow?.han_xac_nhan), s = so[x.k] ?? 0; return { k: x.k, l: x.l, so: s, moc: x.moc, moc_ten: `M${MOC.indexOf(m) + 1} ${m.l}`, han, qua_han: s > 0 && nay > han, hau_qua: x.hau_qua }; })
      .sort((a, b) => Number(b.so > 0) - Number(a.so > 0) || a.han.localeCompare(b.han) || b.so - a.so);
    // Giam sat dem ca khong trung (+ co Q3 la don, khong phai ca); vai tro khac cac nhanh khong chong nhau
    return { ...v, nhanh, so: v.k === "giam_sat" ? (so.giam_sat ?? 0) + (so.q3_co ?? 0) : nhanh.reduce((s, x) => s + x.so, 0), qua_han: nhanh.some((x) => x.qua_han) };
  });
  const han = (v: VaiViec) => v.nhanh.find((x) => x.so)?.han ?? "9";
  vai.sort((a, b) => Number(b.so > 0) - Number(a.so > 0) || han(a).localeCompare(han(b)) || b.so - a.so);
  const khac = (await db.prepare(`SELECT ky, COUNT(*) AS so FROM danh_gia_ca d WHERE ${CHO} AND ky <> ?1 AND NOT EXISTS (SELECT 1 FROM ky_moc m WHERE m.ky = d.ky AND m.moc = 'chi_khoa' AND m.xong_luc IS NOT NULL)${K} GROUP BY ky ORDER BY ky DESC`).bind(ky).all()).results as { ky: string; so: number }[];
  return { vai, tong: vai.reduce((s, v) => s + v.so, 0), khoa, ky_khac: khac };
}
/** Ca nam ngoai khu vuc cua nguoi thao tac */
export async function caNgoaiKv(db: D1Database, ky: string, ids: string[], kv: string[]): Promise<number> {
  if (!kv.length) return 0;
  return (await db.prepare(`SELECT COUNT(*) AS n FROM danh_gia_ca d WHERE d.ky = ?1 AND d.id IN (SELECT value FROM json_each(?2)) AND NOT (d.ktv_id IS NOT NULL${dkKv(kv)})`).bind(ky, JSON.stringify(ids)).first<{ n: number }>())!.n;
}
