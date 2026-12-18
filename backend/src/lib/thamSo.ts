/**
 * Ten khoa trong ma_dich_vu.don_gia (JSON) - theo cot sheet "Bang ma goc" file "Phan nhom san pham, ma dich vu..." (cot 11 -> 35).
 * Nguon dinh nghia DUY NHAT: scripts/nap_t10.py dung cung danh sach nay (DON_GIA), FE hien cot theo DON_GIA_NHAN.
 */
export const DON_GIA_NHAN: [string, string][] = [
  ["gia_san_hn", "Giá sàn HN"], ["gia_san_hcm", "Giá sàn HCM"],
  ["bh_ctv_gross", "BH · CTV (Gross)"], ["bh_phap_nhan", "BH · Pháp nhân (-VAT)"], ["bh_cong_vuot_ktv", "BH · Công vượt KTV"],
  ["bh_he_so_thuong", "BH · Hệ số thưởng"], ["bh_muc_thuong", "BH · Mức thưởng"],
  ["b2b_ctv_hn_cong", "B2B CTV HN · công ca"], ["b2b_ctv_hn_thuong", "B2B CTV HN · thưởng"], ["b2b_ctv_hn_tong", "B2B CTV HN · tổng"],
  ["b2b_ctv_hcm_cong", "B2B CTV HCM · công ca"], ["b2b_ctv_hcm_thuong", "B2B CTV HCM · thưởng"], ["b2b_ctv_hcm_tong", "B2B CTV HCM · tổng"],
  ["b2b_pn_hn_cong", "B2B PN HN · công ca"], ["b2b_pn_hn_thuong", "B2B PN HN · thưởng"], ["b2b_pn_hn_tong", "B2B PN HN · tổng"],
  ["b2b_pn_hcm_cong", "B2B PN HCM · công ca"], ["b2b_pn_hcm_thuong", "B2B PN HCM · thưởng"], ["b2b_pn_hcm_tong", "B2B PN HCM · tổng"],
  ["ns_giao_lap", "NS · Giao lắp"], ["ns_lap_ko_giao", "NS · Lắp không giao"], ["ns_nhieu_may", "NS · Nhiều máy"], ["ns_sctk", "NS · SCTK"],
  ["gia_eu_hn", "Giá EU HN (-VAT)"], ["gia_eu_hcm", "Giá EU HCM (-VAT)"],
];
