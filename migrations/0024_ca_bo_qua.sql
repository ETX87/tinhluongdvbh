-- Ca co o DVBH trong thang nhung KHONG vao ky luong: luu ma ca + ly do de tim la thay (BRD minh-bach-tung-buoc, chot 30/12/2026). Khong luu thong tin khach.
CREATE TABLE ca_bo_qua (
  ky TEXT NOT NULL, id TEXT NOT NULL,
  ly_do TEXT NOT NULL,          -- 'tien_do' = chua hoan thanh · 'hinh_thuc' = goi dien tu van · 'khong_con' = tung co trong ky, DVBH khong con tra ve
  gia_tri TEXT,                 -- chu DVBH dang ghi (tien do / hinh thuc)
  hoan_thanh TEXT,
  luc TEXT NOT NULL,            -- lan lay du lieu dau tien bo ca nay vi ly do nay
  PRIMARY KEY (ky, id)
) WITHOUT ROWID;
