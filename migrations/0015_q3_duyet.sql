-- Duyet Q3 (BRD thiet-ke/tinh-q3-tu-lada.html buoc 5). Logic: backend/src/lib/duyetQ3.ts. Duyet -> khoan_ky loai q3, nguon 'q3:<ky>' (ky nay) va 'q3_chenh:<ky truoc>' (chenh lech don doi sau duyet).
CREATE TABLE q3_duyet (
  ky TEXT NOT NULL, tai_khoan TEXT NOT NULL,          -- nguoi nhan Q3 (chu thuong)
  ktv_id TEXT NOT NULL,                               -- nhan_su.id (dung hoa / thuong cua danh ba)
  trang_thai TEXT NOT NULL CHECK (trang_thai IN ('cho_duyet', 'da_duyet', 'tra_lai')),
  q3 REAL NOT NULL, chenh REAL NOT NULL DEFAULT 0, dt REAL NOT NULL,
  du_lieu TEXT NOT NULL,                              -- ban chup JSON {nguoi: KqNguoi, don: {id_lada: tien}, chenh: ChiTietChenh|null}
  gui_boi TEXT NOT NULL, gui_luc TEXT NOT NULL, xu_boi TEXT, xu_luc TEXT, ly_do TEXT,
  PRIMARY KEY (ky, tai_khoan)
) WITHOUT ROWID;
