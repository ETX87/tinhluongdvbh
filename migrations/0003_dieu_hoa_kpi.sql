-- Dot S1 (tiep, 2026-12-17): luong dieu hoa (DH) + KPI tu tinh tu chi tieu. Logic: backend/src/lib/tinhLuong.ts + lib/kpi.ts.

-- Danh gia ca: them truong cho ca dieu hoa
ALTER TABLE danh_gia_ca ADD COLUMN tiep_nhan TEXT;          -- gio CSKH tiep nhan (tinh so gio sua -> thuong hoan thanh som DH)
ALTER TABLE danh_gia_ca ADD COLUMN san_pham TEXT;           -- san pham bao hanh (-> loai may DH)
ALTER TABLE danh_gia_ca ADD COLUMN phan_loai_tngs TEXT;     -- "3T - Dich vu (TNGS phan hoi)" - ca DH dung cot nay
ALTER TABLE danh_gia_ca ADD COLUMN su_vu_tngs TEXT;         -- "Nhom su vu cap 1 (TNGS phan hoi)"
ALTER TABLE danh_gia_ca ADD COLUMN vung TEXT;               -- 'Thành phố' / ... (bang thuong DH thanh pho / tinh)
ALTER TABLE danh_gia_ca ADD COLUMN khu_vuc TEXT;            -- Nội thành / Ngoại thành / Miền núi / Đồng bằng
ALTER TABLE danh_gia_ca ADD COLUMN tien_gas REAL;           -- bieu phi gas DH (nhap tay - sheet "Gas Thu cong")
ALTER TABLE danh_gia_ca ADD COLUMN khong_thuong TEXT;       -- ly do khong thuong hoan thanh som DH (nhap tay)

-- Dau vao KPI theo nguoi: nhom 'LN' (9 chi tieu: chi tieu + thuc dat) | 'DH' (6 ty le). KPI tong tinh trong lib/kpi.ts.
CREATE TABLE kpi_dau_vao (
  ky TEXT NOT NULL, ktv_id TEXT NOT NULL, nhom TEXT NOT NULL, du_lieu TEXT NOT NULL, nguon TEXT NOT NULL,
  PRIMARY KEY (ky, ktv_id, nhom)
);

-- Ket qua tung ca: phan biet loc nuoc / dieu hoa
ALTER TABLE luong_ca ADD COLUMN nhom TEXT NOT NULL DEFAULT 'LN';
ALTER TABLE chot_ca ADD COLUMN nhom TEXT NOT NULL DEFAULT 'LN';
