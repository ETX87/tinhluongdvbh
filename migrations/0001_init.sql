-- App Tinh luong BO Bao hanh (Worker tinhluong) - luoc do ban dau, dot S0 (2026-12-17).
-- Ky luong = 'YYYYMM' = thang ca hoan thanh (vd 202610 = ca hoan thanh 01/10 -> 31/10, tra luong CTV/Tram ngay 15/11).

CREATE TABLE users (
  email TEXT PRIMARY KEY,
  ten TEXT,
  vai_tro TEXT,                       -- xem backend/src/middleware/session.ts VAI_TRO
  trang_thai_duyet TEXT NOT NULL DEFAULT 'Cho duyet',   -- 'Cho duyet' | 'Da duyet' | 'Khoa'
  duyet_boi TEXT,
  duyet_luc TEXT,
  tao_luc TEXT NOT NULL DEFAULT (datetime('now', '+7 hours'))
);
CREATE TABLE login_log (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT, ip TEXT, user_agent TEXT, luc TEXT NOT NULL DEFAULT (datetime('now', '+7 hours')));

-- Nhat ky moi thao tac ghi (ai, luc nao, truoc -> sau)
CREATE TABLE nhat_ky (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  luc TEXT NOT NULL, nguoi TEXT NOT NULL, hanh_dong TEXT NOT NULL,
  doi_tuong TEXT, ky TEXT, truoc TEXT, sau TEXT, ly_do TEXT
);
CREATE INDEX idx_nhat_ky_ky ON nhat_ky(ky, luc);

-- Ky luong + cac moc (luong ngang tren man Ky luong). Danh sach moc + han: backend/src/lib/ky.ts MOC.
CREATE TABLE ky_luong (
  ky TEXT PRIMARY KEY,
  tham_so_ky TEXT,                    -- phien ban tham so dung cho ky nay (= ky_hieu_luc trong tham_so_phien_ban)
  mo_luc TEXT NOT NULL, mo_boi TEXT NOT NULL,
  ghi_chu TEXT
);
CREATE TABLE ky_moc (
  ky TEXT NOT NULL, moc TEXT NOT NULL,
  xong_luc TEXT, xong_boi TEXT, ghi_chu TEXT,
  PRIMARY KEY (ky, moc)
);

-- Danh ba KTV / CTV / Tram (sheet "DS KTV" file Cham cong). id = user DVBH (vd abc.ns-123).
-- Khong luu ngay sinh / SDT / CCCD (khong can cho tinh luong).
CREATE TABLE nhan_su (
  id TEXT PRIMARY KEY,
  ten TEXT, loai TEXT,                -- '1. KTV' | '2. CTV' | '3. Tram' | 'B2B' ... (giu nguyen gia tri file)
  mien TEXT, tinh TEXT, email TEXT, user_dvbh TEXT,
  tinh_trang TEXT,                    -- '1. Lam' | '2. Nghi' ...
  ma_ns TEXT, ma_nv TEXT, ma_hd TEXT, truong_nhom TEXT,
  huyen_nha TEXT, xa_nha TEXT, dia_chi_nha TEXT,   -- de do km (B08)
  ngay_bat_dau TEXT, ngay_nghi TEXT, thue_suat REAL,
  nguon TEXT, cap_nhat_luc TEXT
);

-- Phien ban tham so: moi ky luong tro toi 1 phien ban (ky_hieu_luc). Ky da khoa giu nguyen phien ban da dung.
CREATE TABLE tham_so_phien_ban (
  ky_hieu_luc TEXT PRIMARY KEY,       -- 'YYYYMM' bat dau hieu luc
  nguon TEXT, nap_luc TEXT NOT NULL, nap_boi TEXT NOT NULL, ghi_chu TEXT
);

-- Bang ma goc (sheet "Bang ma goc"): ma dich vu -> thiet bi / dich vu / su vu + don gia (gia san, CTV, phap nhan, B2B, nang suat, gia EU).
CREATE TABLE ma_dich_vu (
  ky_hieu_luc TEXT NOT NULL,
  ma TEXT NOT NULL,                   -- vd .001.0001
  ma_3t TEXT, thiet_bi TEXT, doi_tac TEXT, ma_doi_tac TEXT, nhom_tb TEXT, dich_vu TEXT,
  su_vu_1 TEXT, su_vu_2 TEXT, dvt TEXT, ghi_chu TEXT,
  don_gia TEXT,                       -- JSON {gia_san_hn, gia_san_hcm, ctv_gross, ..., gia_eu_hcm} - ten khoa: backend/src/lib/thamSo.ts
  PRIMARY KEY (ky_hieu_luc, ma)
);

-- Ma tieu chuan (sheet "1. Ma tieu chuan"): San pham goc + Dich vu + Nhom su vu cap 1 -> ma dich vu + he so thuong + cong ca CTV.
CREATE TABLE ma_tieu_chuan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ky_hieu_luc TEXT NOT NULL,
  san_pham TEXT NOT NULL, san_pham_goc TEXT, hang TEXT, nhom_hang TEXT, dhkk TEXT, tinh_dt TEXT,
  nhom_tb_doi_tac TEXT, nhom_tb_3t TEXT, thiet_bi_3t TEXT, dich_vu TEXT, su_vu_1 TEXT,
  ma_dv TEXT, he_so_thuong REAL, cong_ca_ctv REAL, thang_phan_loai TEXT, ghi_chu TEXT
);
CREATE INDEX idx_mtc_khoa ON ma_tieu_chuan(ky_hieu_luc, san_pham_goc, dich_vu, su_vu_1);

-- Ca dich vu cua ky (ban chup 1 lan / ky tu DVBH, hoac nap tu file Excel khi doi chung). Tinh lai chi doc bang nay.
CREATE TABLE ca_ky (
  ky TEXT NOT NULL, id TEXT NOT NULL,
  ktv_id TEXT, ktv TEXT, kenh TEXT, bo_phan TEXT,
  tinh TEXT, huyen TEXT, xa TEXT,
  hang TEXT, san_pham TEXT, seri TEXT, nhom_yeu_cau TEXT, loai_yeu_cau TEXT,
  mo_ta_loi TEXT, luu_y_lk TEXT, cach_xu_ly TEXT, tien_do TEXT, hinh_thuc_bh TEXT,
  tiep_nhan TEXT, hen_xu_ly TEXT, hoan_thanh TEXT, ly_do_qua_han TEXT, ngay_sx TEXT, ngay_mua TEXT,
  dt_sp REAL NOT NULL DEFAULT 0, dt_lk REAL NOT NULL DEFAULT 0, dt_dv REAL NOT NULL DEFAULT 0,
  phan_loai_cong_ca TEXT,             -- cot "Phan loai tinh cong ca" trong file lam tay (doi chung S1); NULL khi lay tu DVBH
  nguon TEXT NOT NULL,                -- 'dvbh' | 'excel'
  dong_bo_luc TEXT NOT NULL,
  PRIMARY KEY (ky, id)
);
CREATE INDEX idx_ca_ky_ktv ON ca_ky(ky, ktv_id);

CREATE TABLE dong_bo_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ky TEXT, nguon TEXT NOT NULL, luc TEXT NOT NULL, boi TEXT NOT NULL, so_dong INTEGER, ket_qua TEXT
);
