-- Dot S2 bo sung (KE_HOACH_MAN_HINH_VAI_TRO.md): M1 chi tra · M3/M4 phan hoi CTV / Tram · M5 the phat.

-- M1: ghi nhan da chi (so_tien = tong thuc linh tai luc ghi nhan)
CREATE TABLE chi_tra (
  ky TEXT NOT NULL, ktv_id TEXT NOT NULL,
  so_tien REAL NOT NULL, ngay_chi TEXT NOT NULL, chung_tu TEXT,
  ghi_boi TEXT NOT NULL, ghi_luc TEXT NOT NULL,
  PRIMARY KEY (ky, ktv_id)
);

-- M3/M4: phan hoi tu cong CTV / Tram (link rieng /p/<ma>)
CREATE TABLE phan_hoi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ky TEXT NOT NULL, ktv_id TEXT NOT NULL,
  giai_doan TEXT NOT NULL CHECK (giai_doan IN ('tam_tinh', 'phieu_luong')),
  loai TEXT NOT NULL CHECK (loai IN ('dong_y', 'khieu_nai', 'hoa_don', 'giai_trinh')),
  noi_dung TEXT, ca_ids TEXT,                       -- ca_ids: JSON mang ma ca
  so_hd TEXT, ngay_hd TEXT, so_tien REAL,           -- loai hoa_don
  the_phat_id INTEGER,                              -- loai giai_trinh (M5)
  trang_thai TEXT NOT NULL DEFAULT 'moi' CHECK (trang_thai IN ('moi', 'dang_xu_ly', 'chap_nhan', 'tu_choi', 'xong')),
  tra_loi TEXT, xu_ly_boi TEXT, xu_ly_luc TEXT,
  tao_luc TEXT NOT NULL
);
CREATE INDEX idx_phan_hoi_ky ON phan_hoi(ky, ktv_id);

-- M5: the phat (KSNB ghi nhan -> CTV / Tram giai trinh 1 lan -> KSNB chot / huy). Chot -> khoan_ky loai phat_the nguon 'the_phat:<id>'
CREATE TABLE the_phat (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ky TEXT NOT NULL, ktv_id TEXT NOT NULL, ca_id TEXT,
  loai_vi_pham TEXT NOT NULL, so_tien REAL NOT NULL, mo_ta TEXT,
  trang_thai TEXT NOT NULL DEFAULT 'ghi_nhan' CHECK (trang_thai IN ('ghi_nhan', 'da_giai_trinh', 'chot', 'huy')),
  giai_trinh TEXT, giai_trinh_luc TEXT,
  chot_tien REAL, ly_do TEXT, chot_boi TEXT, chot_luc TEXT,
  tao_boi TEXT NOT NULL, tao_luc TEXT NOT NULL
);
CREATE INDEX idx_the_phat_ky ON the_phat(ky, ktv_id);
