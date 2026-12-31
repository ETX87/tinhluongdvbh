/**
 * KEO CA DVBH -> ca_ky -> danh_gia_ca. Nguon dinh nghia DUY NHAT cua: ca nao lay, ai la nguoi lam, cot nao cua danh_gia_ca lay tu DVBH.
 *  - Quy tac nam trong bang_tra 'nguon_dvbh' cua phien ban tham so (sua tren man Tham so), KHONG viet ma nguoi vao day (kho cong khai).
 *  - Keo lai: chi doi cot NGUON (COT_NGUON); ket qua ra soat + danh sach nhap tay cua ca giu nguyen. Ca khong con tren DVBH -> bo khoi ky.
 *  - Ca bi bo luc lay (chua hoan thanh, goi dien tu van) hoac tung co roi mat khoi DVBH: luu ma + ly do vao ca_bo_qua (lib/ketLuanCa.ts doc).
 *  - Chi ghi khi keo DU moi trang; so ca giam qua nguong -> khong ghi, cho nguoi xac nhan (giong keo don Q3).
 */
import type { Env } from "../types";
import { khoangKy, nowVN } from "./ky";
import { chuanCa, cauGhiCa, duyetCaDvbh, idKtv, keoHenLich, type CaDvbh } from "./dvbh";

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
  const db = env.DB, k = await db.prepare("SELECT tham_so_ky, EXISTS (SELECT 1 FROM danh_gia_ca WHERE ky = ?1 AND nguon = 'excel') AS tep, (SELECT COUNT(*) FROM ca_ky WHERE ky = ?1) AS cu FROM ky_luong WHERE ky = ?1").bind(ky).first<{ tham_so_ky: string | null; tep: number; cu: number }>();
  if (!k) throw new Error("KY_CHUA_MO");
  if (!k.tham_so_ky) throw new Error("CHUA_CO_THAM_SO");
  if (k.tep) throw new Error("KY_NAP_TU_FILE");       // ky doi chung (T10): khong de so da chot
  const luc = nowVN(), luot = `${luc}|${ky}|${crypto.randomUUID()}`, [tu, den] = khoangKy(ky), q = await napQuyTac(db, k.tham_so_ky);
  const [hen, nsRs, loiRs] = await Promise.all([keoHenLich(env, tu.slice(0, 7)), db.prepare("SELECT id, loai, cho_xac_nhan FROM nhan_su").all(), db.prepare("SELECT khoa FROM bang_tra WHERE ky_hieu_luc = ? AND bang = 'loi_lk'").bind(k.tham_so_ky).all()]);
  const ns = new Map((nsRs.results as { id: string; loai: string | null; cho_xac_nhan: number }[]).map((x) => [low(x.id), x])), bang = new Set((loiRs.results as { khoa: string }[]).map((x) => low(x.khoa)));
  const la = new Map<string, number>(), cxn = new Map<string, number>(), dem = { goc: 0, xong: 0, lay: 0, thieu_nguoi: 0, thieu_xa: 0, la_loi: 0, hai_long: 0, co_lap: false, lap: 0 };
  const bo = new Map<string, { id: string; l: "tien_do" | "hinh_thuc"; g: string | null; h: string | null }>();      // ca bo ngay luc lay: luu ma + ly do (bang ca_bo_qua), khong luu thong tin khach
  await db.prepare("DELETE FROM ca_tam WHERE luot < ?").bind(new Date(Date.now() + 6 * 3600_000).toISOString().slice(0, 19).replace("T", " ")).run();     // luot dut giua chung qua 1 gio
  try {
    await duyetCaDvbh(env, tu, den, async (rows) => {
      const ghi: { id: string; v: string }[] = [];
      for (const x of rows) {
        dem.goc++;
        if (!q.tien_do_tinh.some((t) => low(t) === low(x.tien_do_hoan_thanh))) { bo.set(x.id, { id: x.id, l: "tien_do", g: x.tien_do_hoan_thanh || null, h: x.thoi_gian_hoan_thanh }); continue; }
        dem.xong++;
        if (q.hinh_thuc_khong_tinh.some((t) => low(t) === low(x.hinh_thuc_bao_hanh))) { bo.set(x.id, { id: x.id, l: "hinh_thuc", g: x.hinh_thuc_bao_hanh, h: x.thoi_gian_hoan_thanh }); continue; }
        dem.lay++;
        const id = nguoiLam(x, q), n = ns.get(low(id));
        if (id && !n) la.set(id, (la.get(id) ?? 0) + 1);
        if (n && (n.cho_xac_nhan || !n.loai)) cxn.set(n.id, (cxn.get(n.id) ?? 0) + 1);
        const c = chuanCa(x, ky, luc, n?.id ?? id);
        if (x.lap_ktv) { const l = nguoiLam({ ky_thuat_vien: x.lap_ktv, ktv_trien_khai: x.ktv_trien_khai }, q); c.lap_ktv_id = ns.get(low(l))?.id ?? l; }
        const d = dongDanhGia(c, ns.get(low(c.ktv_id))?.loai ?? null, chuanLoi(c.luu_y_lk, bang, q, c.dt_lk > 0));
        if (!c.ktv_id) dem.thieu_nguoi++;
        if (!c.xa) dem.thieu_xa++;
        if (!bang.has(low(d.luu_y_lk))) dem.la_loi++;
        if (c.hai_long) dem.hai_long++;
        if (c.lap_ra_soat != null) dem.co_lap = true;
        if (c.lap_loi) dem.lap++;
        ghi.push({ id: x.id, v: JSON.stringify({ c, d }) });
      }
      const st: D1PreparedStatement[] = [];
      for (let i = 0; i < ghi.length; i += 250) st.push(db.prepare("INSERT OR REPLACE INTO ca_tam (luot, id, du_lieu) SELECT ?1, json_extract(value,'$.id'), json_extract(value,'$.v') FROM json_each(?2)").bind(luot, JSON.stringify(ghi.slice(i, i + 250))));
      if (st.length) await db.batch(st);
    });
    if (!dem.lay) throw new Error("DVBH_KHONG_CO_CA");
    if (!choGiam && k.cu >= 100 && dem.lay < k.cu * (1 - q.giam_toi_da)) return { trang_thai: "cho_xac_nhan", so_ca: dem.lay, cu: k.cu };
    // hen lich: gan tai khoan chung / phu ve nguoi nhan luong roi cong lai
    const hl = new Map<string, { u: string; t: number; n: number; g: number }>();
    for (const x of hen ?? []) { const id = nguoiLam(x, q); if (!id) continue; const u = ns.get(low(id))?.id ?? id, v = hl.get(low(u)) ?? { u, t: 0, n: 0, g: 0 }; v.t += x.tiep_nhan; v.n += x.nghi_ngo_120; v.g += x.goi_hen_duoc; hl.set(low(u), v); }
    const COT = ["ky", "id", ...COT_NGUON], tam = COT.map((c) => `json_extract(t.du_lieu,'$.d.${c}')`), MAT = "ky = ?1 AND id NOT IN (SELECT id FROM ca_tam WHERE luot = ?2)";
    const so = (await db.prepare(`SELECT (SELECT COUNT(*) FROM ca_tam t WHERE luot = ?2 AND NOT EXISTS (SELECT 1 FROM danh_gia_ca d WHERE d.ky = ?1 AND d.id = t.id)) AS them, (SELECT COUNT(*) FROM danh_gia_ca WHERE ${MAT}) AS bo`).bind(ky, luot).first<{ them: number; bo: number }>())!;
    const boRa = so.bo ? ((await db.prepare(`SELECT id FROM danh_gia_ca WHERE ${MAT} AND ((trang_thai_ra IS NOT NULL AND trang_thai_ra <> 'tu_chot') OR sua_luc IS NOT NULL) LIMIT 200`).bind(ky, luot).all()).results as { id: string }[]).map((x) => x.id) : [];
    const dsBo = [...bo.values()], maBo = JSON.stringify(dsBo.map((x) => x.id)), ghiBo: D1PreparedStatement[] = [];
    for (let i = 0; i < dsBo.length; i += 1000) ghiBo.push(db.prepare(`INSERT INTO ca_bo_qua (ky, id, ly_do, gia_tri, hoan_thanh, luc) SELECT ?1, json_extract(value,'$.id'), json_extract(value,'$.l'), json_extract(value,'$.g'), json_extract(value,'$.h'), ?2 FROM json_each(?3) j
      WHERE NOT EXISTS (SELECT 1 FROM ca_ky c WHERE c.ky = ?1 AND c.id = json_extract(j.value,'$.id'))
      ON CONFLICT (ky, id) DO UPDATE SET luc = CASE WHEN ly_do = excluded.ly_do THEN luc ELSE excluded.luc END, ly_do = excluded.ly_do, gia_tri = excluded.gia_tri, hoan_thanh = excluded.hoan_thanh
        WHERE ly_do <> excluded.ly_do OR gia_tri IS NOT excluded.gia_tri OR hoan_thanh IS NOT excluded.hoan_thanh`).bind(ky, luc, JSON.stringify(dsBo.slice(i, i + 1000))));
    const st = [
      // ca tung co trong ky ma DVBH khong con tra ve: ghi lai truoc khi xoa khoi ky
      db.prepare(`INSERT INTO ca_bo_qua (ky, id, ly_do, hoan_thanh, luc) SELECT ky, id, 'khong_con', hoan_thanh, ?3 FROM danh_gia_ca WHERE ${MAT} AND id NOT IN (SELECT value FROM json_each(?4)) ON CONFLICT (ky, id) DO NOTHING`).bind(ky, luot, luc, maBo),
      db.prepare(`DELETE FROM danh_gia_ca WHERE ${MAT}`).bind(ky, luot),
      // ca da co: chi doi cot NGUON, va chi khi khac; ket qua nguoi da ra giu nguyen
      db.prepare(`INSERT INTO danh_gia_ca (${COT.join(", ")}, loai_tru, loai_tru_goc, nguon) SELECT ${tam.join(", ")}, 'Không', 'Không', 'may' FROM ca_tam t WHERE t.luot = ?
        ON CONFLICT (ky, id) DO UPDATE SET ${COT_NGUON.map((c) => `${c} = excluded.${c}`).join(", ")} WHERE ${COT_NGUON.map((c) => `danh_gia_ca.${c} IS NOT excluded.${c}`).join(" OR ")}`).bind(luot),
      ...cauGhiCa(db, ky, luot),
      // danh sach ca bo: ca da vao ky hoac khong con ly do bo -> go
      db.prepare("DELETE FROM ca_bo_qua WHERE ky = ?1 AND (id IN (SELECT id FROM ca_ky WHERE ky = ?1) OR (ly_do <> 'khong_con' AND id NOT IN (SELECT value FROM json_each(?2))))").bind(ky, maBo),
      ...ghiBo,
      ...(hen ? [db.prepare("DELETE FROM hen_lich_ky WHERE ky = ?").bind(ky), db.prepare("INSERT INTO hen_lich_ky (ky, ktv_id, tiep_nhan, nghi_ngo, goi_duoc) SELECT ?1, json_extract(value,'$.u'), json_extract(value,'$.t'), json_extract(value,'$.n'), json_extract(value,'$.g') FROM json_each(?2)").bind(ky, JSON.stringify([...hl.values()]))] : []),
    ];
    const kq = await db.batch(st);                                                      // 1 giao dich: ca_ky va danh_gia_ca luon khop nhau
    const xep = (m: Map<string, number>) => [...m].map(([id, so_ca]) => ({ id, so_ca })).sort((a, b) => b.so_ca - a.so_ca).slice(0, 50);
    return { trang_thai: "ok", so_ca: dem.lay, cu: k.cu, them: so.them, doi: Math.max(0, (kq[2].meta.changes ?? 0) - so.them), bo: so.bo, bo_da_ra: boRa, bo_qua_tien_do: dem.goc - dem.xong, bo_qua_hinh_thuc: dem.xong - dem.lay,
      thieu_nguoi: dem.thieu_nguoi, khong_co_danh_ba: xep(la), cho_xac_nhan_loai: xep(cxn), thieu_xa: dem.thieu_xa, la_loi: dem.la_loi, kpi_dvbh: { hai_long: dem.hai_long, lap: dem.co_lap ? dem.lap : null, hen_lich: hen ? hl.size : null } };
  } finally { await db.prepare("DELETE FROM ca_tam WHERE luot = ?").bind(luot).run().catch(() => {}); }
}
