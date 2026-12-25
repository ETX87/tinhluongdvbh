/** Man Ky luong > Q3 doanh thu, tab Don + Nguoi (BRD buoc 2, 3). Xem: moi vai tro. Keo: quyen "nhap". Logic: lib/keoQ3.ts, lib/lada.ts, lib/tinhQ3.ts. */
import type { Hono, Context } from "hono";
import type { Env } from "../types";
import { kyCong, kyHopLe, kyKhoa } from "../lib/ky";
import { keoQ3 } from "../lib/keoQ3";
import { gonChinhSach, kiemChinhSach, napChinhSach } from "../lib/chinhSachQ3";
import { kyGiaQ3, napGiaQ3 } from "../lib/giaQ3";
import { tachDon, tinhQ3, trongPhamVi, type BangGia, type DonTinh } from "../lib/tinhQ3";

type C = Context<{ Bindings: Env }>;
/** Ket qua so tong tien voi ca DVBH: khop | lech | khong_ma | khong_thay (co ma nhung khong co ca trong app) | chua_co (app chua co ca ky nay) */
export async function donQ3(db: D1Database, ky: string) {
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

export function dangKyQ3Don(r: Hono<{ Bindings: Env }>, ghiNhatKy: (db: D1Database, x: any) => Promise<void>) {
  r.get("/q3-don", async (c: C) => {
    const ky = c.req.query("ky") ?? "", db = c.env.DB;
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    const [ds, lan, khoa, cs, gia] = await Promise.all([donQ3(db, ky), db.prepare("SELECT * FROM q3_lan_keo WHERE ky = ? ORDER BY id DESC LIMIT 20").bind(ky).all(), kyKhoa(db, ky), napChinhSach(db, ky), napGiaQ3(db, ky)]);
    // Q3 tam tinh truc tiep moi lan mo (doi gia / chinh sach la doi ngay); ban da duyet chup rieng o phan 5
    const G = gia && bangGia(gia), kq = cs && G ? tinhQ3(ds as DonTinh[], cs.du_lieu, cs.nguoi, G) : [], ten = await tenNguoi(db, kq.map((x) => x.tai_khoan));
    const cho = new Map((cs?.nguoi ?? []).filter((x) => x.tinh_cho && x.che_do !== "loai").map((x) => [x.tai_khoan.toLowerCase(), x.tinh_cho!.toLowerCase()]));
    const rows = ds.map((d: any) => {
      const v = cs && G && trongPhamVi(d, cs.du_lieu) ? tachDon(d, G, (cs.du_lieu.vung.bac.tinh.includes(d.tinh) ? cs.du_lieu.vung.bac : cs.du_lieu.vung.nam).goi_cao_tu) : null;
      return { ...d, tinh_cho: cho.get(d.tai_khoan) ?? d.tai_khoan, tach: v?.loai ?? null, thieu_gia: v?.thieu_gia ?? [] };
    });
    return c.json({ rows, nguoi: kq.map((x) => ({ ...x, ten: ten.get(x.tai_khoan) ?? null })), lan_keo: lan.results, khoa, co_khoa_lada: !!c.env.CENTER3T_API_TOKEN, co_chinh_sach: !!cs, ky_chinh_sach: cs?.ky ?? null, ky_gia: gia?.ky ?? null });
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
      db.prepare("SELECT id_lada, ma_ca, tai_khoan, ktv, tinh, ngay_hen, nguon_lead, san_pham, tong, con FROM q3_don WHERE ky = ? AND con = 1").bind(kyThu).all(), napChinhSach(db, b.ky), kyGiaQ3(db, kyThu)]);
    const gia = kg ? await napGiaQ3(db, kyThu) : null;
    if (!gia) return c.json({ error: "CHUA_CO_BANG_GIA_Q3" }, 409);
    const ds = (don.results as any[]).map((x) => ({ ...x, san_pham: JSON.parse(x.san_pham) })) as DonTinh[], G = bangGia(gia), moi = gonChinhSach(b.du_lieu), ng = cu?.nguoi ?? [];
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
