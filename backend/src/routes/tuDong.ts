/** Luong tu chay cua ky: xem trang thai (moi vai tro), bat / tat / chay lai (quyen "nhap"). Logic: lib/tuDong.ts */
import type { Hono, Context } from "hono";
import type { Env } from "../types";
import { kyHopLe, kyKhoa } from "../lib/ky";
import { BUOC_TU_DONG, batTuDong } from "../lib/tuDong";

type C = Context<{ Bindings: Env }>;
export function dangKyTuDong(r: Hono<{ Bindings: Env }>, ghiNhatKy: (db: D1Database, x: any) => Promise<void>) {
  r.get("/ky/:ky/tu-dong", async (c: C) => {
    const ky = c.req.param("ky");
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    const x = await c.env.DB.prepare("SELECT * FROM tu_dong WHERE ky = ?").bind(ky).first<any>();
    return c.json({ buoc: BUOC_TU_DONG, x: x ? { ...x, ket_qua: JSON.parse(x.ket_qua) } : null });
  });
  r.post("/ky/:ky/tu-dong", async (c: C) => {
    const ky = c.req.param("ky"), b = await c.req.json<{ viec: "chay" | "tat" }>().catch(() => null);
    if (!kyHopLe(ky) || !b || !["chay", "tat"].includes(b.viec)) return c.json({ error: "THAM_SO_SAI" }, 400);
    const db = c.env.DB, k = await db.prepare("SELECT tham_so_ky, EXISTS (SELECT 1 FROM danh_gia_ca WHERE ky = ?1 AND nguon = 'excel') AS tep FROM ky_luong WHERE ky = ?1").bind(ky).first<{ tham_so_ky: string | null; tep: number }>();
    if (!k) return c.json({ error: "KY_CHUA_MO" }, 404);
    if (await kyKhoa(db, ky)) return c.json({ error: "KY_DA_KHOA", ky }, 409);
    if (b.viec === "chay") {
      if (!k.tham_so_ky) return c.json({ error: "CHUA_CO_THAM_SO" }, 409);
      if (k.tep) return c.json({ error: "KY_NAP_TU_FILE" }, 409);
      await batTuDong(db, ky);
    } else await db.prepare("UPDATE tu_dong SET bat = 0 WHERE ky = ?").bind(ky).run();
    await ghiNhatKy(db, { nguoi: c.get("user").email, hanh_dong: b.viec === "chay" ? "Chạy lại luồng tự động" : "Tắt luồng tự động", ky });
    return c.json({ ok: true });
  });
}
