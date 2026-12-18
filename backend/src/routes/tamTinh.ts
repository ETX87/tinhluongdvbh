/** Tam tinh tram + chenh lech N-1 (logic: lib/tamTinh.ts). GET = xem; chot so tam tinh xay ra khi len lich mail tam tinh (routes/mail.ts). */
import type { Hono, Context } from "hono";
import type { Env } from "../types";
import { kyHopLe } from "../lib/ky";
import { bangTamTinh } from "../lib/tamTinh";
import { DAI_KM, NHOM_BK, bangKeLN } from "../lib/bangKe";

type C = Context<{ Bindings: Env }>;

export function dangKyTamTinh(r: Hono<{ Bindings: Env }>) {
  /** Bang tam tinh tung tram (LN / DH): tam tinh N + chenh N-1 = de nghi xuat hoa don */
  r.get("/ky/:ky/tam-tinh", async (c: C) => {
    const ky = c.req.param("ky");
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    const db = c.env.DB;
    const [ds, ns] = await Promise.all([bangTamTinh(db, ky), db.prepare("SELECT id, ten, email, mien, tinh FROM nhan_su").all()]);
    const ten = new Map((ns.results as any[]).map((x) => [String(x.id).toLowerCase(), x]));
    const rows = ds.map((d) => { const n = ten.get(d.ktv_id.toLowerCase()) ?? {}; return { ...d, ten: n.ten ?? null, email: n.email ?? null, mien: n.mien ?? null, tinh: n.tinh ?? null }; });
    const tong = (f: (x: (typeof rows)[number]) => number) => rows.reduce((s, x) => s + f(x), 0);
    return c.json({
      rows,
      tong: { hoa_don: tong((x) => x.de_nghi.sau_vat), thuc_linh: tong((x) => x.de_nghi.thuc_linh), chenh_sau_vat: tong((x) => x.chenh.sau_vat), so_tram: new Set(rows.map((x) => x.ktv_id.toLowerCase())).size },
      da_chot: rows.some((x) => x.nguon_tam_tinh !== "chua_chot"),
    });
  });

  /** Bang ke loc nuoc theo nhom cong viec x khoang km (moi nguoi, hoac ?ktv=) */
  r.get("/ky/:ky/bang-ke", async (c: C) => {
    const ky = c.req.param("ky"), ktv = (c.req.query("ktv") ?? "").toLowerCase();
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    const bk = await bangKeLN(c.env.DB, ky);
    const rows = [...bk.entries()].filter(([k]) => !ktv || k === ktv).map(([k, v]) => ({ ktv_id: k, ...v }));
    return c.json({ rows, nhom: NHOM_BK, dai_km: DAI_KM });
  });
}
