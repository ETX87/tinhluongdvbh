import { Hono, type Context } from "hono";
import type { Env } from "../types";
import { verifySessionMiddleware, daDuyet, VAI_TRO } from "../middleware/session";
import { MOC, duocDanhMoc, kyKhoa, hanMoc, homNayVN, khoangKy, kyCong, kyHopLe, nowVN } from "../lib/ky";
import { TRUONG_CAN } from "../lib/dvbh";
import { keoCaKy } from "../lib/keoCa";
import { DON_GIA_NHAN } from "../lib/thamSo";
import { dangKyLuong } from "./luong";
import { dangKyRaSoat, hocTuKy } from "./raSoat";
import { demCho, tuChot } from "../lib/choXacNhan";
import { capNhatChoLk } from "../lib/choLinhKien";
import { dangKyKhoan } from "./khoan";
import { dangKyDoPha } from "./doPha";
import { dangKyDsCa } from "./dsCa";
import { dangKyMail } from "./mail";
import { dangKyTamTinh } from "./tamTinh";
import { dangKyChiTra } from "./chiTra";
import { dangKyThamSoSua } from "./thamSoSua";
import { dangKyPhanHoi } from "./phanHoi";
import { dangKyThePhat } from "./thePhat";
import { dangKyGiaQ3 } from "./giaQ3";
import { dangKyChinhSachQ3 } from "./chinhSachQ3";
import { dangKyQ3Don } from "./q3Don";
import { dangKyDuyetQ3 } from "./duyetQ3";
import { dangKyNhanSu } from "./nhanSu";
import { dangKyKpi, xemKpi } from "./kpi";

type C = Context<{ Bindings: Env }>;
const r = new Hono<{ Bindings: Env }>();
r.use("*", verifySessionMiddleware, daDuyet);

/**
 * KHOA KY (KE_HOACH_MAN_HINH_VAI_TRO.md M1): moc "Chi · khoa ky" xong -> moi thao tac GHI gan ky do (duong dan /ky/:ky/... hoac than JSON co "ky")
 * bi chan 409 KY_DA_KHOA. Ngoai le: chi tra (ghi nhan da chi), tra loi phan hoi, bo / danh dau moc (bo khoa chi Quan tri - kiem trong route moc).
 */
const KHOA_NGOAI_LE = /^\/(chi-tra|phan-hoi)\/|^\/ky\/\d{6}\/moc\//;
r.use("*", async (c, next) => {
  if (c.req.method === "GET") return next();
  const duong = new URL(c.req.url).pathname.replace(/^\/api/, "");
  if (KHOA_NGOAI_LE.test(duong)) return next();
  let ky = duong.match(/^\/ky\/(\d{6})\//)?.[1] ?? null;
  if (!ky && (c.req.header("content-type") ?? "").includes("application/json")) {
    const b = await c.req.json<any>().catch(() => null);   // Hono giu ban doc -> route doc lai duoc
    if (b && typeof b.ky === "string") ky = b.ky;
  }
  if (ky && kyHopLe(ky) && (await kyKhoa(c.env.DB, ky))) return c.json({ error: "KY_DA_KHOA", ky }, 409);
  return next();
});

const nguoi = (c: C) => c.get("user").email;
async function ghiNhatKy(db: D1Database, x: { nguoi: string; hanh_dong: string; doi_tuong?: string | null; ky?: string | null; truoc?: unknown; sau?: unknown; ly_do?: string | null }) {
  await db.prepare("INSERT INTO nhat_ky (luc, nguoi, hanh_dong, doi_tuong, ky, truoc, sau, ly_do) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(nowVN(), x.nguoi, x.hanh_dong, x.doi_tuong ?? null, x.ky ?? null,
      x.truoc === undefined ? null : JSON.stringify(x.truoc), x.sau === undefined ? null : JSON.stringify(x.sau), x.ly_do ?? null).run();
}

dangKyLuong(r, ghiNhatKy);
dangKyRaSoat(r, ghiNhatKy);
dangKyKhoan(r, ghiNhatKy);
dangKyDoPha(r, ghiNhatKy);
dangKyDsCa(r, ghiNhatKy);
dangKyMail(r, ghiNhatKy);
dangKyTamTinh(r);
dangKyChiTra(r, ghiNhatKy);
dangKyThamSoSua(r, ghiNhatKy);
dangKyPhanHoi(r, ghiNhatKy);
dangKyThePhat(r, ghiNhatKy);
dangKyGiaQ3(r, ghiNhatKy);
dangKyChinhSachQ3(r, ghiNhatKy);
dangKyQ3Don(r, ghiNhatKy);
dangKyDuyetQ3(r, ghiNhatKy);
dangKyNhanSu(r, ghiNhatKy);
dangKyKpi(r, ghiNhatKy);

// ---------- Ky luong ----------
r.get("/ky", async (c) => {
  const db = c.env.DB;
  const [kyRs, mocRs, caRs] = await db.batch([
    db.prepare("SELECT * FROM ky_luong ORDER BY ky DESC"),
    db.prepare("SELECT * FROM ky_moc"),
    db.prepare("SELECT ky, COUNT(*) AS so_ca, COUNT(DISTINCT ktv_id) AS so_nguoi, MAX(dong_bo_luc) AS dong_bo_luc, GROUP_CONCAT(DISTINCT nguon) AS nguon FROM ca_ky GROUP BY ky"),
  ]);
  const moc = mocRs.results as any[];
  const ca = new Map((caRs.results as any[]).map((x) => [x.ky, x]));
  const homNay = homNayVN();
  const ds = (kyRs.results as any[]).map((k) => {
    const cacMoc = MOC.map((m) => {
      const x = moc.find((y) => y.ky === k.ky && y.moc === m.k);
      const han = hanMoc(k.ky, m.han);
      return { k: m.k, l: m.l, vai_tro: m.vai_tro ?? [], han, xong_luc: x?.xong_luc ?? null, xong_boi: x?.xong_boi ?? null, ghi_chu: x?.ghi_chu ?? null, qua_han: !x?.xong_luc && homNay > han };
    });
    const dang = cacMoc.find((m) => !m.xong_luc);
    return { ...k, ...(ca.get(k.ky) ?? { so_ca: 0, so_nguoi: 0, dong_bo_luc: null, nguon: null }), moc: cacMoc, moc_dang: dang?.k ?? null };
  });
  // mac dinh: ky cu nhat chua khoa, khong co -> thang truoc
  const mo = ds.filter((x) => x.moc_dang).map((x) => x.ky).sort();
  return c.json({ ds, mac_dinh: mo[0] ?? kyCong(homNay.slice(0, 4) + homNay.slice(5, 7), -1), hom_nay: homNay });
});

r.post("/ky", async (c) => {
  const b = await c.req.json<{ ky: string; tham_so_ky?: string; ghi_chu?: string }>();
  if (!kyHopLe(b.ky)) return c.json({ error: "KY_SAI" }, 400);
  const db = c.env.DB;
  if (await db.prepare("SELECT 1 FROM ky_luong WHERE ky = ?").bind(b.ky).first()) return c.json({ error: "KY_DA_CO" }, 409);
  // phien ban tham so: moi nhat co hieu luc <= ky
  const ts = b.tham_so_ky ?? (await db.prepare("SELECT ky_hieu_luc FROM tham_so_phien_ban WHERE ky_hieu_luc <= ? ORDER BY ky_hieu_luc DESC LIMIT 1").bind(b.ky).first<{ ky_hieu_luc: string }>())?.ky_hieu_luc ?? null;
  await db.prepare("INSERT INTO ky_luong (ky, tham_so_ky, mo_luc, mo_boi, ghi_chu) VALUES (?, ?, ?, ?, ?)").bind(b.ky, ts, nowVN(), nguoi(c), b.ghi_chu ?? null).run();
  await ghiNhatKy(db, { nguoi: nguoi(c), hanh_dong: "Mở kỳ lương", ky: b.ky, sau: { tham_so_ky: ts } });
  return c.json({ ok: true, tham_so_ky: ts });
});

/** Danh dau / bo danh dau 1 moc (S0: lam tay; tu S1 cac moc tu dong khi buoc tuong ung xong). */
r.post("/ky/:ky/moc/:moc", async (c) => {
  const ky = c.req.param("ky"), moc = c.req.param("moc");
  if (!kyHopLe(ky) || !MOC.some((m) => m.k === moc)) return c.json({ error: "THAM_SO_SAI" }, 400);
  if (!duocDanhMoc(c.get("user").vai_tro, moc)) return c.json({ error: "KHONG_DU_QUYEN", can: "moc" }, 403);
  const b = await c.req.json<{ xong: boolean; ghi_chu?: string }>();
  // bo khoa ky: chi Quan tri; ky da khoa thi khong doi moc nao khac
  if (moc === "chi_khoa" && !b.xong && c.get("user").vai_tro !== "Admin") return c.json({ error: "KHONG_DU_QUYEN", can: "quan_tri" }, 403);
  if (moc !== "chi_khoa" && (await kyKhoa(c.env.DB, ky))) return c.json({ error: "KY_DA_KHOA", ky }, 409);
  const db = c.env.DB;
  if (!(await db.prepare("SELECT 1 FROM ky_luong WHERE ky = ?").bind(ky).first())) return c.json({ error: "KY_CHUA_MO" }, 404);
  // chot bo phan khi KPI chua du -> chan, tru khi ghi ly do (ghi chu)
  if (b.xong && moc === "chot_bo_phan" && !(b.ghi_chu ?? "").trim()) {
    await tuChot(db, ky);
    const x = await demCho(db, ky);
    if (x.cho) return c.json({ error: "CON_CHO_XAC_NHAN", chi_tiet: [x.cho - x.thieu_so ? `${x.cho - x.thieu_so} ca chờ xác nhận (hạn ${x.han?.slice(0, 10) ?? "chưa đặt"})` : "", x.thieu_so ? `${x.thieu_so} ca thiếu km hoặc máy chưa có đề xuất` : ""].filter(Boolean).join("; ") }, 409);
    const k = await xemKpi(db, ky);
    if (k.chua_kpi.length || k.thieu_nguon.length) return c.json({ error: "KPI_CHUA_DU", chi_tiet: [k.chua_kpi.length ? `${k.chua_kpi.length} người chưa có KPI` : "", k.thieu_nguon.length ? `chưa nạp: ${k.thieu_nguon.join(", ")}` : ""].filter(Boolean).join("; ") }, 409);
  }
  if (b.xong) await db.prepare("INSERT OR REPLACE INTO ky_moc (ky, moc, xong_luc, xong_boi, ghi_chu) VALUES (?, ?, ?, ?, ?)").bind(ky, moc, nowVN(), nguoi(c), b.ghi_chu ?? null).run();
  else await db.prepare("DELETE FROM ky_moc WHERE ky = ? AND moc = ?").bind(ky, moc).run();
  // khoa ky -> may hoc lai tu ket qua da chot, dung cho ky sau; hoc loi khong lam hong viec khoa ky
  if (b.xong && moc === "chi_khoa") c.executionCtx.waitUntil(hocTuKy(db, ky, nguoi(c), ghiNhatKy).catch((e) => console.error("hoc mo hinh", ky, e)));
  await ghiNhatKy(db, { nguoi: nguoi(c), hanh_dong: b.xong ? "Đánh dấu xong mốc" : "Bỏ đánh dấu mốc", doi_tuong: moc, ky, ly_do: b.ghi_chu ?? null });
  return c.json({ ok: true });
});

/** Keo ca cua ky tu DVBH roi dung bang danh gia ca (lib/keoCa.ts). Keo lai bao nhieu lan cung duoc: phan nguoi da ra giu nguyen. */
r.post("/ky/:ky/dong-bo-dvbh", async (c) => {
  const ky = c.req.param("ky");
  if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
  const b = await c.req.json<{ cho_giam?: boolean; ly_do?: string }>().catch(() => ({}) as { cho_giam?: boolean; ly_do?: string });
  if (b.cho_giam && !(b.ly_do ?? "").trim()) return c.json({ error: "CAN_LY_DO" }, 400);
  const db = c.env.DB, luc = nowVN(), log = (n: number, kq: string) => db.prepare("INSERT INTO dong_bo_log (ky, nguon, luc, boi, so_dong, ket_qua) VALUES (?, 'dvbh', ?, ?, ?, ?)").bind(ky, luc, nguoi(c), n, kq).run();
  try {
    const k = await keoCaKy(c.env, ky, !!b.cho_giam);
    if (k.trang_thai === "cho_xac_nhan") { await log(k.so_ca, `Chờ xác nhận: lần trước ${k.cu} ca`); return c.json({ error: "SO_CA_GIAM", cu: k.cu, moi: k.so_ca, chi_tiet: `lần trước ${k.cu} ca, lần này ${k.so_ca}` }, 409); }
    await log(k.so_ca, "ok");
    // gio cho linh kien (KPI): app Linh kien loi thi van giu ca vua lay, bao lai de bam lai
    const lk = await capNhatChoLk(c.env, ky).catch((e) => { const m = String((e as Error).message); if (!/^[A-Z0-9_]+$/.test(m)) console.error("cho linh kien", ky, m); return { loi: /^[A-Z0-9_]+$/.test(m) ? m : "LINHKIEN_LOI" }; });
    await db.prepare("INSERT OR IGNORE INTO ky_moc (ky, moc, xong_luc, xong_boi, ghi_chu) VALUES (?, 'nhan_du_lieu', ?, ?, 'Đồng bộ DVBH')").bind(ky, luc, nguoi(c)).run();
    await ghiNhatKy(db, { nguoi: nguoi(c), hanh_dong: "Kéo ca từ DVBH", ky, sau: { ...k, cho_lk: lk }, ly_do: b.ly_do?.trim() || null });
    return c.json({ ok: true, ...k, cho_lk: lk });
  } catch (e) {
    const ma = String((e as Error).message), biet = /^[A-Z0-9_]+$/.test(ma);
    if (!biet) console.error("keo ca DVBH", ky, ma);
    await log(0, ma.slice(0, 200));
    return c.json({ error: biet ? ma : "DVBH_LOI" }, ["KY_CHUA_MO", "CHUA_CO_THAM_SO", "KY_NAP_TU_FILE"].includes(ma) ? 409 : 502);
  }
});

// ---------- Ca cua ky ----------
r.get("/ca", async (c) => {
  const ky = c.req.query("ky");
  if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
  const rs = await c.env.DB.prepare("SELECT * FROM ca_ky WHERE ky = ? ORDER BY hoan_thanh").bind(ky).all();
  return c.json({ ca: rs.results });
});

// ---------- Tham so ----------
r.get("/tham-so", async (c) => {
  const rs = await c.env.DB.prepare(
    `SELECT p.*, (SELECT COUNT(*) FROM ma_dich_vu m WHERE m.ky_hieu_luc = p.ky_hieu_luc) AS so_ma,
            (SELECT COUNT(*) FROM ma_tieu_chuan t WHERE t.ky_hieu_luc = p.ky_hieu_luc) AS so_tieu_chuan
     FROM tham_so_phien_ban p ORDER BY p.ky_hieu_luc DESC`).all();
  return c.json({ ds: rs.results, don_gia_nhan: DON_GIA_NHAN });
});
async function phienBan(c: C) {
  const ky = c.req.query("ky");
  return ky && kyHopLe(ky) ? ky
    : (await c.env.DB.prepare("SELECT ky_hieu_luc FROM tham_so_phien_ban ORDER BY ky_hieu_luc DESC LIMIT 1").first<{ ky_hieu_luc: string }>())?.ky_hieu_luc ?? null;
}
r.get("/tham-so/ma-dich-vu", async (c) => {
  const pb = await phienBan(c);
  const rs = await c.env.DB.prepare("SELECT * FROM ma_dich_vu WHERE ky_hieu_luc = ? ORDER BY ma").bind(pb).all();
  return c.json({ phien_ban: pb, rows: (rs.results as any[]).map((x) => ({ ...x, don_gia: JSON.parse(x.don_gia ?? "{}") })), don_gia_nhan: DON_GIA_NHAN });
});
r.get("/tham-so/ma-tieu-chuan", async (c) => {
  const pb = await phienBan(c);
  const rs = await c.env.DB.prepare("SELECT * FROM ma_tieu_chuan WHERE ky_hieu_luc = ? ORDER BY san_pham, dich_vu").bind(pb).all();
  return c.json({ phien_ban: pb, rows: rs.results });
});

// ---------- Nguon du lieu (ket qua S0: truong can / truong co) ----------
r.get("/nguon-du-lieu", async (c) => {
  const log = await c.env.DB.prepare("SELECT * FROM dong_bo_log ORDER BY id DESC LIMIT 50").all();
  return c.json({ truong: TRUONG_CAN, co_khoa_dvbh: !!c.env.DVBH_TINH_LUONG_API_KEY, log: log.results });
});

// ---------- Nhat ky ----------
r.get("/nhat-ky", async (c) => {
  const ky = c.req.query("ky");
  const rs = ky ? await c.env.DB.prepare("SELECT * FROM nhat_ky WHERE ky = ? ORDER BY id DESC LIMIT 500").bind(ky).all()
    : await c.env.DB.prepare("SELECT * FROM nhat_ky ORDER BY id DESC LIMIT 500").all();
  return c.json({ rows: rs.results });
});

// ---------- Tim nhanh ----------
r.get("/tim-nhanh", async (c) => {
  const q = (c.req.query("q") ?? "").trim();
  if (q.length < 2) return c.json({ nhom: [] });
  const like = `%${q.replace(/[!%_]/g, (m) => "!" + m)}%`;
  const db = c.env.DB;
  const [ns, ca, ma] = await db.batch([
    db.prepare("SELECT id, ten, loai, tinh FROM nhan_su WHERE id LIKE ?1 ESCAPE '!' OR ten LIKE ?1 ESCAPE '!' OR ma_nv LIKE ?1 ESCAPE '!' LIMIT 6").bind(like),
    db.prepare("SELECT ky, id, ktv_id, san_pham FROM ca_ky WHERE id LIKE ?1 ESCAPE '!' ORDER BY ky DESC LIMIT 6").bind(like),
    db.prepare("SELECT ky_hieu_luc, ma, thiet_bi, dich_vu FROM ma_dich_vu WHERE ma LIKE ?1 ESCAPE '!' OR ma_3t LIKE ?1 ESCAPE '!' OR thiet_bi LIKE ?1 ESCAPE '!' ORDER BY ky_hieu_luc DESC LIMIT 6").bind(like),
  ]);
  return c.json({ nhom: [{ l: "Nhân sự", ds: ns.results }, { l: "Ca", ds: ca.results }, { l: "Mã dịch vụ", ds: ma.results }] });
});

// ---------- Tai khoan (chi Admin - session.ts) ----------
const TRANG_THAI = ["Cho duyet", "Da duyet", "Khoa"];
r.get("/tai-khoan", async (c) => {
  const rs = await c.env.DB.prepare(
    `SELECT u.email, u.ten, u.vai_tro, u.trang_thai_duyet, u.tao_luc, u.duyet_boi, u.duyet_luc,
            (SELECT MAX(luc) FROM login_log l WHERE l.email = u.email) AS dang_nhap_cuoi,
            (SELECT COUNT(*) FROM login_log l WHERE l.email = u.email) AS so_lan
     FROM users u ORDER BY CASE u.trang_thai_duyet WHEN 'Cho duyet' THEN 0 WHEN 'Da duyet' THEN 1 ELSE 2 END, u.email`).all();
  return c.json({ rows: rs.results, vai_tro: VAI_TRO });
});
r.post("/tai-khoan", async (c) => {
  const b = await c.req.json<{ email: string; ten?: string; vai_tro: string }>();
  const email = String(b.email ?? "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return c.json({ error: "EMAIL_SAI" }, 400);
  if (!VAI_TRO.includes(b.vai_tro as any)) return c.json({ error: "VAI_TRO_SAI" }, 400);
  if (await c.env.DB.prepare("SELECT 1 FROM users WHERE email = ?").bind(email).first()) return c.json({ error: "DA_CO_TAI_KHOAN" }, 409);
  await c.env.DB.prepare("INSERT INTO users (email, ten, vai_tro, trang_thai_duyet, duyet_boi, duyet_luc) VALUES (?, ?, ?, 'Da duyet', ?, ?)")
    .bind(email, b.ten?.trim() || null, b.vai_tro, nguoi(c), nowVN()).run();
  await ghiNhatKy(c.env.DB, { nguoi: nguoi(c), hanh_dong: "Thêm tài khoản", doi_tuong: email, sau: { vai_tro: b.vai_tro } });
  return c.json({ ok: true });
});
r.put("/tai-khoan/:email", async (c) => {
  const email = decodeURIComponent(c.req.param("email")).toLowerCase();
  const b = await c.req.json<{ vai_tro?: string | null; trang_thai_duyet?: string; ten?: string }>();
  const db = c.env.DB;
  const cu = await db.prepare("SELECT email, ten, vai_tro, trang_thai_duyet FROM users WHERE LOWER(email) = ?").bind(email).first<any>();
  if (!cu) return c.json({ error: "KHONG_TIM_THAY" }, 404);
  const moi = { ten: b.ten !== undefined ? (b.ten.trim() || null) : cu.ten, vai_tro: b.vai_tro !== undefined ? b.vai_tro : cu.vai_tro,
    trang_thai_duyet: b.trang_thai_duyet ?? cu.trang_thai_duyet };
  if (moi.vai_tro !== null && !VAI_TRO.includes(moi.vai_tro)) return c.json({ error: "VAI_TRO_SAI" }, 400);
  if (!TRANG_THAI.includes(moi.trang_thai_duyet)) return c.json({ error: "TRANG_THAI_SAI" }, 400);
  if (moi.trang_thai_duyet === "Da duyet" && !moi.vai_tro) return c.json({ error: "CAN_CHON_VAI_TRO" }, 400);
  const laAdminDangDung = cu.vai_tro === "Admin" && cu.trang_thai_duyet === "Da duyet";
  const conAdmin = moi.vai_tro === "Admin" && moi.trang_thai_duyet === "Da duyet";
  if (laAdminDangDung && !conAdmin) {
    if (cu.email.toLowerCase() === nguoi(c).toLowerCase()) return c.json({ error: "KHONG_TU_HA_QUYEN" }, 409);
    const n = await db.prepare("SELECT COUNT(*) AS n FROM users WHERE vai_tro = 'Admin' AND trang_thai_duyet = 'Da duyet'").first<{ n: number }>();
    if ((n?.n ?? 0) <= 1) return c.json({ error: "CAN_IT_NHAT_1_ADMIN" }, 409);
  }
  const doiDuyet = moi.trang_thai_duyet !== cu.trang_thai_duyet || moi.vai_tro !== cu.vai_tro;
  await db.prepare(`UPDATE users SET ten = ?, vai_tro = ?, trang_thai_duyet = ?${doiDuyet ? ", duyet_boi = ?, duyet_luc = ?" : ""} WHERE email = ?`)
    .bind(...[moi.ten, moi.vai_tro, moi.trang_thai_duyet, ...(doiDuyet ? [nguoi(c), nowVN()] : []), cu.email]).run();
  await ghiNhatKy(db, { nguoi: nguoi(c), hanh_dong: "Phân quyền tài khoản", doi_tuong: cu.email,
    truoc: { vai_tro: cu.vai_tro, trang_thai_duyet: cu.trang_thai_duyet }, sau: { vai_tro: moi.vai_tro, trang_thai_duyet: moi.trang_thai_duyet } });
  return c.json({ ok: true });
});

export default r;
