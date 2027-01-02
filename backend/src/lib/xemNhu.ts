/**
 * XEM NHU (TDH-060, 02/01/2027): Quan tri xem app dung nhu 1 nguoi / 1 vai tro dang thay. CHI XEM - moi thao tac ghi bi chan o middleware/session.ts.
 * Trinh duyet gui header moi lan goi (luu theo tab, frontend lib/xemNhu.ts): "nguoi:<email>" hoac "vai:<vai tro>:<MB1,MB2>".
 * Chi co tac dung khi tai khoan THAT la Quan tri dang dung; nguoi khac gui len thi bo qua. Khong bao gio cho them quyen: vai tro dang xem thay han vai tro Quan tri.
 */
import type { Context } from "hono";
import type { AppUser, Env } from "../types";
import { KHU_VUC } from "./viecCho";

export const HEADER_XEM_NHU = "X-Xem-Nhu";
/** null = khong xem nhu ai · "SAI" = header hong / khong con nguoi nay (phai bao loi, KHONG lui ve quyen Quan tri) */
export async function docXemNhu(c: Context<{ Bindings: Env }>, that: AppUser | null, vaiTro: readonly string[]): Promise<AppUser | "SAI" | null> {
  const h = c.req.header(HEADER_XEM_NHU);
  if (!h || that?.vai_tro !== "Admin" || that.trang_thai_duyet !== "Da duyet") return null;
  let s: string;
  try { s = decodeURIComponent(h); } catch { return "SAI"; }
  if (s.startsWith("nguoi:")) return (await c.env.DB.prepare("SELECT email, ten, vai_tro, trang_thai_duyet, khu_vuc FROM users WHERE lower(email) = ?").bind(s.slice(6).trim().toLowerCase()).first<AppUser>()) ?? "SAI";
  const m = s.match(/^vai:([^:]+):([A-Z0-9,]*)$/), kv = (m?.[2] ?? "").split(",").filter(Boolean);
  if (!m || !vaiTro.includes(m[1]) || kv.some((x) => !KHU_VUC.includes(x))) return "SAI";
  return { email: that.email, ten: null, vai_tro: m[1], trang_thai_duyet: "Da duyet", khu_vuc: m[1] === "Ra cong ca" && kv.length ? `,${kv.join(",")},` : null };
}
