/**
 * SO QUY TRINH TINH LUONG (BRD thiet-ke/minh-bach-tung-buoc.html): 8 moc -> tung buoc nho co so (1.1, 2.4, 3.1...).
 * Nguon dinh nghia DUY NHAT cua: buoc tinh tu chi so nao, lay o dau, ai quyet dinh, vai tro chiu trach nhiem, tre thi sao + cach suy trang thai / dung han / cham bao lau.
 * Chi doc va dem, KHONG tinh lai tien. "Con viec" lay tu demViec + DK_CA (lib/viecCho.ts) -> so o day va o menu Việc chờ khong noi khac nhau. Khong tra so tien.
 */
import { hanApDung, hanMoc, MOC, nowVN } from "./ky";
import { demViec, DK_CA } from "./viecCho";

/** nguon thoi gian cua chi so: dvbh = lan lay ca · lk = lan lay nhan su · ts = lan nap / sua tham so · 'x.y' = buoc khac · hoc = mo hinh hoc */
interface ChiSo { l: string; o_dau: string; duong?: string; ai: string; tu?: string; thieu?: string }
interface BuocGoc { k: string; l: string; moc: string; vai: string[]; cach: string; anh_huong: string; tre: string; man: string; vao: ChiSo[]; nk: string[]; /** may lam; hanh dong dau tien trong nk = lan may chay */ may?: boolean }
const TS = (l: string, duong = "/tham-so"): ChiSo => ({ l, o_dau: "Tham số", duong, ai: "Quy định công ty, Làm lương nhập", tu: "ts" });
const B = (k: string, l: string): ChiSo => ({ l, o_dau: `Bước ${k}`, ai: "Xem bước này", tu: k });
const DV = (l: string, ai = "KTV ghi ở DVBH", thieu?: string): ChiSo => ({ l, o_dau: "DVBH", ai, tu: "dvbh", thieu });

export const SO_BUOC: readonly BuocGoc[] = [
  { k: "1.1", l: "Lấy ca", moc: "nhan_du_lieu", vai: ["Lam luong"], may: true, man: "/ca", cach: "Lấy mọi ca hoàn thành trong tháng ở DVBH. Bỏ ca chưa hoàn thành và ca chỉ gọi điện tư vấn.", anh_huong: "Mọi bước sau", tre: "Thiếu ca trong kỳ",
    vao: [DV("Ca hoàn thành trong tháng", "KTV báo hoàn thành")], nk: ["Kéo ca từ DVBH", "Mở kỳ lương", "Chạy lại luồng tự động", "Tắt luồng tự động"] },
  { k: "1.2", l: "Người làm, loại người", moc: "nhan_du_lieu", vai: ["Lam luong"], man: "/nhan-su", cach: "Mã người làm lấy từ ca. Loại (CTV, Trạm, KTV) máy điền theo app Linh kiện, người mới phải có người xác nhận.", anh_huong: "Ca có vào lương không, thuế và VAT", tre: "Ca không vào lương, thuế có thể sai",
    vao: [DV("Người làm của ca", "Điều phối giao ca"), { l: "Danh sách và loại người", o_dau: "App Linh kiện", duong: "/nhan-su", ai: "Quản lý nhân sự ở app Linh kiện, Làm lương xác nhận", tu: "lk", thieu: "nguoi" }], nk: ["Cập nhật nhân sự từ Linh kiện", "Sửa nhân sự", "Thêm nhân sự"] },
  { k: "2.1", l: "Km di chuyển", moc: "may_tinh", vai: ["Lam luong"], may: true, man: "/ra-soat", cach: "Tra km từ điểm xuất phát tới xã của khách. Chưa đo đúng cặp điểm thì ước theo các xã cùng huyện.", anh_huong: "2.5 Tiền của ca: phần di chuyển", tre: "Ca thiếu km tính 0đ di chuyển",
    vao: [{ l: "Điểm xuất phát", o_dau: "App Linh kiện", duong: "/nhan-su", ai: "Quản lý nhân sự ở app Linh kiện", tu: "lk" }, DV("Xã, huyện của khách", "Tổng đài nhập khi nhận ca"), TS("Bảng km giữa các xã", "/tham-so/hang-so")], nk: ["Máy đề xuất đánh giá ca", "Nhập km"] },
  { k: "2.2", l: "Công ca (dịch vụ, sự vụ)", moc: "may_tinh", vai: ["Lam luong"], may: true, man: "/ra-soat", cach: "Máy chọn dịch vụ và sự vụ theo lỗi, linh kiện, cách xử lý, rồi so với cách chốt của kỳ trước. Chưa chắc thì chuyển sang bước 3.1.", anh_huong: "2.5 Tiền của ca: đơn giá công ca", tre: "Tính theo máy đề xuất",
    vao: [DV("Lỗi, linh kiện, cách xử lý"), { l: "Cách chốt của kỳ trước", o_dau: "Máy học khi khoá kỳ", ai: "Người rà kỳ trước", tu: "hoc" }, TS("Mã dịch vụ và đơn giá")], nk: ["Máy đề xuất đánh giá ca"] },
  { k: "2.3", l: "Danh sách riêng", moc: "may_tinh", vai: ["Lam luong"], may: true, man: "/ds-ca", cach: "Máy tự nhận ca SVIP và ca trùng DVBH đã kết luận. Ca nghi chở máy, đi 2 lần, trùng thì hỏi ở bước 3.3.", anh_huong: "2.5 Tiền của ca: hệ số, thưởng, loại trừ", tre: "Chưa trả lời thì không tính",
    vao: [DV("Loại khách, ca lặp", "DVBH, QC"), { l: "Danh sách nhập tay", o_dau: "Danh sách theo ca", duong: "/ds-ca", ai: "Làm lương, Giám sát, B2B", tu: "nk:Sửa danh sách theo ca" }], nk: ["Máy đề xuất đánh giá ca", "Sửa danh sách theo ca"] },
  { k: "2.4", l: "KPI", moc: "may_tinh", vai: ["Lam luong"], may: true, man: "/kpi", cach: "Mỗi chỉ tiêu: mức đạt chia mức giao, nhân trọng số, rồi cộng lại. Chỉ tiêu chưa có số thì bỏ khỏi phép tính, không chấm 0.", anh_huong: "2.5 Tiền của ca: công ca và di chuyển nhân với KPI", tre: "Công ca và di chuyển nhân sai KPI",
    vao: [DV("Giờ xử lý, lỗi lặp, hẹn lịch", "KTV báo, QC kiểm"), DV("Khách hài lòng", "Khách hàng chấm", "hai_long"), { l: "Điểm bài test", o_dau: "Đào tạo nhập", duong: "/kpi", ai: "Đào tạo", tu: "4.1", thieu: "bai_test" }, TS("Mức giao, trọng số", "/tham-so/hang-so")], nk: ["Tính lương CTV / Trạm", "Tính KPI từ ca", "Nạp chỉ tiêu KPI", "Khoá đầu vào KPI"] },
  { k: "2.5", l: "Tiền của ca", moc: "may_tinh", vai: ["Lam luong"], may: true, man: "/luong", cach: "(Di chuyển + công ca) × KPI + thưởng hoàn thành sớm − phí dịch vụ KTV đã thu.", anh_huong: "4.4 Lương từng người", tre: "Chưa có lương tạm tính",
    vao: [B("2.1", "Km"), B("2.2", "Công ca"), B("2.3", "Danh sách riêng"), B("2.4", "KPI"), TS("Đơn giá, bảng di chuyển, mức thưởng")], nk: ["Tính lương CTV / Trạm"] },
  { k: "3.1", l: "Xác nhận công ca", moc: "ra_ngoai_le", vai: ["Ra cong ca"], man: "/viec/cong_ca", cach: "Người xem lại ca máy chưa chắc, nạp gas, điều hoà, doanh thu không khớp. Hết hạn thì máy chốt theo đề xuất.", anh_huong: "2.2 Công ca", tre: "Máy chốt thay theo đề xuất", vao: [B("2.2", "Ca máy chưa chắc")], nk: ["Tự chốt ca chờ xác nhận", "Đổi hạn xác nhận ca", "*Rà ngoại lệ"] },
  { k: "3.2", l: "Xác nhận km", moc: "ra_ngoai_le", vai: ["Ra cong ca"], man: "/viec/km", cach: "Người xem lại km ước, km xa và nhập km còn thiếu.", anh_huong: "2.1 Km di chuyển", tre: "Ca thiếu km vẫn tính 0đ di chuyển", vao: [B("2.1", "Ca có km cần xem")], nk: ["Nhập km"] },
  { k: "3.3", l: "Trả lời gợi ý của máy", moc: "ra_ngoai_le", vai: ["Ra cong ca"], man: "/viec/danh_sach", cach: "Trả lời Có hoặc Không cho ca nghi chở máy, đi 2 lần, ca trùng.", anh_huong: "2.3 Danh sách riêng", tre: "Chưa trả lời thì không tính khoản đó", vao: [B("2.3", "Ca máy nghi ngờ")], nk: ["Sửa danh sách theo ca"] },
  { k: "4.1", l: "Điểm bài test", moc: "chot_bo_phan", vai: ["Dao tao"], man: "/kpi", cach: "Đào tạo nhập hoặc tải file điểm từng người.", anh_huong: "2.4 KPI", tre: "KPI bỏ chỉ tiêu này", vao: [{ l: "Điểm từng người", o_dau: "Đào tạo", duong: "/kpi", ai: "Đào tạo", thieu: "bai_test" }], nk: ["Nạp chỉ tiêu KPI"] },
  { k: "4.2", l: "Các khoản cộng trừ", moc: "chot_bo_phan", vai: ["HCNS", "Lam luong"], man: "/khoan", cach: "Cọc, thu hộ, linh kiện thiếu, cộng thêm… nhập theo từng người.", anh_huong: "4.4 Lương từng người", tre: "Thực lĩnh chưa cộng, chưa trừ", vao: [{ l: "Khoản theo người", o_dau: "Các khoản", duong: "/khoan", ai: "HCNS, Làm lương nhập", thieu: "khoan" }], nk: ["Nhập khoản theo người", "Xoá khoản theo người"] },
  { k: "4.3", l: "Thẻ phạt, đò phà, Q3", moc: "chot_bo_phan", vai: ["KSNB", "Duyet"], man: "/the-phat", cach: "Thẻ phạt do KSNB chốt. Tiền đò phà và Q3 do Quản lý duyệt.", anh_huong: "4.4 Lương từng người", tre: "Chưa chốt, chưa duyệt thì chưa vào lương",
    vao: [{ l: "Thẻ phạt", o_dau: "KSNB ghi", duong: "/the-phat", ai: "KSNB", tu: "nk:Ghi nhận thẻ phạt" }, { l: "Tiền đò phà", o_dau: "Đò phà", duong: "/do-pha", ai: "Giám sát khai, Quản lý duyệt", tu: "nk:Khai tiền đò phà" }, { l: "Doanh thu Q3", o_dau: "Lada", duong: "/q3", ai: "Quản lý duyệt", tu: "nk:Kéo đơn Q3 từ Lada" }],
    nk: ["Ghi nhận thẻ phạt", "Chốt thẻ phạt", "Huỷ thẻ phạt", "Khai tiền đò phà", "Duyệt tiền đò phà", "Từ chối tiền đò phà", "Gửi duyệt Q3", "Duyệt Q3", "Kéo đơn Q3 từ Lada"] },
  { k: "4.4", l: "Lương từng người", moc: "chot_bo_phan", vai: ["Lam luong"], man: "/luong", cach: "Tổng tiền các ca, cộng trừ các khoản, tính VAT hoặc thuế theo loại người. Máy tính, Làm lương chốt bộ phận.", anh_huong: "Mốc 5 HCNS kiểm", tre: "Bước sau chưa bắt đầu được", vao: [B("2.5", "Tiền của ca"), B("4.2", "Các khoản"), B("4.3", "Thẻ phạt, đò phà, Q3"), B("1.2", "Loại người (thuế)")], nk: ["Tính lương CTV / Trạm", "@chot_bo_phan"] },
  { k: "5", l: "HCNS kiểm", moc: "hcns_kiem", vai: ["HCNS"], man: "/luong", cach: "HCNS kiểm bảng lương đã chốt rồi đánh dấu xong.", anh_huong: "Mốc 6 Trình EO", tre: "Chưa trình được", vao: [B("4.4", "Bảng lương đã chốt")], nk: ["@hcns_kiem"] },
  { k: "6", l: "Trình EO", moc: "trinh_eo", vai: ["Lam luong"], man: "/tien-do", cach: "Làm lương trình bảng đã kiểm lên EO, Giám đốc duyệt ở EO, rồi đánh dấu xong ở app.", anh_huong: "Mốc 7 Gửi bảng lương", tre: "Chưa gửi được cho CTV / Trạm", vao: [B("5", "Bảng lương HCNS đã kiểm")], nk: ["@trinh_eo"] },
  { k: "7", l: "Gửi, khiếu nại", moc: "gui_khieu_nai", vai: ["Lam luong"], man: "/phan-hoi", cach: "Gửi bảng lương từng người qua mail, trả lời phản hồi ở cổng CTV / Trạm.", anh_huong: "Mốc 8 Chi", tre: "Khiếu nại còn treo", vao: [B("6", "Bảng lương đã duyệt"), { l: "Phản hồi", o_dau: "Cổng CTV / Trạm", duong: "/phan-hoi", ai: "CTV, Trạm gửi" }], nk: ["*Lên lịch gửi", "@gui_khieu_nai"] },
  { k: "8", l: "Chi, khoá kỳ", moc: "chi_khoa", vai: ["HCNS", "Lam luong"], man: "/chi-tra", cach: "HCNS ghi nhận đã chi từng người. Làm lương khoá kỳ, sau đó không ai sửa được nữa.", anh_huong: "Máy học cho kỳ sau", tre: "Kỳ chưa khoá", vao: [B("4.4", "Thực lĩnh từng người"), B("7", "Phản hồi đã xử lý")], nk: ["Ghi nhận đã chi", "Bỏ ghi nhận đã chi", "@chi_khoa"] },
];

export type TtBuocKy = "xong" | "dang" | "qua" | "chua";
export interface BuocKy {
  k: string; l: string; moc: string; moc_so: number; moc_ten: string; cach: string; anh_huong: string; tre: string; man: string; truoc: string | null; sau: string | null;
  so: string; con: number; tt: TtBuocKy; kieu: "may" | "nguoi" | "tep" | "chua"; boi: string | null; cap_nhat: string | null; ly_do: string | null;
  vai: { l: string; nguoi: string[] }[]; han: string; xong_luc: string | null; cham: string | null; som: string | null; may_chot_thay: number; ghi_chu: string | null;
  vao: { l: string; o_dau: string; duong: string | null; ai: string; luc: string | null; thieu: string | null }[];
}
export const TEN_VAI: Record<string, string> = { "Lam luong": "Làm lương", "Ra cong ca": "Giám sát", HCNS: "HCNS", KSNB: "KSNB", B2B: "B2B", "Dao tao": "Đào tạo", Duyet: "Quản lý duyệt", Admin: "Quản trị" };
const n = (x: unknown) => Number(x ?? 0).toLocaleString("vi-VN");
const gio = (s: string) => `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)} ${s.slice(11, 16)}`;
const ngay = (s: string) => Date.parse(`${s.slice(0, 10)}T00:00:00Z`) / 86_400_000;

/** Cham so voi han, dem theo NGAY LICH (chu he thong chot 30/12/2026); chua du 1 ngay thi tinh gio tu het ngay han. null = khong cham */
export function chamBaoLau(han: string, luc: string): string | null {
  const d = ngay(luc) - ngay(han);
  if (d <= 0) return null;
  if (d === 1) { const g = Math.floor((Date.parse(luc.replace(" ", "T") + "Z") - (ngay(luc) * 86_400_000)) / 3600_000); return g < 1 ? "dưới 1 giờ" : `${g} giờ`; }
  return `${d} ngày`;
}
const somBaoLau = (han: string, luc: string) => { const d = ngay(han) - ngay(luc); return d > 0 ? `${d} ngày` : null; };

export async function quyTrinhKy(db: D1Database, ky: string): Promise<{ ky: string; luc: string; khoa: boolean; tep: boolean; dang_tinh: boolean; moc: { k: string; han: string; xong_luc: string | null; cham: string | null }[]; buoc: BuocKy[] } | null> {
  const luc = nowVN(), k = await db.prepare("SELECT * FROM ky_luong WHERE ky = ?").bind(ky).first<any>();
  if (!k) return null;
  const pb = k.tham_so_ky as string | null, CT = "d.loai_nguoi IN ('2. CTV', '3. Trạm')";
  const s = (sql: string, ...b: unknown[]) => db.prepare(sql).bind(ky, ...b);
  const [mR, caR, dR, gR, lR, kR, eR, uR, dauR, cuoiR, tdR, pbR, tsR, hR, nsR, viec] = await Promise.all([
    s("SELECT moc, xong_luc, xong_boi, ghi_chu FROM ky_moc WHERE ky = ? AND xong_luc IS NOT NULL").all(),
    s("SELECT COUNT(*) AS so_ca, COUNT(DISTINCT ktv_id) AS so_nguoi, MAX(dong_bo_luc) AS luc, MAX(nguon = 'excel') AS tep FROM ca_ky WHERE ky = ?").first(),
    s(`SELECT COUNT(*) AS ct, SUM(d.km IS NULL) AS thieu_km, SUM(d.nguon = 'nguoi' AND d.km IS NOT d.km_may) AS km_nguoi, SUM(COALESCE(d.phan_loai, d.phan_loai_tngs) IS NULL) AS thieu_dv, SUM(d.trang_thai_ra = 'da_sua') AS da_sua, SUM(d.trang_thai_ra = 'giu_may') AS giu_may, SUM(d.trang_thai_ra = 'tu_chot') AS tu_chot,
        SUM(COALESCE(d.svip, 0) <> 0) AS svip, SUM(d.loai_tru LIKE '9.%') AS trung, SUM(d.ds_tay IS NOT NULL) AS ds_tay, MAX(CASE WHEN d.trang_thai_ra IN ('giu_may', 'da_sua') THEN d.ra_luc END) AS ra_luc, MIN(CASE WHEN d.trang_thai_ra = 'tu_chot' THEN d.ra_luc END) AS tu_chot_luc,
        SUM(((${DK_CA.cong_ca}) OR (${DK_CA.nap_gas}) OR (${DK_CA.dieu_hoa}) OR (${DK_CA.doanh_thu}))) AS cho_cc, SUM(${DK_CA.km}) AS cho_km
       FROM danh_gia_ca d WHERE d.ky = ? AND ${CT}`).first(),
    s("SELECT COUNT(*) AS n, SUM(tra_loi IS NULL) AS cho, MAX(luc) AS luc FROM goi_y_ca WHERE ky = ?").first(),
    s("SELECT COUNT(*) AS ca, COUNT(DISTINCT ktv_id) AS nguoi, COUNT(DISTINCT CASE WHEN kpi IS NULL THEN ktv_id END) AS thieu_kpi, (SELECT COUNT(*) FROM luong_nguoi WHERE ky = ?1) AS ln, (SELECT COUNT(*) FROM chi_tra WHERE ky = ?1) AS chi FROM luong_ca WHERE ky = ?1").first(),
    s("SELECT COUNT(*) AS n, SUM(json_extract(du_lieu,'$.hai_long') IS NULL) AS thieu_hl, SUM(json_extract(du_lieu,'$.bai_test') IS NOT NULL) AS co_test FROM kpi_dau_vao WHERE ky = ? AND nhom = 'LN'").first(),
    s("SELECT COUNT(*) AS khoan, COUNT(DISTINCT ktv_id) AS nguoi FROM khoan_ky WHERE ky = ? AND nguon NOT LIKE 'the_phat:%'").first(),
    db.prepare("SELECT email, ten, vai_tro FROM users WHERE trang_thai_duyet = 'Da duyet' ORDER BY ten, email").all(),
    s("SELECT hanh_dong, doi_tuong_moc AS moc, MIN(luc) AS luc FROM (SELECT hanh_dong, luc, CASE WHEN hanh_dong LIKE '%mốc' THEN doi_tuong END AS doi_tuong_moc FROM nhat_ky WHERE ky = ?) GROUP BY 1, 2").all(),
    s("SELECT hanh_dong, MAX(luc) AS luc, nguoi, ly_do FROM nhat_ky WHERE ky = ? GROUP BY hanh_dong").all(),
    s("SELECT * FROM tu_dong WHERE ky = ?").first(),
    db.prepare("SELECT nap_luc, nap_boi FROM tham_so_phien_ban WHERE ky_hieu_luc = ?").bind(pb).first(),
    db.prepare("SELECT MAX(luc) AS luc, nguoi FROM nhat_ky WHERE hanh_dong IN ('Sửa tham số', 'Sửa đơn giá mã dịch vụ') AND doi_tuong LIKE ?").bind(`${pb} · %`).first(),
    db.prepare("SELECT phien_ban, tao_luc FROM mo_hinh_dv ORDER BY tao_luc DESC LIMIT 1").first().catch(() => null),
    db.prepare("SELECT MAX(luc) AS luc, nguoi, ly_do FROM nhat_ky WHERE hanh_dong IN ('Sửa nhân sự', 'Thêm nhân sự') AND luc >= ?").bind(k.mo_luc).first(),
    demViec(db, ky, []),
  ]) as any[];
  const moc = new Map<string, any>((mR.results as any[]).map((x) => [x.moc, x])), dau = new Map<string, string>((dauR.results as any[]).filter((x) => !x.moc).map((x) => [x.hanh_dong, x.luc])), cuoi = new Map<string, any>((cuoiR.results as any[]).map((x) => [x.hanh_dong, x]));
  const cho: Record<string, number> = Object.fromEntries((viec.vai as any[]).flatMap((v) => v.nhanh.map((x: any) => [x.k, x.so])));
  const ca = caR as any, d = dR as any, g = gR as any, L = lR as any, kp = kR as any, kh = eR as any, td = tdR as any, tep = !!ca.tep, khoa = moc.has("chi_khoa"), ketQua = td ? JSON.parse(td.ket_qua) : {};
  const ten = new Map<string, string>((uR.results as any[]).map((x) => [String(x.email).toLowerCase(), x.ten || x.email])), goi = (x: string | null | undefined) => (x ? ten.get(x.toLowerCase()) ?? x : null);
  const lucTs = [pbR?.nap_luc, tsR?.luc].filter(Boolean).sort().pop() ?? null, dangTinh = !!(td?.bat && (td.buoc || td.yeu_cau));
  const daRa = d.da_sua + d.giu_may, choNguoi = (cho.nguoi_la ?? 0) + (cho.loai_nguoi ?? 0);

  /** so dang hien + con bao nhieu viec + co so chua (rong = chua bat dau) */
  const SO: Record<string, [string, number, boolean]> = {
    "1.1": [`${n(ca.so_ca)} ca`, 0, ca.so_ca > 0],
    "1.2": [choNguoi ? `còn ${n(choNguoi)} / ${n(ca.so_nguoi)} người` : `${n(ca.so_nguoi)} người`, choNguoi, ca.so_ca > 0],
    "2.1": [d.thieu_km ? `${n(d.ct - d.thieu_km)} / ${n(d.ct)} ca có km` : `${n(d.ct)} ca có km`, 0, d.ct > 0],
    "2.2": [d.thieu_dv ? `${n(d.ct - d.thieu_dv)} / ${n(d.ct)} ca có công ca` : `${n(d.ct)} ca có công ca`, 0, d.ct > 0],
    "2.3": [`${n(d.svip)} ca SVIP, ${n(d.trung)} ca trùng`, 0, d.ct > 0],
    "2.4": [L.thieu_kpi ? `${n(L.nguoi - L.thieu_kpi)} / ${n(L.nguoi)} người có KPI` : `${n(L.nguoi)} người có KPI`, 0, L.ca > 0],
    "2.5": [`${n(L.ca)} ca có tiền`, 0, L.ca > 0],
    "3.1": [d.cho_cc ? `còn ${n(d.cho_cc)} ca` : daRa ? `đã xem ${n(daRa)} ca` : d.tu_chot ? `máy chốt ${n(d.tu_chot)} ca` : "không còn ca", d.cho_cc ?? 0, d.ct > 0],
    "3.2": [d.cho_km ? `còn ${n(d.cho_km)} ca` : "không còn ca", d.cho_km ?? 0, d.ct > 0],
    "3.3": [g.cho ? `còn ${n(g.cho)} / ${n(g.n)} gợi ý` : g.n ? `đã trả lời ${n(g.n)}` : "không có gợi ý", g.cho ?? 0, d.ct > 0],
    "4.1": [cho.bai_test ? `còn ${n(cho.bai_test)} người` : kp.co_test ? `${n(kp.co_test)} người có điểm` : "chưa có điểm", cho.bai_test ?? 0, kp.co_test > 0],
    "4.2": [kh.khoan ? `${n(kh.khoan)} khoản, ${n(kh.nguoi)} người` : "chưa nhập khoản nào", 0, kh.khoan > 0],
    "4.3": [(() => { const x = [cho.the_phat ? `${n(cho.the_phat)} thẻ phạt` : "", cho.do_pha ? `${n(cho.do_pha)} khoản đò phà` : "", (cho.q3_duyet ?? 0) + (cho.q3_co ?? 0) ? `${n((cho.q3_duyet ?? 0) + (cho.q3_co ?? 0))} mục Q3` : ""].filter(Boolean); return x.length ? `chờ ${x.join(", ")}` : "không có khoản chờ duyệt"; })(), (cho.the_phat ?? 0) + (cho.do_pha ?? 0) + (cho.q3_duyet ?? 0) + (cho.q3_co ?? 0), true],
    "4.4": [`${n(L.ln)} người${moc.has("chot_bo_phan") ? "" : ", tạm tính"}`, 0, false], "5": ["", 0, false], "6": ["", 0, false],
    "7": [cho.phan_hoi ? `còn ${n(cho.phan_hoi)} phản hồi` : "", cho.phan_hoi ?? 0, false], "8": [L.chi ? `đã chi ${n(L.chi)} / ${n(L.ln)} người` : "", 0, false],
  };
  const nkCua = (b: BuocGoc) => b.may ? cuoi.get(b.nk[0]) ?? null : [...cuoi.values()].filter((x) => khopNk(b.nk, x.hanh_dong, null)).sort((a, z) => (a.luc < z.luc ? 1 : -1))[0] ?? null;
  const LUC: Record<string, string | null> = {};
  const DEM: Record<string, string | null> = { bai_test: cho.bai_test ? `${n(cho.bai_test)} người chưa có điểm` : null, hai_long: !tep && kp.thieu_hl ? `${n(kp.thieu_hl)} / ${n(kp.n)} người chưa có khảo sát` : null, nguoi: choNguoi ? `${n(choNguoi)} người chờ xác nhận` : null, khoan: kh.khoan ? null : "chưa nhập" };

  const buoc = SO_BUOC.map((b, i): BuocKy => {
    const m = MOC.find((x) => x.k === b.moc)!, mx = moc.get(b.moc), laMoc = ["4.4", "5", "6", "7", "8"].includes(b.k), [so, con, co] = SO[b.k], cu = nkCua(b), tuan = laMoc || b.k === "4.2" || b.k === "4.3";
    const han = hanApDung(ky, m, k.han_xac_nhan), hanGoc = hanMoc(ky, m.han);
    // xong: buoc danh dau tay theo moc; buoc con lai theo so viec con + da co so
    const xong = khoa || tep ? true : tuan ? !!mx && !con : co && !con;
    const hd = b.k === "2.1" || b.k === "2.2" || b.k === "2.3" ? dau.get("Máy đề xuất đánh giá ca") : b.k === "2.4" || b.k === "2.5" ? dau.get("Tính lương CTV / Trạm") : b.k === "1.1" ? dau.get("Kéo ca từ DVBH") : null;
    const xongLuc: string | null = !xong ? null : tep && !tuan ? null : tuan ? mx?.xong_luc ?? null
      : b.may ? hd ?? mx?.xong_luc ?? null : b.k === "1.2" ? nsR?.luc ?? mx?.xong_luc ?? null : b.k === "3.1" ? [d.ra_luc, d.tu_chot_luc].filter(Boolean).sort().pop() ?? null : b.k === "3.3" ? g.luc ?? null : cu?.luc ?? null;
    const thay = b.k === "3.1" && !tep ? d.tu_chot ?? 0 : 0;
    // may chot thay vi khong ai xem (chu he thong chot 30/12/2026): van la qua han
    const cham = tep ? null : xong ? (xongLuc ? chamBaoLau(han, xongLuc) : null) : chamBaoLau(han, luc);
    const truocXong = MOC.slice(0, MOC.indexOf(m)).every((x) => moc.has(x.k));
    const tt: TtBuocKy = xong && !thay ? "xong" : cham || thay ? "qua" : co || truocXong || (tuan && b.k !== "4.4" && !laMoc && ca.so_ca > 0) ? "dang" : "chua";
    const nguoiKm = cuoi.get("Nhập km"), nguoiSua = b.k === "2.1" ? d.km_nguoi : b.k === "2.2" ? d.da_sua : b.k === "2.3" ? d.ds_tay : 0;
    const kieu: BuocKy["kieu"] = tep && !laMoc ? "tep" : b.may ? (co ? "may" : "chua") : laMoc ? (mx ? "nguoi" : b.k === "4.4" && L.ln ? "may" : "chua") : (b.k === "1.2" || b.k.startsWith("3")) && con ? "may" /* con viec -> so dang dung van la so may de xuat */ : b.k === "1.2" ? (nsR?.luc ? "nguoi" : co ? "may" : "chua") : b.k === "3.1" ? (daRa ? "nguoi" : co ? "may" : "chua") : cu && cu.nguoi !== "Máy" ? "nguoi" : b.k.startsWith("3") && co ? "may" : "chua";
    const ng = kieu === "may" && !b.may && !laMoc ? null : b.k === "1.2" && nsR?.luc ? nsR : laMoc && mx ? { nguoi: mx.xong_boi, luc: mx.xong_luc, ly_do: mx.ghi_chu } : cu;
    const capNhat = kieu === "tep" ? ca.luc : b.k === "1.1" ? ca.luc : b.k === "3.1" && kieu === "nguoi" ? d.ra_luc : ng?.luc ?? (b.k === "3.2" || b.k === "3.3" || b.k === "3.1" ? cuoi.get("Máy đề xuất đánh giá ca")?.luc : b.k === "1.2" ? ketQua.nhan_su?.luc : null) ?? null;
    LUC[b.k] = capNhat;
    const gc = [tep ? "Kỳ nạp từ file lương làm tay đã chốt, app không tính lại các bước." : "", !tep && han !== hanGoc ? `Hạn gốc ${hanGoc.split("-").reverse().join("/")}, đã đổi thành ${han.split("-").reverse().join("/")}.` : "", !tep && k.mo_luc.slice(0, 10) > han && !tuan ? `Kỳ được mở ngày ${k.mo_luc.slice(0, 10).split("-").reverse().join("/")}, sau hạn của bước này.` : "", nguoiSua && !tep ? `Trong đó ${n(nguoiSua)} ca do người sửa hoặc nhập.` : "",
      daRa && b.k === "3.1" ? `Người đã xem ${n(daRa)} ca, trong đó sửa ${n(d.da_sua)}${d.ra_luc ? `, lần cuối ${gio(d.ra_luc)}` : ""}.` : "", b.k === "3.2" && con && nguoiKm ? `Người nhập km lần cuối ${gio(nguoiKm.luc)}: ${goi(nguoiKm.nguoi)}.` : "", b.k === "3.3" && con && g.n > g.cho ? `Người đã trả lời ${n(g.n - g.cho)} gợi ý.` : "", b.may && cu && cu.nguoi !== "Máy" && !tep ? `Lần tính gần nhất do ${goi(cu.nguoi)} bấm chạy.` : "", khoa && con ? `Kỳ đã khoá khi còn ${n(con)} việc chưa làm.` : "", b.moc === "chot_bo_phan" && b.k !== "4.1" && !mx && !tep ? "Bước này xong khi Làm lương đánh dấu mốc Chốt bộ phận." : "", b.may && dangTinh ? "Máy đang tính lại vì có thay đổi mới." : ""].filter(Boolean).join(" ");
    return { k: b.k, l: b.l, moc: b.moc, moc_so: MOC.indexOf(m) + 1, moc_ten: m.l, cach: b.cach, anh_huong: b.anh_huong, tre: b.tre, man: b.man, truoc: SO_BUOC[i - 1] ? `${SO_BUOC[i - 1].k} ${SO_BUOC[i - 1].l}` : null, sau: SO_BUOC[i + 1] ? `${SO_BUOC[i + 1].k} ${SO_BUOC[i + 1].l}` : null,
      so: so || (xong ? "đã xong" : "chưa làm"), con, tt, kieu, boi: kieu === "chua" ? null : kieu === "tep" ? "File lương làm tay" : kieu === "may" ? "Máy" : goi(b.k === "3.1" && cu?.nguoi === "Máy" ? null : ng?.nguoi), cap_nhat: kieu === "chua" ? null : capNhat, ly_do: kieu === "nguoi" ? ng?.ly_do ?? null : null,
      vai: b.vai.map((v) => ({ l: TEN_VAI[v], nguoi: (uR.results as any[]).filter((x) => x.vai_tro === v).map((x) => x.ten || x.email) })), han, xong_luc: xongLuc, cham, som: xong && xongLuc ? somBaoLau(han, xongLuc) : null, may_chot_thay: thay, ghi_chu: gc || null, vao: [] };
  });
  const lucTu = (t?: string): string | null => (!t ? null : t === "dvbh" ? ca.luc : t === "lk" ? ketQua.nhan_su?.luc ?? null : t === "ts" ? lucTs : t === "hoc" ? (hR as any)?.tao_luc ?? null : t.startsWith("nk:") ? cuoi.get(t.slice(3))?.luc ?? null : LUC[t] ?? null);
  buoc.forEach((x, i) => { x.vao = SO_BUOC[i].vao.map((v) => ({ l: v.l, o_dau: v.o_dau, duong: v.duong ?? null, ai: v.ai, luc: lucTu(v.tu), thieu: v.thieu ? DEM[v.thieu] ?? null : null })); });
  // moc "Máy tính" duoc ghi lai moi lan tinh -> dung lan tinh XONG DAU TIEN de xet dung han
  const cacMoc = MOC.map((m) => { const x = moc.get(m.k), xl = x ? (m.k === "may_tinh" ? dau.get("Tính lương CTV / Trạm") ?? x.xong_luc : x.xong_luc) : null, han = hanApDung(ky, m, k.han_xac_nhan); return { k: m.k, han, xong_luc: xl, cham: tep ? null : chamBaoLau(han, xl ?? luc) }; });
  return { ky, luc, khoa, tep, dang_tinh: dangTinh, moc: cacMoc, buoc };
}

/** '@moc' = danh dau / bo danh dau moc do · '*chu' = hanh dong bat dau bang chu */
export const khopNk = (nk: string[], hanhDong: string, doiTuong: string | null) =>
  nk.some((x) => (x[0] === "@" ? /đánh dấu/i.test(hanhDong) && doiTuong === x.slice(1) : x[0] === "*" ? hanhDong.startsWith(x.slice(1)) : x === hanhDong));

export interface LanDoi { luc: string; boi: string; viec: string; truoc: string | null; sau: string | null; vi_sao: string | null }
const NHAN_SO: Record<string, string> = { so_ca: "ca", so_nguoi: "người", can_ra: "ca cần xem", ca_co_canh_bao: "ca có cảnh báo", so_dong: "dòng", ca_doi: "ca đổi" };
const tomSo = (s: string | null): string | null => { try { const o = JSON.parse(s ?? "null"); if (!o || typeof o !== "object" || Array.isArray(o)) return null; const x = Object.entries(NHAN_SO).filter(([a]) => typeof o[a] === "number").map(([a, l]) => `${n(o[a])} ${l}`); return x.length ? x.join(", ") : null; } catch { return null; } };

/** Cac lan doi cua 1 buoc, moi nhat truoc. Khong dua so tien. "Vi sao" cua lan may chay = thao tac gan nhat cua nguoi tu lan may chay truoc, khong co thi la lich hang ngay */
export async function lichSuBuoc(db: D1Database, ky: string, buoc: string, toiDa = 40): Promise<LanDoi[] | null> {
  const b = SO_BUOC.find((x) => x.k === buoc);
  if (!b) return null;
  const [a, u] = await db.batch([
    db.prepare("SELECT luc, nguoi, hanh_dong, doi_tuong, sau, ly_do FROM nhat_ky WHERE ky = ? ORDER BY id").bind(ky),
    db.prepare("SELECT email, ten FROM users"),
  ]);
  const het = a.results as any[], ten = new Map((u.results as any[]).map((x) => [String(x.email).toLowerCase(), x.ten || x.email])), ra: LanDoi[] = [], cu = new Map<string, { so: string | null; i: number }>();
  het.forEach((x, i) => {
    if (!khopNk(b.nk, x.hanh_dong, x.doi_tuong)) return;
    const so = tomSo(x.sau), t = cu.get(x.hanh_dong);
    let vi: string | null = x.ly_do;
    if (!vi && x.nguoi === "Máy") { const y = het.slice((t?.i ?? -1) + 1, i).filter((z) => z.nguoi !== "Máy").pop(); vi = y ? `Sau khi ${ten.get(String(y.nguoi).toLowerCase()) ?? y.nguoi}: ${y.hanh_dong}` : t ? "Máy chạy theo lịch hoặc tính lại" : "Lần chạy đầu của kỳ"; }
    ra.push({ luc: x.luc, boi: x.nguoi === "Máy" ? "Máy" : ten.get(String(x.nguoi).toLowerCase()) ?? x.nguoi, viec: x.hanh_dong, truoc: t?.so ?? null, sau: so, vi_sao: vi });
    cu.set(x.hanh_dong, { so, i });
  });
  return ra.reverse().slice(0, toiDa);
}
