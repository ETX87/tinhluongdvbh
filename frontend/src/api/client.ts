import { boXemNhu, docXemNhu, HEADER_XEM_NHU } from "../lib/xemNhu";
export class ApiLoi extends Error {
  constructor(public status: number, public ma: string, public chiTiet?: unknown) { super(ma); }
}

const THONG_DIEP: Record<string, string> = {
  CHUA_DUOC_CAP_QUYEN: "Tài khoản chưa được cấp quyền cho app này.",
  KHONG_DU_QUYEN: "Vai trò của bạn không được làm thao tác này.",
  KHONG_TU_HA_QUYEN: "Không tự hạ quyền / khoá chính mình — nhờ Quản trị khác.",
  CAN_IT_NHAT_1_ADMIN: "Hệ thống phải còn ít nhất 1 Quản trị.",
  CAN_CHON_VAI_TRO: "Chọn vai trò trước khi duyệt tài khoản.",
  DA_CO_TAI_KHOAN: "Email này đã có tài khoản.",
  EMAIL_SAI: "Email không hợp lệ.",
  KY_SAI: "Kỳ không hợp lệ.",
  KY_DA_CO: "Kỳ này đã mở rồi.",
  KY_CHUA_MO: "Kỳ này chưa mở.",
  CHUA_CO_KHOA_DVBH: "Chưa có khoá cổng DVBH cho app lương — DVBH cần mở cổng /api/partner/tinh-luong và cấp khoá (xem màn Nguồn dữ liệu).",
  DVBH_CHUA_MO_CONG: "DVBH chưa mở cổng /api/partner/tinh-luong.",
  DVBH_HTTP_401: "DVBH từ chối khoá của app lương — báo Quản trị kiểm khoá.",
  DVBH_THIEU_DONG: "DVBH có ca thay đổi trong lúc kéo nên thiếu dòng — chưa ghi gì, bấm lấy lại.",
  DVBH_KHONG_CO_CA: "DVBH không trả ca nào của kỳ này — chưa ghi gì.",
  DVBH_KHONG_KET_NOI: "Không kết nối được DVBH, thử lại sau vài phút.",
  CHUA_CO_KHOA_LINHKIEN: "Chưa có khoá đọc app Linh kiện — báo Quản trị.",
  LINHKIEN_HTTP_401: "App Linh kiện từ chối khoá — báo Quản trị kiểm khoá.",
  LINHKIEN_KHONG_KET_NOI: "Không kết nối được app Linh kiện, thử lại sau vài phút.",
  LINHKIEN_TRONG: "App Linh kiện không trả người nào — chưa ghi gì.",
  LINHKIEN_THIEU_NGUOI: "App Linh kiện trả ít người bất thường — chưa ghi gì.",
  LINHKIEN_LOI: "Cập nhật nhân sự bị lỗi — chưa ghi gì.",
  CON_CHO_XAC_NHAN: "Còn ca chưa xác nhận nên chưa chốt được. Xử lý ở màn Rà ngoại lệ, hoặc ghi lý do vào ô Ghi chú để chốt luôn.",
  HAN_SAI: "Hạn phải là ngày từ hôm nay trở đi.",
  DA_CHOT_BO_PHAN: "Mốc Chốt bộ phận đã xong. Bỏ đánh dấu mốc đó trước khi đổi hạn.",
  KPI_CHUA_DU: "KPI chưa đủ nên chưa chốt được. Nạp thêm ở màn KPI, hoặc ghi lý do vào ô Ghi chú để chốt luôn.",
  KPI_DA_KHOA: "Đầu vào KPI của kỳ này đã khoá.",
  CHUA_CO_BANG_KPI: "Phiên bản tham số của kỳ chưa có bảng ngưỡng KPI.",
  DVBH_LOI: "Kéo ca từ DVBH bị lỗi — chưa ghi gì.",
  KY_NAP_TU_FILE: "Kỳ này nạp từ file Excel đã chốt để đối chiếu — không kéo đè.",
  CHUA_CO_THAM_SO: "Kỳ này chưa gắn phiên bản tham số.",
  CAN_LY_DO: "Cần nhập lý do.",
  CA_THIEU_SO: "Ca thiếu km hoặc chưa có dịch vụ. Nhập km, chọn dịch vụ trước rồi mới chốt được.",
  KY_DA_KHOA: "Kỳ đã chi lương / khoá — không sửa được nữa.",
  DU_LIEU_LOI: "File / dữ liệu có dòng lỗi — chưa nạp gì.",
  QUA_NHIEU_DONG: "Tối đa 5.000 dòng mỗi lần nhập.",
  SO_TIEN_SAI: "Số tiền phải lớn hơn 0 và không quá 5 triệu.",
  CAN_BANG_CHUNG: "Cần link ảnh vé / biên lai hoặc mô tả.",
  KHONG_TIM_THAY_CA: "Không thấy mã ca này trong kỳ.",
  MOC_CHUA_XONG: "Kỳ chưa tới bước được gửi.",
  HEN_GIO_QUA_KHU: "Giờ hẹn đã qua.",
  CHUA_KET_NOI_GMAIL: "Chưa kết nối hộp thư gửi Gmail.",
  CHUA_CO_BANG_LOI_LK: "Chưa có bảng lỗi linh kiện trong phiên bản tham số của kỳ.",
  CHUA_CO_DE_XUAT: "Kỳ này chưa chạy Máy đề xuất.",
  LINK_HET_HAN: "Link đã hết hạn hoặc không đúng.",
  QUA_HAN: "Đã quá hạn phản hồi.",
  QUA_NHIEU: "Đã gửi quá nhiều lần.",
  KHONG_DUOC: "Không thực hiện được.",
  DA_CO: "Đã có.",
  CHUA_CO_CHINH_SACH: "Kỳ này chưa có chính sách Q3 — tạo ở Tham số › Chính sách Q3.",
  CHUA_CO_DON_Q3: "Chưa kỳ nào có đơn Q3 để tính thử — kéo đơn ở Kỳ lương › Q3 doanh thu trước.",
  CHUA_CO_BANG_GIA_Q3: "Kỳ tính thử chưa có bảng giá Q3 — tạo ở Tham số › Bảng giá Q3.",
  CHUA_GUI_DUOC: "Chưa gửi duyệt được.",
  CHUA_DUYET_DUOC: "Chưa duyệt được, đã tải lại số mới.",
  CO_DA_DOI: "Số liệu của cờ vừa đổi, đã tải lại — xem lại rồi xử lý.",
  DANG_KEO: "Đang có người (hoặc máy) kéo kỳ này, chờ vài phút.",
  CHUA_CO_KHOA_LADA: "Chưa có khoá đọc Lada cho app này — báo Quản trị.",
  LADA_HTTP_401: "Lada từ chối khoá đọc (sai hoặc hết hạn) — báo Quản trị.",
  LADA_HTTP_403: "Khoá đọc Lada không có quyền xuất đơn — báo Quản trị.",
  LADA_HTTP_429: "Lada đang bận, thử lại sau vài phút.",
  LADA_KHONG_KET_NOI: "Không kết nối được Lada, thử lại sau vài phút.",
  LADA_FILE_HONG: "File Lada trả về không đọc được — chưa ghi gì.",
  LADA_DOI_COT: "Lada đã đổi tên cột trong file xuất — chưa ghi gì, báo Quản trị.",
  LADA_THIEU_MA_TINH: "Tỉnh trong chính sách chưa có mã Lada.",
  KHONG_THAY_CA: "Không thấy ca này trong kỳ.",
  NGOAI_KHU_VUC: "Có ca không thuộc khu vực của bạn. Quản trị đổi khu vực ở màn Tài khoản.",
  SO_CA_GIAM: "Số ca DVBH trả về giảm bất thường nên máy giữ dữ liệu cũ. Kiểm DVBH rồi bấm Lấy lại ca.",
  MAT_KET_NOI: "Mất kết nối giữa chừng, tải lại trang để xem số mới nhất.",
  DANG_XEM_NHU: "Đang xem như người khác nên không ghi được. Thoát xem rồi làm.",
  XEM_NHU_SAI: "Không còn tài khoản này, bấm Thoát xem.",
  LOI_HE_THONG: "Máy gặp lỗi ở bước này.",
  LADA_LOI: "Kéo từ Lada bị lỗi — chưa ghi gì.",
};
export const loiVN = (e: unknown) => {
  if (e instanceof ApiLoi) return (THONG_DIEP[e.ma] ?? e.ma) + (e.chiTiet ? ` (${String((e.chiTiet as any)?.chi_tiet ?? (e.chiTiet as any)?.ky ?? "")})` : "");
  return String((e as Error)?.message ?? e);
};

async function goi<T>(method: string, path: string, body?: unknown, that = false): Promise<T> {
  // xem nhu nguoi khac: chan ghi ngay tai day (ke ca cong /p/ khong qua dang nhap), may chu chan them 1 lop
  const nhu = that ? null : docXemNhu();
  if (nhu && method !== "GET" && path !== "/auth/logout") throw new ApiLoi(403, "DANG_XEM_NHU");
  if (path === "/auth/logout") boXemNhu();
  const res = await fetch(`/api${path}`, {
    method, credentials: "include",
    headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(nhu ? { [HEADER_XEM_NHU]: encodeURIComponent(nhu) } : {}) },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const j = await res.json().catch(() => null);
  // mang dut giua luc tai: ma 200 nhung than hong -> bao loi (react-query tu thu lai), KHONG tra {} lam trang trang
  if (res.ok && j === null) throw new ApiLoi(0, "MAT_KET_NOI");
  if (!res.ok) throw new ApiLoi(res.status, (j as any)?.error ?? `HTTP_${res.status}`, j ?? {});
  return j as T;
}
export const api = {
  get: <T>(p: string) => goi<T>("GET", p),
  /** doc bang tai khoan that, ke ca khi dang xem nhu nguoi khac (chon nguoi khac de xem) */
  docThat: <T>(p: string) => goi<T>("GET", p, undefined, true),
  post: <T>(p: string, b?: unknown) => goi<T>("POST", p, b ?? {}),
  put: <T>(p: string, b?: unknown) => goi<T>("PUT", p, b ?? {}),
  del: <T>(p: string) => goi<T>("DELETE", p),
};
