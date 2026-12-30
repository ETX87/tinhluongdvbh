# Đối chiếu lương T11/2026: bảng làm tay và số app tự tính (TDH-060, 30/12/2026)

So hai file "Chấm công, KPI, SLA, thẻ – T11" và "Bảng lương, KPI cho CTV Trạm – T11 (3 chốt Trạm)" với kỳ T11 trên bản thật v0.033. Trên app chưa ai rà ca, chưa nạp khoản nào.
Chi tiết từng người, từng ca ở `seed/doi_chieu_luong_T11.xlsx` (có mã người và số tiền, không đưa lên kho).

## Kết luận
- App tính đúng ca và đúng đơn giá. Phần lệch lớn nhất là **app vẫn chấm KPI theo bộ chỉ tiêu cũ**, trong khi công ty đổi bộ chỉ tiêu CTV / Trạm từ 01/11/2026.
- Chưa dùng số app để trả lương T11, T12 được. Phải đổi bộ KPI trước khi chạy thật T12.

## Số chính (lọc nước, 140 người có ở cả hai bên)
| Khoản | App so với file | Ghi chú |
|---|---|---|
| Số ca | 134 / 140 người trùng | App dư 6 ca trùng, thiếu 1 trạm tính riêng |
| Lương sản lượng (Q2) | −4,08%; bỏ trạm tính riêng −1,52% | |
| Thưởng ca | −0,63% | |
| Phí dịch vụ trừ | 136 / 140 người trùng | |
| Thực lĩnh | +1,00%; bỏ trạm tính riêng +2,69% | App chưa trừ các khoản do bộ phận khác cung cấp |

## Lệch đến từ đâu (8.189 ca lọc nước chung, tính trên lương sau KPI + thưởng)
| Nguyên nhân | Số ca | Ảnh hưởng |
|---|---|---|
| KPI khác | 6.763 | −1,21% |
| Chở máy, đi 2 lần, nạp gas (tiền di chuyển) | 67 | −0,27% |
| Thưởng ca | 73 | −0,12% |
| Loại dịch vụ khác (bù trừ nhau) | 610 | +0,04% |
| Km khác (bù trừ nhau) | 234 | +0,03% |

Loại dịch vụ máy chọn đúng 92,3%. 412 / 628 ca sai nằm trong danh sách app đưa ra để rà.

## Vấn đề của app
| # | Vấn đề | Mức | Cần làm |
|---|---|---|---|
| 1 | **Bộ KPI cũ.** Từ 01/11: B2B đúng cam kết 10% (giao 71%), KRF đúng cam kết 15% (80%), B2B 24h 5% (57%), KRF 24h 15% (70%), đào tạo 5% (80%), hài lòng 10%, doanh thu 20%, hẹn lịch 10%, lỗi lặp 10%. Bỏ RTAT, bỏ chỉ tiêu 24h riêng từng người, không trừ giờ chờ linh kiện, giờ tính như thưởng ca (nhận sau 19h tính từ 8h sáng hôm sau) | Nặng | Bộ KPI theo kỳ. Công thức mới đã thử lại: khớp 141 / 141 người |
| 2 | **Thiếu thưởng nạp gas nhanh** với ca máy tự chốt: 86 ca máy ra nạp gas đều không được xét thưởng | Vừa | Sửa mã |
| 3 | **Hài lòng gần như trống:** app có số của 6 người, file 89 người. Khảo sát T11 trên DVBH quá ít | Vừa | Nạp file khảo sát hoặc lấy đúng nguồn |
| 4 | **Các khoản cộng trừ chưa có nguồn:** Q3, truy lĩnh, phạt thẻ, truy thu, linh kiện mua thiếu (khoản lớn nhất, 17 người) | Nặng với thực lĩnh | Nạp file ở Các khoản theo người |
| 5 | Trạm tính riêng (304 ca) chưa có nguồn nên app ra 0 | Nặng với 1 trạm | Nhập khoản tính riêng |
| 6 | Chở máy, đi 2 lần, 6 ca trùng, phí gas điều hoà chưa ai xác nhận | Nhẹ | Trả lời ở Việc chờ |
| 7 | Điều hoà: đúng loại dịch vụ và sự vụ 51 / 71 ca, công ca thấp hơn 22% | Vừa | Rà toàn bộ, mỗi tháng khoảng 70–100 ca |
| 8 | 13 ca lệch phí dịch vụ do Giám sát sửa ở file, chưa sửa trên DVBH | Nhẹ | Sửa ở DVBH |
| 9 | 1 CTV mới chưa có trong danh bạ, thiếu 1 ca | Nhẹ | Thêm người |

## Vấn đề của file tay (cần người làm lương xem lại)
1. **Thưởng SVIP sai 38 ca, 17 người:** tỷ lệ SVIP ghi dạng chữ nên Excel coi ai cũng đạt trên 70%. Có ca trả dư, có ca trả thiếu.
2. **KPI ở hai file khác nhau 12 người**, lệch nhiều nhất 5,9 điểm: bảng lương dùng số cũ, file chấm công đã sửa sau.
3. **Chỉ tiêu KRF đang gộp cả ca B2B** (công thức chỉ loại điều hoà), nên ca B2B bị tính hai lần. Quy định ghi riêng "KH KRF". Cần xác nhận cách hiểu đúng.

## Nếu sửa thì còn lệch bao nhiêu (lương sau KPI + thưởng, 133 người có lương, bỏ trạm tính riêng)
| Tình huống | Tổng | Người lệch ≤ 2% | ≤ 5% |
|---|---|---|---|
| Hiện tại | −1,41% | 54 | 89 |
| Đổi bộ KPI, chưa ai rà | −1,12% | 66 | 103 |
| Đổi bộ KPI, rà xong ca app đưa ra | −1,29% | 90 | 115 |
| Như trên, có đủ hài lòng (KPI như file) | −0,43% | 109 | 119 |

Mô phỏng dùng điểm đào tạo trong file, chưa gồm sửa mục 2 ở trên. Phần trừ sau thuế chưa mô phỏng.

**Cập nhật 30/12/2026 (v0.034):** đã làm mục 1 và 2 của phần "Vấn đề của app". Nạp đủ điểm đào tạo và hài lòng thì 126 / 140 người lệch KPI ≤ 1 điểm, tổng lương sau KPI + thưởng lệch −0,19% (chưa ai rà ca).

## Đề xuất thứ tự
1. Làm bộ KPI theo kỳ (T10 giữ bộ cũ, từ T11 dùng bộ mới) và sửa thưởng nạp gas nhanh. T10 đã chốt phải giữ lệch 0đ.
2. Nạp T11: khảo sát hài lòng, điểm đào tạo, các khoản. So lại tới khi giải thích hết phần lệch.
3. Mở kỳ T12 khi mục 1 đã lên bản thật.
