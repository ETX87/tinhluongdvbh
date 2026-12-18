-- Dot S1 (2026-12-17): loi tinh luong CTV / Tram loc nuoc. Logic: backend/src/lib/tinhLuong.ts, giai thich: TONG_HOP_LOGIC.md.

-- Tang A - danh gia ca (moi ca 1 dong / ky). Ky T10 nap tu sheet "0.0" file luong chot; tu S2 may de xuat + nguoi ra ngoai le.
CREATE TABLE danh_gia_ca (
  ky TEXT NOT NULL, id TEXT NOT NULL,
  ktv_id TEXT, loai_nguoi TEXT,         -- '1. KTV' | '2. CTV' | '3. Trạm' | 'B2B' ...
  dhkk TEXT,                            -- 'ĐHKK' = ca dieu hoa (bang luong rieng) | 'Không'
  loai_tru TEXT,                        -- vd '9. Ca Trùng, lặp, loại trừ' -> khong tinh luong; 'Không' / NULL = tinh
  do_uu_tien TEXT,                      -- Cao | Gấp | Rất gấp (thuong hoan thanh som)
  khach_khoa TEXT,                      -- ma bam ten khach hang (khoa "ca duy nhat" DMX / nhieu may) - khong luu ten
  loai_yeu_cau TEXT,
  phan_loai TEXT,                       -- 3T - Dich vu (cuoi): Khảo sát / Bảo hành tại nhà / Lắp đặt / ...
  su_vu_1 TEXT,                         -- Nhom su vu cap 1 (cuoi): Nạp gas / Thay block + Nạp gas / Sửa Quầy kệ / ...
  ma_dv TEXT,                           -- 3T - ma dich vu tieu chuan
  km REAL,                              -- km 1 chieu
  dmx_thay_loi TEXT,                    -- 'ĐMX' / 'Tỉnh>=1M' / '390K<Tỉnh<1M' / 'Tỉnh<=390K' / 'còn lại'
  mang_ve_bh TEXT,                      -- 'Thực sự Mang về bảo hành' | 'Không'
  sp_mang_ve TEXT,                      -- nhom san pham tai kho (Nhóm cây nóng lạnh / Nhóm máy lọc nước)
  cho_may TEXT,                         -- 'Có vận chuyển' | 'Không vận chuyển'
  di_2_lan INTEGER,                     -- 2 = ca B2B di chuyen 2 lan
  ho_tro_tt REAL,                       -- ho tro thoi tiet
  phi_dv REAL,                          -- phi dich vu (DT dich vu da fix) - tru vao thuc linh
  xuat_hd TEXT,                         -- co xuat hoa don (khac rong -> khong tru phi DV)
  thuong REAL,                          -- tien thuong ca (truoc VAT)
  hoan_thanh TEXT, tinh TEXT, huyen TEXT,
  nguon TEXT NOT NULL,                  -- 'excel' | 'may' | 'nguoi'
  sua_boi TEXT, sua_luc TEXT, ly_do TEXT,
  PRIMARY KEY (ky, id)
);
CREATE INDEX idx_dgc_ktv ON danh_gia_ca(ky, ktv_id);

-- KPI tong cua tung nguoi trong ky (T10 nap tu "10. KPI LN"; tinh tu chi tieu o dot sau)
CREATE TABLE kpi_ky (
  ky TEXT NOT NULL, ktv_id TEXT NOT NULL, kpi REAL, chi_tiet TEXT, nguon TEXT NOT NULL,
  PRIMARY KEY (ky, ktv_id)
);

-- Cac khoan theo nguoi do bo phan khac cung cap (Q3, truy linh / truy thu, phat the, mua LK thieu, ...). Loai: lib/tinhLuong.ts KHOAN.
CREATE TABLE khoan_ky (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ky TEXT NOT NULL, ktv_id TEXT NOT NULL, loai TEXT NOT NULL, so_tien REAL NOT NULL,
  ghi_chu TEXT, nguon TEXT NOT NULL, tao_boi TEXT, tao_luc TEXT
);
CREATE INDEX idx_khoan_ky ON khoan_ky(ky, ktv_id);

-- Bang tra co phien ban (cung ky_hieu_luc voi tham_so_phien_ban). bang: di_chuyen | cong_ca_phan_loai | cong_ca_ma | mien_nui | vat_tram | hang_so | tinh_rieng
CREATE TABLE bang_tra (
  ky_hieu_luc TEXT NOT NULL, bang TEXT NOT NULL, khoa TEXT NOT NULL, gia_tri TEXT NOT NULL,
  PRIMARY KEY (ky_hieu_luc, bang, khoa)
);

-- Ket qua tinh (ghi de moi lan tinh)
CREATE TABLE luong_ca (
  ky TEXT NOT NULL, id TEXT NOT NULL, ktv_id TEXT,
  di_chuyen REAL, cong_ca REAL, tong_truoc_kpi REAL, kpi REAL, sau_kpi REAL, cong_ca_sau_kpi REAL, di_chuyen_sau_kpi REAL,
  thuong REAL, phi_dv_tru REAL, giai_thich TEXT,
  PRIMARY KEY (ky, id)
);
CREATE TABLE luong_nguoi (
  ky TEXT NOT NULL, ktv_id TEXT NOT NULL, loai TEXT, so_ca INTEGER,
  ket_qua TEXT NOT NULL,                -- JSON cac khoan (khoa: lib/tinhLuong.ts COT_LUONG)
  tinh_luc TEXT NOT NULL, phien_ban_tham_so TEXT,
  PRIMARY KEY (ky, ktv_id)
);

-- So da chot (lam tay) de doi chieu - lech 0d moi duoc khoa phien ban
CREATE TABLE chot_nguoi (
  ky TEXT NOT NULL, ktv_id TEXT NOT NULL, ket_qua TEXT NOT NULL, nguon TEXT NOT NULL,
  PRIMARY KEY (ky, ktv_id)
);
CREATE TABLE chot_ca (
  ky TEXT NOT NULL, id TEXT NOT NULL, sau_kpi REAL, cong_ca_sau_kpi REAL, di_chuyen_sau_kpi REAL, nguon TEXT NOT NULL,
  PRIMARY KEY (ky, id)
);
