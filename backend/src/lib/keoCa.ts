/**
 * KEO CA DVBH -> ca_ky -> danh_gia_ca. Nguon dinh nghia DUY NHAT cua: ca nao lay, ai la nguoi lam, cot nao cua danh_gia_ca lay tu DVBH.
 *  - Quy tac nam trong bang_tra 'nguon_dvbh' cua phien ban tham so (sua tren man Tham so), KHONG viet ma nguoi vao day (kho cong khai).
 *  - Keo lai: chi doi cot NGUON (COT_NGUON); ket qua ra soat + danh sach nhap tay cua ca giu nguyen. Ca khong con tren DVBH -> bo khoi ky.
 *  - Chi ghi khi keo DU moi trang; so ca giam qua nguong -> khong ghi, cho nguoi xac nhan (giong keo don Q3).
 */
import type { Env } from "../types";
import { khoangKy, nowVN } from "./ky";
import { chuanCa, cauGhiCa, idKtv, keoCaDvbh, keoHenLich, type CaDvbh } from "./dvbh";

export interface QuyTacNguon { tien_do_tinh: string[]; hinh_thuc_khong_tinh: string[]; tai_khoan_chung: string[]; gan_ve: string[]; doi_loi: string[]; doi_loi_co_lk: string[]; giam_toi_da: number }
export const QUY_TAC_MAC_DINH: QuyTacNguon = {
  tien_do_tinh: ["Hoàn thành XLSC"],
  hinh_thuc_khong_tinh: ["Gọi điện tư vấn"],   // khong di hien truong: khong tinh luong, khong tinh KPI. T10 (1.396 ca) + T11/2026 (1.648 ca): file tay khong co ca nao loai nay
  tai_khoan_chung: [],      // tai khoan dung chung: nguoi lam = cot "KTV trien khai". CHI tai khoan trong danh sach moi doc cot nay
  gan_ve: [],               // "tai khoan phu=ID bang luong"
  doi_loi: ["Không có lỗi=Không lỗi kỹ thuật (tư vấn / khách quan / lắp đặt / bảo dưỡng)"],   // "luu y loi" kieu moi cua DVBH = khoa trong bang loi_lk (-> Khảo sát)
  doi_loi_co_lk: ["Không có lỗi=Máy không lỗi"],      // uu tien khi ca co doanh thu linh kien (-> Bảo hành tại nhà). T10/2026: 2 quy tac nay dung ~81% so ca "Không có lỗi"
  giam_toi_da: 0.1,
};
const low = (v: unknown) => (v == null ? "" : String(v).trim().toLowerCase());

export async function napQuyTac(db: D1Database, pb: string): Promise<QuyTacNguon> {
  const rs = (await db.prepare("SELECT khoa, gia_tri FROM bang_tra WHERE ky_hieu_luc = ? AND bang = 'nguon_dvbh'").bind(pb).all()).results as { khoa: string; gia_tri: string }[];
  if (rs.length < Object.keys(QUY_TAC_MAC_DINH).length) await db.batch(Object.entries(QUY_TAC_MAC_DINH).map(([k, v]) => db.prepare("INSERT OR IGNORE INTO bang_tra (ky_hieu_luc, bang, khoa, gia_tri) VALUES (?, 'nguon_dvbh', ?, ?)").bind(pb, k, JSON.stringify(v))));
  return { ...QUY_TAC_MAC_DINH, ...Object.fromEntries(rs.map((x) => [x.khoa, JSON.parse(x.gia_tri)])) };
}
/** Nguoi lam tinh luong cua 1 ca */
export function nguoiLam(c: Pick<CaDvbh, "ky_thuat_vien" | "ktv_trien_khai">, q: QuyTacNguon): string | null {
  let id = idKtv(c.ky_thuat_vien);
  if (id && q.tai_khoan_chung.some((x) => low(x) === low(id))) id = idKtv(c.ktv_trien_khai) ?? id;
  const g = q.gan_ve.find((x) => low(x.split("=")[0]) === low(id));
  return g ? g.split("=")[1]?.trim() || id : id;
}
/** Dieu hoa = ten san pham co "dieu hoa", tru quat dieu hoa (T10/2026: dung 17.756/17.756 ca) */
export const laDieuHoa = (sanPham: string | null) => { const s = low(sanPham).normalize("NFC"); return /điều (hòa|hoà)/.test(s) && !/quạt điều (hòa|hoà)/.test(s); };

/** "Luu y thong tin loi" cua DVBH -> dung khoa bang loi_lk. He moi ghi "A — B" (bang: "[A] B") va noi nhieu nguyen nhan bang ";" (lay nguyen nhan dau co trong bang).
 *  Khong tra duoc -> giu nguyen chu goc (may de xuat se dua ca vao danh sach ra). Cau goc luon con o ca_ky. */
export function chuanLoi(s: string | null, bang: Set<string>, q: QuyTacNguon, coLk = false): string | null {
  const g = (s ?? "").replace(/\s+/g, " ").trim();
  if (!g || bang.has(low(g))) return s;
  const thu = (x: string) => { const m = x.match(/^(.+?) — (.+)$/), a = [...(coLk ? q.doi_loi_co_lk : []), ...q.doi_loi].find((z) => low(z.split("=")[0]) === low(x))?.split("=")[1]?.trim(); return [x, m ? `[${m[1]}] ${m[2]}` : null, a].find((z) => z && bang.has(low(z))) ?? null; };
  const ca = thu(g);
  if (ca) return ca;
  for (const x of g.split(/\s*;\s*/)) { const v = thu(x); if (v) return v; }
  return s;
}

/** Cot danh_gia_ca lay tu DVBH / danh ba: keo lai thi ghi de */
export const COT_NGUON = ["ktv_id", "loai_nguoi", "dhkk", "do_uu_tien", "khach_khoa", "loai_yeu_cau", "nhom_yeu_cau", "phi_dv", "dt_sp", "dt_lk", "hoan_thanh", "tiep_nhan", "tinh", "huyen", "xa", "san_pham",
  "luu_y_lk", "cach_xu_ly", "hinh_thuc_bh", "ly_do_qua_han"] as const;
type CaGon = ReturnType<typeof chuanCa>;
export function dongDanhGia(c: CaGon, loai: string | null, loi: string | null = c.luu_y_lk) {
  return { ky: c.ky, id: c.id, ktv_id: c.ktv_id, loai_nguoi: loai, dhkk: laDieuHoa(c.san_pham) ? "ĐHKK" : "Không", do_uu_tien: c.muc_do ?? "Cao", khach_khoa: c.khach_khoa ?? `ca:${c.id}`,   // khong biet khach -> coi la khach rieng
    loai_yeu_cau: c.loai_yeu_cau, nhom_yeu_cau: c.nhom_yeu_cau, phi_dv: c.dt_dv, dt_sp: c.dt_sp, dt_lk: c.dt_lk, hoan_thanh: c.hoan_thanh, tiep_nhan: c.tiep_nhan, tinh: c.tinh, huyen: c.huyen, xa: c.xa,
    san_pham: c.san_pham, luu_y_lk: loi, cach_xu_ly: c.cach_xu_ly, hinh_thuc_bh: c.hinh_thuc_bh, ly_do_qua_han: c.ly_do_qua_han };
}

export interface KqKeoCa { trang_thai: "ok" | "cho_xac_nhan"; so_ca: number; cu: number; them?: number; doi?: number; bo?: number; bo_da_ra?: string[]; bo_qua_tien_do?: number; bo_qua_hinh_thuc?: number; thieu_nguoi?: number; khong_co_danh_ba?: { id: string; so_ca: number }[]; cho_xac_nhan_loai?: { id: string; so_ca: number }[]; thieu_xa?: number; la_loi?: number; kpi_dvbh?: { hai_long: number; lap: number | null; hen_lich: number | null } }
export async function keoCaKy(env: Env, ky: string, choGiam = false): Promise<KqKeoCa> {
  const db = env.DB, k = await db.prepare("SELECT tham_so_ky FROM ky_luong WHERE ky = ?").bind(ky).first<{ tham_so_ky: string | null }>();
  if (!k) throw new Error("KY_CHUA_MO");
  if (!k.tham_so_ky) throw new Error("CHUA_CO_THAM_SO");
  const cuRs = (await db.prepare(`SELECT id, nguon, trang_thai_ra, ra_luc, sua_luc, ${COT_NGUON.join(", ")} FROM danh_gia_ca WHERE ky = ?`).bind(ky).all()).results as Record<string, any>[];
  if (cuRs.some((x) => x.nguon === "excel")) throw new Error("KY_NAP_TU_FILE");       // ky doi chung (T10): khong de so da chot
  const q = await napQuyTac(db, k.tham_so_ky), luc = nowVN(), [tu, den] = khoangKy(ky), goc = await keoCaDvbh(env, tu, den), hen = await keoHenLich(env, tu.slice(0, 7));
  const xong = goc.filter((x) => q.tien_do_tinh.some((t) => low(t) === low(x.tien_do_hoan_thanh)));
  const lay = xong.filter((x) => !q.hinh_thuc_khong_tinh.some((t) => low(t) === low(x.hinh_thuc_bao_hanh)));
  const soCu = (await db.prepare("SELECT COUNT(*) AS n FROM ca_ky WHERE ky = ?").bind(ky).first<{ n: number }>())?.n ?? 0;
  if (!lay.length) throw new Error("DVBH_KHONG_CO_CA");
  if (!choGiam && soCu >= 100 && lay.length < soCu * (1 - q.giam_toi_da)) return { trang_thai: "cho_xac_nhan", so_ca: lay.length, cu: soCu };
  const ns = new Map(((await db.prepare("SELECT id, loai, cho_xac_nhan FROM nhan_su").all()).results as { id: string; loai: string | null; cho_xac_nhan: number }[]).map((x) => [low(x.id), x]));
  const la = new Map<string, number>(), cxn = new Map<string, number>();
  const ca = lay.map((x) => { const id = nguoiLam(x, q), n = ns.get(low(id)); if (id && !n) la.set(id, (la.get(id) ?? 0) + 1); if (n && (n.cho_xac_nhan || !n.loai)) cxn.set(n.id, (cxn.get(n.id) ?? 0) + 1); const c = chuanCa(x, ky, luc, n?.id ?? id); if (x.lap_ktv) { const l = nguoiLam({ ky_thuat_vien: x.lap_ktv, ktv_trien_khai: x.ktv_trien_khai }, q); c.lap_ktv_id = ns.get(low(l))?.id ?? l; } return c; });
  // hen lich: gan tai khoan chung / phu ve nguoi nhan luong roi cong lai
  const hl = new Map<string, { u: string; t: number; n: number; g: number }>();
  for (const x of hen ?? []) { const id = nguoiLam(x, q); if (!id) continue; const u = ns.get(low(id))?.id ?? id, v = hl.get(low(u)) ?? { u, t: 0, n: 0, g: 0 }; v.t += x.tiep_nhan; v.n += x.nghi_ngo_120; v.g += x.goi_hen_duoc; hl.set(low(u), v); }
  const bang = new Set(((await db.prepare("SELECT khoa FROM bang_tra WHERE ky_hieu_luc = ? AND bang = 'loi_lk'").bind(k.tham_so_ky).all()).results as { khoa: string }[]).map((x) => low(x.khoa)));
  const dg = ca.map((c) => dongDanhGia(c, ns.get(low(c.ktv_id))?.loai ?? null, chuanLoi(c.luu_y_lk, bang, q, c.dt_lk > 0)));
  const cu = new Map(cuRs.map((x) => [x.id as string, x])), co = new Set(dg.map((x) => x.id));
  const them = dg.filter((x) => !cu.has(x.id)), doi = dg.filter((x) => { const c = cu.get(x.id); return c && COT_NGUON.some((z) => ((x as any)[z] ?? null) !== (c[z] ?? null)); }), bo = cuRs.filter((x) => !co.has(x.id));
  const COT = ["ky", "id", ...COT_NGUON];
  const ghi = `INSERT INTO danh_gia_ca (${COT.join(", ")}, loai_tru, loai_tru_goc, nguon) SELECT ${COT.map((c) => `json_extract(value,'$.${c}')`).join(", ")}, 'Không', 'Không', 'may' FROM json_each(?) WHERE true
    ON CONFLICT (ky, id) DO UPDATE SET ${COT_NGUON.map((c) => `${c} = excluded.${c}`).join(", ")}`;
  const st = cauGhiCa(db, ky, ca), ds = [...them, ...doi];
  for (let i = 0; i < ds.length; i += 500) st.push(db.prepare(ghi).bind(JSON.stringify(ds.slice(i, i + 500))));
  if (bo.length) st.push(db.prepare("DELETE FROM danh_gia_ca WHERE ky = ? AND id IN (SELECT value FROM json_each(?))").bind(ky, JSON.stringify(bo.map((x) => x.id))));
  if (hen) st.push(db.prepare("DELETE FROM hen_lich_ky WHERE ky = ?").bind(ky), db.prepare("INSERT INTO hen_lich_ky (ky, ktv_id, tiep_nhan, nghi_ngo, goi_duoc) SELECT ?1, json_extract(value,'$.u'), json_extract(value,'$.t'), json_extract(value,'$.n'), json_extract(value,'$.g') FROM json_each(?2)").bind(ky, JSON.stringify([...hl.values()])));
  await db.batch(st);                                                                   // 1 giao dich: ca_ky va danh_gia_ca luon khop nhau
  return { trang_thai: "ok", so_ca: ca.length, cu: soCu, them: them.length, doi: doi.length, bo: bo.length, bo_da_ra: bo.filter((x) => (x.trang_thai_ra && x.trang_thai_ra !== "tu_chot") || x.sua_luc).map((x) => x.id as string).slice(0, 200), bo_qua_tien_do: goc.length - xong.length, bo_qua_hinh_thuc: xong.length - lay.length,
    thieu_nguoi: ca.filter((x) => !x.ktv_id).length, khong_co_danh_ba: [...la].map(([id, so_ca]) => ({ id, so_ca })).sort((a, b) => b.so_ca - a.so_ca).slice(0, 50), cho_xac_nhan_loai: [...cxn].map(([id, so_ca]) => ({ id, so_ca })).sort((a, b) => b.so_ca - a.so_ca).slice(0, 50), thieu_xa: ca.filter((x) => !x.xa).length, la_loi: dg.filter((x) => !bang.has(low(x.luu_y_lk))).length,
    kpi_dvbh: { hai_long: ca.filter((x) => x.hai_long).length, lap: ca.some((x) => x.lap_ra_soat != null) ? ca.filter((x) => x.lap_loi).length : null, hen_lich: hen ? hl.size : null } };
}
