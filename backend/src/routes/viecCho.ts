/** Muc "Việc chờ": dem viec theo vai tro. Moi vai tro xem duoc. Logic: lib/viecCho.ts */
import type { Hono, Context } from "hono";
import type { Env } from "../types";
import { kyHopLe } from "../lib/ky";
import { kyCuaCa, tienDoCa } from "../lib/tienDoCa";
import { caNgoaiKv, demViec, KHU_VUC, nguoiChoLoai, nguoiLa, tachKv } from "../lib/viecCho";

type C = Context<{ Bindings: Env }>;
/** Khu vuc dang xem: Giam sat co gan khu vuc -> luon la khu vuc cua minh; nguoi khac -> theo ?kv=MB1,MB2 (khong co = tat ca) */
export function kvXem(c: C): string[] {
  const u = c.get("user");
  return u.vai_tro === "Ra cong ca" && u.khu_vuc ? tachKv(u.khu_vuc) : tachKv(c.req.query("kv")).filter((x) => KHU_VUC.includes(x));
}
/** Khu vuc duoc GHI: chi rang buoc Giam sat */
export const kvGhi = (c: C) => (c.get("user").vai_tro === "Ra cong ca" ? tachKv(c.get("user").khu_vuc) : []);

export function dangKyViecCho(r: Hono<{ Bindings: Env }>) {
  r.get("/viec-cho", async (c: C) => {
    const ky = c.req.query("ky");
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    const kv = kvXem(c), u = c.get("user");
    return c.json({ ...(await demViec(c.env.DB, ky, kv)), kv, kv_co_dinh: u.vai_tro === "Ra cong ca" && !!u.khu_vuc, ds_kv: KHU_VUC, vai_cua_toi: u.vai_tro });
  });
  /** Tien do 1 ca (8 buoc). ky khong co ca nay -> tra ky dang co ca de giao dien chuyen sang */
  r.get("/ca-tien-do", async (c: C) => {
    const ky = c.req.query("ky"), id = (c.req.query("id") ?? "").trim();
    if (!kyHopLe(ky) || !id || id.length > 60) return c.json({ error: "THAM_SO_SAI" }, 400);
    const x = await tienDoCa(c.env.DB, ky, id);
    if (!x) return c.json({ error: "KHONG_THAY_CA", ky_co: await kyCuaCa(c.env.DB, id) }, 404);
    if (await caNgoaiKv(c.env.DB, ky, [id], kvGhi(c))) return c.json({ error: "NGOAI_KHU_VUC" }, 403);
    return c.json({ ...x, dvbh: `${c.env.DVBH_API_BASE}/?ca=${encodeURIComponent(id)}` });
  });
  r.get("/viec-cho/nguoi", async (c: C) => {
    const ky = c.req.query("ky");
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    const [rows, cho_loai] = await Promise.all([nguoiLa(c.env.DB, ky), nguoiChoLoai(c.env.DB, ky)]);
    return c.json({ rows, cho_loai });
  });
}
