-- May hoc loai dich vu + su vu (backend/src/lib/hocDichVu.ts). phan_loai_may / su_vu_may van la ket qua quy tac (dau vao cua may hoc).
ALTER TABLE danh_gia_ca ADD COLUMN phan_loai_hoc TEXT;
ALTER TABLE danh_gia_ca ADD COLUMN su_vu_hoc TEXT;
ALTER TABLE danh_gia_ca ADD COLUMN tin_cay REAL;          -- 0..1: xac suat may hoc gan cho ket qua no chon
CREATE TABLE mo_hinh_dv (
  phien_ban TEXT PRIMARY KEY,                             -- ky moi nhat da hoc; ky K dung mo hinh moi nhat co phien_ban < K
  du_lieu TEXT NOT NULL, so_ca INTEGER NOT NULL, cac_ky TEXT NOT NULL, tao_luc TEXT NOT NULL, tao_boi TEXT NOT NULL
);
