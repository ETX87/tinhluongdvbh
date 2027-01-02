# SRS tổng hợp – App Tính lương BO Bảo hành

> Trạng thái: bản đầu, dựng ngày 17/12/2026 từ phương án đã được Giám đốc duyệt (`BO_Bao_hanh_tinh_luong_AI_slideshow.html`, Phần 1)
> và kế hoạch `KE_HOACH_TRIEN_KHAI_APP_TINH_LUONG.md`. Cập nhật khi chốt thêm yêu cầu.

> BRD trình duyệt: `thiet-ke/TDH-060-tinh-luong-tu-dong.html` (bản 1, 23/12/2026, chờ Giám đốc duyệt).

## 1. Mục đích
Thay 52 bước tính lương làm tay bằng Excel / Zalo / mail của BO Bảo hành bằng 1 app. Máy tính các phần lặp lại. Người chỉ rà ngoại lệ, duyệt, ký và chi.
Đối tượng được tính lương: CTV, Trạm (lọc nước, điều hoà), KTV. Có thêm KPI của BO.

## 2. Vai trò
| Vai trò | Làm gì trên app |
|---|---|
| Làm lương (Hằng) | Mở kỳ, sửa tham số, xem kết quả máy tính, chốt, xuất tờ trình EO, gửi phiếu lương, xác nhận điều chỉnh |
| Rà công ca (TNGS, Thiện, Minh Anh) | Rà danh sách ca lệch / km lớn / ĐMX / lặp bị khiếu nại. Chấp nhận hoặc sửa, có lý do |
| CSKH / KSNB (Tuyết) | Ghi nhận và chốt thẻ phạt |
| HCNS (Trang) | Upload khoản trừ, Q3, kiểm tạm tính / bảng lương, ghi nhận đã chi |
| B2B (Khánh + admin) | Giải trình ca B2B, cập nhật mã EO, nhập chương trình ATG |
| Đào tạo | Trả mã EO sản phẩm mới, điểm đào tạo |
| Quản lý duyệt (Vũ, a Trường…) | Duyệt tiền đò phà theo mức, duyệt / trả lại Q3 (hạn ngày 9) |
| KTV | Khai tiền đò phà, khai năng lực, xin nghỉ phép |
| CTV / Trạm | Xem phiếu lương, khiếu nại trong hạn, gửi hoá đơn |
| Chỉ xem | Xem báo cáo |

### Trạng thái triển khai vai trò (v0.012, đã kiểm thử bằng tài khoản thử từng vai trò)
| Vai trò | Được thao tác |
|---|---|
| Quản trị | Mọi việc + tài khoản, kết nối Gmail, bỏ khoá kỳ |
| Làm lương | Mở kỳ, lấy ca, tính lương, rà, khoản, đò phà, danh sách theo ca, gửi mail, mọi mốc, sửa tham số, xử lý phản hồi, ghi nhận chi |
| Rà công ca | Rà ngoại lệ (giữ / sửa / km), khai + duyệt đò phà trong mức, danh sách theo ca (loại được phép), mốc "Rà ngoại lệ" |
| HCNS | Khoản loại HCNS (linh kiện, cọc, thu hộ…), mốc "HCNS kiểm", ghi nhận đã chi |
| CSKH / KSNB | Thẻ phạt: ghi nhận, chốt / sửa mức, huỷ |
| B2B | Danh sách theo ca loại B2B (BH019 / ATG…) |
| Quản lý duyệt | Duyệt đò phà trong mức · duyệt / trả lại Q3 |
| Đào tạo | Nhập bài test, tham gia đào tạo (gõ hoặc nạp file) ở Việc chờ › Đào tạo |
| Chỉ xem | Chỉ xem |
Mọi vai trò đã duyệt đều xem được các màn (gồm bảng lương). CTV / Trạm không đăng nhập — dùng link riêng trong mail (cổng `/p/…`). KTV: đợt S4.

## 3. Màn hình chính
> v0.034 thêm: bộ KPI theo kỳ (từ 11/2026 tách B2B / KRF), màn KPI và phần nhập của Đào tạo đổi theo bộ của kỳ.
> v0.033 thêm: chưa nhập bài test thì không chấm 0; tự loại ca DVBH kết luận không tính lương, người giữ quyền trả lại.
> v0.028 thêm: giờ chờ linh kiện tự lấy từ app Linh kiện, xem và sửa từng ca.
> v0.027 thêm: hài lòng, lỗi lặp, hẹn lịch lấy từ DVBH; màn KPI ghi nguồn từng chỉ tiêu; số nạp tay thắng số máy lấy.
> v0.026 thêm: SVIP và tỷ lệ SVIP tự tính; tab "Máy nghi ngờ" cho chở máy, đi 2 lần, ca trùng, trả lời Có / Không; cột nguồn (máy tính, người nhập).
> v0.025 thêm: trạng thái chờ xác nhận có hạn, hết hạn máy tự chốt theo đề xuất, đổi hạn, chặn Chốt bộ phận khi còn ca chờ (trừ khi ghi lý do).
> v0.024 thêm: máy học loại dịch vụ, độ chắc từng ca, chỉ đưa ca ít chắc cho người xem, tự học lại khi khoá kỳ.
> v0.023 thêm: máy tự khớp km khi tên xã ghi khác kiểu, chỉ để người xem khi số km mâu thuẫn hoặc chưa đo.
> v0.022 thêm: lấy ca bỏ ca chỉ gọi điện tư vấn (sửa được ở Tham số), báo số ca bỏ qua.
> v0.021 thêm: màn **KPI** (tính từ ca, nạp file chỉ tiêu còn lại, danh sách người thiếu), giờ chờ linh kiện theo ca, chặn Chốt bộ phận khi thiếu KPI (trừ khi ghi lý do), sửa ngưỡng KPI ở Tham số.
> v0.020 thêm: cập nhật nhân sự từ app Linh kiện, sửa / thêm người, đặt loại nhiều người, cột "Cần xem" khi hai app khác nhau.
> v0.019 thêm: Lấy ca từ DVBH dựng luôn bảng đánh giá ca, bảng kết quả sau khi lấy, xác nhận khi số ca giảm bất thường, lấy lại không mất phần đã rà.
> v0.018 thêm: tab **Duyệt** Q3 (Làm lương gửi, Quản lý duyệt duyệt / trả lại, Quản trị bỏ duyệt), tự ghi khoản Q3, chênh lệch sang kỳ sau, tắt nhập tay Q3 khi kỳ có chính sách Q3, chi tiết Q3 trên phiếu lương.
> v0.017 thêm: tab **Cờ** (7 loại cờ cảnh báo Q3, 4 loại chặn duyệt, xử lý từng cờ hoặc nhiều cờ cùng loại, kèm lý do).
> v0.016 thêm: tab **Người** (Q3 tạm từng người, vì sao ra số này, xem đơn) và **Xem trước ảnh hưởng** khi sửa chính sách Q3. Q3 chưa vào bảng lương.
> v0.015 thêm: màn **Q3 doanh thu** (đơn Lada của kỳ, so tiền với ca DVBH, lịch sử kéo; máy kéo 06:15 mỗi ngày). Làm lương kéo tay, mọi vai trò xem. Chưa tính tiền Q3.
> v0.014 thêm: màn **Chính sách Q3** theo kỳ (ngưỡng, tỷ lệ, thưởng mốc, ngày tách, người xử lý riêng). BRD tính Q3 tự động từ Lada: `thiet-ke/tinh-q3-tu-lada.html` (đã chốt nội dung).
> v0.013 thêm: màn **Bảng giá Q3** (giá linh kiện theo từng kỳ: nhập Excel có xem trước, sao kỳ, sửa có lý do, khoá theo kỳ lương). Làm lương sửa, mọi vai trò xem.
> v0.012 thêm: khoá kỳ thật + màn Chi trả; sửa tham số / đơn giá / tạo phiên bản trên app; **cổng CTV / Trạm** (link riêng: xem, đồng ý, khiếu nại trong hạn, khai hoá đơn,
> giải trình thẻ phạt); màn Phản hồi CTV / Trạm; màn Thẻ phạt + vai trò **KSNB**. Kế hoạch / đánh giá: `KE_HOACH_MAN_HINH_VAI_TRO.md`.
> v0.011 thêm: màn **Tạm tính trạm** (tạm tính N + chênh lệch N−1 = giá trị xuất hoá đơn, tự chốt khi gửi mail); mail tạm tính / phiếu lương kèm bảng kê theo nhóm × km;
> Rà công ca / HCNS tự đánh dấu mốc của mình. App chạy thật tại `https://tinhluongdvbh.dichvu3t.workers.dev` (D1 còn trống).
> v0.009 thêm: gửi mail tự động qua Gmail API — 1 nút lên lịch (gửi ngay / hẹn giờ) tạm tính trạm + phiếu lương, màn Hộp thư gửi; mặc định chế độ thử.
> v0.008 thêm: màn Danh sách theo ca (mục 5): SVIP, không thưởng, thưởng BH019 / chương trình ATG (B2B nhập), phòng ban, chở máy, 2 lần, ca trùng, gas / không thưởng ĐH.
> v0.007 thêm: máy tự tính thưởng ca + mang về bảo hành (không cần file); máy đề xuất ghi cả kỳ ~5 giây.
> v0.006 thêm: màn Tiền đò phà (khai theo ca, duyệt theo mức 50K / 200K, tiền đã duyệt cộng vào di chuyển của bảng lương).
> v0.005 thêm: màn Các khoản theo người (mục 5 phần trừ tiền HCNS / Q3 / truy lĩnh, nhập tay + Excel, kiểm từng dòng); Minh Anh nhập km trên màn rà; máy tự tính km, ĐMX, vùng, khu vực, mã DV.
> v0.004 thêm: màn Rà ngoại lệ (mục 2 phần TNGS / Thiện / Minh Anh): máy đề xuất, danh sách cần rà theo điểm rủi ro + quy tắc, giữ / sửa có lý do; vai trò Rà công ca được thao tác.
> v0.003 thêm: lương điều hoà CTV / Trạm (gộp vào Bảng lương, tổng thực lĩnh LN + ĐH), KPI tự tính từ chỉ tiêu (thẻ KPI từng chỉ tiêu trong chi tiết người).
> v0.002 thêm: mục 4 phần CTV / Trạm lọc nước (Bảng lương + chi tiết từng người, từng ca) và mục 7 Đối chiếu. Lương điều hoà và lương KTV chưa có.
> v0.001 đã có: Tiến độ kỳ (mục 1, đánh dấu mốc bằng tay), Ca của kỳ (mục 3, chưa có cờ ngoại lệ), Tham số (mục 6, chỉ xem, nạp bằng script), Nhật ký,
> Nguồn dữ liệu (đối chiếu trường cần với DVBH), Tài khoản. Các mục 2, 4, 5, 7, 8 làm từ đợt S1–S3.

1. **Kỳ lương**: luồng ngang các trạng thái (Nhận dữ liệu → Máy tính → Rà ngoại lệ → Chốt bộ phận → HCNS kiểm → Trình EO → Gửi / khiếu nại → Khoá) + "▾ Xem chi tiết". Mỗi bước có hạn, người, tình trạng.
2. **Việc của tôi**: danh sách việc cần làm của người đang đăng nhập (ca cần rà, form cần duyệt…).
3. **Ca dịch vụ của kỳ**: bảng Excel. Có cờ ngoại lệ (lệch công ca, km vượt ngưỡng, lặp, không thu phí, B2B thiếu mã EO).
4. **Bảng lương CTV/Trạm** và **Bảng lương KTV**: theo người, xổ ra từng khoản và ca gốc ("vì sao ra số này").
5. **Form**: đò phà, trừ tiền, ATG, năng lực KTV, thẻ phạt, giải trình B2B.
6. **Tham số**: đơn giá, mức phạt, trọng số KPI, ngưỡng km, bảng phân mã. Có hiệu lực theo kỳ.
7. **Đối chiếu**: so kết quả app với file làm tay (dùng khi chạy song song).
8. **Phiếu lương CTV/Trạm** (link riêng): xem và khiếu nại.

## 4. Quy tắc chức năng đã chốt
- Hệ thống chốt mặc định. Người khiếu nại trên app trong hạn, quá hạn coi như đồng ý. Giải trình chỉ 1 lần. Ca chỉ kiểm 1 vòng, TNGS và Thiện rà song song.
- Hạn rà công ca: ngày 4 tháng N+1. Dữ liệu sẵn sàng ngày 1. Chi lương CTV/Trạm ngày 15.
- Tiền đò phà: dưới 50K TNGS duyệt · dưới 200K Vũ duyệt · trên 200K a Trường duyệt.
- Không cho gửi phiếu / ghi nhận chi khi kỳ chưa qua bước HCNS kiểm và trình EO.
- Kỳ đã khoá thì không sửa được. Muốn điều chỉnh phải mở lại có lý do; số điều chỉnh chuyển sang truy lĩnh / truy thu kỳ sau.
- Công thức chi tiết: xem `TONG_HOP_LOGIC.md`.

## 5. Quy tắc nhập liệu
- Form tiền phải có bằng chứng (ảnh / file) và số tiền > 0.
- Upload trừ tiền / Q3: theo mẫu cố định. Báo lỗi theo từng dòng (mã người không tồn tại, số âm, trùng dòng), không nạp nửa chừng.
- Mọi sửa tay trên số máy tính phải ghi lý do.

## 6. Yêu cầu phi chức năng
- Cloudflare Workers + Hono + D1 + React. Đăng nhập Google. Lấy dữ liệu DVBH / linh kiện qua Service Binding, chụp 1 lần mỗi kỳ.
- Giao diện theo `khung-giao-dien-3t` + `giao-dien-apple`. Bảng kiểu Excel, lọc chọn nhiều. Dùng được trên điện thoại cho KTV / CTV.
- Nhật ký: ai sửa gì, khi nào, số cũ → số mới.
- Kết quả tính lặp lại được: cùng dữ liệu kỳ + cùng phiên bản tham số thì ra đúng cùng một số.
- Xuất Excel đủ cột cho HCNS và kế toán.

## Luồng tự chạy (v0.029)
- Mở kỳ là máy tự làm hết: cập nhật nhân sự → lấy ca DVBH → đánh giá ca → KPI + lương. Không bước nào chờ người.
- Ca máy chưa chắc, km ước lượng, người chưa xác nhận loại: vẫn tính, chỉ đánh dấu để bổ sung sau.
- Người sửa ca, km, khoản, KPI, đò phà, thẻ phạt, tham số, nhân sự → sau 1 phút không ai sửa thêm, máy tính lại. Phần người sửa luôn thắng số của máy.
- 05:00 mỗi ngày kéo lại ca của kỳ chưa chốt bộ phận và hết tháng chưa quá 45 ngày. Số ca giảm quá 10% thì giữ dữ liệu cũ và báo lỗi.
- Lỗi: thử lại sau 2, 4, 8… phút, tối đa 1 giờ; quá 8 lần thì 6 giờ 1 lần. Kỳ đã khoá không bao giờ tính lại.
- Km chưa đo = trung vị các xã cùng huyện đã đo từ cùng điểm xuất phát. Điều hoà: máy ra "Bảo hành tại nhà / Không" hoặc không ra gì thì tính là "Khảo sát".
- Chưa có nguồn tự động: bài test, đào tạo, thẻ phạt, truy thu / truy lĩnh, cọc, Q3.

## Việc chờ theo vai trò (chốt 30/12/2026, đặc tả `thiet-ke/viec-theo-vai-tro.html` bản 2)
- Mở app vào thẳng Việc chờ; menu theo vai trò, nhánh theo việc, có số đang chờ, hạn gần xếp trên. Có mục tổng xếp theo 8 mốc của kỳ.
- Ai cũng xem được số của mọi vai trò, chỉ xử lý việc của mình. Giám sát giới hạn theo khu vực. Ca máy đã chốt không bắt buộc xác nhận.
- Số theo kỳ đang chọn, nhắc khi kỳ khác còn việc. Đào tạo tự nhập bài test và đào tạo (v0.032).
- Xử lý ngay trên trang ca và trên từng dòng danh sách; xong ca thì tự sang ca sau (v0.032).

## Minh bạch từng bước (chốt 30/12/2026, đặc tả `thiet-ke/minh-bach-tung-buoc.html` bản 2)

- Bấm vào mốc hoặc bước ở Tiến độ kỳ thấy diễn giải đầy đủ: bước số mấy, tính từ đâu, ai quyết định, máy hay người, lúc nào, lý do, ai chịu trách nhiệm, hạn, chậm bao lâu (đã làm v0.035).
- Trách nhiệm ghi tên người; chậm đếm theo ngày lịch; máy chốt thay vẫn ghi quá hạn; mọi vai trò nội bộ thấy, CTV / Trạm không thấy.
- Mở 1 ca thấy ngay có được tính lương không (7 kết luận), bước còn tồn (vì sao, ai giữ, hạn, chậm), bước đã xong (do ai, lúc nào, lý do). Ca của kỳ lọc được theo kết luận và bước tồn; ca bị bỏ tìm được kèm lý do, không lưu thông tin khách (đã làm v0.036).
- Chưa làm: giao việc theo người và khu vực, bấm số ra phép tính.
- Q3 (chốt 31/12/2026, làm ở v0.037): bấm vào số Q3 nào cũng ra phép tính bằng số thật, lý do, nguồn; quyền xem như quyền xem số đó.

## Xem như người khác (chốt 02/01/2027, v0.038)

- Quản trị chọn một người (vd một giám sát) hoặc một vai trò, thấy đúng màn hình thực tế của họ; chỉ xem, không ghi; luôn có dải báo đang xem như ai và nút thoát.
