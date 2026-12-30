/**
 * DANH SACH THEO CA (dot S2, 2026-12-18): cac danh sach nguoi nhap tay ma file Excel dang giu o sheet rieng
 * ("10. SVIP", "10.Khong thuong", "10.Thuong BH019" = chuong trinh ATG, "10.Check cho may", "10.2 lan", "10.Ca Trung, lap, huy",
 * "10.Gas Thu cong", "Khong thuong DH thu cong", phong ban NSKX / Minh Thanh, gio gui hang B2B) + ty le SVIP theo KTV.
 * Moi loai ghi thang vao 1 truong cua danh_gia_ca -> may de xuat / tinh luong dung ngay. Quyen theo loai (LOAI_CA[].quyen); Admin moi loai.
 * Ky da qua moc "Chi · khoa ky" -> khoa.
 */
import type { Hono, Context } from "hono";
import type { Env } from "../types";
import { kyHopLe, nowVN, kyKhoa } from "../lib/ky";
import { daNhapTay, LOAI_GOI_Y } from "../lib/danhSachCa";
import { caNgoaiKv, dkKv } from "../lib/viecCho";
import { kvGhi, kvXem } from "./viecCho";

type C = Context<{ Bindings: Env }>;
const CA_TRUNG = "9. Ca Trùng, lặp, loại trừ";
type Kieu = "co" | "so" | "chu";
export const LOAI_CA: Record<string, { ten: string; cot: string[]; kieu: Kieu; gia_co?: unknown; quyen: string[]; theo_ktv?: boolean; goi_y: string }> = {
  bh019: { ten: "Thưởng BH019 / chương trình ATG", cot: ["thuong_bh019"], kieu: "so", quyen: ["Lam luong", "B2B"], goi_y: "Số tiền thưởng thêm cho ca" },
  svip: { ten: "Ca SVIP", cot: ["svip"], kieu: "co", gia_co: "SVIP", quyen: ["Lam luong"], goi_y: "Có / Không" },
  ty_le_svip: { ten: "Tỷ lệ hoàn thành SVIP (theo KTV)", cot: ["ty_le_svip"], kieu: "so", quyen: ["Lam luong"], theo_ktv: true, goi_y: "Mã = ID KTV · giá trị 0–1 (vd 0,75)" },
  khong_thuong: { ten: "Không thưởng (lọc nước)", cot: ["khong_thuong_ca"], kieu: "chu", quyen: ["Lam luong", "Ra cong ca"], goi_y: "Lý do (để trống = bỏ)" },
  phong_ban: { ten: "Phòng ban", cot: ["phong_ban"], kieu: "chu", quyen: ["Lam luong"], goi_y: "vd Minh Thành / NSKX / Khác KRF / Còn lại (thưởng VIP chỉ áp Minh Thành, NSKX)" },
  gio_tru: { ten: "Giờ trừ (gửi hàng B2B / app lỗi)", cot: ["gio_tru"], kieu: "so", quyen: ["Lam luong", "Ra cong ca"], goi_y: "Số giờ" },
  cho_may: { ten: "Có chở máy", cot: ["cho_may"], kieu: "co", gia_co: "Có vận chuyển", quyen: ["Lam luong", "Ra cong ca"], goi_y: "Có / Không" },
  di_2_lan: { ten: "Ca B2B di chuyển 2 lần", cot: ["di_2_lan"], kieu: "co", gia_co: 2, quyen: ["Lam luong", "Ra cong ca"], goi_y: "Có / Không" },
  ca_trung: { ten: "Ca trùng / lặp / loại trừ", cot: ["loai_tru", "loai_tru_goc"], kieu: "co", gia_co: CA_TRUNG, quyen: ["Lam luong", "Ra cong ca"], goi_y: "Có / Không" },
  cho_lk: { ten: "Giờ chờ linh kiện / gửi kho (KPI)", cot: ["cho_lk_gio"], kieu: "so", quyen: ["Lam luong", "Ra cong ca"], goi_y: "Số giờ trừ khỏi thời gian xử lý khi tính KPI" },
  gas_dh: { ten: "Gas điều hoà (biểu phí)", cot: ["tien_gas"], kieu: "so", quyen: ["Lam luong", "Ra cong ca"], goi_y: "Số tiền" },
  khong_thuong_dh: { ten: "Không thưởng điều hoà", cot: ["khong_thuong"], kieu: "chu", quyen: ["Lam luong", "Ra cong ca"], goi_y: "Lý do (để trống = bỏ)" },
};
const GIA_KHONG = new Set(["", "0", "không", "khong", "bỏ", "bo", "x bỏ", "no", "false"]);
const low = (v: unknown) => String(v ?? "").trim().toLowerCase();
const duocSua = (vt: string | null, loai: string) => vt === "Admin" || (!!vt && (LOAI_CA[loai]?.quyen ?? []).includes(vt));

/** Doi gia tri nhap -> gia tri luu (null = bo) hoac loi */
function chuan(loai: string, v: unknown): { ok: true; gia: unknown } | { ok: false; loi: string } {
  const d = LOAI_CA[loai];
  if (d.kieu === "co") return { ok: true, gia: GIA_KHONG.has(low(v)) ? null : d.gia_co };
  if (d.kieu === "chu") return { ok: true, gia: String(v ?? "").trim() ? String(v).trim().slice(0, 200) : null };
  if (String(v ?? "").trim() === "") return { ok: true, gia: null };
  const n = typeof v === "number" ? v : Number(String(v).replace(/\s/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
  if (!Number.isFinite(n) || n < 0) return { ok: false, loi: "giá trị phải là số ≥ 0" };
  if (loai === "ty_le_svip" && n > 1) return { ok: false, loi: "tỷ lệ phải từ 0 đến 1" };
  return { ok: true, gia: n === 0 ? null : n };
}

export function dangKyDsCa(r: Hono<{ Bindings: Env }>, ghiNhatKy: (db: D1Database, x: any) => Promise<void>) {
  /** Danh sach dang co (moi o khac rong cua cac truong tren) */
  r.get("/ds-ca", async (c: C) => {
    const ky = c.req.query("ky");
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    const vt = c.get("user").vai_tro;
    const rs = (await c.env.DB.prepare(
      `SELECT id, ktv_id, hoan_thanh, thuong_bh019, svip, ty_le_svip, khong_thuong_ca, phong_ban, gio_tru, cho_may, di_2_lan, loai_tru, tien_gas, khong_thuong, dhkk, ds_tay, nguon, cho_lk_gio
       FROM danh_gia_ca WHERE ky = ? AND (thuong_bh019 > 0 OR svip IS NOT NULL OR khong_thuong_ca IS NOT NULL OR (phong_ban IS NOT NULL AND phong_ban <> 'Còn lại')
         OR gio_tru > 0 OR cho_may = 'Có vận chuyển' OR di_2_lan = 2 OR loai_tru = ? OR tien_gas > 0 OR khong_thuong IS NOT NULL OR ty_le_svip > 0 OR cho_lk_gio > 0)`)
      .bind(ky, CA_TRUNG).all()).results as any[];
    const dong: any[] = [];
    const svipKtv = new Map<string, { v: number; tu: string }>(), nguonDs = (x: any, loai: string) => (x.nguon === "excel" ? "File đã chốt" : daNhapTay(x, loai) ? "Người nhập" : "Máy tính");
    for (const x of rs) {
      const them = (loai: string, gia: unknown) => dong.push({ khoa: `${loai}|${x.id}`, loai, ma: x.id, ktv_id: x.ktv_id, gia_tri: gia, hoan_thanh: x.hoan_thanh, tu: nguonDs(x, loai) });
      if (x.thuong_bh019 > 0) them("bh019", x.thuong_bh019);
      if (x.svip) them("svip", "Có");
      if (x.khong_thuong_ca) them("khong_thuong", x.khong_thuong_ca);
      if (x.phong_ban && x.phong_ban !== "Còn lại") them("phong_ban", x.phong_ban);
      if (x.gio_tru > 0) them("gio_tru", x.gio_tru);
      if (x.cho_may === "Có vận chuyển") them("cho_may", "Có");
      if (x.di_2_lan === 2) them("di_2_lan", "Có");
      if (x.loai_tru === CA_TRUNG) them("ca_trung", "Có");
      if (x.tien_gas > 0) them("gas_dh", x.tien_gas);
      if (x.cho_lk_gio > 0) them("cho_lk", x.cho_lk_gio);
      if (x.khong_thuong) them("khong_thuong_dh", x.khong_thuong);
      if (x.ty_le_svip > 0 && x.ktv_id) svipKtv.set(x.ktv_id, { v: x.ty_le_svip, tu: nguonDs(x, "ty_le_svip") });
    }
    for (const [u, v] of svipKtv) dong.push({ khoa: `ty_le_svip|${u}`, loai: "ty_le_svip", ma: u, ktv_id: u, gia_tri: v.v, hoan_thanh: null, tu: v.tu });
    return c.json({ rows: dong, loai: Object.fromEntries(Object.entries(LOAI_CA).map(([k, v]) => [k, { ten: v.ten, kieu: v.kieu, goi_y: v.goi_y, theo_ktv: !!v.theo_ktv }])),
      loai_duoc_sua: Object.keys(LOAI_CA).filter((l) => duocSua(vt, l)), khoa: await kyKhoa(c.env.DB, ky) });
  });

  /** Ca may nghi ngo thuoc 1 danh sach, chua ai tra loi. Tra loi = ghi qua /ds-ca/ghi (Co / Khong) */
  r.get("/ds-ca/goi-y", async (c: C) => {
    const ky = c.req.query("ky");
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    const rs = (await c.env.DB.prepare(`SELECT g.id AS ma, g.loai, g.diem, g.ly_do, d.ktv_id, d.hoan_thanh, d.san_pham, d.loai_yeu_cau, d.luu_y_lk, d.cach_xu_ly FROM goi_y_ca g JOIN danh_gia_ca d ON d.ky = g.ky AND d.id = g.id
      WHERE g.ky = ? AND g.tra_loi IS NULL${dkKv(kvXem(c))} ORDER BY g.loai, g.diem DESC`).bind(ky).all()).results as any[];
    return c.json({ rows: rs.map((x) => ({ ...x, khoa: `${x.loai}|${x.ma}` })) });
  });

  /** Ghi nhieu dong {ma, loai, gia_tri}. Co dong loi -> khong ghi gi, tra danh sach loi. */
  r.post("/ds-ca/ghi", async (c: C) => {
    const b = await c.req.json<{ ky: string; nguon?: string; dong: { ma?: unknown; loai?: unknown; gia_tri?: unknown; ghi_chu?: unknown }[] }>();
    if (!kyHopLe(b.ky) || !Array.isArray(b.dong) || !b.dong.length) return c.json({ error: "THAM_SO_SAI" }, 400);
    if (b.dong.length > 5000) return c.json({ error: "QUA_NHIEU_DONG", toi_da: 5000 }, 400);
    const db = c.env.DB, u = c.get("user");
    if (await kyKhoa(db, b.ky)) return c.json({ error: "KY_DA_KHOA" }, 409);
    const ds = (await db.prepare("SELECT id, ktv_id FROM danh_gia_ca WHERE ky = ?").bind(b.ky).all()).results as any[];
    const ca = new Map(ds.map((x) => [low(x.id), x.id as string]));
    const ktv = new Map<string, string[]>();
    for (const x of ds) if (x.ktv_id) { const k = low(x.ktv_id); ktv.set(k, [...(ktv.get(k) ?? []), x.id]); }
    const tenLoai = new Map(Object.entries(LOAI_CA).flatMap(([k, v]) => [[k, k], [low(v.ten), k]]));
    const loi: { dong: number; loi: string }[] = [];
    const ghi: { ids: string[]; loai: string; gia: unknown; ma: string }[] = [];
    b.dong.forEach((d, i) => {
      const so = i + 1;
      const loai = tenLoai.get(low(d.loai));
      if (!loai) { loi.push({ dong: so, loi: `Loại "${d.loai ?? ""}" không hợp lệ` }); return; }
      if (!duocSua(u.vai_tro, loai)) { loi.push({ dong: so, loi: `Vai trò của bạn không được sửa "${LOAI_CA[loai].ten}"` }); return; }
      const ids = LOAI_CA[loai].theo_ktv ? ktv.get(low(d.ma)) : ca.has(low(d.ma)) ? [ca.get(low(d.ma))!] : undefined;
      if (!ids) { loi.push({ dong: so, loi: LOAI_CA[loai].theo_ktv ? `KTV "${d.ma ?? ""}" không có ca trong kỳ` : `Mã ca "${d.ma ?? ""}" không có trong kỳ` }); return; }
      const v = chuan(loai, d.gia_tri);
      if (!v.ok) { loi.push({ dong: so, loi: v.loi }); return; }
      ghi.push({ ids, loai, gia: v.gia, ma: String(d.ma) });
    });
    if (!loi.length && (await caNgoaiKv(db, b.ky, ghi.flatMap((g) => g.ids), kvGhi(c)))) return c.json({ error: "NGOAI_KHU_VUC" }, 403);
    if (loi.length) return c.json({ error: "DU_LIEU_LOI", loi: loi.slice(0, 200), so_loi: loi.length }, 400);
    const st: D1PreparedStatement[] = [];
    for (const g of ghi) for (const id of g.ids) {
      const cot = LOAI_CA[g.loai].cot;
      st.push(db.prepare(`UPDATE danh_gia_ca SET ${cot.map((x) => `${x} = ?`).join(", ")}, ds_tay = CASE WHEN COALESCE(ds_tay, '') LIKE ? THEN ds_tay ELSE COALESCE(ds_tay, ',') || ? END WHERE ky = ? AND id = ?`)
        .bind(...cot.map(() => g.gia ?? null), `%,${g.loai},%`, `${g.loai},`, b.ky, id));
      // tra loi luon goi y dang cho (neu co)
      if ((LOAI_GOI_Y as readonly string[]).includes(g.loai)) st.push(db.prepare("UPDATE goi_y_ca SET tra_loi = ?, boi = ?, luc = ? WHERE ky = ? AND id = ? AND loai = ?").bind(g.gia == null ? "khong" : "co", u.email, nowVN(), b.ky, id, g.loai));
    }
    for (let i = 0; i < st.length; i += 500) await db.batch(st.slice(i, i + 500));
    await ghiNhatKy(db, { nguoi: u.email, hanh_dong: "Sửa danh sách theo ca", ky: b.ky, doi_tuong: (b.nguon ?? "tay").slice(0, 120),
      sau: ghi.slice(0, 100).map((g) => [g.loai, g.ma, g.gia]), ly_do: b.dong.map((d) => d.ghi_chu).filter(Boolean).join("; ").slice(0, 300) || null });
    return c.json({ ok: true, so_dong: ghi.length, so_ca: ghi.reduce((n, g) => n + g.ids.length, 0) });
  });
}
