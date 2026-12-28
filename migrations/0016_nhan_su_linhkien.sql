-- Danh ba KTV / CTV / Tram keo tu app Linh kien (backend/src/lib/nhanSu.ts). Cot lk_* = Linh kien ghi the nao, KHONG de len loai / email dang dung tinh luong.
ALTER TABLE nhan_su ADD COLUMN lk_vai_tro TEXT;             -- KTV | CTV | Tram | Ve tinh; NULL = khong co ben Linh kien
ALTER TABLE nhan_su ADD COLUMN lk_email TEXT;
ALTER TABLE nhan_su ADD COLUMN lk_khu_vuc TEXT;
ALTER TABLE nhan_su ADD COLUMN lk_dang_lam INTEGER;
ALTER TABLE nhan_su ADD COLUMN lk_luc TEXT;
ALTER TABLE nhan_su ADD COLUMN cho_xac_nhan INTEGER NOT NULL DEFAULT 0;   -- 1 = nguoi moi, loai do may dien theo vai tro Linh kien, chua ai xac nhan
