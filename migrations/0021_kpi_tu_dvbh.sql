-- KPI keo tu DVBH: khao sat hai long, ca lap (cong /ca them truong), hen lich 120' (cong /hen-lich). Dung trong lib/kpiNguon.ts, lib/danhSachCa.ts
ALTER TABLE ca_ky ADD COLUMN hai_long TEXT;           -- ma muc Odoo; NULL = chua khao sat
ALTER TABLE ca_ky ADD COLUMN lap_ra_soat INTEGER;     -- 1 = ca thuoc mau so ty le lap. NULL = cong DVBH chua tra
ALTER TABLE ca_ky ADD COLUMN lap_loi INTEGER;         -- 1 = da chot la loi lap
ALTER TABLE ca_ky ADD COLUMN lap_ktv_id TEXT;         -- nguoi bi tinh loi lap (da gan ve nguoi nhan luong)
ALTER TABLE ca_ky ADD COLUMN lap_xu_ly TEXT;          -- ket luan xu ly cua DVBH, vd 'Khong tinh lap khong tinh luong'
ALTER TABLE ca_ky ADD COLUMN svip_dvbh INTEGER;
CREATE TABLE hen_lich_ky (ky TEXT NOT NULL, ktv_id TEXT NOT NULL, tiep_nhan INTEGER NOT NULL, nghi_ngo INTEGER NOT NULL, goi_duoc INTEGER NOT NULL, PRIMARY KEY (ky, ktv_id));
