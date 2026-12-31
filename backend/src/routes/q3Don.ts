/** Man Ky luong > Q3 doanh thu, tab Nguoi + Don + Co (BRD buoc 2, 3, 4). Xem: moi vai tro. Keo, xu ly co: quyen "nhap". Logic: lib/keoQ3.ts, lib/lada.ts, lib/tinhQ3.ts, lib/coQ3.ts. */
import type { Hono, Context } from "hono";
import type { Env } from "../types";
import { kyCong, kyHopLe, kyKhoa, nowVN } from "../lib/ky";
import { keoQ3 } from "../lib/keoQ3";
import { gonChinhSach, kiemChinhSach, napChinhSach } from "../lib/chinhSachQ3";
import { kyGiaQ3, napGiaQ3 } from "../lib/giaQ3";
import { lyDoNgoai, mucGoiCao, tachDon, tinhQ3, trongPhamVi, type BangGia, type KqNguoi } from "../lib/tinhQ3";
import { giaiThichQ3, phepDon, VI_LOAI, type DonGT } from "../lib/giaiThichQ3";
import { CACH_CO, apXuLy, donTinh, taoCo, type DonKiem, type XuLy } from "../lib/coQ3";

type C = Context<{ Bindings: Env }>;
/** Ket qua so tong tien voi ca DVBH: khop | lech | khong_ma | khong_thay (co ma nhung khong co ca trong app) | chua_co (app chua co ca ky nay) */
export async function donQ3(db: D1Database, ky: string): Promise<DonKiem[]> {
  const [d, ca, co] = await db.batch([
    db.prepare("SELECT id_lada, ma_ca, tai_khoan, ktv, tinh, ngay_hen, ngay_chot, nguon_lead, loai_lead, san_pham, tong, con, them_luc, doi_luc FROM q3_don WHERE ky = ? ORDER BY ngay_hen DESC, id_lada DESC").bind(ky),
    db.prepare(`SELECT id, dt_sp + dt_lk + dt_dv AS tong FROM ca_ky WHERE ky IN (?1, ?2, ?3) AND id IN (SELECT ma_ca FROM q3_don WHERE ky = ?2 AND con = 1 AND ma_ca IS NOT NULL)`).bind(kyCong(ky, -1), ky, kyCong(ky, 1)),
    db.prepare("SELECT 1 AS co FROM ca_ky WHERE ky = ? LIMIT 1").bind(ky),
  ]);
  const dvbh = new Map((ca.results as any[]).map((x) => [x.id as string, Number(x.tong)])), coCa = co.results.length > 0, lada = new Map<string, number>();
  for (const x of d.results as any[]) if (x.con && x.ma_ca) lada.set(x.ma_ca, (lada.get(x.ma_ca) ?? 0) + x.tong);     // 1 ca co the co nhieu don
  return (d.results as any[]).map((x) => {
    const t = x.ma_ca ? dvbh.get(x.ma_ca) : undefined;
    const kiem = !x.ma_ca ? "khong_ma" : t === undefined ? (coCa ? "khong_thay" : "chua_co") : Math.abs(t - lada.get(x.ma_ca)!) < 1 ? "khop" : "lech";
    return { ...x, san_pham: JSON.parse(x.san_pham), tong_dvbh: t ?? null, kiem: x.con ? kiem : "mat" };
  });
}

const bangGia = (g: NonNullable<Awaited<ReturnType<typeof napGiaQ3>>>): BangGia => new Map(g.rows.map((r) => [r.ma, { loai: r.loai, gia: r.gia_dung }]));
async function tenNguoi(db: D1Database, ids: string[]) {
  const r = (await db.prepare("SELECT lower(id) AS id, ten FROM nhan_su WHERE lower(id) IN (SELECT value FROM json_each(?))").bind(JSON.stringify(ids)).all()).results as { id: string; ten: string | null }[];
  return new Map(r.map((x) => [x.id, x.ten]));
}

const napXuLy = async (db: D1Database, ky: string) => (await db.prepare("SELECT loai, khoa, cach, van_tay, ly_do, boi, luc FROM q3_co_xu_ly WHERE ky = ?").bind(ky).all()).results as unknown as XuLy[];
/** Q3 tam + co cua 1 ky, tinh truc tiep tu don (phan 5 dung lai de chup ban duyet) */
export async function tinhKyQ3(db: D1Database, ky: string) {
  const [ds, cs, gia, xl] = await Promise.all([donQ3(db, ky), napChinhSach(db, ky), napGiaQ3(db, ky), napXuLy(db, ky)]);
  const G = gia && bangGia(gia), ap = apXuLy(ds, xl), kq = cs && G ? tinhQ3(donTinh(ap), cs.du_lieu, cs.nguoi, G) : [];
  const ten = await tenNguoi(db, [...new Set([...kq.map((x) => x.tai_khoan), ...ds.map((x) => x.tai_khoan)])]);
  const cho = new Map((cs?.nguoi ?? []).filter((x) => x.tinh_cho && x.che_do !== "loai").map((x) => [x.tai_khoan.toLowerCase(), x.tinh_cho!.toLowerCase()]));
  const rows = ap.map((d) => {
    const v = cs && G && trongPhamVi(d, cs.du_lieu) ? tachDon(d, G, mucGoiCao(cs.du_lieu, d.tinh)) : null;
    return { ...d, tinh_cho: cho.get(d.tai_khoan) ?? d.tai_khoan, tach: d.bo ? null : v?.loai ?? null, thieu_gia: d.bo ? [] : v?.thieu_gia ?? [] };
  });
  const co = cs && G ? taoCo(ds, cs.du_lieu, cs.nguoi, kq, new Map(rows.filter((x) => x.thieu_gia.length).map((x) => [x.id_lada, x.thieu_gia])), new Set(ten.keys()), xl) : [];
  return { rows, nguoi: kq.map((x) => ({ ...x, ten: ten.get(x.tai_khoan) ?? null })), co, cs, gia };
}
/** Don kem phep tach tien va ly do khong tinh; cung ham tachDon / lyDoNgoai voi may tinh nen khong lech nhau */
function donGiaiThich(k: Awaited<ReturnType<typeof tinhKyQ3>>): DonGT[] {
  if (!k.cs || !k.gia) return [];
  const G = bangGia(k.gia), cs = k.cs.du_lieu, bo = new Set(k.cs.nguoi.filter((x) => x.che_do === "loai").map((x) => x.tai_khoan.toLowerCase()));
  return k.rows.map((d) => {
    const vi = d.bo ? "bo" : lyDoNgoai(d, cs) ?? (bo.has(d.tai_khoan.toLowerCase()) || bo.has(d.tinh_cho) ? "tk_loai" : null), t = tachDon(d, G, mucGoiCao(cs, d.tinh));
    return { id_lada: d.id_lada, ma_ca: d.ma_ca, tai_khoan: d.tai_khoan, tinh: d.tinh, ngay_hen: d.ngay_hen, tong: d.tong, tong_lada: d.tong_lada, loai: vi && vi !== "tk_loai" ? null : t.loai, phep: vi && vi !== "tk_loai" ? [] : phepDon(t.buoc, d.tong, t.loai), loai_vi: vi ? VI_LOAI[vi] : null, tinh_cho: d.tinh_cho } as DonGT & { tinh_cho: string };
  });
}
/** Giai thich Q3 cua 1 nguoi (nguoi = tai khoan nhan), hoac ca ky khi khong truyen nguoi. duyet = dung ban chup luc duyet */
export async function giaiThichKy(db: D1Database, ky: string, nguoi: string | null, duyet: boolean) {
  const [k, keo, us] = await Promise.all([tinhKyQ3(db, ky), db.prepare("SELECT MAX(xong_luc) AS luc FROM q3_lan_keo WHERE ky = ? AND trang_thai = 'ok'").bind(ky).first<{ luc: string | null }>(), db.prepare("SELECT email, ten FROM users").all()]);
  const T = new Map((us.results as { email: string; ten: string | null }[]).map((x) => [x.email.toLowerCase(), x.ten])), ten = (e: string) => T.get(e.toLowerCase()) || e;
  const don = donGiaiThich(k) as (DonGT & { tinh_cho: string })[], canCu = { cs: k.cs, gia: k.gia, keo_luc: keo?.luc ?? null, co: k.co, ten };
  if (!nguoi) {
    const nhom = new Map<string, { so_don: number; tien: number }>();
    for (const d of don) if (d.loai_vi) { const z = nhom.get(d.loai_vi) ?? { so_don: 0, tien: 0 }; z.so_don++; z.tien += d.tong; nhom.set(d.loai_vi, z); }
    const tong = k.nguoi.reduce((s, x) => s + x.q3, 0), tinh = don.filter((d) => !d.loai_vi);
    const gt = k.nguoi.map((x) => giaiThichQ3(x, don.filter((d) => d.tinh_cho === x.tai_khoan && d.loai), [], canCu));
    return { ky, tong, so_don: tinh.length, dt: tinh.reduce((s, d) => s + Math.max(0, d.tong), 0), nguoi: k.nguoi.filter((x) => x.q3).map((x) => ({ tai_khoan: x.tai_khoan, ten: x.ten ?? x.ktv, q3: x.q3 })), khong_tinh: [...nhom].map(([l, z]) => ({ l, ...z })), lech: gt.filter((x) => !x.khop).map((x) => x.tai_khoan) };
  }
  if (duyet) {
    const r = await db.prepare("SELECT du_lieu, gui_boi, gui_luc, xu_boi, xu_luc FROM q3_duyet WHERE ky = ? AND tai_khoan = ? AND trang_thai = 'da_duyet'").bind(ky, nguoi).first<{ du_lieu: string; gui_boi: string; gui_luc: string; xu_boi: string | null; xu_luc: string | null }>(), b = r && (JSON.parse(r.du_lieu) as { nguoi: KqNguoi | null; don: Record<string, number> });
    if (!b?.nguoi) return null;
    const D = new Map(don.map((d) => [d.id_lada, d])), ds = Object.entries(b.don).map(([id, tong]): DonGT => { const d = D.get(id); return { id_lada: id, ma_ca: d?.ma_ca ?? null, tai_khoan: d?.tai_khoan ?? "", tinh: d?.tinh ?? "", ngay_hen: d?.ngay_hen ?? "", tong, tong_lada: d?.tong_lada ?? tong, loai: null, phep: [], loai_vi: null }; });
    return { ky, duyet: true, ...giaiThichQ3(b.nguoi, ds, [], canCu, r) };
  }
  const x = k.nguoi.find((z) => z.tai_khoan === nguoi);
  return x ? { ky, duyet: false, ...giaiThichQ3(x, don.filter((d) => d.tinh_cho === nguoi && d.loai), don.filter((d) => d.tinh_cho === nguoi && !d.loai), canCu) } : null;
}
const tongQ3 = (k: { nguoi: { q3: number }[] }) => k.nguoi.reduce((s, x) => s + x.q3, 0);

export function dangKyQ3Don(r: Hono<{ Bindings: Env }>, ghiNhatKy: (db: D1Database, x: any) => Promise<void>) {
  r.get("/q3-don", async (c: C) => {
    const ky = c.req.query("ky") ?? "", db = c.env.DB;
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    // tinh truc tiep moi lan mo (doi gia / chinh sach / xu ly co la doi ngay); ban da duyet chup rieng o phan 5
    const [k, lan, khoa] = await Promise.all([tinhKyQ3(db, ky), db.prepare("SELECT * FROM q3_lan_keo WHERE ky = ? ORDER BY id DESC LIMIT 20").bind(ky).all(), kyKhoa(db, ky)]);
    return c.json({ rows: k.rows, nguoi: k.nguoi, co: k.co, lan_keo: lan.results, khoa, co_khoa_lada: !!c.env.CENTER3T_API_TOKEN, co_chinh_sach: !!k.cs, ky_chinh_sach: k.cs?.ky ?? null, ky_gia: k.gia?.ky ?? null });
  });
  /** Vi sao ra so nay: ca ky hoac 1 nguoi. Quyen nhu /q3-don (ai xem duoc so Q3 thi xem duoc phep tinh) */
  r.get("/q3-giai-thich", async (c: C) => {
    const ky = c.req.query("ky") ?? "", ng = (c.req.query("nguoi") ?? "").trim().toLowerCase();
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    const x = await giaiThichKy(c.env.DB, ky, ng || null, c.req.query("ban") === "duyet");
    return x ? c.json(x) : c.json({ error: "KHONG_TIM_THAY" }, 404);
  });
  /** Dong co (1 hoac nhieu co cung luc). Chi nhan co dang mo va cach xu ly hop le; van tay lay tu so HIEN TAI, khong tin so FE gui. */
  r.post("/q3-co/xu-ly", async (c: C) => {
    const b = await c.req.json<{ ky: string; muc: { loai: string; khoa: string; cach: string; van_tay: string }[]; ly_do: string }>(), db = c.env.DB;
    if (!kyHopLe(b.ky)) return c.json({ error: "KY_SAI" }, 400);
    if (!(b.ly_do ?? "").trim()) return c.json({ error: "CAN_LY_DO" }, 400);
    if (!Array.isArray(b.muc) || !b.muc.length || b.muc.length > 500 || b.muc.some((x) => !CACH_CO[x?.loai]?.includes(x.cach))) return c.json({ error: "THAM_SO_SAI" }, 400);
    const truoc = await tinhKyQ3(db, b.ky), C0 = new Map(truoc.co.map((x) => [`${x.loai}|${x.khoa}`, x])), ds = [...new Map(b.muc.map((x) => [`${x.loai}|${x.khoa}`, x])).values()];
    const lech = ds.filter((x) => C0.get(`${x.loai}|${x.khoa}`)?.van_tay !== x.van_tay);
    if (lech.length) return c.json({ error: "CO_DA_DOI", chi_tiet: lech.slice(0, 3).map((x) => x.khoa).join(", ") }, 409);
    const ai = c.get("user").email, luc = nowVN(), lyDo = b.ly_do.trim().slice(0, 500);
    await db.prepare(`INSERT INTO q3_co_xu_ly (ky, loai, khoa, cach, van_tay, ly_do, boi, luc) SELECT ?1, json_extract(value,'$.loai'), json_extract(value,'$.khoa'), json_extract(value,'$.cach'), json_extract(value,'$.van_tay'), ?2, ?3, ?4 FROM json_each(?5) WHERE true
      ON CONFLICT (ky, loai, khoa) DO UPDATE SET cach = excluded.cach, van_tay = excluded.van_tay, ly_do = excluded.ly_do, boi = excluded.boi, luc = excluded.luc`).bind(b.ky, lyDo, ai, luc, JSON.stringify(ds.map(({ loai, khoa, cach, van_tay }) => ({ loai, khoa, cach, van_tay })))).run();
    const sau = await tinhKyQ3(db, b.ky), tong = { tong_truoc: tongQ3(truoc), tong_sau: tongQ3(sau) };
    await ghiNhatKy(db, { nguoi: ai, hanh_dong: "Xử lý cờ Q3", ky: b.ky, doi_tuong: ds.slice(0, 20).map((x) => x.khoa).join(", "), truoc: { q3: tong.tong_truoc, xu_ly: ds.map((x) => C0.get(`${x.loai}|${x.khoa}`)?.xu_ly).filter(Boolean) }, sau: { q3: tong.tong_sau, xu_ly: ds.map((x) => ({ loai: x.loai, khoa: x.khoa, cach: x.cach })) }, ly_do: lyDo });
    return c.json({ ok: true, so_co: ds.length, ...tong });
  });
  /** Mo lai co da dong (bo quyet dinh) */
  r.post("/q3-co/mo-lai", async (c: C) => {
    const b = await c.req.json<{ ky: string; loai: string; khoa: string; ly_do: string }>(), db = c.env.DB;
    if (!kyHopLe(b.ky)) return c.json({ error: "KY_SAI" }, 400);
    if (!(b.ly_do ?? "").trim()) return c.json({ error: "CAN_LY_DO" }, 400);
    const cu = (await napXuLy(db, b.ky)).find((x) => x.loai === b.loai && x.khoa === b.khoa);
    if (!cu) return c.json({ error: "KHONG_TIM_THAY" }, 404);
    const truoc = tongQ3(await tinhKyQ3(db, b.ky));
    await db.prepare("DELETE FROM q3_co_xu_ly WHERE ky = ? AND loai = ? AND khoa = ?").bind(b.ky, b.loai, b.khoa).run();
    const sau = tongQ3(await tinhKyQ3(db, b.ky));
    await ghiNhatKy(db, { nguoi: c.get("user").email, hanh_dong: "Mở lại cờ Q3", ky: b.ky, doi_tuong: b.khoa, truoc: { q3: truoc, xu_ly: cu }, sau: { q3: sau }, ly_do: b.ly_do.trim() });
    return c.json({ ok: true, tong_truoc: truoc, tong_sau: sau });
  });
  /** Xem truoc anh huong khi doi chinh sach: tinh thu tren 1 ky da co don (mac dinh ky gan nhat), KHONG ghi gi. Truoc = ban dang luu ap cho ky b.ky. */
  r.post("/q3-chinh-sach/xem-truoc", async (c: C) => {
    const b = await c.req.json<{ ky: string; du_lieu: unknown; ky_thu?: string }>(), db = c.env.DB;
    if (!kyHopLe(b.ky) || (b.ky_thu && !kyHopLe(b.ky_thu))) return c.json({ error: "KY_SAI" }, 400);
    const loi = kiemChinhSach(b.du_lieu);
    if (loi.length) return c.json({ error: "DU_LIEU_LOI", loi: loi.map((l) => ({ loi: l })), chi_tiet: loi[0] }, 400);
    const cac = ((await db.prepare("SELECT DISTINCT ky FROM q3_don WHERE con = 1 ORDER BY ky DESC LIMIT 12").all()).results as { ky: string }[]).map((x) => x.ky), kyThu = b.ky_thu ?? cac[0];
    if (!kyThu || !cac.includes(kyThu)) return c.json({ error: "CHUA_CO_DON_Q3" }, 409);
    const [don, cu, kg] = await Promise.all([
      donQ3(db, kyThu), napChinhSach(db, b.ky), kyGiaQ3(db, kyThu)]);
    const gia = kg ? await napGiaQ3(db, kyThu) : null;
    if (!gia) return c.json({ error: "CHUA_CO_BANG_GIA_Q3" }, 409);
    const ds = donTinh(apXuLy(don, await napXuLy(db, kyThu))).filter((x) => x.con), G = bangGia(gia), moi = gonChinhSach(b.du_lieu), ng = cu?.nguoi ?? [];
    const T = new Map((cu ? tinhQ3(ds, cu.du_lieu, ng, G) : []).map((x) => [x.tai_khoan, x])), S = new Map(tinhQ3(ds, moi, ng, G).map((x) => [x.tai_khoan, x])), ids = [...new Set([...T.keys(), ...S.keys()])];
    const ten = await tenNguoi(db, ids), dem = (m: typeof T) => ({ tong: [...m.values()].reduce((s, x) => s + x.q3, 0), nguoi: [...m.values()].filter((x) => x.q3 > 0).length });
    const doi = ids.map((id) => ({ tai_khoan: id, ten: ten.get(id) ?? null, ktv: (S.get(id) ?? T.get(id))!.ktv, dt: (S.get(id) ?? T.get(id))!.dt, truoc: T.get(id)?.q3 ?? 0, sau: S.get(id)?.q3 ?? 0 })).filter((x) => x.truoc !== x.sau).sort((x, y) => Math.abs(y.sau - y.truoc) - Math.abs(x.sau - x.truoc));
    // don chi keo theo tinh + nguon cua chinh sach dang luu: them tinh / nguon moi thi ky thu chua co don do
    const tap = (d: typeof moi) => new Set([...d.vung.bac.tinh, ...d.vung.nam.tinh, ...d.nguon_lead.map((x) => x.toLowerCase())]), coCu = cu ? tap(cu.du_lieu) : null;
    return c.json({ ky_thu: kyThu, cac_ky: cac, so_don: ds.length, truoc: cu ? dem(T) : null, sau: dem(S), doi, them_pham_vi: coCu ? [...tap(moi)].filter((x) => !coCu.has(x)) : [] });
  });
  r.post("/q3-don/keo", async (c: C) => {
    const b = await c.req.json<{ ky: string; cho_giam?: boolean; ly_do?: string }>();
    if (!kyHopLe(b.ky)) return c.json({ error: "KY_SAI" }, 400);
    if (b.cho_giam && !(b.ly_do ?? "").trim()) return c.json({ error: "CAN_LY_DO" }, 400);
    const ai = c.get("user").email, k = await keoQ3(c.env, b.ky, ai, !!b.cho_giam);
    if (k.trang_thai === "ban") return c.json({ error: "DANG_KEO", chi_tiet: "Đang có lượt kéo khác, chờ vài phút" }, 409);
    if (k.trang_thai === "loi") { const [ma, ct] = (k.loi ?? "LADA_LOI").split(/: (.*)/s); return c.json({ error: /^[A-Z0-9_]+$/.test(ma) ? ma : "LADA_LOI", chi_tiet: ct ?? (/^[A-Z0-9_]+$/.test(ma) ? undefined : k.loi) }, ma === "KY_DA_KHOA" || ma === "CHUA_CO_CHINH_SACH" ? 409 : 502); }
    await ghiNhatKy(c.env.DB, { nguoi: ai, hanh_dong: "Kéo đơn Q3 từ Lada", ky: b.ky, sau: k, ly_do: b.ly_do?.trim() || null });
    return c.json(k);
  });
}
