/** Route tinh luong CTV / Tram (dot S1). Logic: lib/tinhLuong.ts. Dang ky vao router api (da co middleware dang nhap + quyen). */
import type { Hono, Context } from "hono";
import type { Env } from "../types";
import { kyHopLe, nowVN } from "../lib/ky";
import { ghiNhatKy } from "../lib/nhatKy";
import { COT_LUONG, HANG_SO_MAC_DINH, KHOAN, tinhCa, tinhCaDH, tinhNguoi, vaoBangLuongDH, vaoBangLuongLN, type BangTra, type DanhGiaCa } from "../lib/tinhLuong";
import { HANG_SO_KPI_MAC_DINH, kpiDH, kpiLN, type HangSoKpi } from "../lib/kpi";
import { maDichVu, napBangDiaDiem } from "../lib/deXuat";
import { ghiKpiTuCa } from "../lib/kpiNguon";
import { tuChot } from "../lib/choXacNhan";
import { capNhatSvip, capNhatTrung } from "../lib/danhSachCa";
import { HANG_SO_THUONG_MAC_DINH, napBangThuong, tinhThuong, type HangSoThuong } from "../lib/thuong";

type C = Context<{ Bindings: Env }>;
const DUNG_SAI = 0.5;   // lech < 0,5d = khop (so le chua lam tron do thu tu cong)

async function bangTra(db: D1Database, pb: string | null): Promise<BangTra> {
  const rs = pb ? (await db.prepare("SELECT bang, khoa, gia_tri FROM bang_tra WHERE ky_hieu_luc = ?").bind(pb).all()).results as any[] : [];
  const bt: BangTra = { di_chuyen: [], cong_ca_phan_loai: {}, cong_ca_ma: {}, mien_nui: {}, vat_tram: {}, tinh_rieng: [], dh_di_chuyen: [], dh_loai_may: {},
    cong_ca_ghep: {}, dh_thuong_tp: [], dh_thuong_tinh: [], hang_so: { ...HANG_SO_MAC_DINH } };
  for (const x of rs) {
    const v = JSON.parse(x.gia_tri);
    if (x.bang === "di_chuyen" || x.bang === "dh_di_chuyen" || x.bang === "dh_thuong_tp" || x.bang === "dh_thuong_tinh") (bt as any)[x.bang].push(v);
    else if (x.bang === "hang_so") (bt.hang_so as any)[x.khoa] = v;
    else if (x.bang === "tinh_rieng") bt.tinh_rieng.push(x.khoa);
    else if (x.bang in bt) (bt as any)[x.bang][x.khoa] = v;
  }
  return bt;
}
/** Hang so KPI cua phien ban (bang_tra 'hang_so_kpi'), thieu khoa nao lay mac dinh */
export async function hangSoKpi(db: D1Database, pb: string | null): Promise<HangSoKpi> {
  const rs = pb ? (await db.prepare("SELECT khoa, gia_tri FROM bang_tra WHERE ky_hieu_luc = ? AND bang = 'hang_so_kpi'").bind(pb).all()).results as any[] : [];
  const h: any = { ...HANG_SO_KPI_MAC_DINH };
  if (pb && rs.length < Object.keys(HANG_SO_KPI_MAC_DINH).length) await db.batch(Object.entries(HANG_SO_KPI_MAC_DINH).map(([k, v]) => db.prepare("INSERT OR IGNORE INTO bang_tra (ky_hieu_luc, bang, khoa, gia_tri) VALUES (?, 'hang_so_kpi', ?, ?)").bind(pb, k, JSON.stringify(v))));      // phien ban cu: them hang so moi de sua duoc o Tham so
  for (const x of rs) h[x.khoa] = JSON.parse(x.gia_tri);
  return h;
}

async function ghiJson(db: D1Database, sqlDau: string, cot: string[], bang: string, ds: Record<string, unknown>[]) {
  const sql = `INSERT INTO ${bang} (${cot.join(", ")}) SELECT ${cot.map((c) => `json_extract(value,'$.${c}')`).join(", ")} FROM json_each(?)`;
  const st: D1PreparedStatement[] = [db.prepare(sqlDau)];
  for (let i = 0; i < ds.length; i += 300) st.push(db.prepare(sql).bind(JSON.stringify(ds.slice(i, i + 300))));
  return st;
}

/** Cot can de tinh (bo cot chu dai: Worker chi co 128 MB, 1 ky ~20.000 ca) */
const COT_TINH = ["id", "ktv_id", "loai_nguoi", "dhkk", "loai_tru", "loai_tru_goc", "do_uu_tien", "khach_khoa", "loai_yeu_cau", "nhom_yeu_cau", "phan_loai", "su_vu_1", "ma_dv", "km", "dmx_thay_loi", "mang_ve_bh", "sp_mang_ve",
  "cho_may", "di_2_lan", "ho_tro_tt", "phi_dv", "xuat_hd", "thuong", "hoan_thanh", "tiep_nhan", "tinh", "huyen", "san_pham", "phan_loai_tngs", "su_vu_tngs", "vung", "khu_vuc", "tien_gas", "khong_thuong", "gio_tru", "phong_ban",
  "svip", "ty_le_svip", "khong_thuong_ca", "thuong_bh019", "xep_hang", "dinh_muc", "ve_karofi", "nguon"].join(", ");
/** Tinh lai luong CTV / Tram cua ky (ghi de ket qua cu). Nut bam va luong tu chay deu goi ham nay */
export async function tinhLuongKy(db: D1Database, ky: string, ai: string) {
  const k = await db.prepare("SELECT tham_so_ky FROM ky_luong WHERE ky = ?").bind(ky).first<{ tham_so_ky: string | null }>();
  if (!k) throw new Error("KY_CHUA_MO");
  await tuChot(db, ky);                               // ca cho xac nhan da het han -> tinh theo de xuat, ghi trang thai truoc khi tinh
  await capNhatTrung(db, ky);
  if (k.tham_so_ky) await capNhatSvip(db, ky, k.tham_so_ky);
  const kpiMay = await ghiKpiTuCa(db, ky, await hangSoKpi(db, k.tham_so_ky));            // chi tieu KPI tinh duoc tu ca: luon theo ca moi nhat (ky nap tu file / da khoa dau vao: khong doi)
  const [dgRs, kpiRs, khRs, nsRs, kvRs, dpRs] = await db.batch([
    db.prepare(`SELECT ${COT_TINH} FROM danh_gia_ca WHERE ky = ?`).bind(ky),
    db.prepare("SELECT ktv_id, kpi FROM kpi_ky WHERE ky = ?").bind(ky),
    db.prepare("SELECT ktv_id, loai, so_tien FROM khoan_ky WHERE ky = ?").bind(ky),
    db.prepare("SELECT id, loai FROM nhan_su"),
    db.prepare("SELECT ktv_id, nhom, du_lieu FROM kpi_dau_vao WHERE ky = ?").bind(ky),
    db.prepare("SELECT ktv_id, nhom, so_tien FROM do_pha WHERE ky = ? AND trang_thai = 'da_duyet'").bind(ky),
  ]);
  const dg = dgRs.results as unknown as DanhGiaCa[];
  // ma DV tinh lai tu dich vu / su vu CUOI (sau ra soat) - giong cot DS "0.0" (dung BV/BW)
  const bdd = await napBangDiaDiem(db, k.tham_so_ky);
  let maDoi = 0;
  if (bdd) for (const x of dg as any[]) { const m = maDichVu(x.san_pham, x.phan_loai, x.su_vu_1, bdd); if ((m ?? null) !== (x.ma_dv ?? null)) maDoi++; x.ma_dv = m; }
  // thuong ca tinh lai tu ket qua CUOI (lib/thuong.ts) - giong cot CF "0.0"
  const bth = await napBangThuong(db, k.tham_so_ky);
  let thuongDoi = 0;
  if (bth) {
    const hth: HangSoThuong = { ...HANG_SO_THUONG_MAC_DINH };
    const hs = (await db.prepare("SELECT khoa, gia_tri FROM bang_tra WHERE ky_hieu_luc = ? AND bang = 'hang_so_thuong'").bind(k.tham_so_ky).all()).results as any[];
    if (!hs.length) await db.batch(Object.entries(HANG_SO_THUONG_MAC_DINH).map(([kh, v]) =>
      db.prepare("INSERT OR IGNORE INTO bang_tra (ky_hieu_luc, bang, khoa, gia_tri) VALUES (?, 'hang_so_thuong', ?, ?)").bind(k.tham_so_ky, kh, JSON.stringify(v))));
    for (const x of hs) (hth as any)[x.khoa] = JSON.parse(x.gia_tri);
    const th = tinhThuong((dg as any[]).map((x) => {
      const kr = bdd?.km_rieng_ktv.get(String(x.ktv_id ?? "").toLowerCase());
      // thuong nap gas nhanh doc cot "TNGS phan hoi": ca may tu chot chua ai phan hoi thi lay su vu cuoi (ky nap file giu dung file)
      return { ...x, su_vu_tngs: x.su_vu_tngs ?? (x.nguon === "excel" ? null : x.su_vu_1), mien_ktv: x.loai_nguoi, thu_viec_xong: kr && kr.tu_ngay ? (x.hoan_thanh ?? "") >= kr.tu_ngay : null };
    }), bth, hth);
    for (const x of dg as any[]) { const t = th.get(x.id); if (!t) continue; if (Math.abs((x.thuong ?? 0) - t.thuong) >= 0.5) thuongDoi++; x.thuong = t.thuong; }
  }
  if (!dg.length) throw new Error("CHUA_CO_DANH_GIA_CA");
  // hang so chua co trong phien ban -> ghi gia tri mac dinh vao bang_tra (de xem / sua tren man Tham so, khong viet cung)
  if (k.tham_so_ky && !(await db.prepare("SELECT 1 FROM bang_tra WHERE ky_hieu_luc = ? AND bang = 'hang_so' LIMIT 1").bind(k.tham_so_ky).first())) {
    await db.batch(Object.entries(HANG_SO_MAC_DINH).map(([kh, v]) =>
      db.prepare("INSERT INTO bang_tra (ky_hieu_luc, bang, khoa, gia_tri) VALUES (?, 'hang_so', ?, ?)").bind(k.tham_so_ky, kh, JSON.stringify(v))));
    await db.batch(Object.entries(HANG_SO_KPI_MAC_DINH).map(([kh, v]) =>
      db.prepare("INSERT OR IGNORE INTO bang_tra (ky_hieu_luc, bang, khoa, gia_tri) VALUES (?, 'hang_so_kpi', ?, ?)").bind(k.tham_so_ky, kh, JSON.stringify(v))));
    await ghiNhatKy(db, { nguoi: ai, hanh_dong: "Khởi tạo hằng số tính lương", doi_tuong: `tham số ${k.tham_so_ky}`, ky });
  }
  const bt = await bangTra(db, k.tham_so_ky);
  // KPI: tinh tu dau vao chi tieu (kpi_dau_vao); nguoi khong co dau vao -> KPI tong da nhap (kpi_ky)
  const hk = await hangSoKpi(db, k.tham_so_ky);
  const kpi = new Map((kpiRs.results as any[]).map((x) => [String(x.ktv_id).toLowerCase(), x.kpi as number]));
  const kpiChiTiet = new Map<string, unknown>();
  const soCaDH = new Map<string, number>();
  for (const x of dg) if (x.ktv_id && x.dhkk === "ĐHKK" && (!x.loai_tru || x.loai_tru === "Không")) soCaDH.set(x.ktv_id.toLowerCase(), (soCaDH.get(x.ktv_id.toLowerCase()) ?? 0) + 1);
  const kpiDh = new Map<string, number | null>();
  for (const x of kvRs.results as any[]) {
    const u = String(x.ktv_id).toLowerCase(), v = JSON.parse(x.du_lieu);
    if (x.nhom === "LN") { const r = kpiLN(v, hk); kpi.set(u, r.tong); kpiChiTiet.set(u, r.chi_tieu); }
    else { const r = kpiDH(v, soCaDH.get(u) ?? 0, hk); kpiDh.set(u, r.tong); }
  }
  const kpiCua = (u: string) => kpi.get(u.toLowerCase()) ?? null;
  const kpiDhCua = (u: string) => (kpiDh.has(u.toLowerCase()) ? kpiDh.get(u.toLowerCase())! : (soCaDH.get(u.toLowerCase()) ?? 0) < hk.dh_it_ca ? 1 : null);
  // loai nguoi: uu tien theo danh gia ca cua ky (giong DS KTV luc chot), thieu thi lay danh ba
  const loai = new Map<string, string>();
  for (const x of nsRs.results as any[]) if (x.loai) loai.set(String(x.id).toLowerCase(), x.loai);
  for (const x of dg) if (x.ktv_id && x.loai_nguoi) loai.set(x.ktv_id.toLowerCase(), x.loai_nguoi);
  const caLN = tinhCa(dg.filter((x) => vaoBangLuongLN(x, bt)), bt, kpiCua).map((x) => ({ ...x, nhom: "LN" as const }));
  const caDH = tinhCaDH(dg.filter((x) => vaoBangLuongDH(x)), bt, kpiDhCua);
  const nguoi = tinhNguoi(caLN, caDH, dg, (u) => loai.get(u.toLowerCase()) ?? null, khRs.results as any[], kpiCua, kpiDhCua, bt, dpRs.results as any[]);
  const luc = nowVN();
  const st = [
    ...(await ghiJson(db, `DELETE FROM luong_ca WHERE ky = '${ky}'`, ["ky", "nhom", "id", "ktv_id", "di_chuyen", "cong_ca", "tong_truoc_kpi", "kpi", "sau_kpi",
      "cong_ca_sau_kpi", "di_chuyen_sau_kpi", "thuong", "phi_dv_tru", "giai_thich"], "luong_ca",
      [...caLN, ...caDH].map((x) => ({ ...x, ky, giai_thich: JSON.stringify({ ...x.giai_thich, co: x.co }) })))),
    ...(await ghiJson(db, `DELETE FROM luong_nguoi WHERE ky = '${ky}'`, ["ky", "ktv_id", "loai", "so_ca", "ket_qua", "tinh_luc", "phien_ban_tham_so"], "luong_nguoi",
      nguoi.map((x) => ({ ky, ktv_id: x.ktv_id, loai: x.loai, so_ca: x.so_ca, ket_qua: JSON.stringify({ ...x.ket_qua, kpi_chi_tieu: kpiChiTiet.get(x.ktv_id.toLowerCase()) ?? null }), tinh_luc: luc, phien_ban_tham_so: k.tham_so_ky })))),
    db.prepare("INSERT OR REPLACE INTO ky_moc (ky, moc, xong_luc, xong_boi, ghi_chu) VALUES (?, 'may_tinh', ?, ?, ?)")
      .bind(ky, luc, ai, `Máy tính ${caLN.length} ca LN + ${caDH.length} ca ĐH · ${nguoi.length} người`),
  ];
  for (let i = 0; i < st.length; i += 50) await db.batch(st.slice(i, i + 50));
  const coCa = [...caLN, ...caDH].filter((x) => x.co.length).length;
  await ghiNhatKy(db, { nguoi: ai, hanh_dong: "Tính lương CTV / Trạm", ky, sau: { so_ca: caLN.length, so_nguoi: nguoi.length, ca_co_canh_bao: coCa, tham_so: k.tham_so_ky } });
  return { ma_dv_khac_ban_nap: maDoi, thuong_khac_ban_nap: thuongDoi, so_ca: caLN.length + caDH.length, so_ca_dh: caDH.length, so_nguoi: nguoi.length, ca_co_canh_bao: coCa, kpi: kpiMay.trang_thai };
}

export function dangKyLuong(r: Hono<{ Bindings: Env }>, _ghi?: unknown) {
  r.post("/ky/:ky/tinh-luong", async (c: C) => {
    const ky = c.req.param("ky");
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    try { return c.json({ ok: true, ...(await tinhLuongKy(c.env.DB, ky, c.get("user").email)) }); }
    catch (e) { const m = (e as Error).message; if (m === "KY_CHUA_MO") return c.json({ error: m }, 404); if (m === "CHUA_CO_DANH_GIA_CA") return c.json({ error: m }, 409); throw e; }
  });

  /** Bang luong theo nguoi + so chot (neu co) */
  r.get("/luong", async (c: C) => {
    const ky = c.req.query("ky");
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    const db = c.env.DB;
    const [lRs, cRs, nsRs] = await db.batch([
      db.prepare("SELECT * FROM luong_nguoi WHERE ky = ?").bind(ky),
      db.prepare("SELECT ktv_id, ket_qua FROM chot_nguoi WHERE ky = ?").bind(ky),
      db.prepare("SELECT id, ten, tinh, mien, ma_nv FROM nhan_su"),
    ]);
    const chot = new Map((cRs.results as any[]).map((x) => [x.ktv_id, JSON.parse(x.ket_qua)]));
    const ns = new Map((nsRs.results as any[]).map((x) => [x.id, x]));
    const rows = (lRs.results as any[]).map((x) => {
      const kq = JSON.parse(x.ket_qua); const ch = chot.get(x.ktv_id);
      const lech = ch ? COT_LUONG.filter(([k]) => typeof ch[k] === "number" && !(k === "so_ca" && kq.tinh_rieng) && Math.abs((kq[k] ?? 0) - ch[k]) >= DUNG_SAI).map(([k]) => k) : null;
      const n = ns.get(x.ktv_id);
      return { ktv_id: x.ktv_id, ten: n?.ten ?? null, tinh: n?.tinh ?? null, mien: n?.mien ?? null, ma_nv: n?.ma_nv ?? null, loai: x.loai, ...kq,
        tinh_luc: x.tinh_luc, co_chot: !!ch, lech };
    });
    return c.json({ rows, cot: COT_LUONG, tinh_luc: rows[0]?.tinh_luc ?? null });
  });

  /** Chi tiet 1 nguoi: tung ca + tung khoan + so chot */
  r.get("/luong/:ktv", async (c: C) => {
    const ky = c.req.query("ky"); const u = c.req.param("ktv");
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    const db = c.env.DB;
    const [l, ca, kh, ch, ns] = await db.batch([
      db.prepare("SELECT * FROM luong_nguoi WHERE ky = ? AND ktv_id = ?").bind(ky, u),
      db.prepare(`SELECT l.*, d.phan_loai, d.su_vu_1, d.ma_dv, d.km, d.dmx_thay_loi, d.loai_yeu_cau, d.tinh, d.huyen, d.hoan_thanh, d.do_uu_tien,
                         cc.sau_kpi AS chot_sau_kpi, d.phan_loai_tngs, d.su_vu_tngs
                  FROM luong_ca l LEFT JOIN danh_gia_ca d ON d.ky = l.ky AND d.id = l.id LEFT JOIN chot_ca cc ON cc.ky = l.ky AND cc.id = l.id
                  WHERE l.ky = ? AND l.ktv_id = ? ORDER BY d.hoan_thanh`).bind(ky, u),
      db.prepare("SELECT * FROM khoan_ky WHERE ky = ? AND ktv_id = ? ORDER BY loai").bind(ky, u),
      db.prepare("SELECT ket_qua FROM chot_nguoi WHERE ky = ? AND ktv_id = ?").bind(ky, u),
      db.prepare("SELECT * FROM nhan_su WHERE id = ?").bind(u),
    ]);
    const x = l.results[0] as any;
    if (!x) return c.json({ error: "KHONG_TIM_THAY" }, 404);
    return c.json({ nguoi: { ...x, ket_qua: JSON.parse(x.ket_qua) }, ns: ns.results[0] ?? null,
      ca: (ca.results as any[]).map((r) => ({ ...r, giai_thich: JSON.parse(r.giai_thich ?? "{}") })),
      khoan: kh.results, ten_khoan: KHOAN, chot: ch.results[0] ? JSON.parse((ch.results[0] as any).ket_qua) : null, cot: COT_LUONG });
  });

  /** Doi chieu ky voi so chot: tong hop theo cot + theo ca */
  r.get("/doi-chieu", async (c: C) => {
    const ky = c.req.query("ky");
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    const db = c.env.DB;
    const [lRs, cRs, caRs] = await db.batch([
      db.prepare("SELECT ktv_id, loai, ket_qua FROM luong_nguoi WHERE ky = ?").bind(ky),
      db.prepare("SELECT ktv_id, ket_qua FROM chot_nguoi WHERE ky = ?").bind(ky),
      db.prepare(`SELECT COUNT(*) AS tong, SUM(CASE WHEN l.id IS NULL THEN 1 ELSE 0 END) AS thieu,
                         SUM(CASE WHEN l.id IS NOT NULL AND ABS(l.sau_kpi - c.sau_kpi) >= ${DUNG_SAI} THEN 1 ELSE 0 END) AS lech,
                         (SELECT COUNT(*) FROM luong_ca x WHERE x.ky = ?1 AND NOT EXISTS (SELECT 1 FROM chot_ca y WHERE y.ky = x.ky AND y.id = x.id)) AS thua
                  FROM chot_ca c LEFT JOIN luong_ca l ON l.ky = c.ky AND l.id = c.id WHERE c.ky = ?1`).bind(ky),
    ]);
    const app = new Map((lRs.results as any[]).map((x) => [x.ktv_id, JSON.parse(x.ket_qua)]));
    const chot = new Map((cRs.results as any[]).map((x) => [x.ktv_id, JSON.parse(x.ket_qua)]));
    // nguoi khong co dong tren app = moi khoan 0; o chot de trong (khong phai so) = bo qua; so ca cua nguoi tinh rieng = bo qua
    const lechO = (a: any, ch: any, k: string) => typeof ch[k] === "number" && !(k === "so_ca" && a?.tinh_rieng) && Math.abs((a?.[k] ?? 0) - ch[k]) >= DUNG_SAI;
    const cot = COT_LUONG.filter(([k]) => k !== "kpi" && k !== "vat_ty_le").map(([k, l, col]) => {
      let tApp = 0, tChot = 0, soLech = 0;
      for (const [u, ch] of chot) { const a = app.get(u); if (typeof ch[k] === "number" && !(k === "so_ca" && a?.tinh_rieng)) { tChot += ch[k]; tApp += a?.[k] ?? 0; } if (lechO(a, ch, k)) soLech++; }
      return { k, l, col, app: tApp, chot: tChot, so_lech: soLech };
    });
    const nguoiLech = [...chot.keys()].filter((u) => COT_LUONG.some(([k]) => lechO(app.get(u), chot.get(u), k)));
    return c.json({ so_nguoi_chot: chot.size, so_nguoi_app: app.size, nguoi_lech: nguoiLech,
      nguoi_thua: [...app.keys()].filter((u) => !chot.has(u)), ca: caRs.results[0], cot });
  });
}
