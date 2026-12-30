# Kế hoạch đưa app Tính lương lên bản thật cho kỳ T12 (TDH-060, bản 2, 30/12/2026)

**Bản 2 (30/12/2026):** chủ hệ thống chọn hướng tự động 100%, người chỉ sửa / bổ sung sau; T10, T11 lên bản thật trước để đánh giá luồng. Phần này thay Đợt 1–4 bên dưới: deploy v0.029 → nạp dữ liệu nền → mở kỳ T10, T11 cho máy tự chạy. T12 mở sau khi đánh giá.

**Trạng thái: v0.029 đã lên bản thật 30/12/2026, T10 và T11 tự chạy xong. Kỳ T12 đã mở 30/12/2026 lúc 21:10, máy tính xong lần đầu lúc 21:14.** Việc này đụng tiền lương (loại 3) nên phải có Giám đốc duyệt trên Mây trước Đợt 2.

## Hiện trạng (đếm trực tiếp ngày 29/12/2026)
| Mục | Bản thật | Bản ở máy |
|---|---|---|
| Phiên bản | v0.018 | v0.028 (phần 5/7 đang làm) |
| Cấu trúc dữ liệu | tới 0015 | tới 0021 |
| Nhân sự, ca, kỳ lương, tham số, bảng tra | 0 dòng | Đủ T10, ca T11, ca T12 chạy thử |
| Khoá DVBH, Linh kiện, Lada, Google | Đã đặt | — |
| Cổng DVBH (ca, hẹn lịch) | Đã chạy (hỏi không có khoá thì trả 401) | Chưa thử phần KPI bằng khoá thật |
| Gửi mail | Chế độ thử | Chế độ thử |

## Phạm vi kỳ T12
- **Lên bản thật:** lấy ca DVBH, nhân sự, km, máy học dịch vụ, ca chờ xác nhận có hạn, danh sách theo ca, KPI, tính lương CTV / Trạm, tạm tính, chốt, khoá kỳ.
- **Chưa làm trong đợt này:** Q3 tự động (phần 6) và tìm km online (phần 7). Q3 vẫn nhập tay / nạp file; km thiếu thì người điền. Làm sau ngày 15/01.
- **Không nạp chính sách Q3 lên bản thật trong đợt này.** Khoá Lada đã đặt; có thêm chính sách là lịch 06:15 tự kéo đơn (hiện 0 đơn, 0 lượt kéo).

## Các đợt
| Đợt | Khi nào | Ai | Làm gì | Xong khi |
|---|---|---|---|---|
| **0. Duyệt và đầu vào** | 30/12 | Chủ hệ thống | Khai và xin duyệt trên Mây; gửi các file ở mục "Cần chủ hệ thống" | Có mã MAY đã duyệt |
| **1. Hoàn tất ở máy** | 30/12 | Claude | Thử KPI với cổng DVBH thật, xong phần 5. Chạy trọn T12 trên bản sao từ dữ liệu trống, đúng thứ tự của Đợt 3 | Typecheck, build đạt; T10 tính lại không đổi 142 / 142 người; T12 chạy hết các bước |
| **2. Lên bản mới** | 30/12 – 31/12 | Claude, khi có mã MAY | Sao lưu dữ liệu thật → chạy 0016–0021 → commit, deploy từ bản sạch | Web hiện phiên bản mới, đủ 21 đợt cấu trúc, đường API chưa đăng nhập trả 401 |
| **3. Nạp nền** | 31/12 | Claude nạp, Làm lương kiểm | Theo đúng thứ tự ở mục dưới | T10 trên bản thật khớp 0đ với bảng đã chốt, từng người |
| **4. Mở kỳ T12, chạy nháp** | 31/12 – 01/01 | Làm lương | Mở kỳ → Lấy ca → Máy đề xuất → Tính lương. Ngày 01/01 bấm Lấy lại ca để đủ ca cuối tháng | Có đủ ca, không còn người thiếu loại, danh sách chờ xác nhận đã hiện |
| **5. Chạy thật** | 01/01 – 15/01 | Theo vai trò | 8 mốc ở mục dưới | Chi ngày 15/01, khoá kỳ |

## Thứ tự nạp ở Đợt 3
Bản thật đang trống nên các file nạp không đè gì. Trước mỗi bước đếm lại; bảng đã có dữ liệu thì dừng.
1. Tham số và đơn giá T10, rồi bảng ngưỡng KPI, bảng km và bảng tra T11.
2. Nhân sự T10 (nạp trước, vì file này xoá bảng nhân sự rồi ghi lại), sau đó mới bấm Cập nhật từ Linh kiện.
3. Người làm lương xem 50 người khác loại và 23 người khác email giữa hai app. Loại quyết định thuế, email quyết định nơi nhận bảng lương.
4. Ca và bảng lương T10 đã chốt, tạm tính T10; ca T11 làm mẫu học. Cho máy học.
5. Màn Đối chiếu T10 phải ra 0đ. Khác 0đ thì dừng, không mở T12.
6. Tạo phiên bản tham số T12 từ bản trước, nạp quy tắc gán tài khoản chung về người thật.

## Chạy thật kỳ T12 (01/2027)
| Hạn | Mốc | Vai trò |
|---|---|---|
| 01/01 | Nhận dữ liệu | Làm lương |
| 02/01 | Máy tính | Làm lương |
| 04/01 | Rà ngoại lệ. Hết hạn thì máy tự chốt theo đề xuất; ca thiếu km hoặc chưa có đề xuất thì không tự chốt | Rà công ca |
| 09/01 | Chốt bộ phận (cần đủ KPI, đủ khoản) | Làm lương |
| 11/01 | HCNS kiểm | HCNS |
| 12/01 | Trình EO | Làm lương |
| 14/01 | Gửi bảng lương, nhận khiếu nại | Làm lương |
| 15/01 | Chi, khoá kỳ | Làm lương |

Lần chạy thử T12 ngày 28/12 có khoảng 1.541 ca cần người xem, gồm 128 ca máy không tự chốt được. Hạn rà ngày 04/01 rơi ngay sau nghỉ lễ và Chủ nhật, nên cần giao người rà từ 31/12 hoặc lùi hạn ngay khi mở kỳ.

## Điều kiện dừng
- **Trước khi lên bản mới:** chưa có duyệt trên Mây thì không deploy.
- **Sau khi nạp nền:** T10 khác 0đ thì không mở T12.
- **Ngày 09/01, chọn số để chi:** app tính lương CTV / Trạm T12 song song với file tay. Mọi khoản lệch đều giải thích được thì chi theo app; còn khoản chưa giải thích được thì chi theo file tay (đúng kế hoạch gốc).
- Lý do giữ file tay: T11 mới so được phần tính từ ca, chưa so được KPI, các khoản và số trả cuối. Khi máy tự quyết mà chưa ai rà, tổng T11 lệch −2,41%; rà xong ca máy đưa ra còn −0,36%, vẫn có 26 / 142 người lệch trên 2%.

## Cách lùi lại
- **Mã:** đưa Worker về v0.018. Các thay đổi 0016–0021 chỉ thêm cột, thêm bảng nên bản cũ vẫn đọc được; vẫn phải thử điều này ở Đợt 1.
- **Dữ liệu:** khôi phục từ bản sao lưu trước Đợt 2 và trước Đợt 3. Bản sao lưu có dữ liệu lương thật: để ngoài kho Git, chủ hệ thống chép lên Drive công ty.
- **Mail:** giữ chế độ thử tới khi chủ hệ thống cho phép gửi thật, trước ngày 14/01.

## Cần chủ hệ thống
| # | Việc | Cần trước | Nếu thiếu |
|---|---|---|---|
| 1 | Duyệt trên Mây, gửi mã MAY | 30/12 | Không lên được bản mới, T12 làm tay |
| 2 | Bảng lương T11 theo người đã chốt | 31/12 | Không so được KPI và số trả cuối, phải giữ file tay song song |
| 3 | Tạm tính trạm T11 | 31/12 | Không tính được phần chênh lệch kỳ trước của Trạm |
| 4 | File chỉ tiêu KPI T12 chưa có ở DVBH: đào tạo, bài test, 5 chỉ tiêu điều hoà | 05/01 | Không chốt được bộ phận |
| 5 | Danh sách email và vai trò người dùng (Làm lương, Rà công ca, HCNS, KSNB…) | 31/12 | Chỉ Admin vào được |
| 6 | Thêm 2 địa chỉ đăng nhập ở Google Console, bật Gmail API nếu chưa làm | 10/01 | Không gửi được bảng lương từ app |

## Còn cần chốt
1. **Số để chi kỳ T12.** A: chạy song song, ngày 09/01 mới chọn. B: chi thẳng theo app. Đề xuất **A**.
2. **Giờ chờ linh kiện trong KPI.** A: từ lúc đặt đơn tới lúc KTV nhận, app tự lấy (127 / 136 người T10 lệch ≤ 1 điểm). B: nạp số tay như T10 (131 / 136). Đề xuất **A**, vì số tay có giá trị vô lý, ví dụ ca tháng 10 ghi chờ 200 ngày. Đổi cách tính KPI nên cần nêu trong phần duyệt.
3. **Q3 kỳ T12.** A: nhập tay như cũ. B: bật tự động. Đề xuất **A**, làm phần 6 sau 15/01.
4. **Hạn rà ngoại lệ.** A: giữ 04/01, giao người rà từ 31/12. B: lùi sang 06/01. Đề xuất **B**.
