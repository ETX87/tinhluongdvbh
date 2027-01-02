import { Hono } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import type { AppUser, Env } from "../types";
import { signSession } from "../lib/jwt";
import { docXemNhu } from "../lib/xemNhu";
import { verifySessionMiddleware, SESSION_COOKIE, SESSION_TTL_SECONDS, cookieOpts, VAI_TRO } from "../middleware/session";

const app = new Hono<{ Bindings: Env }>();
const STATE = "tinhluong_oauth_state";

app.get("/login", (c) => {
  const state = crypto.randomUUID();
  setCookie(c, STATE, state, { ...cookieOpts(c), maxAge: 600 });
  const p = new URLSearchParams({ client_id: c.env.GOOGLE_CLIENT_ID, redirect_uri: c.env.GOOGLE_REDIRECT_URI, response_type: "code",
    scope: "openid email profile", state, access_type: "online", prompt: "select_account" });
  return c.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${p}`);
});

app.get("/callback", async (c) => {
  const code = c.req.query("code"), state = c.req.query("state"), saved = getCookie(c, STATE);
  deleteCookie(c, STATE, { path: "/" });
  if (!code || !state || state !== saved) return c.json({ error: "INVALID_OAUTH_STATE" }, 400);
  const tok = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: c.env.GOOGLE_CLIENT_ID, client_secret: c.env.GOOGLE_CLIENT_SECRET, code, grant_type: "authorization_code", redirect_uri: c.env.GOOGLE_REDIRECT_URI }),
  });
  if (!tok.ok) return c.json({ error: "OAUTH_TOKEN_EXCHANGE_FAILED" }, 502);
  const { access_token } = (await tok.json()) as { access_token: string };
  const ui = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", { headers: { Authorization: `Bearer ${access_token}` } });
  if (!ui.ok) return c.json({ error: "OAUTH_USERINFO_FAILED" }, 502);
  const p = (await ui.json()) as { email: string; email_verified: boolean; name?: string };
  if (!p.email_verified) return c.json({ error: "EMAIL_NOT_VERIFIED" }, 403);
  const boot = p.email === c.env.BOOTSTRAP_ADMIN_EMAIL;
  await c.env.DB.prepare(`INSERT INTO users (email, ten, vai_tro, trang_thai_duyet) VALUES (?, ?, ?, ?)
    ON CONFLICT(email) DO UPDATE SET ten = COALESCE(users.ten, excluded.ten)`)
    .bind(p.email, p.name ?? null, boot ? "Admin" : null, boot ? "Da duyet" : "Cho duyet").run();
  await c.env.DB.prepare("INSERT INTO login_log (email, ip, user_agent) VALUES (?, ?, ?)")
    .bind(p.email, c.req.header("CF-Connecting-IP") ?? null, c.req.header("User-Agent") ?? null).run();
  setCookie(c, SESSION_COOKIE, await signSession({ email: p.email }, c.env.SESSION_SECRET, SESSION_TTL_SECONDS), cookieOpts(c));
  return c.redirect(c.env.FRONTEND_URL);
});

/** Chi chay local (.dev.vars LOCAL_DEV_BYPASS_AUTH=true): dang nhap thang bang tai khoan bootstrap,
 *  hoac ?vai_tro=<VAI_TRO> -> tai khoan thu "thu-<vai tro>@local.test" (kiem thu phan quyen). */
app.get("/dev-login", async (c) => {
  if (c.env.LOCAL_DEV_BYPASS_AUTH !== "true") return c.json({ error: "NOT_FOUND" }, 404);
  const vt = c.req.query("vai_tro");
  if (vt && !VAI_TRO.includes(vt as any)) return c.json({ error: "VAI_TRO_SAI" }, 400);
  const email = vt ? `thu-${vt.toLowerCase().replace(/\s+/g, "-")}@local.test` : c.env.BOOTSTRAP_ADMIN_EMAIL;
  await c.env.DB.prepare("INSERT OR IGNORE INTO users (email, ten, vai_tro, trang_thai_duyet) VALUES (?, ?, ?, 'Da duyet')").bind(email, vt ? `Thử ${vt}` : "Admin (local)", vt ?? "Admin").run();
  setCookie(c, SESSION_COOKIE, await signSession({ email }, c.env.SESSION_SECRET, SESSION_TTL_SECONDS), cookieOpts(c));
  return c.redirect(c.req.query("ve") ?? "/");
});

app.post("/logout", (c) => { deleteCookie(c, SESSION_COOKIE, { path: "/" }); return c.json({ ok: true }); });

app.get("/me", verifySessionMiddleware, async (c) => {
  const u = await c.env.DB.prepare("SELECT email, ten, vai_tro, trang_thai_duyet, khu_vuc FROM users WHERE email = ?").bind(c.get("email")).first<AppUser>();
  const nhu = await docXemNhu(c, u, VAI_TRO);
  if (nhu === "SAI") return c.json({ error: "XEM_NHU_SAI" }, 400);
  if (nhu) return c.json({ user: nhu, that: { email: u!.email, ten: u!.ten } });
  return c.json({ user: u ?? { email: c.get("email"), ten: null, vai_tro: null, trang_thai_duyet: "Cho duyet" } });
});

export default app;
