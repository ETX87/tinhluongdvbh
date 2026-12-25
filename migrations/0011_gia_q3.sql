-- Bang gia linh kien tinh Q3, doi duoc theo tung ky (chu he thong 25/12/2026). Logic: backend/src/lib/giaQ3.ts.
-- Ky chua co bang rieng -> dung bang cua ky gan nhat truoc do.
CREATE TABLE gia_q3_ky (
  ky TEXT PRIMARY KEY,
  cot_gia TEXT NOT NULL DEFAULT 'dong_hanh' CHECK (cot_gia IN ('dong_hanh', 'niem_yet')),  -- gia dung de tach tien mang RO / Korihome / goi khoi tong don
  nguon TEXT, tao_boi TEXT NOT NULL, tao_luc TEXT NOT NULL
);
CREATE TABLE gia_q3 (
  ky TEXT NOT NULL, ma TEXT NOT NULL,
  ten TEXT, dvt TEXT,
  loai TEXT NOT NULL DEFAULT 'thuong' CHECK (loai IN ('thuong', 'mang_ro', 'korihome', 'goi_dv', 'phi_dv')),
  gia_ny REAL,                       -- gia niem yet (gom VAT)
  gia_dh REAL,                       -- gia Dong Hanh / gia de xuat (goi dich vu); trong = dung gia niem yet
  cap_nhat_boi TEXT NOT NULL, cap_nhat_luc TEXT NOT NULL,
  PRIMARY KEY (ky, ma)
) WITHOUT ROWID;
