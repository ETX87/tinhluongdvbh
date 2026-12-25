/**
 * KEO DON Q3 (BRD buoc 2): Lada -> bang q3_don. Ghi 1 lan trong 1 giao dich sau khi keo DU ca ky; loi giua chung -> giu nguyen du lieu cu.
 * So don giam qua nguong (chinh sach canh_bao.don_giam) -> KHONG ghi, trang thai cho_xac_nhan, nguoi bam xac nhan moi ghi.
 */
import type { Env } from "../types";
import { kyCong, kyKhoa, nowVN } from "./ky";
import { napChinhSach } from "./chinhSachQ3";
import { keoDonKy, type DonLada } from "./lada";

const TOI_THIEU_SO_SANH = 20, PHUT_TREO = 10;
export interface KqKeo { trang_thai: "ok" | "loi" | "cho_xac_nhan" | "ban"; so_don?: number; them?: number; doi?: number; mat?: number; cu?: number; loi?: string }
const lui = (phut: number) => new Date(Date.now() + 7 * 3600_000 - phut * 60_000).toISOString().slice(0, 19).replace("T", " ");

export async function keoQ3(env: Env, ky: string, boi: string, choGiam = false): Promise<KqKeo> {
  const db = env.DB;
  if (await kyKhoa(db, ky)) return { trang_thai: "loi", loi: "KY_DA_KHOA" };
  const cs = await napChinhSach(db, ky);
  if (!cs) return { trang_thai: "loi", loi: "CHUA_CO_CHINH_SACH" };
  // chan 2 luot cung chay (lich + nguoi bam); luot treo qua PHUT_TREO coi nhu chet
  const mo = await db.prepare(`INSERT INTO q3_lan_keo (ky, bat_dau, boi, trang_thai) SELECT ?1, ?2, ?3, 'dang_chay' WHERE NOT EXISTS (SELECT 1 FROM q3_lan_keo WHERE ky = ?1 AND trang_thai = 'dang_chay' AND bat_dau > ?4)`)
    .bind(ky, nowVN(), boi, lui(PHUT_TREO)).run();
  if (!mo.meta.changes) return { trang_thai: "ban" };
  const lan = mo.meta.last_row_id;
  const dong = (tt: string, x: Partial<KqKeo> = {}, chiTiet: string | null = null) => db.prepare("UPDATE q3_lan_keo SET trang_thai = ?, xong_luc = ?, so_don = ?, them = ?, doi = ?, mat = ?, chi_tiet = ? WHERE id = ?")
    .bind(tt, nowVN(), x.so_don ?? null, x.them ?? null, x.doi ?? null, x.mat ?? null, chiTiet, lan);
  try {
    const { vung, nguon_lead, canh_bao } = cs.du_lieu;
    const ds = await keoDonKy(env, ky, [...vung.bac.tinh, ...vung.nam.tinh], nguon_lead), luc = nowVN();
    const cu = new Map(((await db.prepare("SELECT id_lada, ma_ca, tai_khoan, ktv, tinh, ngay_hen, ngay_chot, nguon_lead, loai_lead, san_pham, tong, con FROM q3_don WHERE ky = ?").bind(ky).all()).results as any[]).map((x) => [x.id_lada as string, x]));
    const con = [...cu.values()].filter((x) => x.con).length;
    const gon = (x: DonLada) => ({ id_lada: x.id_lada, ma_ca: x.ma_ca, tai_khoan: x.tai_khoan, ktv: x.ktv, tinh: x.tinh, ngay_hen: x.ngay_hen, ngay_chot: x.ngay_chot, nguon_lead: x.nguon_lead, loai_lead: x.loai_lead, san_pham: JSON.stringify(x.san_pham), tong: x.tong });
    const moi = ds.map(gon), co = new Set(moi.map((x) => x.id_lada));
    const them = moi.filter((x) => !cu.has(x.id_lada)), doi = moi.filter((x) => { const c = cu.get(x.id_lada); return c && (!c.con || Object.entries(x).some(([k, v]) => (c[k] ?? null) !== (v ?? null))); });
    const mat = [...cu.values()].filter((x) => x.con && !co.has(x.id_lada)).map((x) => x.id_lada as string);
    const kq = { so_don: moi.length, them: them.length, doi: doi.length, mat: mat.length };
    if (!choGiam && con >= TOI_THIEU_SO_SANH && moi.length < con * (1 - canh_bao.don_giam)) {
      await dong("cho_xac_nhan", kq, `Lần trước ${con} đơn, lần này ${moi.length}`).run();
      return { trang_thai: "cho_xac_nhan", cu: con, ...kq };
    }
    const ghi = [...them, ...doi], st: D1PreparedStatement[] = [];
    for (let i = 0; i < ghi.length; i += 200) st.push(db.prepare(`INSERT INTO q3_don (ky, id_lada, ma_ca, tai_khoan, ktv, tinh, ngay_hen, ngay_chot, nguon_lead, loai_lead, san_pham, tong, con, them_luc)
      SELECT ?1, json_extract(value,'$.id_lada'), json_extract(value,'$.ma_ca'), json_extract(value,'$.tai_khoan'), json_extract(value,'$.ktv'), json_extract(value,'$.tinh'), json_extract(value,'$.ngay_hen'), json_extract(value,'$.ngay_chot'),
      json_extract(value,'$.nguon_lead'), json_extract(value,'$.loai_lead'), json_extract(value,'$.san_pham'), json_extract(value,'$.tong'), 1, ?2 FROM json_each(?3) WHERE true
      ON CONFLICT (ky, id_lada) DO UPDATE SET ma_ca = excluded.ma_ca, tai_khoan = excluded.tai_khoan, ktv = excluded.ktv, tinh = excluded.tinh, ngay_hen = excluded.ngay_hen, ngay_chot = excluded.ngay_chot, nguon_lead = excluded.nguon_lead,
      loai_lead = excluded.loai_lead, san_pham = excluded.san_pham, tong = excluded.tong, con = 1, doi_luc = ?2`).bind(ky, luc, JSON.stringify(ghi.slice(i, i + 200))));
    if (mat.length) st.push(db.prepare("UPDATE q3_don SET con = 0, doi_luc = ? WHERE ky = ? AND id_lada IN (SELECT value FROM json_each(?))").bind(luc, ky, JSON.stringify(mat)));
    await db.batch([...st, dong("ok", kq)]);
    return { trang_thai: "ok", ...kq };
  } catch (e) {
    const l = String((e as Error)?.message ?? e).slice(0, 300);
    console.error("keo Q3", ky, l);
    await dong("loi", {}, l).run();
    return { trang_thai: "loi", loi: l };
  }
}

/** Lich (cron moi phut): 06:15-06:59 gio VN, moi ngay 1 lan / ky, loi thi thu lai toi da 3 luot. Thang nay + thang truoc (toi ngay 15, khi con chua duyet / khoa). */
export async function lichKeoQ3(env: Env) {
  const luc = nowVN(), gio = luc.slice(11, 16), hom = luc.slice(0, 10);
  if (gio < "06:15" || gio > "06:59" || !env.CENTER3T_API_TOKEN) return;
  const nay = hom.slice(0, 4) + hom.slice(5, 7);
  for (const ky of Number(hom.slice(8)) <= 15 ? [kyCong(nay, -1), nay] : [nay]) {
    const l = (await env.DB.prepare("SELECT trang_thai, COUNT(*) AS n FROM q3_lan_keo WHERE ky = ? AND boi = 'Máy' AND bat_dau >= ? GROUP BY trang_thai").bind(ky, hom).all()).results as { trang_thai: string; n: number }[];
    if (l.some((x) => x.trang_thai !== "loi") || (l[0]?.n ?? 0) >= 3) continue;
    if ((await kyKhoa(env.DB, ky)) || !(await napChinhSach(env.DB, ky))) continue;
    return void (await keoQ3(env, ky, "Máy"));       // moi phut 1 ky
  }
}
