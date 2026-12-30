import { nowVN } from "./ky";

/** Ghi nhat ky thao tac (nguoi hoac "Máy") */
export async function ghiNhatKy(db: D1Database, x: { nguoi: string; hanh_dong: string; doi_tuong?: string | null; ky?: string | null; truoc?: unknown; sau?: unknown; ly_do?: string | null }) {
  await db.prepare("INSERT INTO nhat_ky (luc, nguoi, hanh_dong, doi_tuong, ky, truoc, sau, ly_do) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(nowVN(), x.nguoi, x.hanh_dong, x.doi_tuong ?? null, x.ky ?? null,
      x.truoc === undefined ? null : JSON.stringify(x.truoc), x.sau === undefined ? null : JSON.stringify(x.sau), x.ly_do ?? null).run();
}
