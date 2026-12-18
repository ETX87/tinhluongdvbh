-- Dot S2 (2026-12-18): thuong ca + mang ve BH do may tinh. Logic: backend/src/lib/thuong.ts.
ALTER TABLE danh_gia_ca ADD COLUMN gio_tru REAL;            -- gio tru khi tinh gio xu ly (app loi ET + gui hang B2B EV)
ALTER TABLE danh_gia_ca ADD COLUMN phong_ban TEXT;          -- Phong ban (AW): Minh Thành / NSKX / Còn lại ... (thuong KH VIP)
ALTER TABLE danh_gia_ca ADD COLUMN svip TEXT;               -- 'SVIP' neu ca trong danh sach SVIP (DF)
ALTER TABLE danh_gia_ca ADD COLUMN ty_le_svip REAL;         -- ty le hoan thanh ca SVIP cua KTV (DH)
ALTER TABLE danh_gia_ca ADD COLUMN khong_thuong_ca TEXT;    -- ly do khong thuong (danh sach nhap tay "Khong thuong", CK)
ALTER TABLE danh_gia_ca ADD COLUMN thuong_bh019 REAL;       -- thuong them ca BH019 (CM)
ALTER TABLE danh_gia_ca ADD COLUMN xep_hang REAL;           -- xep hang chi tra (CC, so) - KTV
ALTER TABLE danh_gia_ca ADD COLUMN dinh_muc REAL;           -- dinh muc (CD) - KTV
ALTER TABLE danh_gia_ca ADD COLUMN loai_tru_goc TEXT;       -- co loai tru GOC (BP) - giu de tinh thuong dung nhu file du da bo co loai tru
ALTER TABLE danh_gia_ca ADD COLUMN mang_ve_may TEXT;        -- may tinh "Thuc su mang ve bao hanh"
