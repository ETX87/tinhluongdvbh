-- Han xac nhan ca may chua chac (backend/src/lib/choXacNhan.ts). Het han: trang_thai_ra = 'tu_chot' (tinh theo de xuat). NULL = chua chay may de xuat.
ALTER TABLE ky_luong ADD COLUMN han_xac_nhan TEXT;
