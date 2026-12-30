-- Luong tu chay: moi ky 1 dong. buoc = buoc sap chay (NULL = xong). yeu_cau = buoc can chay lai vi co nguoi sua.
CREATE TABLE tu_dong (
  ky TEXT PRIMARY KEY, bat INTEGER NOT NULL DEFAULT 1,
  buoc TEXT, hen_luc TEXT, dang_tu TEXT,
  yeu_cau TEXT, yeu_cau_luc TEXT,
  so_loi INTEGER NOT NULL DEFAULT 0, loi TEXT,
  keo_luc TEXT, xong_luc TEXT, ket_qua TEXT NOT NULL DEFAULT '{}'
);
-- Vung tam khi keo ca tung trang (Worker chi co 128 MB): xong thi chuyen sang ca_ky + danh_gia_ca trong 1 giao dich roi xoa
CREATE TABLE ca_tam (luot TEXT NOT NULL, id TEXT NOT NULL, du_lieu TEXT NOT NULL, PRIMARY KEY (luot, id)) WITHOUT ROWID;
