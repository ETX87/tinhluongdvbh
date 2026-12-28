/**
 * CA CHO XAC NHAN = ca may danh dau can_ra, chua ai xac nhan. Het han -> 'tu_chot': tinh theo de xuat cua may, ghi ro de tra lai.
 * Ca thieu km / may khong co de xuat (vd dieu hoa loi la) KHONG tu chot (khong co so de tinh), nam lai trong danh sach. Ky nap tu file da chot (nguon = 'excel') khong dung toi.
 */
import { hanMoc, MOC, nowVN } from "./ky";

const CHO = "nguon <> 'excel' AND can_ra IS NOT NULL AND trang_thai_ra IS NULL";
const DU_SO = "km IS NOT NULL AND phan_loai IS NOT NULL AND su_vu_1 IS NOT NULL";
export const LY_DO_TU_CHOT = "Tự chốt do hết hạn xác nhận";
const cuoiNgay = (ngay: string) => `${ngay} 23:59:59`;

/** Han mac dinh = han moc Ra ngoai le; ky chay muon thi con it nhat 2 ngay de nguoi xem */
export function hanMacDinh(ky: string): string {
  const toiThieu = new Date(Date.now() + (7 + 48) * 3600_000).toISOString().slice(0, 10), han = hanMoc(ky, MOC.find((m) => m.k === "ra_ngoai_le")!.han);
  return cuoiNgay(han > toiThieu ? han : toiThieu);
}
export const datHanNeuChua = (db: D1Database, ky: string) => db.prepare("UPDATE ky_luong SET han_xac_nhan = ? WHERE ky = ? AND han_xac_nhan IS NULL").bind(hanMacDinh(ky), ky).run();

export async function demCho(db: D1Database, ky: string): Promise<{ han: string | null; cho: number; thieu_so: number; tu_chot: number }> {
  const x = await db.prepare(`SELECT (SELECT han_xac_nhan FROM ky_luong WHERE ky = ?1) AS han, COALESCE(SUM(${CHO}), 0) AS cho, COALESCE(SUM(${CHO} AND NOT (${DU_SO})), 0) AS thieu_so, COALESCE(SUM(trang_thai_ra = 'tu_chot'), 0) AS tu_chot
    FROM danh_gia_ca WHERE ky = ?1`).bind(ky).first<{ han: string | null; cho: number; thieu_so: number; tu_chot: number }>();
  return x!;
}
/** Chot cac ca da het han cua 1 ky. Chua het han / ky khoa -> khong lam gi */
export async function tuChot(db: D1Database, ky: string): Promise<number> {
  const luc = nowVN();
  const r = await db.prepare(`UPDATE danh_gia_ca SET trang_thai_ra = 'tu_chot', ra_boi = 'Máy', ra_luc = ?2, ly_do = ?3 WHERE ky = ?1 AND ${CHO} AND ${DU_SO}
    AND EXISTS (SELECT 1 FROM ky_luong WHERE ky = ?1 AND han_xac_nhan < ?2) AND NOT EXISTS (SELECT 1 FROM ky_moc WHERE ky = ?1 AND moc = 'chi_khoa' AND xong_luc IS NOT NULL)`).bind(ky, luc, LY_DO_TU_CHOT).run();
  const n = r.meta.changes ?? 0;
  if (n) await db.prepare("INSERT INTO nhat_ky (luc, nguoi, hanh_dong, ky, sau, ly_do) VALUES (?, 'Máy', 'Tự chốt ca chờ xác nhận', ?, ?, ?)").bind(luc, ky, JSON.stringify({ so_ca: n }), LY_DO_TU_CHOT).run();
  return n;
}
/** Doi han; ca may da tu chot quay lai cho xac nhan */
export async function giaHan(db: D1Database, ky: string, ngay: string): Promise<number> {
  const rs = await db.batch([
    db.prepare("UPDATE ky_luong SET han_xac_nhan = ? WHERE ky = ?").bind(cuoiNgay(ngay), ky),
    db.prepare("UPDATE danh_gia_ca SET trang_thai_ra = NULL, ra_boi = NULL, ra_luc = NULL, ly_do = NULL WHERE ky = ? AND trang_thai_ra = 'tu_chot'").bind(ky),
  ]);
  return rs[1].meta.changes ?? 0;
}
/** Cron: 15 phut 1 lan, chi ky da qua han va chua khoa */
export async function lichTuChot(env: { DB: D1Database }) {
  const luc = nowVN();
  if (+luc.slice(14, 16) % 15) return;
  const ds = (await env.DB.prepare("SELECT ky FROM ky_luong k WHERE han_xac_nhan < ? AND NOT EXISTS (SELECT 1 FROM ky_moc m WHERE m.ky = k.ky AND m.moc = 'chi_khoa' AND m.xong_luc IS NOT NULL)").bind(luc).all()).results as { ky: string }[];
  for (const x of ds) { const n = await tuChot(env.DB, x.ky); if (n) console.log("tu chot", x.ky, n); }
}
