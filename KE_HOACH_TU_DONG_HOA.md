# Kế hoạch tự động hoá đầu vào lương (TDH-060, 28/12/2026)

Chủ hệ thống chốt hướng 28/12/2026 (6 mục). Đụng cách tính lương: làm và thử ở máy trước, lên bản thật khi đã duyệt trên Mây.

## Số đo khả thi (dữ liệu T10, T11 thật)
| Mục | Đo được |
|---|---|
| Km | Bảng km có 23.142 dòng nhưng ghi tên xã theo 2 kiểu. Khớp lại theo tên bỏ tiền tố, bỏ dấu: điền 787 / 912 ca thiếu của T11, 748 ca lệch ≤ 1 km so với số cuối trong file |
| Km từ bản đồ mở (OpenStreetMap) | Kém: chỉ thấy 11 / 36 xã theo tên cũ, cùng bậc tiền 5 / 11. Chỉ dùng làm gợi ý, phải có người xác nhận |
| Loại dịch vụ, máy học | Học T10, chấm T11: đúng 86,0% → 93,2%. Đẩy 15% ca nghi ngờ (khoảng 1.280 ca) ra xác nhận thì phần máy tự quyết đúng 97,0% |
| KPI | DVBH có sẵn: hài lòng (khảo sát Odoo), ca lặp, hẹn lịch 120'. Linh kiện có mốc đơn để tính giờ chờ. Đào tạo và bài test chưa thấy ở 4 app đã tìm |
| Danh sách theo ca | SVIP tính được từ đối tác NSKX và ngày mua (123 / 130 ca, không nhầm ca nào). Chở máy khoảng 45–50 ca / tháng, đi 2 lần 15, trùng 25: ít mẫu, máy chỉ nên gợi ý |

## Các phần
| Phần | Nội dung | Xong khi |
|---|---|---|
| 1 | **Km:** khớp theo tên chuẩn hoá. **Xong v0.023:** T12 còn 73 ca (50 cặp) thiếu km | Ca thiếu km T11, T12 giảm, chấm lại với T10, T11 |
| 2 | **Máy học loại dịch vụ** chạy trong app, học lại sau mỗi kỳ đã chốt, có độ tin cậy từng ca. **Xong v0.024:** 92,5% trên ca DVBH thật T11 | Chấm T11 ≥ 93% (đạt 92,5%; 93,6% khi học thêm nửa T11), T10 đã chốt không đổi (đạt) |
| 3 | **Xong v0.025.** **Trạng thái "Chờ xác nhận"**: chỉ ca nghi ngờ; có hạn; hết hạn chưa ai xác nhận thì tính theo đề xuất và ghi rõ "tự chốt do hết hạn" | Thử đủ: xác nhận, sửa, hết hạn, mở lại |
| 4 | **Xong v0.026** (gợi ý ca trùng còn yếu, chờ kết luận QC từ DVBH ở phần 5). **Danh sách theo ca:** SVIP + tỷ lệ SVIP tự tính; chở máy, đi 2 lần, ca trùng do máy gợi ý; vẫn thêm tay từng ca | So với danh sách T10, T11 |
| 5 | **Xong v0.033**, đã đối chiếu T10 bằng số DVBH thật. **KPI:** kéo hài lòng, ca lặp, hẹn lịch từ DVBH; giờ chờ linh kiện từ Linh kiện; đào tạo, bài test vẫn nạp file | So với KPI T10 đã chốt |
| 6 | **Q3 tự động (TDH-072 · 3TNV-2601402, đang làm):** đọc mã ca ở cột "ID Truy xuất" của Lada (**xong 31/12/2026, chưa deploy**), nạp chính sách, bật lịch kéo (chờ chốt) | Q3 T10, T11 không đổi, T12 nối được ca |
| 7 | **Km còn thiếu:** danh sách cặp chưa có, gợi ý từ nguồn online, người xác nhận 1 lần rồi lưu dùng mãi | Không còn ca CTV / Trạm thiếu km |

Các khoản cộng trừ (phạt thẻ, truy thu, cọc…) vẫn nạp file như chủ hệ thống chốt.

## Phụ thuộc
- Phần 5 cần DVBH mở thêm cổng (làm ở phiên của app DVBH) và app Linh kiện nếu cổng hiện có chưa đủ.
- Phần 6 bật trên bản thật sau khi được duyệt.
- Phần 7 cần chọn nguồn online trước khi làm (phí, quyền lưu kết quả).
