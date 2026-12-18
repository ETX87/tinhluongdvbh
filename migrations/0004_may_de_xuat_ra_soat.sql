-- Dot S2 (2026-12-17): may de xuat danh gia ca + diem rui ro + ra ngoai le tren app.
-- Logic: backend/src/lib/deXuat.ts (quy tac "3T - Dich vu / Su vu cap 1 (tu he thong)"), lib/ruiRo.ts (diem rui ro), routes/raSoat.ts.

-- Dau vao CRM can cho may de xuat (ky T10 nap tu "0.0" file Phi DV; tu T12 lay tu ban chup DVBH)
ALTER TABLE danh_gia_ca ADD COLUMN luu_y_lk TEXT;          -- "Luu y thong tin loi linh kien" (R) -> tra bang loi_lk
ALTER TABLE danh_gia_ca ADD COLUMN cach_xu_ly TEXT;        -- "XLSC Cach thuc xu ly" (S) - chu KTV ghi
ALTER TABLE danh_gia_ca ADD COLUMN hinh_thuc_bh TEXT;      -- "Hinh thuc bao hanh" (U)
ALTER TABLE danh_gia_ca ADD COLUMN ly_do_qua_han TEXT;     -- (Y)
ALTER TABLE danh_gia_ca ADD COLUMN dt_sp REAL;             -- doanh thu SP / LK da fix (BE / BF)
ALTER TABLE danh_gia_ca ADD COLUMN dt_lk REAL;
ALTER TABLE danh_gia_ca ADD COLUMN ve_karofi TEXT;         -- 'Có' = co trong du lieu sua chua tai kho (CG)

-- Ket qua may + ra soat
ALTER TABLE danh_gia_ca ADD COLUMN phan_loai_may TEXT;     -- may de xuat (= "tu he thong")
ALTER TABLE danh_gia_ca ADD COLUMN su_vu_may TEXT;
ALTER TABLE danh_gia_ca ADD COLUMN diem_rui_ro REAL;       -- log-odds TNGS se sua ket qua may (cang cao cang can ra)
ALTER TABLE danh_gia_ca ADD COLUMN can_ra TEXT;            -- ly do dua vao danh sach ra (NULL = may chot mac dinh)
ALTER TABLE danh_gia_ca ADD COLUMN trang_thai_ra TEXT;     -- NULL | 'giu_may' | 'da_sua'
ALTER TABLE danh_gia_ca ADD COLUMN ra_boi TEXT;
ALTER TABLE danh_gia_ca ADD COLUMN ra_luc TEXT;

-- Mo hinh diem rui ro (Naive Bayes dem tu): hoc tu cac ky da ra (nhan = TNGS doi ket qua may)
CREATE TABLE mo_hinh_ra (
  phien_ban TEXT NOT NULL,                 -- = ky da hoc (vd 202610), dung cho ky sau
  dac_trung TEXT NOT NULL,                 -- '__tong__' = dong dem tong
  so_doi INTEGER NOT NULL, so_giu INTEGER NOT NULL,
  PRIMARY KEY (phien_ban, dac_trung)
);

-- Khoa dau vao KPI theo ky (sau khi khoa: khong nap / sua de, tranh lech nhu T10 khi file cham cong bi sua sau)
ALTER TABLE kpi_dau_vao ADD COLUMN khoa_luc TEXT;
ALTER TABLE kpi_dau_vao ADD COLUMN khoa_boi TEXT;
