/** Gui mail tu dong qua Gmail API (dot S2, 2026-12-18). Logic gui: lib/gmail.ts · mau: lib/mauMail.ts. */
import type { Hono, Context } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import type { Env } from "../types";
import { kyHopLe, nowVN } from "../lib/ky";
import { encryptSecret } from "../lib/secretBox";
import { SCOPE_GMAIL, cheDoThat, xuLyHangDoi } from "../lib/gmail";
import { LOAI_MAIL, mauPhieuLuong, mauTamTinh, mauThu, type NguoiMail } from "../lib/mauMail";
import { bangTamTinh, lenhChotTamTinh, type DongTamTinh } from "../lib/tamTinh";
import { bangKeLN } from "../lib/bangKe";
import { taoMaCong } from "../lib/congMa";

type C = Context<{ Bindings: Env }>;
const STATE = "tinhluong_gmail_state";
/** Moc phai xong truoc khi gui (quy dinh: chan gui khi chua duyet) */
const MOC_CAN: Record<string, [string, string]> = { tam_tinh_tram: ["may_tinh", "Máy tính (đã tính lương)"], phieu_luong: ["trinh_eo", "Trình EO"] };

type NguoiNhan = NguoiMail & { email: string };
async function nguoiNhan(env: Env, ky: string, loai: string): Promise<NguoiNhan[]> {
  const bk = await bangKeLN(env.DB, ky);
  const ds = await nguoiNhanGoc(env.DB, ky, loai);
  // link cong rieng tung nguoi (xem chi tiet, dong y / khieu nai, khai hoa don) - lib/congMa.ts
  const goc = (env.FRONTEND_URL ?? "").replace(/\/$/, "");
  return Promise.all(ds.map(async (x) => ({ ...x, bk: bk.get(x.ktv_id.toLowerCase()), link: `${goc}/p/${await taoMaCong(env.SESSION_SECRET, ky, x.ktv_id)}` })));
}
async function nguoiNhanGoc(db: D1Database, ky: string, loai: string): Promise<NguoiNhan[]> {
  if (loai === "tam_tinh_tram") {
    // tam tinh: moi tram co so tam tinh N hoac con chenh N-1 (lib/tamTinh.ts) - ca tram khong co ca thang N
    const [tt, ns, ln] = await Promise.all([bangTamTinh(db, ky), db.prepare("SELECT id, ten, email FROM nhan_su").all(),
      db.prepare("SELECT ktv_id, ket_qua FROM luong_nguoi WHERE ky = ?").bind(ky).all()]);
    const n = new Map((ns.results as any[]).map((x) => [String(x.id).toLowerCase(), x]));
    const kq = new Map((ln.results as any[]).map((x) => [String(x.ktv_id).toLowerCase(), JSON.parse(x.ket_qua)]));
    const nhom = new Map<string, DongTamTinh[]>();
    for (const d of tt) { const k = d.ktv_id.toLowerCase(); nhom.set(k, [...(nhom.get(k) ?? []), d]); }
    return [...nhom.entries()].map(([k, ds]) => ({ ktv_id: ds[0].ktv_id, loai: "3. Trạm", ten: n.get(k)?.ten ?? null, email: String(n.get(k)?.email ?? "").trim(), kq: kq.get(k) ?? {}, tt: ds }));
  }
  const rs = (await db.prepare(`SELECT l.ktv_id, l.loai, l.ket_qua, n.ten, n.email FROM luong_nguoi l LEFT JOIN nhan_su n ON LOWER(n.id) = LOWER(l.ktv_id) WHERE l.ky = ?`)
    .bind(ky).all()).results as any[];
  return rs.map((x) => ({ ktv_id: x.ktv_id as string, loai: x.loai as string | null, ten: x.ten as string | null, email: (x.email ?? "").trim() as string, kq: JSON.parse(x.ket_qua) }))
    .filter((x) => (loai === "tam_tinh_tram" ? x.loai === "3. Trạm" : true) && (Number(x.kq.tong_thuc_linh) !== 0 || Number(x.kq.so_ca) > 0 || Number(x.kq.dh_so_ca) > 0));
}
const emailHopLe = (s: string) => /^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$/.test(s);
const mau = (loai: string, ky: string, n: NguoiMail) => (loai === "tam_tinh_tram" ? mauTamTinh(ky, n) : mauPhieuLuong(ky, n));
async function chan(db: D1Database, ky: string, loai: string) {
  const m = MOC_CAN[loai];
  if (!m) return "LOAI_SAI";
  const xong = await db.prepare("SELECT 1 FROM ky_moc WHERE ky = ? AND moc = ? AND xong_luc IS NOT NULL").bind(ky, m[0]).first();
  return xong ? null : `Chưa xong mốc "${m[1]}"`;
}

export function dangKyMail(r: Hono<{ Bindings: Env }>, ghiNhatKy: (db: D1Database, x: any) => Promise<void>) {
  r.get("/gmail/trang-thai", async (c: C) => {
    const row = await c.env.DB.prepare("SELECT email, ket_noi_boi, ket_noi_luc FROM gmail_oauth WHERE id = 1").first();
    return c.json({ ket_noi: row ?? null, che_do: cheDoThat(c.env) ? "that" : "thu", loai: LOAI_MAIL });
  });
  /** Admin: chuyen sang Google chon hop thu gui (scope gmail.send) */
  r.get("/gmail/ket-noi", async (c: C) => {
    if (c.get("user").vai_tro !== "Admin") return c.json({ error: "KHONG_DU_QUYEN" }, 403);
    const state = crypto.randomUUID();
    setCookie(c, STATE, state, { httpOnly: true, secure: new URL(c.req.url).protocol === "https:", sameSite: "Lax", maxAge: 600, path: "/" });
    const p = new URLSearchParams({ client_id: c.env.GOOGLE_CLIENT_ID, redirect_uri: `${new URL(c.req.url).origin}/api/gmail/callback`, response_type: "code",
      scope: SCOPE_GMAIL, state, access_type: "offline", prompt: "consent select_account" });   // offline + consent: LUON nhan refresh_token
    return c.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${p}`);
  });
  r.get("/gmail/callback", async (c: C) => {
    const u = c.get("user");
    if (u.vai_tro !== "Admin") return c.json({ error: "KHONG_DU_QUYEN" }, 403);
    const url = new URL(c.req.url), code = url.searchParams.get("code"), state = url.searchParams.get("state");
    const luu = getCookie(c, STATE); deleteCookie(c, STATE, { path: "/" });
    if (!code || !state || state !== luu) return c.redirect("/mail?ket_noi=loi_state");
    const tok = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: c.env.GOOGLE_CLIENT_ID, client_secret: c.env.GOOGLE_CLIENT_SECRET, code, grant_type: "authorization_code",
        redirect_uri: `${url.origin}/api/gmail/callback` }) });
    if (!tok.ok) { console.error("gmail callback token", tok.status, (await tok.text()).slice(0, 300)); return c.redirect("/mail?ket_noi=loi_token"); }
    const t = (await tok.json()) as { access_token: string; refresh_token?: string; scope?: string };
    if (!t.refresh_token) return c.redirect("/mail?ket_noi=thieu_refresh");
    if (!String(t.scope ?? "").includes("gmail.send")) return c.redirect("/mail?ket_noi=thieu_quyen_gui");
    const ui = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", { headers: { Authorization: `Bearer ${t.access_token}` } });
    const email = ui.ok ? ((await ui.json()) as { email: string }).email : null;
    if (!email) return c.redirect("/mail?ket_noi=loi_email");
    await c.env.DB.prepare(`INSERT INTO gmail_oauth (id, email, refresh_token_enc, ket_noi_boi, ket_noi_luc) VALUES (1, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET email = excluded.email, refresh_token_enc = excluded.refresh_token_enc, ket_noi_boi = excluded.ket_noi_boi, ket_noi_luc = excluded.ket_noi_luc`)
      .bind(email, await encryptSecret(c.env, t.refresh_token), u.email, nowVN()).run();
    await ghiNhatKy(c.env.DB, { nguoi: u.email, hanh_dong: "Kết nối hộp thư gửi Gmail", doi_tuong: email });
    return c.redirect("/mail?ket_noi=ok");
  });

  /** Xem truoc truoc khi len lich: so nguoi nhan, thieu email, da gui, mail mau */
  r.post("/mail/xem-truoc", async (c: C) => {
    const b = await c.req.json<{ ky: string; loai: string }>();
    if (!kyHopLe(b.ky) || !MOC_CAN[b.loai]) return c.json({ error: "THAM_SO_SAI" }, 400);
    const db = c.env.DB;
    const ds = await nguoiNhan(c.env, b.ky, b.loai);
    const daGui = new Set(((await db.prepare("SELECT ktv_id FROM mail_hang_doi WHERE ky = ? AND loai = ? AND trang_thai IN ('cho', 'da_gui')").bind(b.ky, b.loai).all()).results as any[]).map((x) => x.ktv_id));
    const coEmail = ds.filter((x) => emailHopLe(x.email));
    return c.json({ chan: await chan(db, b.ky, b.loai), so_nguoi: ds.length, co_email: coEmail.length, da_gui: coEmail.filter((x) => daGui.has(x.ktv_id)).length,
      thieu_email: ds.filter((x) => !emailHopLe(x.email)).map((x) => ({ ktv_id: x.ktv_id, ten: x.ten, email: x.email || null })),
      mau: coEmail[0] ? { den: coEmail[0].email, ...mau(b.loai, b.ky, coEmail[0]) } : null, che_do: cheDoThat(c.env) ? "that" : "thu" });
  });

  /** Len lich 1 dot: chot noi dung, xep hang doi. gui_lai=false -> bo qua nguoi da co mail cho / da gui cung loai trong ky */
  r.post("/mail/len-lich", async (c: C) => {
    const b = await c.req.json<{ ky: string; loai: string; hen_gio?: string | null; gui_lai?: boolean }>();
    if (!kyHopLe(b.ky) || !MOC_CAN[b.loai]) return c.json({ error: "THAM_SO_SAI" }, 400);
    const db = c.env.DB, u = c.get("user"), luc = nowVN();
    const ly = await chan(db, b.ky, b.loai);
    if (ly) return c.json({ error: "MOC_CHUA_XONG", chi_tiet: ly }, 409);
    const hen = b.hen_gio && /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(b.hen_gio) ? b.hen_gio.replace("T", " ").slice(0, 16) + ":00" : luc;
    if (hen < luc.slice(0, 16)) return c.json({ error: "HEN_GIO_QUA_KHU" }, 400);
    const ds = await nguoiNhan(c.env, b.ky, b.loai);
    const daGui = new Set(((await db.prepare("SELECT ktv_id FROM mail_hang_doi WHERE ky = ? AND loai = ? AND trang_thai IN ('cho', 'da_gui')").bind(b.ky, b.loai).all()).results as any[]).map((x) => x.ktv_id));
    const gui = ds.filter((x) => emailHopLe(x.email) && (b.gui_lai || !daGui.has(x.ktv_id)));
    const dot = `${b.ky}-${b.loai}-${luc.replace(/\D/g, "").slice(0, 14)}`;
    const st = gui.map((x) => { const m = mau(b.loai, b.ky, x);
      return db.prepare(`INSERT INTO mail_hang_doi (dot, ky, loai, ktv_id, den, ten, tieu_de, html, hen_gio, tao_boi, tao_luc) VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
        .bind(dot, b.ky, b.loai, x.ktv_id, x.email, x.ten, m.tieu_de, m.html, hen, u.email, luc); });
    // tam tinh: chot so da gui tram (thang sau tinh chenh = chuan - so nay). Ghi de lan chot truoc cua tram duoc gui lai.
    if (b.loai === "tam_tinh_tram") st.push(...lenhChotTamTinh(db, b.ky, gui.flatMap((x) => x.tt ?? []), u.email, luc));
    for (let i = 0; i < st.length; i += 200) await db.batch(st.slice(i, i + 200));
    await ghiNhatKy(db, { nguoi: u.email, hanh_dong: `Lên lịch gửi: ${LOAI_MAIL[b.loai]}`, ky: b.ky, doi_tuong: dot,
      sau: { so_thu: gui.length, hen_gio: hen, bo_qua_da_gui: ds.filter((x) => emailHopLe(x.email) && daGui.has(x.ktv_id)).length, thieu_email: ds.filter((x) => !emailHopLe(x.email)).length, che_do: cheDoThat(c.env) ? "that" : "thu" } });
    // gui ngay -> chay 1 lo luon (khong doi cron)
    if (hen <= luc && gui.length) c.executionCtx.waitUntil(xuLyHangDoi(c.env).catch((e) => console.error("xu ly hang doi", e)));
    return c.json({ ok: true, dot, so_thu: gui.length, hen_gio: hen, thieu_email: ds.filter((x) => !emailHopLe(x.email)).length });
  });

  /** Gui thu 1 mail cho chinh nguoi dang dang nhap */
  r.post("/mail/gui-thu", async (c: C) => {
    const u = c.get("user"), db = c.env.DB, luc = nowVN(), m = mauThu(u.email);
    await db.prepare(`INSERT INTO mail_hang_doi (dot, ky, loai, ktv_id, den, ten, tieu_de, html, hen_gio, tao_boi, tao_luc) VALUES (?, '000000', 'thu', NULL, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(`thu-${luc.replace(/\D/g, "")}`, u.email, u.ten, m.tieu_de, m.html, luc, u.email, luc).run();
    return c.json({ ok: true, ...(await xuLyHangDoi(c.env, 5)), che_do: cheDoThat(c.env) ? "that" : "thu" });
  });

  r.get("/mail", async (c: C) => {
    const ky = c.req.query("ky");
    const rs = await c.env.DB.prepare(`SELECT id, dot, ky, loai, ktv_id, den, ten, tieu_de, hen_gio, trang_thai, so_lan, loi, gui_luc, che_do, tao_boi, tao_luc
      FROM mail_hang_doi ${ky && kyHopLe(ky) ? "WHERE ky = ? OR ky = '000000'" : ""} ORDER BY id DESC LIMIT 3000`).bind(...(ky && kyHopLe(ky) ? [ky] : [])).all();
    return c.json({ rows: rs.results, loai: LOAI_MAIL });
  });
  r.get("/mail/:id/xem", async (c: C) => {
    const x = await c.env.DB.prepare("SELECT html FROM mail_hang_doi WHERE id = ?").bind(Number(c.req.param("id"))).first<{ html: string }>();
    return x ? c.html(x.html) : c.json({ error: "KHONG_TIM_THAY" }, 404);
  });
  r.post("/mail/xu-ly-ngay", async (c: C) => c.json({ ok: true, ...(await xuLyHangDoi(c.env, 50)) }));
  r.post("/mail/gui-lai", async (c: C) => {
    const b = await c.req.json<{ ids: number[] }>();
    if (!b.ids?.length) return c.json({ error: "THAM_SO_SAI" }, 400);
    const rs = await c.env.DB.prepare("UPDATE mail_hang_doi SET trang_thai = 'cho', so_lan = 0, loi = NULL, hen_gio = ? WHERE id IN (SELECT value FROM json_each(?)) AND trang_thai IN ('loi', 'huy')")
      .bind(nowVN(), JSON.stringify(b.ids)).run();
    await ghiNhatKy(c.env.DB, { nguoi: c.get("user").email, hanh_dong: "Gửi lại mail lỗi / đã huỷ", sau: { so_thu: rs.meta.changes } });
    return c.json({ ok: true, so_thu: rs.meta.changes });
  });
  r.post("/mail/huy", async (c: C) => {
    const b = await c.req.json<{ ids: number[] }>();
    if (!b.ids?.length) return c.json({ error: "THAM_SO_SAI" }, 400);
    const rs = await c.env.DB.prepare("UPDATE mail_hang_doi SET trang_thai = 'huy' WHERE id IN (SELECT value FROM json_each(?)) AND trang_thai IN ('cho', 'loi')").bind(JSON.stringify(b.ids)).run();
    await ghiNhatKy(c.env.DB, { nguoi: c.get("user").email, hanh_dong: "Huỷ mail chờ gửi", sau: { so_thu: rs.meta.changes } });
    return c.json({ ok: true, so_thu: rs.meta.changes });
  });
}
