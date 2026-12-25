-- Chinh sach tinh Q3 theo ky (BRD thiet-ke/tinh-q3-tu-lada.html, phan 1). Logic: backend/src/lib/chinhSachQ3.ts.
-- Ky chua co ban rieng -> dung ban cua ky gan nhat truoc do. KHONG co gia tri mac dinh trong ma nguon (kho cong khai): nhap tren man / tu file.
CREATE TABLE q3_chinh_sach (
  ky TEXT PRIMARY KEY, du_lieu TEXT NOT NULL,        -- JSON ChinhSachQ3
  tao_boi TEXT NOT NULL, tao_luc TEXT NOT NULL, sua_boi TEXT, sua_luc TEXT
);
-- Tai khoan KTV tren Lada can xu ly rieng (tai khoan khong co dong = nguoi chinh thuc, tinh cho chinh no). Cung ky voi q3_chinh_sach.
CREATE TABLE q3_nguoi (
  ky TEXT NOT NULL, tai_khoan TEXT NOT NULL,         -- ID trong ngoac tren Lada, chu thuong
  tinh_cho TEXT,                                     -- gan doanh thu ve ID khac (tai khoan tho cua tram); NULL = chinh no
  hang TEXT NOT NULL DEFAULT 'LV1' CHECK (hang IN ('LV1', 'LV2', 'LV3')),
  che_do TEXT NOT NULL DEFAULT 'chinh_thuc' CHECK (che_do IN ('chinh_thuc', 'thu_viec', 'ho_tro', 'loai')),   -- loai = khong tinh (tai khoan dung chung)
  ghi_chu TEXT, sua_boi TEXT NOT NULL, sua_luc TEXT NOT NULL,
  PRIMARY KEY (ky, tai_khoan)
);
