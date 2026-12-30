/**
 * LUONG TU CHAY: nhan su -> lay ca -> may de xuat -> tinh luong (gom KPI), khong can ai bam. Nguoi sua / bo sung sau thi may tu tinh lai.
 *  - Moi ky 1 dong o bang tu_dong. Cron moi phut chay DUNG 1 buoc cua 1 ky; loi thi thu lai cham dan, loi buoc nao dung o buoc do.
 *  - Nguoi sua (routes/api.ts goi yeuCauTinhLai) -> sau 1 phut khong ai sua them thi chay lai tu buoc can thiet. Ket qua nguoi da sua luon duoc giu.
 *  - Moi ngay 05:00 keo lai ca cua ky chua chot bo phan, het thang chua qua 45 ngay. Ky khoa -> khong dung toi.
 */
import type { Env } from "../types";
import { khoangKy, nowVN } from "./ky";
import { layCaKy } from "./layCa";
import { layNhanSu } from "../routes/nhanSu";
import { chayDeXuat } from "../routes/raSoat";
import { tinhLuongKy } from "../routes/luong";

export const BUOC_TU_DONG = [{ k: "nhan_su", l: "Nhân sự" }, { k: "lay_ca", l: "Lấy ca" }, { k: "de_xuat", l: "Máy đánh giá" }, { k: "tinh_luong", l: "KPI + lương" }] as const;
export type Buoc = (typeof BUOC_TU_DONG)[number]["k"];
const TT = BUOC_TU_DONG.map((x) => x.k) as string[];
const CHO_GIAY = 60, KHOA_PHUT = 10, GIO_KEO = "05:00", SO_NGAY_KEO = 45, TOI_DA_LOI = 8;
const lui = (giay: number) => new Date(Date.now() + (7 * 3600 - giay) * 1000).toISOString().slice(0, 19).replace("T", " ");
const CHUA_KHOA = "NOT EXISTS (SELECT 1 FROM ky_moc m WHERE m.ky = tu_dong.ky AND m.moc = 'chi_khoa' AND m.xong_luc IS NOT NULL)";

/** Duong GHI nao thi phai chay lai tu buoc nao. Khong co trong danh sach -> khong anh huong so luong */
export function buocCanChay(duong: string): Buoc | null {
  if (/^\/(tham-so|nhan-su)(\/|$)/.test(duong) || /^\/ky\/\d{6}\/dong-bo-dvbh$/.test(duong)) return "de_xuat";
  if (/^\/(ra-soat|khoan|do-pha|ds-ca|the-phat)(\/|$)/.test(duong) || /^\/ky\/\d{6}\/(kpi|han-xac-nhan|de-xuat)/.test(duong) || /^\/q3-duyet\/(duyet|bo)$/.test(duong)) return "tinh_luong";
  return null;
}
export const batTuDong = (db: D1Database, ky: string, buoc: Buoc = "nhan_su") =>
  db.prepare("INSERT INTO tu_dong (ky, buoc) VALUES (?1, ?2) ON CONFLICT (ky) DO UPDATE SET bat = 1, buoc = ?2, hen_luc = NULL, dang_tu = NULL, so_loi = 0, loi = NULL").bind(ky, buoc).run();
/** ky = null: thay doi dung chung (tham so, nhan su) -> moi ky dang bat va chua khoa */
export async function yeuCauTinhLai(db: D1Database, ky: string | null, buoc: Buoc) {
  const som = `CASE yeu_cau ${TT.map((k, i) => `WHEN '${k}' THEN ${i}`).join(" ")} ELSE 99 END`;
  await db.prepare(`UPDATE tu_dong SET yeu_cau = CASE WHEN ${som} < ?2 THEN yeu_cau ELSE ?1 END, yeu_cau_luc = ?3 WHERE bat = 1 AND (?4 IS NULL OR ky = ?4) AND ${CHUA_KHOA}`).bind(buoc, TT.indexOf(buoc), nowVN(), ky).run();
}

async function chayBuoc(env: Env, ky: string, buoc: string): Promise<unknown> {
  if (buoc === "nhan_su") return layNhanSu(env, "Máy");
  if (buoc === "lay_ca") {
    const k = await layCaKy(env, ky, "Máy");
    if (k.trang_thai === "cho_xac_nhan") throw new Error("SO_CA_GIAM");      // giu du lieu cu, cho nguoi xem
    const { khong_co_danh_ba, cho_xac_nhan_loai, bo_da_ra, ...gon } = k;
    return { ...gon, khong_co_danh_ba: khong_co_danh_ba?.length ?? 0, cho_xac_nhan_loai: cho_xac_nhan_loai?.length ?? 0 };
  }
  if (buoc === "de_xuat") return chayDeXuat(env.DB, ky, "Máy");
  return tinhLuongKy(env.DB, ky, "Máy");
}

/** 1 lan goi = toi da 1 buoc. Tra ve buoc vua chay (de thu) */
export async function lichTuDong(env: Env): Promise<{ ky: string; buoc: string; loi: string | null } | null> {
  const db = env.DB, luc = nowVN(), treo = lui(KHOA_PHUT * 60);
  if (luc.slice(11, 16) === GIO_KEO) {
    const ds = (await db.prepare(`SELECT ky FROM tu_dong WHERE bat = 1 AND buoc IS NULL AND (keo_luc IS NULL OR keo_luc < ?) AND ${CHUA_KHOA} AND NOT EXISTS (SELECT 1 FROM ky_moc m WHERE m.ky = tu_dong.ky AND m.moc = 'chot_bo_phan' AND m.xong_luc IS NOT NULL)`).bind(luc.slice(0, 10)).all()).results as { ky: string }[];
    for (const x of ds) if (khoangKy(x.ky)[1] >= lui(SO_NGAY_KEO * 86400).slice(0, 10)) await batTuDong(db, x.ky);
  }
  await db.prepare(`UPDATE tu_dong SET buoc = yeu_cau, hen_luc = NULL, so_loi = 0, loi = NULL, yeu_cau = NULL, yeu_cau_luc = NULL WHERE bat = 1 AND buoc IS NULL AND yeu_cau IS NOT NULL AND yeu_cau_luc <= ?`).bind(lui(CHO_GIAY)).run();
  // khoa: ca he thong chi 1 buoc chay cung luc; luot treo qua KHOA_PHUT coi nhu da chet
  const x = await db.prepare(`UPDATE tu_dong SET dang_tu = ?1 WHERE ky = (SELECT ky FROM tu_dong WHERE bat = 1 AND buoc IS NOT NULL AND (hen_luc IS NULL OR hen_luc <= ?1) AND ${CHUA_KHOA} ORDER BY ky LIMIT 1)
    AND NOT EXISTS (SELECT 1 FROM tu_dong t WHERE t.dang_tu > ?2) RETURNING ky, buoc, so_loi`).bind(luc, treo).first<{ ky: string; buoc: string; so_loi: number }>();
  if (!x) return null;
  const dau = Date.now();
  try {
    const k = await chayBuoc(env, x.ky, x.buoc), sau = TT[TT.indexOf(x.buoc) + 1] ?? null, xong = nowVN();
    await db.prepare(`UPDATE tu_dong SET buoc = ?2, dang_tu = NULL, hen_luc = NULL, so_loi = 0, loi = NULL, keo_luc = CASE WHEN ?3 = 'lay_ca' THEN ?4 ELSE keo_luc END, xong_luc = CASE WHEN ?2 IS NULL THEN ?4 ELSE xong_luc END,
      ket_qua = json_set(ket_qua, '$.' || ?3, json(?5)) WHERE ky = ?1 AND dang_tu = ?6`).bind(x.ky, sau, x.buoc, xong, JSON.stringify({ luc: xong, giay: Math.round((Date.now() - dau) / 1000), ...(k as object) }), luc).run();
    return { ky: x.ky, buoc: x.buoc, loi: null };
  } catch (e) {
    const m = String((e as Error).message), ma = /^[A-Z0-9_]+$/.test(m) ? m : "LOI_HE_THONG", n = x.so_loi + 1;
    if (ma === "LOI_HE_THONG") console.error("tu dong", x.ky, x.buoc, m);
    // thu lai sau 2, 4, 8... phut (toi da 1 gio); qua TOI_DA_LOI lan thi 6 gio 1 lan
    const phut = n > TOI_DA_LOI ? 360 : Math.min(60, 2 ** n);
    await db.prepare("UPDATE tu_dong SET dang_tu = NULL, so_loi = ?2, loi = ?3, hen_luc = ?4 WHERE ky = ?1 AND dang_tu = ?5").bind(x.ky, n, ma, lui(-phut * 60), luc).run();
    return { ky: x.ky, buoc: x.buoc, loi: ma };
  }
}
