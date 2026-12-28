-- KPI tinh tu ca (backend/src/lib/kpiNguon.ts). Gio cho linh kien / gui kho: tru khoi thoi gian xu ly khi tinh dung han, 24h, RTAT (khong anh huong thuong ca - cot gio_tru rieng).
ALTER TABLE danh_gia_ca ADD COLUMN cho_lk_gio REAL;
