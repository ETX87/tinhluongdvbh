# CLAUDE-full.md — App Tính lương BO Bảo hành (chi tiết kỹ thuật)

## Xem như người khác (v0.038, TDH-060, 02/01/2027, đã lên bản thật)

- Header `X-Xem-Nhu` = `nguoi:<email>` hoặc `vai:<vai trò>:<MB1,MB2>` (encodeURIComponent), lưu ở `sessionStorage` theo tab. `docXemNhu` (`lib/xemNhu.ts`) chỉ nhận khi tài khoản thật là Quản trị; `daDuyet` thay `user` bằng người được xem và trả 403 `DANG_XEM_NHU` cho mọi phương thức khác GET. Header hỏng → 400 `XEM_NHU_SAI`, không lùi về quyền Quản trị.
- Vì vậy **GET không được ghi dữ liệu**. `/auth/me` trả thêm `that` khi đang xem. `api.docThat` = đọc bằng tài khoản thật (danh sách chọn người).

## Giải thích Q3 (v0.037, TDH-072, 31/12/2026, đã lên bản thật)

- `lib/giaiThichQ3.ts` `giaiThichQ3(kq, don, donLoai, canCu, chup?)`: hàm thuần, chỉ diễn `KqNguoi` và `tachDon().buoc` thành chữ, không tính tiền lại. `kiem[]` = các phép cộng đối chiếu, `khop` = mọi phép khớp. Thêm chỉ số Q3 mới thì trả căn cứ từ `tinhQ3`, không viết công thức ở giao diện.
- `KqNguoi` thêm `tk`, `don_vung`, `dong[].he_so`, `moc.lv2` (tuỳ chọn, bản duyệt cũ không có vẫn đọc được). `lyDoNgoai` = vì sao đơn không tính, `trongPhamVi` gọi lại hàm này.
- `GET /q3-giai-thich?ky=` (cả kỳ) · `&nguoi=` (1 người) · `&ban=duyet` (bản lưu lúc duyệt; nguồn dẫn người gửi, người duyệt).

## Kết luận từng ca, ca bị bỏ (v0.036, TDH-060, 31/12/2026, đã lên bản thật)

- `lib/ketLuanCa.ts`: `COT_CO` + `FROM_CO` (SQL lấy cờ của ca) → `buocTon(x)` → `ketLuan(x, chot, soTon)`. Trang ca và bảng dùng chung; `tienDoCa` lấy trạng thái `cho` / `thieu` từ `buocTon`, không viết điều kiện riêng. "Có" = có dòng `luong_ca`, không suy lại công thức.
- `GET /ca-ket-luan?ky=` (gọn, khoảng 1 MB một kỳ): `rows [mã, kết luận, "3.1,3.2"]`, `dem`, `nhan`, `buoc`, `bo`, `nhan_bo`. Không có số tiền.
- `GET /ca-tien-do`: thêm `ket_luan`, `ton[]`, mỗi bước có `so`, `cham`. Ca bị bỏ trả 200 với `bo` + `ket_luan.k = "bo"`; không thấy thì 404 kèm `ky_co`, `ky_bo`.
- `ca_bo_qua` (migration 0024): `keoCaKy` ghi trong cùng giao dịch với `ca_ky`. `luc` = lần đầu bị bỏ vì lý do đó, kéo lại không ghi đè; chỉ ghi dòng có đổi. `khong_con` được giữ tới khi ca quay lại. Migration phải chạy TRƯỚC khi deploy.
- `/tim-nhanh` trả cả ca bị bỏ (`bo: 1`).

## Sổ quy trình, tấm diễn giải (v0.035, TDH-060, 30/12/2026, đã lên bản thật)

- `lib/quyTrinh.ts`: `SO_BUOC` = nội dung gốc 18 bước (chỉ số, nguồn, ai quyết, vai trò, hành động nhật ký `nk`). `quyTrinhKy(db, ky)` suy trạng thái (`xong`, `dang`, `qua`, `chua`), `kieu` (may / nguoi / tep / chua), hạn, chậm. Việc còn lấy từ `demViec` + `DK_CA`. Không trả số tiền.
- Bước máy: đúng hạn xét theo lần chạy xong ĐẦU TIÊN (nhật ký), không theo lần tính lại; `cap_nhat` là lần gần nhất. Với bước máy, phần tử đầu của `nk` phải là hành động của máy.
- `GET /ky/:ky/quy-trinh`, `GET /ky/:ky/quy-trinh/:buoc` (lịch sử; "vì sao" của lần máy chạy = thao tác gần nhất của người từ lần máy chạy trước).
- `hanApDung` (`lib/ky.ts`): hạn mốc Rà ngoại lệ = `ky_luong.han_xac_nhan` khi có; dùng ở `/ky`, Việc chờ, sổ quy trình.
- `api/client.ts`: 200 nhưng thân hỏng → `MAT_KET_NOI`, không trả `{}`.

## v0.034 · Bộ KPI theo kỳ (30/12/2026, đã lên bản thật)
- `boKpi(ky, h)`: kỳ ≥ `bo2_tu_ky` ("202611") dùng bộ 2; `ghiKpiTuCa` ghi `du_lieu.bo = 2`, `kpiLN` rẽ theo cờ này. Mức giao + trọng số ở `hang_so_kpi.bo2`; cách nhận B2B ở `hang_so_kpi_nguon` (`b2b_nhom_yc`, `b2b_doi_tac_dau`, `krf_gom_b2b`).
- `cotLn(bo, h)` trả cột cho màn KPI (GET `/ky/:ky/kpi` có thêm `bo`, `cot_ln`, `bai_test_so_ca`); FE không còn danh sách chỉ tiêu viết sẵn. `chiTieuTay(bo)`: bộ 2 bỏ "Tham gia đào tạo".
- `hangSoKpi` tự thêm hằng số còn thiếu vào phiên bản tham số cũ.
- `tinhLuongKy`: `su_vu_tngs` trống thì lấy `su_vu_1` khi xét thưởng, trừ kỳ `nguon = 'excel'`.

## v0.033 · KPI đối chiếu số DVBH thật, tự loại ca lặp (30/12/2026, chưa deploy)
- `kpiLN`: `bai_test` null / rỗng → bỏ qua; chuỗi "Không có bài test" hoặc 0 → 0 điểm khi ≥ 50 ca.
- `capNhatTrung(db, ky)`: `ca_ky.lap_xu_ly` khớp "khong tinh luong" → `loai_tru`, `loai_tru_goc` = ca trùng, trừ ca có `ds_tay` chứa `ca_trung`. Chạy đầu `chayDeXuat` và trong `tinhLuongKy`; kỳ nạp file không đụng.

## Xử lý tại chỗ, Đào tạo tự nhập (v0.032, TDH-060, 30/12/2026, chưa deploy)

- `components/XuLyCa.tsx`: `duocXuLy(d, bước, quyền)` quyết định bước nào có khung xử lý, `conViec` = còn việc người này làm được (0 thì trang ca sang ca sau). Dùng lại các đường ghi cũ (`/ra-soat/giu|sua|km`, `/ds-ca/ghi`, `/nhan-su/sua`), không có đường ghi riêng. `/ca-tien-do` trả thêm `sua`; `/ra-soat` trả thêm `cho_km`; `/ra-soat/lua-chon` = dịch vụ, sự vụ được chọn.
- Chốt công ca = chốt cả ca (`trang_thai_ra`), nên `ghiRa` bỏ qua ca CTV / Trạm thiếu km hoặc chưa có dịch vụ (trả `bo_qua`, không còn ca nào thì 409 `CA_THIEU_SO`). Ca từ file đã chốt không áp.
- `/ra-soat/km` gỡ lý do thuộc km khỏi `can_ra`; `chayDeXuat` không gắn lại lý do km khi `nguon = 'nguoi'` và có km. Ca điều hoà giữ như máy = `dichVuDieuHoa(...)`.
- Quyền `kpi_nap` (Làm lương, Đào tạo) chỉ cho `/ky/:ky/kpi/nap`; Đào tạo bị giới hạn ở `CUA_DAO_TAO` trong `routes/kpi.ts`, kể cả ghi chú.
- `useSauLuu(ky)` (`lib/viec.tsx`) = câu báo sau khi lưu, theo kỳ có bật tự chạy hay không. Duyệt / bỏ duyệt Q3 nay cũng kích hoạt tính lại (`buocCanChay`).

## Trang ca 8 bước (v0.031, TDH-060, 30/12/2026, chưa deploy)

- `lib/tienDoCa.ts` `tienDoCa(db, ky, id)`: trạng thái từng bước (`may`, `tay`, `cho`, `thieu`, `chua`). "Cần xem" lấy từ `DK_CA` của `lib/viecCho.ts`, không viết điều kiện riêng. Người tính riêng (bang_tra `tinh_rieng`) thì KPI và Tiền là `chua`.
- `GET /ca-tien-do?ky=&id=`: 404 kèm `ky_co` khi ca nằm ở kỳ khác; link gốc `DVBH_API_BASE/?ca=<mã>`.
- Giao diện: `pages/TrangCa.tsx`, `components/MaCa.tsx` (`MaCa` = mã ca bấm được + sao chép, `NutChep` cho mã khác). `BangDemo` phát thứ tự dòng đang hiện qua `DongHien` để nút Ca sau đi đúng thứ tự.

## Việc chờ theo vai trò (v0.030, TDH-060, 30/12/2026, chưa deploy)

- `lib/viecCho.ts`: `VAI`, `NHANH` (vai → nhánh, mốc, hậu quả), `DK_CA` (điều kiện SQL từng nhánh theo ca). Menu đếm bằng `DK_CA`, `/ra-soat?viec=` lọc cũng bằng `DK_CA`. Thêm lý do cần rà mới ở `deXuat` thì ca tự rơi vào `cong_ca`.
- Chỉ mục riêng `idx_dgc_cho`, `idx_dgc_dt_lech` (migration 0023) để đếm mỗi phút không quét cả kỳ; đổi điều kiện thì giữ vế khớp chỉ mục.
- Khu vực: `users.khu_vuc` dạng `,MB1,MB2,`, so với `nhan_su.lk_khu_vuc`. `kvXem` (đọc) và `kvGhi` (ghi) ở `routes/viecCho.ts`; mọi đường ghi theo ca của Giám sát phải gọi `caNgoaiKv`.
- Giao diện: `lib/viec.tsx`, `components/MenuViec.tsx`, `pages/ViecCho.tsx` (`ViecNhanh` = nhánh → màn dùng lại). `/` chuyển sang `/viec`; Tiến độ kỳ ở `/tien-do`.

## Luồng tự chạy (v0.029, TDH-060, 30/12/2026)

- `lib/tuDong.ts`: bảng `tu_dong` 1 dòng / kỳ. Cron mỗi phút chạy đúng 1 bước của 1 kỳ (khoá `dang_tu`, treo quá 10 phút coi như chết). `buocCanChay(duong)` = đường ghi nào phải chạy lại từ bước nào; middleware ở `routes/api.ts` gọi `yeuCauTinhLai` sau khi ghi thành công. Thêm đường ghi mới có ảnh hưởng lương thì PHẢI thêm vào `buocCanChay`.
- Nút bấm và luồng tự chạy dùng chung hàm: `layNhanSu`, `layCaKy` (`lib/layCa.ts`), `chayDeXuat`, `tinhLuongKy`. Nhật ký do máy làm ghi người = "Máy".
- Kéo ca: `duyetCaDvbh` đọc từng trang → bảng tạm `ca_tam` → 1 giao dịch sang `ca_ky` + `danh_gia_ca`. Không giữ cả tháng trong bộ nhớ. DVBH hay trả 500 khi gọi 2 tháng cùng lúc → chỉ chạy tuần tự.
- `tinhLuongKy` chỉ đọc cột `COT_TINH`; công thức cần cột mới thì thêm vào đó.
- Km: `kmTheoHuyen` (`lib/tenXa.ts`) khi cặp điểm chưa đo, cờ `CO_KM_UOC`. Điều hoà: `dichVuDieuHoa`, quy tắc `dh_doi` ở Tham số (`hang_so_de_xuat`), chỉ đổi cột tính lương, giữ nguyên `phan_loai_may`.
- Dữ liệu nền cho bản thật: `python scripts/xuat_nen.py <sqlite đã nạp T10 và đã học> 202610 202611` → `seed/nen_*.sql` (không commit), nạp `nen_1..3` rồi `nen_mo_ky`. Chỉ chạy trên CSDL trống.
- Thử ở máy với cổng thật: `wrangler dev -c wrangler.jsonc` + 2 worker nối tên `dvbh`, `linhkien`, `--test-scheduled`, gọi `/cdn-cgi/handler/scheduled`.

## v0.028 · Giờ chờ linh kiện (28/12/2026, chưa deploy)
- `lib/choLinhKien.ts` `gioCho`, `capNhatChoLk`: POST `/api/partner/v1/truy-vet-ca` qua `LINHKIEN_SERVICE`, 500 ca / lượt, khoá `LINHKIEN_API_KEY`. Gọi trong `/dong-bo-dvbh`, lỗi trả ở `cho_lk.loi`, không làm hỏng việc lấy ca.

## v0.027 · KPI từ DVBH (28/12/2026, chưa deploy)
- Cổng DVBH: `/tinh-luong/ca` thêm `hai_long, lap_ra_soat, lap_tinh_loi, lap_ktv, lap_xu_ly, svip` (thiếu thì coi là chưa có); `/tinh-luong/hen-lich?thang=YYYY-MM` (chưa có cổng thì bỏ qua, lỗi khác thì dừng lấy ca).
- Migration 0021: cột mới ở `ca_ky`, bảng `hen_lich_ky`. `du_lieu.tay` = các chỉ tiêu người đã nạp.
- `lap_xu_ly` có "khong tinh luong" → gợi ý ca trùng mức cao nhất; `svip` của DVBH thay quy tắc tính trong app khi có.

## v0.026 · Danh sách theo ca tự động (28/12/2026, chưa deploy)
- Migration 0020: `danh_gia_ca.ds_tay` (chuỗi ",loai,loai," các loại người đã nhập), bảng `goi_y_ca`, `mo_hinh_ds`.
- `lib/danhSachCa.ts`: `laSvip`, `capNhatSvip` (chạy trong `/de-xuat`, `/tinh-luong`), `timGoiY`, `lapGoiY`, `hocDanhSach` (gọi trong `hocTuKy`; bớt mẫu "không" còn khoảng 4.000).
- GET `/ds-ca/goi-y?ky=`; trả lời qua `/ds-ca/ghi` với giá trị Có / Không, tự đóng gợi ý. `/ds-ca` trả thêm `tu` (Máy tính / Người nhập / File đã chốt).
- Cổng DVBH chưa trả `nhom_kh`, nên thiếu vài ca SVIP được đánh dấu theo nhóm khách.

## v0.025 · Ca chờ xác nhận có hạn (28/12/2026, chưa deploy)
- Migration 0019 `ky_luong.han_xac_nhan` (giờ VN, cuối ngày). `trang_thai_ra`: `giu_may` | `da_sua` | `tu_chot`.
- `lib/choXacNhan.ts`: `datHanNeuChua`, `demCho`, `tuChot`, `giaHan`, `lichTuChot` (cron, chỉ phút chia hết cho 15). `tuChot` còn chạy trong `/tinh-luong`, `/de-xuat`, mốc `chot_bo_phan`.
- POST `/ky/:ky/han-xac-nhan` {han: YYYY-MM-DD, ly_do} quyền `nhap`. Lỗi `HAN_SAI`, `CAN_LY_DO`, `DA_CHOT_BO_PHAN`, `CON_CHO_XAC_NHAN` (409, mốc chốt bộ phận). GET `/ra-soat` trả thêm `cho`.
- Máy học chỉ lấy `giu_may`, `da_sua` hoặc kỳ nạp file.

## v0.024 · Máy học loại dịch vụ (28/12/2026, chưa deploy)
- Migration 0018: `danh_gia_ca.phan_loai_hoc, su_vu_hoc, tin_cay`; bảng `mo_hinh_dv` (JSON khoảng 0,5–0,9 MB / kỳ; giới hạn 1 dòng D1 là 2 MB).
- `lib/hocDichVu.ts`: `dacTrungDv`, `hocDv` (hồi quy logistic nhiều lớp, 60 vòng, kết quả lặp lại được), `boDoanDv`. Học 9.100 ca khoảng 4 giây, 16.800 ca khoảng 8 giây ở máy.
- `hocTuKy(db, ky, ai, ghiNhatKy)` (routes/raSoat.ts): nút "Học mô hình từ kỳ này" và `waitUntil` khi khoá kỳ. `phan_loai_may` vẫn là kết quả quy tắc; "Giữ như máy" lấy `phan_loai_hoc` trước.
- Mẫu học T11: mở kỳ 202611 → `python scripts/nap_ca_thang.py "<file .xlsb>" 202611` → nạp `seed/ca_202611.sql` → Máy đề xuất → Học mô hình từ kỳ này. Kỳ này chỉ làm mẫu, không có KPI / khoản.

## v0.023 · Tra km theo tên chuẩn hoá (28/12/2026, chưa deploy)
- `lib/tenXa.ts`: `chuanTen`, `kmTheoTen(map, "điểm đi - xã, huyện, tỉnh", lệch)`, `diemTheoTen`; bảng tên lập 1 lần cho mỗi Map (WeakMap). Hằng số `km_ten_lech` ở `hang_so_dia_diem`.
- Kế hoạch 7 phần tự động hoá đầu vào: `KE_HOACH_TU_DONG_HOA.md`.

## v0.022 · Chạy thử T11 (28/12/2026, chưa deploy)
- `QuyTacNguon.hinh_thuc_khong_tinh` (bang_tra `nguon_dvbh`); kết quả kéo có `bo_qua_hinh_thuc`. `trangCa` thử 5 lần, nghỉ 1,5 · 3 · 6 · 12 giây.
- Bảng tra tháng mới: tạo phiên bản tham số trước, rồi `python scripts/nap_bang_ca.py "<file .xlsb>" 202611` → `seed/bang_ca_202611.sql` (đọc thẳng .xlsb, khoảng 11 giây; chỉ thêm / đổi, không xoá khoá cũ; không commit).
- File Phí dịch vụ T11 có cùng bố cục cột sheet "0.0" như T10; cột tỷ lệ SVIP là chữ ("16.7%"), phải đổi ra số trước khi dùng.

## v0.021 · KPI tính từ ca (28/12/2026, chưa deploy)
- Migration 0017: `danh_gia_ca.cho_lk_gio`. Nhập ở `routes/dsCa.ts` loại `cho_lk`.
- `lib/kpiNguon.ts`: `tinhDauVaoKpi` (hàm thuần), `gioKpi`, `napBangKpi`, `ghiKpiTuCa(db, ky)` → `ok | tu_file | da_khoa | thieu_bang`; `CHI_TIEU_TAY`. Khoá trong `du_lieu` giữ tên cột cũ, nên nhãn ĐH khác tên khoá (vd `sla_4_ngay` = Đáp ứng 2 giờ; `dung_hen` = tỷ lệ 4 ngày do máy tính).
- `routes/kpi.ts`: GET `/ky/:ky/kpi`; POST `/ky/:ky/kpi/tinh`, `/ky/:ky/kpi/nap` {nguon, dong[{ktv_id, "LN.hai_long": …, ghi_chu}]} (nhận 98%, 98, 0,98). Lỗi `KPI_CHUA_DU` (409, ở mốc `chot_bo_phan`), `KPI_DA_KHOA`, `CHUA_CO_BANG_KPI`.
- `tinh-luong` gọi `ghiKpiTuCa` trước, trả thêm `kpi`.
- Bảng ngưỡng: `python scripts/nap_kpi_bang.py <file chấm công> <kỳ> [mã người không giao doanh thu]` → `seed/kpi_bang_<kỳ>.sql` (có mã người, không commit). Mức riêng theo huyện thêm tay với khoá "huyện, tỉnh".
- Đối chiếu T10: 117/136 trùng tuyệt đối, 135/136 lệch ≤ 1 điểm khi có giờ chờ linh kiện.

## v0.020 · Nhân sự từ app Linh kiện (28/12/2026, chưa deploy)
- Migration 0016: `nhan_su` thêm `lk_vai_tro, lk_email, lk_khu_vuc, lk_dang_lam, lk_luc, cho_xac_nhan`.
- `lib/nhanSu.ts`: `dongBoNhanSu(env)`, `LOAI_NGUOI`, `khacLoai`, `tenGon`. Gọi `GET /api/partner/v1/danh-ba-kho` qua `LINHKIEN_SERVICE`, secret `LINHKIEN_API_KEY`.
- `routes/nhanSu.ts`: GET `/nhan-su` (rows có `lech`, `so_ca`); POST `/nhan-su/dong-bo`, `/nhan-su/sua` {dong[], them?, ly_do} — quyền `nhap`. Lỗi `CHUA_CO_KHOA_LINHKIEN`, `LINHKIEN_TRONG`, `LINHKIEN_THIEU_NGUOI`, `LINHKIEN_HTTP_xxx`.
- `lib/dvbh.ts` `trangCa`: 2.500 dòng / trang, thử lại 3 lần khi 5xx / 429 / mất mạng.
- Bản thật: nạp nhân sự T10 (`seed/t10_nhan_su.sql`) TRƯỚC khi bấm cập nhật, nếu không mọi người đều lấy loại theo Linh kiện.

## v0.019 · Lấy ca DVBH → bảng đánh giá ca (28/12/2026, chưa deploy)
- `lib/keoCa.ts`: `keoCaKy(env, ky, choGiam)`, `nguoiLam`, `laDieuHoa`, `chuanLoi`, `COT_NGUON` (cột ghi đè khi kéo lại), `napQuyTac` (bang_tra `nguon_dvbh`: tien_do_tinh, tai_khoan_chung, gan_ve, doi_loi, doi_loi_co_lk, giam_toi_da). Mã người thật chỉ ở DB và `seed/gan-ktv-dvbh.json`.
- `lib/dvbh.ts`: `keoCaDvbh` kiểm JSON (cổng chưa có thì DVBH trả trang web 200) và đủ `total`; `cauGhiCa` trả câu lệnh để gộp 1 `db.batch`.
- POST `/ky/:ky/dong-bo-dvbh` {cho_giam?, ly_do?}. Lỗi: `SO_CA_GIAM` (409), `KY_NAP_TU_FILE`, `CHUA_CO_THAM_SO`, `DVBH_CHUA_MO_CONG`, `DVBH_THIEU_DONG`, `DVBH_KHONG_CO_CA`, `DVBH_HTTP_xxx`.
- `routes/raSoat.ts`: `/de-xuat` ghi `phan_loai_tngs`, `su_vu_tngs` cho ca điều hoà chưa rà; `/giu`, `/sua` ghi 2 cột này cho mọi ca.
- 1 tháng ~20.000 ca, 5 trang; dựng và ghi ~3 giây ở máy.

## v0.018 · Duyệt Q3, vào bảng lương (26/12/2026, deploy 28/12/2026 cùng v0.018) — phần 5/5
- Migration 0015 `q3_duyet` (khoá ky + tai_khoan; `du_lieu` = bản chụp {nguoi, don, chenh}).
- `lib/duyetQ3.ts`: `xemDuyet(db, ky)` (dòng đề nghị + `vuong` = lý do chưa gửi được), `soDon`, `laNguonQ3`. `chenhKyTruoc` chỉ chạy khi kỳ trước đã có người duyệt trên app.
- `routes/duyetQ3.ts`: GET `/q3-duyet?ky=`; POST `/gui` (`nhap`), `/duyet` + `/tra-lai` (`q3_duyet` = Duyet, Admin), `/bo` (Admin). Khoản ghi bằng INSERT … SELECT có điều kiện `cho_duyet` trong cùng batch với đổi trạng thái → bấm 2 lần không nhân đôi.
- `q3TuDong` (lib/chinhSachQ3.ts) tắt nhập tay khoản `q3`. Bản thật chưa nạp chính sách thì vẫn nhập tay như cũ.
- FE `components/DuyetQ3.tsx`; `LuongMoc` thêm `anNhan`. Cổng: `cong.ts` trả `q3`.
- Thử: chép `.wrangler/state` ra `.tmp/` trước, trả lại sau (luồng ghi vào `khoan_ky`).

## v0.017 · Cờ cảnh báo Q3 (26/12/2026, deploy 28/12/2026 cùng v0.018) — phần 4/5
- Migration 0014 `q3_co_xu_ly` (khoá ky + loai + khoa; `van_tay` = số liệu lúc xử lý).
- `lib/coQ3.ts` (hàm thuần): `apXuLy` (sửa tiền / bỏ đơn) → `tinhQ3` → `taoCo`. `CACH_CO` = cách xử lý hợp lệ từng loại. `thieu_gia`, `tk_la` không có dòng xử lý: đóng bằng `/gia-q3/sua`, `/q3-chinh-sach/nguoi`.
- `routes/q3Don.ts`: `tinhKyQ3(db, ky)` = toàn bộ Q3 + cờ của 1 kỳ, phần 5 dùng để chụp bản duyệt. POST `/q3-co/xu-ly` {ky, muc[{loai, khoa, cach, van_tay}], ly_do}, `/q3-co/mo-lai` — quyền `nhap`. Vân tay khác hiện tại → 409 `CO_DA_DOI`.
- Mỗi đơn trả thêm `tong_lada`, `bo`; "Xem trước ảnh hưởng" cũng áp các quyết định này.
- FE: `components/CoQ3.tsx` (`TamCo`); tab `?tab=co`.

## v0.016 · Tính Q3 tạm + xem trước ảnh hưởng (25/12/2026, deploy 28/12/2026 cùng v0.018) — phần 3/5
- `lib/tinhQ3.ts` (hàm thuần): `tachDon`, `trongPhamVi`, `tinhQ3(don, chinhSach, nguoi, bangGia)` → `KqNguoi[]` (giai_doan, moc, thu_viec, con_thieu). Từ 31/12/2026 `thu_viec` là tổng phần thử việc đã nằm trong `giai_doan` (cờ `giai_doan[].thu_viec`), không cộng thêm. Không lưu bảng; phần 5 chụp bản duyệt.
- GET `/q3-don` trả thêm `nguoi`, `ky_chinh_sach`, `ky_gia`; mỗi đơn có `tinh_cho`, `tach`, `thieu_gia` (~1,4 MB / kỳ, ~0,3 giây).
- POST `/q3-chinh-sach/xem-truoc` {ky, du_lieu, ky_thu?} — quyền `nhap`, không ghi. Lỗi `CHUA_CO_DON_Q3`, `CHUA_CO_BANG_GIA_Q3`.
- `maCa` (lib/lada.ts): SC… rồi mới tới mã cũ (`1` + 6 số, `T` + 5 số). `maCaDon` (31/12/2026): cột "ID Truy xuất" trước, rồi "Admin Ghi chú"; "ID Truy xuất" là cột có thì đọc, thiếu không báo `LADA_DOI_COT`.
- FE: `components/NguoiQ3.tsx`; màn Q3 dùng `?tab=nguoi|don&nguoi=`. `theme.css`: tab trên thanh trên không bị ép mất chỗ.
- Mốc kiểm khi sửa cách tính: script và số thật ở `.tmp/` + `seed/PHAN_TICH_Q3.md` (không commit).

## v0.015 · Kéo đơn Q3 từ Lada (25/12/2026, deploy 28/12/2026 cùng v0.018) — phần 2/5 của BRD `thiet-ke/tinh-q3-tu-lada.html`
- Migration 0013: `q3_don` (khoá ky + id_lada, `san_pham` JSON [{ma, ten, sl, duoi}], `con`) · `q3_lan_keo` (dang_chay|ok|loi|cho_xac_nhan).
- `lib/lada.ts`: POST `/api/v1/export-excel-order-hidden-phone` (biến `CENTER3T_API_BASE`, secret `CENTER3T_API_TOKEN`), lát 4 ngày hẹn, thử lại 3 lần khi 429 / 5xx / mất mạng; tự giải nén xlsx (không thêm thư viện). Thiếu cột → `LADA_DOI_COT`.
- `lib/keoQ3.ts`: `keoQ3` (1 `db.batch` duy nhất), `lichKeoQ3` (gọi từ cron mỗi phút). Lượt `dang_chay` quá 10 phút coi như chết.
- `routes/q3Don.ts`: GET `/q3-don?ky=`; POST `/q3-don/keo` {ky, cho_giam?, ly_do?} — quyền `nhap`. `donQ3` dùng lại cho phần 3.
- Đo: 6.666 đơn thô ≈ 0,8 giây CPU, ~2 giây / kỳ. Mã sản phẩm luôn có chữ số ("Phí trả góp:1" → ma null).
- Bản thật cần khoá đọc Lada RIÊNG (không dùng chung khoá app Khiếu nại); chưa có khoá thì màn báo rõ, các phần khác vẫn chạy.

## v0.014 · Chính sách Q3 theo kỳ (25/12/2026, deploy 28/12/2026 cùng v0.018) — phần 1/5 của BRD `thiet-ke/tinh-q3-tu-lada.html`
- Migration 0012: `q3_chinh_sach` (ky, du_lieu JSON `ChinhSachQ3`) · `q3_nguoi` (ky, tai_khoan, tinh_cho, hang, che_do chinh_thuc|thu_viec|ho_tro|loai).
- `lib/chinhSachQ3.ts`: `kiemChinhSach` (danh sách lỗi), `gonChinhSach`, `napChinhSach` (lùi kỳ + danh sách người), `kyKhoaDungChinhSach`, `TINH_Q3`. KHÔNG đặt giá trị mặc định trong mã: kho công khai.
- `routes/chinhSachQ3.ts`: GET `/q3-chinh-sach`; POST `/ghi`, `/sao`, `/nguoi`, `/nguoi-xoa` — quyền `nhap`.
- FE `ChinhSachQ3.tsx`: form tiền = đồng, tỷ lệ = %; ô sai gửi null để máy chủ báo đúng chỗ. File nhập `.json` {du_lieu, nguoi} — bộ thật ở `seed/chinh-sach-q3-202611.json`.
- Cổng 8787 bận (phiên khác) thì chạy cấu hình `worker-8790` trong `.claude/launch.json` (Worker phục vụ luôn `frontend/dist`).

## v0.013 · Bảng giá Q3 theo kỳ (25/12/2026, đã deploy)
- Migration 0011: `gia_q3_ky` (ky, cot_gia dong_hanh|niem_yet) · `gia_q3` (PK ky, ma; loai thuong|mang_ro|korihome|goi_dv|phi_dv; gia_ny, gia_dh).
- `lib/giaQ3.ts`: `loaiTheoTen` (đầu mã 201201 = màng RO; tên "Lõi lọc RO…" cũng là màng), `kyGiaQ3` (lùi về kỳ trước), `kyKhoaDungGia`, `giaDung`, `napGiaQ3` (dùng cho phần tính Q3 sau này).
- `routes/giaQ3.ts`: GET `/gia-q3`; POST `/gia-q3/nhap` (`xem_truoc`), `/sua`, `/sao`, `/cai-dat` — quyền `nhap`. Ghi 500 dòng / câu qua `json_each`.
- FE `lib/docGiaQ3.ts` quét mọi sheet: mẫu app · "Mã vật tư/mã catalog" + "Giá NY" · "Mã SP" + "Giá Đề Xuất" (chỉ gói / phí dịch vụ). Cột nút Excel trên màn = cột file mẫu.
- File giá, đơn Lada, phân tích Q3 nằm ở `seed/` (không commit).

## v0.012 · Màn theo vai trò M1–M5 (18/12/2026) — chi tiết `KE_HOACH_MAN_HINH_VAI_TRO.md`
- Migration 0010: `chi_tra` (PK ky, ktv_id) · `phan_hoi` (giai_doan tam_tinh|phieu_luong, loai dong_y|khieu_nai|hoa_don|giai_trinh, trang_thai moi|dang_xu_ly|chap_nhan|tu_choi|xong)
  · `the_phat` (trang_thai ghi_nhan|da_giai_trinh|chot|huy, chot_tien).
- Khoá kỳ: middleware trong `routes/api.ts` (`KHOA_NGOAI_LE` = /chi-tra/, /phan-hoi/, /ky/:ky/moc/) đọc ky từ đường dẫn hoặc thân JSON (Hono giữ bản đọc). `lib/ky.ts` `kyKhoa`.
- Quyền mới (`session.ts` + FE `quyen.tsx`): `chi` (Lam luong, HCNS) `/chi-tra/` · `phan_hoi` (Lam luong) `/phan-hoi/` · `the_phat` (KSNB) `/the-phat/`. Vai trò thứ 9: `KSNB`.
- `routes/thamSoSua.ts` `BANG_SUA` (bảng được sửa), `cungKieu` (kiểm kiểu), `pbKhoa`; POST `/tham-so/sua`, `/tham-so/ma-dich-vu/sua`, `/tham-so/phien-ban`, `/ky/:ky/tham-so`.
- Cổng: `lib/congMa.ts` (`taoMaCong`/`docMaCong`, HMAC khoá `cong:v1:` + SESSION_SECRET, 60 ngày); `routes/cong.ts` gắn `/api/cong` TRƯỚC `/api` ở `index.ts`;
  FE `App.tsx` tách `/p/<mã>` ra trước luồng đăng nhập → `pages/Cong.tsx`. Mail: `nguoiNhan(env, …)` gắn `link` (`FRONTEND_URL` + `/p/…`, nút chỉ hiện khi https).
- Đổi `SESSION_SECRET` ⇒ mọi link cổng cũ hết hiệu lực (gửi lại mail / lấy link mới ở màn Phản hồi).
- `routes/thePhat.ts` chốt → `khoan_ky` loại `phat_the` nguồn `the_phat:<id>`; `routes/khoan.ts` chặn xoá nguồn này và đổi `nguon` nhập tay có tiền tố `the_phat:`.
- `lib/bangKe.ts` `bangKeLN(db, ky, ktv?)`.

## v0.011 · Tạm tính trạm + bảng kê + quyền mốc (18/12/2026)
- Migration 0009: `tam_tinh_ky` (PK ky, ktv_id, loai LN|DH; 5 số + thue_suat, nguon app|excel) · `chenh_ky` (chênh N−1 nhập từ file khi kỳ N−1 không có trong app).
- `lib/tamTinh.ts`: `tuKetQua` (LN: tong_truoc_thue / vat / sau_thue / tong_giam_tru / thuc_linh · ĐH: dh_truoc_thue / dh_vat / dh_sau_thue / dh_phi_dv / dh_thuc_linh),
  `tinhChenh` (VAT chênh = K × thuế suất), `deNghi` (cộng từng cột), `bangTamTinh(db, ky)`, `lenhChotTamTinh` (gọi trong `/mail/len-lich` loại tam_tinh_tram).
  Kỳ N−1 có ít nhất 1 dòng tam_tinh_ky ⇒ trạm có lương N−1 mà thiếu dòng chốt được tính tạm tính = 0.
- `lib/bangKe.ts` `bangKeLN` (join luong_ca.giai_thich.dai_km + danh_gia_ca.phan_loai / su_vu_1); `mauMail.ts` `bangKeHtml`; `routes/mail.ts` `nguoiNhan` gắn `bk` + `tt`.
- Quyền mốc: `lib/ky.ts` `MOC[].vai_tro` + `duocDanhMoc`; `session.ts` `CAN_MOC` → quyền "moc"; FE `TienDoKy` `duocMoc`.
- `auth.ts` `/dev-login?vai_tro=` → tài khoản `thu-<vai trò>@local.test` (chỉ khi LOCAL_DEV_BYPASS_AUTH). Ma trận thử: `.tmp/thu_quyen.sh` (không commit).
- Seed: `python scripts/nap_tam_tinh.py` → `seed/t10_tam_tinh.sql` + `seed/202610_tam_tinh_doi_chieu.json` (cột U..Y + số thực trả).

## v0.009 · Gửi mail Gmail API (18/12/2026)
- Bảng `gmail_oauth` (id = 1, email, refresh_token_enc qua `lib/secretBox.ts` — AES-GCM, khoá từ `SESSION_SECRET` + tiền tố `secretBox:v1:`) · `mail_hang_doi`
  (dot, ky, loai tam_tinh_tram | phieu_luong | thu, den, tieu_de, html chốt lúc lên lịch, hen_gio giờ VN, trang_thai cho | da_gui | loi | huy, so_lan, loi, gmail_id, che_do).
- OAuth: scope `gmail.send openid email`; redirect `${origin}/api/gmail/callback` (phải thêm vào OAuth Client dùng chung); state cookie 10 phút; dùng chung `GOOGLE_CLIENT_ID/SECRET`.
- `lib/gmail.ts`: `dungThu` (RFC 2047 cho From / Subject, thân base64 76 ký tự, loại `\r\n<>,;` khỏi To), `xuLyHangDoi(env, lo)`
  (`GIOI_HAN_NGAY` 400, `SO_LAN_TOI_DA` 3; lỗi token = đánh dấu lỗi cả lô, không tăng số lần; `invalid_grant` → `GMAIL_HET_QUYEN`).
- Gửi ngay: `/mail/len-lich` gọi `executionCtx.waitUntil(xuLyHangDoi)`; còn lại cron `* * * * *` (`index.ts` `scheduled`). Test local: `curl localhost:8787/cdn-cgi/handler/scheduled`.
- Mốc chặn: `MOC_CAN` trong `routes/mail.ts` (tạm tính ← `may_tinh`, phiếu lương ← `trinh_eo`). Người nhận = `luong_nguoi` (tạm tính chỉ "3. Trạm") + `nhan_su.email`.
- Địa chỉ app chốt 18/12/2026: `https://tinhluongdvbh.dichvu3t.workers.dev` (Worker `tinhluongdvbh`, D1 `tinhluongdvbh-db`). Redirect URI Google: `/api/auth/callback` (biến `GOOGLE_REDIRECT_URI`) + `/api/gmail/callback` (lấy theo origin yêu cầu). Local dùng dev-login, không cần redirect localhost.
- Quyết định 18/12/2026: gửi từ **hộp thư lương riêng** (chủ hệ thống tạo; chưa có địa chỉ). Hộp thư gửi = tài khoản bấm Cho phép ở `/gmail/ket-noi`, độc lập với dự án Cloud.
- Màn `pages/HopThu.tsx` (+ `TamLenLich` dùng ở `BangLuong.tsx`); xem mail bằng iframe `sandbox` (src `/api/mail/:id/xem` hoặc srcDoc).

## v0.008 · Danh sách theo ca (18/12/2026)
- `routes/dsCa.ts` `LOAI_CA`: khoá loại → {ten, cot[] (truong danh_gia_ca), kieu co|so|chu, gia_co, quyen[], theo_ktv}.
  `ca_trung` ghi cả `loai_tru` + `loai_tru_goc` (thưởng dùng cờ gốc). `ty_le_svip` theo KTV → ghi mọi ca của KTV trong kỳ.
- Giá trị số: "150.000" / "0,75" được hiểu đúng; số âm bị chặn; tỷ lệ SVIP 0–1. Kiểu "co": "Không" / "0" / trống = bỏ (null).
- Quyền middleware `CAN_DS_CA` → `ds_ca` (Làm lương, Rà công ca, B2B + Admin); route kiểm theo `LOAI_CA[].quyen`. Khoá khi `ky_moc.chi_khoa` đã xong.
- Màn `pages/DsCa.tsx` (khoá dòng = `loai|ma`).

## v0.007 · Thưởng ca + mang về (18/12/2026)
| Cột "0.0" | Trong app |
|---|---|
| CA giờ xử lý (V, X, BY/BZ 19h → 8h hôm sau, − ET − EV) | `gioXuLy` · đầu vào `tiep_nhan`, `hoan_thanh`, `gio_tru` |
| CI tỷ lệ ĐMX ≤ 24h theo KTV · CE điều kiện thưởng | trong `tinhThuong` · `loai_tru_goc`, `loai_nguoi`, `dhkk`, `nhom_yeu_cau`, `vung`, `loai_yeu_cau`, `xep_hang`, `dinh_muc` |
| CJ nạp gas nhanh · DD hệ số (Hệ số B2B O) · CQ VIP | `su_vu_tngs`, `ma_dv` (cuối), `km`, `phong_ban`, `thu_viec_xong` (từ `km_rieng_ktv.tu_ngay`) |
| CF thưởng (INDEX/MATCH "Giờ thưởng", MATCH −1 trên ngưỡng giảm dần) | `tinhThuong` · `bang_tra gio_thuong` (`__nguong__` + hàng theo nhãn chữ thường) |
| CH mang về | `mangVe` (nhóm lỗi từ `loi_lk.nhom_loi`, `ve_karofi`) — gọi trong `/ky/:ky/de-xuat` |
- `capNhat()` (routes/raSoat.ts): mỗi dòng `UPDATE … WHERE ky = ? AND id = ?`, `db.batch` 500 câu. Đo: 17.756 dòng 5,4 giây local.

## v0.006 · Tiền đò phà (17/12/2026)
- Bảng `do_pha` (migration 0006): ky, ca_id, ktv_id, nhom LN/DH (theo `danh_gia_ca.dhkk`), so_tien, mo_ta, bang_chung (link), muc 1/2/3, trang_thai cho_duyet/da_duyet/tu_choi.
- `routes/doPha.ts`: `mucCua(so, h)`, `duocDuyet(vaiTro, email, muc, h)`; hằng số `hang_so_do_pha` lưu trong `bang_tra` (tự ghi mặc định lần đầu).
- `routes/luong.ts` đọc `do_pha` đã duyệt → `tinhNguoi(..., doPha)`: lọc nước cộng vào `q2` + `di_chuyen_sau_kpi`, ĐH cộng vào `dh_di_chuyen`; cột `do_pha`, `dh_do_pha` trong ket_qua.
- Đò phà nằm trong Q2 → chịu TNCN / VAT: chủ hệ thống xác nhận 17/12/2026 "Giữ chịu thuế".
- Quyền middleware `CAN_DO_PHA` → `do_pha` (Lam luong, Ra cong ca, Duyet + Admin); kiểm chi tiết theo mức trong route.

## v0.005 · Đợt S2 tiếp (17/12/2026) — km / ĐMX / vùng / khu vực / mã DV + khoản theo người

| Cột "0.0" (file Phí DV) | Bảng nguồn | `bang_tra` | Hàm |
|---|---|---|---|
| BX vùng / BM khu vực | `Nguồn PB, ĐC, TG` Z → AC / AB | `khu_vuc_huyen` {khu_vuc, vung} | `deXuatThem` |
| BH → BN ĐMX / thay lõi | (hằng số) | `hang_so_dia_diem` | `deXuatThem` |
| BJ điểm riêng | `7 tỉnh MN` C→D · `TÍNH KM RIÊNG` A→{C,D,F}, B→D | `mn7_diem`, `km_rieng_ktv`, `km_rieng_kv` | `deXuatThem` |
| BI điểm đi | `TÍNH NƠI ĐI` A / B / C → F | `noi_di_xa`, `noi_di_huyen`, `noi_di_fix` | `deXuatThem` |
| BL km | `Đo KM` C → D | `do_km` (khoá "điểm đi - xã, huyện, tỉnh", chữ thường) | `deXuatThem` |
| DQ/DO/DN/DP → DS mã DV | `Phân Mã` Q → {H, I}; L → M | `phan_ma_sp`, `phan_ma_ghep` | `maDichVu` (gọi trong tinh-luong) |

- `danh_gia_ca` thêm `xa`, `nhom_yeu_cau`, `diem_di`, `km_may`, `dmx_may`, `vung_may`, `khu_vuc_may` (migration 0005). Kết quả cuối (`km`, `dmx_thay_loi`, `vung`, `khu_vuc`) chỉ đè khi `nguon='may'` và chưa rà.
- POST `/ra-soat/km` {ky, ids, km, ly_do?}: ghi km (nguon `nguoi`) + `INSERT OR REPLACE bang_tra do_km` cho cặp điểm.
- `routes/khoan.ts`: GET `/khoan?ky=` (rows, ten_khoan, loai_duoc_nhap theo vai trò, khoa) · POST `/khoan/them` {ky, nguon, dong[]} · POST `/khoan/xoa` {ky, ids, ly_do}.
  Lỗi `DU_LIEU_LOI` trả `loi[{dong, loi}]` (dòng = thứ tự dòng dữ liệu). Khoá = `ky_moc.chi_khoa` đã xong.
- Màn `pages/Khoan.tsx` dùng `docFile` / `taiMau` (`lib/docExcel.ts`).

## v0.004 · Đợt S2 (17/12/2026) — máy đề xuất + rà ngoại lệ

| Nguồn (file Phí DV T10 `0.0 (TỔNG)...10.2026 - 2 chốt CTV.xlsb`) | Trong app |
|---|---|
| `0.0`!BR / BS (dịch vụ / sự vụ từ hệ thống) | `lib/deXuat.ts` `deXuat()` |
| `Nhóm, Công ca,ĐM` X:AB (lỗi LK → nhóm lỗi, dịch vụ, sự vụ, vận chuyển) | `bang_tra` bang=`loi_lk` (khoá = chữ thường) |
| `0.0`!BT/BU ← `10. GS rà soát` (TNGS) → BV/BW cuối | `danh_gia_ca.phan_loai / su_vu_1` (nguon `nguoi`, trang_thai_ra) |

- `danh_gia_ca` thêm: đầu vào CRM (`luu_y_lk`, `cach_xu_ly`, `hinh_thuc_bh`, `ly_do_qua_han`, `dt_sp`, `dt_lk`, `ve_karofi`),
  kết quả máy (`phan_loai_may`, `su_vu_may`), `diem_rui_ro`, `can_ra`, `trang_thai_ra` (giu_may | da_sua), `ra_boi`, `ra_luc`.
- POST `/ky/:ky/de-xuat`: ghi kết quả máy cho mọi ca. Chỉ đè kết quả cuối khi `nguon='may'` và chưa rà, nên kỳ nạp từ file chốt giữ nguyên.
  Tính điểm rủi ro theo mô hình mới nhất < kỳ (không có thì dùng mô hình = kỳ, cờ `mo_hinh_trong_ky`). Chọn `can_ra` theo `hang_so_de_xuat`
  (`ra_ty_le` 0,33 · `ra_km_nguong` 100 · `ra_su_vu`). Cập nhật hàng loạt: UPDATE … `(SELECT json_extract … FROM json_each(?1) WHERE id = …)`, lô 200.
- POST `/ky/:ky/hoc-mo-hinh` → `mo_hinh_ra` (phien_ban = kỳ; dòng `__tong__` = đếm nhãn). T10: 9.107 ca, 1.075 đổi, 30.312 đặc trưng.
- GET `/ra-soat?ky=&tat_ca=1` · POST `/ra-soat/giu` {ky, ids} · POST `/ra-soat/sua` {ky, ids, phan_loai, su_vu_1, ly_do bắt buộc} — quyền `ra_soat`.
- POST `/ky/:ky/khoa-kpi` · GET `/ky/:ky/kpi-dau-vao`.
- Tokenizer điểm rủi ro: `/[\p{L}\p{M}\p{N}_]+/gu` (giống `\w+` Python) + cặp từ.
- Bẫy test: khung trình duyệt ẩn thì rAF và CSS transition đứng → tấm trượt nằm ngoài màn hình (không phải lỗi app).

## v0.003 · Đợt S1 tiếp (17/12/2026) — lương điều hoà + KPI tự tính

| Sheet | Vai trò | Trong app |
|---|---|---|
| `10.Data ĐH` (73 ca) | Từng ca ĐH, cột AK..BM. Thứ tự dòng = giờ hoàn thành giảm dần (quan trọng cho đếm nhóm BQ) | `tinhCaDH()` |
| `10.Lương ĐH` | Theo người, 1 bộ công thức (CTV / Trạm qua cột A) | phần `dh_*` của `tinhNguoi()` |
| `Di chuyển ĐH` F:G, AR→AX | Dải km ĐH; sản phẩm → loại máy | `bang_tra` dh_di_chuyen, dh_loai_may |
| `Hệ số B2B` A→M | Ghép "loại máy + dịch vụ + sự vụ" (chữ thường) → công ca | `bang_tra` cong_ca_ghep |
| `CS Thưởng điều hòa` J2:K4 / J7:K10 | Thưởng theo giờ sửa: thành phố / tỉnh | dh_thuong_tp / dh_thuong_tinh |
| `10.Gas Thủ công`, `Không thưởng ĐH thủ công` | Nhập tay theo ca | `danh_gia_ca.tien_gas`, `khong_thuong` |
| `10.Truy thu ĐH` | Truy lĩnh / truy thu ĐH | `khoan_ky` dh_truy_linh / dh_truy_thu |
| `10. KPI LN` / `10. KPI ĐH` (file lương) | Đầu vào KPI đã dùng để trả (cùng bố cục cột với file chấm công) | `kpi_dau_vao` → `lib/kpi.ts` |

- Ngưỡng thuế chéo: LN `S` xét `Q + Lương ĐH!O` (≥); ĐH `Q` xét `O + Lương LN!Q` (>, không ROUND). Không vòng lặp vì cả hai dùng số trước thuế.
- KPI: người có `kpi_dau_vao` → tính; không có → `kpi_ky` (KPI tổng nhập). KPI ĐH thiếu đầu vào: < 10 ca ĐH → 100%.
- `luong_nguoi.ket_qua.kpi_chi_tieu` = % đạt từng chỉ tiêu (hiện thẻ KPI trên màn).
- Đối chiếu trên app: 8.832 ca + 142 người = 0đ.

## v0.002 · Đợt S1 (17/12/2026) — lõi tính lương CTV / Trạm lọc nước

### Nguồn công thức
File `2026.10 - C. Bảng lương, KPI cho CTV Trạm - LN, ĐH - 2CTV - (chốt).xlsb` (52 sheet). `scripts/chuyen_xlsb.ps1` dùng Excel COM để lưu ra .xlsx (mở chỉ đọc, không tính lại).
| Sheet | Vai trò | Trong app |
|---|---|---|
| `0.0` (17.756 ca × 175 cột) | Tầng A: đánh giá ca (BV dịch vụ cuối = hệ thống BR + TNGS sửa BT, BW sự vụ, BL km, BN ĐMX, DS mã DV, CF thưởng, BG phí DV, BP loại trừ, DG loại người) | `danh_gia_ca` |
| `10.Data LN` (8.759 ca) | Tầng B từng ca, cột AQ..CN | `tinhCa()` |
| `Sort` | Ca "duy nhất" ĐMX / nhiều máy (FILTER + SORTBY + COUNTIFS) | trong `tinhCa()` |
| `10.Lương LN` | Theo người, 2 bộ công thức: CTV (dòng 9–129) / Trạm (35 dòng) + 1 trạm tính riêng (`10.Thu Ngọc-XT`) | `tinhNguoi()` |
| `Tính thưởng` | Thưởng hoàn thành sớm = SUMIFS `0.0`!CF theo độ ưu tiên | `tinhNguoi()` |
| `ĐG di chuyển,Q1` / `Hệ số B2B` / `7 tỉnh miền núi` | Dải km, VAT trạm, công ca theo phân loại / mã, tỉnh miền núi | `bang_tra` |
| `10. KPI LN` cột AP | KPI tổng | `kpi_ky` |

### Bảng mới (`migrations/0002_tinh_luong_ctv_tram.sql`)
`danh_gia_ca` (tầng A, có `nguon` excel/may/nguoi + `ly_do`) · `kpi_ky` · `khoan_ky` (loại: `KHOAN` trong tinhLuong.ts) ·
`bang_tra` (ky_hieu_luc, bang ∈ di_chuyen | cong_ca_phan_loai | cong_ca_ma | mien_nui | vat_tram | tinh_rieng | hang_so) ·
`luong_ca`, `luong_nguoi` (kết quả, ghi đè mỗi lần tính) · `chot_nguoi`, `chot_ca` (số đã chốt để đối chiếu).
`hang_so` chưa có trong phiên bản → lần tính đầu tự ghi `HANG_SO_MAC_DINH` vào `bang_tra` (có nhật ký).

### API (`backend/src/routes/luong.ts`)
POST `/ky/:ky/tinh-luong` (quyền nhập; đánh dấu mốc `may_tinh`) · GET `/luong?ky=` (+ cờ lệch từng cột so với chốt) · GET `/luong/:ktv?ky=` (ca + khoản + chốt) ·
GET `/doi-chieu?ky=` (tổng theo cột, người lệch, ca lệch / thiếu / thừa). Dung sai so sánh 0,5đ.

### Quy tắc dễ sai (đã gặp khi đối chiếu)
- So sánh chuỗi không phân biệt hoa thường (Excel `=`): "XLSC quầy kệ" = "XLSC Quầy kệ".
- `ROUND` Excel: `rnd()` = 15 chữ số có nghĩa + làm tròn xa 0 (Python `round` là banker's — sai 1đ).
- Trạm: `U = Q + T` (VAT), không TNCN; `AF = SUM(X:AE)` — **không** gồm W (phạt thẻ).
- Cột P "Bỏ" vẫn bị trừ trong Q → khoản `tru_truoc_thue`.
- Tập ca theo số đã trả: 3 ca `0.0` ghi loại trừ nhưng có trong Data LN → script nạp bỏ cờ loại trừ, ghi `ly_do`.
- 2 người (2 người) chỉ có ca ĐH: dòng chốt LN toàn 0 — đối chiếu coi "không có dòng" = 0.

### Màn hình
Kỳ lương › **Bảng lương CTV / Trạm** (`pages/BangLuong.tsx`, tấm chi tiết 3 thẻ Thu nhập / Thuế / Giảm trừ → Thực lĩnh + khoản + từng ca) · **Đối chiếu số chốt**.
Tiến độ kỳ: mốc 2 → nút "Tính lương".


## v0.001 · Đợt S0 (17/12/2026) — khung app

### Nguồn gốc mã
Chép khung từ app `muadoanhthudvbh` (repo `ETX87/muadoanhthudvbh`, v0.005): đăng nhập Google + JWT cookie, middleware `daDuyet`,
bộ kit giao diện `frontend/src/gd/*`, `components/*`, `AppShell`. Bỏ toàn bộ trang nghiệp vụ mua linh kiện.
Đổi: cookie `tinhluong_session` / `tinhluong_oauth_state`, 8 vai trò, menu 3 nhóm, màu chàm, logo "₫" (`frontend/public/icon-*.png`).
Kit sửa thêm: `LuongMoc` nhận `nhanLoi` (thay chữ "N lỗi", vd "Quá hạn 45 ngày") — `frontend/src/gd/Khoi.tsx`.

### Bảng D1 (`migrations/0001_init.sql`)
| Bảng | Nội dung |
|---|---|
| `users`, `login_log`, `nhat_ky` | Tài khoản / đăng nhập / nhật ký thao tác (truoc → sau, lý do) |
| `ky_luong`, `ky_moc` | Kỳ 'YYYYMM' (tháng ca hoàn thành) + phiên bản tham số dùng; mốc đã xong (lúc, người, ghi chú) |
| `nhan_su` | Danh bạ KTV / CTV / Trạm (sheet DS KTV). Không lưu ngày sinh / SĐT / CCCD |
| `tham_so_phien_ban` | Phiên bản tham số theo kỳ hiệu lực |
| `ma_dich_vu` | Bảng mã gốc: mã → thiết bị / dịch vụ / sự vụ + `don_gia` JSON (25 khoá, `lib/thamSo.ts`) |
| `ma_tieu_chuan` | Tên gốc SP + Dịch vụ + Nhóm sự vụ cấp 1 → mã DV, hệ số thưởng, công ca CTV |
| `ca_ky` | Bản chụp ca của kỳ (nguồn `dvbh` hoặc `excel`); `phan_loai_cong_ca` = cột file tay để đối chứng |
| `dong_bo_log` | Lịch sử lấy dữ liệu |

### API (`backend/src/routes/api.ts`, mọi route cần đăng nhập + đã duyệt)
GET `/ky` (kỳ + 8 mốc + hạn + quá hạn + số ca) · POST `/ky` (mở kỳ, tự chọn phiên bản tham số mới nhất ≤ kỳ) ·
POST `/ky/:ky/moc/:moc` {xong, ghi_chu} · POST `/ky/:ky/dong-bo-dvbh` · GET `/ca?ky=` · GET `/tham-so`, `/tham-so/ma-dich-vu?ky=`, `/tham-so/ma-tieu-chuan?ky=` ·
GET `/nhan-su` · GET `/nguon-du-lieu` · GET `/nhat-ky?ky=` · GET `/tim-nhanh?q=` (Nhân sự / Ca / Mã DV, LIKE ESCAPE '!') · `/tai-khoan` (Admin).
Quyền: GET = xem; POST/PUT = `nhap` (Admin, Làm lương); `/tai-khoan` = Admin.

### Cổng DVBH đề xuất (phía DVBH chưa làm)
`GET /api/partner/tinh-luong/ca?tu&den&page&pageSize` header `X-API-Key` (khoá `TINH_LUONG_API_KEY` bên DVBH = `DVBH_TINH_LUONG_API_KEY` bên app lương),
mount trước router `/api/partner` như `routes/muaLk.ts`. Trả cột gốc `case_dvbh` (danh sách trong `lib/dvbh.ts` `CaDvbh`) + `nhom_ca` + `xuat_hoa_don`;
khác cổng mua-lk: **trả cả ca đã lưu trữ** (archived) vì kỳ lương cần ca tháng trước. Gọi qua Service Binding `DVBH_SERVICE`.

### Dữ liệu đối chứng T10 (`scripts/nap_t10.py`)
- Tham số: 491 mã (bảng mã gốc 2026.07.10), 2.779 dòng mã tiêu chuẩn → phiên bản `202610`.
- Nhân sự: 851 dòng sheet DS KTV.
- Ca: 17.746 ca sheet "Dữ liệu SLA" (file Chấm công T10 – 1CTV), tất cả hoàn thành 10/2026; 205 người có ca; 4 ca không khớp danh bạ.
- `phan_loai_cong_ca` chỉ có ở ~3.900 ca (Bảo hành tại nhà 2.046 · Khảo sát 1.529 · Lắp đặt 305 …) → S1 cần lấy phân loại công ca từ bảng lương chốt.

### Màn hình
Kỳ lương › Tiến độ kỳ (luồng 8 mốc + ▾ Xem chi tiết + KPI + bảng các kỳ; thanh việc: Mở kỳ / Lấy ca từ DVBH / Xong mốc) · Ca của kỳ · Nhật ký ·
Tham số › Mã dịch vụ & đơn giá · Mã tiêu chuẩn · KTV / CTV / Trạm · Hệ thống › Nguồn dữ liệu (bảng trường cần ↔ cột DVBH) · Tài khoản.

### Kiểm thử S0
typecheck backend + frontend, `npm run build` xanh; chạy local, xem 8 màn ở 1440px và 390px (không tràn ngang, bảng → thẻ);
API: mở kỳ 202611 tự nhận tham số 202610 · đồng bộ DVBH trả `CHUA_CO_KHOA_DVBH` · mốc sai tên → 400.

## BRD TDH-060 (23/12/2026, chờ duyệt)
`thiet-ke/TDH-060-tinh-luong-tu-dong.html`, dựng từ `.spec.py` cùng tên bằng `~/.claude/mau-BRD/dung_brd.py`. Sửa theo góp ý → tăng bản, giữ bản cũ `-vN.html`.
Khoảng trống kỹ thuật cần làm sau khi duyệt: `ca_ky` → `danh_gia_ca`, nhập `kpi_dau_vao`, cổng DVBH, chặn chi / mốc nhảy cóc.
