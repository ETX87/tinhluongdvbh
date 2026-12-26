-- Cach xu ly co canh bao Q3 (BRD thiet-ke/tinh-q3-tu-lada.html buoc 4). Co KHONG luu: tinh lai tu don moi lan mo (backend/src/lib/coQ3.ts); chi luu quyet dinh cua nguoi.
CREATE TABLE q3_co_xu_ly (
  ky TEXT NOT NULL, loai TEXT NOT NULL, khoa TEXT NOT NULL,        -- khoa: lech_dvbh = ma ca · sat_nguong = nguoi · khong_ma = tai khoan Lada · khong_thay_ca = ma ca
  cach TEXT NOT NULL,                                              -- lada | dvbh · xac_nhan · tinh | bo
  van_tay TEXT NOT NULL,                                           -- so lieu luc xu ly; khac so hien tai -> co mo lai, quyet dinh khong con hieu luc
  ly_do TEXT NOT NULL, boi TEXT NOT NULL, luc TEXT NOT NULL,
  PRIMARY KEY (ky, loai, khoa)
) WITHOUT ROWID;
