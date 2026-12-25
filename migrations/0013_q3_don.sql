-- Don Lada de tinh Q3 (BRD thiet-ke/tinh-q3-tu-lada.html, phan 2). Logic: backend/src/lib/keoQ3.ts. KHONG luu ten / SDT / dia chi khach.
CREATE TABLE q3_don (
  ky TEXT NOT NULL, id_lada TEXT NOT NULL,           -- ky = thang cua NGAY HEN (chot 25/12/2026)
  ma_ca TEXT,                                        -- SC... trong o "Admin Ghi chu"; NULL = don khong co ma ca
  tai_khoan TEXT NOT NULL, ktv TEXT, tinh TEXT NOT NULL,
  ngay_hen TEXT NOT NULL, ngay_chot TEXT, nguon_lead TEXT, loai_lead TEXT,
  san_pham TEXT NOT NULL,                            -- JSON [{ma, ten, sl, duoi}]
  tong REAL NOT NULL,
  con INTEGER NOT NULL DEFAULT 1,                    -- 0 = lan keo cuoi khong con tren Lada (huy / doi trang thai / doi ngay): khong tinh
  them_luc TEXT NOT NULL, doi_luc TEXT,
  PRIMARY KEY (ky, id_lada)
) WITHOUT ROWID;
CREATE TABLE q3_lan_keo (
  id INTEGER PRIMARY KEY AUTOINCREMENT, ky TEXT NOT NULL,
  bat_dau TEXT NOT NULL, xong_luc TEXT, boi TEXT NOT NULL,          -- boi = 'Máy' (lich) hoac email
  trang_thai TEXT NOT NULL CHECK (trang_thai IN ('dang_chay', 'ok', 'loi', 'cho_xac_nhan')),   -- cho_xac_nhan = so don giam bat thuong, chua ghi
  so_don INTEGER, them INTEGER, doi INTEGER, mat INTEGER, chi_tiet TEXT
);
CREATE INDEX idx_q3_lan_keo ON q3_lan_keo(ky, id);
