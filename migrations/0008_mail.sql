-- Dot S2 (2026-12-18): gui mail tu dong qua Gmail API (chu he thong chon phuong an 1). Logic: backend/src/lib/gmail.ts, routes/mail.ts.
-- Hop thu gui (1 dong duy nhat): refresh_token MA HOA (lib/secretBox.ts, khoa dan xuat tu SESSION_SECRET) - khong luu ban ro.
CREATE TABLE gmail_oauth (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  email TEXT NOT NULL,
  refresh_token_enc TEXT NOT NULL,
  ket_noi_boi TEXT NOT NULL, ket_noi_luc TEXT NOT NULL
);
-- Hang doi mail: noi dung CHOT luc len lich (so lieu khong doi neu tinh lai luong sau do)
CREATE TABLE mail_hang_doi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dot TEXT NOT NULL,                     -- ma dot len lich (1 lan bam nut)
  ky TEXT NOT NULL, loai TEXT NOT NULL,  -- 'tam_tinh_tram' | 'phieu_luong' | 'thu'
  ktv_id TEXT, den TEXT NOT NULL, ten TEXT,
  tieu_de TEXT NOT NULL, html TEXT NOT NULL,
  hen_gio TEXT NOT NULL,                 -- gio VN 'YYYY-MM-DD HH:MM:SS'
  trang_thai TEXT NOT NULL DEFAULT 'cho',-- 'cho' | 'da_gui' | 'loi' | 'huy'
  so_lan INTEGER NOT NULL DEFAULT 0, loi TEXT, gui_luc TEXT, gmail_id TEXT, che_do TEXT,
  tao_boi TEXT NOT NULL, tao_luc TEXT NOT NULL
);
CREATE INDEX idx_mail_cho ON mail_hang_doi(trang_thai, hen_gio);
CREATE INDEX idx_mail_ky ON mail_hang_doi(ky, loai, ktv_id);
