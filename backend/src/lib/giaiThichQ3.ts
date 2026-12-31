/**
 * GIAI THICH Q3 (TDH-072): dien ket qua cua may tinh Q3 thanh tung buoc doc duoc. KHONG tinh tien lan hai: moi so lay tu KqNguoi / tachDon (lib/tinhQ3.ts),
 * phan nay chi viet phep tinh ra chu va DOI CHIEU cac tong (kiem). Tong khong khop -> giao dien bao do, khong giau. Ham thuan, khong doc DB.
 */
import { LOAI_DT, type ChinhSachQ3, type LoaiDT, type NguoiQ3 } from "./chinhSachQ3";
import type { CotGiaQ3 } from "./giaQ3";
import type { Co } from "./coQ3";
import type { BuocTach, KqNguoi, TienLoai } from "./tinhQ3";

export interface DongGT { l: string; phep: string | null; tien: number | null; ghi?: string | null }
export interface BuocGT { k: string; l: string; ket: string; vi_sao: string; dong: DongGT[]; nguon: string }
export interface DonGT { id_lada: string; ma_ca: string | null; tai_khoan: string; tinh: string; ngay_hen: string; tong: number; tong_lada: number; loai: TienLoai | null; phep: DongGT[]; loai_vi: string | null }
export interface KiemGT { l: string; a: number; b: number; khop: boolean }
export interface GiaiThichQ3 { tai_khoan: string; q3: number; khop: boolean; kiem: KiemGT[]; buoc: BuocGT[]; don: DonGT[]; don_loai: DonGT[] }
type NguoiKhai = NguoiQ3 & { sua_boi?: string | null; sua_luc?: string | null };
export interface CanCu {
  cs: { ky: string; du_lieu: ChinhSachQ3; nguoi: NguoiKhai[]; tao_boi: string; tao_luc: string; sua_boi: string | null; sua_luc: string | null } | null;
  gia: { ky: string; cot_gia: CotGiaQ3; nguon: string | null; tao_boi: string; tao_luc: string } | null; keo_luc: string | null; co: Co[]; ten: (email: string) => string;
}
export const TEN_LOAI: Record<LoaiDT, string> = { thuong: "Hàng thường", mang: "Màng RO, Korihome", goi_thuong: "Gói thường", goi_cao: "Gói giá trị cao" };
export const TEN_CHE_DO: Record<string, string> = { chinh_thuc: "Chính thức", thu_viec: "Thử việc", ho_tro: "Hỗ trợ mức tối thiểu", loai: "Không tính Q3" };
export const VI_LOAI: Record<string, string> = { mat: "Lần kéo cuối không còn đơn này trên Lada", tinh: "Tỉnh không áp Q3", nguon: "Nguồn đơn không thuộc chính sách", bo: "Đã chọn bỏ ở tab Cờ vì không có mã ca", tk_loai: "Tài khoản thuộc diện không tính Q3" };
const so = (n: number) => (Math.round(n * 100) / 100).toLocaleString("vi-VN"), pt = (n: number) => `${(Math.round(n * 10000) / 100).toLocaleString("vi-VN")}%`;
const luc = (s: string | null | undefined) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}${s.length > 10 ? ` ${s.slice(11, 16)}` : ""}` : "");
const kyN = (k: string) => `${k.slice(4)}/${k.slice(0, 4)}`, cong = (l: number[]) => l.reduce((s, x) => s + x, 0);

/** Phep tach tien 1 don (tu tachDon, khong tinh lai) */
export function phepDon(b: BuocTach, tong: number, loai: TienLoai): DongGT[] {
  const ra: DongGT[] = b.mon.map((m) => ({ l: `${m.loai === "korihome" ? "Korihome" : "Màng RO"}: ${m.ten}`, phep: m.gia == null ? "chưa có giá, để ở phần còn lại" : `${so(m.gia)} × ${so(m.sl)}`, tien: m.gia == null ? null : m.tien }));
  if (b.mang_goc > loai.mang) ra.push({ l: "Chặn ở tổng đơn", phep: `giá cộng lại ${so(b.mang_goc)} lớn hơn tổng đơn`, tien: loai.mang });
  ra.push({ l: `Còn lại: ${TEN_LOAI[b.con_la].toLowerCase()}`, phep: loai.mang ? `${so(Math.max(0, tong))} − ${so(loai.mang)}` : "cả đơn", tien: b.con,
    ghi: b.goi.length ? `Đơn có ${b.goi[0]}. ${b.con_la === "goi_cao" ? "Từ" : "Dưới"} ${so(b.goi_cao_tu)} nên là ${TEN_LOAI[b.con_la].toLowerCase()}` : "Đơn không có gói dịch vụ" });
  return ra;
}

export function giaiThichQ3(x: KqNguoi, don: DonGT[], donLoai: DonGT[], c: CanCu, chup: { gui_boi: string; gui_luc: string; xu_boi: string | null; xu_luc: string | null } | null = null): GiaiThichQ3 {
  // ban da duyet: so, ty le, nguong deu la cua luc gui duyet -> KHONG dan chinh sach / bang gia dang luu (co the da doi)
  const banChup = !!chup, nChup = chup ? `Bản lưu lúc duyệt: ${c.ten(chup.gui_boi)} gửi ${luc(chup.gui_luc)}${chup.xu_boi ? `, ${c.ten(chup.xu_boi)} duyệt ${luc(chup.xu_luc)}` : ""}` : "";
  const B: BuocGT[] = [], K: KiemGT[] = [], kiem = (l: string, a: number, b: number) => K.push({ l, a, b, khop: Math.abs(a - b) < 0.5 });
  const khai = new Map((c.cs?.nguoi ?? []).map((r) => [r.tai_khoan.toLowerCase(), r])), ai = (r: NguoiKhai | undefined) => (r ? [r.ghi_chu, r.sua_boi ? `${c.ten(r.sua_boi)} khai ${luc(r.sua_luc)}` : ""].filter(Boolean).join(" · ") || "khai ở Người xử lý riêng" : null);
  const nCS = chup ? nChup : c.cs ? `Chính sách Q3 kỳ ${kyN(c.cs.ky)}, ${c.cs.sua_luc ? `${c.ten(c.cs.sua_boi ?? "")} sửa ${luc(c.cs.sua_luc)}` : `${c.ten(c.cs.tao_boi)} tạo ${luc(c.cs.tao_luc)}`}` : "Chính sách Q3", nLada = chup ? nChup : `Đơn Lada${c.keo_luc ? `, kéo ${luc(c.keo_luc)}` : ""}`;
  const nGia = chup ? "" : c.gia ? `Bảng giá Q3 kỳ ${kyN(c.gia.ky)}, cột ${c.gia.cot_gia === "dong_hanh" ? "giá Đồng Hành" : "giá niêm yết"}${c.gia.nguon ? `, từ ${c.gia.nguon}` : ""}, ${c.ten(c.gia.tao_boi)} nhập ${luc(c.gia.tao_luc)}` : "Bảng giá Q3";
  const r = khai.get(x.tai_khoan), gd = x.giai_doan, tenGd = (g: { tu: number; den: number | null }) => (gd.length < 2 ? "Cả tháng" : g.den ? `Ngày ${g.tu} đến ${g.den}` : `Từ ngày ${g.tu}`);

  // 1 nguoi nhan
  const tk = x.tk ?? x.gom.map((u) => ({ tai_khoan: u, so_don: 0, dt: 0 })), gop = tk.some((t) => t.tai_khoan !== x.tai_khoan);
  B.push({ k: "1", l: "Người nhận Q3", ket: `${x.hang} · ${TEN_CHE_DO[x.che_do] ?? x.che_do}`, nguon: chup ? nChup : `${nLada}. ${nCS}`,
    vi_sao: `${gop ? (tk.length > 1 ? `Gộp ${tk.length} tài khoản Lada về ${x.tai_khoan}.` : `Đơn đứng tên ${tk[0].tai_khoan} trên Lada, tính cho ${x.tai_khoan}.`) : "Tính cho chính tài khoản trên đơn."} ${chup ? "Hạng và chế độ giữ theo lúc gửi duyệt." : r ? `Hạng và chế độ: ${ai(r)}.` : "Không khai riêng nên lấy mặc định: hạng LV1, chính thức."}`,
    dong: tk.map((t) => ({ l: t.tai_khoan, phep: x.tk ? `${so(t.so_don)} đơn` : null, tien: x.tk ? t.dt : null, ghi: t.tai_khoan !== x.tai_khoan ? `Chuyển về ${x.tai_khoan}. ${chup ? "" : ai(khai.get(t.tai_khoan)) ?? ""}` : null })) });
  if (x.tk) kiem("Cộng các tài khoản = doanh thu", cong(tk.map((t) => t.dt)), x.dt);

  // 2 doanh thu tach theo nhom hang
  const loaiVi = new Map<string, DonGT[]>(); for (const d of donLoai) (loaiVi.get(d.loai_vi!) ?? loaiVi.set(d.loai_vi!, []).get(d.loai_vi!)!).push(d);
  B.push({ k: "2", l: "Doanh thu theo nhóm hàng", ket: `${so(x.dt)} đ`, nguon: chup ? nChup : `${nLada}. ${nGia}`,
    vi_sao: `${so(x.so_don)} đơn Thành công có ngày hẹn trong kỳ. Màng RO, Korihome = giá × số lượng; phần còn lại là tiền gói nếu đơn có gói dịch vụ, không thì là hàng thường.${x.so_thieu_gia ? ` ${so(x.so_thieu_gia)} đơn có mã chưa có giá.` : ""}${donLoai.length ? ` Không tính ${so(donLoai.length)} đơn, xem lý do bên dưới.` : ""}`,
    dong: [...LOAI_DT.filter((l) => x.loai[l]).map((l): DongGT => ({ l: TEN_LOAI[l], phep: don.length && !banChup ? `${so(don.filter((d) => d.loai?.[l]).length)} đơn` : null, tien: x.loai[l] })), { l: "Cộng", phep: null, tien: x.dt },
      ...[...loaiVi].map(([v, l]): DongGT => ({ l: `Không tính: ${v}`, phep: `${so(l.length)} đơn, ${so(cong(l.map((d) => d.tong)))} đ`, tien: null }))] });
  kiem("Cộng các nhóm hàng = doanh thu", cong(LOAI_DT.map((l) => x.loai[l])), x.dt);
  if (!banChup) { kiem("Cộng tiền các đơn = doanh thu", cong(don.map((d) => (d.loai ? cong(LOAI_DT.map((l) => d.loai![l])) : 0))), x.dt); for (const l of LOAI_DT) if (x.loai[l]) kiem(`Cộng đơn nhóm ${TEN_LOAI[l]}`, cong(don.map((d) => d.loai?.[l] ?? 0)), x.loai[l]); }
  else kiem("Cộng tiền các đơn lúc gửi duyệt = doanh thu", cong(don.map((d) => Math.max(0, d.tong))), x.dt);

  if (x.che_do === "loai") B.push({ k: "3", l: "Không tính Q3", ket: "0 đ", nguon: nCS, vi_sao: `Tài khoản nằm trong danh sách Không tính Q3. ${ai(r) ?? ""}`, dong: [] });
  else {
    // 3 vung + bac
    const v = x.don_vung;
    B.push({ k: "3", l: "Vùng và bậc", ket: gd.map((g) => (g.bac ? `Bậc ${g.bac}` : g.thu_viec ? "Dưới ngưỡng, thử việc" : g.ho_tro ? "Dưới ngưỡng, hỗ trợ" : "Dưới ngưỡng")).join(" · "), nguon: nCS,
      vi_sao: `Dùng ngưỡng ${x.vung === "bac" ? "miền Bắc" : "miền Nam"}${v ? ` vì có ${so(v.bac)} đơn miền Bắc, ${so(v.nam)} đơn miền Nam` : ""}.${gd.length > 1 ? ` Vùng này xét bậc riêng 2 giai đoạn, tách từ ngày ${gd[1].tu}.` : ""}`,
      dong: gd.map((g) => ({ l: tenGd(g), phep: `ngưỡng ${g.nguong.map(so).join(" / ")}`, tien: g.dt,
        ghi: `${g.bac ? `Đạt bậc ${g.bac} vì từ ${so(g.nguong[g.bac - 1])}${g.bac < 3 ? ` và dưới ${so(g.nguong[g.bac])}` : " trở lên"}` : `Chưa tới ${so(g.nguong[0])} nên chưa có bậc${g.ho_tro ? ", được hỗ trợ tính như bậc 1" : g.thu_viec ? ", tính theo tỷ lệ thử việc" : ""}`}${g.con_thieu != null ? `. Còn thiếu ${so(g.con_thieu)} để lên bậc ${g.bac + 1}` : ""}` })) });
    kiem("Cộng các giai đoạn = doanh thu", cong(gd.map((g) => g.dt)), x.dt);
    // 4 tien theo bac
    const dg = gd.flatMap((g) => g.dong.map((d) => ({ g, d }))), tienBac = cong(dg.map((z) => z.d.tien));
    B.push({ k: "4", l: "Tiền theo bậc", ket: `${so(tienBac)} đ`, nguon: nCS, vi_sao: dg.some((z) => z.d.ty_le) ? "Tỷ lệ của bậc áp cho toàn bộ doanh thu của nhóm hàng, không chia từng phần. Từng dòng làm tròn đến đồng." : "Chưa đạt bậc nào nên không có tiền theo bậc.",
      dong: dg.map(({ g, d }) => ({ l: `${gd.length > 1 ? `${tenGd(g)} · ` : ""}${TEN_LOAI[d.loai]}`, phep: d.ty_le ? `${so(d.dt)} × ${pt(d.ty_le)}${d.he_so != null && d.he_so !== 1 ? ` × hệ số ${so(d.he_so)}` : ""}` : `${so(d.dt)} × 0%`, tien: d.tien, ghi: g.thu_viec ? "tỷ lệ thử việc" : g.ho_tro ? "tỷ lệ bậc 1, hỗ trợ" : g.bac ? `tỷ lệ bậc ${g.bac}` : null })) });
    for (const { g, d } of dg) if (Math.round(d.dt * d.ty_le * (d.he_so ?? 1)) !== d.tien) kiem(`${tenGd(g)}, ${TEN_LOAI[d.loai]}: phép nhân`, Math.round(d.dt * d.ty_le * (d.he_so ?? 1)), d.tien);
    // 5 thuong moc
    B.push({ k: "5", l: "Thưởng mốc", ket: x.moc ? `${so(x.moc.tien)} đ` : "Chưa đạt", nguon: nCS,
      vi_sao: `Xét trên doanh thu cả tháng.${x.moc ? ` ${so(x.dt)} đã qua mốc ${so(x.moc.tu)}${x.moc.lv2 ? `, dùng tỷ lệ của hạng ${x.hang}` : ""}.` : ""}${x.moc_ke ? ` Còn thiếu ${so(x.moc_ke.con_thieu)} tới mốc ${so(x.moc_ke.tu)}.` : x.moc ? " Đây là mốc cao nhất." : ""}`,
      dong: x.moc ? [{ l: `Mốc từ ${so(x.moc.tu)}`, phep: `${so(x.dt)} × ${pt(x.moc.ty_le)}`, tien: x.moc.tien }] : [] });
    if (x.moc && Math.round(x.dt * x.moc.ty_le) !== x.moc.tien) kiem("Thưởng mốc: phép nhân", Math.round(x.dt * x.moc.ty_le), x.moc.tien);
    B.push({ k: "6", l: "Q3 của người này", ket: `${so(x.q3)} đ`, nguon: "Bước 4 và 5", vi_sao: banChup ? "Số đã duyệt, giữ nguyên lúc duyệt." : "Số tạm, chỉ vào bảng lương sau khi duyệt.", dong: [{ l: "Tiền theo bậc", phep: "bước 4", tien: tienBac }, { l: "Thưởng mốc", phep: "bước 5", tien: x.moc?.tien ?? 0 }, { l: "Cộng", phep: null, tien: x.q3 }] });
    kiem("Tiền theo bậc + thưởng mốc = Q3", tienBac + (x.moc?.tien ?? 0), x.q3);
  }
  // 7 co
  const co = c.co.filter((z) => z.nguoi.includes(x.tai_khoan)), mo = co.filter((z) => z.chan && !z.xu_ly);
  if (co.length) B.push({ k: "7", l: "Cờ cảnh báo", ket: mo.length ? `${so(mo.length)} cờ chặn duyệt` : "Không còn cờ chặn", nguon: "Máy so đơn Lada với ca DVBH, bảng giá và danh sách nhân sự", vi_sao: mo.length ? "Phải xử lý ở tab Cờ trước khi gửi duyệt." : "Cờ đã xử lý hoặc không chặn duyệt.",
    dong: co.map((z) => ({ l: z.noi_dung, phep: z.khoa === x.tai_khoan ? null : z.khoa, tien: null, ghi: z.xu_ly ? `Đã xử lý: ${z.xu_ly.ly_do} · ${c.ten(z.xu_ly.boi)} ${luc(z.xu_ly.luc)}` : z.chan ? "Chặn duyệt" : "Không chặn" })) });
  return { tai_khoan: x.tai_khoan, q3: x.q3, khop: K.every((z) => z.khop), kiem: K, buoc: B, don, don_loai: donLoai };
}
