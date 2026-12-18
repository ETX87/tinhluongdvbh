-- Dot S2 (2026-12-17): tien do pha phat sinh (buoc B13 / B15). Logic: backend/src/routes/doPha.ts.
-- Chu he thong chot 17/12/2026: tien do pha DA DUYET cong vao cot "phi di chuyen" (di chuyen sau KPI, khong nhan KPI) cua bang luong.
CREATE TABLE do_pha (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ky TEXT NOT NULL,                     -- ky luong (thang ca hoan thanh)
  ca_id TEXT NOT NULL, ktv_id TEXT NOT NULL,
  nhom TEXT NOT NULL DEFAULT 'LN',      -- 'LN' | 'DH' (ca thuoc bang luong nao)
  so_tien REAL NOT NULL,
  mo_ta TEXT,                           -- vd "Đò Cát Lái 2 lượt"
  bang_chung TEXT,                      -- link anh ve / bien lai
  muc INTEGER NOT NULL,                 -- 1: < 50K · 2: < 200K · 3: >= 200K (nguong: hang_so_do_pha)
  trang_thai TEXT NOT NULL DEFAULT 'cho_duyet',   -- 'cho_duyet' | 'da_duyet' | 'tu_choi'
  tao_boi TEXT NOT NULL, tao_luc TEXT NOT NULL,
  duyet_boi TEXT, duyet_luc TEXT, ly_do_tu_choi TEXT
);
CREATE INDEX idx_do_pha_ky ON do_pha(ky, ktv_id);
