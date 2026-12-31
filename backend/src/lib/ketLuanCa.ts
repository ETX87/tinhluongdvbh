/**
 * KET LUAN 1 CA: co duoc tinh luong khong, buoc nao con ton (BRD thiet-ke/minh-bach-tung-buoc.html buoc 4).
 * Nguon dinh nghia DUY NHAT, dung chung cho trang ca (lib/tienDoCa.ts) va bang Ca trong ky (GET /ca-ket-luan) -> 2 noi khong noi khac nhau.
 *  - Moi ca roi vao DUNG 1 ket luan. "Co tinh" = co dong trong luong_ca (su that cua bang luong), khong suy lai cong thuc.
 *  - "Con ton" dung lai DK_CA cua muc Việc chờ. Chi doc.
 */
import { DK_CA, type NhanhCa } from "./viecCho";
import { SO_BUOC } from "./quyTrinh";

export type KetLuan = "co" | "tam" | "chua" | "rieng" | "trung" | "khac" | "bo";
/** nhan ngan (cot loc duoc) + cau dau tren trang ca */
export const KET_LUAN: Record<KetLuan, { l: string; dau: string }> = {
  co: { l: "Có", dau: "CÓ tính lương." },
  tam: { l: "Có, số còn tạm", dau: "CÓ tính lương, số còn tạm." },
  chua: { l: "Chưa tính được", dau: "CHƯA tính được." },
  rieng: { l: "Không, tính riêng", dau: "KHÔNG tính theo ca." },
  trung: { l: "Không, ca trùng", dau: "KHÔNG tính lương." },
  khac: { l: "Không thuộc bảng này", dau: "KHÔNG thuộc bảng này." },
  bo: { l: "Không vào kỳ", dau: "KHÔNG vào kỳ này." },
};

const NHANH_CA = Object.keys(DK_CA) as NhanhCa[];
const CTV_TRAM = "d.loai_nguoi IN ('2. CTV', '3. Trạm')", BI_LOAI = "COALESCE(d.loai_tru, '') NOT IN ('', 'Không')";
/** co cua 1 ca: dau vao cua buocTon + ketLuan. Doc tu FROM_CO */
export interface CoCa { id: string; ktv_id: string | null; trong_bang: number; bi_loai: number; tep: number; thieu_km: number; thieu_dv: number; co_luong: number; thieu_kpi: number; co_nguoi: number; chua_loai: number; co_loai: number; hoi: number; rieng: number; [viec: `viec_${string}`]: number }
export const COT_CO = `d.id, d.ktv_id, COALESCE(${CTV_TRAM}, 0) AS trong_bang, ${BI_LOAI} AS bi_loai, d.nguon = 'excel' AS tep, d.km IS NULL AS thieu_km, COALESCE(CASE WHEN d.dhkk = 'ĐHKK' THEN d.phan_loai_tngs ELSE d.phan_loai END, '') = '' AS thieu_dv,
  l.id IS NOT NULL AS co_luong, l.id IS NOT NULL AND l.kpi IS NULL AS thieu_kpi, n.id IS NOT NULL AS co_nguoi, n.id IS NOT NULL AND (n.cho_xac_nhan = 1 OR COALESCE(n.loai, '') = '') AS chua_loai, d.loai_nguoi IS NOT NULL AS co_loai,
  EXISTS (SELECT 1 FROM goi_y_ca g WHERE g.ky = d.ky AND g.id = d.id AND g.tra_loi IS NULL) AS hoi,
  CASE WHEN l.id IS NULL AND ${CTV_TRAM} AND d.dhkk <> 'ĐHKK' THEN EXISTS (SELECT 1 FROM bang_tra b WHERE b.ky_hieu_luc = (SELECT tham_so_ky FROM ky_luong WHERE ky = d.ky) AND b.bang = 'tinh_rieng' AND lower(b.khoa) = lower(d.ktv_id)) ELSE 0 END AS rieng,
  ${NHANH_CA.map((k) => `COALESCE(${DK_CA[k]}, 0) AS viec_${k}`).join(", ")}`;
export const FROM_CO = "FROM danh_gia_ca d LEFT JOIN luong_ca l ON l.ky = d.ky AND l.id = d.id LEFT JOIN nhan_su n ON n.id = d.ktv_id";

export type BuocTon = { k: "nguoi" | "km" | "cong_ca" | "danh_sach" | "kpi" | "tien"; so: string; tt: "cho" | "thieu"; viec: string | null };
/** Buoc con ton cua 1 ca, theo thu tu lam. thieu = thieu so, chua tinh duoc · cho = da co so may, can nguoi xem */
export function buocTon(x: CoCa): BuocTon[] {
  const ra: BuocTon[] = [], them = (k: BuocTon["k"], so: string, tt: BuocTon["tt"], viec: string | null = null) => ra.push({ k, so, tt, viec });
  if (!x.ktv_id) them("nguoi", "1.2", "thieu"); else if (!x.co_nguoi) them("nguoi", "1.2", "thieu", "nguoi_la"); else if (x.chua_loai) them("nguoi", "1.2", "cho", "loai_nguoi");
  if (!x.trong_bang) return ra;
  if (x.thieu_km) them("km", "3.2", "thieu", "km"); else if (x.viec_km) them("km", "3.2", "cho", "km");
  const v = (["dieu_hoa", "nap_gas", "cong_ca", "doanh_thu"] as const).find((k) => x[`viec_${k}`]) ?? null;
  if (x.thieu_dv) them("cong_ca", "3.1", "thieu", v ?? "cong_ca"); else if (v) them("cong_ca", "3.1", "cho", v);
  if (x.hoi) them("danh_sach", "3.3", "cho", "danh_sach");
  if (x.thieu_kpi) them("kpi", "2.4", "thieu");
  if (!x.co_luong && !x.bi_loai && !x.rieng) them("tien", "2.5", "thieu");
  return ra;
}
/** chot = ky da khoa hoac nap tu file da chot: so khong con tam nua du con buoc chua lam */
export const ketLuan = (x: CoCa, chot: boolean, soTon: number): Exclude<KetLuan, "bo"> =>
  x.co_luong ? (soTon && !chot ? "tam" : "co") : !x.ktv_id || !x.co_loai ? "chua" : !x.trong_bang ? "khac" : x.bi_loai ? "trung" : x.rieng ? "rieng" : "chua";
export const tenBuoc = (so: string) => `${so} ${SO_BUOC.find((b) => b.k === so)?.l ?? ""}`.trim();

export interface CaBo { id: string; ly_do: "tien_do" | "hinh_thuc" | "khong_con"; gia_tri: string | null; hoan_thanh: string | null; luc: string }
export const LY_DO_BO: Record<CaBo["ly_do"], string> = { tien_do: "Chưa hoàn thành", hinh_thuc: "Không đi hiện trường", khong_con: "DVBH không còn trả về" };
export const giaiThichBo = (b: CaBo) => (b.ly_do === "tien_do" ? `Ca chưa hoàn thành lúc lấy dữ liệu${b.gia_tri ? `, DVBH ghi “${b.gia_tri}”` : ", DVBH để trống tiến độ"}. Hoàn thành ở tháng nào thì tính ở kỳ đó.`
  : b.ly_do === "hinh_thuc" ? `Hình thức bảo hành là “${b.gia_tri ?? ""}”, không đi hiện trường nên không tính lương và KPI.`
  : "Ca từng nằm trong kỳ, lần lấy dữ liệu sau DVBH không còn trả về trong tháng này. Có thể ca đã huỷ hoặc đổi ngày hoàn thành.");
export const caBoQua = (db: D1Database, ky: string, id: string) => db.prepare("SELECT id, ly_do, gia_tri, hoan_thanh, luc FROM ca_bo_qua WHERE ky = ? AND id = ?").bind(ky, id).first<CaBo>();

/** Ket luan cua ca ky, gon: rows = [ma ca, ket luan, "3.1,3.2"]. Khong co so tien, khong co thong tin khach */
export async function ketLuanKy(db: D1Database, ky: string) {
  const [cR, bR, kR] = await db.batch([
    db.prepare(`SELECT ${COT_CO} ${FROM_CO} WHERE d.ky = ?`).bind(ky),
    db.prepare("SELECT id, ly_do, gia_tri, hoan_thanh, luc FROM ca_bo_qua WHERE ky = ? ORDER BY hoan_thanh, id").bind(ky),
    db.prepare("SELECT 1 FROM ky_moc WHERE ky = ? AND moc = 'chi_khoa' AND xong_luc IS NOT NULL").bind(ky),
  ]);
  const khoa = kR.results.length > 0, dem = { co: 0, tam: 0, chua: 0, rieng: 0, trung: 0, khac: 0, bo: bR.results.length } as Record<KetLuan, number>;
  const rows = (cR.results as unknown as CoCa[]).map((x): [string, KetLuan, string] => { const t = buocTon(x), k = ketLuan(x, khoa || !!x.tep, t.length); dem[k]++; return [x.id, k, t.map((b) => b.so).join(",")]; });
  const so = [...new Set(rows.flatMap((x) => (x[2] ? x[2].split(",") : [])))];
  return { ky, rows, dem, nhan: Object.fromEntries(Object.entries(KET_LUAN).map(([k, v]) => [k, v.l])), buoc: Object.fromEntries(so.map((s) => [s, tenBuoc(s)])), nhan_bo: LY_DO_BO, bo: bR.results as unknown as CaBo[] };
}
