-- Khu vuc cua giam sat (vd ",MB1,MB2,"); trong = thay tat ca
ALTER TABLE users ADD COLUMN khu_vuc TEXT;
-- Menu dem viec moi phut: chi doc dong dang cho, khong quet ca ky
CREATE INDEX idx_dgc_cho ON danh_gia_ca(ky) WHERE can_ra IS NOT NULL AND trang_thai_ra IS NULL;
CREATE INDEX idx_dgc_dt_lech ON danh_gia_ca(ky) WHERE dt_lk > 0 AND phan_loai = 'Khảo sát' AND trang_thai_ra IS NULL;
