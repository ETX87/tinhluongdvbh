# Rà soát dữ liệu thực tế: tỷ lệ khớp từng tiêu chí đánh giá ca (25/12/2026)

> Yêu cầu: *"rà soát data thực tế để phân tích cách đánh giá chính xác cho từng tiêu chí, để có thể từ đó tự động tính được phân loại cho case … khi đánh giá cần ghi rõ tỷ lệ khớp bao nhiêu % cho từng tiêu chí … ví dụ: 1 ca được tính sửa chữa khi nào dựa vào các tiêu chí gì, đang thiếu tiêu chí gì..."*
> Đi kèm: `PHAN_TICH_DANH_GIA_CA.md` (danh sách 13 nhóm tiêu chí), `thiet-ke/danh-gia-ca-tu-dong.html` (BRD luồng tự động).
> Chỉ ghi số tổng hợp; không có tên, mã KTV, số tiền từng người.

## 1. Dữ liệu và cách đo
- **Dữ liệu:** kỳ T10/2026 — 17.756 ca trong file lương đã chốt (sheet "0.0") + kết quả máy của app. Phân tích chính trên **17.379 ca lọc nước của KTV / CTV / Trạm, không bị loại trừ**.
- **"Tỷ lệ khớp"** = số ca máy cho ra **đúng kết quả cuối** (sau khi TNGS / người làm lương rà) ÷ tổng ca. Kết quả cuối được coi là đúng.
- **Quy tắc mới** học trên **nửa đầu tháng (8.442 ca, tới 16/10)**, đo trên **nửa sau (8.937 ca)** — tránh tỷ lệ "ảo" do học thuộc dữ liệu.
- Lưu ý: tiêu chí khớp 100% với file chỉ có nghĩa **máy làm giống file làm tay**; chưa chứng minh file đúng thực tế (vd km lấy từ bảng đo, chưa đối chiếu GPS).

## 2. Bảng tỷ lệ khớp từng tiêu chí (máy so với kết quả cuối)

| Tiêu chí | KTV | CTV | Trạm | Đánh giá |
|---|---|---|---|---|
| Km 1 chiều | 100% | 100% | 100% | Tự động được (tra bảng); chỉ cặp điểm mới cần nhập 1 lần |
| ĐMX / thay lõi | 100% | 100% | 100% | Tự động được |
| Vùng | 100% | 100% | 100% | Tự động được |
| Khu vực | 100% | ~100% (2 ca lệch) | ~100% (1 ca) | Tự động được |
| Thực sự mang về bảo hành | 100% | 100% | 100% | Tự động được |
| Mã DV, thưởng, mang về (đã kiểm v0.005–v0.007) | 100% | 100% | 100% | Tự động được (17.755 / 17.755 ca) |
| **Sự vụ cấp 1** | 98,9% | 98,6% | 98,3% | Chung cao nhưng **riêng gas yếu** (mục 4) |
| **Loại dịch vụ** | **90,6%** | **90,0%** | **87,9%** | **Tiêu chí duy nhất người phải sửa nhiều** (mục 3) |
| Điều hoà (93 ca) | — | — | — | Toàn bộ dùng cột TNGS phản hồi; quá ít ca để đo |

## 3. Loại dịch vụ — "1 ca được tính Sửa chữa (Bảo hành tại nhà) khi nào?"

### 3.1 Lệch ở đâu
| Máy xếp → kết quả cuối | Số ca |
|---|---|
| Bảo hành tại nhà → Bảo hành tại nhà | 13.974 |
| **Bảo hành tại nhà → Khảo sát** | **1.640** (94% tổng số ca lệch) |
| Khảo sát → Khảo sát | 1.211 |
| Lắp đặt → Lắp đặt | 449 |
| Các kiểu lệch khác (Khảo sát → BH tại nhà 37, Lắp đặt ↔ BH tại nhà / Khảo sát 64…) | 105 |

⇒ Bài toán thực chất chỉ là: **ca máy xếp "Bảo hành tại nhà" có thật sự sửa / thay gì không, hay chỉ kiểm tra (Khảo sát)?**

### 3.2 Tiêu chí hiện có và sức phân biệt (trên 15.632 ca máy xếp Bảo hành tại nhà)
| Dấu hiệu | Ca bị hạ có dấu hiệu | Ca giữ có dấu hiệu | Kết luận |
|---|---|---|---|
| Có doanh thu linh kiện | 3,7% | 27,7% | Mạnh khi **có** (gần như chắc chắn là sửa); **không có** thì không nói lên gì (ca bảo hành miễn phí không có doanh thu) |
| Hình thức "Đổi luôn linh kiện" | tỷ lệ bị hạ chỉ 1,0% | — | Mạnh: gần như chắc chắn là sửa |
| Hình thức "Sửa chữa tại nhà" | tỷ lệ bị hạ 14,9% | — | Yếu |
| Lỗi linh kiện "máy không lỗi" | tỷ lệ bị hạ 51,7% | — | Mơ hồ (máy đã xếp không lỗi → Khảo sát ở quy tắc 6; các ca còn lại là ghi lỗi khác) |
| Loại yêu cầu "(B2B) sự cố sửa chữa" | tỷ lệ bị hạ 36,8% | — | Trung bình |
| Chữ KTV ghi chứa "theo dõi" / "đồng ý" / "báo giá" / "khách không" | bị hạ 84% / 81% / 78% / 75% | — | Mạnh nhưng hiếm, dễ hiểu sai ("không đồng ý thay" vs "đồng ý thay") |
| Mô tả lỗi của khách, kênh tiếp nhận, nhóm lỗi, ảnh báo cáo | — | — | **Không giúp** (ảnh báo cáo rỗng toàn bộ T10; tiến độ / KQ CS chỉ 1 giá trị) |

### 3.3 Đọc "cách xử lý" theo nghĩa → 5 lớp kết quả xử lý (15.632 ca)
| Lớp (máy đọc từ chữ KTV ghi + doanh thu + hình thức) | Số ca | Người **giữ** BH tại nhà | Người **hạ** Khảo sát | Đề xuất |
|---|---|---|---|---|
| **A. Đã thay linh kiện** (có doanh thu LK hoặc "đổi luôn linh kiện") | 8.227 | **98,8%** | 1,2% | **Máy tự chốt BH tại nhà** |
| **B. Chữ ghi đã thay / sửa / xử lý** | 3.919 | **94,6%** | 5,4% | Máy tự chốt BH tại nhà |
| C. Không rõ (chữ ghi không thuộc lớp nào) | 1.591 | 91,8% | 8,2% | Máy tự chốt BH tại nhà |
| D. Khách từ chối / báo giá / không đồng ý thay | 937 | 30,5% | **69,5%** | Người duyệt (đề xuất Khảo sát) |
| E. Theo dõi / chờ linh kiện | 251 | 43,0% | 57,0% | Người duyệt — **thiếu quy tắc** |
| F. Chỉ kiểm tra / tư vấn / vệ sinh | 707 | 42,9% | 57,1% | Người duyệt — **thiếu quy tắc** |

**Bằng chứng thiếu quy tắc nghiệp vụ:** cùng lớp F ("chỉ kiểm tra / tư vấn / vệ sinh"), **miền Bắc hạ 35%, miền Nam hạ 67%**; lớp D: miền Bắc 62%, miền Nam 74%. Hai nhóm rà đang áp hai cách hiểu khác nhau ⇒ máy không thể học ra 1 quy tắc chung; cần chốt quy định trước.

### 3.4 Thử mô hình học máy (nhiều dấu hiệu cùng lúc, học nửa đầu, thử nửa sau)
- Ca máy rất chắc là BH tại nhà (≈ 71% ca BH tại nhà): người hạ chỉ 1,4% ⇒ **máy chốt đúng 98,6%**.
- Ca máy nghi là Khảo sát: thực tế chỉ **38–43%** bị hạ ⇒ **không được để máy tự đổi**.
- Thêm mã KTV, mô tả lỗi của khách: **không cải thiện**. Quy tắc từ khoá thuần: tỷ lệ khớp 91–94% nhưng chỉ đúng 52–65% số ca nó đổi.
⇒ Giới hạn hiện tại nằm ở **dữ liệu đầu vào**, không phải ở thuật toán.

### 3.5 Logic đề xuất cho loại dịch vụ (dùng được ngay với dữ liệu hiện có)
1. Giữ 9 quy tắc máy hiện tại (khớp 17.755 / 17.755 ca với cột "từ hệ thống").
2. Ca máy xếp **BH tại nhà** thuộc lớp **A / B / C** ⇒ **máy tự chốt**.
3. Ca lớp **D / E / F** ⇒ **đề xuất Khảo sát, chờ TNGS duyệt** (hạn ngày 4).
4. Ca máy xếp **gas** ⇒ chờ TNGS duyệt (mục 4).

**Mô phỏng trên 17.379 ca T10:** máy tự chốt **15.322 ca (88,2%)**, đúng cả loại dịch vụ lẫn sự vụ **96,3%**; người chỉ duyệt **2.057 ca (11,8%)**.
So với để máy chốt hết: đúng 89,1%. Sai còn lại trong phần tự chốt chủ yếu ở lớp B / A / C (480 ca) — sẽ giảm khi có tiêu chí mục 6.

## 4. Sự vụ cấp 1 — tiêu chí gas
| Đo | Kết quả |
|---|---|
| Máy xếp gas (Nạp gas / Thay block + Nạp gas) | 219 ca — người **giữ 59 (27%)** |
| Kết quả cuối là gas | 166 ca — máy **bắt được 101 (61%)** |
| Lệch nhiều nhất | "Thay block + Nạp gas" → "Không" 118 ca · "Không" → "Thay block + Nạp gas" 58 ca · "Thay block + Nạp gas" → "Nạp gas" 42 ca |
⇒ Gas ít ca nhưng **tiền lớn** (công 300K + di chuyển cộng 1–2 lần): giữ **100% ca gas qua người duyệt**; thiếu dữ liệu xác nhận gas thật (mục 6).

## 5. Tiêu chí người nhập tay (T10, 17.517 ca KTV / CTV / Trạm)
| Tiêu chí | Số ca có | Máy suy ra được không | Ghi chú |
|---|---|---|---|
| Ca trùng / lặp / loại trừ | 46 | **Không** | Quy tắc "cùng khách + cùng ngày (+ cùng sản phẩm)" chỉ đúng 0,2–1,3%, bắt được 7–30% ⇒ lý do loại trừ nằm ngoài dữ liệu ca |
| Có chở máy | 75 | **Không** | Chỉ 1 / 75 ca là "mang về bảo hành" ⇒ không suy từ mang về được |
| B2B đi 2 lần | 26 | Không | Cần cờ từ B2B |
| Không thưởng | 23 | Không | Quyết định quản lý |
| Giờ trừ | 13 | Không | Cần log app lỗi / gửi hàng B2B |
| Thưởng BH019 | 2 | Không | Danh sách chương trình |
| SVIP | 0 trong dữ liệu đã nạp | — | Danh sách SVIP chưa có trong T10 nạp |
Các tiêu chí này hiếm (< 0,5% ca) ⇒ để **thủ công + số tạm = "không"** như BRD đề xuất; ảnh hưởng tiền nhỏ.

## 6. Tiêu chí đang THIẾU (để tự động hoá tiếp)
| # | Tiêu chí cần bổ sung | Lấy từ đâu | Giải quyết được gì | Mức tự động dự kiến |
|---|---|---|---|---|
| 1 | **Kết quả xử lý có cấu trúc** — KTV chọn 1: đã thay linh kiện / sửa không thay LK / chỉ kiểm tra, tư vấn / vệ sinh, bảo dưỡng / khách từ chối báo giá / hẹn theo dõi | Thêm ô chọn bắt buộc trên app DVBH khi đóng ca | Lớp D / E / F không còn phải đoán chữ | Loại dịch vụ ≈ 98% tự chốt |
| 2 | **Linh kiện bảo hành đã xuất / thay cho ca** (mã LK, số lượng) | App Linh kiện (đã có Service Binding `LINHKIEN_SERVICE`) | Ca bảo hành miễn phí không có doanh thu LK ⇒ hiện máy không biết có thay | Thay cho tiêu chí "doanh thu LK" |
| 3 | **Quy định thống nhất** ca vệ sinh / chỉnh / tư vấn / khách từ chối / theo dõi tính Khảo sát hay BH tại nhà | Chủ hệ thống / Giám đốc chốt | Hết lệch MB 35% ↔ MN 67% | Lớp E / F thành quy tắc cứng |
| 4 | **Xác nhận nạp gas** (gas xuất kho / ảnh đồng hồ áp suất / mã block thay) | App Linh kiện + ảnh trên DVBH | Gas máy đúng 27% | Gas ≥ 90% |
| 5 | **Ảnh trước / sau** (report_photo_url đang rỗng toàn bộ T10) | DVBH | Bằng chứng cho mọi lớp | Kiểm tra mẫu |
| 6 | **Mã lý do khi TNGS sửa** (chọn từ danh sách thay vì ghi tự do) | App lương (màn Rà ngoại lệ) | Máy học đúng nguyên nhân, đo được từng nhóm | Cải thiện mô hình mỗi kỳ |
| 7 | **Mã lý do loại trừ / trùng** | DVBH | Ca trùng không đoán được (≤ 1,3%) | Tự động hoá loại trừ |
| 8 | **Cờ vận chuyển / chở máy**, cờ B2B đi 2 lần | DVBH / B2B | Hiện nhập tay | Tự động |

## 7. Kết luận
- **Tự động 100% được ngay:** km, ĐMX / thay lõi, vùng, khu vực, mang về, mã DV, thưởng (đã khớp 100% T10).
- **Tự động phần lớn ngay bây giờ:** loại dịch vụ + sự vụ — máy tự chốt **88,2% ca, đúng 96,3%**; người duyệt 11,8% (khách từ chối, theo dõi, tư vấn / vệ sinh, gas).
- **Chưa tự động được vì thiếu dữ liệu / quy định:** quyết định "chỉ kiểm tra hay đã sửa" khi không thay linh kiện, gas, loại trừ, chở máy. Bổ sung tiêu chí 1–4 ở mục 6 dự kiến đưa loại dịch vụ lên ≈ 98% tự chốt.
- Đề xuất đưa logic mục 3.5 vào BRD `danh-gia-ca-tu-dong` (bước 2, tiêu chí B và C) và chạy thử trên T11 khi có file chốt để đo lại tỷ lệ khớp.
