import { TamTruot } from "../gd/ThanhTren";
import { tien } from "../lib/ky";

/** Kieu du lieu + tam "Vi sao ra so nay" cua 1 nguoi (khop backend lib/tinhQ3.ts) */
export type LoaiQ3 = "thuong" | "goi_thuong" | "goi_cao" | "mang";
export type TienLoai = Record<LoaiQ3, number>;
export interface GiaiDoan { tu: number; den: number | null; dt: number; nguong: number[]; bac: number; ho_tro: boolean; thu_viec?: boolean; con_thieu: number | null; dong: { loai: LoaiQ3; dt: number; ty_le: number; tien: number }[] }
export interface NguoiQ3 {
  tai_khoan: string; ten: string | null; ktv: string | null; vung: "bac" | "nam"; hang: string; che_do: string; gom: string[]; so_don: number; so_khong_ma: number; so_thieu_gia: number; dt: number; loai: TienLoai;
  giai_doan: GiaiDoan[]; thu_viec: { ty_le: number; tien: number } | null; moc: { tu: number; ty_le: number; tien: number } | null; moc_ke: { tu: number; con_thieu: number } | null; q3: number;
}
export const LOAI_Q3: [LoaiQ3, string][] = [["thuong", "Hàng thường"], ["mang", "Màng RO · Korihome"], ["goi_thuong", "Gói thường"], ["goi_cao", "Gói giá trị cao"]];
export const CHE_DO: Record<string, string> = { chinh_thuc: "Chính thức", thu_viec: "Thử việc", ho_tro: "Hỗ trợ mức tối thiểu", loai: "Không tính Q3" };
export const trangThaiQ3 = (r: NguoiQ3): [string, string] => (r.che_do === "loai" ? ["Không tính", ""] : r.q3 > 0 ? ["Đạt", "b-ok"] : ["Dưới ngưỡng", "b-warn"]);
const pt = (n: number) => `${(Math.round(n * 10000) / 100).toLocaleString("vi-VN")}%`;
const TEN = Object.fromEntries(LOAI_Q3) as Record<LoaiQ3, string>;
const O = { padding: "6px 4px", borderBottom: "1px solid #f0f0f3" } as const, P = { ...O, textAlign: "right", whiteSpace: "nowrap" } as const;

export function TamNguoiQ3({ x, onClose, onDon }: { x: NguoiQ3; onClose: () => void; onDon?: () => void }) {
  const tach = x.giai_doan.length > 1;
  return (
    <TamTruot tieuDe={`${x.ten ?? x.ktv ?? x.tai_khoan} · Q3 tạm`} onClose={onClose} nutOk={onDon ? `Xem ${x.so_don.toLocaleString("vi-VN")} đơn` : undefined} onOk={onDon} rong={600}>
      <p style={{ margin: "0 0 4px", fontSize: 24, fontWeight: 700 }}>{tien(x.q3)} đ</p>
      <p className="ghichu" style={{ marginTop: 0 }}>{x.tai_khoan} · {x.vung === "bac" ? "Miền Bắc" : "Miền Nam"} · {x.hang} · {CHE_DO[x.che_do] ?? x.che_do} · doanh thu {tien(x.dt)} đ
        {(x.gom.length > 1 || x.gom[0] !== x.tai_khoan) && <> · gộp từ {x.gom.join(", ")}</>}</p>
      {x.che_do === "loai" && <p>Tài khoản này nằm trong danh sách <b>Không tính Q3</b> (Tham số › Chính sách Q3 › Người xử lý riêng).</p>}
      {x.thu_viec && <p>Thử việc: phần chưa đạt ngưỡng tính {pt(x.thu_viec.ty_le)} doanh thu = <b>{tien(x.thu_viec.tien)}</b>. Đạt ngưỡng thì tính như chính thức.</p>}
      {x.giai_doan.map((g) => <div key={g.tu}>
        <h4 style={{ margin: "14px 0 2px", fontSize: 14 }}>{tach ? (g.den ? `Ngày ${g.tu}–${g.den}` : `Từ ngày ${g.tu}`) : "Cả tháng"} · {tien(g.dt)} đ · {g.bac ? `bậc ${g.bac}` : g.thu_viec ? "dưới ngưỡng, tính theo thử việc" : g.ho_tro ? "dưới ngưỡng, hỗ trợ theo bậc 1" : "dưới ngưỡng"}</h4>
        <p className="ghichu" style={{ margin: "0 0 4px" }}>Bậc 1 · 2 · 3 từ {g.nguong.map(tien).join(" · ")}{g.con_thieu != null && `. Còn thiếu ${tien(g.con_thieu)} để lên bậc ${g.bac + 1}`}</p>
        {g.dong.length > 0 && <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}><thead><tr className="ghichu"><td style={O}>Loại</td><td style={P}>Doanh thu</td><td style={P}>Tỷ lệ</td><td style={P}>Tiền</td></tr></thead>
          <tbody>{g.dong.map((l) => <tr key={l.loai}><td style={O}>{TEN[l.loai]}</td><td style={P}>{tien(l.dt)}</td><td style={P}>{l.ty_le ? pt(l.ty_le) : "—"}</td><td style={P}><b>{tien(l.tien)}</b></td></tr>)}</tbody></table>}
      </div>)}
      {x.giai_doan.length > 0 && <p style={{ margin: "14px 0 4px" }}><b>Thưởng mốc:</b> {x.moc ? <>đạt mốc {tien(x.moc.tu)}: {tien(x.dt)} × {pt(x.moc.ty_le)} = <b>{tien(x.moc.tien)}</b></> : "chưa đạt mốc nào"}{x.moc_ke && <span className="ghichu"> · còn thiếu {tien(x.moc_ke.con_thieu)} tới mốc {tien(x.moc_ke.tu)}</span>}</p>}
      <p className="ghichu">{x.so_don.toLocaleString("vi-VN")} đơn · {x.so_khong_ma.toLocaleString("vi-VN")} đơn không có mã ca{x.so_thieu_gia ? <> · <b className="so-duong">{x.so_thieu_gia} đơn có mã chưa có giá, đang tính như hàng thường / gói</b></> : ""}.</p>
    </TamTruot>
  );
}
