/**
 * DUYET Q3 - nguon dinh nghia DUY NHAT cua dieu kien gui / duyet va cach dua vao bang luong (BRD buoc 5).
 * Lam luong gui (ca ky, het co chan) -> Quan ly duyet tung nguoi -> khoan_ky loai q3 (thay nhap tay). So luc duyet phai DUNG BANG so luc gui va so tinh lai hien tai.
 * Don doi sau khi duyet: khong sua ban da duyet; ky sau de nghi them "chenh" = Q3 tinh lai cua ky truoc - Q3 da duyet ky truoc.
 */
import { kyCong, khoangKy } from "./ky";
import { tinhKyQ3 } from "../routes/q3Don";
import type { KqNguoi } from "./tinhQ3";

export const nguonQ3 = (ky: string) => `q3:${ky}`, nguonChenh = (ky: string) => `q3_chenh:${kyCong(ky, -1)}`;
export const laNguonQ3 = (nguon: unknown) => /^q3(_chenh)?:/.test(String(nguon ?? ""));
export interface DoiDon { id_lada: string; truoc: number | null; sau: number | null }
export interface ChiTietChenh { ky: string; da_duyet: number; tinh_lai: number; so_don_doi: number; don: DoiDon[] }
interface BanChup { nguoi: KqNguoi; don: Record<string, number>; chenh: ChiTietChenh | null }
export interface DongDuyet { ky: string; tai_khoan: string; ktv_id: string; trang_thai: "cho_duyet" | "da_duyet" | "tra_lai"; q3: number; chenh: number; dt: number; du_lieu: string; gui_boi: string; gui_luc: string; xu_boi: string | null; xu_luc: string | null; ly_do: string | null }
type Ky = Awaited<ReturnType<typeof tinhKyQ3>>;

const docDuyet = async (db: D1Database, ky: string) => (await db.prepare("SELECT * FROM q3_duyet WHERE ky = ?").bind(ky).all()).results as unknown as DongDuyet[];
/** don dang tinh cho 1 nguoi: id -> tien */
const donCua = (k: Ky, u: string) => Object.fromEntries(k.rows.filter((x) => x.tach && x.tinh_cho === u).map((x) => [x.id_lada, x.tong]));
export function soDon(cu: Record<string, number>, moi: Record<string, number>): DoiDon[] {
  return [...new Set([...Object.keys(cu), ...Object.keys(moi)])].filter((i) => cu[i] !== moi[i]).map((i) => ({ id_lada: i, truoc: cu[i] ?? null, sau: moi[i] ?? null }));
}
/** Chenh lech ky truoc: chi khi ky truoc da co nguoi duoc duyet tren app. Nguoi bi tra lai / dang cho o ky truoc: khong tu dua sang. */
async function chenhKyTruoc(db: D1Database, ky: string) {
  const kt = kyCong(ky, -1), ds = await docDuyet(db, kt), ra = new Map<string, ChiTietChenh>();
  if (!ds.some((x) => x.trang_thai === "da_duyet")) return ra;
  const k = await tinhKyQ3(db, kt), D = new Map(ds.map((x) => [x.tai_khoan, x])), L = new Map(k.nguoi.map((x) => [x.tai_khoan, x.q3]));
  if (!k.cs || !k.gia) return ra;
  for (const u of new Set([...D.keys(), ...L.keys()])) {
    const d = D.get(u); if (d && d.trang_thai !== "da_duyet") continue;
    const cu = d?.q3 ?? 0, moi = L.get(u) ?? 0;
    if (cu === moi) continue;
    const don = d ? soDon((JSON.parse(d.du_lieu) as BanChup).don, donCua(k, u)) : [];
    ra.set(u, { ky: kt, da_duyet: cu, tinh_lai: moi, so_don_doi: don.length, don: don.slice(0, 100) });
  }
  return ra;
}

export async function xemDuyet(db: D1Database, ky: string) {
  const kt = kyCong(ky, -1);
  const [k, ds, ch, tay, truoc, keo] = await Promise.all([tinhKyQ3(db, ky), docDuyet(db, ky), chenhKyTruoc(db, ky),
    db.prepare("SELECT ktv_id, so_tien FROM khoan_ky WHERE ky = ? AND loai = 'q3' AND nguon NOT LIKE 'q3:%' AND nguon NOT LIKE 'q3\\_chenh:%' ESCAPE '\\'").bind(ky).all(),
    db.prepare("SELECT lower(ktv_id) AS u, SUM(so_tien) AS t FROM khoan_ky WHERE ky = ? AND loai = 'q3' GROUP BY 1").bind(kt).all(),
    db.prepare("SELECT MAX(xong_luc) AS luc FROM q3_lan_keo WHERE ky = ? AND trang_thai = 'ok'").bind(ky).first<{ luc: string | null }>()]);
  const D = new Map(ds.map((x) => [x.tai_khoan, x])), L = new Map(k.nguoi.map((x) => [x.tai_khoan, x])), T = new Map((truoc.results as { u: string; t: number }[]).map((x) => [x.u, x.t]));
  const us = [...new Set([...k.nguoi.filter((x) => x.q3 !== 0).map((x) => x.tai_khoan), ...ch.keys(), ...D.keys()])];
  const ns = new Map(((await db.prepare("SELECT id, ten, loai FROM nhan_su WHERE lower(id) IN (SELECT value FROM json_each(?))").bind(JSON.stringify(us)).all()).results as { id: string; ten: string | null; loai: string | null }[]).map((x) => [x.id.toLowerCase(), x]));
  const coMo = k.co.filter((x) => x.chan && !x.xu_ly);
  const rows = us.map((u) => {
    const d = D.get(u), l = L.get(u), c = ch.get(u) ?? null, n = ns.get(u), q3 = l?.q3 ?? 0, chenh = c ? c.tinh_lai - c.da_duyet : 0, chup = d ? (JSON.parse(d.du_lieu) as BanChup) : null, da = d?.trang_thai === "da_duyet";
    return { tai_khoan: u, ktv_id: n?.id ?? null, ten: n?.ten ?? null, loai_nguoi: n?.loai ?? null, trang_thai: d?.trang_thai ?? ("chua_gui" as const),
      q3: da ? d.q3 : q3, chenh: da ? d.chenh : chenh, dt: da ? d.dt : l?.dt ?? 0, nguoi: da ? chup!.nguoi : l ?? null, chi_tiet_chenh: da ? chup!.chenh : c,
      doi_sau_gui: d?.trang_thai === "cho_duyet" && (d.q3 !== q3 || d.chenh !== chenh), sau_duyet: da ? q3 - d.q3 : 0,        // sau_duyet: se dua sang ky sau
      co_chan: coMo.filter((x) => x.nguoi.includes(u)).length, ky_truoc: T.get(u) ?? 0, gui_boi: d?.gui_boi ?? null, gui_luc: d?.gui_luc ?? null, xu_boi: d?.xu_boi ?? null, xu_luc: d?.xu_luc ?? null, ly_do: d?.ly_do ?? null };
  }).filter((x) => x.trang_thai !== "chua_gui" || x.q3 !== 0 || x.chenh !== 0).sort((a, b) => b.q3 + b.chenh - a.q3 - a.chenh || a.tai_khoan.localeCompare(b.tai_khoan));
  // dieu kien gui (co chi lien quan nguoi DA duyet thi khong chan nguoi con lai)
  const vuong: { ma: string; loi: string }[] = [], daDuyet = new Set(ds.filter((x) => x.trang_thai === "da_duyet").map((x) => x.tai_khoan)), chan = coMo.filter((x) => !x.nguoi.length || x.nguoi.some((u) => !daDuyet.has(u))).length;
  const can = rows.filter((x) => x.trang_thai !== "da_duyet" && (x.q3 !== 0 || x.chenh !== 0)), so = (n: number) => n.toLocaleString("vi-VN");
  if (!k.cs) vuong.push({ ma: "chinh_sach", loi: "Kỳ này chưa có chính sách Q3" });
  if (!k.gia) vuong.push({ ma: "gia", loi: "Kỳ này chưa có bảng giá Q3" });
  if (!keo?.luc || keo.luc.slice(0, 10) <= khoangKy(ky)[1]) vuong.push({ ma: "keo", loi: "Chưa kéo đơn lần nào sau khi hết tháng, số đơn có thể chưa đủ" });
  if (chan) vuong.push({ ma: "co", loi: `Còn ${so(chan)} cờ chặn duyệt, xử lý ở tab Cờ` });
  if (tay.results.length) vuong.push({ ma: "tay", loi: `Còn ${so(tay.results.length)} khoản Q3 nhập tay trong kỳ (${(tay.results as any[]).slice(0, 3).map((x) => x.ktv_id).join(", ")}), xoá ở Các khoản theo người để khỏi tính 2 lần` });
  const la = can.filter((x) => !x.ktv_id);
  if (la.length) vuong.push({ ma: "danh_ba", loi: `${la.slice(0, 3).map((x) => x.tai_khoan).join(", ")} chưa có trong danh sách KTV / CTV / Trạm nên chưa ghi được khoản` });
  if (k.cs && k.gia && !can.length) vuong.push({ ma: "trong", loi: daDuyet.size ? "Mọi người đạt Q3 đã được duyệt" : "Không có ai đạt Q3" });
  return { k, rows, can, vuong, co_tay: tay.results.length > 0 };
}
export type XemDuyet = Awaited<ReturnType<typeof xemDuyet>>;
export const banChup = (x: XemDuyet, u: string): string => { const r = x.rows.find((z) => z.tai_khoan === u)!; return JSON.stringify({ nguoi: r.nguoi, don: donCua(x.k, u), chenh: r.chi_tiet_chenh } satisfies { nguoi: KqNguoi | null; don: Record<string, number>; chenh: ChiTietChenh | null }); };
