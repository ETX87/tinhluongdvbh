-- Tam tinh tram + chenh lech thang N-1 (sheet "Bang tong hop cac thang" file luong CTV / Tram).
-- So de nghi tram xuat hoa don thang N = tam tinh N + (so chuan N-1 - tam tinh N-1). Logic: backend/src/lib/tamTinh.ts.

-- So tam tinh DA GUI tram (chot tai luc len lich mail tam tinh, hoac nap tu Excel cho cac ky lam tay)
CREATE TABLE tam_tinh_ky (
  ky TEXT NOT NULL, ktv_id TEXT NOT NULL,
  loai TEXT NOT NULL CHECK (loai IN ('LN', 'DH')),
  thue_suat REAL NOT NULL DEFAULT 0,
  truoc_vat REAL NOT NULL DEFAULT 0, vat REAL NOT NULL DEFAULT 0, sau_vat REAL NOT NULL DEFAULT 0,
  giam_tru REAL NOT NULL DEFAULT 0, thuc_linh REAL NOT NULL DEFAULT 0,
  nguon TEXT NOT NULL,                 -- 'app' (chot khi gui mail) | 'excel' (nap tu file lam tay)
  chot_luc TEXT NOT NULL, chot_boi TEXT,
  PRIMARY KEY (ky, ktv_id, loai)
);

-- Chenh lech N-1 nhap tay / tu Excel (chi dung khi ky N-1 KHONG co trong app). Co dong o day thi uu tien hon so may tinh.
CREATE TABLE chenh_ky (
  ky TEXT NOT NULL, ktv_id TEXT NOT NULL,
  loai TEXT NOT NULL CHECK (loai IN ('LN', 'DH')),
  truoc_vat REAL NOT NULL DEFAULT 0, vat REAL NOT NULL DEFAULT 0, sau_vat REAL NOT NULL DEFAULT 0,
  giam_tru REAL NOT NULL DEFAULT 0, thuc_linh REAL NOT NULL DEFAULT 0,
  nguon TEXT NOT NULL, ghi_luc TEXT NOT NULL, ghi_boi TEXT,
  PRIMARY KEY (ky, ktv_id, loai)
);
