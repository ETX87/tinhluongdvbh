# Phân tích: 1 ca sự cố phải được đánh giá những gì để tính lương (25/12/2026)

> Yêu cầu: *"trong kế hoạch tính lương thì 1 case sự cố phải được đánh giá rất nhiều để có thể tính lương => phân tích và liệt kê các vấn đề 1 case phải được đánh giá để có thể tính lương: như doanh thu, loại sửa chữa...."*
> Căn cứ: logic đang chạy (`TONG_HOP_LOGIC.md`, `backend/src/lib/tinhLuong.ts`, `deXuat.ts`, `thuong.ts`, `kpi.ts`), bảng `danh_gia_ca`, file lương T10 đã chốt.
> Không ghi dữ liệu thật (tên, mã KTV, số tiền từng người).

## 1. Bức tranh chung

Một ca đi qua **13 nhóm câu hỏi (≈ 60 dữ kiện)** trước khi ra tiền. Kết quả mỗi nhóm đổ vào 1 hoặc nhiều khoản:

```
Ca hoàn thành trong tháng
 ├─ A. Có được tính lương không? ──────────────── không → dừng (0đ)
 ├─ B. Loại dịch vụ  ─┐
 ├─ C. Sự vụ cấp 1   ─┼─→ D. Mã dịch vụ ──→ CÔNG CA
 ├─ E. Doanh thu ─────┼─→ ĐMX / thay lõi ─→ chế độ DI CHUYỂN (0 / 50% / đủ) · PHÍ DV trừ · KPI doanh thu
 ├─ F. Địa điểm, km ──┴─→ DI CHUYỂN · sàn miền núi · vùng thưởng
 ├─ G. Cách thực hiện (mang về, chở máy, 2 lần, nhiều máy, đò phà…) → cộng / bớt DI CHUYỂN
 ├─ H. Thời gian (tiếp nhận → hoàn thành, ưu tiên) ──→ THƯỞNG + KPI đúng hạn / 24h
 ├─ I. Chương trình, danh sách đặc biệt ─────────────→ THƯỞNG (bật / tắt / cộng)
 ├─ J. Chất lượng (hài lòng, lặp, hẹn lịch…) ─────────→ KPI người → nhân vào công ca + di chuyển
 ├─ K. Vi phạm, giảm trừ gắn ca ──────────────────────→ PHẠT THẺ · TRUY THU
 ├─ L. B2B / đối tác ──────────────────────────────────→ đơn giá riêng · giải trình
 └─ M. Kiểm soát (rủi ro, cờ, người rà) ───────────────→ ca nào người phải xem lại
```

**Tiền 1 ca (lọc nước)** = [di chuyển + công ca + hỗ trợ thời tiết] × KPI người (sàn 70%) + thưởng ca. Điều hoà: di chuyển không nhân KPI, công ca × KPI ĐH, cộng gas + vận chuyển + thưởng.

## 2. Liệt kê từng nhóm

Cột "App" — **Máy**: app tự đánh giá · **Người**: nhập / rà trên app · **File**: còn lấy từ file làm tay · **Chưa**: chưa có.

### A. Ca có được tính lương không (điều kiện vào bảng lương)
| # | Câu hỏi đánh giá | Nguồn | Ảnh hưởng | App |
|---|---|---|---|---|
| A1 | Ca hoàn thành trong tháng nào (kỳ lương = tháng hoàn thành) | DVBH: giờ hoàn thành | Ca thuộc kỳ nào | Máy |
| A2 | Người làm là KTV / CTV / Trạm / B2B | Danh bạ | Bảng lương nào (CTV/Trạm vs KTV), thuế TNCN hay VAT | Máy |
| A3 | Ca lọc nước hay điều hoà (ĐHKK) | DVBH | Công thức LN hay ĐH | Máy |
| A4 | Ca trùng / lặp / loại trừ | Rà công ca nhập | Không tính tiền (vẫn giữ cờ gốc để tính thưởng đúng file) | Người |
| A5 | Người thuộc diện "tính riêng" | Bảng tham số | Q2 + phí DV nhập tay | Người |
| A6 | KTV văn phòng / kinh doanh | Danh bạ | Không thưởng | Máy |
| A7 | Ca không thu phí (KTV — 10 điều kiện) | Quy định + giải trình | Lương KTV | **Chưa (S4)** |

### B. Loại dịch vụ (phân loại công ca) — quyết định nhiều tiền nhất
Giá trị: Khảo sát · Bảo hành tại nhà · Lắp đặt · Lắp máy mới / tháo máy cũ · Sửa quầy kệ …
Máy xét **9 quy tắc theo thứ tự** (gặp quy tắc khớp đầu tiên thì dừng); TNGS rà, sửa phải có lý do. T10: TNGS sửa 12% ca, 83% là hạ "Bảo hành tại nhà" xuống "Khảo sát".

| # | Dữ kiện máy dùng để đánh giá | Ảnh hưởng |
|---|---|---|
| B1 | Ca về kho Karofi + sản phẩm cây nóng lạnh HC18 + lỗi "mạch" | → Bảo hành tại nhà |
| B2 | Thực sự mang về bảo hành | → Khảo sát |
| B3 | Loại yêu cầu XLSC quầy kệ | → Sửa quầy kệ (KPI tính 100%, di chuyển 0) |
| B4 | Lý do quá hạn "mang máy về TTBH hãng" | → Khảo sát |
| B5 | Hình thức BH "kiểm tra, tư vấn tại nhà / khảo sát" | → Khảo sát |
| B6 | Có / không có lỗi linh kiện | không lỗi → Khảo sát |
| B7 | Hình thức "lắp máy" | → Lắp đặt |
| B8 | Cách xử lý KTV ghi (3 cách ghi "không lỗi") | → Khảo sát |
| B9 | Tra bảng lỗi linh kiện → dịch vụ; ra Khảo sát mà có doanh thu | → nâng Bảo hành tại nhà |
| B10 | Ca điều hoà: lấy cột "TNGS phản hồi" thay cột cuối | Công ca ĐH |

Ảnh hưởng tiền: công ca (20K → 160K, quầy kệ 340K), đơn giá lấy theo mã DV, sàn miền núi (Khảo sát 160K / khác 200K), bảng kê nhóm.

### C. Nhóm sự vụ cấp 1
| # | Câu hỏi | Ảnh hưởng | App |
|---|---|---|---|
| C1 | Sự vụ: Không / Nạp gas / Thay block + Nạp gas / Sửa quầy kệ … (tra lỗi linh kiện; Lắp đặt, Khảo sát → "Không") | Công ca 300K (gas) / 340K (quầy kệ); di chuyển cộng thêm 1 lần (gas) / 2 lần (block + gas) | Máy + Người |
| C2 | Lỗi linh kiện chưa có trong bảng | Cờ cảnh báo → vào danh sách rà | Máy |
| C3 | Ca nạp gas có thật không (mẫu ngẫu nhiên kiểm chứng) | Chống khai khống | **Chưa** — hiện rà 100% ca gas |
| C4 | Thưởng nạp gas nhanh (≤ 48h / 96h) | +50K | Máy |

### D. Sản phẩm → mã dịch vụ
| # | Câu hỏi | Ảnh hưởng | App |
|---|---|---|---|
| D1 | Tên gốc sản phẩm (cắt phần "[...]" + 1 ký tự) → thiết bị, nhóm thiết bị | Ghép mã | Máy |
| D2 | Mã DV = thiết bị + dịch vụ cuối + sự vụ cuối (bảng Phân Mã) — tính lại mỗi lần tính lương | Công ca theo bảng Hệ số B2B | Máy |
| D3 | Hệ số thưởng theo mã DV (ô trống = 0, không có mã = 1) | Nhân vào thưởng | Máy |
| D4 | Điều hoà: loại máy (từ sản phẩm) + phân loại + sự vụ | Công ca ĐH | Máy |
| D5 | Sản phẩm mới chưa có mã EO | Không ghép được mã → cảnh báo | **Chưa** (Đào tạo trả mã EO) |

### E. Doanh thu
| # | Câu hỏi | Ảnh hưởng | App |
|---|---|---|---|
| E1 | Doanh thu sản phẩm / linh kiện / dịch vụ (3 cột đã fix) | Nâng Khảo sát → BH tại nhà (B9) | Máy |
| E2 | Ca có xuất hoá đơn không | Không xuất HĐ + ngoài HN / HCM / Bình Dương / Đồng Nai → **trừ phí DV** vào thực lĩnh; điều kiện xếp thay lõi | Máy |
| E3 | ĐMX / thay lõi theo doanh thu LK: ≤ 390K / 390K–1M / ≥ 1M (chỉ ca bảo dưỡng có DT LK ≥ 395K hoặc loại yêu cầu thay lõi / BTBD) | ≥ 1M: di chuyển 0 + công ca 0 · 390K–1M: di chuyển 50% (≤ 30 km: 0) | Máy |
| E4 | Nhóm yêu cầu "XLSC kho ĐMX" | Ca ĐMX: chỉ ca đầu nhóm cùng ngày/khách được di chuyển; thưởng xét tỷ lệ ĐMX ≤ 24h | Máy |
| E5 | Doanh thu LK của người (cộng dồn) | KPI "Doanh thu linh kiện" 20% | File |
| E6 | Kiểm 3 cột doanh thu khớp nhau / với kế toán; phí NSKX | Truy thu nếu sai | **Chưa** (M5, file KSNB) |

### F. Địa điểm & khoảng cách
| # | Câu hỏi | Ảnh hưởng | App |
|---|---|---|---|
| F1 | Địa chỉ khách: tỉnh / huyện / xã | Điểm đến tính km | Máy |
| F2 | Điểm xuất phát: 7 tỉnh miền núi (điểm riêng) → người có "km riêng" (từ ngày) → địa chỉ | Km | Máy |
| F3 | Km 1 chiều (bảng Đo KM; cặp chưa đo → Minh Anh nhập, lưu cho kỳ sau) | Dải km → tiền di chuyển (50K … 285K, > 100 km +3K/km) | Máy + Người |
| F4 | Km > 100 hoặc thiếu km | Vào danh sách rà | Máy |
| F5 | Tỉnh miền núi (7 tỉnh) / huyện đặc biệt | Giá di chuyển miền núi; **sàn lương** ca (160K / 200K) | Máy |
| F6 | Vùng: Thành phố / Trực thuộc tỉnh / Còn lại | Bảng thưởng theo giờ; thưởng ĐH TP / tỉnh; gas nhanh 48h/96h | Máy |
| F7 | Khu vực: nội thành / ngoại thành / miền núi / đồng bằng | Thưởng thêm 50K ĐH (không áp nội thành HN/HCM) | Máy |
| F8 | Điểm loại trừ riêng (vd Lạng Sơn – Lộc Bình) | Di chuyển 0 | Máy |

### G. Cách thực hiện / hậu cần
| # | Câu hỏi | Ảnh hưởng | App |
|---|---|---|---|
| G1 | Thực sự mang về bảo hành (hình thức + nhóm lỗi 2/3 + có trong dữ liệu sửa tại kho) | LN: +1 lần di chuyển · ĐH: di chuyển ×2 · dịch vụ → Khảo sát | Máy |
| G2 | Có chở máy | +50K | Người |
| G3 | Ca B2B đi 2 lần | +1 lần di chuyển | Người |
| G4 | Nhiều máy / ĐMX cùng ngày + cùng KTV + cùng khách | Chỉ ca đầu nhóm được di chuyển (LN theo mã ca; ĐH theo giờ hoàn thành muộn nhất) | Máy |
| G5 | Tiền đò phà (khai theo ca, duyệt theo mức 50K / 200K) | Cộng vào di chuyển (không nhân KPI, chịu thuế) | Người |
| G6 | Vận chuyển máy ĐH · tiền gas ĐH (biểu phí) | +50K · + gas | Người |
| G7 | Hỗ trợ thời tiết (5K, tháng 5–8) | Cộng vào tổng trước KPI | File / DVBH |

### H. Thời gian & độ ưu tiên
| # | Câu hỏi | Ảnh hưởng | App |
|---|---|---|---|
| H1 | Giờ tiếp nhận → hoàn thành; nhận sau 19h tính từ 8h sáng hôm sau | Giờ xử lý | Máy |
| H2 | Giờ trừ (app lỗi, chờ gửi hàng B2B) | Bớt giờ xử lý | Người |
| H3 | Độ ưu tiên Cao / Gấp / Rất gấp | Bảng thưởng "Rất gấp, gấp"; thưởng hoàn thành sớm | Máy |
| H4 | Ca SVIP + tỷ lệ SVIP của KTV (≥ 70%) | Bảng thưởng SVIP | Người |
| H5 | Tỷ lệ ĐMX xong ≤ 24h của KTV (< 90% → mất thưởng ĐMX) | Thưởng | Máy |
| H6 | Mốc giờ thưởng ≤ 4 / 6 / 8 / 12 / 24 / 48h (ĐH: < 12h / 12–24h / 24–48h) | Mức thưởng | Máy |
| H7 | Đúng hạn, xử lý trong 24h, RTAT (theo ca, gộp theo người) | KPI 15% + 15% + 10% | File |

### I. Chương trình & danh sách đặc biệt (thưởng)
| # | Câu hỏi | Ảnh hưởng | App |
|---|---|---|---|
| I1 | Ca trong danh sách "Không thưởng" (LN / ĐH, có lý do) | Thưởng 0 | Người |
| I2 | Thưởng BH019 / chương trình ATG | + tiền thưởng ca | Người (B2B) |
| I3 | Phòng ban (Minh Thành / NSKX / còn lại) — thưởng KH VIP (CTV 24h hết thử việc, ≤ 12h; > 30 km không gấp: 100K) | Thưởng VIP | Người |
| I4 | CTV 24h đã hết thử việc | Không thưởng theo vùng | Máy |
| I5 | Loại yêu cầu thay lõi / BTBD, quầy kệ trưng bày | Không thưởng | Máy |
| I6 | Ca ĐH thứ 2 trong nhóm cùng khách cùng ngày | Mất thưởng (nghi vấn "đếm = 2" — chờ Hằng xác nhận) | Máy |
| I7 | KTV: xếp hạng ≤ định mức | "Dưới định mức" → mất thưởng ca ưu tiên Cao | File (S4) |

### J. Chất lượng → KPI người (đánh giá theo ca rồi gộp)
| # | Chỉ tiêu (LN 9 · ĐH 6) | Trọng số | App |
|---|---|---|---|
| J1 | Khách hoàn toàn hài lòng | LN 10% · ĐH 10% + 10% (lần 2) | File |
| J2 | Lỗi lặp (theo nguyên tắc tính lặp; QC phân xử khi có khiếu nại) | LN 10% · ĐH 15% | File — **thiếu file lặp 2 năm** |
| J3 | Hẹn lịch khách (120 phút) | LN 10% | File |
| J4 | Đáp ứng · SLA 4 ngày · đúng hẹn (ĐH) | 30% · 10% · 25% | File |
| J5 | Bài test · đào tạo | 5% · 5% | File — chờ dữ liệu đào tạo |
| J6 | Người < 5 ca LN (< 10 ca ĐH) hoặc "chủ yếu ĐMX" → KPI 100% | — | Máy |
KPI người nhân vào công ca + di chuyển của **mọi ca** LN (sàn 70%) → 1 điểm KPI sai làm sai cả tháng của người đó.

### K. Vi phạm & giảm trừ gắn với ca
| # | Câu hỏi | Ảnh hưởng | App |
|---|---|---|---|
| K1 | Thẻ phạt theo ca (ghi nhận → giải trình → chốt) | Phạt thẻ (Trạm: trừ riêng) | Người (KSNB) |
| K2 | Phí DV thu khách (ca không xuất HĐ) | Trừ thực lĩnh | Máy |
| K3 | Linh kiện cắt mã / cần thu hồi / mua thiếu / Sanaky theo ca | Truy thu (giảm trừ) | Người (HCNS) |
| K4 | Ca kỳ trước bị sửa sau khi khoá | Truy lĩnh / truy thu kỳ sau | Người |
| K5 | Khiếu nại của CTV / Trạm về ca (cổng, hạn ngày 14) | Rà lại → tính lại | Người |

### L. B2B / đối tác
| # | Câu hỏi | Ảnh hưởng | App |
|---|---|---|---|
| L1 | Ca B2B: đơn giá theo đối tác, CTV hay pháp nhân, HN hay HCM (bảng mã) | Công ca + thưởng B2B | Máy |
| L2 | Ca B2B cần giải trình / thiếu mã EO | Treo hoặc không tính | **Chưa** (chờ mẫu B2B) |
| L3 | Phí NSKX | Phí đối tác | **Chưa** (Phần 2) |

### M. Kiểm soát
| # | Câu hỏi | Ảnh hưởng | App |
|---|---|---|---|
| M1 | Điểm rủi ro (khả năng TNGS sẽ sửa kết quả máy) | Top 33% vào danh sách rà (bắt 83% ca cần sửa) | Máy |
| M2 | Ca bắt buộc rà: máy xếp gas, thiếu km / > 100 km, toàn bộ ĐH, lỗi LK lạ | Danh sách rà | Máy |
| M3 | Ai rà, giữ hay sửa, lý do | Nhật ký trước / sau | Người |

## 3. Tóm tắt mức độ tự động hoá hiện tại

| Mức | Số nhóm dữ kiện (≈) | Ví dụ |
|---|---|---|
| Máy tự đánh giá, khớp 100% T10 | ~35 | loại dịch vụ, sự vụ, mã DV, km, vùng, ĐMX / thay lõi, mang về, thưởng |
| Người nhập / rà trên app | ~15 | trùng / loại trừ, chở máy, 2 lần, đò phà, không thưởng, SVIP, BH019, thẻ phạt, truy thu |
| Còn lấy từ file | ~8 | toàn bộ chỉ tiêu KPI, hỗ trợ thời tiết, xếp hạng / định mức KTV |
| Chưa có | 6 | ca không thu phí (KTV), mẫu nạp gas ngẫu nhiên, mã EO sản phẩm mới, giải trình B2B, kiểm 3 cột doanh thu / NSKX, file lặp 2 năm |

## 4. Điểm rủi ro cần chú ý khi chạy T12
1. **Loại dịch vụ (B)** là chỗ lệch nhiều nhất giữa máy và người (12% ca bị sửa) → giữ rà theo điểm rủi ro, không bỏ bước TNGS.
2. **KPI (J)** vẫn lấy từ file: sai 1 chỉ tiêu làm sai toàn bộ tháng của người đó → ưu tiên tính KPI thẳng từ dữ liệu DVBH (cần cổng DVBH).
3. **Km (F3)** cặp điểm mới phải nhập tay trước ngày 4 → nếu trễ, ca bị treo ở danh sách rà.
4. **Doanh thu + xuất hoá đơn (E2–E3)** đổi 1 ca từ "đủ di chuyển + công ca" thành 0đ → cần dữ liệu doanh thu đã fix từ DVBH đúng ngày.
5. Các mục **Chưa** ở bảng 3 nên đưa vào đợt S4 / Phần 2 theo kế hoạch.
