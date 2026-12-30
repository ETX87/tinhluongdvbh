import { Hono } from "hono";
import type { Env } from "./types";
import authRoutes from "./routes/auth";
import apiRoutes from "./routes/api";
import congRoutes from "./routes/cong";
import { xuLyHangDoi } from "./lib/gmail";
import { lichKeoQ3 } from "./lib/keoQ3";
import { lichTuChot } from "./lib/choXacNhan";
import { lichTuDong } from "./lib/tuDong";

const app = new Hono<{ Bindings: Env }>();
app.route("/api/auth", authRoutes);
app.route("/api/cong", congRoutes);   // cong CTV / Tram: khong dang nhap, ma link ky HMAC (dat TRUOC /api)
app.route("/api", apiRoutes);
app.onError((err, c) => { console.error(err); return c.json({ error: "INTERNAL_ERROR", chi_tiet: String(err?.message ?? err) }, 500); });
app.get("*", (c) => c.env.ASSETS.fetch(c.req.raw));

export default {
  fetch: app.fetch,
  /** Cron moi phut (wrangler.jsonc triggers): gui lo mail den han trong hang doi · 06:15 keo don Q3 tu Lada · 15 phut 1 lan tu chot ca het han xac nhan · luong tu chay (lib/tuDong.ts) */
  async scheduled(_e: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(xuLyHangDoi(env).then((k) => { if (k.gui || k.loi) console.log("hang doi mail", JSON.stringify(k)); }).catch((e) => console.error("cron mail", e)));
    ctx.waitUntil(lichTuChot(env).catch((e) => console.error("cron tu chot", e)));
    ctx.waitUntil(lichTuDong(env).catch((e) => console.error("cron tu dong", e)));
    ctx.waitUntil(lichKeoQ3(env).catch((e) => console.error("cron keo Q3", e)));
  },
};
