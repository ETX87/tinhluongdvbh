/**
 * GUI MAIL QUA GMAIL API (dot S2, 2026-12-18 - chu he thong chon phuong an 1 "Gmail API tu 1 hop thu cong ty").
 * - Hop thu gui ket noi 1 lan qua OAuth (scope gmail.send - CHI gui, khong doc), refresh_token ma hoa trong D1 (lib/secretBox.ts).
 * - Hang doi mail_hang_doi: cron moi phut (index.ts scheduled) gui toi da LO_MOI_LAN thu den han; loi tu thu lai toi da SO_LAN_TOI_DA.
 * - MAIL_CHE_DO: "that" = gui that; khac / khong dat = CHE DO THU (khong goi Gmail, danh dau da gui kem che_do='thu') - mac dinh an toan.
 */
import type { Env } from "../types";
import { decryptSecret } from "./secretBox";
import { nowVN } from "./ky";

export const LO_MOI_LAN = 20;
export const SO_LAN_TOI_DA = 3;
export const GIOI_HAN_NGAY = 400;   // duoi han muc Gmail (Workspace 2.000 / Gmail thuong 500 mail moi ngay)
export const SCOPE_GMAIL = "https://www.googleapis.com/auth/gmail.send openid email";
export const cheDoThat = (env: Env) => env.MAIL_CHE_DO === "that";

const b64utf8 = (s: string) => { const b = new TextEncoder().encode(s); let t = ""; for (const x of b) t += String.fromCharCode(x); return btoa(t); };
const b64url = (s: string) => b64utf8(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
/** Tieu de / ten hien thi tieng Viet theo RFC 2047 */
const maHoaDau = (s: string) => `=?UTF-8?B?${b64utf8(s)}?=`;

/** Thu MIME HTML (UTF-8, base64 tung 76 ky tu) -> chuoi raw base64url cho Gmail API */
export function dungThu(x: { tu: string; tenTu: string; den: string; tieuDe: string; html: string }) {
  const than = b64utf8(x.html).replace(/.{76}/g, "$&\r\n");
  const den = x.den.replace(/[\r\n<>,;]/g, "");   // chong chen tieu de thu
  const thu = [
    `From: ${maHoaDau(x.tenTu)} <${x.tu}>`, `To: ${den}`, `Subject: ${maHoaDau(x.tieuDe)}`,
    "MIME-Version: 1.0", "Content-Type: text/html; charset=UTF-8", "Content-Transfer-Encoding: base64", "", than,
  ].join("\r\n");
  return b64url(thu);
}

async function layAccessToken(env: Env, db: D1Database): Promise<{ token: string; email: string }> {
  const row = await db.prepare("SELECT email, refresh_token_enc FROM gmail_oauth WHERE id = 1").first<{ email: string; refresh_token_enc: string }>();
  if (!row) throw new Error("CHUA_KET_NOI_GMAIL");
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET,
      refresh_token: await decryptSecret(env, row.refresh_token_enc), grant_type: "refresh_token" }),
  });
  if (!r.ok) {
    const t = await r.text();
    console.error("gmail refresh token loi", r.status, t.slice(0, 300));
    throw new Error(t.includes("invalid_grant") ? "GMAIL_HET_QUYEN" : `GMAIL_TOKEN_${r.status}`);
  }
  return { token: ((await r.json()) as { access_token: string }).access_token, email: row.email };
}

/** Gui cac thu den han. Tra { gui, loi, bo_qua } */
export async function xuLyHangDoi(env: Env, gioiHan = LO_MOI_LAN) {
  const db = env.DB, luc = nowVN(), that = cheDoThat(env);
  const homNay = luc.slice(0, 10);
  const daGuiHomNay = (await db.prepare("SELECT COUNT(*) AS n FROM mail_hang_doi WHERE trang_thai = 'da_gui' AND che_do = 'that' AND gui_luc >= ?")
    .bind(`${homNay} 00:00:00`).first<{ n: number }>())?.n ?? 0;
  const conLai = that ? Math.max(0, GIOI_HAN_NGAY - daGuiHomNay) : gioiHan;
  const ds = (await db.prepare(`SELECT id, den, ten, tieu_de, html, so_lan FROM mail_hang_doi
      WHERE trang_thai IN ('cho', 'loi') AND so_lan < ? AND hen_gio <= ? ORDER BY hen_gio, id LIMIT ?`)
    .bind(SO_LAN_TOI_DA, luc, Math.min(gioiHan, conLai)).all()).results as any[];
  if (!ds.length) return { gui: 0, loi: 0, bo_qua: conLai === 0 ? "DAT_GIOI_HAN_NGAY" : null };
  let tk: { token: string; email: string } | null = null;
  if (that) {
    try { tk = await layAccessToken(env, db); }
    catch (e) {   // khong lay duoc quyen -> danh dau loi ca lo (khong tang so lan de khong mat luot khi Admin ket noi lai)
      const loi = String((e as Error).message);
      await db.batch(ds.map((x) => db.prepare("UPDATE mail_hang_doi SET trang_thai = 'loi', loi = ? WHERE id = ?").bind(loi, x.id)));
      return { gui: 0, loi: ds.length, bo_qua: loi };
    }
  }
  let gui = 0, loi = 0;
  for (const x of ds) {
    try {
      let gmailId = "THU";
      if (that && tk) {
        const r = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
          method: "POST", headers: { Authorization: `Bearer ${tk.token}`, "Content-Type": "application/json" },
          body: JSON.stringify({ raw: dungThu({ tu: tk.email, tenTu: "Tính lương BO Bảo hành", den: x.den, tieuDe: x.tieu_de, html: x.html }) }),
        });
        if (!r.ok) throw new Error(`GMAIL_${r.status}: ${(await r.text()).slice(0, 200)}`);
        gmailId = ((await r.json()) as { id: string }).id;
      }
      await db.prepare("UPDATE mail_hang_doi SET trang_thai = 'da_gui', so_lan = so_lan + 1, gui_luc = ?, gmail_id = ?, che_do = ?, loi = NULL WHERE id = ?")
        .bind(nowVN(), gmailId, that ? "that" : "thu", x.id).run();
      gui++;
    } catch (e) {
      console.error("gui mail loi", x.id, String((e as Error).message));
      await db.prepare("UPDATE mail_hang_doi SET trang_thai = 'loi', so_lan = so_lan + 1, loi = ? WHERE id = ?").bind(String((e as Error).message).slice(0, 300), x.id).run();
      loi++;
    }
  }
  return { gui, loi, bo_qua: null };
}
