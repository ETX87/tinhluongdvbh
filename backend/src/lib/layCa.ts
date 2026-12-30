/** Lay ca cua ky: keo ca DVBH + gio cho linh kien + ghi log / moc / nhat ky. Dung chung cho nut "Lay ca" va luong tu chay. Nem ma loi */
import type { Env } from "../types";
import { nowVN } from "./ky";
import { keoCaKy, type KqKeoCa } from "./keoCa";
import { capNhatChoLk } from "./choLinhKien";
import { ghiNhatKy } from "./nhatKy";

const LA_MA = /^[A-Z0-9_]+$/;
export async function layCaKy(env: Env, ky: string, ai: string, choGiam = false, lyDo: string | null = null): Promise<KqKeoCa & { cho_lk?: unknown }> {
  const db = env.DB, luc = nowVN(), log = (n: number, kq: string) => db.prepare("INSERT INTO dong_bo_log (ky, nguon, luc, boi, so_dong, ket_qua) VALUES (?, 'dvbh', ?, ?, ?, ?)").bind(ky, luc, ai, n, kq).run();
  try {
    const k = await keoCaKy(env, ky, choGiam);
    if (k.trang_thai === "cho_xac_nhan") { await log(k.so_ca, `Chờ xác nhận: lần trước ${k.cu} ca`); return k; }
    await log(k.so_ca, "ok");
    // gio cho linh kien (KPI): app Linh kien loi thi van giu ca vua lay, bao lai de lay lai
    const lk = await capNhatChoLk(env, ky).catch((e) => { const m = String((e as Error).message); if (!LA_MA.test(m)) console.error("cho linh kien", ky, m); return { loi: LA_MA.test(m) ? m : "LINHKIEN_LOI" }; });
    await db.prepare("INSERT OR IGNORE INTO ky_moc (ky, moc, xong_luc, xong_boi, ghi_chu) VALUES (?, 'nhan_du_lieu', ?, ?, 'Đồng bộ DVBH')").bind(ky, luc, ai).run();
    await ghiNhatKy(db, { nguoi: ai, hanh_dong: "Kéo ca từ DVBH", ky, sau: { ...k, cho_lk: lk }, ly_do: lyDo });
    return { ...k, cho_lk: lk };
  } catch (e) {
    const ma = String((e as Error).message), biet = LA_MA.test(ma);
    if (!biet) console.error("keo ca DVBH", ky, ma);
    await log(0, ma.slice(0, 200));
    throw new Error(biet ? ma : "DVBH_LOI");
  }
}
