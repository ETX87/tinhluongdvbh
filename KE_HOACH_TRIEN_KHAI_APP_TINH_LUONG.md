# Kế hoạch triển khai App Tính lương BO Bảo hành (Phần 1 – đã duyệt)

> Lập ngày 17/12/2026, sau khi Giám đốc duyệt phương án trong `BO_Bao_hanh_tinh_luong_AI_slideshow.html`.
> Tài liệu đi kèm: `SRS_tong_hop.md` (yêu cầu), `TONG_HOP_LOGIC.md` (logic tính), `nhat_ky_lam_viec.md` (nhật ký).

## 0. Mục tiêu đã duyệt (giữ nguyên)

| Chỉ số | Hiện tại | Mục tiêu | Đo bằng |
|---|---|---|---|
| Dữ liệu tháng sẵn sàng | ngày 4–8 | **ngày 1** | Ngày có dữ liệu trên app |
| Chi lương CTV/Trạm | ngày 18 | **ngày 15** | Ngày Trang chi lương |
| Bước trễ do "chờ lặp / công ca" | kỳ nào cũng có | **0** | Cột "Hoàn thành" trên checklist |
| Lệch số giữa app và làm tay | chưa đo | **0đ** | Đối chiếu khi chạy song song |
| Giờ công của Hằng mỗi kỳ | chưa đo | **giảm ≥ 30%** | Ghi giờ thật trong kỳ T12 |

Phạm vi: 52 bước của kỳ lương. Máy nhận 25 bước, bỏ 2 bước, 6 bước máy chuẩn bị – người quyết. Các bước ký / trình EO, chi tiền, HCNS kiểm soát vẫn giữ người.
**Mốc cứng:** lương T12 (kỳ 01/01/2027) chạy chính thức trên app.

## 1. Tình hình tại ngày 17/12 so với lịch gốc

| Mốc trong slide | Lịch gốc | Thực tế 17/12 | Xử lý |
|---|---|---|---|
| Chốt logic (Hằng, Vũ nộp) | 14–15/12 | Đã có trong thư mục: bảng phân mã T10, quy tắc NSKX + file NSKX T11, file KSNB check phí DV T10, bảng phí DV và giải trình ca không thu phí (CTV, KTV), bảng lương CTV/Trạm/KTV T10 đã chốt, CSTN, quy định KPI. **Còn thiếu:** logic Q3 (Vũ), file lỗi lặp 2 năm, bảng lương T11 đã chốt, dữ liệu đào tạo | Xin bổ sung **trước 19/12** (mục 5) |
| Dựng hệ thống | 15–18/12 | Chưa có app thật. Mới có bản mô phỏng HTML (`Prototype-BO-Tinh-luong.html`) | Dựng từ 18/12, lịch mới ở mục 3 |
| Chạy song song lương T11 CTV/Trạm | 19–20/12 | Chưa làm được | Lùi sang 26–27/12. **Đối chứng trước bằng kỳ T10** vì T10 đã có đủ file chốt |
| Lương KTV T11 dùng số của app | 23/12 | Không kịp | **Đổi:** KTV T11 vẫn làm tay, app chỉ chạy so sánh. KTV dùng số của app từ kỳ T12 |
| Nghiệm thu, đào tạo | 28–31/12 | — | Giữ nguyên |
| Lương T12 chạy hẳn | 01/01/2027 | — | **Giữ nguyên** |

→ Cần Giám đốc biết 1 thay đổi: **lương KTV T11 không chuyển sang app** (lùi 1 kỳ). Kỳ CTV/Trạm T12 vẫn đúng mốc.

## 2. Kiến trúc (dùng lại mẫu các app QLBH 3T đang chạy)

- **App riêng** Worker `tinhluongdvbh` (Cloudflare Workers + Hono + D1 + React), cùng kiểu app *Mua doanh thu DVBH*. Không nhét vào app DVBH, vì DVBH đã nặng và lương cần phân quyền riêng.
- **Lấy dữ liệu:** Service Binding tới `dvbh` (ca, công ca, địa chỉ, SLA, KPI) và `linhkien` (đặt hàng linh kiện, ca xuất hoá đơn – B04). Đầu kỳ chụp một lần dữ liệu tháng N vào D1 của app lương ("snapshot kỳ"). Tính lại thì dùng bản chụp, không đọc lại DVBH nhiều lần (DVBH có ngân sách đọc D1).
- **Logic không viết cứng trong code:** đơn giá, mức phạt, trọng số KPI, ngưỡng km, bảng phân mã đều nằm trong **bảng tham số có hiệu lực theo kỳ**. Hằng sửa trên màn "Tham số", không cần sửa code. Kỳ đã khoá giữ nguyên phiên bản tham số đã dùng.
- **Truy vết:** mọi con số lương có nút "vì sao ra số này" (công thức + ca gốc). Mọi lần sửa tay ghi lại người, giờ, số cũ → số mới.
- **Trạng thái kỳ lương:** Nhận dữ liệu → Máy tính → Rà ngoại lệ → Chốt bộ phận → HCNS kiểm → Trình EO → Gửi / khiếu nại → Khoá. Hiển thị bằng luồng ngang + "▾ Xem chi tiết".
- **Giao diện:** skill `khung-giao-dien-3t` + `giao-dien-apple`. Bảng Excel dùng chung, lọc chọn nhiều, công cụ ở thanh trên, nút duyệt / chốt ở thanh hành động đáy.
- **Đăng nhập:** Google như các app khác. Vai trò: Làm lương (Hằng), Rà công ca (TNGS, Thiện, Minh Anh), HCNS (Trang), B2B, Đào tạo, KD, Quản lý duyệt, Chỉ xem. CTV/Trạm xem phiếu lương của mình và khiếu nại qua link riêng.

## 3. Lịch triển khai mới

| Đợt | Ngày | Làm gì | Bước | Xong khi |
|---|---|---|---|---|
| **S0 · Khởi động** | 17–19/12 | Thu đủ logic còn thiếu. Tạo repo, khung app, đăng nhập, vai trò, bảng D1. Thử API DVBH / linh kiện: có đủ trường (hình thức công ca, địa chỉ KH, kho, ngày hoàn thành) không. Nạp tham số T10 | — | Đọc được ca T10 từ DVBH vào app. Có danh sách trường còn thiếu |
| **S1 · Lõi tính CTV/Trạm** | 19–24/12 | M1 Dữ liệu kỳ · M2 Công ca + km + mẫu nạp gas · M4 Chấm công, KPI, SLA · M5 Phí DV NSKX, bảng mã, ca không tính lương · M7 Bảng lương CTV/Trạm (Q2, thưởng, truy thu, phạt, VAT 8%, TNCN) | B01–B09, B16, B18, B22–B24, B27, B31 | **Chạy lại kỳ T10, lệch 0đ** so với bảng lương CTV/Trạm T10 đã chốt (từng người, từng khoản) |
| **S2 · Rà trên app + form** | 22–27/12 | Màn rà ngoại lệ cho TNGS / Thiện / Minh Anh (thay 3 vòng gửi file). Form: tiền đò phà (duyệt theo mức 50K / 200K), trừ tiền linh kiện (HCNS), chương trình ATG (KD), khai báo năng lực KTV, giải trình B2B. Tạm tính trạm + mail hàng loạt | B07, B10, B12–B15, B17, B18b, B21, B28, B30, B32–B33, B38 | Từng vai trò làm được việc của mình trên app, không cần gửi file |
| **S3 · Song song T11** | 26–27/12 | Chạy kỳ T11 CTV/Trạm trên app, so với bảng Hằng đã chốt T11. KTV T11 chạy so sánh | — | Lệch 0đ, hoặc mỗi khoản lệch đều có lý do và đã sửa. **Khoá bản v1.0** |
| **S4 · Lương KTV + Q3** | 24–30/12 | M8 Lương KTV (TN = Q1 + PC + Q2 + Q3), phân loại ca không thu phí (10 điều kiện), Q3 tự tính khoảng 90% theo logic của Vũ | B35, B39, B45–B51 | So KTV T10 / T11 lệch 0đ |
| **S5 · Nghiệm thu** | 28–31/12 | Kiểm thử phân quyền, khoá kỳ, xuất Excel, khôi phục. Hướng dẫn sử dụng theo 5W1H có ảnh chụp app. Đào tạo theo vai trò. Giám đốc ký nghiệm thu | — | Biên bản nghiệm thu v1.0 |
| **Chạy thật T12** | 01–15/01/2027 | Ngày 1 dữ liệu tự có · ngày 4 hạn rà công ca · ngày 5 tạm tính trạm · ngày 9 chốt KPI CTV · ngày 12 gửi bảng lương · ngày 15 chi. Giữ mẫu file tay T11 làm dự phòng, không làm song song | Toàn bộ CTV/Trạm | Chi CTV/Trạm **ngày 15/01** |
| **KTV T12** | 20–31/01 | Lương KTV kỳ T12 chạy trên app | B45–B51 | Gửi lương KTV đúng hạn |
| **Đo kết quả** | 15/01 + 31/01 | Đo 5 chỉ số mục 0. Chốt lịch mới cho lương KTV (quyết định số 4 trong slide) | — | Báo cáo Giám đốc |

**Phần 2 (các việc BO ngoài lương):** slide đề xuất Đợt 1 chạy 21–31/12. Đề xuất **chỉ làm phí NSKX** trong đợt này, vì dùng chung lõi với B22. Đối soát KRF, thu hồi ĐMX, phí PLP, sắp ca tồn làm **từ 16/01/2027**, khi kỳ T12 đã chạy xong, để không tranh người với mốc lương T12.

## 4. Module và bước phụ trách

| Module | Nội dung | Nguồn dữ liệu |
|---|---|---|
| M1 Dữ liệu kỳ | Snapshot ca hoàn thành tháng N, ca xuất hoá đơn, chỉ tiêu đúng hạn / 24h / tiền về, hẹn lịch 120', điểm đào tạo | DVBH, Linh kiện, dữ liệu đào tạo |
| M2 Công ca | Ghép mã DV (SP → nhóm TB / DV / sự vụ cấp 1), công ca theo hình thức, ca chở máy, đi 2 lần, đo km 1 chiều với ngưỡng 100 → 90 → 80 km, mẫu ngẫu nhiên nạp gas, danh sách ca lệch | DVBH, bảng phân nhóm SP |
| M3 Lỗi lặp | Tỷ lệ lặp theo nguyên tắc tính lặp. QC chỉ phân xử khi có khiếu nại | DVBH + file lặp 2 năm |
| M4 Chấm công · KPI · thẻ phạt | Chấm công từ hoạt động thực tế + đơn nghỉ. KPI 2 nhóm (cao là tốt / thấp là tốt, min 1). Thẻ phạt: ghi nhận → giải trình 1 lần → KSNB chốt | DVBH, form thẻ phạt |
| M5 Phí DV · doanh thu | Phí NSKX, kiểm 3 cột doanh thu, ca không tính lương, truy thu, bảng mã setting, ca B2B cần giải trình, ca không thu phí | DVBH, báo cáo 3T, file KSNB |
| M6 Form | Đò phà, trừ tiền HCNS, ATG, năng lực KTV, giải trình B2B, mã EO đào tạo | Người dùng nhập |
| M7 Lương CTV/Trạm | Q2 = (công ca + di chuyển) × KPI. TN = Q2 + Q3 + thưởng + truy lĩnh − truy thu − phạt − trừ LK. Trạm VAT 8%, CTV khấu trừ TNCN. Tạm tính, phiếu lương, mail, khiếu nại có hạn | M1–M6 |
| M8 Lương KTV | TN = Q1 + PC + Q2 + Q3. KPI BO | M1–M6 |
| M9 Kiểm soát | Đối chiếu với file tay, nhật ký sửa, khoá kỳ, xuất tờ trình EO / Excel | — |

## 5. Việc cần từ từng người (hạn 19/12, trừ khi ghi khác)

| Ai | Cần gì | Dùng cho |
|---|---|---|
| Hằng | File lỗi lặp 2 năm. Bảng lương CTV/Trạm + KTV **T11 đã chốt**. File truy thu đang làm với KSNB. Mẫu tờ trình EO (tạm tính, KPI CTV, lương) | M3, S3, M5, M9 |
| Vũ | Logic Q3 (công thức + các trường hợp đổi theo tháng) | S4 |
| Thái | Làm việc với Ms Hoa về dữ liệu đào tạo. Xác nhận trường còn thiếu trên DVBH (S0) | M1 |
| Trang (HCNS) | Mẫu file trừ tiền linh kiện / SNK. Cách HCNS kiểm lương hiện nay (cột nào, ngưỡng nào) | M6, M7 |
| Khánh (KD/B2B) | Mẫu chương trình ATG. Đầu mối B2B giải trình trên app | M6 |
| Thiện · TNGS · Minh Anh | Rà công ca trên app, **hạn ngày 4** hằng tháng | M2 |
| Giám đốc | Ban hành 2 quy định: (1) hạn rà công ca ngày 4; (2) CTV/Trạm khiếu nại trên app trong hạn, quá hạn coi như đồng ý. Chấp thuận KTV T11 lùi 1 kỳ | Mục 1, 3 |

## 6. Rủi ro và cách xử lý

| Rủi ro | Cách xử lý |
|---|---|
| Thiếu logic Q3 / file lặp đến sau 19/12 | Bước đó cho nhập tay trên app (Vũ upload Q3, Thiện nhập tỷ lệ lặp). Tự động sau. Không chặn mốc T12 |
| DVBH thiếu trường (hình thức công ca, toạ độ / địa chỉ chuẩn) | Phát hiện trong S0. Bổ sung API ở DVBH, hoặc nạp file tạm cho kỳ T12 |
| Lệch số khi song song | Không khoá v1.0 khi chưa giải thích hết các khoản lệch. Nếu đến 31/12 vẫn còn lệch, kỳ T12 chạy cả 2 cách và chi theo số làm tay |
| Người dùng chưa quen, vẫn gửi file | Đào tạo theo vai trò trong S5. Hằng không nhận file ngoài app từ kỳ T12 |
| Tính sai thì chi sai tiền | HCNS kiểm + trình EO giữ nguyên. App chặn gửi / chi khi kỳ chưa duyệt. Có nhật ký và khoá kỳ |
