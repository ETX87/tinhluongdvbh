-- Danh sach theo ca tu dong (backend/src/lib/danhSachCa.ts)
ALTER TABLE danh_gia_ca ADD COLUMN ds_tay TEXT;           -- cac loai nguoi da nhap / tra loi cho ca nay, vd ",svip,cho_may,": may khong ghi de
CREATE TABLE goi_y_ca (                                   -- ca may nghi ngo thuoc 1 danh sach, cho nguoi tra loi Co / Khong
  ky TEXT NOT NULL, id TEXT NOT NULL, loai TEXT NOT NULL, diem REAL NOT NULL, ly_do TEXT NOT NULL,
  tra_loi TEXT, boi TEXT, luc TEXT,                       -- 'co' | 'khong'
  PRIMARY KEY (ky, id, loai)
);
CREATE TABLE mo_hinh_ds (phien_ban TEXT NOT NULL, loai TEXT NOT NULL, du_lieu TEXT NOT NULL, so_co INTEGER NOT NULL, tao_luc TEXT NOT NULL, PRIMARY KEY (phien_ban, loai));
