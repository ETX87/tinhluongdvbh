import type { Context, Next } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { verifySession, signSession } from "../lib/jwt";
import type { AppUser, Env } from "../types";
import { docXemNhu } from "../lib/xemNhu";

export const SESSION_COOKIE = "tinhluong_session";
export const SESSION_TTL_SECONDS = 72 * 60 * 60;

export const cookieOpts = (c: Context) => ({
  httpOnly: true, secure: new URL(c.req.url).protocol === "https:", sameSite: "Lax" as const, maxAge: SESSION_TTL_SECONDS, path: "/",
});

export async function verifySessionMiddleware(c: Context<{ Bindings: Env }>, next: Next) {
  const token = getCookie(c, SESSION_COOKIE);
  if (!token) return c.json({ error: "MISSING_TOKEN" }, 401);
  const payload = await verifySession(token, c.env.SESSION_SECRET);
  if (!payload) return c.json({ error: "INVALID_TOKEN" }, 401);
  c.set("email", payload.email);
  if (payload.exp - Math.floor(Date.now() / 1000) < SESSION_TTL_SECONDS / 2) {
    setCookie(c, SESSION_COOKIE, await signSession({ email: payload.email }, c.env.SESSION_SECRET, SESSION_TTL_SECONDS), cookieOpts(c));
  }
  await next();
}

/**
 * PHAN QUYEN - nguon dinh nghia DUY NHAT, ban sao FE: frontend/src/lib/quyen.tsx.
 * Vai tro theo SRS_tong_hop.md muc 2 (KSNB them 18/12/2026 - the phat). Dot S0 chi phan 3 muc:
 *  quan_tri : Admin (tai khoan, cau hinh)
 *  nhap     : Admin + Lam luong (mo ky, nap tham so / ca, dong bo DVBH)
 *  xem      : moi vai tro da duyet
 * Cac vai tro con lai (Ra cong ca, HCNS, B2B, Dao tao, Duyet) se co quyen thao tac rieng tu dot S2 (ra ngoai le, form).
 */
export const VAI_TRO = ["Admin", "Lam luong", "Ra cong ca", "HCNS", "KSNB", "B2B", "Dao tao", "Duyet", "Xem"] as const;
export type Quyen = "xem" | "nhap" | "quan_tri" | "ra_soat" | "khoan" | "do_pha" | "ds_ca" | "moc" | "chi" | "phan_hoi" | "the_phat" | "q3_duyet" | "kpi_nap";
export function coQuyen(vaiTro: string | null | undefined, q: Quyen): boolean {
  if (!VAI_TRO.includes(vaiTro as any)) return false;
  if (vaiTro === "Admin") return true;
  if (q === "xem") return true;
  if (q === "nhap") return vaiTro === "Lam luong";
  if (q === "ra_soat") return vaiTro === "Lam luong" || vaiTro === "Ra cong ca";
  if (q === "khoan") return vaiTro === "Lam luong" || vaiTro === "HCNS";
  if (q === "do_pha") return vaiTro === "Lam luong" || vaiTro === "Ra cong ca" || vaiTro === "Duyet";
  if (q === "chi") return vaiTro === "Lam luong" || vaiTro === "HCNS";             // ghi nhan da chi (routes/chiTra.ts)
  if (q === "phan_hoi") return vaiTro === "Lam luong";                            // xu ly phan hoi / khieu nai CTV-Tram (routes/phanHoi.ts)
  if (q === "kpi_nap") return vaiTro === "Lam luong" || vaiTro === "Dao tao";     // Dao tao chi 2 chi tieu: routes/kpi.ts CUA_DAO_TAO
  if (q === "q3_duyet") return vaiTro === "Duyet";                                // duyet / tra lai Q3 (routes/duyetQ3.ts) - Lam luong gui, khong tu duyet
  if (q === "the_phat") return vaiTro === "KSNB";                                 // ghi nhan / chot the phat (routes/thePhat.ts)
  if (q === "moc") return vaiTro === "Lam luong" || vaiTro === "Ra cong ca" || vaiTro === "HCNS";   // tung moc: lib/ky.ts MOC[].vai_tro (kiem them trong route)
  if (q === "ds_ca") return vaiTro === "Lam luong" || vaiTro === "Ra cong ca" || vaiTro === "B2B";   // loai duoc sua: routes/dsCa.ts LOAI_CA[].quyen   // khai / duyet theo muc: routes/doPha.ts   // loai khoan HCNS duoc nhap: routes/khoan.ts LOAI_HCNS
  return false;
}
/** Thao tac (khong phai GET) can quyen quan tri - con lai can quyen nhap. */
const CAN_QUAN_TRI = /^\/tai-khoan|^\/q3-duyet\/bo$/;
const CAN_Q3_DUYET = /^\/q3-duyet\/(duyet|tra-lai)$/;
/** Thao tac ra ngoai le (giu / sua ket qua may): Admin, Lam luong, Ra cong ca */
const CAN_RA_SOAT = /^\/ra-soat\//;
/** Nhap / xoa khoan theo nguoi: Admin, Lam luong, HCNS (HCNS chi cac loai cua HCNS - kiem them trong route) */
const CAN_KHOAN = /^\/khoan\//;
const CAN_DO_PHA = /^\/do-pha\//;
const CAN_DS_CA = /^\/ds-ca\//;
/** Danh dau xong moc: Admin, Lam luong + vai tro rieng tung moc (Ra cong ca -> Ra ngoai le, HCNS -> HCNS kiem) */
const CAN_MOC = /^\/ky\/\d{6}\/moc\//;
const CAN_CHI = /^\/chi-tra\//;
const CAN_KPI_NAP = /^\/ky\/\d{6}\/kpi\/nap$/;
const CAN_PHAN_HOI = /^\/phan-hoi\//;
const CAN_THE_PHAT = /^\/the-phat\//;

/** Tai khoan da duyet + co vai tro; kiem quyen theo phuong thuc + duong dan. Tai khoan bootstrap tu thanh Admin o lan dau. */
export async function daDuyet(c: Context<{ Bindings: Env }>, next: Next) {
  const email = c.get("email");
  let row = await c.env.DB.prepare("SELECT email, ten, vai_tro, trang_thai_duyet, khu_vuc FROM users WHERE email = ?").bind(email).first<AppUser>();
  if (!row) {
    const boot = email === c.env.BOOTSTRAP_ADMIN_EMAIL;
    await c.env.DB.prepare("INSERT INTO users (email, vai_tro, trang_thai_duyet) VALUES (?, ?, ?)")
      .bind(email, boot ? "Admin" : null, boot ? "Da duyet" : "Cho duyet").run();
    row = { email, ten: null, vai_tro: boot ? "Admin" : null, trang_thai_duyet: boot ? "Da duyet" : "Cho duyet", khu_vuc: null };
  }
  // Quan tri dang xem nhu nguoi khac: tu day tro di dung vai tro + khu vuc cua nguoi do, va khong ghi duoc gi
  const nhu = await docXemNhu(c, row, VAI_TRO);
  if (nhu === "SAI") return c.json({ error: "XEM_NHU_SAI" }, 400);
  if (nhu) {
    if (c.req.method !== "GET" && c.req.method !== "HEAD") return c.json({ error: "DANG_XEM_NHU" }, 403);
    row = nhu;
  }
  if (row.trang_thai_duyet !== "Da duyet" || !VAI_TRO.includes(row.vai_tro as any)) return c.json({ error: "CHUA_DUOC_CAP_QUYEN" }, 403);
  c.set("user", row);
  const duong = new URL(c.req.url).pathname.replace(/^\/api/, "");
  const can: Quyen = c.req.method === "GET" ? (duong.startsWith("/tai-khoan") ? "quan_tri" : "xem") : CAN_QUAN_TRI.test(duong) ? "quan_tri" : CAN_RA_SOAT.test(duong) ? "ra_soat" : CAN_KHOAN.test(duong) ? "khoan" : CAN_DO_PHA.test(duong) ? "do_pha" : CAN_DS_CA.test(duong) ? "ds_ca" : CAN_MOC.test(duong) ? "moc"
    : CAN_CHI.test(duong) ? "chi" : CAN_PHAN_HOI.test(duong) ? "phan_hoi" : CAN_THE_PHAT.test(duong) ? "the_phat" : CAN_KPI_NAP.test(duong) ? "kpi_nap" : CAN_Q3_DUYET.test(duong) ? "q3_duyet" : "nhap";
  if (!coQuyen(row.vai_tro, can)) return c.json({ error: "KHONG_DU_QUYEN", can }, 403);
  await next();
}
