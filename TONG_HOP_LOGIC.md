# Tổng hợp logic – Tính lương BO Bảo hành (hiện trạng)

Nguồn chi tiết: `Hien_trang_quy_trinh_tinh_luong_BO_68_buoc_ra_soat_cat_giam.xlsx` (68 bước, sheet "Tham số" chứa đơn giá / mức phạt / trọng số).

## Luồng 6 giai đoạn (hạn theo ngày trong tháng N+1)
1. **Thu thập dữ liệu** (ngày 1–5): ca "Hoàn thành XLSC" từ app DVBH; ca xuất hoá đơn.
2. **Đánh giá & rà công ca** (ngày 2–8):
   - Ghép mã dịch vụ: Sản phẩm → Nhóm thiết bị & Dịch vụ & Nhóm sự vụ cấp 1.
   - Đo KM 1 chiều, rà các ca trên 80–100 km.
   - TNGS rà công ca, chở máy, đi 2 lần. Thiện rà ca kỹ thuật và ca lặp. Minh Anh rà ca ĐMX.
3. **KPI · chấm công · thẻ phạt** (ngày 2–9):
   - KPI có 2 nhóm. Nhóm 1 (cao là tốt): điểm = trọng số × min(1; thực hiện / chỉ tiêu). Nhóm 2 (thấp là tốt): điểm = trọng số × min(1; chỉ tiêu / thực hiện).
   - Thẻ phạt: CSKH ghi nhận → giải trình → KSNB chốt → quy thẻ. Mức phạt tính theo số sự vụ của người đó.
4. **Phí DV · doanh thu · đối soát** (ngày 5–10): phí NSKX theo nguyên tắc email 24/10/2024, đối soát B2B, truy thu, bảng mã.
5. **Chốt & chi lương CTV/Trạm** (ngày 5–15):
   - Q2 = (công ca + di chuyển) × KPI.
   - Thu nhập = Q2 + Q3 + thưởng + truy lĩnh − truy thu − phạt − trừ LK.
   - Trạm: VAT 8%. CTV: khấu trừ TNCN.
6. **Lương KTV & KPI BO** (ngày 20–28):
   - TN = Q1 + PC + Q2 + Q3.
   - Ca không thu được phí đối tác: loại theo 10 điều kiện loại trừ.

## Hướng tự động hoá (Giám đốc đã duyệt, triển khai theo `KE_HOACH_TRIEN_KHAI_APP_TINH_LUONG.md`)
- **① Cắt hẳn:** hệ thống tự làm, gồm cả các bước gộp vào bước khác.
- **② Chỉ xử lý ngoại lệ:** người chỉ xem ca có cờ, ca bị khiếu nại hoặc mẫu ngẫu nhiên.
- **③ Giữ người – rút gọn:** giữ người ở các bước phê duyệt EO, chứng từ 2 bên ký, kiểm soát độc lập của HCNS và việc của bộ phận khác (B2B, đào tạo, KD).
- Nguyên tắc chung:
  - Hệ thống chốt mặc định; người khiếu nại trên app trong hạn, quá hạn coi như đồng ý.
  - Giải trình chỉ 1 lần.
  - Ca chỉ kiểm 1 vòng, TNGS và Thiện rà song song.
  - Gộp các tờ trình vào 1 tờ trình lương.
- Phân chia 52 bước: máy nhận 25 bước, bỏ 2 bước (B14 gửi file cho Thiện, B15 tổng hợp đò phà), 6 bước máy chuẩn bị – người quyết. Phần còn lại giữ người: ký / trình EO, HCNS kiểm, chi tiền, bộ phận khác.
- Mốc mới: dữ liệu ngày 1 · rà công ca hạn ngày 4 · chi CTV/Trạm ngày 15. Lương T12 (kỳ 01/01/2027) chạy chính thức trên app.

## App đang chạy (v0.001 · đợt S0 — chỉ local, chưa tính tiền)
- **Kỳ lương** `YYYYMM` = các ca hoàn thành từ ngày 1 đến cuối tháng N. Mỗi kỳ có 8 mốc, hạn tính theo ngày của tháng N+1:
  Nhận dữ liệu (1) · Máy tính (2) · Rà ngoại lệ (4) · Chốt bộ phận (9) · HCNS kiểm (11) · Trình EO (12) · Gửi + khiếu nại (14) · Chi + khoá kỳ (15).
  Mốc đang xử lý là mốc đầu tiên chưa xong; chưa xong mà đã qua hạn thì báo quá hạn. Ở S0 mốc được đánh dấu tay, có ghi nhật ký.
- **Tham số theo phiên bản:** mỗi kỳ dùng phiên bản tham số mới nhất có hiệu lực từ kỳ đó trở về trước.
  - Ghép mã dịch vụ: Tên gốc sản phẩm (bỏ tiền tố `[...]`) + Dịch vụ + Nhóm sự vụ cấp 1 → Mã dịch vụ, hệ số thưởng, công ca CTV.
  - Bảng mã gốc: mã dịch vụ → giá sàn HN/HCM, đơn giá bảo hành, B2B (CTV / pháp nhân × HN / HCM), năng suất, giá EU.
- **Dữ liệu ca:** chụp 1 lần mỗi kỳ (lấy từ DVBH, hoặc từ file Excel khi chạy đối chứng). Lấy lại thì thay toàn bộ ca của kỳ đó.
- **Phân quyền:** Quản trị và Làm lương được thao tác; các vai trò còn lại chỉ xem (quyền thao tác riêng mở từ đợt S2). Người mới đăng nhập ở trạng thái chờ Quản trị duyệt.

## Lương CTV / Trạm lọc nước (v0.002 · đợt S1 — khớp 0đ với bảng lương T10 đã chốt)
Logic nằm ở `backend/src/lib/tinhLuong.ts`. Mọi hằng số dưới đây lấy từ bảng tham số theo kỳ (`bang_tra`), không viết cứng.

**Ca nào được tính:** người làm là CTV hoặc Trạm · không phải ca điều hoà · ca không bị đánh dấu trùng/lặp/loại trừ · người làm không thuộc diện "tính riêng".

**Tính từng ca** (đầu vào là phần đánh giá ca: phân loại công ca, nhóm sự vụ cấp 1, mã dịch vụ, km, cờ ĐMX/thay lõi, mang về BH, chở máy, đi 2 lần, thưởng, phí DV):
1. **Chế độ di chuyển** — có 3 mức:
   - **0đ** khi rơi vào 1 trong các trường hợp:
     - ca ĐMX hoặc xử lý nhiều máy, mà không phải ca đầu tiên trong nhóm cùng ngày + cùng KTV + cùng khách (xếp theo mã ca);
     - ca thay lõi "Tỉnh ≥ 1M";
     - loại yêu cầu "quầy kệ";
     - ca "390K < Tỉnh < 1M" có km ≤ 30.
   - **50%** với các ca "390K < Tỉnh < 1M" còn lại.
   - **Đủ** với mọi ca khác.
2. **Tiền di chuyển cơ bản**:
   - Tra theo dải km: 1–10 km 50K · 11–20 km 70K · 21–30 km 90K · 31–40 km 105K · 41–50 km 140K · 51–60 km 165K · 61–70 km 195K · 71–80 km 225K · 81–90 km 255K · 91–100 km 285K.
   - Trên 100 km: 285K + 3K × (km − 100).
   - Tỉnh thuộc danh sách 7 tỉnh miền núi: lấy mức cao hơn giữa số trên và (≤10 km 50K · ≤20 km 70K · trên 20 km 70K + 5K/km).
   - Lạng Sơn – Lộc Bình: 0đ.
3. **Cộng thêm vào di chuyển**:
   - Nạp gas: tính thêm 1 lần tiền di chuyển cơ bản; Thay block + Nạp gas: thêm 2 lần; mang về BH hoặc ca B2B đi 2 lần: thêm 1 lần.
   - Chở máy: +50K.
4. **Công ca**:
   - Nạp gas / Thay block + Nạp gas: 300K; Sửa quầy kệ: 340K.
   - Còn lại tra theo mã dịch vụ ở bảng Hệ số B2B. Không có mã thì tra theo phân loại: Khảo sát 20K · Bảo hành tại nhà 60K · Lắp đặt 100K · Lắp máy mới / tháo máy 160K …
   - Ca thay lõi theo tỉnh: công ca 0.
5. **Tổng trước KPI** = di chuyển + công ca + hỗ trợ thời tiết.
6. **Sau KPI**:
   - KPI < 70%: tổng × 70%.
   - KPI ≥ 70%: lấy mức cao hơn giữa (tổng × KPI) và lương sàn tỉnh miền núi đặc biệt (Khảo sát 160K, ca khác 200K).
   - Phân loại "quầy kệ": KPI tính 100%.
7. **Tách số sau KPI**: công ca sau KPI = công ca × max(KPI, 70%); di chuyển sau KPI = phần còn lại.

**Theo người (CTV):**
- Q2 = tổng "sau KPI" các ca.
- Thưởng hoàn thành sớm = tổng thưởng các ca có độ ưu tiên Cao / Rất gấp / Gấp, tính trên mọi ca của người đó (kể cả ca điều hoà); KTV văn phòng và B2B không được thưởng.
- Tổng trước thuế = ROUND(Q2 + thưởng sớm + Q3 + thưởng tháng/quý + truy lĩnh có thuế − truy thu có thuế − trừ trước thuế).
- Thuế TNCN = 10% × tổng trước thuế, nếu (tổng trước thuế + lương điều hoà) ≥ 5 triệu.
- Sau thuế = tổng trước thuế − TNCN.
- Giảm trừ = phạt thẻ + phí DV + truy thu không thuế + thu hộ + cọc + LK mua thiếu + LK thu hồi + LK cắt mã + LK Sanaky.
  - Phí DV = phí dịch vụ của các ca không xuất hoá đơn, ngoài HN / HCM / Bình Dương / Đồng Nai.
- Thực lĩnh = ROUND(sau thuế + truy lĩnh không thuế − giảm trừ).

**Theo người (Trạm):**
- Không khấu trừ TNCN. VAT = ROUND(tổng trước thuế × VAT của trạm, 0% hoặc 8%). Sau thuế = tổng trước thuế + VAT.
- Giảm trừ không gồm phạt thẻ: phạt thẻ được trừ ở cột "Trừ vi phạm" khi nạp vào App lương HCNS.

**Trạm tính riêng** (T10: 1 trạm): Q2 và phí DV lấy từ khoản nhập tay (sheet riêng), các bước còn lại như Trạm.

**Quy ước làm tròn và so sánh như Excel:** ROUND lấy 15 chữ số có nghĩa, .5 làm tròn xa số 0. So sánh chuỗi không phân biệt hoa thường.

**Đối chiếu:** so từng người, từng cột với số chốt; chênh < 0,5đ coi là khớp. Kỳ T10: khớp 8.759/8.759 ca và 137/137 người.

- **Ngưỡng thuế TNCN của CTV:** xét tổng trước thuế lọc nước **cộng** tổng trước thuế điều hoà. Lọc nước: tổng ≥ 5 triệu thì chịu thuế. Điều hoà: tổng > 5 triệu thì chịu thuế (xem phần dưới).

## Lương CTV / Trạm điều hoà (v0.003 · đợt S1 — khớp 0đ với T10)
**Ca nào được tính:** người làm là CTV hoặc Trạm · ca điều hoà (ĐHKK) · ca không bị đánh dấu trùng/lặp/loại trừ.
Phân loại dịch vụ và sự vụ lấy cột **"TNGS phản hồi"**, không lấy cột "cuối" như lọc nước.

**Tính từng ca** — các ca được xét theo **giờ hoàn thành, mới nhất trước**:
1. **Di chuyển**:
   - Tra dải km như lọc nước; trên 100 km cộng thêm 3K/km.
   - Mang về bảo hành: ×2.
   - Nhóm cùng KTV + cùng khách + cùng ngày: chỉ ca đầu tiên trong nhóm được tính, tức ca hoàn thành muộn nhất.
2. **Công ca** = tra theo "loại máy + phân loại + sự vụ" ở bảng Hệ số B2B, rồi nhân với KPI điều hoà (sàn 70%). **Di chuyển không nhân KPI.**
3. **Gas**: lấy từ biểu phí nhập tay.
4. **Vận chuyển máy**: 50K.
5. **Thưởng hoàn thành sớm** — tra theo số giờ sửa:
   - Thành phố: dưới 12h 70K · 12–24h 50K · từ 24h trở lên 0.
   - Các tỉnh khác: dưới 12h 90K · 12–24h 70K · 24–48h 50K · từ 48h trở lên 0.
   - Giờ sửa = hoàn thành − tiếp nhận. Ca nhận từ 19h trở đi thì tính từ 8h sáng hôm sau.
   - Không thưởng: ca thứ 2 trong nhóm cùng khách cùng ngày, hoặc ca nằm trong danh sách nhập tay.
6. **Thưởng thêm 50K** khi sửa ≤ 48h và (có gas hoặc là ca lắp đặt đổi mới / đổi mới không lắp đặt).
   Không áp cho ca nội thành Hà Nội / Hồ Chí Minh, và không áp cho ca đã bị mất thưởng.

**Theo người:**
- Tổng trước thuế = ROUND(di chuyển + công ca × KPI + gas + thưởng + vận chuyển + truy lĩnh − truy thu).
- CTV: thuế TNCN = 10% × tổng trước thuế, **không làm tròn**, khi (trước thuế ĐH + trước thuế LN) **> 5 triệu**.
- Trạm: VAT = ROUND(tổng trước thuế × VAT trạm).
- Thực lĩnh ĐH = trước thuế − TNCN + VAT − phí dịch vụ.
- Tổng thực lĩnh = thực lĩnh lọc nước + thực lĩnh điều hoà.

**Nghi vấn trong file (app vẫn làm giống để khớp số đã chi):** trong nhóm cùng khách cùng ngày, chỉ **ca thứ 2** bị mất thưởng (công thức kiểm "đếm = 2"). Ca thứ 3 trở đi vẫn được thưởng. T10 có 7 nhóm như vậy.

## KPI CTV / Trạm (v0.003 · `backend/src/lib/kpi.ts`)
**Từ kỳ 11/2026 (bộ mới, v0.034)**, theo quy định áp từ 01/11/2026:
| Chỉ tiêu | Trọng số | Giao |
|---|---|---|
| Hài lòng | 10% | 99% |
| B2B đúng cam kết · KRF đúng cam kết | 10% · 15% | 71% · 80% |
| B2B trong 24h · KRF trong 24h | 5% · 15% | 57% · 70% |
| Đào tạo (điểm bài test) | 5% | 80% |
| Doanh thu linh kiện, dịch vụ | 20% | theo tỉnh |
| Hẹn lịch | 10% | 90% |
| Lỗi lặp | 10% | 1% |
- Ca B2B: nhóm yêu cầu "Khảo sát Lắp máy Kinh doanh bán lẻ", "Sự cố B2B cho đối tác", hoặc đối tác bắt đầu "B2B-". Chỉ tiêu KRF tính trên mọi ca lọc nước, gồm cả ca B2B, đúng như file T11 (tắt được ở Tham số).
- Giờ xử lý như thưởng ca: nhận sau 19h tính từ 8h sáng hôm sau; không trừ giờ chờ linh kiện, không xét khách hẹn lại. Áp cả cho tỷ lệ 4 ngày của điều hoà.
- Đào tạo: từ 50 ca lấy điểm bài test (không thi = 0); dưới 50 ca chỉ tính khi đạt từ 80%; chưa nhập thì bỏ khỏi mẫu số. Dưới 5 ca KPI 100%.

**Kỳ 10/2026 trở về trước (bộ cũ):**
**KPI lọc nước** gồm 9 chỉ tiêu:

| Chỉ tiêu | Trọng số |
|---|---|
| Hài lòng | 10% |
| Đúng hạn | 15% |
| Xử lý trong 24h | 15% |
| Lỗi lặp | 10% |
| Doanh thu linh kiện | 20% |
| RTAT | 10% |
| Bài test | 5% |
| Đào tạo | 5% |
| Hẹn lịch | 10% |

- **% đạt** = min(1, thực đạt ÷ chỉ tiêu).
- **RTAT** tính ngược: chỉ tiêu ÷ thực đạt (thực đạt tốt hơn chỉ tiêu thì 100%).
- **Lỗi lặp**: ≤ 1% đạt 100%; vượt ngưỡng (2% nếu ≥ 50 ca, 3% nếu ít hơn) thì 0; ở giữa thì nội suy theo đường thẳng.
- **Bài test**:
  - Người ≥ 50 ca: có bài thì lấy điểm bài; không có bài thì 0.
  - Người < 50 ca: chỉ xét khi điểm ≥ 75%.
- **Doanh thu linh kiện** bị bỏ qua khi chỉ tiêu bằng 0, tức người ở tỉnh miền núi hoặc thuộc danh sách CTV 24h.
- **KPI tổng** = Σ(% đạt × trọng số) ÷ tổng trọng số của **các chỉ tiêu có dữ liệu**.
- Người < 5 ca, hoặc ghi chú "Chủ yếu làm ĐMX": KPI 100%.

**KPI điều hoà** gồm 6 tỷ lệ:

| Chỉ tiêu | Trọng số |
|---|---|
| Hài lòng | 10% |
| Đáp ứng | 30% |
| SLA 4 ngày | 10% |
| Đúng hẹn | 25% |
| Hài lòng (lần 2) | 10% |
| Lặp | 15% |

- Điểm = Σ(tỷ lệ × trọng số) ÷ tổng trọng số của các chỉ tiêu có dữ liệu.
- Người < 10 ca điều hoà: 100%. Điểm dưới 70%: nâng lên 70%.

**Đầu vào KPI** (chỉ tiêu và thực đạt từng mục) đang nạp từ **bảng KPI trong file lương đã chốt**. Không lấy từ file chấm công, vì file chấm công có thể được sửa sau khi chốt: T10 có chỉ tiêu lặp điều hoà được thêm sau, làm KPI một trạm lệch.
Từ v0.021, kỳ lấy ca từ DVBH thì tính thẳng từ ca như dưới đây; kỳ nạp từ file đã chốt (T10) giữ nguyên số trong file.

**KPI tính từ ca (v0.021, `lib/kpiNguon.ts`, màn Kỳ lương › KPI):**
- **Giờ xử lý** = hoàn thành − tiếp nhận; khách hẹn lại lịch thì tính từ giờ hẹn; trừ giờ chờ linh kiện / gửi kho (danh sách theo ca, không ảnh hưởng thưởng ca). Chưa trừ ngày lễ.
- **Máy tính:** đúng hạn (ngưỡng giờ theo khu vực + nhóm lỗi) · 24h (bỏ ca quá 24h nếu mang về bảo hành, miền núi, quầy kệ; chỉ tiêu riêng từng người nếu có) · RTAT (chỉ tiêu trung bình theo khu vực) · doanh thu (chỉ tiêu cộng theo ca, mức theo tỉnh, có mức riêng theo huyện thì lấy trước; tỉnh không giao thì bỏ chỉ tiêu) · tỷ lệ 4 ngày của điều hoà. Ca trùng vẫn tính vào số ca, đúng như file T10.
- **Người nạp:** lọc nước: hài lòng, lỗi lặp, bài test, đào tạo, hẹn lịch 120'; điều hoà: Tổng quan KTV, Hài lòng, Đáp ứng 2 giờ, Đúng hẹn, Lỗi lặp. Ô trống giữ số cũ, "-" là xoá.
- **Bài test (v0.033):** chưa nhập thì bỏ khỏi mẫu số. Từ 50 ca mà không thi (ghi "Không có bài test" hoặc nhập 0) thì 0 điểm; dưới 50 ca chỉ tính khi đạt từ 75%.
- **Thưởng nạp gas nhanh (v0.034):** ca chưa ai phản hồi thì xét theo sự vụ máy chốt; kỳ nạp từ file giữ đúng cột trong file.
- **Giờ chờ linh kiện (chỉ kỳ trước 11/2026; v0.028, `lib/choLinhKien.ts`):** từ lúc đặt đơn tới lúc KTV nhận linh kiện, chỉ phần nằm trong thời gian ca mở; nhiều đơn chồng giờ tính 1 lần; đơn chưa nhận thì không trừ. Tự lấy sau mỗi lần Lấy ca, số nhập tay được giữ.
- **Từ DVBH (v0.027):** hài lòng = (hài lòng + rất hài lòng) ÷ ca khảo sát được 5 mức; lỗi lặp = ca đã chốt lỗi lặp (tính cho người bị lỗi) ÷ ca cần rà soát, tách lọc nước và điều hoà; hẹn lịch 120' = (ca tiếp nhận trong tháng − ca nghi ngờ lỗi 120') ÷ ca tiếp nhận. Cổng chưa trả số thì để trống, không coi là 0. Số người nạp luôn thắng.
- Bấm Tính lương thì phần máy được tính lại trước, phần người nạp giữ nguyên. Đầu vào đã khoá thì không đổi.
- Mốc **Chốt bộ phận** bị chặn khi còn người thiếu KPI / chỉ tiêu, trừ khi ghi lý do.
- Ngưỡng nằm ở Tham số, theo phiên bản kỳ: `kpi_sla`, `kpi_rtat`, `kpi_dt_tinh`, `kpi_24h`, `hang_so_kpi_nguon`.

## Máy đề xuất + rà ngoại lệ (v0.004 · đợt S2)
**Máy đề xuất** — áp cho mọi ca, đúng công thức cột "3T - Dịch vụ / Nhóm sự vụ cấp 1 (từ hệ thống)" trong file Phí DV.
Thứ tự xét quy tắc dịch vụ (gặp quy tắc nào khớp trước thì dừng):
1. Ca về kho Karofi + cây nóng lạnh HC18 + lỗi có chữ "mạch" → **Bảo hành tại nhà**.
2. Thực sự mang về bảo hành → **Khảo sát**.
3. Loại yêu cầu XLSC Quầy kệ → **Sửa quầy kệ**.
4. Lý do quá hạn "Mang máy về TTBH của hãng" → **Khảo sát**.
5. Hình thức "Kiểm tra, tư vấn tại nhà" hoặc "Khảo sát" → **Khảo sát**.
6. Không có lỗi linh kiện (và không phải lắp máy) → **Khảo sát**.
7. Hình thức "Lắp máy" → **Lắp đặt**.
8. Cách xử lý là "không lỗi" (3 cách ghi) → **Khảo sát**.
9. Còn lại: tra bảng *lỗi linh kiện → dịch vụ*. Nếu bảng ra "Khảo sát" mà ca có doanh thu (SP / LK / DV) thì nâng lên **Bảo hành tại nhà**.

Sự vụ cấp 1: dịch vụ Lắp đặt / Khảo sát → "Không"; còn lại tra theo bảng lỗi linh kiện. Lỗi linh kiện chưa có trong bảng → cờ cảnh báo.
Kết quả cuối = kết quả máy, cho tới khi người rà sửa.

**Danh sách cần rà** (ca không nằm trong danh sách = máy chốt mặc định):
- ca lọc nước có **điểm rủi ro** thuộc nhóm cao nhất (mặc định 33% số ca);
- mọi ca máy xếp **Nạp gas / Thay block + Nạp gas**;
- ca **thiếu km** hoặc **km > 100**;
- **toàn bộ ca điều hoà**;
- ca có lỗi linh kiện chưa có trong bảng.

**Điểm rủi ro**:
- Đo khả năng TNGS sẽ sửa kết quả máy, dựa trên chữ "Cách xử lý" + lỗi linh kiện, dịch vụ / sự vụ máy, có doanh thu LK / DV hay không, KTV, hình thức BH.
- Học từ các kỳ đã rà (kỳ K dùng mô hình của kỳ trước gần nhất).
- Kiểm trên T10: học nửa đầu tháng, thử nửa sau → rà 33% bắt được 83% ca cần sửa; rà 43% bắt được 89%.
- T10: TNGS sửa 1.083 / 9.134 ca CTV/Trạm lọc nước (12%). 83% số lần sửa là hạ "Bảo hành tại nhà" xuống "Khảo sát".

**Rà ngoại lệ:**
- **Ai rà:** Quản trị, Làm lương, Rà công ca.
- **Thao tác:**
  - "Giữ như máy": kết quả cuối = kết quả máy (điều hoà: dịch vụ máy đang dùng tính tiền). Ca thiếu km hoặc chưa có dịch vụ thì chưa giữ / sửa được, phải bổ sung trước.
  - "Sửa thành…": chọn lại dịch vụ / sự vụ, **bắt buộc ghi lý do** (giải trình 1 lần).
- Mỗi lần rà ghi người, giờ, giá trị trước → sau vào nhật ký. Rà xong thì Tính lại lương.

**Máy tính thêm (v0.005)** — đúng công thức file Phí DV, khớp 100% T10:
- **Vùng**: tỉnh thuộc 4 thành phố lớn → "Thành phố"; còn lại tra theo huyện + tỉnh.
- **Khu vực** (nội thành / ngoại thành / miền núi / đồng bằng): tra theo huyện + tỉnh. Ca trùng / loại trừ thì để trống.
- **ĐMX / thay lõi**:
  - Nhóm yêu cầu "XLSC kho ĐMX" → **ĐMX**.
  - Các ca còn lại, khi thoả cả 3 điều kiện:
    - không thuộc HN / HCM / Bình Dương / Đồng Nai;
    - không xuất hoá đơn;
    - là ca bảo dưỡng có doanh thu linh kiện ≥ 395K, **hoặc** loại yêu cầu thay lõi / BTBD có doanh thu linh kiện.

    thì xếp theo doanh thu linh kiện: ≤ 390K / 390K–1M / ≥ 1M.
  - Còn lại → "còn lại".
- **Điểm xuất phát**, xét theo thứ tự:
  - tỉnh thuộc 7 tỉnh miền núi → điểm riêng của tỉnh;
  - KTV/CTV có cấu hình "km riêng" (áp từ ngày quy định) → điểm riêng của người đó;
  - còn lại → tra địa chỉ khách theo xã, rồi huyện, rồi bản sửa chính tả.
- **Km** = bảng "Đo KM" theo cặp *điểm xuất phát → xã, huyện, tỉnh khách*. Cặp chưa có → cờ "chưa đo km", ca vào danh sách rà.
  Minh Anh nhập km trên màn Rà ngoại lệ; cặp điểm được lưu vào bảng để kỳ sau máy tự tra.
- **Mã dịch vụ** = tra "Phân Mã" theo *thiết bị (từ tên gốc sản phẩm) + dịch vụ + sự vụ CUỐI*. Được tính lại mỗi lần tính lương nên sửa dịch vụ khi rà sẽ đổi luôn công ca.
  Tên gốc sản phẩm: bỏ phần đến hết dấu "]" và đúng 1 ký tự sau đó (như Excel).

**Các khoản theo người (v0.005):** Q3, thưởng tháng/quý, truy lĩnh / truy thu, phạt thẻ, linh kiện mua thiếu / thu hồi / cắt mã / Sanaky, cọc, thu hộ, khoản tính riêng, khoản điều hoà.
- **Cách nhập:** nhập tay, hoặc file Excel theo mẫu (cột: ID KTV, Loại khoản, Số tiền, Ghi chú; loại ghi bằng mã hoặc tên tiếng Việt).
- **Kiểm từng dòng:** ID có trong danh bạ, loại hợp lệ và được phép, số tiền khác 0. File có dòng lỗi thì **không nạp dòng nào**, báo lỗi theo từng dòng.
- **Quyền:** Quản trị và Làm lương nhập mọi loại. HCNS chỉ nhập: Q3 (khi kỳ chưa có chính sách Q3), LK mua thiếu / thu hồi / cắt mã / Sanaky, cọc, thu hộ.
- **Xoá:** bắt buộc lý do; nhật ký giữ số đã xoá.
- **Khoá:** kỳ đã qua mốc "Chi · khoá kỳ" thì không thêm / xoá được.

**Thưởng ca (v0.007, `lib/thuong.ts`)** — tính lại mỗi lần tính lương, từ dịch vụ / sự vụ / mã DV / vùng **cuối**:
1. **Giờ xử lý** = hoàn thành − tiếp nhận (ca nhận từ 19h trở đi thì tính từ 8h sáng hôm sau), trừ giờ app lỗi + giờ gửi hàng B2B; âm thì = 0.
2. **Không được thưởng** khi rơi vào 1 trong các trường hợp:
   - ca trùng / lặp / loại trừ (theo cờ gốc);
   - KTV kinh doanh hoặc KTV văn phòng;
   - ca điều hoà; nhóm yêu cầu quầy kệ trưng bày;
   - ca ĐMX của KTV có tỷ lệ ĐMX xong ≤ 24h dưới 90%;
   - loại yêu cầu thay lõi / BTBD.

   Còn lại được thưởng; riêng KTV có xếp hạng ≤ định mức thì "Dưới định mức".
3. **Thưởng nạp gas nhanh 50K**: ca không phải điều hoà, TNGS ghi sự vụ nạp gas / thay block + nạp gas, xong ≤ 48h (thành phố / trực thuộc tỉnh) hoặc ≤ 96h (nơi khác).
4. **Tiền thưởng**, xét theo thứ tự:
   - có trong danh sách "Không thưởng" → 0;
   - độ ưu tiên Cao mà dưới định mức, hoặc không được thưởng → 0;
   - ca SVIP của KTV có tỷ lệ SVIP ≥ 70% → tra bảng "SVIP" theo giờ;
   - có thưởng nạp gas nhanh → 50K;
   - ca Gấp / Rất gấp (không SVIP) → tra bảng "Rất gấp, gấp" theo giờ;
   - CTV 24h đã hết thử việc → 0;
   - còn lại → tra theo vùng (Thành phố / Trực thuộc tỉnh / Còn lại) và giờ (bảng "Giờ thưởng": mốc ≤ 4 / 6 / 8 / 12 / 24 / 48h).
5. **Thưởng KH VIP** (CTV 24h đã hết thử việc, ca xong ≤ 12h): 50K; 100K nếu ca không gấp, > 30 km và thuộc Minh Thành / NSKX.
   Lấy mức cao hơn giữa tiền thưởng và thưởng VIP.
6. **Thưởng cuối** = (mức cao hơn ở bước 5) × hệ số thưởng theo mã DV (bảng Hệ số B2B cột O; mã có trong bảng nhưng ô trống = 0, không có mã = 1; ca điều hoà = 0) + thưởng BH019.

**Mang về bảo hành** = hình thức "Bảo hành tại Karofi / Mang về bảo hành" + (nhóm lỗi 2 / 3, hoặc cây nóng lạnh HC18 lỗi mạch) + ca có trong dữ liệu sửa tại kho.

**Danh sách theo ca (v0.008, màn "Danh sách theo ca")** — thay các sheet nhập tay. Mỗi loại ghi thẳng vào một trường của đánh giá ca:

| Loại | Ai sửa | Giá trị |
|---|---|---|
| Thưởng BH019 / chương trình ATG | Làm lương, B2B (Khánh) | số tiền thưởng thêm cho ca |
| Ca SVIP · Tỷ lệ hoàn thành SVIP (theo KTV, 0–1) · Phòng ban | Làm lương | Có / Không · tỷ lệ · chữ |
| Không thưởng (lọc nước) · Không thưởng điều hoà | Làm lương, Rà công ca | lý do (để trống = bỏ) |
| Giờ trừ (gửi hàng B2B / app lỗi) · Gas điều hoà | Làm lương, Rà công ca | số |
| Có chở máy · Ca B2B di chuyển 2 lần · Ca trùng / lặp / loại trừ | Làm lương, Rà công ca | Có / Không |

- Quản trị sửa được mọi loại.
- Nhập tay hoặc file Excel (cột: Mã ca / ID KTV, Loại, Giá trị, Ghi chú). Có dòng lỗi thì không ghi gì, báo lỗi theo dòng.
- "Không" hoặc để trống = bỏ mục đó.
- Kỳ đã chi / khoá thì không sửa được. Ghi xong: chạy lại Máy đề xuất (với ca trùng, chở máy) rồi Tính lương.
- Xếp hạng / định mức (chỉ KTV) vẫn lấy từ file; làm ở S4.

**Gửi mail tự động (v0.009) — Gmail API** (chủ hệ thống chọn phương án ① ngày 18/12/2026):
- **Hộp thư gửi = 1 hộp thư RIÊNG cho lương** (chủ hệ thống chốt 18/12/2026; không dùng hộp thư cá nhân / smarttrade.vp để thư trả lời của CTV / Trạm không lẫn).
  Mail đi từ **hộp thư được chọn lúc bấm "Kết nối Gmail"**, không phụ thuộc tài khoản sở hữu dự án Google Cloud. App chỉ giữ 1 hộp thư gửi tại 1 thời điểm.
  Quyền xin chỉ là gửi mail (`gmail.send`), không đọc được mail. Khoá dùng lâu dài được mã hoá trong DB.
- **Thiết lập 3 bước (làm 1 lần):**
  1. Dự án Google Cloud chứa OAuth Client dùng chung (người quản trị dự án): bật Gmail API; Authorized redirect URIs thêm đúng 2 link
     `https://tinhluongdvbh.dichvu3t.workers.dev/api/auth/callback` (đăng nhập app) và `https://tinhluongdvbh.dichvu3t.workers.dev/api/gmail/callback` (kết nối hộp thư);
     không cần Authorized JavaScript origins (đổi mã ở Worker); màn đồng ý khai scope `openid`, `email`, `profile`, `gmail.send`;
     màn đồng ý = **Internal** (nếu hộp thư lương thuộc Workspace công ty) hoặc **External + In production** (Gmail thường; bấm "Nâng cao → Đi tới ứng dụng"
     khi Google báo chưa xác minh). Không để "Testing" (quyền hết hạn sau 7 ngày).
  2. Trong app: Quản trị vào Hệ thống › Hộp thư gửi › "Kết nối Gmail", người giữ hộp thư lương đăng nhập + Cho phép → "Gửi thử cho tôi" → chủ hệ thống cho phép mới bật gửi thật.
  3. Hằng tháng: Làm lương chỉ bấm nút gửi ở Bảng lương, không cần kết nối gì. Thư trả lời về hộp thư lương; Làm lương đọc qua quyền uỷ quyền Gmail
     ("Cấp quyền truy cập vào tài khoản của bạn") — không chia sẻ mật khẩu.
  Chỉ kết nối lại khi đổi mật khẩu / thu hồi quyền / đổi hộp thư (màn Hộp thư gửi báo `GMAIL_HET_QUYEN`).
- **Một nút:**
  - Ở màn Bảng lương (hoặc màn Tạm tính trạm) bấm "Gửi tạm tính trạm…" hoặc "Gửi phiếu lương…".
  - Màn xem trước hiện: số người nhận, ai thiếu email, mail mẫu.
  - Chọn **Gửi ngay** hoặc **Hẹn giờ** → app tạo hàng đợi, nội dung **chốt tại lúc bấm**.
- **Gửi:** tác vụ chạy **mỗi phút** gửi tối đa 20 mail đến hạn. Lỗi tự thử lại tối đa 3 lần. Mỗi ngày tối đa 400 mail gửi thật, dưới hạn mức Gmail.
  Màn Hộp thư gửi theo dõi từng mail: chờ / đã gửi / lỗi (lý do) / huỷ; có gửi lại, huỷ, xem nội dung.
- **Chặn gửi sai lúc:** tạm tính trạm chỉ gửi khi đã xong mốc "Máy tính"; phiếu lương chỉ gửi khi đã xong mốc "Trình EO".
  Không gửi lại người đã nhận / đang chờ cùng loại trong kỳ, trừ khi tick "Gửi lại cả người đã nhận".
- **Nội dung mail:**
  - Tạm tính trạm (v0.011): tách lọc nước / điều hoà — số ca, tạm tính tháng N (trước VAT), **chênh lệch tháng N−1**, tổng trước VAT, VAT,
    **giá trị xuất hoá đơn**, giảm trừ, thực nhận dự kiến; tổng 2 bảng; hạn phản hồi ngày 9. Kèm **bảng kê chi tiết** (dưới).
  - Phiếu lương: KPI, số ca, công ca, di chuyển, thưởng, Q3, truy lĩnh, trước thuế, TNCN / VAT, giảm trừ, thực lĩnh LN / ĐH / tổng; hạn khiếu nại ngày 14, quá hạn coi như đồng ý.
    Kèm bảng kê chi tiết.
  - Người nhận trả lời thẳng vào mail.
- **Chế độ thử (mặc định):** biến `MAIL_CHE_DO` khác `that` thì app không gửi gì, chỉ đánh dấu "đã gửi (thử)". Chỉ bật `that` khi chủ hệ thống cho phép.
- Email người nhận lấy từ danh bạ KTV / CTV / Trạm (cột Email).

**Tạm tính trạm + chênh lệch tháng trước (v0.011, `lib/tamTinh.ts`, màn Kỳ lương › Tạm tính trạm)** — thay sheet "Bảng tổng hợp các tháng" + "Trạm tạm tính (value)":
- Ngày 5 gửi Trạm số **tạm tính** tháng N để xuất hoá đơn. Lúc bấm gửi, số tạm tính của từng trạm (lọc nước / điều hoà, 5 số: trước VAT, VAT,
  sau VAT, giảm trừ, thực lĩnh) được **chốt** lại. Gửi lại trạm nào thì số của trạm đó được chốt lại theo lần gửi mới.
- Tháng sau máy tính **chênh lệch** = số chuẩn tháng trước (bảng lương đã tính lại) − số tạm tính đã chốt:
  chênh trước VAT = chuẩn − tạm tính; chênh VAT = chênh trước VAT × thuế suất; chênh sau VAT = cộng 2 số trên; chênh giảm trừ = chuẩn − tạm tính;
  chênh thực lĩnh = chênh sau VAT − chênh giảm trừ. Trạm có lương chuẩn nhưng không có trong lần tạm tính → tạm tính coi là 0.
- **Đề nghị tháng N** = tạm tính N + chênh N−1, cộng từng cột (giống 69/71 dòng T10 của file tay). Giá trị xuất hoá đơn = sau VAT; thực nhận = thực lĩnh.
  Trạm không có ca tháng N nhưng còn chênh vẫn có dòng.
- Kỳ trước chưa chạy trên app (T10 trở về trước): chênh lấy từ file tay (`scripts/nap_tam_tinh.py`, nguồn "file tay").
- **Đối chiếu T10:** 52/52 dòng khớp, tổng thực nhận lệch 0đ. Khác file 2 điểm, app giữ cách chung: dòng 1 trạm file tự làm tròn lại VAT
  (lệch 1đ VAT); dòng 1 trạm khác file thiếu công thức (ra 0) — app ra đúng bằng số thực trả trong sheet "Trạm tạm tính (value)".
- Sheet "Trạm tạm tính (value)" (số thực trả) khác đề nghị ở 5 trạm do Hằng sửa tay (danh sách trong file đối chiếu cục bộ, không ghi ở đây)
  — phần lớn là chưa trừ giảm trừ) → cần Hằng xác nhận quy tắc.

**Bảng kê chi tiết lọc nước (v0.011, `lib/bangKe.ts`)** — thay cột H..DC sheet "0.Email LN" / "0.Email LN tạm tính":
số ca + tiền trước KPI (di chuyển + công + hỗ trợ thời tiết) theo 4 nhóm × 11 khoảng km: Kiểm tra, tư vấn (Khảo sát) · Sửa chữa (Bảo hành tại nhà + sự vụ "Không")
· Lắp đặt · Thay block + Nạp gas (sự vụ "Thay block + Nạp gas" hoặc "Nạp gas"). Đếm độc lập như file (1 ca có thể ở 2 nhóm). Kèm số ca mang về BH,
ca được cộng vận chuyển, tổng tiền trước KPI. Khớp 0 ô lệch với 34 trạm + 4 CTV của file T10 (trạm tính riêng 1 trạm không có bảng kê, như file).

**Ai đánh dấu xong mốc (v0.011, `lib/ky.ts` `MOC[].vai_tro`):** Quản trị + Làm lương mọi mốc; Rà công ca thêm mốc "Rà ngoại lệ"; HCNS thêm mốc "HCNS kiểm".

**Khoá kỳ + chi trả (v0.012, `routes/api.ts` chặn chung, `routes/chiTra.ts`):** khi mốc "Chi · khoá kỳ" xong, mọi thao tác ghi của kỳ
(đường dẫn `/ky/<kỳ>/…` hoặc thân có `ky`) bị chặn "Kỳ đã khoá" — trừ ghi nhận chi trả, trả lời phản hồi. Chỉ Quản trị bỏ khoá; kỳ khoá thì không đổi mốc khác.
Chi trả: Làm lương / HCNS chọn người → "Ghi nhận đã chi" (ngày, chứng từ); số tiền = tổng thực lĩnh lúc ghi; lương tính lại sau đó → dòng báo "lệch".
Bỏ ghi nhận cần lý do (kỳ khoá: chỉ Quản trị).

**Sửa tham số trên app (v0.012, `routes/thamSoSua.ts`, màn Tham số › Hằng số & bảng nhỏ + bấm dòng ở Mã dịch vụ):** Làm lương sửa giá trị các bảng hằng số
và bảng nhỏ (di chuyển, VAT trạm, miền núi, giờ thưởng, công ca theo phân loại…) và đơn giá mã DV. Giá trị mới phải cùng kiểu (số / chữ / có-không / cùng các trường),
bắt buộc lý do, ghi nhật ký trước / sau; sửa xong phải Tính lại lương. Phiên bản đang dùng cho kỳ đã khoá → chỉ xem; muốn đổi số từ 1 kỳ → "Tạo phiên bản cho kỳ"
(sao toàn bộ bảng tra + mã DV + mã tiêu chuẩn) rồi gán cho kỳ. Bảng lớn (đo km, địa điểm, lỗi linh kiện…) vẫn nạp bằng file.

**Cổng CTV / Trạm (v0.012, `routes/cong.ts`, trang `/p/<mã>`):** mỗi mail tạm tính / phiếu lương có nút mở link riêng (mã ký HMAC, hết hạn 60 ngày, không đăng nhập,
chỉ thấy số của chính người đó). Trạm thấy tạm tính sau mốc "Máy tính"; ai cũng thấy phiếu lương sau mốc "Trình EO"; kèm bảng kê theo nhóm.
Đồng ý / báo sai lệch tạm tính đến **hết ngày 9**; đồng ý / khiếu nại phiếu lương đến **hết ngày 14** — quá hạn nút khoá, coi như đồng ý. Trạm khai hoá đơn đã xuất
(số, ngày, số tiền) đến khi khoá kỳ. Giải trình thẻ phạt 1 lần. Tối đa 30 phản hồi / người / kỳ. Kỳ khoá → chỉ xem.

**Phản hồi CTV / Trạm (v0.012, `routes/phanHoi.ts`):** mọi vai trò xem; Làm lương nhận xử lý / chấp nhận / từ chối (bắt buộc trả lời) / xong (hoá đơn).
Chấp nhận KHÔNG tự sửa tiền — sửa ở Rà ngoại lệ / Các khoản rồi tính lại. Câu trả lời hiện trên cổng người gửi. Bấm 1 dòng = mở cổng của người đó.

**Thẻ phạt (v0.012, `routes/thePhat.ts`, vai trò mới KSNB):** KSNB ghi nhận (người, mã ca, loại vi phạm, số tiền ≤ 5 triệu) → CTV / Trạm giải trình 1 lần trên cổng →
KSNB chốt (giữ hoặc sửa mức, sửa cần lý do) hoặc huỷ (lý do). Thẻ chốt = 1 khoản "Phạt thẻ" của kỳ (nguồn `the_phat:<id>`); huỷ / chốt lại thì khoản đổi theo; khoản này
không xoá được ở màn Các khoản. Với Trạm, phạt thẻ không trừ trong thực lĩnh (như file tay — trừ riêng).

**Bảng giá linh kiện tính Q3 (v0.013, `lib/giaQ3.ts`, màn Tham số › Bảng giá Q3):** Q3 chỉ áp 4 tỉnh Hà Nội, HCM, Bình Dương, Đồng Nai (chủ hệ thống chốt 25/12/2026) và có tỷ lệ riêng
theo loại linh kiện; dữ liệu lấy từ Lada (DVBH không tách tiền theo linh kiện). Lada không có tiền từng món nên cần bảng giá:
- Mỗi mã có loại (linh kiện thường / màng RO / lõi Korihome / gói dịch vụ / phí dịch vụ), giá niêm yết (gồm VAT), giá Đồng Hành. Mỗi kỳ 1 bảng; kỳ chưa có bảng dùng bảng của kỳ gần nhất trước đó.
- Mỗi kỳ chọn cột giá dùng để tách tiền (mặc định giá Đồng Hành); ô trống thì lấy cột còn lại.
- Nhập file: mẫu của app hoặc file "BẢNG GIÁ PTDV" của công ty; xem trước rồi mới ghi; mã không có trong file được giữ lại; cột không có trong file giữ giá cũ. Loại của mã mới do máy nhận theo tên / đầu mã, người sửa lại được.
- Kỳ lương đã khoá đang dùng bảng nào thì bảng đó chỉ xem. Mọi thay đổi cần lý do, có nhật ký.
- Phần tính Q3 trong app: chưa có (đang làm theo BRD `thiet-ke/tinh-q3-tu-lada.html`, đủ 5 / 5 phần, chưa chạy trên bản thật).

**Chính sách Q3 (v0.014, `lib/chinhSachQ3.ts`, màn Tham số › Chính sách Q3):** mỗi kỳ 1 bộ; kỳ chưa có bộ riêng dùng bộ của kỳ gần nhất trước đó; bộ đang dùng cho kỳ đã khoá thì chỉ xem.
- Gồm: 2 vùng (tỉnh, ngưỡng 3 bậc, ngày tách và ngưỡng giai đoạn 2, mức gói giá trị cao, thưởng mốc kèm tỷ lệ riêng LV2/LV3), tỷ lệ 4 loại doanh thu × 3 bậc, hệ số nguồn, hệ số năng suất, tỷ lệ thử việc, nguồn đơn Lada, ngưỡng cờ.
- Đã chốt 25/12/2026: miền Nam tách từ ngày 24; hệ số nguồn = 1; hệ số năng suất = 1 tới khi có dữ liệu ngày công; đơn thuộc kỳ theo ngày hẹn; mọi lõi Korihome tính như màng RO.
- Người xử lý riêng (theo tài khoản Lada): thử việc, hỗ trợ mức tối thiểu, hạng LV2/LV3, gán doanh thu tài khoản thợ về trạm (không gán vòng), loại tài khoản dùng chung. Không có trong danh sách = chính thức, LV1.
- Máy chủ chặn số vô lý (bậc không tăng dần, tỷ lệ trên 50%, tỉnh ngoài 4 tỉnh…). Mọi lần sửa cần lý do, nhật ký giữ bộ cũ. Làm lương sửa, mọi vai trò xem.

**Tiền đò phà (v0.006):**
- **Khai:** theo mã ca. KTV và bảng lương (lọc nước / điều hoà) lấy theo ca. Bắt buộc có link ảnh vé / biên lai hoặc mô tả; số tiền > 0 và ≤ 5 triệu.
  Người khai: Quản trị, Làm lương, Rà công ca (nhập thay KTV).
- **Mức duyệt** (tham số `hang_so_do_pha`, sửa được):

  | Mức | Số tiền | Ai duyệt |
  |---|---|---|
  | 1 | < 50.000 | Rà công ca (TNGS) hoặc Quản lý duyệt |
  | 2 | < 200.000 | Quản lý duyệt (Vũ) |
  | 3 | ≥ 200.000 | Quản trị, hoặc email trong danh sách `duyet_muc_3_email` (anh Trường) |

  Quản trị duyệt được mọi mức. Từ chối bắt buộc lý do. Khoản đã xử lý thì không duyệt lại được.
- **Vào lương:** tiền **đã duyệt** được cộng vào **di chuyển** (chủ hệ thống chốt 17/12/2026: "cho vào cột phí di chuyển"), **không nhân KPI**.
  - Lọc nước: cộng vào "Di chuyển sau KPI" và Q2 → **chịu thuế TNCN 10%** (CTV) / **cộng VAT** (Trạm) như các khoản trong Q2.
    Chủ hệ thống xác nhận 17/12/2026: *"Giữ chịu thuế"* (không chuyển sang truy lĩnh không tính thuế).
  - Điều hoà: cộng vào "ĐH · di chuyển".
- **Khoá:** kỳ đã qua mốc "Chi · khoá kỳ" thì không khai / duyệt được nữa.
- Cột tổng hợp mới trong bảng lương: "Đò phà (đã duyệt, trong di chuyển)".

**Khoá đầu vào KPI:** sau khi khoá kỳ, đầu vào KPI không bị nạp đè nữa (script nạp bỏ qua các dòng đã khoá).

**Chưa có trong app (đợt sau):**
- chặn ghi nhận chi / đánh dấu mốc khi HCNS kiểm, Trình EO chưa xong;
- các danh sách nhập tay của thưởng (SVIP, không thưởng, BH019, phòng ban) chưa có màn nhập trên app;
- KPI: hài lòng, lỗi lặp, hẹn lịch và giờ chờ linh kiện còn nạp file, chưa kéo tự động; chưa trừ ngày lễ;
- khai năng lực KTV (gộp S4); KTV tự khai đò phà (hiện TNGS nhập thay); tải ảnh vé lên app (hiện dán link); bảng kê chi tiết theo nhóm km / dịch vụ đính kèm mail tạm tính (như sheet "0.Email LN tạm tính");
- lương KTV (S4).

**Đơn Q3 từ Lada (v0.015, `lib/lada.ts`, `lib/keoQ3.ts`, màn Kỳ lương › Q3 doanh thu):**
- Đơn thuộc kỳ theo **ngày hẹn**. Lấy đơn trạng thái Thành công, tỉnh và nguồn đơn theo chính sách Q3 của kỳ. Tên tỉnh bỏ tiền tố "Thành phố / Tỉnh" trước khi so.
- Mã ca: đọc cột "ID Truy xuất" trước; cột trống, không có trong file, hoặc không chứa mã ca (vd `B…`, `BL…`) thì đọc "Admin Ghi chú". Trong mỗi ô nhận `SC…`, không có thì nhận mã cũ (7 số đầu 1, hoặc T + 5 số). Từ ngày hẹn 12/12/2026 Lada chỉ còn ghi mã ở "ID Truy xuất". Tài khoản = phần trong ngoặc của tên thợ; không có ngoặc thì tên bỏ dấu, nối gạch.
- Máy kéo 06:15–06:59 (giờ VN), mỗi kỳ 1 lần / ngày, lỗi thử lại tối đa 3 lượt: tháng này, thêm tháng trước tới ngày 15. Làm lương / Quản trị kéo tay lúc nào cũng được; 1 kỳ chỉ 1 lượt cùng lúc.
- Chỉ ghi khi kéo đủ cả kỳ. Đơn không còn trên Lada → giữ dòng, `con = 0`, không tính. Số đơn giảm quá "Cờ số đơn giảm" của chính sách → không ghi, chờ xác nhận có lý do. Kỳ đã khoá / chưa có chính sách → không kéo.
- So với DVBH: cộng mọi đơn cùng mã ca rồi so với tiền sản phẩm + linh kiện + dịch vụ của ca (kỳ này và 2 kỳ liền kề): khớp · lệch · không có mã ca · không thấy ca · chưa có ca của kỳ.
- Không lưu tên, SĐT, địa chỉ khách.

**Tính Q3 tạm (v0.016, `lib/tinhQ3.ts`, tab Người):** tính trực tiếp mỗi lần mở, không lưu; chỉ vào bảng lương sau khi duyệt.
- Tách 1 đơn: màng RO + lõi Korihome = giá Bảng giá Q3 × số lượng (không vượt tổng đơn). Đơn có gói dịch vụ → phần còn lại là tiền gói (từ mức "gói giá trị cao" của vùng thì là gói cao). Không có gói → hàng thường.
- Mã màng / Korihome chưa có giá → tiền nằm ở loại còn lại, đơn bị đánh dấu "thiếu giá" (đơn 0đ không đánh dấu).
- Vùng của người = nơi có nhiều đơn hơn (bằng nhau thì miền Bắc). Doanh thu gộp theo "Doanh thu tính cho" ở danh sách người xử lý riêng.
- Tài khoản thợ của trạm (chốt 28/12/2026): doanh thu tính cho người đứng tên trạm; bậc và thưởng mốc xét trên tổng đã gộp.
- Bậc xét trên tổng doanh thu; tỷ lệ của bậc áp cho **toàn bộ** doanh thu từng loại, nhân hệ số nguồn và hệ số năng suất. Vùng có ngày tách: xét bậc riêng 2 giai đoạn bằng 2 bộ ngưỡng.
- Thưởng mốc = tỷ lệ mốc cao nhất đạt được × tổng doanh thu cả tháng (LV2 / LV3 dùng tỷ lệ riêng nếu có); không nhân hệ số.
- Thử việc (chốt 31/12/2026, theo văn bản): đạt ngưỡng thì tính như chính thức, gồm cả thưởng mốc; giai đoạn chưa đạt ngưỡng thì tỷ lệ thử việc × doanh thu giai đoạn đó (miền Nam xét riêng từng giai đoạn), không nhân hệ số. Hỗ trợ tối thiểu: dưới ngưỡng vẫn hưởng bậc 1. Không tính Q3: 0đ.
- Mỗi dòng tiền làm tròn tới đồng rồi mới cộng.
- **Xem trước ảnh hưởng** (form Chính sách Q3): tính thử bản đang sửa trên 1 kỳ đã có đơn, so với bản đang lưu; không ghi gì. Thêm tỉnh / nguồn đơn mới thì phải lưu rồi kéo lại mới có số đủ.

**Cờ cảnh báo Q3 (v0.017, `lib/coQ3.ts`, tab Cờ):** cờ tính lại từ đơn mỗi lần mở; app chỉ lưu quyết định của người (`q3_co_xu_ly`).

| Cờ | Khi nào bật | Chặn duyệt | Cách xử lý |
|---|---|---|---|
| Tiền Lada khác DVBH | Tổng đơn cùng mã ca lệch từ 1đ so với ca | Có | Dùng tiền Lada, hoặc DVBH (phần chênh đặt vào đơn lớn nhất của ca) |
| Sát ngưỡng | Doanh thu cách bậc / mốc thưởng không quá tỷ lệ "Cờ sát ngưỡng" của chính sách | Có | Xác nhận |
| Linh kiện chưa có giá | Mã màng RO / Korihome trên đơn có tiền mà bảng giá trống | Có, nếu có người đạt bậc hoặc sát ngưỡng | Nhập giá (ghi vào Bảng giá Q3) |
| Tài khoản chưa nối được người | Không có trong nhân sự và danh sách người xử lý riêng; hoặc gán cho người không tồn tại | Có, nếu có tiền | Gán người · người riêng · không tính Q3 (ghi vào Chính sách Q3) |
| Đơn không có mã ca | Gom theo tài khoản | Không | Vẫn tính · bỏ (áp cả kỳ, gồm đơn kéo thêm sau) |
| Không thấy ca trong app | Có mã nhưng không có ca ở kỳ này và 2 kỳ liền kề | Không | Xác nhận |
| Chưa kiểm DVBH | App chưa có ca của kỳ | Không | Tự mất khi có ca |

- Tài khoản "Không tính Q3" thì không bật cờ nào.
- Quyết định gắn với số liệu lúc xử lý: số đổi → cờ mở lại, quyết định hết hiệu lực. Riêng "đơn không có mã ca" áp cho cả kỳ.
- Đóng / mở lại đều cần lý do; nhật ký ghi tổng Q3 trước và sau. Kỳ đã khoá thì không xử lý được.

**Duyệt Q3 và đưa vào bảng lương (v0.018, `lib/duyetQ3.ts`, tab Duyệt):**
- **Gửi (Làm lương):** cả kỳ một lần. Cần đủ: có chính sách và bảng giá; đã kéo đơn ít nhất 1 lần sau ngày cuối tháng; hết cờ chặn; không còn khoản Q3 nhập tay trong kỳ; người nhận có trong danh sách KTV / CTV / Trạm. Gửi lại thì ghi đè, trừ người đã duyệt.
- **Duyệt (Quản lý duyệt, Quản trị):** từng người. Số duyệt phải bằng số đã gửi và bằng số tính lại lúc bấm; người còn cờ chặn thì không duyệt được. Làm lương không tự duyệt.
- **Trả lại:** kèm lý do, Làm lương sửa rồi gửi lại. **Bỏ duyệt:** chỉ Quản trị, gỡ luôn khoản; không bỏ được khi kỳ sau đã duyệt.
- **Khoản Q3:** duyệt xong app ghi khoản loại Q3 (nguồn `q3:<kỳ>`), không xoá được ở màn Các khoản. Cần Tính lại lương để vào bảng CTV / Trạm. KTV: khoản lưu sẵn, chờ bảng lương KTV.
- **Đơn đổi sau duyệt:** số đã duyệt giữ nguyên; kỳ sau đề nghị thêm "chênh lệch" = Q3 tính lại của kỳ trước − Q3 đã duyệt kỳ trước (có thể âm), kèm danh sách đơn đổi, ghi thành khoản riêng (nguồn `q3_chenh:<kỳ trước>`). Người đang chờ / bị trả lại ở kỳ trước thì không tự đưa sang.
- **Nhập tay Q3:** tắt từ kỳ có chính sách Q3 áp dụng; kỳ trước đó nhập tay như cũ.
- **Cổng CTV / Trạm:** phiếu lương hiện số đơn, doanh thu theo loại, thưởng mốc, chênh lệch của Q3 đã duyệt.

**Lấy ca từ DVBH và dựng bảng đánh giá ca (v0.019, `lib/keoCa.ts`):**
- Nguồn: `GET /api/partner/tinh-luong/ca` của DVBH, ca hoàn thành trong tháng của kỳ. Chỉ lấy ca có tiến độ nằm trong danh sách "được tính" (mặc định "Hoàn thành XLSC") và hình thức bảo hành không nằm trong danh sách "không tính" (mặc định "Gọi điện tư vấn", v0.022): ca chỉ gọi điện không vào lương, không vào KPI. DVBH lỗi thì thử lại 5 lần, vẫn lỗi thì dừng, không ghi gì.
- **Người làm** = mã trong ngoặc của kỹ thuật viên. Tài khoản dùng chung (theo danh sách) → lấy "KTV triển khai". Sau đó áp bảng gán tài khoản phụ về người nhận lương. Tài khoản không nằm trong danh sách dùng chung thì KHÔNG đọc "KTV triển khai".
- **Địa chỉ** = địa giới cũ (tỉnh + huyện + xã cũ), vì bảng km lập theo địa giới cũ.
- **Điều hoà** = tên sản phẩm có "điều hoà", trừ quạt điều hoà. Mức ưu tiên trống = "Cao". Loại người lấy từ danh sách nhân sự; người chưa có trong danh sách thì ca không vào bảng lương và được báo ra.
- **Lưu ý lỗi:** quy đổi `A — B` → `[A] B`; nhiều nguyên nhân thì lấy nguyên nhân đầu có trong bảng; "Không có lỗi" có tiền linh kiện → "Máy không lỗi" (Bảo hành tại nhà), không có → "Không lỗi kỹ thuật…" (Khảo sát). Câu gốc giữ ở bảng ca.
- **Lấy lại:** ghi đè cột nguồn, giữ kết quả người rà và danh sách nhập tay; ca không còn trên DVBH thì bỏ khỏi kỳ và báo nếu đã rà. Ghi trong 1 giao dịch, chỉ khi kéo đủ mọi trang. Giảm quá ngưỡng (mặc định 10%) → chờ xác nhận có lý do. Kỳ nạp từ file Excel (T10) không bị kéo đè.
- Mọi quy tắc trên sửa ở Tham số › "Ca lấy từ DVBH" (bảng `nguon_dvbh`, theo phiên bản tham số).
- Người rà sửa ca nào thì ghi luôn "TNGS phản hồi" của ca đó; ca điều hoà chưa rà lấy theo máy. Lương điều hoà và thưởng nạp gas nhanh đọc hai cột này.

**Máy học dịch vụ (v0.024, `lib/hocDichVu.ts`):** với ca lọc nước CTV / Trạm, kết quả quy tắc cũ, lỗi linh kiện, cách xử lý, loại yêu cầu, tiền linh kiện, phí dịch vụ, người làm… được đưa vào mô hình để chọn dịch vụ + sự vụ kèm độ chắc.
- Chỉ học từ ca có kết quả do người chốt (file đã chốt hoặc ca đã rà), tối đa 6 kỳ gần nhất; không học từ ca máy tự chốt. Kỳ K chỉ dùng mô hình học từ kỳ trước K nên kỳ đã chốt không đổi.
- Ca cần xem: 15% ca ít chắc nhất (`hoc_ty_le_xem`), cộng nạp gas, thiếu km, km lớn, mọi ca điều hoà. Ca người đã rà không bị máy ghi đè.
- Tự học lại khi đánh dấu "Chi · khoá kỳ". Chưa có mô hình thì dùng quy tắc cũ và danh sách rủi ro 33% như trước.

**Chờ xác nhận (v0.025, `lib/choXacNhan.ts`):** ca cần xem mà chưa ai xác nhận là "Chờ xác nhận". Hạn đặt ở lần chạy Máy đề xuất đầu tiên: hết ngày 4 tháng sau (mốc Rà ngoại lệ), kỳ chạy muộn thì ít nhất 2 ngày kể từ lúc chạy.
- Hết hạn: máy tự chốt theo đề xuất (`tu_chot`), chạy 15 phút 1 lần và ngay trước khi tính lương. Người vẫn sửa lại được tới khi khoá kỳ.
- Không tự chốt ca thiếu km hoặc máy chưa có đề xuất.
- Làm lương đổi hạn (có lý do): ca tự chốt quay lại chờ, ca người đã xác nhận giữ nguyên. Chốt bộ phận rồi thì không đổi hạn.
- Mốc Chốt bộ phận bị chặn khi còn ca chờ, trừ khi ghi lý do. Kỳ nạp từ file đã chốt không áp dụng.

**Danh sách theo ca tự động (v0.026, `lib/danhSachCa.ts`):**
- **SVIP** (theo quy tắc QL NSKX của DVBH): đối tác NSKX, tiếp nhận từ 01/11/2026, ngày mua trong vòng 2 tháng tới ngày tiếp nhận. **Tỷ lệ SVIP** của người = số ca SVIP xong trong 6 giờ ÷ tổng ca SVIP. Tính lại trước mỗi lần tính lương.
- **Chở máy, đi 2 lần:** máy học từ các tháng trước, chọn tối đa 100 và 60 ca giống nhất; loại yêu cầu có chữ "có vận chuyển" luôn được gợi ý.
- **Ca trùng:** DVBH rà ca lặp kết luận "không tính lương" thì máy tự loại khỏi lương (v0.033); DVBH đổi kết luận thì máy trả lại; người đã trả lời hoặc nhập tay thì giữ. Ngoài ra gợi ý khi cùng khách, máy, lỗi, người làm, mở sau khi ca trước xong và trong 7 ngày.
- Gợi ý chưa ai trả lời "Có" thì không tính. Người nhập / trả lời thì máy không ghi đè, không hỏi lại. Kỳ nạp từ file đã chốt không áp dụng.
- Các con số trên sửa ở Tham số › Danh sách theo ca (`hang_so_ds_ca`).

**Tra km (v0.023, `lib/tenXa.ts`):** điểm xuất phát và km tra đúng nguyên chữ trước; không có thì tra theo tên đã bỏ tiền tố hành chính, số 0 đầu, kiểu đặt dấu ("thuỷ" = "thủy"), vẫn giữ dấu tiếng Việt. Cùng một cặp điểm có nhiều số lệch quá `km_ten_lech` (3 km) thì coi như thiếu km, để người xem. Km người nhập được lưu vào bảng Đo KM, lần sau máy tự tra.

**Danh sách nhân sự (v0.020, `lib/nhanSu.ts`, màn Tham số › KTV / CTV / Trạm):**
- Nguồn: danh bạ KTV của app Linh kiện, bấm cập nhật tay. Ghép theo mã (không phân biệt hoa thường).
- **Người mới:** thêm, loại theo vai trò Linh kiện (KTV → 1. KTV, CTV → 2. CTV, Trạm → 3. Trạm, vai trò khác để trống), đánh dấu chờ xác nhận. Chỉ báo "Chờ xác nhận loại" khi người đó có ca trong 2 kỳ gần nhất.
- **Người cũ:** không đổi loại, email, tên, tình trạng đang dùng; chỉ điền ô trống và lưu Linh kiện ghi gì. Khác nhau thì báo ở cột "Cần xem".
- **Sửa / đặt loại / thêm người:** bắt buộc lý do, ghi nhật ký. Đổi loại → cập nhật ca của mọi kỳ chưa khoá (trừ kỳ nạp từ file đã chốt), cần Tính lại lương.
- Linh kiện trả ít hơn 70% số người lần trước, trả rỗng hoặc lỗi → không ghi gì.
- Kết quả Lấy ca liệt kê người có ca mà chưa có trong danh sách, hoặc chưa xác nhận loại.
- Kéo ca DVBH: trang 2.500 ca, lỗi thoáng qua tự thử lại 3 lần.

## Luồng tự chạy (v0.029)
- Mở kỳ là máy tự làm hết: cập nhật nhân sự → lấy ca DVBH → đánh giá ca → KPI + lương. Không bước nào chờ người.
- Ca máy chưa chắc, km ước lượng, người chưa xác nhận loại: vẫn tính, chỉ đánh dấu để bổ sung sau.
- Người sửa ca, km, khoản, KPI, đò phà, thẻ phạt, tham số, nhân sự → sau 1 phút không ai sửa thêm, máy tính lại. Phần người sửa luôn thắng số của máy.
- 05:00 mỗi ngày kéo lại ca của kỳ chưa chốt bộ phận và hết tháng chưa quá 45 ngày. Số ca giảm quá 10% thì giữ dữ liệu cũ và báo lỗi.
- Lỗi: thử lại sau 2, 4, 8… phút, tối đa 1 giờ; quá 8 lần thì 6 giờ 1 lần. Kỳ đã khoá không bao giờ tính lại.
- Km chưa đo = trung vị các xã cùng huyện đã đo từ cùng điểm xuất phát. Điều hoà: máy ra "Bảo hành tại nhà / Không" hoặc không ra gì thì tính là "Khảo sát".
- Chưa có nguồn tự động: bài test, đào tạo, thẻ phạt, truy thu / truy lĩnh, cọc, Q3.

## Việc chờ theo vai trò (v0.030)
- 1 ca chờ xem = máy đánh dấu cần rà, chưa ai xác nhận. Nhánh của Giám sát: công ca chưa chắc, nạp gas, điều hoà, km (ước, xa, thiếu), gợi ý chở máy / 2 lần / trùng, doanh thu không khớp (có tiền linh kiện mà xếp Khảo sát), cảnh báo Q3 chặn duyệt.
- Đào tạo: người chưa có bài test, đào tạo. Làm lương: người chưa có trong danh sách, chưa xác nhận loại, máy lỗi, phản hồi, mốc chờ đánh dấu. HCNS: kỳ chưa có khoản trừ, kiểm lương, chưa ghi nhận chi. KSNB: thẻ chưa chốt. Quản lý duyệt: đò phà, Q3.
- Hạn của nhánh = hạn của mốc. Kỳ đã khoá không còn việc. Việc chờ không chặn lương.
- Giám sát có khu vực: chỉ thấy và chỉ sửa ca của người thuộc khu vực đó (theo app Linh kiện). Chưa gán = tất cả.

## Tiến độ 1 ca (v0.031)
- 8 bước: Lấy ca → Người làm → Km → Công ca → Danh sách riêng → KPI → Tiền của ca → Chốt kỳ. Người chốt = đã giữ, sửa, nhập km, trả lời gợi ý hoặc kỳ nạp từ file đã chốt; còn lại là máy chốt.
- Thiếu: chưa có người làm, người chưa có trong danh sách, chưa có km, chưa có dịch vụ, chưa có KPI, chưa vào bảng lương. Ca của KTV công ty và người tính riêng không tính theo từng ca nên không báo thiếu.

## Xử lý tại chỗ (v0.032)
- Chốt km trước, công ca sau: chốt công ca là chốt cả ca. Chốt km (đúng số máy hoặc số mới) thì ca hết vướng km và lưu cho cả cặp điểm; máy không hỏi lại.
- Đào tạo (và Làm lương) nhập Bài test, Tham gia đào tạo: 0–100%. Đào tạo không sửa được chỉ tiêu khác, ghi chú KPI, không tính hay khoá KPI.
- Loại người: chỉ Làm lương, Quản trị xác nhận; áp cho mọi ca của người đó ở kỳ chưa khoá.
- Duyệt hoặc bỏ duyệt Q3 xong máy cũng tự tính lại.

## Kết luận từng ca (v0.036)

Mỗi ca rơi vào đúng 1 kết luận, xét theo thứ tự:
1. **Có:** ca có dòng tiền trong bảng lương và không còn bước tồn. Kỳ đã khoá hoặc nạp từ file đã chốt thì luôn là "Có".
2. **Có, số còn tạm:** có tiền nhưng còn bước cần người xem hoặc thiếu số.
3. **Chưa tính được:** chưa có người làm, người làm chưa có loại, hoặc chưa có trong lần tính gần nhất.
4. **Không thuộc bảng này:** người làm không phải CTV / Trạm.
5. **Không, ca trùng:** ca bị loại trừ. 6. **Không, tính riêng:** người thuộc diện tính riêng, ca lọc nước.
7. **Không vào kỳ:** bị bỏ lúc lấy dữ liệu vì chưa hoàn thành, chỉ gọi điện tư vấn, hoặc DVBH không còn trả về.

- **Bước tồn:** 1.2 người làm, 3.2 km, 3.1 công ca, 3.3 gợi ý, 2.4 KPI, 2.5 tiền. Cùng điều kiện với menu Việc chờ. Người giữ = tài khoản của vai trò chịu trách nhiệm; giám sát lọc theo khu vực của người làm.
- **Chậm:** so hạn của bước với hiện tại; bước người đã làm thì so với lúc làm. Hết hạn máy chốt thay vẫn ghi quá hạn. Kỳ khoá hoặc nạp file không báo chậm.
- **Ca bị bỏ** xét lại mỗi lần lấy dữ liệu: hoàn thành rồi thì vào kỳ và ra khỏi danh sách; số ca giảm bất thường thì không đổi gì.

## Sổ quy trình (v0.035)

8 mốc chia thành 18 bước: 1.1–1.2, 2.1–2.5, 3.1–3.3, 4.1–4.4, 5, 6, 7, 8. Mỗi bước có chỉ số đầu vào, nguồn, người quyết định, vai trò chịu trách nhiệm, hạn.
- **Xong:** bước máy khi đã có số; bước rà khi hết việc còn; 4.2–4.4 và 5–8 khi mốc được đánh dấu xong. Kỳ khoá thì mọi bước coi là xong, ghi rõ việc còn sót.
- **Chậm:** đếm ngày lịch từ hạn tới lúc xong (chưa xong thì tới hiện tại); chưa đủ 1 ngày thì ghi giờ. Máy chốt thay khi hết hạn vẫn là quá hạn. Kỳ nạp từ file không xét chậm.
- **Do ai:** còn việc chưa rà thì số đang dùng là của máy, kèm số ca người đã xem.
- **Hạn mốc Rà ngoại lệ** theo hạn xác nhận ca đang áp dụng, không theo ngày 4 khi hạn đã đổi.

## Giải thích Q3 (v0.037)

Mỗi số Q3 bấm vào ra 6 hoặc 7 bước: người nhận → doanh thu theo nhóm hàng (tới từng đơn) → vùng và bậc → tiền theo bậc → thưởng mốc → Q3 → cờ. Mỗi bước có lý do và nguồn (đơn Lada, bảng giá, chính sách, người khai).
- Lời giải thích lấy từ kết quả của hàm tính. Máy cộng lại các dòng, lệch thì báo đỏ.
- Đơn không tính có 5 lý do: không còn trên Lada, sai tỉnh, sai nguồn, đã bỏ ở tab Cờ, tài khoản không tính Q3.
- Người đã duyệt: giải thích theo bản lưu lúc duyệt.

## Xem như người khác (v0.038)

Quản trị chọn 1 người hoặc 1 vai trò thì máy chủ dùng đúng vai trò, khu vực, trạng thái tài khoản của người đó cho mọi lần đọc, và chặn mọi thao tác ghi. Tài khoản khác gửi yêu cầu này thì bị bỏ qua. Không đổi vai trò thật của ai.
