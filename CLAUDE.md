# CLAUDE.md — App Tính lương BO Bảo hành (bản RÚT GỌN, giữ < 10 KB)

> Chi tiết đầy đủ: [`CLAUDE-full.md`](CLAUDE-full.md). Tính năng / quyết định mới → ghi vào `CLAUDE-full.md`; ở đây chỉ thêm luật chung.

## Hệ thống là gì

App Cloudflare Workers (Hono) + D1 + React thay 52 bước tính lương làm tay (Excel / Zalo / mail) của BO Bảo hành cho **CTV, Trạm, KTV**.
Máy tính phần lặp lại, người chỉ rà ngoại lệ / duyệt / ký / chi. Phương án Giám đốc duyệt 17/12/2026; kế hoạch: `KE_HOACH_TRIEN_KHAI_APP_TINH_LUONG.md`
(đợt S0 → S5, mốc cứng: lương T12 kỳ 01/01/2027 chạy trên app, chi CTV/Trạm ngày 15).
Worker `tinhluongdvbh` (địa chỉ `https://tinhluongdvbh.dichvu3t.workers.dev`, chốt 18/12/2026; D1 `tinhluongdvbh-db`) — **bản thật v0.037 (31/12/2026): T10, T11 để đánh giá, T12 mở 30/12; Q3 chưa bật: chưa nạp chính sách**.

## Lệnh

```bash
npm run dev:worker          # wrangler dev local, port 8787 (.dev.vars: LOCAL_DEV_BYPASS_AUTH=true, SESSION_SECRET=...) — cần frontend/dist (npm run build 1 lần)
npm run dev:frontend        # vite, port 5173 (proxy /api → 8787); đăng nhập local: /api/auth/dev-login?ve=/
npm run typecheck           # backend + frontend
npm run build               # build frontend
npm run db:migrate:local    # migration D1 local
python scripts/nap_t10.py   # Excel làm tay T10 → seed/*.sql (tham số, nhân sự, ca); rồi:
npx wrangler d1 execute DB --local --persist-to .wrangler/state --file seed/t10_tham_so.sql   # + t10_nhan_su.sql, t10_ca.sql
python scripts/nap_t10_luong.py   # file lương CTV/Trạm T10 ĐÃ CHỐT (.xlsb, cần Excel) → seed/t10_luong.sql (đánh giá ca, đầu vào KPI, khoản, bảng tra, số chốt LN + ĐH)
```

## Luật bắt buộc

1. **Bump `APP_VERSION`** (`frontend/src/version.ts`, +0.001) trước mỗi lần deploy. **Commit trước, deploy sau**; commit xong `git push etx87 main` (repo công khai `ETX87/tinhluongdvbh`, tạo 18/12/2026).
   Mã việc dùng chung khi app chưa triển khai: **`TDH-060`** (chủ hệ thống 25/12/2026) ở đầu tiêu đề commit + nhật ký.
2. Mỗi lần đổi code: cập nhật `nhat_ky_lam_viec.md` (mục mới ở ĐẦU) + `TONG_HOP_LOGIC.md` (+ `SRS_tong_hop.md` nếu yêu cầu đổi) + `CLAUDE-full.md` trong CÙNG commit.
3. **Không đẩy dữ liệu thật**: Excel / báo cáo HTML / ảnh / `seed/` nằm trong `.gitignore` (tên KTV, số tiền). Không ghi khoá / mật khẩu vào tài liệu.
4. Khoá bí mật (`SESSION_SECRET`, `GOOGLE_CLIENT_*`, `DVBH_TINH_LUONG_API_KEY`, `LINHKIEN_API_KEY`, `CENTER3T_API_TOKEN`): `dat-khoa tinhluongdvbh <TEN>` — kho `etx87-khoa` trước, Cloudflare sau
   (`GOOGLE_CLIENT_*` dùng chung client → `--chi-kho`). Repo CÔNG KHAI: mã KTV / Trạm thật, số tiền từng người, tổng lương KHÔNG ghi vào file commit — để trong `seed/` (vd `seed/tinh_rieng.json`).
5. **Không tự tạo tài nguyên Cloudflare** (D1, Worker, khoá) khi chưa hỏi chủ hệ thống. Deploy: `npm run deploy`; migration thật: `npm run db:migrate:remote`.
   **Mail:** `MAIL_CHE_DO` mặc định `thu` (không gửi). Chỉ đổi `that` khi chủ hệ thống cho phép; KHÔNG gửi mail thật tới CTV/Trạm để kiểm thử — dùng "Gửi thử cho tôi".
6. Giờ Việt Nam (+7) mọi nơi (`nowVN` trong `backend/src/lib/ky.ts`).
7. **Đụng cách tính tiền → phải đối chiếu với bảng lương đã chốt** (T10, rồi T11): lệch 0đ từng người, từng khoản mới được khoá phiên bản.
8. Logic tính KHÔNG viết cứng: đơn giá / mức phạt / trọng số / ngưỡng nằm trong bảng tham số có hiệu lực theo kỳ (`tham_so_phien_ban`).
9. D1: danh sách dài truyền **1 bind JSON** `json_each(?)`; file SQL seed ≤ 20 dòng / câu INSERT (giới hạn độ dài câu lệnh).
   UPDATE hàng loạt: mỗi dòng 1 câu theo khoá chính, gom `db.batch` lô 500 — KHÔNG dùng truy vấn con tương quan / `UPDATE … FROM json_each` (chậm / treo).
   Không chạy `wrangler d1 execute --local` khi Worker local đang xử lý yêu cầu (tranh khoá SQLite → "code had hung").
10. Giao diện: skill `khung-giao-dien-3t` + `giao-dien-apple`; màu thương hiệu **chàm `#5856d6`** (`frontend/src/theme.css`).

## Nguồn sự thật duy nhất

| Việc | Nơi |
|---|---|
| Kỳ lương (tháng ca hoàn thành) + 8 mốc + hạn | `backend/src/lib/ky.ts` (`MOC`, `hanMoc`) |
| Phân quyền 8 vai trò | `backend/src/middleware/session.ts` (`VAI_TRO`, `coQuyen`) — bản sao FE `frontend/src/lib/quyen.tsx` |
| **Công thức lương CTV / Trạm** lọc nước + điều hoà (từng ca + theo người, hằng số mặc định) | `backend/src/lib/tinhLuong.ts` — mọi sửa phải giữ màn Đối chiếu T10 = 0đ |
| **KPI** LN (bộ cũ tới T10, bộ mới từ T11: `boKpi`) + ĐH (6 tỷ lệ) · đầu vào KPI tính từ ca + phần nạp file | `backend/src/lib/kpi.ts` · `lib/kpiNguon.ts`, `lib/choLinhKien.ts`, `routes/kpi.ts` |
| **Máy đề xuất** dịch vụ / sự vụ cấp 1 (tầng A) | `backend/src/lib/deXuat.ts` (khớp 17.755/17.755 ca T10 với cột "từ hệ thống") |
| **Máy học dịch vụ** + độ chắc (học khi khoá kỳ) | `lib/hocDichVu.ts` · `routes/raSoat.ts` `hocTuKy` |
| **Ca chờ xác nhận**, hạn, tự chốt khi hết hạn | `lib/choXacNhan.ts` |
| **SVIP tự tính**, gợi ý chở máy / đi 2 lần / ca trùng | `lib/danhSachCa.ts` |
| **Điểm rủi ro** + chọn ca cần rà | `backend/src/lib/ruiRo.ts` + `routes/raSoat.ts` (`/ky/:ky/de-xuat`) |
| Phân quyền rà ngoại lệ (`/ra-soat/*`: Admin, Làm lương, Rà công ca) · khoản (`/khoan/*`: + HCNS, chỉ loại `LOAI_HCNS`) | `middleware/session.ts` `CAN_RA_SOAT`, `CAN_KHOAN` · `routes/khoan.ts` |
| Danh sách theo ca nhập tay (SVIP, không thưởng, BH019 / ATG, phòng ban, chở máy, 2 lần, ca trùng, gas ĐH…) + quyền theo loại | `routes/dsCa.ts` (`LOAI_CA`) |
| Tiền đò phà: mức duyệt + cộng vào di chuyển | `routes/doPha.ts` (`HANG_SO_DO_PHA_MAC_DINH`, `duocDuyet`) · `tinhNguoi(... doPha)` |
| **Thưởng ca** + mang về bảo hành (máy, tính lại mỗi lần tính lương) | `backend/src/lib/thuong.ts` (khớp 17.755/17.755 ca T10) |
| Km (khớp tên xã: `lib/tenXa.ts`) / ĐMX / vùng / khu vực / mã DV (máy) | `lib/deXuat.ts` `deXuatThem`, `maDichVu` (mã DV tính lại từ dịch vụ CUỐI mỗi lần tính lương) |
| **Gửi mail** (Gmail API, hàng đợi, cron mỗi phút, chế độ thử) · mẫu mail | `lib/gmail.ts` (`MAIL_CHE_DO`, `xuLyHangDoi`) · `lib/mauMail.ts` · `routes/mail.ts` |
| **Tạm tính trạm** + chênh lệch N−1 (giá trị xuất hoá đơn) · bảng kê nhóm × km | `lib/tamTinh.ts` · `lib/bangKe.ts` · `routes/tamTinh.ts` |
| Ai được đánh dấu mốc nào | `lib/ky.ts` `MOC[].vai_tro` (`duocDanhMoc`) |
| **Khoá kỳ** (chặn mọi thao tác ghi sau "Chi · khoá kỳ") · chi trả | `routes/api.ts` (middleware, `KHOA_NGOAI_LE`) · `routes/chiTra.ts` |
| Sửa tham số / đơn giá / phiên bản trên app | `routes/thamSoSua.ts` (`BANG_SUA`) |
| **Cổng CTV / Trạm** (link ký HMAC, không đăng nhập) · phản hồi · thẻ phạt (KSNB) | `lib/congMa.ts` · `routes/cong.ts` · `routes/phanHoi.ts` · `routes/thePhat.ts` |
| Q3: bảng giá linh kiện · chính sách (ngưỡng, tỷ lệ — số chỉ ở DB, không ghi vào mã) theo kỳ | `lib/giaQ3.ts` · `lib/chinhSachQ3.ts` |
| Q3: đọc đơn Lada (không lưu thông tin khách) · kéo + so + lịch 06:15 | `lib/lada.ts` · `lib/keoQ3.ts` · `routes/q3Don.ts` |
| **Tính Q3**: tách tiền 4 loại, bậc, thưởng mốc (hàm thuần, không số trong mã) · giải thích | `lib/tinhQ3.ts` · `lib/giaiThichQ3.ts` |
| Q3: 7 loại cờ, cờ nào chặn duyệt, cách xử lý · Q3 + cờ của 1 kỳ (`tinhKyQ3`) | `lib/coQ3.ts` · `routes/q3Don.ts` |
| Q3: gửi / duyệt / trả lại, ghi khoản, chênh sang kỳ sau · tắt nhập tay (`q3TuDong`) | `lib/duyetQ3.ts` · `routes/duyetQ3.ts` |
| **Luồng tự chạy** (cron): 4 bước, sửa gì thì chạy lại từ đâu | `lib/tuDong.ts` (`buocCanChay`) |
| **Việc chờ** theo vai trò: nhánh, cách đếm, khu vực giám sát | `lib/viecCho.ts` |
| **Tiến độ 1 ca** (8 bước, máy / người chốt) | `lib/tienDoCa.ts` |
| **Kết luận ca** (có tính lương không, bước tồn, ca bị bỏ) | `lib/ketLuanCa.ts` |
| **Sổ quy trình** 18 bước, đúng hạn / chậm | `lib/quyTrinh.ts` |
| Cổng DVBH + bảng trường cần / có | `backend/src/lib/dvbh.ts` (`TRUONG_CAN`, `keoCaDvbh`) |
| **Ca DVBH → bảng đánh giá ca**: lấy ca nào, ai làm, quy đổi lỗi, giữ phần đã rà (quy tắc: bang_tra `nguon_dvbh`) | `backend/src/lib/keoCa.ts` |
| **Nhân sự** từ app Linh kiện, loại người (thuế), không tự đè loại / email đang dùng | `lib/nhanSu.ts` · `routes/nhanSu.ts` |
| Khoá đơn giá trong bảng mã | `backend/src/lib/thamSo.ts` (`DON_GIA_NHAN`) = `scripts/nap_t10.py` (`DON_GIA`) |
| Lược đồ | `migrations/` |

## Tài liệu

`KE_HOACH_TRIEN_KHAI_APP_TINH_LUONG.md` · `KE_HOACH_LEN_BAN_THAT_T12.md` (lên bản thật) · `TONG_HOP_LOGIC.md` (logic) · `SRS_tong_hop.md` (yêu cầu) · `nhat_ky_lam_viec.md` (nhật ký) · `CLAUDE-full.md` (kỹ thuật).

## Trợ lý Mây

Nhãn `may:phan-tich` = chỉ đọc, soạn BRD. `may:tu-sua` = sửa đúng phạm vi issue, `npm run build` xanh, nhánh `may/may-xxxxx`, PR vào `main`.
Đụng tiền / cách tính → làn đầy đủ (Giám đốc duyệt). Không sửa secrets, không deploy trần, không xoá dữ liệu.
