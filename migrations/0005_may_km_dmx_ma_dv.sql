-- Dot S2 tiep (2026-12-17): may tinh them km, DMX / thay loi, vung, khu vuc, ma DV. Logic: lib/deXuat.ts (deXuatThem, maDichVu).
ALTER TABLE danh_gia_ca ADD COLUMN xa TEXT;                 -- phuong / xa khach hang (diem den tinh km)
ALTER TABLE danh_gia_ca ADD COLUMN nhom_yeu_cau TEXT;       -- (O) - "XLSC kho DMX" -> ca DMX
ALTER TABLE danh_gia_ca ADD COLUMN diem_di TEXT;            -- diem xuat phat tinh km (huyen, tinh) may tim ra
ALTER TABLE danh_gia_ca ADD COLUMN km_may REAL;
ALTER TABLE danh_gia_ca ADD COLUMN dmx_may TEXT;
ALTER TABLE danh_gia_ca ADD COLUMN vung_may TEXT;
ALTER TABLE danh_gia_ca ADD COLUMN khu_vuc_may TEXT;
