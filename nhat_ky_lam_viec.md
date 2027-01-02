# Nhật ký làm việc – Tính lương BO Bảo hành

## 2027-01-02 – TDH-060 · v0.038 · Quản trị xem app như từng người, từng vai trò (chỉ xem, đã lên bản thật)

**Yêu cầu nguyên văn:** "thêm chức năng cho phép admin test theo vai trò của từng vị trí trong hệ thống" · "test chỉ xem, không thay đổi nên ko vi phạm phân quyền" · "admin cần biết màn hình thực tế cho các vai trò => ví dụ chọn Nguyễn Văn A => vai trò GS => sẽ xem đc thực tế Nguyễn Văn A đang nhìn như thế nào"
**Đã làm:** `backend/src/lib/xemNhu.ts`, `middleware/session.ts`, `routes/auth.ts`; `frontend/src/lib/xemNhu.ts`, `components/XemNhu.tsx`, `api/client.ts`, `App.tsx`, `AppShell.tsx`, `TaiKhoan.tsx`. Không đổi quyền của vai trò nào, không đổi cơ sở dữ liệu.
- **Who:** chỉ Quản trị. **When:** bất kỳ lúc nào. **Where:** bấm tên mình › Xem như người khác; hoặc Hệ thống › Tài khoản › nút Xem như. **What:** app hiện đúng menu, nút, khu vực, số việc của người hoặc vai trò đã chọn; không ghi được gì. **Why:** Quản trị làm được mọi việc nên không thấy được người khác đang nhìn thấy gì.
- **How:** chọn người, hoặc chọn vai trò (Giám sát chọn thêm khu vực) khi chưa có tài khoản. Dải đen trên cùng ghi đang xem như ai, có nút Đổi, Thoát xem. Theo từng tab trình duyệt.
**Kiểm thử:** 642 / 642: 8 vai trò × 9 màn đọc giống tài khoản thật của vai trò đó; giám sát chỉ thấy ca khu vực mình; 55 đường ghi × 10 kiểu xem đều bị chặn, dữ liệu trước và sau trùng mọi bảng so (trừ bảng trạng thái máy tự chạy); vai trò khác giả làm Quản trị không được; người chưa duyệt, đã khoá hiện đúng màn chờ. Giao diện 1440 và 390px; typecheck, build đạt.
**Lên bản thật 02/01/2027 lúc 21:43** (chủ hệ thống: "Đồng ý deploy"; chưa có mã MAY để ghi): sao lưu `.tmp/sao_luu/truoc_v0038_20270102.sql` (199 MB, 12 bảng trùng số dòng với bản thật, đã khôi phục thử, kèm mốc khôi phục Cloudflare) → deploy commit `948c4c2` từ bản sạch, Version `fe9ee32f`; không có migration.
**Đã kiểm bản thật:** file web trùng bản dựng, đúng v0.038; chưa đăng nhập mà gửi yêu cầu xem như người khác vẫn bị 401; số người, tổng lương T10, T11, T12 không đổi. Chưa xem được các màn sau khi đăng nhập trên bản thật.
**Lùi lại nếu cần:** Version trước `e5a02d67` (v0.037).
**Giới hạn:** bộ lọc, cột bảng đã lưu là của trình duyệt Quản trị, không phải của người kia. Trang CTV / Trạm (link riêng) chưa nằm trong danh sách chọn.

## 2027-01-02 – TDH-072 · 3TNV-2601402 · Xếp nốt 1 tài khoản PTDV không tính Q3, kiểm máy tự chạy trên bản thật (dữ liệu, không sửa code)

**Yêu cầu nguyên văn:** "Không tính Q3"
**Đã làm:** thêm 1 tài khoản vào diện không tính Q3 kỳ 202612, kèm căn cứ và 1 dòng nhật ký (người ghi "Claude (chủ hệ thống duyệt)").
- **Who:** KTV Kinh doanh. **When:** từ kỳ 12. **Where:** Tham số › Chính sách Q3 › Người xử lý riêng. **What:** đơn của tài khoản này không tính Q3. **Why:** cùng diện 3 tài khoản đã chốt 31/12, đang chặn duyệt. **How:** sửa được ở màn đó trước khi duyệt.
**Kiểm bản thật (02/01/2027, phần còn chưa kiểm của v0.037):**
- Lấy ca chạy lúc 05:00 hai ngày liền, không lỗi. T12 có 18.489 ca, ca cuối 23:58 ngày 31/12; lưu 5.335 ca bị bỏ kèm lý do. Ca cuối tháng vào đủ sáng 02/01 như dự kiến.
- Kéo đơn Lada chạy lúc 06:15 hai ngày liền, không lỗi: 1.934 đơn, 1.905 đơn có mã ca, 1.878 đơn khớp tiền DVBH.
- Tính Q3 bằng mã v0.037 trên số liệu bản thật: 3 người đạt, mọi phép giải thích khớp, 7 đơn không tính.
**Còn chặn duyệt Q3:** 21 cờ (19 ca lệch tiền Lada với DVBH, 2 người sát ngưỡng).
**Còn tồn ở T12:** 1.746 ca chờ rà, 242 gợi ý, hạn 23:59 ngày 04/01/2027, chưa ai rà; 20 ca CTV / Trạm thiếu km; khảo sát hài lòng mới có ở 5 / 141 người; chưa có điểm bài test, chưa nhập khoản nào; mới có 2 tài khoản Quản trị.
**Chưa kiểm:** các màn sau khi đăng nhập trên bản thật.

## 2026-12-31 – TDH-072 · 3TNV-2601402 · Nạp chính sách, bảng giá, người nhận Q3 kỳ 12 lên bản thật (dữ liệu, không sửa code)

**Yêu cầu nguyên văn:** "Đồng ý nạp"
**Đã làm:** nạp cho kỳ 202612: bảng giá T7.2026 (2.540 mã, tách tiền theo giá Đồng Hành), bộ chính sách theo 13 câu đã chốt, 10 tài khoản khai riêng kèm căn cứ. Nạp bằng file `seed/nap-q3-202612.sql` (không commit); người nạp ghi là "Claude (chủ hệ thống duyệt)", có 1 dòng nhật ký.
- **Who:** Làm lương xử lý cờ và gửi; Quản lý duyệt duyệt. **When:** máy kéo đơn Lada 06:15 mỗi ngày, bắt đầu 01/01/2027. **Where:** Kỳ lương › Q3 doanh thu; sửa ở Tham số › Chính sách Q3, Bảng giá Q3. **What:** Q3 kỳ 12 do máy tính, phải duyệt mới vào lương, hết nhập tay được. **Why:** chạy thử và đối chiếu trước khi chi 15/01. **How:** xử lý cờ, gửi duyệt sau khi kéo đơn lần đầu của tháng 1.
**Phạm vi:** T10, T11 không đổi. Các kỳ sau dùng lại bộ này cho tới khi có bản mới.
**Đã kiểm:** thử trên bản sao trước (chính sách hợp lệ, giải thích khớp mọi người, 1.861 đơn tính, 6 đơn không tính); sau khi nạp so từng dòng bản thật với bản sao: trùng cả 4 bảng; giá trùng file Excel 2.540 / 2.540 mã.
**Chưa kiểm:** kéo đơn Lada trên bản thật (chưa có đơn nào).
**Còn dở:** 1 tài khoản PTDV có tiền chưa xếp, đang bật cờ chặn duyệt; đối chiếu Q3 kỳ 12 với file tay rồi báo cáo.
**Lùi lại nếu cần:** xoá dòng kỳ 202612 ở `q3_chinh_sach`, `q3_nguoi`, `gia_q3`, `gia_q3_ky` thì về nhập tay như cũ (trước nạp các bảng này trống).

## 2026-12-31 – TDH-060 · TDH-072 · v0.037 · Lên bản thật v0.035 đến v0.037

**Yêu cầu nguyên văn:** "Đồng ý deploy" (chưa có mã MAY để ghi)
**Đã làm:** sao lưu `.tmp/sao_luu/truoc_v0037_20261231.sql` (192 MB, 12 bảng trùng số dòng với bản thật, đã khôi phục thử, kèm mốc khôi phục Cloudflare) → migration `0024_ca_bo_qua` (chỉ thêm bảng) → deploy commit `01bfcbd` từ bản sạch, sau 17:03, Version `e5a02d67`.
- **Who:** mọi vai trò. **When:** từ 31/12/2026. **Where:** Tiến độ kỳ, trang ca, Ca của kỳ, Q3 doanh thu. **What:** diễn giải từng bước (v0.035), kết luận từng ca và ca bị bỏ (v0.036), đọc mã ca Lada ở cột mới, thử việc theo văn bản, giải thích Q3 (v0.037). **Why:** minh bạch cách tính trước khi chi T12. **How:** xem các mục bên dưới.
**Đã kiểm:** file web trùng bản dựng, đúng v0.037; đường API chưa đăng nhập trả 401, dev-login 404; T10, T11, T12 không đổi số ca, số người, tổng lương.
**Chưa kiểm:** các màn sau khi đăng nhập trên bản thật; bước lấy ca mới (có lưu ca bị bỏ) với DVBH thật. Bước này chạy lần đầu lúc 05:00 ngày 01/01/2027, hoặc sớm hơn nếu bấm "Chạy lại từ đầu". Lỗi thì máy giữ số cũ và báo ở Tiến độ kỳ.
**Ghi nhận:** lấy ca lúc 05:00 sáng 31/12 ra đúng số cũ (17.560 ca, thêm 0). Chiều 31/12 DVBH có ca mới nhất lúc 15:01, nên có vẻ DVBH nhận ca mới mỗi ngày một lần khoảng 15:00 (chưa xác nhận với bên DVBH). Nếu đúng vậy, ca hoàn thành sau 15:00 ngày 31/12 phải tới lần lấy sáng 02/01/2027 mới vào app.
**Chưa nạp:** chính sách và bảng giá Q3 kỳ 12, chờ chủ hệ thống cho phép riêng.
**Lùi lại nếu cần:** Version trước `b4cbfb47` (v0.034); bảng mới để nguyên không ảnh hưởng.

## 2026-12-31 – TDH-072 · 3TNV-2601402 · v0.037 · Giải thích cách tính từng chỉ số Q3 trên web (chưa deploy)

**Yêu cầu nguyên văn (phiên điều phối chuyển lời chủ hệ thống 31/12/2026):** "chốt 13 điểm. tuy nhiên, khi tính toán cần minh bạch giải thích cách tính cho từng chỉ số trên web"
**Đã làm:** `lib/giaiThichQ3.ts` (mới), `lib/tinhQ3.ts` (trả thêm căn cứ, không đổi cách tính), `routes/q3Don.ts` (`GET /q3-giai-thich`), `components/NguoiQ3.tsx`, `DuyetQ3.tsx`, `pages/Q3DoanhThu.tsx`.
- **Who:** ai đang xem được số Q3 thì xem được phép tính, quyền không đổi. **When:** suốt kỳ, cả sau khi duyệt. **Where:** Kỳ lương › Q3 doanh thu, tab Người và tab Duyệt.
- **What:** bấm vào doanh thu, nhóm hàng, bậc, thưởng mốc, Q3 hoặc tổng cả kỳ ra phép tính bằng số thật: người nhận, đơn được tính và không tính, tách từng đơn, vùng và bậc, tiền theo bậc, thưởng mốc, cờ; mỗi bước có lý do và nguồn. **Why:** người duyệt phải tự kiểm được từng số.
- **How:** bấm số có gạch chân chấm; ở bước 2 mở "Từng đơn được tính" để xem từng đơn.
**Không lệch số:** lời giải thích viết từ chính kết quả của hàm tính, máy tự cộng lại các dòng; lệch thì hiện khung đỏ, không giấu. Người đã duyệt thì giải thích theo bản lưu lúc duyệt, không theo chính sách hiện tại.
**Kiểm thử:** 31 / 31 phép thử trên đơn thật T10, T11, T12 (T12 chưa hết tháng): tiền từng người trước và sau giống hệt ở mọi chế độ; mọi đơn có mặt đúng 1 lần; mọi phép cộng khớp; cố ý làm lệch 1đ thì báo. Tính Q3 23 / 23. Giao diện 1440 và 390px, tab Duyệt với bản duyệt giả lập; quyền Xem, HCNS, chưa đăng nhập (401); typecheck, build đạt.
**Chưa kiểm:** luồng gửi, duyệt Q3 bấm từ đầu tới cuối; bản thật.
**Còn dở:** deploy và nạp chính sách kỳ 12 (cần chủ hệ thống cho phép); còn 1 tài khoản PTDV chưa xếp. Các chỉ số khác của bảng lương làm ở TDH-060 phần 4.

## 2026-12-31 – TDH-060 · 3TNV-2601356 · v0.036 · Phần 2/4 minh bạch từng bước: kết luận từng ca, bước xong và tồn, lưu ca bị bỏ (chưa deploy)

**Yêu cầu nguyên văn:** "khi ấn vào 1 case sẽ thấy rõ ca này có được tính lương không, các bước tính lương nào đã xong, bước nào còn tồn." (BRD `thiet-ke/minh-bach-tung-buoc.html` bản 2, bước 4)
**Đã làm:** `lib/ketLuanCa.ts` (mới), `lib/tienDoCa.ts`, `lib/keoCa.ts`, `routes/viecCho.ts`, `routes/api.ts` (tìm nhanh), migration `0024_ca_bo_qua.sql`; giao diện `TrangCa.tsx`, `CaKy.tsx`.
- **Who:** mọi vai trò xem; người có quyền rà xử lý ngay tại đó. **When:** suốt kỳ, kể cả kỳ đã khoá. **Where:** bấm mã ca ở mọi màn hoặc gõ mã ở ô tìm; Kỳ lương › Ca của kỳ.
- **What:** dòng đầu trang ca là 1 trong 7 kết luận kèm lý do và số tiền; "Còn lại N bước" (vì sao, ai giữ, hạn, chậm bao lâu, nút xử lý); "Đã xong N bước" (kết quả, do ai, lúc nào, lý do). Ca của kỳ thêm 2 cột lọc được "Được tính lương?", "Bước còn tồn" và tab "Không vào kỳ".
- **Why:** nửa số ca của kỳ không có tiền vì nhiều lý do, trước đây phải mở từng ca; ca bị bỏ lúc lấy dữ liệu thì tìm không thấy gì.
- **How:** bấm mã ca, đọc dòng đầu, bấm nút ở dòng còn tồn. "Bước này tính từ đâu" mở tấm diễn giải của phần 1.
**Ca bị bỏ:** lưu mã, lý do, chữ DVBH đang ghi, ngày hoàn thành, lần đầu bị bỏ; không lưu thông tin khách. Ngoài 2 lý do trong BRD còn lưu ca từng nằm trong kỳ rồi DVBH không trả về nữa.
**Số ca theo kết luận (bản sao dữ liệu thật ở máy):**

| Kỳ | Có tiền, đủ bước | Có tiền, còn tạm | Chưa tính được | Tính riêng | Ca trùng | Không thuộc bảng | Cộng |
|---|---|---|---|---|---|---|---|
| T11 | 6.622 | 1.644 | 62 | 304 | 18 | 8.027 | 16.677 |
| T10 máy tính | 5.570 | 3.272 | 47 | 348 | 18 | 9.285 | 18.540 |
| T10 file đã chốt | 8.832 | 0 | 0 | 348 | 28 | 8.548 | 17.756 |

**Kiểm thử:** 42 / 42 phép thử: cộng các kết luận bằng đúng số ca, số ca có tiền bằng bảng lương; trang ca khớp bảng ở 826 ca chọn mẫu đủ mọi kiểu; giám sát theo khu vực, quá hạn, máy chốt thay, xem muộn, kỳ khoá; kéo ca (chưa xong thành xong, xong thành chưa xong, mất khỏi DVBH, quay lại, số ca giảm bất thường). T10 đã chốt tính lại lệch 0đ ở 142 / 142 người. T10, T11 tính bằng mã mới và mã cũ giống hệt từng người, từng ca. Giao diện 1440 và 390px; typecheck, build đạt.
**Chưa kiểm:** kéo ca từ DVBH thật (thử bằng DVBH giả lập); dữ liệu T12; bản thật.
**Khi deploy:** chạy migration 0024 TRƯỚC khi deploy, nếu không bước lấy ca báo lỗi. Danh sách ca bị bỏ của T12, T11 tự có sau lần lấy ca 05:00 kế tiếp; T10 đã quá 45 ngày nên phải bấm Lấy lại ca mới có.
**Còn dở:** phần 3 giao việc theo tên người, đo chậm theo người; phần 4 bấm số ra phép tính, kiểm thử toàn bộ.

## 2026-12-31 – TDH-072 · 3TNV-2601402 · Chốt 13 câu Q3 kỳ 12/2026, sửa cách tính thử việc (chưa deploy)

**Yêu cầu nguyên văn:** "Đồng ý cả 13" (13 câu trong file danh mục Q3 kỳ 12/2026, để ở máy)
**Đã chốt:** bảng giá T7.2026, tách tiền theo giá Đồng Hành; giữ mức gói giá trị cao đang dùng; tỷ lệ của bậc áp cho toàn bộ doanh thu; thưởng mốc theo % doanh thu; tài khoản thợ trạm tính cho người đứng tên trạm; 3 tài khoản khác gán về tài khoản đang dùng; KTV Kinh doanh không tính; mọi người hạng LV1, không ai thử việc.
**Đã làm:** `lib/tinhQ3.ts` tính thử việc theo văn bản 3TE-207529 Phụ lục 06; sửa chữ ở `NguoiQ3.tsx`, `ChinhSachQ3.tsx`, `Q3DoanhThu.tsx`. Lập bộ chính sách kỳ 12 ở `seed/` (không commit), chưa nạp lên bản thật.
- **Who:** người thử việc bị ảnh hưởng; Làm lương, Quản lý duyệt thấy kết quả. **When:** mỗi lần tính Q3. **Where:** Q3 doanh thu › Người; Tham số › Chính sách Q3.
- **What:** đạt ngưỡng thì tính bậc và mốc như chính thức, chưa đạt thì theo tỷ lệ thử việc; miền Nam xét riêng từng giai đoạn. **Why:** trước đây app luôn tính tỷ lệ thử việc, trái văn bản. **How:** đặt chế độ "Thử việc" cho tài khoản như cũ, không thêm thao tác.
**Kiểm thử:** kéo đơn 37/37, tính Q3 23/23 (5 phép thử việc mới thay 1 phép cũ), cờ 21/21; Q3 T10, T11, T12 từng người không đổi (không có ai thử việc); typecheck, build đạt. Đối chiếu ca DVBH T10, T11 xác nhận 3 tài khoản được gán đúng người.
**Chưa kiểm:** mở các màn Q3 sau khi sửa chữ; luồng gửi, duyệt Q3 chưa chạy lại.
**Còn dở:** deploy, nạp chính sách kỳ 12 và chạy thử (cần chủ hệ thống cho phép) → đối chiếu, báo cáo Giám đốc. Lương T12 vẫn nhập Q3 tay. Còn 1 tài khoản PTDV chưa xếp.

## 2026-12-31 – TDH-072 · 3TNV-2601402 · Tính Q3 tự động từ Lada: đọc mã ca ở cột "ID Truy xuất" (chưa deploy)

**Yêu cầu nguyên văn:** "Đọc cột mới trước, không có thì dùng ghi chú như cũ. Kiểm tên cột thật bằng file Lada xuất về (chỉ đọc), không đoán. File cũ thiếu cột này vẫn phải đọc được." (Giám đốc duyệt TDH-072 trên Trợ lý Mây 29/12/2026)
**Đã làm:** `backend/src/lib/lada.ts` thêm `maCaDon`: "ID Truy xuất" trước, "Admin Ghi chú" sau. Chưa tăng số phiên bản vì chưa deploy.
- **Who:** Làm lương xem và xử lý cờ Q3; mọi vai trò xem. **When:** mỗi lần kéo đơn Lada. **Where:** Kỳ lương › Q3 doanh thu, cột Mã ca và "So với DVBH".
- **What:** đơn Q3 nối lại được với ca DVBH. Không đổi doanh thu, bậc, tiền Q3. **Why:** từ ngày hẹn 12/12/2026 Lada để trống ghi chú nên không đơn nào có mã ca, không so được tiền. **How:** không có thao tác mới; bấm Kéo lại như cũ.
**Kiểm trên Lada thật (chỉ đọc, cùng một lượt tải, đọc bằng code cũ và code mới):**

| Kỳ | Đơn | Có mã ca trước | Có mã ca sau | Khớp tiền DVBH trước → sau | Cờ "Tiền Lada khác DVBH" trước → sau |
|---|---|---|---|---|---|
| T10 | 1.624 | 1.137 (70,0%) | 1.597 (98,3%) | 1.117 → 1.552 | 19 → 34 |
| T11 | 1.859 | 1.402 (75,4%) | 1.832 (98,5%) | 1.362 → 1.775 | 39 → 52 |
| T12 (tới 31/12, chưa hết tháng) | 1.867 | 327 (17,5%) | 1.838 (98,4%) | 316 → 1.810 | 9 → 17 |

Q3, doanh thu từng người ở cả 3 kỳ bằng nhau trước và sau; đơn T10, T11 không lệch tiền, tài khoản, sản phẩm so với bản lưu 25/12. T12 có 1.828 / 1.867 đơn (97,9%) thấy ca trong DVBH.
**Phép thử:** kéo đơn 37/37 (31 cũ, 6 mới: ưu tiên cột, ô trống hoặc không phải mã, cột ở vị trí khác, tên cột Unicode tách dấu, file cũ không có cột, thiếu ghi chú vẫn báo đổi cột) · tính Q3 19/19 · cờ 21/21 · typecheck, build đạt.
**So Q3 T10 đã trả (tính trên doanh thu ca DVBH, loại linh kiện lấy từ Lada):** 3 / 4 người lệch −0,4% đến +3,0%; người thứ tư từ +13,1% thành +13,8% vì nối được thêm đơn có gói dịch vụ, màng RO. Vẫn cần file Q3 T10 để kết luận.
**Gom danh mục chờ chốt (tài liệu, để ở máy):** bảng giá, chính sách, người nhận cho kỳ 12/2026, kèm nguồn và 13 câu cần chốt. Đối chiếu với văn bản chính sách thu nhập áp dụng từ 12/3/2026: ngưỡng, tỷ lệ, thưởng mốc khớp; văn bản đã bỏ hệ số nguồn và hệ số năng suất, đúng như đã chốt là 1. Còn lệch cách hiểu ở mức gói giá trị cao, cách tính thử việc, chữ "luỹ tiến" và "mức thưởng cố định".
**Lưu ý:** nối được nhiều ca hơn nên có thêm cờ chặn duyệt cần xử lý. T12 có 1 đơn mà hai cột ghi hai mã ca khác nhau, máy theo "ID Truy xuất". Nếu Lada đổi tên cột này thì máy không báo lỗi, chỉ thấy qua số "không có mã ca" tăng.
**Chưa kiểm:** kéo đơn trong Worker trên bản thật; các màn trên app sau thay đổi (không sửa giao diện); luồng duyệt Q3 chưa chạy lại.
**Còn dở:** chủ hệ thống chốt bảng giá, chính sách, người nhận cho kỳ 12/2026 (file soát để ở máy, không commit) → deploy → nạp và chạy thử → đối chiếu, báo cáo Giám đốc. Lương T12 vẫn nhập Q3 tay cho tới khi số khớp.

## 2026-12-30 – TDH-060 · v0.035 · Phần 1/4 minh bạch từng bước: sổ quy trình, tấm diễn giải, Tiến độ kỳ (chưa deploy)

**Yêu cầu nguyên văn:** "Đồng ý cả 5 câu B" (BRD `thiet-ke/minh-bach-tung-buoc.html`, nay là bản 2 đã chốt)
**Các phần:** 1 sổ quy trình, tấm diễn giải, Tiến độ kỳ (xong) · 2 kết luận từng ca, bước xong và tồn, lưu ca bị bỏ · 3 giao việc theo tên người, đo chậm theo người · 4 bấm số ra phép tính ở Bảng lương, KPI + kiểm thử toàn bộ.
**Đã làm:** `lib/quyTrinh.ts`, `routes/viecCho.ts` (2 đường đọc), `components/QuyTrinh.tsx`, `pages/TienDoKy.tsx`, `gd/Khoi.tsx`, `lib/ky.ts` (`hanApDung`), `api/client.ts`.
- **Who:** mọi vai trò xem. **When:** suốt kỳ, kể cả kỳ đã khoá. **Where:** Kỳ lương › Tiến độ kỳ, bấm vào mốc hoặc dòng bước.
- **What:** 8 mốc chia thành 18 bước có số. Mỗi bước trả lời: tính từ chỉ số nào, lấy ở đâu, ai quyết định, máy hay người, lúc nào, lý do, ai chịu trách nhiệm, hạn, đúng hạn hay chậm bao lâu, lịch sử đổi. Không hiện số tiền. **Why:** bấm vào mốc trước đây không ra gì.
- **How:** bấm mốc, hoặc "Xem chi tiết" rồi bấm dòng; trong tấm chuyển bước trước / sau, mở lịch sử, mở màn xử lý.
**Sửa kèm:** (1) hạn mốc Rà ngoại lệ dùng chung một cách tính, theo hạn xác nhận ca đang áp dụng (trước đây Tiến độ kỳ và Việc chờ báo quá hạn dù hạn đã lùi). (2) Mốc xong muộn trước đây vẫn hiện "Đúng hạn", nay hiện "Chậm N ngày". (3) Mạng đứt giữa lúc tải không còn làm trắng trang.
**Kiểm thử (bản sao dữ liệu thật T10, T11 ở máy):** đủ 18 bước, số việc còn khớp menu Việc chờ; cách đếm chậm (giờ, ngày, qua tháng, thứ Sáu tới thứ Hai); máy chốt thay; kỳ khoá; kỳ nạp từ file; 3 vai trò xem được, chưa đăng nhập bị chặn 401; giao diện 1440 và 390px; typecheck, build đạt. Không đụng công thức tính tiền.
**Còn dở:** phần 2, 3, 4; tên người mới lấy theo vai trò của tài khoản, giao theo khu vực ở phần 3.

## 2026-12-30 – TDH-060 · BRD minh bạch từng bước tính lương, bản 1 (chờ chốt, chưa sửa code)

**Yêu cầu nguyên văn:** "1. tôi muốn trên app các bước phải rất rõ ràng và minh bạch luồng tính toán, ấn vào sẽ cho diễn giải đây là bước bao nhiêu trong quy trình tính lương. bước này được tính từ các chỉ số nào, các chỉ số này lấy từ đâu, do ai quyết định. hiện tại số đang hiện là do hệ thống tự tính hay do ai quyết định, thời gian nào, lý do, bước này bị quá hạn hay đúng hạn, ai chịu trách nhiệm. chậm trễ bao lâu. 2. khi ấn vào 1 case sẽ thấy rõ ca này có được tính lương không, các bước tính lương nào đã xong, bước nào còn tồn."
**Đã làm:** `thiet-ke/minh-bach-tung-buoc.html` (+ `.spec.py`). BRD … ↔ TDH-060.
- **Who:** mọi vai trò xem; Quản trị, Làm lương giao việc. **When:** suốt kỳ. **Where:** Tiến độ kỳ, trang ca, Bảng lương, KPI.
- **What:** một bộ số bước chung, một tấm diễn giải chung, 7 kết luận cho mỗi ca, giao tên người chịu trách nhiệm và đo chậm. **Why:** bấm vào mốc chưa ra diễn giải; nửa số ca kỳ T12 không có tiền mà phải mở từng ca mới biết lý do. **How:** xem từng bước trong BRD.
**Số thật T12 dùng trong BRD:** 17.560 ca = 8.780 có tiền + 9 chưa có loại người + 315 của 1 trạm tính riêng + 13 ca trùng + 8.443 của KTV công ty và B2B.
**Đã xem:** trang BRD ở 1440 và 390px, không tràn ngang.
**Còn dở:** chờ chủ hệ thống chốt 5 câu và soát cột "Ai quyết định", "Chịu trách nhiệm" trong Sổ quy trình.

## 2026-12-30 – TDH-060 · Mở kỳ T12 trên bản thật (thao tác dữ liệu, không sửa code)

**Yêu cầu nguyên văn:** "Mở kỳ T12"
**Đã làm:** mở kỳ 202612 trên bản thật lúc 21:10, máy tự chạy xong lúc 21:14, không lỗi (lấy ca 56 giây, đánh giá ca 34 giây, tính lương 13 giây). Mở bằng 3 câu SQL giống nút Mở kỳ (kỳ lương, luồng tự chạy, nhật ký) vì phiên này không có tài khoản đăng nhập bản thật. Tham số dùng phiên bản 202610.
- **Who:** máy tự tính; Giám sát, Làm lương, Đào tạo xử lý phần còn chờ. **When:** hạn xác nhận ca 23:59 ngày 04/01/2027; chi ngày 15/01/2027. **Where:** Việc chờ, Tiến độ kỳ, chọn kỳ 12/2026.
- **What:** lương tạm tính, ca chỉ tới 15:00 ngày 30/12. **Why:** có số sớm để rà trước hạn. **How:** máy tự lấy lại ca lúc 05:00 mỗi ngày rồi tính lại.
**Số liệu đã kiểm:** 17.560 ca vào kỳ (bỏ 3.339 ca chưa hoàn thành, 1.752 ca gọi điện tư vấn), trong đó 9.108 ca của CTV / Trạm. 140 người có lương, ai cũng có KPI, trung bình 87,33 (bộ KPI mới).
**Cần người xem:** 1.660 ca cần rà; 240 gợi ý (ca trùng 80, chở máy 100, đi 2 lần 60); 20 ca thiếu km; 9 ca chưa có loại người; 3 người chưa có trong danh bạ; 7 người chờ xác nhận loại.
**T10, T11:** không đổi, 0 / 282 người lệch.
**Còn thiếu:** khảo sát hài lòng mới có ở 5 người; điểm bài test, các khoản cộng trừ chưa nạp; bảng km T11 chưa nạp lên bản thật.

## 2026-12-30 – TDH-060 · v0.034 · Bộ KPI mới áp từ kỳ T11, sửa thưởng nạp gas nhanh (đã lên bản thật)

**Yêu cầu nguyên văn:** "Làm luôn" (bộ KPI theo kỳ và thưởng nạp gas, từ `DOI_CHIEU_LUONG_T11.md`)
**Đã làm:** `lib/kpi.ts` (bộ 2, cột chỉ tiêu theo kỳ), `lib/kpiNguon.ts` (tính B2B / KRF từ ca), `routes/kpi.ts`, màn KPI, Bảng lương, Việc chờ; `routes/luong.ts` xét thưởng nạp gas cho ca máy tự chốt.
- **Who:** máy tính; Đào tạo nhập điểm bài test; Làm lương nạp hài lòng khi DVBH thiếu. **When:** kỳ 11/2026 trở đi; kỳ trước giữ bộ cũ. **Where:** Kỳ lương › KPI; Việc chờ › Đào tạo.
- **What:** 9 chỉ tiêu theo quy định 01/11/2026 (B2B và KRF tách riêng, bỏ RTAT, bỏ mức 24h riêng từng người). Giờ xử lý tính như thưởng ca, không trừ giờ chờ linh kiện. **Why:** dùng bộ cũ làm lương T11 lệch nhiều nhất.
- **How:** không phải thao tác thêm; Đào tạo chỉ cần nhập cho người từ 50 ca. Mức giao, trọng số, kỳ bắt đầu, cách nhận ca B2B sửa ở Tham số › Hằng số KPI và KPI · chỉ tiêu và loại trừ.
**Đối chiếu T11 (bản sao dữ liệu thật ở máy):**
- Chưa nạp gì: 77 / 139 người lệch KPI ≤ 1 điểm. Nạp điểm đào tạo và hài lòng từ file: **126 / 140 người**, KPI lệch trung bình −0,15 điểm.
- Lương sau KPI + thưởng (133 người, chưa ai rà): tổng lệch −1,08%, nạp đủ thì **−0,19%**; lệch ≤ 2%: 72 người, ≤ 5%: 106 người.
- Ca lệch thưởng giảm từ 73 còn 57; thưởng ca nạp gas khớp 93 / 97 ca.
**Kiểm thử:** T10 đã chốt tính lại lệch 0đ ở 142 / 142 người; công thức bộ mới khớp 141 / 141 người của file; quyền Đào tạo, mẫu nhập, số việc chờ (53 người), màn T10 và T11; giao diện 1211 và 375px; typecheck, build đạt.
**Theo file T11, cần chủ hệ thống xác nhận:** chỉ tiêu KRF đang gộp cả ca B2B (`krf_gom_b2b` = đúng). Quy định ghi riêng "KH KRF".
**Lên bản thật 30/12/2026 lúc 19:44** (chủ hệ thống: "Đã duyệt, deploy luôn"; chưa có mã MAY để ghi): sao lưu ở `.tmp/sao_luu/` (134 MB, 8 bảng chính trùng số dòng với bản thật, đã khôi phục thử, kèm mốc khôi phục Cloudflare) → deploy commit `8eb9dbc` từ bản sạch, Version `b4cbfb47`; không có migration.
**T10, T11 tính lại trên bản thật (xong 19:46 và 19:47, không lỗi):** T10 KPI không đổi, 20 người tăng do thưởng nạp gas, tổng +0,16%. T11 KPI trung bình 87,77 → 86,10, tổng +0,30%. So với bảng lương T11 làm tay (133 người, lương sau KPI + thưởng): lệch −1,39% → −1,06%, lệch ≤ 2% từ 56 lên 71 người.
**Đã kiểm:** file web trùng bản build, đường API chưa đăng nhập trả 401, dev-login 404. Chưa xem được các màn sau khi đăng nhập trên bản thật.
**Trục trặc lúc làm:** mạng tải về đứt nên `wrangler d1 export` báo lỗi 4 lần, file dở vẫn nằm lại; phải đếm dòng rồi tải tiếp bằng `curl -C -`. Lệnh deploy đầu cũng đứt giữa chừng, chạy lại mới xong.
**Lùi lại nếu cần:** Version trước `b6200ab8` (v0.033).
**Còn dở:** nguồn khảo sát hài lòng; các khoản T11; trạm tính riêng.

## 2026-12-30 – TDH-060 · Đối chiếu lương T11: file làm tay và app tự tính (tài liệu, chưa sửa code)

**Yêu cầu nguyên văn:** "2 file tính lương tháng T11 => kiểm tra và rà soát với file tự động tính => đánh giá vấn đê"
**Kết quả:** `DOI_CHIEU_LUONG_T11.md`; chi tiết từng người, từng ca ở `seed/doi_chieu_luong_T11.xlsx` (không commit).
- App đủ ca, đúng đơn giá; lương sau KPI + thưởng lệch −1,52% trên ca chung, trong đó KPI chiếm −1,21%.
- **Nguyên nhân chính:** quy định KPI CTV / Trạm đổi từ 01/11/2026, app vẫn dùng bộ T10. Công thức bộ mới đã thử lại, khớp 141 / 141 người.
- Lỗi app: ca nạp gas máy tự chốt không được xét thưởng nhanh (86 ca). Thiếu nguồn: hài lòng, các khoản cộng trừ, trạm tính riêng.
- Lỗi file tay: thưởng SVIP sai 38 ca; KPI hai file khác nhau 12 người; chỉ tiêu KRF gộp cả B2B.
**Còn dở:** làm bộ KPI theo kỳ, sửa thưởng nạp gas nhanh trước khi mở T12.

## 2026-12-30 – TDH-060 · v0.033 · Xong phần 5/7 tự động hoá: đối chiếu KPI bằng số DVBH thật (đã lên bản thật)

**Yêu cầu nguyên văn:** "tiếp tục công việc đang dở" (phần 5: KPI kéo từ DVBH, dở từ v0.028)
**Đã làm:** đối chiếu từng chỉ tiêu KPI với file T10; sửa cách tính bài test chưa nhập (`lib/kpi.ts`); máy tự loại ca DVBH đã kết luận không tính lương (`capNhatTrung`, `lib/danhSachCa.ts`).
- **Who:** máy tự làm; Làm lương, Giám sát sửa được từng ca. **When:** mỗi lần Lấy ca, Máy đề xuất, Tính lương. **Where:** Kỳ lương › KPI; Danh sách theo ca (loại Ca trùng, nguồn "Máy tính").
- **What:** chưa nhập điểm bài test thì bỏ chỉ tiêu này khỏi KPI, không chấm 0; ca QC lặp ghi "không tính lương" thì không trả. **Why:** 55 người từ 50 ca đang bị chấm 0 bài test ở bản thật chỉ vì chưa ai nhập.
- **How:** không phải thao tác thêm. Người thật sự không thi thì Đào tạo nhập 0. Muốn trả ca máy đã loại thì bỏ ca đó ở Danh sách theo ca, máy không loại lại.
**Đối chiếu T10 (số DVBH thật so với file đã chốt):** lỗi lặp trùng 130 / 135 người, lệch ≤ 1 điểm 134; hẹn lịch trung bình 66,8% so với 67,0%; hài lòng trùng 63 / 81 người (21 người file có số mà app chưa có). Trên bản thật, trung bình mọi chỉ tiêu máy tự lấy đều sát file; KPI tổng thấp hơn file 1,99 điểm, chủ yếu do bài test bị chấm 0 (−2,12).
**Đính chính:** mục v0.029 ghi KPI máy cao hơn file 3 điểm; đo lại trên bản thật là thấp hơn 1,99 điểm.
**Đã thử, không dùng:** ngưỡng tối thiểu 5 khảo sát hài lòng: số người lệch ≤ 1 điểm giảm từ 116 còn 92.
**Ca trùng:** DVBH kết luận không tính lương trùng file tay 18 / 18 ca T11, 16 / 18 ca T10; còn 6 và 12 ca trong file không có kết luận trên DVBH, vẫn phải thêm tay.
**Kiểm thử (T11 thật, bản sao ở máy):** 7 / 7; T10 đã chốt tính lại lệch 0đ ở 142 / 142 người; typecheck, build đạt.
**Lên bản thật 30/12/2026 lúc 16:53** (chủ hệ thống: "Đã duyệt, deploy luôn"; chưa có mã MAY để ghi): sao lưu ở `.tmp/sao_luu/` (134 MB, đủ 282 người, kèm mốc khôi phục Cloudflare) → migration 0023 → deploy commit `e857199` từ bản sạch, Version `b6200ab8`. Gồm cả v0.030–v0.032.
**T10, T11 tính lại trên bản thật (xong 16:57 và 16:59, không lỗi):** KPI trung bình T10 85,60 → 87,47, T11 85,78 → 87,77; người bị chấm 0 bài test 55 và 53 → 0; tự loại 18 ca CTV / Trạm mỗi kỳ, đều đúng ca DVBH kết luận không tính lương; tổng thực lĩnh T10 +3,85%, T11 +4,04%. Người giảm lương (3 và 4 người) đều có ca bị loại.
**T10 trên bản thật so với bảng đã chốt (140 người, bỏ người tính riêng và các khoản):** tổng −1,77% → +1,62%; lệch ≤ 2%: 43 → 53 người, ≤ 5%: 91 → 92 người; KPI lệch trung bình −2,10 → −0,06 điểm. Chưa ai rà ca, chưa có bài test, đào tạo.
**Đã kiểm sau deploy:** trang mở 200, bản 0.033, các đường API chưa đăng nhập trả 401, dev-login 404. Chưa xem được các màn sau khi đăng nhập trên bản thật.
**Lùi lại nếu cần:** Version trước `6d8d4fb0` (v0.029).
**Còn dở:** phần 6 (Q3), phần 7 (km còn thiếu); phần 4, 5 của "Việc chờ theo vai trò".

## 2026-12-30 – TDH-060 · v0.032 · Phần 3/5: xử lý ngay tại chỗ, Đào tạo tự nhập (chưa deploy)

**Yêu cầu nguyên văn:** "Làm tiếp phần 3" (BRD `thiet-ke/viec-theo-vai-tro.html` bản 2)
**Đã làm:** `components/XuLyCa.tsx` (xử lý trên trang ca), nút nhanh từng dòng ở các nhánh của Giám sát, ô gõ điểm ở nhánh Đào tạo, quyền `kpi_nap`.
- **Who:** Giám sát, Làm lương, Quản trị chốt km, công ca, trả lời Có / Không; Làm lương xác nhận loại người; Đào tạo nhập bài test và đào tạo. Vai trò khác chỉ xem. **When:** khi mở việc chờ hoặc mở 1 ca. **Where:** trang ca (dưới 8 bước) và ngay trên từng dòng của danh sách việc.
- **What:** đúng thì bấm 1 nút, sai thì sửa ngay tại đó (công ca bắt buộc lý do); hết việc của ca thì tự sang ca sau. Ca máy đã chốt vẫn bấm Đúng / Sửa được. **Why:** trước đây xem ca một nơi, sửa ở nơi khác rồi phải nhớ bấm Tính lại lương.
- **How:** ca vướng cả km và công ca thì chốt km trước. Đào tạo gõ 95, 95% hoặc 0,95 rồi Lưu, hoặc tải file mẫu có sẵn tên rồi nạp lại; ô sai viền đỏ và chưa lưu được. Câu báo sau khi lưu nói rõ máy tự tính lại hay kỳ đang tắt tự chạy.
**Sửa 3 lỗi có sẵn (bản thật v0.029 đang có lỗi 2 và 3):**
1. Nhập km xong, ca chỉ vướng km nhảy sang nhánh "Công ca máy chưa chắc". Nay rời hẳn danh sách, máy đánh giá lại cũng không hỏi lại km người đã chốt.
2. "Giữ như máy" với ca thiếu km làm ca rời danh sách trong khi di chuyển vẫn 0đ. Nay chặn, báo nhập km trước; chọn nhiều ca thì để lại đúng ca thiếu.
3. "Giữ như máy" với ca điều hoà ghi theo quy tắc gốc, khác dịch vụ máy đang dùng tính tiền (30 / 70 ca T11 đem thử). Nay giữ đúng dịch vụ đang tính.
**Kiểm thử (dữ liệu T11 thật, bản sao ở máy):** 33 / 33 phép thử mới (quyền, khu vực, kỳ khoá, 3 lỗi trên); chạy lại phần 1: 31 / 31, phần 2: 28 / 28; T10 đã chốt tính lại lệch 0đ ở 142 / 142 người, 8.832 / 8.832 ca; sửa xong máy tự tính lại; bấm tay trên giao diện 1440 và 390px; typecheck, build đạt.
**Đính chính:** mục v0.031 ghi 28 / 28, đúng ra 27 phép có giá trị, 1 phép (chặn ngoài khu vực) viết lỏng nên luôn đạt. Đã viết lại chặt hơn và đạt.
**Chưa thử:** nạp file Excel từ màn Đào tạo (mới thử đường lưu phía máy chủ và gõ tay).
**Còn dở:** phần 4 (sao chép + link ở mọi mã còn lại), 5 (khoá có lý do, nút Nhắc, kiểm thử toàn bộ); duyệt trên Mây để lên bản thật.

## 2026-12-30 – TDH-060 · v0.031 · Phần 2/5: trang ca 8 bước (chưa deploy)

**Yêu cầu nguyên văn:** "Làm tiếp phần 2" (BRD `thiet-ke/viec-theo-vai-tro.html` bản 2, bước 3)
**Đã làm:** `lib/tienDoCa.ts`, đường `/ca-tien-do`, trang `/ca/<mã ca>`; mã ca bấm được và có nút sao chép ở Rà ngoại lệ, Danh sách theo ca, Ca của kỳ, Bảng lương; ô tìm trên cùng mở thẳng trang ca.
- **Who:** mọi vai trò xem; Giám sát chỉ mở được ca khu vực mình. **When:** cần xem 1 ca, xử lý việc chờ, trả lời khiếu nại. **Where:** bấm mã ca ở bất kỳ bảng nào.
- **What:** dòng đầu nói còn mấy bước, bước nào; 8 bước nằm ngang: Lấy ca, Người làm, Km, Công ca, Danh sách riêng, KPI, Tiền của ca, Chốt kỳ. M = máy chốt, ✓ = người chốt (tên, giờ), ! = cần xem, ✕ = thiếu. **Why:** trước đây phải mở 4 màn mới ghép được 1 ca.
- **How:** bấm bước để xem vì sao, Xem chi tiết để thấy cả 8 bước và nhật ký, Ca sau / Ca trước đi theo đúng danh sách vừa mở, Mở ở DVBH ra đúng ca gốc. Ca không thuộc kỳ đang chọn thì chỉ kỳ đúng.
**Kiểm thử (ca T11 thật, bản sao ở máy):** 28 / 28: 70 ca trên menu đều báo cần xem, 50 ca ngoài menu đều đủ, trạng thái đổi đúng sau khi giữ / sửa / nhập km / trả lời, tiền khớp bảng lương, ngoài khu vực bị chặn; mở 1 ca 0,2 giây; 1440 và 390px.
**Sửa trong lúc thử:** 305 ca của người tính riêng từng bị báo thiếu, nay ghi rõ "tính riêng, nhập ở Các khoản".
**Còn dở:** phần 3 (xử lý ngay trên trang ca, Đào tạo tự nhập), 4 (sao chép + link ở mọi mã còn lại), 5 (khoá có lý do).

## 2026-12-30 – TDH-060 · v0.030 · Phần 1/5: mục "Việc chờ" theo vai trò (chưa deploy)

**Yêu cầu nguyên văn:** "Chốt cả 6 câu" (BRD `thiet-ke/viec-theo-vai-tro.html`, lên bản 2)
**Các phần:** (1) đếm việc + menu theo vai trò — **xong** · (2) trang ca 8 bước · (3) xử lý tại chỗ, Đào tạo tự nhập · (4) mã sao chép + link gốc · (5) khoá có lý do + kiểm thử toàn bộ.
**Đã làm:** migration 0023 (khu vực của tài khoản, 2 chỉ mục đếm việc); `lib/viecCho.ts`, đường `/viec-cho`; mục Việc chờ đứng đầu app, màn "Tất cả việc chờ" xếp theo mốc M1–M8; vai trò "Rà công ca" hiển thị là "Giám sát"; màn Tài khoản có ô Khu vực giám sát.
- **Who:** mọi vai trò xem được số của mọi vai trò; Giám sát đã gán khu vực thì chỉ thấy và chỉ sửa ca khu vực mình. **When:** mở app là vào đây. **Where:** Việc chờ › vai trò › nhánh việc.
- **What:** mỗi nhánh có số đang chờ, đỏ = quá hạn, cam = còn hạn, ✓ = hết; hạn gần xếp trên. **Why:** trước đây phải mở từng màn mới biết việc của mình.
- **How:** bấm vai trò để xổ nhánh, bấm nhánh ra đúng danh sách; "Tất cả việc chờ" cho biết không làm thì sao. Sửa ca ngoài khu vực thì báo lỗi và không ghi gì.
**Kiểm thử (ca T11 thật, bản sao ở máy):** 30 / 30: số trên menu = số dòng ở mọi nhánh, đếm không trùng 1.695 ca, mọi ca cần rà đều nằm ở ít nhất 1 nhánh, cộng 6 khu vực = tất cả, chặn sửa ngoài khu vực, kỳ khoá thì hết việc; đếm mất 0,14 giây; giao diện 1440 và 390px; typecheck, build đạt.
**Đổi so với BRD:** km còn 279 (BRD ghi 287 do cộng trùng); nhánh Doanh thu có 40 ca có tiền linh kiện mà xếp Khảo sát.
**Còn dở:** phần 2–5; danh sách giám sát – khu vực; duyệt để lên bản thật.

## 2026-12-30 – TDH-060 · BRD bản 1 "Việc chờ theo vai trò và tiến độ từng ca" (tài liệu, chưa sửa code)

**Yêu cầu nguyên văn:** "1. tôi muốn app thân thiện hơn với người dùng. chúng ta xác định app sẽ có những vai trò nào thao tác => ta tách từng vai trò riêng trên menu => bên nhánh nhỏ của vai trò đó sẽ chia theo các việc cần làm: ví dụ giám sát (x6) : nhánh dưới : doanh thu (x2), công ca (x4).... sắp xếp theo lần lượt theo mốc thời gian chờ xử lý: như vậy có thể nhanh chóng ấn vào 1 vai trò để xem khối lượng công việc đang chờ họ. ngoài ra vẫn có 1 mục tổng: ấn vào sẽ hiện tương tự nhưng là tổng tất cả, sắp xếp theo luồng xử lý. 2. Logic tất cả các số liệu ID để có nút copy bên cạnh, có linh đầu phải hiện link liên kết đến dữ liệu gốc. cần cập nhật số liệu nào thì dẫn đến giao diện chứa nhiệm vụ cần thao tác đó để có thể xử lý luôn. => mở 1 ca, trong 1-3s là phải biết ca đó tiến độ xử lý đến đâu, còn thiếu bước nào, bước nào đã chốt (do tự động hay do chốt tay) => ấn vào các nút này là cho phép xử lý hoặc đánh giá => nếu bị khóa.. thì sẽ phải hiện cảnh báo, lý do."
**Đã làm:** `thiet-ke/viec-theo-vai-tro.html` (+ `.spec.py`): 6 bước, màn hình máy tính + điện thoại, bảng vai trò – nhánh việc – quyền, 6 câu chờ chốt.
**Số thật T11 trên bản thật (30/12/2026, đếm chỉ đọc):** Giám sát 1.674 ca không trùng (công ca chưa chắc 1.278, nạp gas 142, điều hoà 71, km 287, gợi ý 226), Đào tạo 280, Làm lương 6.
**Phát hiện:** DVBH đã có đường mở thẳng 1 ca (`/?ca=<mã>`); app Linh kiện và Lada chưa thấy đường mở thẳng theo đơn, kiểm lại khi làm.
**Còn dở:** chờ chốt 6 câu và duyệt (đổi menu, thêm quyền cho vai trò Đào tạo).

## 2026-12-30 – TDH-060 · v0.029 · Máy tự chạy từ lấy dữ liệu tới bảng lương (đã lên bản thật)

**Yêu cầu nguyên văn:** "logic: ưu tiên tự động, data tự kéo về, tự phân tích, tự đánh giá => tự tính thành KPIs => lương => hoàn toàn 100% tự động. thao tác con người là chỉnh sửa, bổ sung sau=> sau đó sẽ thay đổi theo sự bổ sung sau => triển khai data tháng T10 + T11 lên hệ thống thật theo hướng tự động 100%, không có sự tương tác của con người tôi đánh giá luồng thực tế"
**Đã làm:** migration 0022; `lib/tuDong.ts` (4 bước: nhân sự → lấy ca → máy đánh giá → KPI + lương), thẻ "Máy tự chạy" ở Tiến độ kỳ; kéo ca và đề xuất theo từng trang (Worker chỉ có 128 MB, 1 tháng khoảng 26 MB dữ liệu); km chưa đo thì ước theo huyện; quy tắc dịch vụ cho ca điều hoà; `scripts/xuat_nen.py` soạn dữ liệu nền.
- **Who:** máy chạy; Làm lương xem, sửa, bổ sung. **When:** ngay khi mở kỳ; kéo lại 05:00 mỗi ngày tới khi chốt bộ phận (hết tháng chưa quá 45 ngày). **Where:** Kỳ lương › Tiến độ kỳ › Máy tự chạy.
- **What:** ra KPI và bảng lương không cần ai bấm. Phần máy chưa chắc chỉ được đánh dấu, không chặn. **Why:** trước đây phải bấm 5 bước đúng thứ tự, thiếu 1 bước là lương trống.
- **How:** sửa ca, km, khoản, KPI, tham số, nhân sự như cũ; 1 phút sau lần sửa cuối máy tự tính lại, phần người sửa luôn được giữ. Lỗi thì thẻ báo đỏ và máy tự thử lại. Kỳ đã khoá không đổi. Có nút Chạy lại từ đầu, Tắt tự chạy.
**Chạy thử không ai chạm (ca DVBH thật, tham số T10, CSDL trống):** 2 kỳ xong trong 49 giây.
- T11 so với kết quả rà tay trong file (cùng KPI, chưa có các khoản): tổng thực lĩnh **−0,16%**; 71 / 141 người lệch ≤ 2%, 106 người ≤ 5%.
- T10 so với bảng đã chốt (bỏ các khoản): **−2,91%**; 43 / 142 người lệch ≤ 2%, 83 người ≤ 5%. Kém hơn vì T10 chưa có tháng trước để máy học, 1.430 ca thiếu xã, KPI máy tính cao hơn file trung bình 3 điểm.
- Trước khi ước km và sửa quy tắc điều hoà: T11 −2,35%, T10 −7,25%.
**Kiểm thử:** 10 / 10 (quyền, sửa ca, thêm khoản, chỉ đúng 2 người đổi, kéo lại không mất phần đã sửa, lương không đổi sau khi kéo lại); T10 nạp từ file tính lại không đổi 142 / 142 người, 8.832 / 8.832 ca; giao diện 1440 và 390px; typecheck, build đạt.
**Giới hạn:** ước km sai trung vị 4 km (T10), 11 km (T11), luôn gắn cờ. Ca điều hoà mới đúng khoảng 2 / 3. Bài test, đào tạo, thẻ phạt, truy thu, Q3 chưa có nguồn tự động nên thiếu cho tới khi người bổ sung. Chưa thử: sửa tham số / nhân sự rồi máy tự đánh giá lại, lịch kéo 05:00, tự thử lại khi cổng lỗi. Học lại khi khoá kỳ vẫn đọc cả tháng 1 lần.
**Lên bản thật 30/12/2026** (chủ hệ thống: "Đã duyệt, lên luôn"; chưa có mã MAY để ghi): sao lưu trước ở `.tmp/sao_luu/` → migration 0016–0022 → deploy commit `c959913` từ bản sạch, Version `6d8d4fb0` → nạp dữ liệu nền → mở kỳ T10, T11 lúc 08:32.
**Kết quả trên bản thật:** T10 xong 08:35, T11 xong 08:39, không lỗi, không ai bấm. Bảng lương trùng tuyệt đối bản chạy thử: 142 / 142 người T10, 140 / 140 người T11. Bước lâu nhất: lấy ca 49 giây, đánh giá 47 giây; không vượt bộ nhớ.
**Lùi lại nếu cần:** Version trước `899114e2` (v0.018); dữ liệu khôi phục từ bản sao lưu.
**Còn dở:** chủ hệ thống đánh giá luồng; mã MAY để ghi bổ sung; chưa xem các màn sau khi đăng nhập trên bản thật; T12 chưa mở.

## 2026-12-29 – TDH-060 · Kế hoạch đưa app lên bản thật cho kỳ T12 (tài liệu, không cần mã Mây: chưa đổi quy trình)

**Yêu cầu nguyên văn:** "tại sao dữ liệu trên web tôi vào chưa thấy gì cả" → "Lập kế hoạch"
**Nguyên nhân web trống:** bản thật là v0.018, cấu trúc tới 0015; nhân sự, ca, kỳ lương, tham số, bảng tra đều 0 dòng (đếm chỉ đọc 29/12/2026). Phần tự lấy dữ liệu có từ v0.019–v0.020, mới chạy ở máy.
**Đã làm:** `KE_HOACH_LEN_BAN_THAT_T12.md` (bản 1): 6 đợt, thứ tự nạp, điều kiện dừng, cách lùi, 6 việc cần chủ hệ thống, 4 câu cần chốt. Chưa đổi mã, chưa đụng bản thật.
**Đã kiểm:** cổng DVBH (ca, hẹn lịch) đang chạy; đủ 6 khoá trên Cloudflare (chỉ xem tên). **Chưa kiểm:** gọi KPI bằng khoá thật.
**Còn dở:** chờ chốt 4 câu và duyệt trên Mây; phần nhập thẻ phạt Excel vẫn chưa commit.

## 2026-12-28 – TDH-060 · v0.028 · Phần 5/7 (đang làm): giờ chờ linh kiện lấy từ app Linh kiện (chưa deploy)

**Yêu cầu nguyên văn:** "Mở phiên, làm phần 5"
**Đã làm:** `lib/choLinhKien.ts`: sau khi Lấy ca, hỏi app Linh kiện đơn của ca CTV / Trạm xử lý quá 12 giờ, tính giờ từ lúc đặt đơn tới lúc KTV nhận, ghi vào loại "Giờ chờ linh kiện" ở Danh sách theo ca.
- **Who:** Làm lương. **When:** tự chạy sau Lấy ca. **Where:** Kỳ lương › Tiến độ kỳ; xem / sửa từng ca ở Danh sách theo ca.
- **What:** trừ giờ chờ khỏi đúng hạn, 24h, RTAT. **Why:** ca chậm do chờ linh kiện không phải lỗi người làm. **How:** không thao tác thêm; nhập tay từng ca thì số của người được giữ. App Linh kiện lỗi thì ca vẫn được lưu, màn hình báo bấm Lấy lại ca.
**Đối chiếu KPI T10 đã chốt (136 người, lệch ≤ 1 điểm):** không trừ 119 · đặt đơn → KTV nhận **127** · đặt đơn → kho gửi 122 · chỉ đơn thiếu hàng 123 · số trong file tay 131. File tay ghi trung bình 1.096 giờ / ca nên gần như xoá hết thời gian xử lý; app không làm theo cách đó.
**Kiểm thử (T12 thật, bản sao ở máy):** 6 / 6. Hỏi 5.827 ca trong 4 giây, 110 ca có giờ chờ, RTAT trung bình 48,5 → 45,8 giờ; cổng DVBH đang chạy (chưa có trường mới) vẫn lấy được ca.

## 2026-12-28 – TDH-060 · v0.027 · Phần 5/7 (đang làm): nhận KPI hài lòng, ca lặp, hẹn lịch từ DVBH (chưa deploy)

**Yêu cầu nguyên văn:** "Mở phiên, làm phần 5" (điểm 3: "KPI => xác định các chỉ số => kéo từ dvbh về")
**Đã làm:** migration 0021; `lib/dvbh.ts` nhận thêm trường ở cổng ca và cổng hẹn lịch mới; `lib/kpiNguon.ts` `kpiTuDvbh`; màn KPI ghi rõ nguồn từng số. Phiên DVBH đang làm phía cổng.
- **Who:** Làm lương. **When:** khi Lấy ca và Tính lương. **Where:** Kỳ lương › Tiến độ kỳ › Lấy ca; Kỳ lương › KPI.
- **What:** hài lòng, lỗi lặp, hẹn lịch 120' tự có theo người; đào tạo, bài test vẫn nạp file. **Why:** bớt gom tay, KPI không bị tính thiếu chỉ tiêu.
- **How:** Lấy ca → xem dòng "KPI từ DVBH" → Tính lương. Số người nạp luôn thắng số máy lấy; gõ "-" thì trả lại cho máy.
**Kiểm thử (cổng giả lập):** 11 / 11: chia đúng, tách điều hoà, tài khoản chung về người thật, số nạp tay không bị đè, cổng DVBH bản cũ vẫn lấy được ca và không bịa số 0, lỗi khoá thì không ghi dở.
**Còn lại của phần 5:** thử với cổng DVBH thật; giờ chờ linh kiện: số trong file T10 không khớp mốc đơn nào của app Linh kiện và có giá trị vô lý (ca tháng 10 ghi chờ 200 ngày).

## 2026-12-28 – TDH-060 · v0.026 · Phần 4/7: SVIP tự tính, máy gợi ý chở máy / đi 2 lần / ca trùng (chưa deploy)

**Yêu cầu nguyên văn:** "Làm tiếp phần 4" (điểm 6: "Danh sách theo ca => cũng tự tính auto (ai học) => vẫn đẩy riêng danh sách các ca nghi ngờ và cho phép bổ sung theo từng ca")
**Đã làm:** migration 0020, `lib/danhSachCa.ts`, đường `/ds-ca/goi-y`, tab "Máy nghi ngờ" và cột "Nguồn" ở màn Danh sách theo ca.
- **Who:** Làm lương, Rà công ca. **When:** sau khi chạy Máy đề xuất. **Where:** Kỳ lương › Danh sách theo ca › Máy nghi ngờ.
- **What:** cờ SVIP và tỷ lệ SVIP máy tính luôn; chở máy, đi 2 lần, ca trùng máy chỉ gợi ý. **Why:** các danh sách này đang phải gom tay từ nhiều file.
- **How:** tick ca → Có / Không. Chưa trả lời thì không tính. Ca đã trả lời hoặc nhập tay, máy không hỏi lại và không ghi đè. Thêm tay từng ca như cũ.
**Chấm trên ca DVBH thật T11 (học T10):** SVIP: máy ra 123 ca, cả 123 đều có trong file (file 130) · chở máy: 100 gợi ý trúng 29 / 45 · đi 2 lần: 60 gợi ý trúng 9 / 16 · ca trùng: 53 gợi ý trúng 5 / 24 (yếu).
**Phát hiện file T11:** tỷ lệ SVIP của 9 / 37 người khác cách tính theo ca, phần lớn do sheet có 2 dòng cho 1 người mà công thức chỉ lấy dòng đầu; 1 người đổi từ đạt sang không đạt 70%.
**Kiểm thử:** 9 / 9 phép thử (quyền, trả lời, không hỏi lại, lương chỉ đổi đúng người, nhập tay thắng máy), T10 không đổi 142 / 142 người; giao diện 1211 và 375px; typecheck, build đạt.
**Còn thiếu:** ca trùng cần kết luận QC ca lặp của DVBH (gộp vào phần 5). Không thưởng, BH019, phòng ban, giờ gửi hàng, gas điều hoà vẫn nhập tay / nạp file.

## 2026-12-28 – TDH-060 · v0.025 · Phần 3/7: ca chờ xác nhận có hạn, hết hạn máy tự chốt (chưa deploy)

**Yêu cầu nguyên văn:** "Làm tiếp phần 3" (điểm 2: "ca nào nghi ngờ mới đẩy sang trạng thái riêng và cho vào danh sách chờ xác nhận. nếu hết hạn không xác nhận thì tính theo đề xuất")
**Đã làm:** migration 0019 (`ky_luong.han_xac_nhan`), `lib/choXacNhan.ts`, đường `/ky/:ky/han-xac-nhan`, lịch 15 phút 1 lần, màn Rà ngoại lệ.
- **Who:** TNGS / Rà công ca xác nhận; Làm lương đổi hạn. **When:** từ khi chạy Máy đề xuất tới hết hạn mốc Rà ngoại lệ (ngày 4; kỳ chạy muộn thì còn ít nhất 2 ngày). **Where:** Kỳ lương › Rà ngoại lệ.
- **What:** ca máy chưa chắc ở trạng thái "Chờ xác nhận"; hết hạn thành "Máy tự chốt (hết hạn)", tính theo đề xuất, có nhật ký. **Why:** lương không bị kẹt vì chờ người.
- **How:** Giữ như máy / Sửa thành… như cũ. Làm lương bấm Đổi hạn xác nhận, nhập ngày + lý do: ca máy tự chốt quay lại chờ, ca người đã xác nhận giữ nguyên. Ca đã tự chốt vẫn sửa được tới khi khoá kỳ.
**Không tự chốt:** ca thiếu km, ca máy chưa có đề xuất (điều hoà có lỗi lạ). Mốc Chốt bộ phận bị chặn khi còn ca chờ, trừ khi ghi lý do; đã chốt bộ phận thì không đổi hạn được.
**Kiểm thử (ca T12 thật, bản sao ở máy):** T12 (học T10, bảng km T10): 1.541 ca cần xem, trong đó 128 ca thiếu km hoặc chưa có đề xuất. 22 / 22 phép thử đạt sau khi sửa chữ hiển thị (quyền, hạn sai, hết hạn, gia hạn, lịch, nhập km, máy không học từ ca tự chốt, T10 không đổi 142 / 142 người); giao diện 1211 và 375px; typecheck, build đạt.

## 2026-12-28 – TDH-060 · v0.024 · Phần 2/7: máy học loại dịch vụ (chưa deploy)

**Yêu cầu nguyên văn:** "Làm tiếp phần 2" (điểm 2 của mục "Tự động hoá đầu vào lương" cùng ngày)
**Đã làm:** migration 0018, `lib/hocDichVu.ts`, `routes/raSoat.ts` (đề xuất, học, tự học khi khoá kỳ), màn Rà ngoại lệ có cột "Độ chắc của máy", `scripts/nap_ca_thang.py` (nạp ca tháng đã làm tay làm mẫu học).
- **Who:** Làm lương bấm; TNGS / Rà công ca xem ca nghi ngờ. **When:** khi bấm Máy đề xuất; máy tự học lại khi đánh dấu "Chi · khoá kỳ". **Where:** Kỳ lương › Rà ngoại lệ.
- **What:** máy chọn dịch vụ + sự vụ theo cách người đã chốt các kỳ trước, kèm độ chắc; 15% ca ít chắc nhất đưa cho người xem (sửa tỷ lệ ở Tham số). **Why:** quy tắc cũ sai khoảng 14% ca và bắt người rà quá nhiều.
- **How:** Máy đề xuất → lọc "Máy học chưa chắc" → Giữ như máy hoặc Sửa thành… Ca điều hoà vẫn rà toàn bộ như cũ. Chưa có mô hình thì chạy quy tắc cũ.
**Chấm trên ca DVBH thật T11 (chỉ học T10):** đúng 85,9% → 92,5%; ca cần xem 3.050 → 1.593; phần không cần xem đúng 96,8%.
**Quy ra tiền T11 (tổng thực lĩnh, cùng KPI, chưa có các khoản):** không ai rà lệch −9,15% (v0.022) → −2,41%; rà xong ca máy đưa ra lệch −0,36%, 116 / 142 người lệch ≤ 2% (cách cũ rà 3.716 ca thì +0,02%, 128 người).
**Học thêm T11:** học T10 + nửa đầu T11, chấm nửa sau T11: 92,7% → 93,6%.
**Kiểm thử:** 9 / 9 phép thử luồng (giữ, sửa rồi chạy lại, quyền, khoá kỳ tự học, nạp T11); T10 tính lại không đổi 142 / 142 người; giao diện 1024 và 375px; typecheck, build đạt.

## 2026-12-28 – TDH-060 · v0.023 · Phần 1/7: tra km theo tên xã đã chuẩn hoá (chưa deploy)

**Yêu cầu nguyên văn:** xem mục "Tự động hoá đầu vào lương" cùng ngày (điểm 1).
**Đã làm:** `lib/tenXa.ts`; `deXuatThem` tra nguyên chữ trước, không có mới tra theo tên bỏ "Phường / Xã / Quận / Huyện / Tỉnh" (giữ dấu), cả km lẫn điểm xuất phát.
- **Who:** máy tự làm, Làm lương xem. **When:** khi bấm Máy đề xuất. **Where:** Kỳ lương › Rà ngoại lệ. **What:** tự điền km cho cặp điểm đã đo nhưng ghi tên khác kiểu. **Why:** thiếu km thì mất tiền di chuyển.
- **How:** không phải thao tác thêm; cùng một cặp mà hai số km lệch quá 3 km thì máy không tự chọn, ca vẫn nằm trong danh sách cần rà (sửa ngưỡng ở Tham số › Km / địa điểm).
**Kết quả:** T12 (tới 28/12): ca thiếu km 1.264 → 121 với bảng km T10, → 73 (50 cặp điểm) với bảng km T11; ca cần rà 3.736 → 2.964. T11 chấm bằng bảng km T10: thiếu 1.268 → 255, ca có km lệch ≤ 1 km so với số cuối 98,9%, cùng bậc tiền 99,3%.
**Kiểm thử:** T10 tính lại không đổi 142 / 142 người; 5 / 5 phép thử tên và mâu thuẫn; typecheck, build đạt.
**Đã thử, không dùng:** khớp bỏ dấu, khớp bỏ huyện, OpenStreetMap (sai nhiều).

## 2026-12-28 – TDH-060 · Tự động hoá đầu vào lương: đo khả thi, chia 7 phần (tài liệu)

**Yêu cầu nguyên văn:** "1. thiếu KM => tìm phương án tự động đo? => tạo 1 map cơ bản nối các xã trên toàn việt nam sẵn (database) sau đó sử dụng mỗi khi cần đo km. thiếu thì tìm online rồi bổ sung 2. Loại dịch vụ của ca => Tự động hoàn toàn (rà soát và nắm bắt logic - AI học)=> ca nào nghi ngờ mới đẩy sang trạng thái riêng và cho vào danh sách chờ xác nhận. nếu hết hạn không xác nhận thì tính theo đề xuất 3. KPI => xác định các chỉ số => kéo từ dvbh về. 4. Các khoản cộng trừ => sau này sẽ tìm cách tự động => vẫn để chờ import 5. Q3 => cho bật tự động để tính 6. Danh sách theo ca => cũng tự tính auto (ai học) => vẫn đẩy riêng danh sách các ca nghi ngờ và cho phép bổ sung theo từng ca."
**Kết quả:** `KE_HOACH_TU_DONG_HOA.md` (số đo, 7 phần, phụ thuộc). Chưa đổi mã.

## 2026-12-28 – TDH-060 · v0.022 · Chạy thử T11, bỏ ca gọi điện tư vấn, cập nhật bảng km (chưa deploy)

**Yêu cầu nguyên văn:** "đây là file T11" (file "0.0 (TỔNG) Phí dịch vụ bảo hành" 11.2026, để ngoài kho)
**Đã làm:** `lib/keoCa.ts` thêm quy tắc `hinh_thuc_khong_tinh` (mặc định "Gọi điện tư vấn"); `lib/dvbh.ts` thử lại 5 lần trong khoảng 22 giây; bảng kết quả lấy ca có dòng "Bỏ qua vì chỉ gọi điện tư vấn"; `scripts/nap_bang_ca.py` cập nhật bảng km, nơi đi, lỗi linh kiện, phân mã từ file tháng mới.
- **Who:** Làm lương / Quản trị. **When:** khi lấy ca của kỳ. **Where:** Kỳ lương › Tiến độ kỳ › Lấy ca; quy tắc ở Tham số › "Ca lấy từ DVBH".
- **What:** ca chỉ gọi điện không vào lương và KPI. **Why:** file tay T10, T11 không có ca nào loại này; để lại thì lương T11 dư 0,76%. **How:** bấm Lấy ca như cũ, xem số ca bỏ qua ở bảng kết quả.
**Đối chiếu T11 (ca DVBH thật, bản sao ở máy, tham số T10, cùng KPI, chưa có các khoản):**
- 16.675 / 16.675 ca trong file có ở app, app chỉ dư 2 ca; người làm, điều hoà, ưu tiên khớp 100% ở 8.589 ca CTV / Trạm.
- Máy tự đề xuất dịch vụ + sự vụ đúng 85,5% (công thức trong file 85,6%); danh sách cần rà bắt được 1.052 / 1.245 ca máy sai.
- Tổng thực lĩnh so với kết quả cuối trong file: chưa rà −9,15%; rà xong ca máy gợi ý **+0,02%**, 128 / 142 người lệch ≤ 2%, 77 người khớp 0đ.
- Thưởng ca khớp 8.146 / 8.189 ca.
**Phát hiện:** sheet tỷ lệ SVIP T11 dán tỷ lệ dạng chữ nên Excel coi mọi ca SVIP là đạt ≥ 70%: 38 ca SVIP trong file thưởng khác quy tắc, cần người làm lương xem lại. Thêm 5 ca không phải SVIP lệch thưởng, chưa rõ lý do.
Nạp bảng km T11: ca thiếu km của T12 giảm từ 1.264 còn 579, ca cần rà từ 3.736 còn 3.303.
**Kiểm thử:** 4/4 (lỗi 500 bốn lần rồi được, lỗi mãi thì giữ dữ liệu, bỏ gọi điện, ca đổi thành gọi điện thì ra khỏi bảng), typecheck, build đạt.
**Còn thiếu:** file bảng lương T11 theo người (KPI, các khoản, thực lĩnh) nên chưa so được KPI và số trả cuối; bản thật chưa đổi gì.

## 2026-12-28 – TDH-060 · v0.021 · KPI tính từ ca, nạp phần còn lại từ file, chặn chốt khi thiếu (chưa deploy)

**Yêu cầu nguyên văn:** "Làm tiếp KPI"
**Đã làm:** migration 0017 (`danh_gia_ca.cho_lk_gio`), `lib/kpiNguon.ts`, `routes/kpi.ts`, màn Kỳ lương › KPI, `scripts/nap_kpi_bang.py`; 5 bảng ngưỡng KPI sửa được ở Tham số; loại danh sách theo ca mới "Giờ chờ linh kiện / gửi kho (KPI)".
- **Who:** Làm lương / Quản trị tính và nạp; mọi vai trò xem. **When:** sau khi lấy ca, trước mốc Chốt bộ phận. **Where:** Kỳ lương › KPI.
- **What:** máy tính đúng hạn, xử lý 24h, RTAT, doanh thu, số ca, tỷ lệ 4 ngày của điều hoà. Người nạp 5 chỉ tiêu lọc nước (hài lòng, lỗi lặp, bài test, đào tạo, hẹn lịch 120') và 5 chỉ tiêu điều hoà. **Why:** kỳ mới không có KPI thì công ca và di chuyển ra 0đ.
- **How:** bấm Tính KPI từ ca → Tải file mẫu → Nạp file chỉ tiêu → nạp giờ chờ linh kiện ở Danh sách theo ca → Tính lương. Bấm Tính lương thì KPI tự tính lại, giữ số đã nạp. Thiếu KPI / chỉ tiêu thì không chốt được bộ phận, trừ khi ghi lý do.
**Đối chiếu T10 đã chốt (136 người):** có giờ chờ linh kiện: 117 người trùng tuyệt đối, 135 người lệch ≤ 1 điểm, lệch nhất 2,6 điểm. Không có giờ chờ: 86 trùng, 118 lệch ≤ 1 điểm, lệch nhất 14,7 điểm. Chưa nạp 5 chỉ tiêu tay: trung bình thấp hơn 4,3 điểm, lệch nhất 25,9 điểm.
**Kiểm thử luồng T12 (bản sao ở máy):** 13/13 đạt: kỳ T10 nạp từ file không bị đè, tính lại không đổi 142 người; chặn chốt, quyền, dòng lỗi, nhiều dạng số, giữ số đã nạp, giờ chờ linh kiện, khoá đầu vào. 139 người có KPI (trước đó công ca và di chuyển đều 0đ), 132 người có tiền. Màn KPI ở 1440 và 390px không tràn.
**Phát hiện:** file T10 bỏ trống chỉ tiêu doanh thu ở 277 ca CTV / Trạm (sót của file tay).
**Còn thiếu:** file 5 chỉ tiêu + giờ chờ linh kiện của T11, T12; chưa trừ ngày lễ khỏi giờ xử lý; bản thật chưa có bảng ngưỡng.

## 2026-12-28 – TDH-060 · v0.020 · Nhân sự lấy từ app Linh kiện, kéo ca chịu được lỗi thoáng qua (chưa deploy)

**Yêu cầu nguyên văn:** "danh sách nhân sự kéo từ app linh kiện app về" · "Làm tiếp"
**Đã làm:** migration 0016, `lib/nhanSu.ts`, `routes/nhanSu.ts`, màn Tham số › KTV / CTV / Trạm (cập nhật, sửa, thêm người, đặt loại nhiều người); `lib/dvbh.ts` thử lại 3 lần, trang 2.500 ca.
- **Who:** Làm lương / Quản trị cập nhật và sửa; mọi vai trò xem. **When:** trước khi lấy ca của kỳ, hoặc khi có người mới. **Where:** Tham số › KTV / CTV / Trạm › Cập nhật từ Linh kiện.
- **What:** thêm người mới (loại do máy điền, chờ xác nhận); người cũ giữ loại và email đang dùng, chỗ khác Linh kiện hiện ở cột "Cần xem". **Why:** loại quyết định thuế (Trạm tính VAT, CTV trừ TNCN) và email nhận lương, không để máy tự đổi.
- **How:** bấm Cập nhật → lọc cột "Cần xem" → bấm người để sửa hoặc tick nhiều người để đặt loại → nhập lý do. Đổi loại thì ca của kỳ chưa khoá đổi theo, cần Tính lại lương. Linh kiện lỗi / trả thiếu người → không ghi gì.
**Kiểm thử (bản sao ở máy, 2 cổng thật):** Linh kiện 1.386 người: thêm 959, bổ sung 427, người cũ không đổi loại / email / tình trạng; chạy lại không đổi gì. Kéo ca T12 thật (tới 28/12): 17.848 ca hoàn thành, 15 giây, giả lập 1 trang lỗi 500 vẫn qua. Các phép thử lỗi, quyền, sửa, thêm đều đạt. 390px không tràn.
**Phát hiện:** cổng DVBH thật có lúc trả 500 khi kéo trang 5.000 ca. Chạy thử lương T12: 140 người có bảng nhưng công ca + di chuyển đều 0đ vì **chưa có KPI**; 3.777 ca cần rà, trong đó 1.282 ca thiếu km (chưa đo cặp điểm).
**Cần xem:** 50 người khác loại, 23 người khác email giữa hai app; 7 người có ca T12 chưa có ở cả hai danh sách; 7 người mới có ca cần xác nhận loại.

## 2026-12-28 – TDH-060 · v0.019 · Lấy ca từ DVBH và dựng bảng đánh giá ca (chưa deploy)

**Yêu cầu nguyên văn:** "Làm luôn" (phần nhận ca và dựng bảng đánh giá ca trong app Tính lương)
**Đã làm:** `lib/keoCa.ts` (mới), sửa `lib/dvbh.ts`, nút Lấy ca ở màn Tiến độ kỳ; quy tắc nguồn ca nằm ở Tham số › "Ca lấy từ DVBH".
- **Who:** Làm lương / Quản trị. **When:** mốc 1 của kỳ, và bất cứ lúc nào trước khi khoá kỳ. **Where:** Kỳ lương › Tiến độ kỳ › Lấy ca / Lấy lại ca từ DVBH.
- **What:** kéo ca hoàn thành, gán đúng người làm, dựng bảng đánh giá ca để Máy đề xuất và Tính lương chạy tiếp. **Why:** trước đây kéo ca xong không đi tiếp được, T10 phải nạp bằng script từ Excel.
- **How:** bấm Lấy ca → xem bảng kết quả (ca mới, đổi, bỏ, thiếu người, thiếu xã) → sang Rà ngoại lệ. Lấy lại thì phần đã rà giữ nguyên. Số ca giảm quá 10% → không ghi, cần xác nhận kèm lý do. Lỗi / thiếu trang → không ghi gì.
**Sửa kèm:** ca điều hoà rà trên app giờ mới đổi được lương (trước đây ghi thiếu cột "TNGS phản hồi").
**Kiểm thử (dữ liệu DVBH thật T10/2026, bản sao ở máy):** 19.936 ca hoàn thành; người làm, loại người, điều hoà, mức ưu tiên khớp 100% với file lương ở 17.746 ca; 23 phép thử (cổng chưa có, sai khoá, đứt giữa chừng, thiếu dòng, kéo lại, giữ phần đã rà, ca mất, giảm ca…).
Máy đề xuất đúng 89,6% dịch vụ cuối (hệ cũ 89,0%). So lương T10 đã chốt: chưa rà lệch −1,11% tổng thực lĩnh; mô phỏng rà xong ca máy gợi ý lệch +0,72%, 79 / 101 người lệch ≤ 2%. KPI và các khoản vẫn lấy từ file tay.
**Phát hiện:** từ T10 DVBH ghi "lưu ý lỗi" kiểu mới (`A — B`, nhiều nguyên nhân nối `;`, "Không có lỗi"); T12 khoảng 25% ca không tra được bảng cũ → đã thêm quy đổi. "Không có lỗi" đoán theo có / không tiền linh kiện, đúng khoảng 81%.
**Còn thiếu:** cổng DVBH chưa deploy nên chưa kéo thật từ app; nhân sự (Linh kiện), KPI chưa nối; quy tắc gán người thật nằm ở `seed/`, cần nạp khi mở kỳ trên bản thật.

## 2026-12-28 – TDH-060 · Rà soát kỳ T12 và luồng chính (tài liệu, không cần mã Mây: chưa đổi quy trình)

**Yêu cầu nguyên văn:** "kiểm tra kỳ lương tháng 12 xem có vấn đề gì không" · "1. Dữ liệu đều có thể kéo từ dvbh về: anh sẽ cấp khóa 2. danh sách nhân sự kéo từ app linh kiện app về 3. Chúng ta rà soát luồng chính để đánh giá vấn đề, các vài trò là bổ sung sau khi hệ thống online thật. 4. => tất cả khóa, key phải lưu theo luật lên etx87 khoa"
**Kết quả:** `RA_SOAT_LUONG_CHINH.md`. Luồng đứt ở 3 chỗ: DVBH chưa có cổng ca cho app lương, chưa có bước dựng bảng đánh giá ca từ ca kéo về, chưa có chỗ nạp KPI. Bản thật còn trống, chưa mở kỳ nào.
**Chạy thử (bản sao T10):** máy tự tính lệch +2,41% tổng thực lĩnh, rà xong ca máy gợi ý còn +0,09%. Chưa sửa mã, chưa đụng bản thật.
**Chiều 28/12:** đặt đủ 3 khoá (Linh kiện, DVBH, Lada) vào kho `etx87-khoa` và Cloudflare, gọi thử đạt; đối chiếu cổng ca DVBH mới với file lương T10 (mục bổ sung cuối `RA_SOAT_LUONG_CHINH.md`).
**Phát hiện thêm:** từ giữa T12/2026 Lada ghi mã ca ở cột "ID Truy xuất" thay cho "Admin Ghi chú", app chưa đọc cột này.

## 2026-12-28 – TDH-060 · 3TNV-2601356 · v0.018 · Đưa phần Q3 lên bản thật, đợt 1/3 (chỉ code + bảng dữ liệu)

**Yêu cầu nguyên văn:** "Đã duyệt, làm đợt 1" (chủ hệ thống xác nhận việc đã được duyệt trên Mây; chưa có mã MAY để ghi)

**Chia 3 đợt:** (1) 4 migration 0012–0015 + deploy v0.018, chưa đặt khoá Lada, chưa nạp chính sách → máy không kéo đơn, Q3 vẫn nhập tay như cũ · (2) chạy thử: khoá đọc Lada riêng, bảng giá, chính sách (áp từ T12), danh sách người · (3) duyệt Q3 thật khi đã đối chiếu T10 và gán xong tài khoản thợ trạm.
**Kiểm trước khi lên (bản sạch, bản sao dữ liệu):** typecheck, build đạt · 153/153 phép thử · Q3 app = bản tính Python độc lập, 0 người lệch (54 người T11, 50 người T10) · kéo lại Lada T10 1.624 đơn, T11 1.859 đơn, không đổi.
**Còn thiếu cho đợt 2, 3:** khoá đọc Lada riêng · nạp giá + chính sách · danh sách KTV / CTV / Trạm (bản thật trống, app chưa có màn nhập) · gán 3 tài khoản thợ trạm · file Q3 T10 (Q3 T10 tính thẳng từ Lada còn thấp hơn số đã trả vì Lada thiếu đơn đầu tháng 10 và 3 tài khoản chưa gán) · bảng lương KTV.
**Deploy 28/12/2026:** commit `7710c8d`, build từ bản sạch (git worktree); migration 0012–0015 đủ 6 bảng Q3; Version ID `efe6915e`.
**Kiểm app thật:** trang mở 200, bản 0.018, file web trùng bản build · 5 đường API (Q3 doanh thu, chính sách, duyệt, khoản, nút kéo) chưa đăng nhập đều 401, dev-login 404 · chưa có lượt kéo, đơn, chính sách nào. Chưa kiểm: các màn sau khi đăng nhập trên bản thật.
**Chốt 28/12/2026 (chủ hệ thống):** doanh thu 3 tài khoản thợ của trạm tính cho người đứng tên trạm. Đã ghi vào file chính sách nội bộ ở `seed/` (không commit), nạp cùng chính sách ở đợt 2; bản thật chưa đổi gì.
**Tính thử (dữ liệu T10, T11 ở máy):** chỉ người đứng tên trạm đổi số, mọi người khác giữ nguyên, tổng doanh thu không đổi. Số tiền để ở `seed/`, không ghi vào kho công khai.

## 2026-12-25 – TDH-060 · Tính Q3 tự động từ Lada: chốt BRD bản 2, chia 5 phần

**Yêu cầu nguyên văn:** "Đồng ý cả 8" (8 câu ở BRD `thiet-ke/tinh-q3-tu-lada.html` bản 1)

**Các phần (mỗi phần 1 commit, chưa deploy tới khi duyệt trên Mây):**
1. Chính sách Q3 theo kỳ + danh sách người (hạng, thử việc, gán tài khoản) — **xong, v0.014, chưa deploy**
2. Kéo đơn Lada, nối ca DVBH — **xong, v0.015, chưa deploy** (bản thật cần khoá đọc Lada riêng)
3. Tách tiền, tính Q3 tạm, xem trước ảnh hưởng khi đổi chính sách — **xong, v0.016, chưa deploy**
4. Cờ cảnh báo — **xong 26/12/2026, v0.017, chưa deploy**
5. Duyệt, đưa vào khoản Q3 của bảng lương — **xong 26/12/2026, v0.018, chưa deploy**

**Phần 1 đã làm (v0.014):** migration 0012 (`q3_chinh_sach`, `q3_nguoi`), `lib/chinhSachQ3.ts`, `routes/chinhSachQ3.ts`, màn Tham số › Chính sách Q3 (xem, sửa, sao kỳ, nhập từ file, người xử lý riêng).
Số chính sách không nằm trong mã nguồn (kho công khai), chỉ trong cơ sở dữ liệu; bộ đầu tiên nạp từ file nội bộ ở `seed/`.
**Kiểm thử phần 1:** API 26/26 (phân quyền, 8 loại số sai bị chặn, đọc lại đúng từng số, kỳ sau không đụng kỳ trước, khoá theo kỳ lương, chặn gán tài khoản vòng) ·
form mở rồi lưu không sửa = không đổi gì · sửa 1 tỷ lệ rồi trả lại đúng · 390px không tràn. "Xem trước ảnh hưởng" làm ở phần 3 (cần có đơn).

**Phần 2 đã làm (v0.015, yêu cầu "Làm tiếp phần 2"):** migration 0013 (`q3_don`, `q3_lan_keo`), `lib/lada.ts` (đọc file xuất Lada), `lib/keoQ3.ts` (kéo, so, ghi, lịch), `routes/q3Don.ts`, màn Kỳ lương › Q3 doanh thu.
- **Who:** Làm lương / Quản trị bấm kéo; mọi vai trò xem. **When:** máy kéo 06:15 mỗi ngày (tháng này, thêm tháng trước tới ngày 15); bấm tay khi cần số mới ngay. **Where:** Kỳ lương › Q3 doanh thu.
- **What:** lưu đơn Lada đủ điều kiện Q3 (Thành công, ngày hẹn trong kỳ, 4 tỉnh, đúng nguồn đơn), so tổng tiền với ca DVBH qua mã SC. Chưa tính tiền Q3 (phần 3). Không lưu tên, SĐT, địa chỉ khách.
- **Why:** hết chép tay file Q3 (file T11 làm tay bị lệch dòng nên hoa hồng ra 0). **How:** mở màn → xem thẻ số, lọc cột "So với DVBH" → bấm dòng xem sản phẩm. Lada lỗi / đổi cột → không ghi gì, giữ số cũ;
  số đơn giảm quá ngưỡng của chính sách → chờ người xác nhận kèm lý do; kỳ khoá → không kéo.
**Kiểm thử phần 2 (Lada thật, chạy trên máy):** T10 1.624 đơn, trùng 1.624/1.624 với file xuất tay, 0 lệch tiền / mã ca; T11 1.859 đơn, chứa đủ 1.735/1.735 đơn 4 tỉnh của file Q3 làm tay, 0 lệch tiền. Mỗi kỳ kéo ~15 giây, kéo lại không đổi gì.
So DVBH T10: 1.067 khớp, 4 lệch, 1 không thấy ca, 552 đơn không có mã ca (phần lớn thuộc 1 tài khoản dùng chung của trạm). Lada giả lập 29/29 (sai khoá, bận, mất mạng, file hỏng, đổi cột, đứt giữa chừng, giảm đơn, 2 lượt cùng lúc, kỳ khoá, lịch).
Quyền: Xem / HCNS / Duyệt bấm kéo → 403. 390px không tràn.
**Cần hỏi:** T11 có 124 đơn trên Lada mà file Q3 làm tay không có, trong đó 98 đơn của 1 tài khoản thợ PTDV không có mã ca.

**Phần 3 đã làm (v0.016, yêu cầu "Làm tiếp phần 3"):** `lib/tinhQ3.ts` (tách tiền, ra bậc, ra tiền), tab **Người** ở Kỳ lương › Q3 doanh thu, nút **Xem trước ảnh hưởng** trong form Chính sách Q3, đọc thêm mã ca kiểu cũ trong ghi chú Lada.
- **Who:** mọi vai trò xem Q3 tạm; Làm lương / Quản trị xem trước khi đổi chính sách. **When:** số tính lại ngay khi có đơn mới, đổi giá, đổi chính sách. **Where:** Q3 doanh thu › Người; Tham số › Chính sách Q3 › Sửa.
- **What:** Q3 tạm từng người, tách 4 loại doanh thu, bậc, thưởng mốc, còn thiếu bao nhiêu để lên bậc. Chưa vào bảng lương (phần 5). **Why:** thay file Excel khó dò; mỗi số truy được tới đơn.
- **How:** bấm 1 người → "vì sao ra số này" → Xem đơn. Đổi chính sách: sửa ô → Xem trước ảnh hưởng (chọn được kỳ thử) → Lưu. Chưa có bảng giá / chính sách → màn báo rõ.
**Kiểm thử phần 3:** máy tính của app = bản tính Python độc lập, lệch 0đ ở cả 54 người T11 và 50 người T10 · T11 đúng bằng tổng đã phân tích trước · tổng 4 loại = tổng tiền đơn ở mọi đơn · 20 phép thử biên (đúng ngưỡng, ngày 23 / 24,
LV2, thử việc, hỗ trợ, loại, gán người, thiếu giá, mã ca cũ) · xem trước 8 phép thử, không ghi gì · chạy máy tính này trên doanh thu DVBH đầy đủ T10: 3 / 4 người lệch −0,4% đến +2,8% so với tiền đã trả, 1 người cao hơn 13,1% (chưa rõ, chờ file Q3 T10).
**Phát hiện:** Q3 T10 tính từ Lada thấp hơn thực trả vì (1) Lada thiếu nhiều đơn của ca làm ngày 1–8/10, từ 9/10 đủ khoảng 95–99% doanh thu ở 3 người đã dò; (2) doanh thu của 1 trạm nằm ở 3 tài khoản thợ, chưa gán về người đứng tên.
**Cần chốt:** gán 3 tài khoản thợ trạm về ai (đổi đáng kể Q3 T10 và T11).

**Phần 4 đã làm (26/12/2026, v0.017, yêu cầu "Làm tiếp phần 4"):** migration 0014 (`q3_co_xu_ly`), `lib/coQ3.ts`, tab **Cờ** ở Kỳ lương › Q3 doanh thu, cột "Cờ chặn" ở tab Người.
- **Who:** Làm lương / Quản trị xử lý; mọi vai trò xem. **When:** từ ngày 1 tới ngày 7, sau khi đủ đơn của tháng. **Where:** Q3 doanh thu › Cờ.
- **What:** 7 loại cờ. Chặn duyệt: tiền Lada khác DVBH, sát ngưỡng, linh kiện chưa có giá (của người đạt bậc hoặc sát ngưỡng), tài khoản chưa nối được người. Không chặn: đơn không có mã ca, không thấy ca, chưa kiểm DVBH. **Why:** người chỉ vào chỗ máy không chắc.
- **How:** bấm cờ (hoặc tick nhiều cờ cùng loại) → chọn cách xử lý → lý do → máy tính lại ngay. Đã đóng vẫn mở lại được. Số liệu đổi sau khi đóng thì cờ tự mở lại và quyết định cũ hết hiệu lực.
**Khác BRD:** tài khoản lạ chỉ có đơn 0đ thì không chặn duyệt (không ảnh hưởng tiền); thêm cờ khi gán doanh thu cho người không tồn tại.
**Kiểm thử phần 4:** 19 phép thử trên dữ liệu T10 / T11 thật ở máy (đóng / mở lại trả đúng số cũ, chênh doanh thu đúng bằng phần chênh DVBH, quyền 403, số cũ bị từ chối) · 21 phép thử biên · thao tác trên màn, 390px không tràn. Chưa xử lý cờ nào thì Q3 T10, T11 không đổi so với phần 3.
T10 có 16 cờ chặn, T11 chủ yếu là tài khoản chưa nối được người (T11 chưa có ca DVBH trong app nên chưa so được tiền).

**Phần 5 đã làm (26/12/2026, v0.018, yêu cầu "Làm tiếp phần 5"):** migration 0015 (`q3_duyet`), `lib/duyetQ3.ts`, `routes/duyetQ3.ts`, tab **Duyệt**, quyền mới `q3_duyet`, tắt nhập tay Q3, chi tiết Q3 trên phiếu lương ở cổng CTV / Trạm.
- **Who:** Làm lương gửi; Quản lý duyệt (và Quản trị) duyệt hoặc trả lại; Quản trị bỏ duyệt. **When:** sau khi hết tháng và hết cờ chặn, hạn ngày 9. **Where:** Kỳ lương › Q3 doanh thu › Duyệt (máy tính, điện thoại).
- **What:** duyệt xong app tự ghi khoản Q3 từng người; đơn đổi sau duyệt thì phần chênh sang kỳ sau. **Why:** bỏ nhập tay, mỗi số có người duyệt và truy được tới đơn.
- **How:** Gửi duyệt → Quản lý tick người → Duyệt (hoặc Trả lại kèm lý do) → Làm lương Tính lại lương. Số đổi sau khi gửi thì không duyệt được, phải gửi lại.
**Kiểm thử phần 5:** 29 phép thử cả luồng trên bản sao dữ liệu (đã trả lại nguyên trạng): quyền từng vai trò, 2 người bấm duyệt cùng lúc chỉ ra 1 khoản, đổi chính sách sau gửi bị chặn, trả lại / gửi lại, chênh kỳ sau, bỏ duyệt, kỳ khoá ·
Tính lại lương T10: chỉ đúng khoản Q3 của người được duyệt đổi, mọi người và khoản khác giữ nguyên · 390px không tràn.
**Giới hạn:** app chưa có bảng lương KTV nên khoản Q3 của KTV mới được lưu sẵn, chưa vào bảng lương nào (3 / 4 người đạt Q3 T10 là KTV) — lấy số bằng nút Excel.
**Tóm tắt gửi Mây (yêu cầu "Soạn tóm tắt"):** `thiet-ke/tinh-q3-tu-lada.tom-tat.txt`, đính kèm BRD `thiet-ke/tinh-q3-tu-lada.html` bản 2.
**Trước khi chạy thật:** duyệt trên Mây (đụng tiền lương) · khoá đọc Lada riêng · nạp bảng giá + chính sách Q3 trên bản thật · file Q3 T10 để giải thích khoản lệch 13,1% của 1 người.

## 2026-12-25 – TDH-060 · BRD tính Q3 tự động từ Lada (tài liệu, bản 1)

**Yêu cầu nguyên văn:** "viết BRD phần tính Q3 tự động từ Lada"

**Đã làm:** `thiet-ke/tinh-q3-tu-lada.html` (+ `.spec.py`), 5 bước: chính sách Q3 theo kỳ → máy kéo đơn Lada → tách tiền, tính tạm → xử lý cờ → duyệt, vào bảng lương.
Ngưỡng, tỷ lệ thưởng, số tiền từng người không ghi trong BRD (kho công khai) — bản nội bộ ở `seed/`.
**Chờ:** chủ hệ thống chốt 9 câu cuối BRD, khoá đọc Lada cho app, file Q3 T10. Chưa viết code.

## 2026-12-25 – TDH-060 · v0.013 · Bảng giá linh kiện tính Q3, đổi theo từng kỳ

**Yêu cầu nguyên văn:** "đây là bảng giá tham khảo, xây dựng bảng giá này thành setting có thể thay đổi theo từng kỳ Q3" · "Q3 này chỉ tập trung ở 1 số tỉnh chứ không phải toàn quốc" → "Đúng 4 tỉnh"

**5W1H:** *Ai:* Làm lương sửa, mọi vai trò xem. *Khi nào:* trước khi tính Q3 mỗi kỳ, hoặc khi công ty đổi giá. *Ở đâu:* Tham số › Bảng giá Q3. *Làm gì:* giá niêm yết + giá Đồng Hành + loại
của từng mã linh kiện, mỗi kỳ 1 bảng. *Vì sao:* Lada chỉ có mã + số lượng + tổng đơn, không có tiền từng món, mà màng RO / Korihome / gói có tỷ lệ Q3 riêng.
*Thế nào:* nhập file công ty hoặc file mẫu → xem trước thay đổi → ghi; tạo bảng giá kỳ mới bằng cách sao; sửa từng mã có lý do.

**Đã làm:** migration 0011 (`gia_q3_ky`, `gia_q3`), `lib/giaQ3.ts`, `routes/giaQ3.ts`, màn `GiaQ3.tsx`, bộ đọc file `lib/docGiaQ3.ts` (nhận cả sheet ẩn).
**Kiểm thử (máy local):** phân quyền ghi (Xem / HCNS / Duyệt bị chặn) · xem trước không ghi · file lỗi không ghi gì · nhập lại y hệt = 0 thay đổi · sửa kỳ sau không đụng kỳ trước ·
kỳ chưa có bảng dùng bảng gần nhất trước đó · kỳ lương khoá thì khoá luôn bảng giá đang dùng · 11/11 mã màng / Korihome trên đơn T11 nhận đúng loại · điện thoại 390px.
**Deploy 25/12/2026** (chủ hệ thống: "Đồng ý deploy"; không cần mã Mây vì không đổi luồng, quy trình, cách tính): commit `39f88dd`, build từ bản sạch; migration 0011 remote; Version ID `ac9b1e83`.
Kiểm app thật: trang mở 200, API chưa đăng nhập 401, dev-login 404, bản 0.013. Bảng giá trên app thật còn trống — Làm lương nhập file.
**Còn lại:** phần tính Q3 từ Lada (kéo đơn, tính, cảnh báo) chưa có trong app.

## 2026-12-25 – TDH-060 · Phân tích đánh giá ca, tỷ lệ khớp, BRD đánh giá ca tự động, phân tích Q3 (tài liệu)

**Yêu cầu nguyên văn:** "phân tích và liệt kê các vấn đề 1 case phải được đánh giá để có thể tính lương" · "tất cả các luồng đánh giá này, luồng nào tự động được, tôi cần xây giao diện minh bạch để xác định tắt bật hoặc thay đổi khi cần" ·
"rà soát data thực tế để phân tích cách đánh giá chính xác cho từng tiêu chí… ghi rõ tỷ lệ khớp bao nhiêu %" · "đây là data tính Q3, giúp tôi phân tích tiếp phần này" · "app này chưa triển khai nên dùng chung mã" (TDH-060)

**Đã làm:** `PHAN_TICH_DANH_GIA_CA.md` (13 nhóm tiêu chí) · `PHAN_TICH_TY_LE_KHOP.md` (đo trên T10: đề xuất máy tự chốt 88,2% ca, đúng 96,3%) · BRD bản 1 `thiet-ke/danh-gia-ca-tu-dong.html` (chờ chốt) ·
phân tích Q3 giữ nội bộ ở `seed/` (có chính sách thưởng, số tiền từng người).
**Còn lại:** chủ hệ thống chốt 6 câu cuối BRD; chưa viết code phần đánh giá ca tự động.

## 2026-12-24 – MAY-00973 · Đính chính: việc này thuộc app DVBH, không thuộc app Tính lương

Chủ hệ thống xác nhận MAY-00973 là file Excel "Chỉ số KPI tháng theo khu vực" tải từ app DVBH. BRD bản 1–3 trong `de_xuat_may/` sai phạm vi, không dùng.
Bản 4 nằm ở repo DVBH: `thiet-ke/MAY-00973-kpi-giam-sat.html`.

## 2026-12-24 – MAY-00973 · (tài liệu) BRD bản 3: ghi 7 câu đã chốt + nguyên nhân lệch với app DVBH

**Chủ hệ thống trả lời 7 câu:** (1) 24h chỉ loại ca ở miền núi · (2) chỉ tiêu không phát sinh ca thì bỏ, quy đổi về thang 100% · (3) chốt KPI sau khi chốt lương KTV ·
(4) nguyên văn "không, chỉ bỏ doanh thu khi tính mua linh kiện, không liên quan đến tính lương" → hỏi lại, chọn "Chỉ bỏ ở doanh thu" · (5) theo cột Trưởng nhóm
cuối tháng · (6) chạy thử T11, chính thức T12/2026 · (7) nguyên văn "Lấy thẳng từ sheet của app DVBH => lệnh nhau thì phải tìm nguyên nhân để xử lý".

**Đã làm:** `de_xuat_may/MAY-00973-kpi-giam-sat.html` bản 3, giữ bản 2 ở `…-v2.html` (để ở máy, không commit). Đọc công thức file KPI T10 và mã app DVBH để tìm nguyên nhân lệch:
- 24h: DVBH chưa phân loại miền núi; file T10 chỉ bỏ ca miền núi quá 24h, vẫn giữ ca dưới 24h.
- SLA: file T10 còn trừ khách hẹn lại + chờ linh kiện; DVBH dùng SLA mới.
- Giải trình tồn: DVBH cộng theo ngày, chưa xét thiếu linh kiện. KTV mắc lỗi: hai bộ dữ liệu khác nhau. Doanh thu: DVBH chưa tách tỉnh, chưa có chỉ tiêu.
- Hẹn lịch: cùng nguồn DVBH, không lệch.

**Còn chờ:** duyệt BRD trên Mây; sau đó sửa app DVBH (24h, giải trình tồn, doanh thu; KTV mắc lỗi khi có nguồn) và dựng 2 sheet. Chưa sửa code.

## 2026-12-24 – MAY-00973 · (tài liệu) BRD bản 2 "KPI Giám sát trong file KPI tháng" dạng HTML theo mẫu chuẩn

**Yêu cầu nguyên văn:** "tìm bản BRD: MAY-00973 Bổ sung chỉ số và công thức chấm điểm KPI Giám sát vào file KPI tháng" → "Dựng bản HTML"

**Đã làm:** `de_xuat_may/MAY-00973-kpi-giam-sat.html` (+ `.spec.py`), 5 bước, 7 câu xin chốt. Để ở máy, KHÔNG commit: có ngưỡng / chỉ tiêu nội bộ, kho này công khai.
Không đổi code, không đổi file KPI tháng.

**Khác bản 1 (chữ):**
- Thêm bảng đối chiếu nguồn với sheet "KPIs GS chốt 261222" của app DVBH (chỉ tiêu 8, 9 và 24h đang tính khác quy định) → câu 7 mới.
- Câu 1 (24h miền núi): thêm cách hiểu "chỉ loại ca miền núi", vì quy định vẫn giao mức 24h cho cả 6 khu vực.
- Bổ sung các loại ca không xét doanh thu theo Phụ lục 01.

**Kiểm thử:** mức 6 khu vực chép theo quy định, tổng trọng số 100%, điểm ví dụ do script tính; xem trang ở 1200px và 390px.

**Còn chờ:** Giám đốc duyệt BRD + 7 câu. Chưa duyệt thì chưa sửa file KPI tháng.

## 2026-12-23 – TDH-060 · (tài liệu) BRD bản 1 "Tính lương tự động BO Bảo hành" theo mẫu chuẩn

**Yêu cầu nguyên văn:** "TDH-060 · Chờ BRD · Hệ thống tính lương tự động BO Bảo hành (App Tính lương CTV / Trạm / KTV)" → "tạo fiel BRD"

**Đã làm:** `thiet-ke/TDH-060-tinh-luong-tu-dong.html` (+ `.spec.py`), 8 bước = 8 mốc của kỳ lương, màn hình máy tính + điện thoại, phân quyền, nghiệm thu,
7 câu xin Giám đốc chốt. Số trong màn hình là ví dụ. Không đổi code, không deploy.

**Phát hiện khi đối chiếu code (ghi trong BRD, mục "Việc phải xong trước kỳ T12"):**
- "Lấy ca từ DVBH" chỉ ghi bảng `ca_ky`; máy đề xuất + tính lương đọc `danh_gia_ca`, bảng này hiện chỉ có script T10 nạp → kỳ mới chưa tính được bằng nút bấm.
- `kpi_dau_vao` / `kpi_ky` cũng chỉ có script T10 nạp, app chưa có chỗ nhập KPI.
- Chưa thấy cổng `/api/partner/tinh-luong/ca` trong các bản mã DVBH trên máy.
- Ghi nhận chi và đánh dấu mốc chưa bị chặn khi mốc trước (HCNS kiểm, Trình EO) chưa xong, khác yêu cầu trong SRS mục 4.

**Kiểm thử:** dựng trang, xem ở 1200px và 390px; soát phép cộng trong các ví dụ.

**Còn chờ:** Giám đốc duyệt BRD + 7 câu; bảng lương T11 đã chốt, logic Q3. Chưa duyệt thì chưa sửa code.

## 2026-12-22 – MAY-00973 · (tài liệu) Soạn BRD "KPI Giám sát vào file KPI tháng"

**Yêu cầu nguyên văn:** "MAY-00973" → "gửi BRD là cái gì?" → "Soạn BRD"

**Đã làm:**
- Soạn `de_xuat_may/BRD_MAY-00973_KPI_Giam_sat.txt` (để ở máy, không commit; nội dung dán vào nút "Gửi BRD" trên Mây). Bản này gồm:
  - 12 chỉ tiêu Trưởng nhóm / Giám sát theo quy định KPI 11/2026, tổng trọng số 100%;
  - cách chấm điểm nhóm 1 / nhóm 2;
  - nguồn số cho từng chỉ tiêu: 9 chỉ tiêu lấy từ các sheet có sẵn, 3 chỉ tiêu nhập từ nguồn ngoài;
  - 6 quyết định cần Giám đốc chốt (Q1–Q6).
- Việc đang "Đang xem xét" (Loại 3 — Giám đốc duyệt) nên chưa sửa file KPI tháng.
- Phần nhập thẻ phạt từ Excel (màn Thẻ phạt) code xong hôm nay. Phần này không thuộc MAY-00973 nên để chưa commit, chờ mã việc của app tính lương.

## 2026-12-18 – v0.012 · Màn sửa / cập nhật theo vai trò (khoá kỳ, chi trả, tham số, cổng CTV / Trạm, phản hồi, thẻ phạt)

**Yêu cầu nguyên văn:** "lập kế hoạch các màn hình sửa chữa, cập nhật thông tin cho từng vai trò => phân tích chi tiết các tạo và xây dựn => triển khai lần lượt= > kiểm thử => đánh giá"

**Đã làm:** kế hoạch + phân tích + đánh giá ở `KE_HOACH_MAN_HINH_VAI_TRO.md`. Migration 0010 (`chi_tra`, `phan_hoi`, `the_phat`).
- M1: chặn chung kỳ khoá (`routes/api.ts`), `kyKhoa` gom về `lib/ky.ts`; `routes/chiTra.ts` + màn Chi trả; quyền `chi`.
- M2: `routes/thamSoSua.ts` (sửa hằng số / bảng nhỏ / đơn giá, tạo + gán phiên bản); màn Hằng số & bảng nhỏ, sửa đơn giá ở Mã dịch vụ.
- M3: `lib/congMa.ts` (mã HMAC), `routes/cong.ts` (không đăng nhập), trang `/p/<mã>`; mail có nút mở cổng.
- M4: `routes/phanHoi.ts` + màn Phản hồi CTV / Trạm; quyền `phan_hoi`.
- M5: vai trò KSNB, `routes/thePhat.ts` + màn Thẻ phạt; quyền `the_phat`; khoản từ thẻ không xoá được ở màn Khoản.

**Kiểm thử:** M1 16/16 · M2 (đổi hằng số → 16 người lệch đúng cột, trả lại → 0đ; sao phiên bản 40.050 dòng; khoá phiên bản) · M3/M4 16/16 · M5 (chốt −150.000đ đúng
4 cột, huỷ → 0đ) · ma trận 9 vai trò × màn mới đúng thiết kế, ma trận cũ không đổi · 5 màn mới không tràn ở 390px · đối chiếu T10 lệch 0đ. Đã xoá dữ liệu thử.

**Còn lại:** tờ trình EO, giải trình B2B / mã EO (chờ mẫu), tải ảnh hoá đơn (cần chỗ lưu file), nút nhập thẻ phạt Excel, phần KTV / Đào tạo / Q3 (S4).

## 2026-12-18 – (quy trình) · Lưu khoá vào etx87-khoa, tạo repo GitHub công khai, gỡ dữ liệu thật khỏi file commit

**Yêu cầu nguyên văn:** "dự án yêu cầu thực hiện đủ nguyên tắc lưu file md, commit lên githut, lưu key lên et87" → chọn "Công khai, gộp lịch sử"

**Đã làm:**
- Khoá: thêm worker `tinhluongdvbh` vào danh sách của `dat-khoa`; ghi `tinhluongdvbh__GOOGLE_CLIENT_ID`, `__GOOGLE_CLIENT_SECRET` (`--chi-kho`, client dùng chung)
  và `__SESSION_SECRET` (sinh mới — giá trị cũ không còn lưu ở đâu — kho trước, Cloudflare sau) vào kho `etx87-khoa`. Người đang đăng nhập app thật phải đăng nhập lại; chưa kết nối Gmail nên không mất khoá mã hoá nào.
- Gỡ mã KTV / Trạm thật, số tiền từng người và tổng lương khỏi tài liệu / code / ví dụ giao diện; id trạm tính riêng chuyển sang `seed/tinh_rieng.json` (gitignore).
- Tạo repo công khai `ETX87/tinhluongdvbh`, remote `etx87`. Lịch sử cũ (v0.001–v0.011, còn dữ liệu thật) gộp thành 1 commit gốc sạch; bản lịch sử đầy đủ giữ trên máy ở nhánh `lich-su-cu` (không đẩy).
  Mã commit cũ ghi trong nhật ký (vd `9cf5b5b`, `f389189`) chỉ có ở nhánh đó.

## 2026-12-18 – v0.011 · Tạm tính trạm + chênh lệch tháng trước, bảng kê chi tiết, quyền theo mốc

**Yêu cầu nguyên văn:** "còn việc gì đang chờ không" → "lên kế hoạch rồi triển khai tiếp"

**Đã làm:**
- Phát hiện khi đọc sheet "0.Email LN tạm tính": số Trạm xuất hoá đơn = tạm tính N + chênh lệch (chuẩn − tạm tính) N−1 ("Bảng tổng hợp các tháng") — app chưa có.
  Thêm migration 0009 (`tam_tinh_ky`, `chenh_ky`), `lib/tamTinh.ts`, route `/ky/:ky/tam-tinh`, màn **Tạm tính trạm**; chốt số tạm tính khi lên lịch mail tạm tính.
  `scripts/nap_tam_tinh.py` nạp tạm tính + chênh T10 từ file tay.
- `lib/bangKe.ts` + route `/ky/:ky/bang-ke`: bảng kê 4 nhóm × 11 khoảng km; gắn vào mail tạm tính và phiếu lương. Mẫu mail tạm tính viết lại (tách LN / ĐH, dòng chênh lệch).
- Quyền theo mốc (`MOC[].vai_tro`): Rà công ca → "Rà ngoại lệ", HCNS → "HCNS kiểm"; màn Tiến độ hiện nút cho đúng người.
- `dev-login?vai_tro=` (chỉ local) để kiểm thử phân quyền.

**Kiểm thử:**
- Tạm tính T10: 52/52 dòng khớp file, tổng thực nhận lệch 0đ (1 trạm lệch 1đ VAT do file làm tròn riêng 1 dòng; 1 trạm khác file thiếu công thức, app khớp số thực trả).
- Chênh T10 cho T11 máy tự tính đúng (chênh = số chuẩn − số tạm tính, khớp tính tay).
- Bảng kê: 0 ô lệch với 34 trạm + 4 CTV (file T10).
- Ma trận 8 vai trò × 11 màn xem + 12 thao tác: đúng thiết kế; mốc theo vai trò đúng (403 / qua).
- Typecheck, build xanh; xem màn ở 1440px.

**Cần Hằng xác nhận:** 5 trạm số thực trả khác đề nghị (danh sách trong file đối chiếu cục bộ — chưa trừ giảm trừ?).

## 2026-12-18 – v0.010 · Deploy lần đầu lên Cloudflare

**Yêu cầu nguyên văn:** "key lưu trong \".env\"" → "Đồng ý deploy"

**Đã làm:** tạo D1 `tinhluongdvbh-db` (vùng APAC), chạy migration 0001–0008 (bảng trống, chưa nạp dữ liệu); `wrangler.jsonc` dùng id D1 thật,
lần 1 lỡ gắn D1 giả qua `preview_database_id` → bỏ, deploy lại (bản 2f5a7f3f gắn đúng D1 thật); dữ liệu thử local chép sang file sqlite của id mới. Deploy Worker `tinhluongdvbh`; nạp secret `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
(lấy từ `.env` cục bộ, đã gitignore) và `SESSION_SECRET` (sinh ngẫu nhiên). `MAIL_CHE_DO` vẫn `thu`.

**Còn chờ:** chủ hệ thống thêm 2 redirect URI + bật Gmail API ở Google Console; lưu khoá vào kho `etx87-khoa` bằng `dat-khoa`;
quyết định nạp dữ liệu T10 / T11 lên app thật; tạo hộp thư lương; remote `etx87`.

## 2026-12-18 – (cấu hình) · Chốt địa chỉ app `tinhluongdvbh.dichvu3t.workers.dev`

**Yêu cầu nguyên văn:** "địa chỉ link sẽ là http://tinhluongdvbh.dichvu3t.wokers.dev/" · "xác định tất cả các link cần khai báo trong console google luôn"

**Đã làm:** `wrangler.jsonc` đổi tên Worker `tinhluong` → `tinhluongdvbh`, D1 `tinhluongdvbh-db`, `GOOGLE_REDIRECT_URI` + `FRONTEND_URL` sang địa chỉ mới (https, sửa chính tả "wokers" → "workers").
Ghi 2 redirect URI cần khai báo ở Google Console vào `TONG_HOP_LOGIC.md`. Kiểm: D1 local vẫn đọc được (17.746 ca), typecheck xanh. Chưa tạo D1 thật / chưa deploy.

## 2026-12-18 – (tài liệu) · Chốt hộp thư gửi mail lương riêng

**Yêu cầu nguyên văn:** "Tạo hộp thư riêng" → "đồng ý triển khai phương án đó"

**Đã làm:** ghi quyết định + 3 bước thiết lập vào `TONG_HOP_LOGIC.md` (mục Gửi mail tự động) và `CLAUDE-full.md`. Không đổi code.
- Gmail API bật ở dự án Google Cloud chứa OAuth Client dùng chung; hộp thư gửi là hộp thư chọn lúc "Kết nối Gmail" (hộp thư lương riêng).
- Làm lương không phải kết nối gì; đọc thư trả lời qua uỷ quyền Gmail.

**Chờ chủ hệ thống:** tạo hộp thư lương (báo địa chỉ + Workspace hay Gmail thường); bật Gmail API + redirect + màn đồng ý; tạo D1 / deploy; rồi kết nối và gửi thử.

## 2026-12-18 – v0.009 · Gửi mail tự động qua Gmail API (tạm tính trạm + phiếu lương)

**Yêu cầu nguyên văn:** "muốn gửi tự động mail cho người dùng thì có các phương án nào? người dùng chỉ cần ấn 1 nút là mail sẽ tự lên kế hoạch và gửi đi" → (chọn) "Gmail API (①)"

**Đã làm:**
- Migration 0008: `gmail_oauth` (1 dòng, refresh token mã hoá), `mail_hang_doi`.
- `lib/secretBox.ts` (chép từ vi-pham-app); `lib/gmail.ts` (dựng thư MIME UTF-8, đổi token, `xuLyHangDoi` 20 mail / lượt, thử lại 3 lần, 400 mail / ngày, chế độ thử);
  `lib/mauMail.ts` (mẫu tạm tính trạm, phiếu lương, mail thử).
- `routes/mail.ts`:
  - `/gmail/trang-thai`, `/gmail/ket-noi`, `/gmail/callback` (Admin, `access_type=offline` + `prompt=consent`, kiểm có quyền gmail.send);
  - `/mail/xem-truoc`, `/mail/len-lich`, `/mail/gui-thu`, `/mail`, `/mail/:id/xem`, `/mail/xu-ly-ngay`, `/mail/gui-lai`, `/mail/huy`.
- `index.ts`: hàm `scheduled` (cron mỗi phút trong `wrangler.jsonc`). Biến `MAIL_CHE_DO = "thu"`.
- Màn **Hộp thư gửi** (Hệ thống) và tấm **Lên lịch gửi** (nút ở Bảng lương).

**Kiểm thử (chế độ thử, không gửi mail thật):**
- Tạm tính: 40 trạm, đủ email; phiếu lương bị chặn vì chưa xong "Trình EO" (409).
- Gửi ngay: lô đầu 20 mail gửi liền, phần còn lại ở lượt sau. Bấm lần 2 không gửi trùng. Hẹn giờ quá khứ bị từ chối.
- Hẹn 05/01/2027: mail nằm chờ, không gửi sớm. Huỷ / gửi lại / gửi thử cho tôi đều đúng.
- Cron local (`/cdn-cgi/handler/scheduled`) gửi đúng 2 mail đến hạn.
- Thư MIME giải mã lại đúng tiếng Việt. Thử chèn `Bcc` qua địa chỉ người nhận → bị chặn.
- Đã xoá mail thử. Đã xem màn ở 1440px và 390px, không tràn ngang. Typecheck xanh.

**Chưa làm / cần chủ hệ thống:**
- Chưa gửi thật lần nào: chưa có app trên Cloudflare, chưa kết nối hộp thư, chưa chốt địa chỉ gửi.
- Cần thêm redirect URI `…/api/gmail/callback` vào Google OAuth Client dùng chung, và bật Gmail API trong dự án Google Cloud.
- Nếu OAuth Client đang ở trạng thái "Testing" (loại External) thì quyền gửi hết hạn sau 7 ngày → phải chuyển "In production", hoặc dùng loại Internal (Workspace).
- Bảng kê chi tiết theo nhóm km / dịch vụ (sheet "0.Email LN tạm tính", ~169 cột) chưa đính kèm.

## 2026-12-18 – v0.008 · Đợt S2 (tiếp): màn Danh sách theo ca (gồm form chương trình ATG / BH019)

**Yêu cầu nguyên văn:** "Làm tiếp S2"

**Đã làm:**
- `routes/dsCa.ts` (`LOAI_CA`): 11 loại danh sách nhập tay ghi thẳng vào `danh_gia_ca`:
  - thưởng BH019 / ATG; SVIP; tỷ lệ SVIP theo KTV; không thưởng; phòng ban; giờ trừ;
  - chở máy; 2 lần; ca trùng (ghi cả cờ gốc); gas ĐH; không thưởng ĐH.
- Mỗi loại có danh sách vai trò được sửa. Thêm vai trò B2B vào quyền `ds_ca` → Khánh nhập thưởng ATG.
- GET `/ds-ca` (danh sách đang có + loại được sửa), POST `/ds-ca/ghi` (kiểm từng dòng, có lỗi không ghi, nhật ký).
- Màn **Danh sách theo ca**: bảng mục đang có, nhập Excel / tải mẫu, thêm / sửa 1 mục, bỏ mục đã chọn.

**Kiểm thử:**
- Danh sách T10 hiện đủ: 46 ca trùng, 75 chở máy, 26 đi 2 lần, 23 không thưởng, 13 giờ trừ, 2 BH019, 1 gas ĐH, 8 KTV tỷ lệ SVIP, 1.868 phòng ban.
- 4 dòng sai bị chặn đúng lý do.
- BH019 100.000 + chở máy cho 1 ca của 1 CTV → tổng trước thuế +142.678 (= 100.000 + 50.000 × KPI 85,36%).
- Hoàn tác → khớp 0đ.
- Phát hiện và sửa tràn ngang trên điện thoại (lý do "không thưởng" dài) → cắt "…". 5 màn làm việc ở 390px không tràn. Typecheck xanh.

**Còn lại của S2:** form khai năng lực KTV (mã tay nghề, phục vụ KTV / S4); tạm tính trạm + mail hàng loạt (cần chốt dịch vụ gửi mail).

## 2026-12-18 – v0.007 · Đợt S2 (tiếp): máy tính thưởng ca + mang về bảo hành, tăng tốc máy đề xuất

**Yêu cầu nguyên văn:** "Làm tiếp S2"

**Đã làm:**
- Kiểm bằng Python công thức CA, CE, CJ, DD, CQ, CF (thưởng ca) và CH (mang về) sheet "0.0" file Phí DV T10: khớp **17.755/17.755 ca** (cả CTV/Trạm lẫn KTV).
  Bẫy: Excel `IFERROR(VLOOKUP(...),1)` khi tìm thấy mã nhưng ô trống thì trả 0.
- `lib/thuong.ts`: `gioXuLy`, `tinhThuong` (có tỷ lệ ĐMX ≤ 24h theo KTV), `mangVe`, `napBangThuong`.
  Tính lương tính lại thưởng từ kết quả cuối; máy đề xuất tính mang về trước rồi mới tính dịch vụ.
- Migration 0007: đầu vào thưởng (giờ trừ, phòng ban, SVIP, tỷ lệ SVIP, không thưởng, BH019, xếp hạng, định mức, cờ loại trừ gốc) + `mang_ve_may`.
  Bảng tra `gio_thuong` (8 hàng), `he_so_thuong` (480 mã).
- Tăng tốc ghi hàng loạt: mỗi dòng 1 câu UPDATE theo khoá chính, gom `db.batch` lô 500.

**Kiểm thử:**
- Thưởng ca tính lại khác bản nạp 0 ca; mang về khớp 17.756/17.756; lương vẫn khớp 0đ.
- Máy đề xuất ghi cả kỳ (17.756 dòng): **5,4 giây** (trước ~30 giây); không cần ghi: 1,5 giây. Tính lương 1,8 giây.

**Bài học:**
- `UPDATE … FROM json_each` ở D1 local chạy rất chậm / treo. Truy vấn con tương quan cũng chậm. Đã ghi vào luật CLAUDE.md.
- Chạy `wrangler d1 execute --local` trong lúc Worker local đang xử lý yêu cầu dễ làm yêu cầu bị huỷ ("code had hung").

**Còn lại của S2:** màn nhập danh sách thưởng (SVIP, không thưởng, BH019); form ATG, khai năng lực KTV; tạm tính trạm + mail hàng loạt.

## 2026-12-17 – Quyết định: tiền đò phà chịu thuế

**Yêu cầu nguyên văn:** (hỏi: giữ đò phà chịu thuế hay chuyển sang truy lĩnh không tính thuế) "Giữ chịu thuế"

**Đã làm:** không đổi code (v0.006 đã làm đúng như vậy). Ghi quyết định vào `TONG_HOP_LOGIC.md`, chú thích `routes/doPha.ts`, `CLAUDE-full.md`.
Như vậy: đò phà đã duyệt nằm trong di chuyển → Q2, bị khấu trừ TNCN 10% với CTV, cộng VAT với Trạm.

## 2026-12-17 – v0.006 · Đợt S2 (tiếp): tiền đò phà — khai, duyệt theo mức, cộng vào di chuyển

**Yêu cầu nguyên văn:** (hỏi: tiền đò phà sau duyệt cộng vào khoản nào) "cho vào cột phí di chuyển"

**Đã làm:**
- Migration 0006 bảng `do_pha`; `routes/doPha.ts`: GET `/do-pha`, POST `/do-pha/khai`, POST `/do-pha/duyet` (duyệt / từ chối, kiểm quyền theo mức từng khoản).
- Mức duyệt trong tham số `hang_so_do_pha`: < 50K TNGS / Quản lý duyệt · < 200K Quản lý duyệt · ≥ 200K Quản trị + danh sách email.
  Quyền `/do-pha/*`: Quản trị, Làm lương, Rà công ca, Quản lý duyệt.
- Lõi tính: `tinhNguoi(..., doPha)` cộng tiền **đã duyệt** vào di chuyển sau KPI + Q2 (lọc nước) hoặc di chuyển ĐH. Không nhân KPI. Thêm cột "Đò phà" vào bảng lương.
- Màn **Tiền đò phà**: thẻ số (chờ duyệt / chờ tôi duyệt / đã duyệt / từ chối), bảng có mức và link ảnh, khai mới, tick để duyệt / từ chối có lý do,
  nút "Chọn các khoản chờ tôi". Chi tiết lương hiện dòng đò phà khi có.

**Kiểm thử (API, tài khoản Quản trị):**
- 5 lỗi bị chặn: thiếu bằng chứng, mã ca sai, số tiền 0, từ chối không lý do, duyệt lại khoản đã xử lý. Mức 40K = 1, 250K = 3.
- Duyệt 40K + từ chối 250K → 1 CTV: di chuyển +40.000, Q2 +40.000, tổng trước thuế +40.000, TNCN +4.000.
- Xoá dữ liệu thử → khớp 0đ. Typecheck xanh. Đã xem màn ở 1440px và 390px, không tràn ngang.

**Cần chủ hệ thống biết:**
- Vì cộng vào di chuyển (thuộc Q2) nên đò phà **chịu thuế TNCN 10% (CTV) / VAT (Trạm)**. Nếu muốn hoàn nguyên giá, không thuế, thì phải chuyển sang "truy lĩnh không tính thuế".
- Chưa có email của anh Trường trong danh sách duyệt mức 3; hiện chỉ Quản trị duyệt được mức 3.
- Chưa thử bằng tài khoản Rà công ca / Quản lý duyệt thật.

## 2026-12-17 – v0.005 · Đợt S2 (tiếp): máy tính km / ĐMX / vùng / khu vực / mã DV + màn Các khoản theo người

**Yêu cầu nguyên văn:** "Làm tiếp S2"

**Đã làm:**
- Kiểm bằng Python các công thức cột BX, BM, BH→BN, BJ/BI→BL, DQ/DO/DP→DS (sheet "0.0" file Phí DV T10): khớp 17.755/17.755 ca.
  Mã DV có 1 ca mà chính bảng Phân Mã ghi `#N/A`.
- `lib/deXuat.ts`: `deXuatThem()` (vùng, khu vực, ĐMX / thay lõi, điểm xuất phát, km) và `maDichVu()`.
  10 bảng tra mới trong `bang_tra`: nơi đi ×3, Đo KM 23.142 cặp, khu vực theo huyện, km riêng ×2, 7 tỉnh MN, phân mã ×2.
- Máy đề xuất: chỉ ghi dòng có thay đổi (lần chạy lặp lại = 0 dòng ghi); thêm cờ "chưa đo km" / "chưa có điểm xuất phát".
- Tính lương: tính lại mã DV từ dịch vụ / sự vụ cuối.
- API `/ra-soat/km`: Minh Anh nhập km, cặp điểm được lưu vào bảng Đo KM. Màn rà có nút "Nhập km…" và cột điểm xuất phát → điểm đến.
- `routes/khoan.ts` + màn **Các khoản theo người**: nhập tay, Excel (tự tìm dòng tiêu đề, kiểm từng dòng, có lỗi thì không nạp), tải mẫu, xoá có lý do,
  quyền HCNS theo loại, khoá khi kỳ đã chi.
- Migration 0005.

**Kiểm thử:**
- Trong app: km máy = km chốt 17.756/17.756; ĐMX, vùng 100%; khu vực lệch 3 ca, đúng 3 ca "loại trừ nhưng đã trả" đã biết từ S1.
- Mã DV tính lại khác bản nạp 0 ca. Lương vẫn khớp 0đ.
- API khoản:
  - 3 dòng sai → 4 lỗi theo dòng, không nạp;
  - Q3 100.000 → tổng trước thuế 1 CTV +100.000, đối chiếu báo đúng 1 người;
  - xoá thiếu lý do bị chặn; xoá có lý do → về 0đ.
- Nhập Excel qua giao diện:
  - file có 2 dòng lỗi → hiện 2 lỗi, không nạp;
  - file đúng → nạp 2 dòng, loại ghi tiếng Việt vẫn nhận.

  Đã xoá dữ liệu thử, xác nhận 0đ.
- Typecheck xanh. Đã xem màn ở 1440px và 390px, không tràn ngang.

**Lưu ý:**
- Máy đề xuất mất ~30 giây ở local, chủ yếu do **đọc** ~40.000 dòng bảng tra + mô hình.
  Cần tối ưu (chỉ đọc cặp Đo KM cần dùng, lưu đệm mô hình) trước khi lên bản thật. Một lần gọi bị Worker local huỷ ("code had hung") khi chạy cùng lúc nhiều lệnh.
- Vite HMR có lúc giữ bản module cũ khi file đang sửa dở → phải khởi động lại máy chủ giao diện (chỉ ảnh hưởng máy dev).
- Vẫn chưa thử bằng tài khoản vai trò Rà công ca / HCNS thật.

## 2026-12-17 – v0.004 · Đợt S2: máy đề xuất đánh giá ca + rà ngoại lệ trên app

**Yêu cầu nguyên văn:** "Bắt đầu S2"

**Đã làm:**
- Đọc công thức sheet "0.0" của file Phí DV T10 (bản còn công thức). Tầng A gồm 2 phần:
  - công thức máy làm được: dịch vụ / sự vụ từ lỗi linh kiện, mã DV, km tra bảng "Đo KM"…;
  - danh sách người rà tay: "10. GS rà soát" ~4.970 ca, check chở máy, 2 lần, ca trùng….
- Đo trên T10:
  - máy tái tạo "dịch vụ / sự vụ từ hệ thống" 17.755/17.755 ca;
  - TNGS phản hồi 2.384 ca lọc nước CTV/Trạm, nhưng chỉ 1.083 ca (12%) thật sự đổi kết quả, chủ yếu hạ "Bảo hành tại nhà" xuống "Khảo sát" (894 ca).
- Điểm rủi ro, kiểm trung thực (học ngày 1–15, thử ngày 16–31):
  - chỉ dùng trường có cấu trúc: rà 33% bắt 73%;
  - thêm chữ "Cách xử lý": rà 33% bắt **83%**, rà 43% bắt **89%**.
- Code:
  - `lib/deXuat.ts` (chuỗi quy tắc); `lib/ruiRo.ts` (mô hình đếm từ);
  - `routes/raSoat.ts`: máy đề xuất cho kỳ, học mô hình, danh sách rà, giữ / sửa có lý do, khoá đầu vào KPI;
  - migration 0004.
- Vai trò "Rà công ca" được phép thao tác ở `/ra-soat/*`.
- Màn **Rà ngoại lệ**:
  - nút gạt Cần rà / Tất cả;
  - thẻ số: cần rà, đã rà, còn lại, khác máy;
  - bảng có lý do cần rà và điểm rủi ro;
  - tick để giữ / sửa hàng loạt; tấm chi tiết hiện đủ chữ "Cách xử lý".
- Kit: `TamTruot` có thêm dự phòng `setTimeout` để tấm vẫn mở khi tab chạy nền.
- Script nạp: thêm trường CRM đầu vào cho máy + bảng lỗi linh kiện (3.975 dòng). Đầu vào KPI đã khoá thì không ghi đè.

**Kiểm thử:**
- Máy đề xuất trong app khớp 17.755/17.755 ca với Excel.
- T10 sau đề xuất: 3.110 ca cần rà (3.005 rủi ro cao · 141 nạp gas · 42 km > 100 · 73 điều hoà).
- Lương vẫn khớp 0đ, vì kết quả đã rà được giữ nguyên.
- Thao tác trên giao diện:
  - lưu khi chưa có lý do → bị chặn;
  - sửa 2 ca → lưu đúng, có nhật ký trước / sau;
  - "Giữ như máy" 1 ca → Q2 của 1 trạm tăng 389.606đ, đối chiếu báo đúng 1 người lệch.
- Sau khi thử: nạp lại T10 gốc, xác nhận khớp 0đ.
- Khoá KPI: 170 dòng; khoá lần 2 không đổi gì.
- Typecheck xanh. Đã xem màn ở 1440px và 390px, không tràn ngang.

**Lưu ý:**
- Mô hình rủi ro của T10 đang **học và chấm trong cùng kỳ**, chỉ để minh hoạ; số thật phải xem từ kỳ T11 (học từ T10).
- **Chưa thử với tài khoản vai trò "Rà công ca" thật.** Đăng nhập local chỉ có tài khoản Quản trị; quyền mới được kiểm qua code.
- "Máy đề xuất" chạy khoảng 20 giây ở local (ghi 17.756 dòng); cần tối ưu (chỉ ghi dòng thay đổi) trước khi lên bản thật.

## 2026-12-17 – v0.003 · Đợt S1 (tiếp): lương điều hoà + KPI tự tính — khớp 0đ

**Yêu cầu nguyên văn:** "Làm tiếp S1"

**Đã làm:**
- Đọc công thức "10.Data ĐH", "10.Lương ĐH" và KPI ("10.KPI CTV, Trạm", "10.KPI ĐHKK" trong file chấm công T10). Kiểm bằng bản tính Python trước khi đưa vào app.
- `lib/kpi.ts`: KPI lọc nước 9 chỉ tiêu, KPI điều hoà 6 tỷ lệ. Hằng số nằm trong bảng tham số (`hang_so_kpi`).
- `tinhLuong.ts`: thêm `tinhCaDH()` (di chuyển theo nhóm cùng khách, công ca theo loại máy, thưởng theo giờ sửa, thưởng thêm 50K, gas, vận chuyển).
  `tinhNguoi()` gộp lọc nước + điều hoà, nối 2 ngưỡng thuế chéo, ra tổng thực lĩnh.
- Migration 0003: thêm trường cho ca điều hoà, bảng `kpi_dau_vao`, cột `nhom` (LN/ĐH) cho kết quả từng ca.
- Script nạp: thêm trường điều hoà, gas và không thưởng nhập tay, truy lĩnh/truy thu ĐH, bảng tra ĐH, đầu vào KPI, số chốt ĐH.
- Màn Bảng lương:
  - thẻ Điều hoà, thẻ KPI theo từng chỉ tiêu, dòng Tổng thực lĩnh LN + ĐH;
  - bảng từng ca có cột Lọc nước / Điều hoà;
  - cột mới ĐH và tổng thực lĩnh.

**Kết quả:** đối chiếu với T10 đã chốt — **8.832/8.832 ca** (8.759 LN + 73 ĐH), **142/142 người** lệch 0đ ở mọi cột tiền, **KPI app tự tính khớp**.
Thực lĩnh LN và ĐH khớp số chốt. Typecheck xanh. Đã xem màn ở 1440px và 390px, không tràn ngang.

**Phát hiện:**
- Thưởng hoàn thành sớm ĐH: chỉ ca **thứ 2** trong nhóm cùng khách cùng ngày bị mất thưởng, ca thứ 3 trở đi vẫn được thưởng (công thức kiểm "= 2"). T10 có 7 nhóm như vậy. Cần chị Hằng xác nhận.
- File chấm công bị sửa sau khi chốt lương: chỉ tiêu lặp ĐH của 1 trạm được thêm sau, nếu tính lại sẽ ra KPI 95,5% thay vì 92,9% đã trả.
  Vì vậy đầu vào KPI phải lấy theo bản đã chốt. Từ S2 app sẽ **khoá đầu vào KPI theo kỳ** để không xảy ra nữa.

**Chưa làm:** tính thực đạt KPI thẳng từ DVBH; máy tự đánh giá ca + màn rà ngoại lệ (S2); song song T11 (chờ file T11 đã chốt).

## 2026-12-17 – v0.002 · Đợt S1: lõi tính lương CTV / Trạm lọc nước — khớp 0đ với T10 đã chốt

**Yêu cầu nguyên văn:** "Bắt đầu S1"

**Đã làm:**
- Đọc công thức file "2026.10 - C. Bảng lương, KPI cho CTV Trạm - LN, ĐH (chốt)": chuyển .xlsb → .xlsx bằng Excel trên máy, quét công thức mọi dòng.
  Kết quả: tính theo 2 tầng.
  - Tầng A (đánh giá ca, sheet "0.0"): phân loại, km, mã DV, thưởng… do người rà.
  - Tầng B (công thức tiền): "Data LN" tính từng ca, "Lương LN" tổng hợp theo người, với 2 bộ công thức (CTV / Trạm).
- Kiểm bằng bản tính tham chiếu Python trước, rồi viết `backend/src/lib/tinhLuong.ts`.
  Thêm bảng: `danh_gia_ca`, `kpi_ky`, `khoan_ky`, `bang_tra` (có phiên bản), `luong_ca`, `luong_nguoi`, `chot_nguoi`, `chot_ca`.
- Script `scripts/nap_t10_luong.py` nạp đánh giá ca (17.756), KPI (136), khoản theo người (57), bảng tra (627) và số chốt (137 người, 8.759 ca).
- API: tính lương kỳ, bảng lương, chi tiết một người, đối chiếu. Mốc "Máy tính" tự xong khi tính.
- Màn mới:
  - **Bảng lương CTV / Trạm**: bấm một người để xem thu nhập → thuế → giảm trừ → thực lĩnh, các khoản, từng ca kèm "vì sao ra số này".
  - **Đối chiếu số chốt**.

**Kết quả kiểm thử:** tính trong app 0,7 giây. **Khớp 8.759/8.759 ca và 137/137 người ở cả 27 cột tiền.**
Tổng thực lĩnh = số chốt. Typecheck và build xanh. Đã xem màn ở 1440px và 390px, không tràn ngang.

**Phát hiện cần làm lương xác nhận:**
- 3 ca bị ghi "Ca trùng, lặp, loại trừ" ở sheet "0.0" nhưng vẫn được trả lương trong "Data LN".
  App đang giữ theo số đã trả.
- Cột P của bảng lương có tiêu đề "Bỏ" nhưng vẫn bị trừ trong công thức. T10 có 1 trạm bị trừ khoản này. App đặt tên khoản này là "Trừ trước thuế".
- Với Trạm, phạt thẻ không trừ trong thực lĩnh của file Excel mà trừ riêng khi nạp App lương HCNS.
- Excel so sánh chữ không phân biệt hoa thường (vd "XLSC quầy kệ"); app làm theo đúng như vậy.

**Chưa làm:** lương điều hoà; KPI tự tính từ chỉ tiêu; máy tự đánh giá ca (tầng A) + màn rà ngoại lệ (S2); chạy song song T11 (chờ file T11 đã chốt).

## 2026-12-17 – v0.001 · Đợt S0: dựng khung app, nạp dữ liệu đối chứng T10

**Yêu cầu nguyên văn:** "Bắt đầu S0"

**Đã làm:**
- Tạo repo Git + app Worker `tinhluong` (Hono + D1 + React), chép khung đã chạy thật từ app Mua doanh thu DVBH (đăng nhập Google, phân quyền, bộ kit giao diện 3T).
- 8 vai trò: Quản trị, Làm lương, Rà công ca, HCNS, B2B, Đào tạo, Quản lý duyệt, Chỉ xem. S0 chỉ phân 3 mức: Quản trị / Làm lương (thao tác) / còn lại chỉ xem.
- Kỳ lương + 8 mốc có hạn (dữ liệu ngày 1 · rà ngày 4 · chốt ngày 9 · HCNS ngày 11 · EO ngày 12 · khiếu nại ngày 14 · chi ngày 15), luồng ngang + "▾ Xem chi tiết".
- Bảng tham số có phiên bản theo kỳ: mã dịch vụ + đơn giá, mã tiêu chuẩn. Danh bạ KTV / CTV / Trạm. Bản chụp ca của kỳ.
- Script `scripts/nap_t10.py`: nạp 491 mã, 2.779 mã tiêu chuẩn, 851 nhân sự, 17.746 ca T10 từ file Excel làm tay (bộ đối chứng S1).
- Đối chiếu trường cần cho tính lương với cột DVBH (màn Hệ thống › Nguồn dữ liệu): 12 có sẵn, 3 một phần, 3 chưa có
  (địa chỉ khách hàng để đo km, ca chở máy / đi 2 lần, điểm đào tạo).
- Viết sẵn hợp đồng cổng DVBH `/api/partner/tinh-luong/ca` (phía DVBH chưa làm).
- Tạo `CLAUDE.md` (rút gọn) + `CLAUDE-full.md`; cập nhật `TONG_HOP_LOGIC.md`, `SRS_tong_hop.md`.

**Kiểm thử:** typecheck backend + frontend, build xanh. Chạy local, xem 8 màn ở 1440px và 390px (không tràn ngang). Thử API: mở kỳ tự nhận đúng phiên bản tham số;
lấy ca DVBH báo rõ "chưa có khoá"; mốc sai tên bị chặn.

**Chưa làm / chờ:**
- D1 thật + deploy: chờ chủ hệ thống cho phép tạo tài nguyên Cloudflare. Repo chưa có remote `etx87` (chưa push).
- Phía DVBH: mở cổng `/api/partner/tinh-luong/ca` + cấp khoá (sửa repo DVBH — cần chủ hệ thống đồng ý).
- Còn thiếu từ nghiệp vụ: logic Q3 (Vũ), file lỗi lặp 2 năm, bảng lương T11 đã chốt, dữ liệu đào tạo.
- Cột "Phân loại tính công ca" trong file tay chỉ có ở ~3.900/17.746 ca → S1 lấy phân loại công ca từ bảng lương chốt T10.

## 2026-12-17 – Lập kế hoạch triển khai sau khi Giám đốc duyệt phương án

**Yêu cầu nguyên văn:** "Phương án đã được giám đốc duyệt: => giờ chúng ta sẽ cần lập kế hoạch để triển khai hệ thống tính lương tự động như đã báo cáo"

**Đã làm:**
- Đọc lại slide đã duyệt (`BO_Bao_hanh_tinh_luong_AI_slideshow.html`): bảng 52 bước, 5 việc chuyển đổi, lịch 14/12 → 15/01/2027.
- Đối chiếu với tình hình ngày 17/12: chưa có app thật, logic còn thiếu Q3, file lặp 2 năm, lương T11 đã chốt, dữ liệu đào tạo.
- Tạo `KE_HOACH_TRIEN_KHAI_APP_TINH_LUONG.md`: kiến trúc (Worker riêng + D1 + Service Binding DVBH / linh kiện), 9 module, lịch mới S0–S5, việc cần từng người, rủi ro.
  - Đổi so với slide: đối chứng trước bằng kỳ T10 (đã đủ file chốt), song song T11 lùi sang 26–27/12, lương KTV T11 vẫn làm tay (app chỉ chạy so sánh), Phần 2 Đợt 1 chỉ làm phí NSKX, phần còn lại từ 16/01/2027.
- Tạo `SRS_tong_hop.md` (bản đầu). Cập nhật `TONG_HOP_LOGIC.md`: đổi trạng thái từ "chờ chốt" sang "đã duyệt".

**Chưa làm / chờ:** Giám đốc xác nhận việc lương KTV T11 lùi 1 kỳ. Thu đủ logic trước 19/12. Thư mục này chưa phải repo Git; tạo repo khi bắt đầu S0.

## 2026-12-15 – Rà soát các bước còn cần người (68 bước)

**Yêu cầu nguyên văn:** "các dòng còn cần xử lý của con người => đều cần phải giải thích lý do và hướng đề xuất để cắt bỏ như file tôi gửi, hãy giúp rà soát và làm lại báo cáo"

**Đầu vào:** `Desktop\Hien_trang_quy_trinh_tinh_luong_BO_68_buoc.xlsx`. Đây là bản người dùng đã thêm cột N "Giải đáp thắc mắc" và cột O "hướng đề xuất", nhưng mới điền khoảng 25/68 dòng.

**Đã làm:** tạo `Hien_trang_quy_trinh_tinh_luong_BO_68_buoc_ra_soat_cat_giam.xlsx`
- Sheet "Hiện trạng 68 bước":
  - Cột N: lý do còn cần người. Trả lời các câu hỏi đang để ở cột M (dòng 4, 10, 11, 13).
  - Cột O: hướng cắt bỏ. Đã điền đủ 68 dòng.
  - Cột P–S: hiện còn cần người hay không, kết luận ①/②/③, người còn lại sau khi cắt, việc cần làm để cắt.
- Ý kiến người dùng đã viết thì giữ lại và viết gọn. Riêng cột O dòng 4 (hẹn lịch) đang chép câu của phần thẻ phạt, nên đã viết lại cho đúng nội dung.
- Thêm sheet "Rà soát cắt giảm": đếm số bước theo kết luận và theo giai đoạn (dùng công thức), 3 thay đổi lớn, 9 quyết định cần chốt.

**Kết quả:**
- Có 52/68 bước hiện còn cần người.
- Sau khi cắt theo đề xuất: 30 bước cắt hẳn (14 trong số này đang còn người), 24 bước chỉ xử lý ngoại lệ, 14 bước giữ người nhưng rút gọn.

**Kiểm thử:** đọc lại file bằng openpyxl. Đủ 68 dòng có N và O, số đếm khớp.

**Chưa kiểm:** công thức chưa được tính lại (máy không có LibreOffice), Excel sẽ tự tính khi mở file. Các ngưỡng (20% KM, ±15% / ±20% HCNS, mẫu 5–10%) chỉ là đề xuất, chờ chủ hệ thống chốt.
