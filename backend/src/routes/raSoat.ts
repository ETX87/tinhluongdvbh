/** Dot S2: may de xuat danh gia ca + diem rui ro + ra ngoai le. Logic: lib/deXuat.ts, lib/ruiRo.ts. Dang ky vao router api. */
import type { Hono, Context } from "hono";
import type { Env } from "../types";
import { homNayVN, kyHopLe, nowVN } from "../lib/ky";
import { HANG_SO_DE_XUAT_MAC_DINH, HANG_SO_DIA_DIEM_MAC_DINH, deXuat, deXuatThem, dichVuDieuHoa, napBangDiaDiem, type HangSoDeXuat, type HangSoDiaDiem, type LoiLk } from "../lib/deXuat";
import { diem, hoc, type MoHinh } from "../lib/ruiRo";
import { boDoanDv, hocDv, type MoHinhDv } from "../lib/hocDichVu";
import { vaoBangLuongDH, vaoBangLuongLN } from "../lib/tinhLuong";
import { mangVe } from "../lib/thuong";
import { ghiNhatKy } from "../lib/nhatKy";
import { caNgoaiKv, dkKv, DK_CA, laNhanhCa } from "../lib/viecCho";
import { kvGhi, kvXem } from "./viecCho";
import { capNhatSvip, capNhatTrung, hocDanhSach, lapGoiY } from "../lib/danhSachCa";
import { datHanNeuChua, demCho, giaHan, tuChot } from "../lib/choXacNhan";

type C = Context<{ Bindings: Env }>;
const low = (v: unknown) => (v == null ? "" : String(v).trim().toLowerCase());

async function hangSo(db: D1Database, pb: string | null): Promise<HangSoDeXuat> {
  const h: any = { ...HANG_SO_DE_XUAT_MAC_DINH };
  if (!pb) return h;
  const rs = (await db.prepare("SELECT khoa, gia_tri FROM bang_tra WHERE ky_hieu_luc = ? AND bang = 'hang_so_de_xuat'").bind(pb).all()).results as any[];
  if (rs.length < Object.keys(HANG_SO_DE_XUAT_MAC_DINH).length) {   // phien ban chua co -> ghi mac dinh de xem / sua tren man Tham so
    await db.batch(Object.entries(HANG_SO_DE_XUAT_MAC_DINH).map(([k, v]) =>
      db.prepare("INSERT OR IGNORE INTO bang_tra (ky_hieu_luc, bang, khoa, gia_tri) VALUES (?, 'hang_so_de_xuat', ?, ?)").bind(pb, k, JSON.stringify(v))));
  }
  for (const x of rs) h[x.khoa] = JSON.parse(x.gia_tri);
  return h;
}
async function hangSoDiaDiem(db: D1Database, pb: string | null): Promise<HangSoDiaDiem> {
  const h: any = { ...HANG_SO_DIA_DIEM_MAC_DINH };
  if (!pb) return h;
  const rs = (await db.prepare("SELECT khoa, gia_tri FROM bang_tra WHERE ky_hieu_luc = ? AND bang = 'hang_so_dia_diem'").bind(pb).all()).results as any[];
  if (rs.length < Object.keys(HANG_SO_DIA_DIEM_MAC_DINH).length) await db.batch(Object.entries(HANG_SO_DIA_DIEM_MAC_DINH).map(([k, v]) =>
    db.prepare("INSERT OR IGNORE INTO bang_tra (ky_hieu_luc, bang, khoa, gia_tri) VALUES (?, 'hang_so_dia_diem', ?, ?)").bind(pb, k, JSON.stringify(v))));
  for (const x of rs) h[x.khoa] = JSON.parse(x.gia_tri);
  return h;
}
async function bangLoi(db: D1Database, pb: string | null) {
  const rs = pb ? (await db.prepare("SELECT khoa, gia_tri FROM bang_tra WHERE ky_hieu_luc = ? AND bang = 'loi_lk'").bind(pb).all()).results as any[] : [];
  return new Map<string, LoiLk>(rs.map((x) => [x.khoa, JSON.parse(x.gia_tri)]));
}
async function moHinh(db: D1Database, ky: string): Promise<{ pb: string | null; m: MoHinh | null; trong_ky: boolean }> {
  const truoc = await db.prepare("SELECT MAX(phien_ban) AS pb FROM mo_hinh_ra WHERE phien_ban < ?").bind(ky).first<{ pb: string | null }>();
  const cung = await db.prepare("SELECT 1 AS c FROM mo_hinh_ra WHERE phien_ban = ? LIMIT 1").bind(ky).first();
  const pb = truoc?.pb ?? (cung ? ky : null);
  if (!pb) return { pb: null, m: null, trong_ky: false };
  const rs = (await db.prepare("SELECT dac_trung, so_doi, so_giu FROM mo_hinh_ra WHERE phien_ban = ?").bind(pb).all()).results as any[];
  const tong = rs.find((x) => x.dac_trung === "__tong__");
  const dem = new Map<string, [number, number]>(rs.filter((x) => x.dac_trung !== "__tong__").map((x) => [x.dac_trung, [x.so_doi, x.so_giu]]));
  return { pb, m: { tong_doi: tong?.so_doi ?? 0, tong_giu: tong?.so_giu ?? 0, dem }, trong_ky: pb === ky };
}
/** Mo hinh hoc dich vu moi nhat hoc tu ky truoc `ky` (khong bao gio dung mo hinh cua chinh ky do) */
async function moHinhDv(db: D1Database, ky: string): Promise<{ pb: string; m: MoHinhDv } | null> {
  const x = await db.prepare("SELECT phien_ban, du_lieu FROM mo_hinh_dv WHERE phien_ban < ? ORDER BY phien_ban DESC LIMIT 1").bind(ky).first<{ phien_ban: string; du_lieu: string }>();
  return x ? { pb: x.phien_ban, m: JSON.parse(x.du_lieu) } : null;
}
/** UPDATE hang loat theo id bang 1 bind JSON / lo */
function capNhat(db: D1Database, ky: string, cot: string[], ds: Record<string, unknown>[]) {
  // Moi dong 1 cau UPDATE theo khoa chinh (ky, id), gom db.batch theo lo.
  // (Da thu: truy van con tuong quan va UPDATE ... FROM json_each deu cham / treo khi ghi ca ky ~17.000 dong vi SQLite quet bang x lo JSON.)
  const sql = `UPDATE danh_gia_ca SET ${cot.map((c) => `${c} = ?`).join(", ")} WHERE ky = ? AND id = ?`;
  return ds.map((x) => db.prepare(sql).bind(...cot.map((c) => (x[c] === undefined ? null : x[c])), ky, x.id));
}
const CO_LOI_LA = "lỗi linh kiện chưa có trong bảng";   // co may hoc thi van doan duoc, khong can nguoi xem rieng vi ly do nay
/** Ly do can ra thuoc phan km (tach theo " · ") */
const laLyDoKm = (s: string) => /km|xuất phát/i.test(s);
const nhanLN = (x: any) => vaoBangLuongLN(x, { tinh_rieng: [] } as any);

/** Hoc mo hinh rui ro + dich vu tu 1 ky da ra (nhan = ket qua cuoi). Goi bang nut, va tu chay khi danh dau "Chi · khoa ky" */
export async function hocTuKy(db: D1Database, ky: string, ai: string) {
  const ds = ((await db.prepare("SELECT * FROM danh_gia_ca WHERE ky = ? AND phan_loai_may IS NOT NULL").bind(ky).all()).results as any[]).filter(nhanLN);
  if (!ds.length) return null;
  const m = hoc(ds.map((x) => ({ ca: x, doi: low(x.phan_loai) !== low(x.phan_loai_may) || low(x.su_vu_1) !== low(x.su_vu_may) })));
  const dong = [{ d: "__tong__", a: m.tong_doi, b: m.tong_giu }, ...[...m.dem].map(([d, [a, b]]) => ({ d, a, b }))];
  const st: D1PreparedStatement[] = [db.prepare("DELETE FROM mo_hinh_ra WHERE phien_ban = ?").bind(ky)];
  for (let i = 0; i < dong.length; i += 500) st.push(db.prepare(
    `INSERT INTO mo_hinh_ra (phien_ban, dac_trung, so_doi, so_giu) SELECT ?1, json_extract(value,'$.d'), json_extract(value,'$.a'), json_extract(value,'$.b') FROM json_each(?2)`)
    .bind(ky, JSON.stringify(dong.slice(i, i + 500))));
  for (let i = 0; i < st.length; i += 500) await db.batch(st.slice(i, i + 500));
  // may hoc dich vu: ky nay + toi da 5 ky truoc; chi ca co ket qua cuoi do nguoi chot
  const mau = ((await db.prepare(`SELECT * FROM danh_gia_ca WHERE ky IN (SELECT ky FROM ky_luong WHERE ky <= ? ORDER BY ky DESC LIMIT 6) AND phan_loai IS NOT NULL AND su_vu_1 IS NOT NULL AND phan_loai_may IS NOT NULL
    AND (nguon = 'excel' OR trang_thai_ra IN ('giu_may', 'da_sua')) ORDER BY ky, id`).bind(ky).all()).results as any[]).filter(nhanLN);
  let hocDuoc = 0;
  if (mau.length >= 1000) {
    const md = hocDv(mau.map((x) => ({ ca: x, nhan: { dv: x.phan_loai, sv: x.su_vu_1 } })));
    await db.prepare("INSERT OR REPLACE INTO mo_hinh_dv (phien_ban, du_lieu, so_ca, cac_ky, tao_luc, tao_boi) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(ky, JSON.stringify(md), mau.length, [...new Set(mau.map((x) => x.ky))].join(","), nowVN(), ai).run();
    hocDuoc = mau.length;
  }
  // goi y danh sach theo ca: ky nap file co nhan day du; ky chay tren app chi lay ca da co nguoi tra loi
  await hocDanhSach(db, ky, ((await db.prepare(`SELECT * FROM danh_gia_ca d WHERE ky IN (SELECT ky FROM ky_luong WHERE ky <= ? ORDER BY ky DESC LIMIT 6) AND loai_nguoi IN ('2. CTV', '3. Trạm')
    AND (nguon = 'excel' OR ds_tay IS NOT NULL) ORDER BY ky, id`).bind(ky).all()).results as any[]));
  await ghiNhatKy(db, { nguoi: ai, hanh_dong: "Học mô hình rủi ro + dịch vụ", ky, sau: { so_ca: ds.length, so_doi: m.tong_doi, dac_trung: m.dem.size, ca_hoc_dich_vu: hocDuoc } });
  return { so_ca: ds.length, so_doi: m.tong_doi, dac_trung: m.dem.size, ca_hoc_dich_vu: hocDuoc };
}

/** Cot may de xuat ghi vao danh_gia_ca */
const COT_DE_XUAT = ["mang_ve_may", "mang_ve_bh", "phan_loai_may", "su_vu_may", "phan_loai", "su_vu_1", "diem_rui_ro", "can_ra", "km_may", "dmx_may", "vung_may", "khu_vuc_may", "diem_di",
  "km", "dmx_thay_loi", "vung", "khu_vuc", "phan_loai_tngs", "su_vu_tngs", "phan_loai_hoc", "su_vu_hoc", "tin_cay"];
const CO_TRANG_DE_XUAT = 4000;      // doc tung trang, chi giu ket qua gon: 1 ky ~20.000 ca, Worker chi co 128 MB
const khacNhau = (c: string, a: any, b: any) => (c === "diem_rui_ro" ? Math.abs((a ?? 0) - (b ?? 0)) > 1e-9 || (a == null) !== (b == null) : (a ?? null) !== (b ?? null));

/** May de xuat ca ky. Nut bam va luong tu chay deu goi ham nay */
export async function chayDeXuat(db: D1Database, ky: string, ai: string) {
  const k = await db.prepare("SELECT tham_so_ky FROM ky_luong WHERE ky = ?").bind(ky).first<{ tham_so_ky: string | null }>();
  if (!k) throw new Error("KY_CHUA_MO");
  const [h, bang, mh, hdd, bdd, mdv] = await Promise.all([hangSo(db, k.tham_so_ky), bangLoi(db, k.tham_so_ky), moHinh(db, ky),
    hangSoDiaDiem(db, k.tham_so_ky), napBangDiaDiem(db, k.tham_so_ky), moHinhDv(db, ky)]);
  const doan = mdv ? boDoanDv(mdv.m) : null;
  if (!bang.size) throw new Error("CHUA_CO_BANG_LOI_LK");
  await capNhatTrung(db, ky);       // truoc khi danh gia: ca DVBH ket luan khong tinh luong khong can nguoi xem nua
  let khopMay = 0, coMay = 0, soCo = 0, soCa = 0, kmKhop = 0, mangVeKhop = 0, tuFile = true;
  const kq: any[] = [];
  for (let sau = ""; ;) {
    const ds = (await db.prepare("SELECT * FROM danh_gia_ca WHERE ky = ? AND id > ? ORDER BY id LIMIT ?").bind(ky, sau, CO_TRANG_DE_XUAT).all()).results as any[];
    for (const x of ds) {
      soCa++; if (x.nguon !== "excel") tuFile = false;
      // mang ve BH (CH) tinh truoc - dich vu may dung no; khong co nguoi sua nen ket qua cuoi = may
      const mv = mangVe(x, bang.get(low(x.luu_y_lk))?.nhom_loi ?? null);
      const d = deXuat({ ...x, mang_ve_bh: mv }, bang, h);
      if (d.co.length) soCo++;
      if (x.phan_loai != null) { coMay++; if (low(x.phan_loai) === low(d.phan_loai) && low(x.su_vu_1) === low(d.su_vu)) khopMay++; }
      const moi = x.nguon === "may" && (!x.trang_thai_ra || x.trang_thai_ra === "tu_chot");   // ky moi: ket qua = may cho toi khi nguoi ra
      const t = bdd ? deXuatThem(x, bdd, hdd) : null, ln = nhanLN(x), dh = vaoBangLuongDH(x);
      const hv = doan && ln ? doan({ ...x, phan_loai_may: d.phan_loai, su_vu_may: d.su_vu }) : null;       // may hoc chi cho ca loc nuoc CTV / Tram
      const dv = hv?.dv ?? d.phan_loai, sv = hv?.sv ?? d.su_vu, cu = dichVuDieuHoa(d.phan_loai, d.su_vu, h);
      const y: any = { id: x.id, mang_ve_may: mv, mang_ve_bh: x.nguon === "may" ? mv : x.mang_ve_bh, phan_loai_may: d.phan_loai, su_vu_may: d.su_vu, phan_loai: moi ? dv : x.phan_loai, su_vu_1: moi ? sv : x.su_vu_1,
        phan_loai_hoc: hv?.dv ?? null, su_vu_hoc: hv?.sv ?? null, tin_cay: hv?.tin_cay ?? null,
        km_may: t ? t.km : x.km_may, dmx_may: t ? t.dmx : x.dmx_may, vung_may: t ? t.vung : x.vung_may, khu_vuc_may: t ? t.khu_vuc : x.khu_vuc_may, diem_di: t ? t.diem_di : x.diem_di,
        // luong dieu hoa doc cot "TNGS phan hoi": ca chua ai ra thi lay ket qua may
        phan_loai_tngs: moi && low(x.dhkk) === "đhkk" ? cu.dv : x.phan_loai_tngs, su_vu_tngs: moi && low(x.dhkk) === "đhkk" ? cu.sv : x.su_vu_tngs,
        km: moi && t ? t.km : x.km, dmx_thay_loi: moi && t ? t.dmx : x.dmx_thay_loi, vung: moi && t ? t.vung : x.vung, khu_vuc: moi && t ? t.khu_vuc : x.khu_vuc };
      y.diem_rui_ro = mh.m ? diem(mh.m, { ...x, phan_loai_may: y.phan_loai_may, su_vu_may: y.su_vu_may }) : null;
      if (bdd && y.km_may === x.km) kmKhop++;
      if (low(mv) === low(x.mang_ve_bh ?? "Không")) mangVeKhop++;
      y._km_nguoi = x.nguon === "nguoi" && x.km != null; y._ln = ln; y._dh = dh; y._co = [...(hv ? d.co.filter((z) => z !== CO_LOI_LA) : d.co), ...(t?.co ?? [])];
      y._can_ra = x.can_ra ?? null; y._doi = COT_DE_XUAT.some((c) => c !== "can_ra" && khacNhau(c, y[c], x[c]));
      kq.push(y);
    }
    if (ds.length < CO_TRANG_DE_XUAT) break;
    sau = ds[ds.length - 1].id;
  }
  // chon ca can ra
  const ln = kq.filter((y) => y._ln);
  const xep = ln.filter((y) => y.diem_rui_ro != null).sort((a, b) => b.diem_rui_ro - a.diem_rui_ro);
  const top = doan ? new Set([...ln].sort((a, b) => a.tin_cay! - b.tin_cay!).slice(0, Math.round(ln.length * h.hoc_ty_le_xem)).map((y) => y.id))
    : new Set(xep.slice(0, Math.round(ln.length * h.ra_ty_le)).map((y) => y.id));
  for (const y of kq) {
    const ly: string[] = [];
    if (y._dh) ly.push("Điều hoà (rà toàn bộ)");
    else if (y._ln) {
      if (top.has(y.id)) ly.push(doan ? "Máy học chưa chắc" : `Rủi ro cao (top ${Math.round(h.ra_ty_le * 100)}%)`);
      if (h.ra_su_vu.some((s) => low(s) === low(y.su_vu_may) || low(s) === low(y.su_vu_hoc))) ly.push("Nạp gas");
      if (y.km == null) ly.push("Thiếu km"); else if (y.km > h.ra_km_nguong && !y._km_nguoi) ly.push(`Km > ${h.ra_km_nguong}`);
      ly.push(...(y._km_nguoi ? y._co.filter((z: string) => !laLyDoKm(z)) : y._co));      // nguoi da chot km -> khong hoi lai km
    }
    y.can_ra = ly.length ? ly.join(" · ") : null;
  }
  // chi ghi dong co thay doi (giam thoi gian / so lan ghi D1)
  const doi = kq.filter((y) => y._doi || y.can_ra !== y._can_ra);
  for (let i = 0; i < doi.length; i += 500) await db.batch(capNhat(db, ky, COT_DE_XUAT, doi.slice(i, i + 500)));
  const soRa = kq.filter((y) => y.can_ra).length;
  if (soCa && !tuFile) { await datHanNeuChua(db, ky); await tuChot(db, ky); }
  const goiY = await lapGoiY(db, ky, k.tham_so_ky!), sv = await capNhatSvip(db, ky, k.tham_so_ky!);
  await ghiNhatKy(db, { nguoi: ai, hanh_dong: "Máy đề xuất đánh giá ca", ky,
    sau: { so_ca: soCa, khop_ket_qua_hien_co: khopMay, co_ket_qua: coMay, can_ra: soRa, mo_hinh: mh.pb, trong_ky: mh.trong_ky, may_hoc: mdv?.pb ?? null } });
  return { so_ca: soCa, so_dong_ghi: doi.length, km_may_khop_km_hien_co: bdd ? kmKhop : null, mang_ve_may_khop: mangVeKhop, khop_ket_qua_hien_co: khopMay, co_ket_qua: coMay, ca_co_canh_bao: soCo, can_ra: soRa, so_ca_ln: ln.length,
    mo_hinh: mh.pb, mo_hinh_trong_ky: mh.trong_ky, may_hoc: mdv?.pb ?? null, goi_y: goiY, svip: sv.svip };
}

/** Dich vu / su vu duoc chon khi sua */
async function luaChon(db: D1Database): Promise<{ dich_vu: string[]; su_vu: string[] }> {
  const lc = await db.prepare("SELECT DISTINCT json_extract(gia_tri,'$.dich_vu') AS dv, json_extract(gia_tri,'$.su_vu') AS sv FROM bang_tra WHERE bang = 'loi_lk'").all();
  const dv = [...new Set((lc.results as any[]).map((x) => x.dv).filter(Boolean).concat(["Khảo sát", "Bảo hành tại nhà", "Lắp đặt", "Sửa quầy kệ"]))].sort();
  const sv = [...new Set((lc.results as any[]).map((x) => x.sv).filter(Boolean).concat(["Không", "Nạp gas", "Thay block + Nạp gas"]))].sort();
  return { dich_vu: dv, su_vu: sv };
}

export function dangKyRaSoat(r: Hono<{ Bindings: Env }>, _ghi?: unknown) {
  /** May de xuat + diem rui ro + danh sach can ra cho ca ky. Khong de len ket qua da co nguoi ra / so nap tu file chot. */
  r.post("/ky/:ky/de-xuat", async (c: C) => {
    const ky = c.req.param("ky");
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    try { return c.json({ ok: true, ...(await chayDeXuat(c.env.DB, ky, c.get("user").email)) }); }
    catch (e) { const m = (e as Error).message; if (m === "KY_CHUA_MO") return c.json({ error: m }, 404); if (m === "CHUA_CO_BANG_LOI_LK") return c.json({ error: m }, 409); throw e; }
  });

  r.post("/ky/:ky/hoc-mo-hinh", async (c: C) => {
    const ky = c.req.param("ky");
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    const k = await hocTuKy(c.env.DB, ky, c.get("user").email);
    return k ? c.json({ ok: true, ...k }) : c.json({ error: "CHUA_CO_DE_XUAT" }, 409);
  });

  /** Danh sach ra: mac dinh chi ca can ra; ?tat_ca=1 = moi ca LN + DH CTV/Tram */
  r.get("/ra-soat", async (c: C) => {
    const ky = c.req.query("ky");
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    // ?viec= : dung dieu kien cua nhanh viec tren menu (lib/viecCho.ts) -> so dong = so tren menu
    const viec = c.req.query("viec"), tatCa = c.req.query("tat_ca") === "1";
    if (viec && !laNhanhCa(viec)) return c.json({ error: "THAM_SO_SAI" }, 400);
    const loc = laNhanhCa(viec) ? ` AND ${DK_CA[viec]}` : tatCa ? "" : " AND d.can_ra IS NOT NULL";
    const rs = (await c.env.DB.prepare(
      `SELECT id, ktv_id, loai_nguoi, dhkk, loai_tru, san_pham, luu_y_lk, cach_xu_ly, hinh_thuc_bh, dt_lk, phi_dv, km, km_may, diem_di, xa, tinh, huyen, hoan_thanh,
              dmx_thay_loi, vung, khu_vuc, ma_dv,
              phan_loai_may, su_vu_may, phan_loai_hoc, su_vu_hoc, tin_cay, phan_loai, su_vu_1, phan_loai_tngs, su_vu_tngs, diem_rui_ro, can_ra, trang_thai_ra, ra_boi, ra_luc, ly_do, nguon, (${DK_CA.km}) AS cho_km
       FROM danh_gia_ca d WHERE d.ky = ?${loc}${dkKv(kvXem(c))} ORDER BY diem_rui_ro DESC`).bind(ky).all()).results as any[];
    const rows = rs.filter((x) => tatCa ? nhanLN(x) || vaoBangLuongDH(x) : true);
    return c.json({ rows, lua_chon: await luaChon(c.env.DB), cho: await demCho(c.env.DB, ky) });
  });

  r.get("/ra-soat/lua-chon", async (c: C) => c.json(await luaChon(c.env.DB)));

  /** Doi han xac nhan (Lam luong). Ca may da tu chot quay lai cho xac nhan */
  r.post("/ky/:ky/han-xac-nhan", async (c: C) => {
    const ky = c.req.param("ky"), b = await c.req.json<{ han: string; ly_do: string }>();
    if (!kyHopLe(ky) || !/^20\d{2}-\d{2}-\d{2}$/.test(b.han ?? "") || Number.isNaN(Date.parse(b.han)) || b.han < homNayVN()) return c.json({ error: "HAN_SAI" }, 400);
    if (!String(b.ly_do ?? "").trim()) return c.json({ error: "CAN_LY_DO" }, 400);
    const db = c.env.DB, k = await db.prepare("SELECT han_xac_nhan, EXISTS (SELECT 1 FROM ky_moc WHERE ky = ?1 AND moc = 'chot_bo_phan' AND xong_luc IS NOT NULL) AS chot FROM ky_luong WHERE ky = ?1").bind(ky).first<{ han_xac_nhan: string | null; chot: number }>();
    if (!k) return c.json({ error: "KY_CHUA_MO" }, 404);
    if (k.chot) return c.json({ error: "DA_CHOT_BO_PHAN" }, 409);
    const n = await giaHan(db, ky, b.han);
    await ghiNhatKy(db, { nguoi: c.get("user").email, hanh_dong: "Đổi hạn xác nhận ca", ky, truoc: { han: k.han_xac_nhan }, sau: { han: b.han, ca_mo_lai: n }, ly_do: b.ly_do.trim() });
    return c.json({ ok: true, ca_mo_lai: n });
  });

  async function ghiRa(c: C, ky: string, ids: string[], gia: (x: any) => Record<string, unknown>, hanhDong: string, lyDo: string | null) {
    const db = c.env.DB;
    const tat = (await db.prepare("SELECT * FROM danh_gia_ca WHERE ky = ?1 AND id IN (SELECT value FROM json_each(?2))").bind(ky, JSON.stringify(ids)).all()).results as any[];
    // chot cong ca = chot ca ca: thieu km hoac chua co dich vu thi chua chot duoc (neu khong ca roi khoi viec cho ma di chuyen van 0d)
    const ds = tat.filter((x) => x.nguon === "excel" || (gia(x).phan_loai && (x.km != null || !(x.loai_nguoi === "2. CTV" || x.loai_nguoi === "3. Trạm"))));
    if (!ds.length) return { so_ca: 0, bo_qua: tat.length };
    const luc = nowVN(), ai = c.get("user").email;
    // nguoi ra = "TNGS phan hoi": luong dieu hoa va thuong nap gas nhanh doc 2 cot nay
    const kq = ds.map((x) => { const g = gia(x); return { phan_loai_tngs: g.phan_loai, su_vu_tngs: g.su_vu_1, ...g, id: x.id, ra_boi: ai, ra_luc: luc, ly_do: lyDo ?? x.ly_do }; });
    const st = capNhat(db, ky, ["phan_loai", "su_vu_1", "phan_loai_tngs", "su_vu_tngs", "trang_thai_ra", "nguon", "ra_boi", "ra_luc", "ly_do"], kq);
    for (let i = 0; i < st.length; i += 500) await db.batch(st.slice(i, i + 500));
    await ghiNhatKy(db, { nguoi: ai, hanh_dong: hanhDong, ky, doi_tuong: ds.length > 5 ? `${ds.length} ca` : ds.map((x) => x.id).join(", "),
      truoc: ds.slice(0, 50).map((x) => [x.id, x.phan_loai, x.su_vu_1]), sau: kq.slice(0, 50).map((x: any) => [x.id, x.phan_loai, x.su_vu_1]), ly_do: lyDo });
    return { so_ca: kq.length, bo_qua: tat.length - ds.length };
  }
  /** Giu ket qua may */
  r.post("/ra-soat/giu", async (c: C) => {
    const b = await c.req.json<{ ky: string; ids: string[] }>();
    if (!kyHopLe(b.ky) || !b.ids?.length) return c.json({ error: "THAM_SO_SAI" }, 400);
    if (await caNgoaiKv(c.env.DB, b.ky, b.ids, kvGhi(c))) return c.json({ error: "NGOAI_KHU_VUC" }, 403);
    const k = await c.env.DB.prepare("SELECT tham_so_ky FROM ky_luong WHERE ky = ?").bind(b.ky).first<{ tham_so_ky: string | null }>(), h = await hangSo(c.env.DB, k?.tham_so_ky ?? null);
    const n = await ghiRa(c, b.ky, b.ids, (x) => {
      // dieu hoa: may dang tinh theo dich vu da doi (dichVuDieuHoa), giu dung so do chu khong ve quy tac goc
      const dh = low(x.dhkk) === "đhkk", cu = dh ? dichVuDieuHoa(x.phan_loai_may ?? x.phan_loai, x.su_vu_may ?? x.su_vu_1, h) : null;
      return { phan_loai: x.phan_loai_hoc ?? x.phan_loai_may ?? x.phan_loai, su_vu_1: x.su_vu_hoc ?? x.su_vu_may ?? x.su_vu_1, trang_thai_ra: "giu_may", nguon: "nguoi", ...(cu ? { phan_loai_tngs: cu.dv, su_vu_tngs: cu.sv } : {}) };
    }, "Rà ngoại lệ: giữ kết quả máy", null);
    return n.so_ca ? c.json({ ok: true, ...n }) : c.json({ error: "CA_THIEU_SO" }, 409);
  });
  /** Sua dich vu / su vu (bat buoc ly do) */
  r.post("/ra-soat/sua", async (c: C) => {
    const b = await c.req.json<{ ky: string; ids: string[]; phan_loai: string; su_vu_1: string; ly_do: string }>();
    if (!kyHopLe(b.ky) || !b.ids?.length || !b.phan_loai || !b.su_vu_1) return c.json({ error: "THAM_SO_SAI" }, 400);
    if (!String(b.ly_do ?? "").trim()) return c.json({ error: "CAN_LY_DO" }, 400);
    if (await caNgoaiKv(c.env.DB, b.ky, b.ids, kvGhi(c))) return c.json({ error: "NGOAI_KHU_VUC" }, 403);
    const n = await ghiRa(c, b.ky, b.ids, () => ({ phan_loai: b.phan_loai, su_vu_1: b.su_vu_1, trang_thai_ra: "da_sua", nguon: "nguoi" }),
      "Rà ngoại lệ: sửa đánh giá ca", b.ly_do.trim());
    return n.so_ca ? c.json({ ok: true, ...n }) : c.json({ error: "CA_THIEU_SO" }, 409);
  });

  /** Minh Anh nhap km cho ca thieu / sai km -> ghi ca + luu cap diem vao bang "Do KM" cua phien ban (ky sau dung lai) */
  r.post("/ra-soat/km", async (c: C) => {
    const b = await c.req.json<{ ky: string; ids: string[]; km: number; ly_do?: string }>();
    if (!kyHopLe(b.ky) || !b.ids?.length || !(typeof b.km === "number" && b.km >= 0 && b.km < 2000)) return c.json({ error: "THAM_SO_SAI" }, 400);
    if (await caNgoaiKv(c.env.DB, b.ky, b.ids, kvGhi(c))) return c.json({ error: "NGOAI_KHU_VUC" }, 403);
    const db = c.env.DB;
    const k = await db.prepare("SELECT tham_so_ky FROM ky_luong WHERE ky = ?").bind(b.ky).first<{ tham_so_ky: string | null }>();
    const ds = (await db.prepare("SELECT id, km, diem_di, xa, huyen, tinh, can_ra FROM danh_gia_ca WHERE ky = ?1 AND id IN (SELECT value FROM json_each(?2))").bind(b.ky, JSON.stringify(b.ids)).all()).results as any[];
    const luc = nowVN(), ai = c.get("user").email;
    const st = capNhat(db, b.ky, ["km", "can_ra", "nguon", "ra_boi", "ra_luc", "ly_do"], ds.map((x) => ({ id: x.id, km: b.km, can_ra: String(x.can_ra ?? "").split(" · ").filter((z) => z && !laLyDoKm(z)).join(" · ") || null, nguon: "nguoi", ra_boi: ai, ra_luc: luc, ly_do: b.ly_do ?? "Nhập km" })));
    const cap = [...new Set(ds.filter((x) => x.diem_di).map((x) => low(`${x.diem_di} - ${x.xa ?? ""}, ${x.huyen ?? ""}, ${x.tinh ?? ""}`)))];
    if (k?.tham_so_ky) for (const p of cap) st.push(db.prepare("INSERT OR REPLACE INTO bang_tra (ky_hieu_luc, bang, khoa, gia_tri) VALUES (?, 'do_km', ?, ?)").bind(k.tham_so_ky, p, JSON.stringify(b.km)));
    await db.batch(st);
    await ghiNhatKy(db, { nguoi: ai, hanh_dong: "Nhập km", ky: b.ky, doi_tuong: ds.map((x) => x.id).join(", ").slice(0, 300), truoc: ds.map((x) => [x.id, x.km]), sau: { km: b.km, cap_diem_luu: cap.length }, ly_do: b.ly_do ?? null });
    return c.json({ ok: true, so_ca: ds.length, cap_diem_luu: cap.length });
  });

  /** Khoa dau vao KPI cua ky (sau khi khoa khong nap / sua de) */
  r.post("/ky/:ky/khoa-kpi", async (c: C) => {
    const ky = c.req.param("ky");
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    const luc = nowVN(), ai = c.get("user").email;
    const rs = await c.env.DB.prepare("UPDATE kpi_dau_vao SET khoa_luc = ?, khoa_boi = ? WHERE ky = ? AND khoa_luc IS NULL").bind(luc, ai, ky).run();
    await ghiNhatKy(c.env.DB, { nguoi: ai, hanh_dong: "Khoá đầu vào KPI", ky, sau: { so_dong: rs.meta.changes } });
    return c.json({ ok: true, so_dong: rs.meta.changes });
  });
  r.get("/ky/:ky/kpi-dau-vao", async (c: C) => {
    const ky = c.req.param("ky");
    const rs = await c.env.DB.prepare("SELECT ktv_id, nhom, du_lieu, nguon, khoa_luc, khoa_boi FROM kpi_dau_vao WHERE ky = ? ORDER BY nhom, ktv_id").bind(ky).all();
    return c.json({ rows: (rs.results as any[]).map((x) => ({ ...x, du_lieu: JSON.parse(x.du_lieu) })) });
  });
}
