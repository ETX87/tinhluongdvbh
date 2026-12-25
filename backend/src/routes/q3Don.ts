/** Man Ky luong > Q3 doanh thu, tab Don (BRD buoc 2). Xem: moi vai tro. Keo: quyen "nhap". Logic: lib/keoQ3.ts, lib/lada.ts. */
import type { Hono, Context } from "hono";
import type { Env } from "../types";
import { kyCong, kyHopLe, kyKhoa } from "../lib/ky";
import { keoQ3 } from "../lib/keoQ3";
import { napChinhSach } from "../lib/chinhSachQ3";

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

export function dangKyQ3Don(r: Hono<{ Bindings: Env }>, ghiNhatKy: (db: D1Database, x: any) => Promise<void>) {
  r.get("/q3-don", async (c: C) => {
    const ky = c.req.query("ky") ?? "", db = c.env.DB;
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    const [rows, lan, khoa, cs] = await Promise.all([donQ3(db, ky), db.prepare("SELECT * FROM q3_lan_keo WHERE ky = ? ORDER BY id DESC LIMIT 20").bind(ky).all(), kyKhoa(db, ky), napChinhSach(db, ky)]);
    return c.json({ rows, lan_keo: lan.results, khoa, co_khoa_lada: !!c.env.CENTER3T_API_TOKEN, co_chinh_sach: !!cs });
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
