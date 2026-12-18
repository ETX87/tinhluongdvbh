/**
 * Tien do pha phat sinh (dot S2, buoc B13 / B15): khai theo ca -> duyet theo muc -> tien DA DUYET cong vao "di chuyen" trong bang luong
 * (chu he thong chot 17/12/2026: "cho vao cot phi di chuyen"; khong nhan KPI - la chi phi thuc). Nam trong Q2 nen CHIU THUE TNCN / VAT -
 * chu he thong xac nhan 17/12/2026 "Giu chiu thue" (khong chuyen sang truy linh khong tinh thue).
 * Muc duyet (hang_so_do_pha, sua duoc): < 50K: Ra cong ca / Duyet · < 200K: Duyet · >= 200K: Admin + email trong duyet_muc_3_email.
 * Khai: Admin, Lam luong, Ra cong ca (nhap thay KTV tu Zalo). Ky da qua moc "Chi · khoa ky" -> khoa.
 */
import type { Hono, Context } from "hono";
import type { Env } from "../types";
import { kyHopLe, nowVN } from "../lib/ky";

type C = Context<{ Bindings: Env }>;
export interface HangSoDoPha { muc_1: number; muc_2: number; duyet_muc_1: string[]; duyet_muc_2: string[]; duyet_muc_3: string[]; duyet_muc_3_email: string[] }
export const HANG_SO_DO_PHA_MAC_DINH: HangSoDoPha = {
  muc_1: 50000, muc_2: 200000, duyet_muc_1: ["Ra cong ca", "Duyet"], duyet_muc_2: ["Duyet"], duyet_muc_3: [], duyet_muc_3_email: [],
};
const KHAI = ["Admin", "Lam luong", "Ra cong ca"];
export const mucCua = (so: number, h: HangSoDoPha) => (so < h.muc_1 ? 1 : so < h.muc_2 ? 2 : 3);
export function duocDuyet(vaiTro: string | null, email: string, muc: number, h: HangSoDoPha) {
  if (vaiTro === "Admin") return true;
  const vt = muc === 1 ? h.duyet_muc_1 : muc === 2 ? h.duyet_muc_2 : h.duyet_muc_3;
  return (!!vaiTro && vt.includes(vaiTro)) || (muc === 3 && h.duyet_muc_3_email.map((x) => x.toLowerCase()).includes(email.toLowerCase()));
}

async function hangSo(db: D1Database, ky: string): Promise<HangSoDoPha> {
  const pb = (await db.prepare("SELECT tham_so_ky FROM ky_luong WHERE ky = ?").bind(ky).first<{ tham_so_ky: string | null }>())?.tham_so_ky ?? null;
  const h: any = { ...HANG_SO_DO_PHA_MAC_DINH };
  if (!pb) return h;
  const rs = (await db.prepare("SELECT khoa, gia_tri FROM bang_tra WHERE ky_hieu_luc = ? AND bang = 'hang_so_do_pha'").bind(pb).all()).results as any[];
  if (!rs.length) await db.batch(Object.entries(HANG_SO_DO_PHA_MAC_DINH).map(([k, v]) =>
    db.prepare("INSERT OR IGNORE INTO bang_tra (ky_hieu_luc, bang, khoa, gia_tri) VALUES (?, 'hang_so_do_pha', ?, ?)").bind(pb, k, JSON.stringify(v))));
  for (const x of rs) h[x.khoa] = JSON.parse(x.gia_tri);
  return h;
}
const kyKhoa = async (db: D1Database, ky: string) => !!(await db.prepare("SELECT 1 FROM ky_moc WHERE ky = ? AND moc = 'chi_khoa' AND xong_luc IS NOT NULL").bind(ky).first());

export function dangKyDoPha(r: Hono<{ Bindings: Env }>, ghiNhatKy: (db: D1Database, x: any) => Promise<void>) {
  r.get("/do-pha", async (c: C) => {
    const ky = c.req.query("ky");
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    const db = c.env.DB, u = c.get("user");
    const h = await hangSo(db, ky);
    const rs = (await db.prepare("SELECT p.*, n.ten FROM do_pha p LEFT JOIN nhan_su n ON n.id = p.ktv_id WHERE p.ky = ? ORDER BY p.id DESC").bind(ky).all()).results as any[];
    return c.json({ rows: rs.map((x) => ({ ...x, toi_duyet: x.trang_thai === "cho_duyet" && duocDuyet(u.vai_tro, u.email, x.muc, h) })),
      hang_so: h, duoc_khai: KHAI.includes(u.vai_tro ?? ""), khoa: await kyKhoa(db, ky) });
  });

  /** Khai 1 khoan do pha cho 1 ca (KTV + bang luong LN / DH lay tu danh gia ca) */
  r.post("/do-pha/khai", async (c: C) => {
    const b = await c.req.json<{ ky: string; ca_id: string; so_tien: unknown; mo_ta?: string; bang_chung?: string }>();
    const u = c.get("user");
    if (!KHAI.includes(u.vai_tro ?? "")) return c.json({ error: "KHONG_DU_QUYEN" }, 403);
    if (!kyHopLe(b.ky) || !String(b.ca_id ?? "").trim()) return c.json({ error: "THAM_SO_SAI" }, 400);
    const so = typeof b.so_tien === "number" ? b.so_tien : Number(String(b.so_tien ?? "").replace(/[.\s]/g, "").replace(",", "."));
    if (!Number.isFinite(so) || so <= 0 || so > 5_000_000) return c.json({ error: "SO_TIEN_SAI" }, 400);
    if (!String(b.bang_chung ?? "").trim() && !String(b.mo_ta ?? "").trim()) return c.json({ error: "CAN_BANG_CHUNG" }, 400);
    const db = c.env.DB;
    if (await kyKhoa(db, b.ky)) return c.json({ error: "KY_DA_KHOA" }, 409);
    const ca = await db.prepare("SELECT id, ktv_id, dhkk FROM danh_gia_ca WHERE ky = ? AND LOWER(id) = LOWER(?)").bind(b.ky, String(b.ca_id).trim()).first<any>();
    if (!ca?.ktv_id) return c.json({ error: "KHONG_TIM_THAY_CA" }, 404);
    const h = await hangSo(db, b.ky);
    const muc = mucCua(so, h), luc = nowVN();
    const rs = await db.prepare(`INSERT INTO do_pha (ky, ca_id, ktv_id, nhom, so_tien, mo_ta, bang_chung, muc, tao_boi, tao_luc) VALUES (?,?,?,?,?,?,?,?,?,?)`)
      .bind(b.ky, ca.id, ca.ktv_id, ca.dhkk === "ĐHKK" ? "DH" : "LN", so, b.mo_ta?.slice(0, 300) ?? null, b.bang_chung?.slice(0, 500) ?? null, muc, u.email, luc).run();
    await ghiNhatKy(db, { nguoi: u.email, hanh_dong: "Khai tiền đò phà", ky: b.ky, doi_tuong: `${ca.id} · ${ca.ktv_id}`, sau: { so_tien: so, muc } });
    return c.json({ ok: true, id: rs.meta.last_row_id, muc });
  });

  /** Duyet / tu choi nhieu khoan - moi khoan kiem quyen theo muc */
  r.post("/do-pha/duyet", async (c: C) => {
    const b = await c.req.json<{ ky: string; ids: number[]; dong_y: boolean; ly_do?: string }>();
    if (!kyHopLe(b.ky) || !b.ids?.length) return c.json({ error: "THAM_SO_SAI" }, 400);
    if (!b.dong_y && !String(b.ly_do ?? "").trim()) return c.json({ error: "CAN_LY_DO" }, 400);
    const db = c.env.DB, u = c.get("user");
    if (await kyKhoa(db, b.ky)) return c.json({ error: "KY_DA_KHOA" }, 409);
    const h = await hangSo(db, b.ky);
    const ds = (await db.prepare("SELECT * FROM do_pha WHERE ky = ?1 AND id IN (SELECT value FROM json_each(?2))").bind(b.ky, JSON.stringify(b.ids)).all()).results as any[];
    const khong = ds.filter((x) => x.trang_thai !== "cho_duyet" || !duocDuyet(u.vai_tro, u.email, x.muc, h));
    if (khong.length) return c.json({ error: "KHONG_DU_QUYEN", chi_tiet: `${khong.length} khoản đã xử lý hoặc vượt mức bạn được duyệt` }, 403);
    const luc = nowVN();
    await db.prepare(`UPDATE do_pha SET trang_thai = ?1, duyet_boi = ?2, duyet_luc = ?3, ly_do_tu_choi = ?4 WHERE ky = ?5 AND id IN (SELECT value FROM json_each(?6))`)
      .bind(b.dong_y ? "da_duyet" : "tu_choi", u.email, luc, b.dong_y ? null : b.ly_do!.trim(), b.ky, JSON.stringify(ds.map((x) => x.id))).run();
    await ghiNhatKy(db, { nguoi: u.email, hanh_dong: b.dong_y ? "Duyệt tiền đò phà" : "Từ chối tiền đò phà", ky: b.ky, doi_tuong: `${ds.length} khoản`,
      sau: ds.map((x) => [x.ca_id, x.ktv_id, x.so_tien]), ly_do: b.ly_do ?? null });
    return c.json({ ok: true, so_dong: ds.length });
  });
}
