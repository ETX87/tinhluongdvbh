/** Muc "Việc chờ": dem viec theo vai tro. Moi vai tro xem duoc. Logic: lib/viecCho.ts */
import type { Hono, Context } from "hono";
import type { Env } from "../types";
import { kyHopLe } from "../lib/ky";
import { kyBoCa, kyCuaCa, tienDoCa } from "../lib/tienDoCa";
import { caBoQua, giaiThichBo, KET_LUAN, ketLuanKy, LY_DO_BO } from "../lib/ketLuanCa";
import { lichSuBuoc, quyTrinhKy } from "../lib/quyTrinh";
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
  /** So quy trinh cua ky: tung buoc tinh tu dau, ai quyet, dung han hay cham (lib/quyTrinh.ts). Moi vai tro xem duoc, khong co so tien */
  r.get("/ky/:ky/quy-trinh", async (c: C) => {
    const ky = c.req.param("ky");
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    const x = await quyTrinhKy(c.env.DB, ky);
    return x ? c.json(x) : c.json({ error: "KY_CHUA_MO" }, 404);
  });
  r.get("/ky/:ky/quy-trinh/:buoc", async (c: C) => {
    const ky = c.req.param("ky");
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    const x = await lichSuBuoc(c.env.DB, ky, c.req.param("buoc") ?? "");
    return x ? c.json({ lich_su: x }) : c.json({ error: "THAM_SO_SAI" }, 400);
  });
  /** Moi ca cua ky co duoc tinh luong khong, buoc nao con ton + ca bi bo kem ly do (lib/ketLuanCa.ts). Khong co so tien */
  r.get("/ca-ket-luan", async (c: C) => {
    const ky = c.req.query("ky");
    return kyHopLe(ky) ? c.json(await ketLuanKy(c.env.DB, ky)) : c.json({ error: "KY_SAI" }, 400);
  });
  /** Tien do 1 ca (8 buoc + ket luan). Ca bi bo luc lay du lieu -> ket luan "khong vao ky". Khong thay -> tra ky dang co / da bo ca de giao dien chuyen sang */
  r.get("/ca-tien-do", async (c: C) => {
    const ky = c.req.query("ky"), id = (c.req.query("id") ?? "").trim();
    if (!kyHopLe(ky) || !id || id.length > 60) return c.json({ error: "THAM_SO_SAI" }, 400);
    const x = await tienDoCa(c.env.DB, ky, id);
    if (!x) {
      const [b, ky_co, ky_bo] = await Promise.all([caBoQua(c.env.DB, ky, id), kyCuaCa(c.env.DB, id), kyBoCa(c.env.DB, id)]);
      if (!b) return c.json({ error: "KHONG_THAY_CA", ky_co, ky_bo }, 404);
      return c.json({ ky, id, bo: { ...b, ten_ly_do: LY_DO_BO[b.ly_do] }, ky_co, ket_luan: { k: "bo", dau: KET_LUAN.bo.dau, chu: giaiThichBo(b), ghi_chu: null }, dvbh: `${c.env.DVBH_API_BASE}/?ca=${encodeURIComponent(id)}` });
    }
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
