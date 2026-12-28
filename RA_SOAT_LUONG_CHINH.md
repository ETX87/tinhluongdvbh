# Rà soát luồng chính: từ lấy ca tới ra lương (28/12/2026, TDH-060)

**Yêu cầu:** "Chúng ta rà soát luồng chính để đánh giá vấn đề". Đã chốt cùng ngày: ca kéo từ DVBH; danh sách nhân sự kéo từ app Linh kiện; vai trò bổ sung sau khi chạy thật; mọi khoá cất ở kho `etx87-khoa`.

## Kết luận
Máy tính lương dùng được, nhưng **luồng đang đứt ở 3 chỗ**: lấy ca, dựng bảng đánh giá ca, lấy KPI. T10 chạy được trên máy là nhờ script nạp từ file Excel, không phải nhờ app tự lấy.

## Từng bước
| # | Bước | Hiện trạng | Cần làm |
|---|---|---|---|
| 1 | Nhân sự | App chỉ đọc bảng `nhan_su`, không có chỗ ghi. Linh kiện có sẵn `GET /api/partner/v1/danh-ba-kho` (mã, tên, vai trò, khu vực, email, đang làm) | Nối cổng, khoá riêng. Chưa có: phân loại chi tiết (KTV văn phòng, KTV kinh doanh, B2B…), tỉnh |
| 2 | Tham số, đơn giá, bảng tra | Bản thật trống. Bộ T10 đã có ở `seed/` | Nạp 1 lần, tạo phiên bản cho kỳ sau |
| 3 | Lấy ca DVBH | App đã viết sẵn, gọi `/api/partner/tinh-luong/ca`, nhưng mã nguồn DVBH **chưa có cổng này**. Cổng `/cases` có sẵn thiếu **xã / phường** (cần để tính km), mức độ ưu tiên, ngày sản xuất; trả file Excel, tối đa 20.000 ca / lần | DVBH mở cổng JSON (như cổng `mua-lk` đã có). Các cột cần đều có trong bảng ca DVBH |
| 4 | **Dựng bảng đánh giá ca** | **Không có.** Kéo ca chỉ ghi `ca_ky`; Máy đề xuất và Tính lương lại đọc `danh_gia_ca`, bảng này chỉ script T10 ghi | Viết bước `ca_ky` → `danh_gia_ca`, giữ kết quả người đã rà khi kéo lại |
| 5 | Máy đề xuất, rà ngoại lệ | Chạy tốt | Thêm giá trị cho cột riêng của ca điều hoà (`phan_loai_tngs`) |
| 6 | **KPI** | **Không có chỗ nạp trên app.** Thiếu KPI thì công ca và di chuyển của người đó ra **0đ** (có cảnh báo theo ca, không chặn) | Tính từ DVBH các chỉ tiêu có dữ liệu gốc, nạp file cho đào tạo / bài test; chặn chốt khi còn người thiếu KPI |
| 7 | Các khoản, danh sách theo ca, đò phà | Nhập tay / Excel trên app | — |
| 8 | Tính lương, tạm tính, gửi mail, chi, khoá kỳ | Có đủ, đã đối chiếu T10 | Mail đang ở chế độ thử |
| 9 | Q3 | Mã đã lên bản thật, chưa bật | Khoá đọc Lada; đọc thêm mã ca ở cột "ID Truy xuất" (từ giữa T12/2026 Lada không còn ghi mã ca ở "Admin Ghi chú") |

## Chạy thử trên bản sao dữ liệu T10
Bỏ hết kết quả người đã rà, chỉ giữ dữ liệu lấy tự động được; KPI và các khoản vẫn lấy từ file tay. So với lương T10 đã chốt:

| Tình huống | Tổng thực lĩnh | Người lệch ≤ 2% | Người khớp 0đ |
|---|---|---|---|
| Máy tự tính, chưa ai rà | +2,41% | 48 / 102 | 22 / 102 |
| Người rà xong 3.117 ca máy gợi ý + danh sách nhập tay | +0,09% | 95 / 102 | 68 / 102 |

- Ca điều hoà: chưa rà thì thấp hơn 57,5%, rà xong khớp 26 / 26 người.
- Giới hạn: mô hình chọn ca cần rà học từ chính T10, nên tháng khác có thể kém hơn. Cần chạy T11 mới biết chắc.

## Khoá cần cấp (cất ở `etx87-khoa`, không gửi qua chat)
| Khoá của app lương | Để làm gì | Ai tạo |
|---|---|---|
| `DVBH_TINH_LUONG_API_KEY` | Đọc ca DVBH | DVBH, sau khi có cổng |
| `LINHKIEN_API_KEY` | Đọc danh bạ KTV / CTV / Trạm | App Linh kiện, mục khoá đối tác |
| `CENTER3T_API_TOKEN` | Đọc đơn Lada (Q3) | Quản trị Lada |

Kho đã có sẵn 3 khoá của app lương: `SESSION_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`.

## Thứ tự làm
1. Bước dựng bảng đánh giá ca (4) — không cần khoá, thử ngay bằng T10.
2. Nối nhân sự từ Linh kiện (1).
3. Nối ca DVBH (3) — cần DVBH mở cổng, làm ở phiên của DVBH.
4. KPI (6).
5. Nạp tham số lên bản thật, chạy T11 so với bảng đã chốt, rồi T12.
