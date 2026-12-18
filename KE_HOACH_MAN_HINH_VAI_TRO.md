# Kế hoạch màn hình sửa / cập nhật theo vai trò (đợt S2 bổ sung, 18/12/2026)

> Yêu cầu: *"lập kế hoạch các màn hình sửa chữa, cập nhật thông tin cho từng vai trò => phân tích chi tiết cách tạo và xây dựng => triển khai lần lượt => kiểm thử => đánh giá"*.
> Căn cứ: SRS mục 2 (vai trò), đối chiếu với các màn đã có ở v0.011. Mốc cứng: lương T12 chạy trên app, chi CTV/Trạm ngày 15/01/2027.

## 1. Hiện trạng và khoảng trống

| Vai trò | Đã có | Thiếu → làm ở đợt này | Để sau (lý do) |
|---|---|---|---|
| Làm lương | Kỳ, tính lương, rà, khoản, đò phà, ds theo ca, tạm tính, mail, mốc | **M1 Khoá kỳ thật** · **M2 Sửa tham số** · **M4 Xử lý phản hồi / khiếu nại** | Tờ trình EO (chờ mẫu của Hằng) |
| HCNS | Khoản HCNS, mốc HCNS kiểm | **M1 Ghi nhận đã chi** | — |
| CTV / Trạm | Nhận mail | **M3 Cổng riêng**: xem phiếu, khiếu nại trong hạn, xác nhận, khai hoá đơn | Tải ảnh hoá đơn (cần chỗ lưu file — R2 / Drive, phải hỏi) |
| CSKH / KSNB | (chưa có vai trò) | **M5 Thẻ phạt**: vai trò KSNB, ghi nhận → giải trình → chốt | — |
| B2B | ATG / BH019 | — | Giải trình B2B, mã EO (chờ mẫu của Khánh) |
| Quản lý duyệt | Duyệt đò phà | — | Rà Q3 (đợt S4, chờ logic Q3) |
| Đào tạo · KTV | — | — | Đợt S4 (chờ dữ liệu đào tạo, lương KTV) |

## 2. Phân tích chi tiết từng màn

### M1 · Khoá kỳ thật + Chi trả (Làm lương, HCNS)
- **Vấn đề:** mốc "Chi · khoá kỳ" hiện chỉ là dấu; sau khi chi vẫn tính lại / rà / sửa được → số đã chi bị đổi ngầm.
- **Khoá:** khi mốc `chi_khoa` xong, mọi thao tác ghi gắn kỳ đó (đường dẫn `/ky/:ky/...` hoặc thân `ky`) bị chặn `423 KY_DA_KHOA` ở 1 chốt chung
  (middleware), trừ: ghi nhận chi trả, trả lời phản hồi, bỏ khoá (chỉ Quản trị bỏ đánh dấu mốc). Thay 3 kiểm tra rời rạc ở khoản / đò phà / ds theo ca.
- **Chi trả:** bảng `chi_tra` (ky, ktv_id, so_tien, ngay_chi, chung_tu, ghi_boi, ghi_luc). Màn **Chi trả**: mỗi người 1 dòng (thực lĩnh LN + ĐH,
  ngân hàng / email), chọn nhiều → "Ghi nhận đã chi" (ngày, số chứng từ); "Bỏ ghi nhận" có lý do. Xuất Excel danh sách chi. Quyền mới `chi`: Làm lương, HCNS.
- **Kiểm thử:** khoá kỳ → tính lương / rà / khoản / đò phà / mail trả 423; chi trả vẫn ghi được; bỏ khoá chỉ Quản trị.

### M2 · Sửa tham số trên app (Làm lương)
- **Vấn đề:** hằng số / đơn giá chỉ nạp bằng script → đổi mức (vd đơn giá km, mức đò phà) phải nhờ kỹ thuật.
- **Cách làm:** màn **Tham số › Hằng số & bảng nhỏ**: chọn phiên bản (kỳ hiệu lực) → các bảng `bang_tra` loại hằng số (`hang_so`, `hang_so_kpi`,
  `hang_so_thuong`, `hang_so_do_pha`, `hang_so_de_xuat`, `hang_so_dia_diem`) và bảng nhỏ (≤ 200 dòng: di chuyển, VAT trạm, miền núi, giờ thưởng…).
  Sửa giá trị giữ đúng kiểu (số / chữ / danh sách JSON), bắt buộc lý do, ghi nhật ký trước / sau. Bảng lớn (đo km, địa điểm…) vẫn nạp bằng file.
- **Phiên bản:** nút "Tạo phiên bản cho kỳ…" = sao toàn bộ bảng tra + mã DV + mã tiêu chuẩn từ 1 phiên bản cũ; gán kỳ dùng phiên bản đó.
  Phiên bản đang được 1 kỳ **đã khoá** dùng → chỉ xem (không sửa ngược số đã chi).
- **Kiểm thử:** sửa 1 hằng số → tính lại lương thấy đổi → trả về giá trị cũ → đối chiếu T10 vẫn 0đ; sửa phiên bản kỳ khoá → bị chặn.

### M3 · Cổng CTV / Trạm (không cần đăng nhập)
- **Vấn đề:** Giám đốc yêu cầu khiếu nại **trên app** trong hạn ngày 14, quá hạn coi như đồng ý; hiện chỉ trả lời mail, không theo dõi được.
- **Cách làm:** mỗi mail tạm tính / phiếu lương có **link riêng** `/p/<mã>`; mã = kỳ + người + hạn dùng, ký HMAC bằng `SESSION_SECRET` (không lưu DB,
  không đoán được, chỉ mở đúng số của người đó, hết hạn sau 60 ngày). Trang cổng (giao diện điện thoại trước):
  số tạm tính / phiếu lương + bảng kê; nút **Đồng ý**, **Khiếu nại** (nội dung + mã ca liên quan), Trạm thêm **Khai hoá đơn** (số, ngày, số tiền).
  Hạn: phản hồi tạm tính đến hết ngày 9, khiếu nại phiếu lương đến hết ngày 14 (`hanMoc`) — quá hạn nút khoá, hiện "đã quá hạn, coi như đồng ý".
- **Dữ liệu:** bảng `phan_hoi` (ky, ktv_id, giai_doan tam_tinh | phieu_luong, loai dong_y | khieu_nai | hoa_don, noi_dung, ca_ids, so_hd, ngay_hd, so_tien,
  trang_thai moi | dang_xu_ly | chap_nhan | tu_choi, tra_loi, xu_ly_boi / luc, tao_luc).
- **Kiểm thử:** mã sai / hết hạn / sửa 1 ký tự → 404; mở đúng → đúng số; khiếu nại → hiện ở M4; quá hạn → chặn; không xem được người khác.

### M4 · Phản hồi & khiếu nại (Làm lương xử lý; mọi vai trò xem)
- Màn **Kỳ lương › Phản hồi CTV / Trạm**: bảng Excel (người, giai đoạn, loại, nội dung, mã ca, trạng thái, hạn). Chọn → **Nhận xử lý / Chấp nhận / Từ chối**
  kèm câu trả lời (bắt buộc khi từ chối). Câu trả lời hiện lại trên cổng của người đó. Thẻ số: chưa xử lý, quá 2 ngày chưa xử lý, đồng ý, hoá đơn đã khai.
- Chấp nhận khiếu nại **không tự sửa tiền** — người làm lương sửa ở Rà ngoại lệ / Các khoản (có nhật ký), rồi tính lại.

### M5 · Thẻ phạt (vai trò mới KSNB)
- **Vấn đề:** phạt thẻ đang nhập như 1 khoản, không có bước giải trình / chốt; SRS: CSKH / KSNB (Tuyết) ghi nhận và chốt.
- **Cách làm:** thêm vai trò **KSNB**. Bảng `the_phat` (ky, ktv_id, ca_id, loai_vi_pham, so_tien, mo_ta, trang_thai ghi_nhan | da_giai_trinh | chot | huy,
  giai_trinh, chot_tien, ly_do). Màn **Thẻ phạt**: KSNB ghi nhận (tay / Excel) → CTV/Trạm giải trình **1 lần** trên cổng M3 → KSNB **Chốt** (giữ / sửa tiền)
  hoặc **Huỷ** có lý do. Thẻ đã chốt tự thành khoản "Phạt thẻ" của kỳ (nguồn `the_phat:<id>`), huỷ / sửa thì khoản đổi theo. Khoản phạt thẻ nhập tay cũ giữ nguyên (T10 vẫn 0đ).
- **Kiểm thử:** ghi nhận → giải trình qua cổng → chốt → khoản phạt thẻ xuất hiện, thực lĩnh giảm đúng; huỷ → khoản mất; quyền: chỉ KSNB / Quản trị.

## 3. Thứ tự triển khai
M1 (nền khoá cho mọi màn sau) → M2 → M3 + M4 (đi cặp) → M5 (dùng cổng M3). Mỗi màn: migration → backend → giao diện → kiểm thử → ghi tài liệu.

## 4. Kết quả triển khai và đánh giá (v0.012, 18/12/2026)

| Màn | Trạng thái | Kiểm thử |
|---|---|---|
| M1 Khoá kỳ + Chi trả | Xong | 16/16: chi trả đúng vai trò; khoá chặn tính lương / rà / khoản / mail / mốc khác (409); chi trả vẫn ghi được; chỉ Quản trị bỏ khoá |
| M2 Sửa tham số | Xong | Đổi 1 hằng số → 16 người / 38 ca lệch đúng cột; trả lại → T10 0đ. Sai kiểu / thiếu lý do / bảng lớn bị chặn; phiên bản mới sao 40.050 dòng; phiên bản của kỳ khoá chỉ xem |
| M3 Cổng CTV / Trạm | Xong | Link sửa 1 ký tự / rác → 404; quá hạn → chặn; đồng ý / khiếu nại / hoá đơn ghi đúng; CTV không khai hoá đơn; mã ca lạ bị lọc; giao diện 375px |
| M4 Phản hồi | Xong | Xem: mọi vai trò; xử lý: Làm lương; từ chối bắt buộc trả lời; trả lời hiện trên cổng |
| M5 Thẻ phạt + KSNB | Xong | Ghi nhận → giải trình 1 lần (người khác không giải trình hộ) → chốt sửa mức → thực lĩnh −150.000đ đúng 4 cột; huỷ → T10 0đ; khoản từ thẻ không xoá được ở màn Khoản |

**Đánh giá theo tiêu chí:**
1. Đạt — Làm lương (khoá kỳ, tham số, phản hồi), HCNS (ghi nhận chi), CTV / Trạm (xem, đồng ý, khiếu nại, hoá đơn, giải trình), KSNB (thẻ phạt) làm được việc trên app.
2. Đạt — ma trận 9 vai trò × màn mới: vai trò không có quyền bị máy chủ chặn 403; ma trận cũ không đổi.
3. Đạt — đối chiếu T10 lệch 0đ sau mọi kiểm thử.
4. Đạt — 5 màn mới không tràn ngang ở 390px; cổng thiết kế cho điện thoại.

**Còn lại:** tờ trình EO (chờ mẫu Hằng), giải trình B2B / mã EO (chờ mẫu Khánh), tải ảnh hoá đơn / chứng từ (cần chỗ lưu file — hỏi chủ hệ thống),
nhập thẻ phạt bằng Excel (API đã nhận nhiều dòng, chưa có nút tải file), KTV / Đào tạo / Q3 (đợt S4). Mail chưa gửi thật nên link cổng chưa tới tay CTV / Trạm.

## 5. Tiêu chí đánh giá (đặt trước khi làm)
1. Mỗi vai trò trong bảng mục 1 làm được việc "thiếu → làm ở đợt này" mà không cần file / Zalo.
2. Ma trận quyền: vai trò không có quyền bị chặn ở máy chủ (không chỉ ẩn nút).
3. Đối chiếu T10 vẫn lệch 0đ sau khi thêm M2, M5.
4. Màn dùng được trên điện thoại 390px (đặc biệt cổng M3).
