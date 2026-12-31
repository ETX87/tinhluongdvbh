/**
 * DOC DON LADA (center.dichvu3t.com, API "Export Ecolada khong SDT" - tai lieu: api_document_staff.md cua app Khieu nai). CHI DOC.
 * API tra file .xlsx 124 cot; giai nen bang DecompressionStream co san cua Workers (khong them thu vien). File nang (~1,8 MB XML / ngay) -> keo tung lat SO_NGAY_LAT ngay.
 * Chi lay cac cot can cho Q3; KHONG doc / tra ten, SDT, dia chi khach.
 */
import type { Env } from "../types";

export interface SanPham { ma: string | null; ten: string; sl: number; duoi: string | null }
export interface DonLada { id_lada: string; ma_ca: string | null; tai_khoan: string; ktv: string; tinh: string; ngay_hen: string; ngay_chot: string | null; nguon_lead: string; loai_lead: string | null; trang_thai: string; san_pham: SanPham[]; tong: number }
export const SO_NGAY_LAT = 4;
const API = "/api/v1/export-excel-order-hidden-phone";
const MA_TINH: Record<string, string> = { "Hà Nội": "01", "Hồ Chí Minh": "79", "Bình Dương": "74", "Đồng Nai": "75" };
const COT = { id: "ID LADA", ktv: "Kỹ Thuật Viên", tinh: "Tỉnh/Thành", hen: "Ngày hẹn", chot: "Ngày Chốt Đơn", nguon: "Nguồn lead", loai: "Loại lead BTBD", tt: "Trạng thái", ghi: "Admin Ghi chú", sp: "Các sản phẩm", tong: "Tổng giá trị sản phẩm" } as const;
/** Cot co thi doc, thieu van chay: tu giua T12/2026 Lada ghi ma ca o day, "Admin Ghi chú" de trong; don cu / file cu dung ghi chu */
const COT_TRUY = "ID Truy xuất";

/** Lay 1 tep trong .zip theo muc luc cuoi file (central directory) */
async function moZip(buf: ArrayBuffer, ten: string): Promise<string> {
  const v = new DataView(buf), n = buf.byteLength;
  let e = n - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error("LADA_FILE_HONG");
  let p = v.getUint32(e + 16, true);
  for (let i = v.getUint16(e + 10, true); i > 0; i--) {
    if (v.getUint32(p, true) !== 0x02014b50) throw new Error("LADA_FILE_HONG");
    const kieu = v.getUint16(p + 10, true), nen = v.getUint32(p + 20, true), dt = v.getUint16(p + 28, true), dx = v.getUint16(p + 30, true), dc = v.getUint16(p + 32, true), o = v.getUint32(p + 42, true);
    if (new TextDecoder().decode(new Uint8Array(buf, p + 46, dt)) === ten) {
      const dau = o + 30 + v.getUint16(o + 26, true) + v.getUint16(o + 28, true), than = new Uint8Array(buf, dau, nen);
      if (kieu === 0) return new TextDecoder().decode(than);
      return new Response(new Blob([than]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
    }
    p += 46 + dt + dx + dc;
  }
  throw new Error("LADA_FILE_HONG");
}
const goXml = (s: string) => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, h) => String.fromCodePoint(Number(h)))
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
const O = /<c r="([A-Z]+)\d+"[^>]*?(?:\/>|>([\s\S]*?)<\/c>)/g;
function* dongXml(xml: string): Generator<Map<string, string>> {
  let i = xml.indexOf("<row ");
  while (i >= 0) {
    const j = xml.indexOf("</row>", i);
    if (j < 0) return;
    const m = new Map<string, string>();
    for (const x of xml.slice(i, j).matchAll(O)) {
      const t = x[2] ? [...x[2].matchAll(/<(?:t|v)(?: [^>]*)?>([\s\S]*?)<\/(?:t|v)>/g)].map((y) => y[1]).join("") : "";
      if (t) m.set(x[1], goXml(t));
    }
    yield m;
    i = xml.indexOf("<row ", j);
  }
}
const chuan = (s: unknown) => String(s ?? "").normalize("NFC").trim();
const ngay = (s: string) => { const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : null; };
/** Ma ca trong 1 o Lada: SC… ; ca tiep nhan truoc giua T10/2026 dung ma cu (7 so dau 1, hoac T + 5 so) */
export const maCa = (ghi: string) => ghi.match(/SC\d{5,}/)?.[0] ?? ghi.match(/(?<![\dA-Za-z])(?:1\d{6}|T\d{5})(?![\dA-Za-z])/)?.[0] ?? null;
/** Ma ca cua don: cot "ID Truy xuất" truoc; trong hoac khong phai ma ca (vd "B…", "BL…") -> ghi chu */
export const maCaDon = (truy: string, ghi: string) => maCa(truy) ?? maCa(ghi);
/** Lada (va app khac) ghi ten tinh 2 kieu: "Hà Nội" / "Thành phố Hà Nội" -> bo tien to */
const tenTinh = (s: string) => s.replace(/^(Thành phố|Tỉnh|TP\.?)\s+/i, "");
/** "DVBH-(ten.mb1) KTV …" -> "ten.mb1"; tai khoan khong co ID trong ngoac -> ten bo dau noi gach (vd "bh-tram-…-101058") */
export function idTaiKhoan(ktv: string) {
  const m = ktv.match(/\(([A-Za-z0-9._-]{2,50})\)/);
  return m ? m[1].toLowerCase() : ktv.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50).replace(/-+$/, "");
}
export function tachSanPham(s: string): SanPham[] {
  return s.split(/[\r\n]+/).map((x) => x.trim()).filter(Boolean).map((x) => {
    const m = x.match(/^(?:(\S*\d\S*)\s+)?(.*?):(\d+)(?::(.*))?$/);      // ma luon co chu so; "Phí trả góp:1" khong co ma
    return m ? { ma: m[1] ?? null, ten: m[2].trim(), sl: Number(m[3]), duoi: m[4]?.trim() || null } : { ma: null, ten: x, sl: 0, duoi: null };   // ma null -> phan 4 bat co
  });
}
/** Doc file .xlsx Lada -> don. Thieu cot can thiet -> LADA_DOI_COT (khong doan). */
export async function docFileLada(buf: ArrayBuffer): Promise<DonLada[]> {
  const xml = await moZip(buf, "xl/worksheets/sheet1.xml");
  const ra: DonLada[] = [];
  let c: Record<keyof typeof COT, string> | null = null, cTruy: string | undefined;
  for (const d of dongXml(xml)) {
    if (!c) {
      const nguoc = new Map([...d].map(([k, v]) => [chuan(v), k])), thieu = Object.values(COT).filter((x) => !nguoc.has(x));
      if (thieu.length) throw new Error(`LADA_DOI_COT: ${thieu.join(", ")}`);
      c = Object.fromEntries(Object.entries(COT).map(([k, v]) => [k, nguoc.get(v)!])) as Record<keyof typeof COT, string>;
      cTruy = nguoc.get(COT_TRUY);
      continue;
    }
    const g = (k: keyof typeof COT) => chuan(d.get(c![k]));
    const id = g("id"), hen = ngay(g("hen"));
    if (!id || !hen) continue;
    const t = g("tong").replace(/[^\d-]/g, "");
    ra.push({ id_lada: id, ma_ca: maCaDon(cTruy ? chuan(d.get(cTruy)) : "", g("ghi")), ktv: g("ktv").slice(0, 150), tai_khoan: idTaiKhoan(g("ktv")) || "khong-ro", tinh: tenTinh(g("tinh")), ngay_hen: hen, ngay_chot: ngay(g("chot")),
      nguon_lead: g("nguon"), loai_lead: g("loai") || null, trang_thai: g("tt"), san_pham: tachSanPham(g("sp")), tong: t ? Number(t) : 0 });
  }
  if (!c) throw new Error("LADA_FILE_HONG");
  return ra;
}

const cho = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Keo 1 khoang ngay hen (YYYY-MM-DD). Ban / loi may chu -> thu lai 3 lan; van loi -> nem loi (nguoi goi KHONG duoc ghi du lieu thieu). */
async function keoLat(env: Env, tu: string, den: string, tinh: string[]): Promise<DonLada[]> {
  let loi = "";
  for (let lan = 0; lan < 3; lan++) {
    if (lan) await cho(4000 * lan);
    let r: Response;
    try {
      r = await fetch(`${env.CENTER3T_API_BASE}${API}`, { method: "POST", headers: { Authorization: `Bearer ${env.CENTER3T_API_TOKEN}`, Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ wait_date_start: tu, wait_date_end: den, checked_wait_date: "on", status: ["1"], province_code: tinh.map((t) => MA_TINH[t]) }), signal: AbortSignal.timeout(90_000) });
    } catch { loi = "LADA_KHONG_KET_NOI"; continue; }
    if (r.ok && (r.headers.get("content-type") ?? "").includes("spreadsheet")) return docFileLada(await r.arrayBuffer());
    await r.body?.cancel();
    loi = `LADA_HTTP_${r.status}`;
    if (r.status < 500 && r.status !== 429) break;    // 401 / 403 / 422: thu lai vo ich
  }
  throw new Error(loi);
}
/** Moi don Thanh cong co ngay hen trong ky, dung tinh + nguon lead */
export async function keoDonKy(env: Env, ky: string, tinh: string[], nguonLead: string[]): Promise<DonLada[]> {
  if (!env.CENTER3T_API_TOKEN || !env.CENTER3T_API_BASE) throw new Error("CHUA_CO_KHOA_LADA");
  const la = tinh.filter((t) => !MA_TINH[t]);
  if (la.length) throw new Error(`LADA_THIEU_MA_TINH: ${la.join(", ")}`);
  const y = Number(ky.slice(0, 4)), m = Number(ky.slice(4)), cuoi = new Date(Date.UTC(y, m, 0)).getUTCDate(), N = (d: number) => `${ky.slice(0, 4)}-${ky.slice(4)}-${String(d).padStart(2, "0")}`;
  const nguon = new Set(nguonLead.map((x) => chuan(x).toLowerCase())), T = new Set(tinh), ra = new Map<string, DonLada>();
  for (let d = 1; d <= cuoi; d += SO_NGAY_LAT)
    for (const x of await keoLat(env, N(d), N(Math.min(d + SO_NGAY_LAT - 1, cuoi)), tinh))
      if (x.trang_thai === "Thành công" && T.has(x.tinh) && nguon.has(x.nguon_lead.toLowerCase()) && x.ngay_hen >= N(1) && x.ngay_hen <= N(cuoi)) ra.set(x.id_lada, x);
  return [...ra.values()];
}
