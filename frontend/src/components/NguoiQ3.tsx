import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { api, loiVN } from "../api/client";
import { TamTruot } from "../gd/ThanhTren";
import { kyNhan, ngayDu, tien } from "../lib/ky";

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
const so = (n: number) => n.toLocaleString("vi-VN");

interface DongGT { l: string; phep: string | null; tien: number | null; ghi?: string | null }
interface BuocGT { k: string; l: string; ket: string; vi_sao: string; dong: DongGT[]; nguon: string }
interface DonGT { id_lada: string; ma_ca: string | null; tai_khoan: string; tinh: string; ngay_hen: string; tong: number; tong_lada: number; phep: DongGT[]; loai_vi: string | null }
interface GiaiThich { duyet: boolean; q3: number; khop: boolean; kiem: { l: string; a: number; b: number; khop: boolean }[]; buoc: BuocGT[]; don: DonGT[]; don_loai: DonGT[] }
interface GiaiThichKy { tong: number; so_don: number; dt: number; nguoi: { tai_khoan: string; ten: string | null; q3: number }[]; khong_tinh: { l: string; so_don: number; tien: number }[]; lech: string[] }

const Dong = ({ d }: { d: DongGT }) => <div className="gt-d"><div><b>{d.l}</b>{d.phep && <span className="phep">{d.phep}</span>}{d.ghi && <span className="ghi">{d.ghi}</span>}</div>{d.tien != null && <b className="tnum">{/[×−]/.test(d.phep ?? "") ? "= " : ""}{tien(d.tien)}</b>}</div>;
const Kiem = ({ khop, kiem }: { khop: boolean; kiem: GiaiThich["kiem"] }) => khop ? <p className="gt-kiem ok">✓ Đã đối chiếu {so(kiem.length)} phép cộng, các dòng cộng lại đúng bằng số đang hiện.</p>
  : <div className="gt-kiem sai"><b>Các dòng giải thích không cộng ra số đang hiện. Chưa nên dùng số này, báo Quản trị.</b>{kiem.filter((x) => !x.khop).map((x) => <div key={x.l}>{x.l}: {tien(x.a)} khác {tien(x.b)}</div>)}</div>;

function DonMo({ d }: { d: DonGT }) {
  const [mo, setMo] = useState(false);
  return <div className="gt-don"><button onClick={() => setMo(!mo)} aria-expanded={mo}><span><b>{d.ma_ca ?? d.id_lada}</b> <span className="muted">{ngayDu(d.ngay_hen)} · {d.tinh}</span></span><b className="tnum">{tien(d.tong)} {mo ? "▴" : "▾"}</b></button>
    {mo && <div className="trong">{d.loai_vi && <p className="so-duong">Không tính: {d.loai_vi}</p>}{d.tong !== d.tong_lada && <p className="muted">Lada ghi {tien(d.tong_lada)}, đã chọn dùng tiền ca DVBH.</p>}{d.phep.map((x, i) => <Dong key={i} d={x} />)}<p className="muted">Đơn Lada {d.id_lada} · {d.tai_khoan}</p></div>}</div>;
}
function DsDon({ ten, ds }: { ten: string; ds: DonGT[] }) {
  const [n, setN] = useState(0), sx = [...ds].sort((a, b) => b.tong - a.tong);
  if (!ds.length) return null;
  return <><button className="lnk" onClick={() => setN(n ? 0 : 30)}>{n ? "▴ Thu gọn" : "▾"} {ten} ({so(ds.length)})</button>{n > 0 && <div>{sx.slice(0, n).map((d) => <DonMo key={d.id_lada} d={d} />)}{ds.length > n && <button className="btn sm" style={{ marginTop: 8 }} onClick={() => setN(n + 100)}>Xem thêm {so(Math.min(100, ds.length - n))} đơn</button>}</div>}</>;
}

/** "Vi sao ra so nay" cua 1 nguoi: tung buoc, tung don. Loi giai thich do backend lib/giaiThichQ3.ts viet tu ket qua cua may tinh, FE chi hien. moc = mo san 1 buoc (bam tu o Bac, Thuong moc...) */
export function TamNguoiQ3({ x, ky, duyet, moc, onClose, onDon }: { x: NguoiQ3; ky: string; duyet?: boolean; moc?: string; onClose: () => void; onDon?: () => void }) {
  const nav = useNavigate(), q = useQuery({ queryKey: ["q3-don", "giai-thich", ky, x.tai_khoan, !!duyet], queryFn: () => api.get<GiaiThich>(`/q3-giai-thich?ky=${ky}&nguoi=${encodeURIComponent(x.tai_khoan)}${duyet ? "&ban=duyet" : ""}`) }), g = q.data;
  return (
    <TamTruot tieuDe={`${x.ten ?? x.ktv ?? x.tai_khoan} · Q3 ${duyet ? "đã duyệt" : "tạm"}`} onClose={onClose} nutOk={onDon ? `Xem ${so(x.so_don)} đơn` : undefined} onOk={onDon} rong={680}
      chan={<button className="btn" onClick={() => { onClose(); nav(`/tham-so/chinh-sach-q3?ky=${ky}`); }}>Chính sách Q3</button>}>
      <div className="gt">
        <p className="gt-so">{tien(x.q3)} đ</p>
        <p className="muted" style={{ margin: "0 0 10px" }}>{x.tai_khoan} · {kyNhan(ky)} · doanh thu {tien(x.dt)} đ</p>
        {!g ? <p className="muted">{q.isError ? loiVN(q.error) : "Đang tải…"}</p> : <>
          <Kiem khop={g.khop} kiem={g.kiem} />
          {g.buoc.map((b) => <section key={b.k} className={moc === b.k ? "moc" : ""} ref={moc === b.k ? (e) => { e?.scrollIntoView({ block: "nearest" }); } : undefined}>
            <h4><span>{b.k}</span>{b.l}<b>{b.ket}</b></h4><p>{b.vi_sao}</p>{b.dong.map((d, i) => <Dong key={i} d={d} />)}
            {b.k === "2" && <><DsDon ten="Từng đơn được tính" ds={g.don} /><DsDon ten="Đơn không tính" ds={g.don_loai} /></>}
            <p className="nguon">Nguồn: {b.nguon}</p></section>)}</>}
      </div>
    </TamTruot>
  );
}

/** Tong Q3 ca ky: cong tung nguoi + don khong tinh va ly do */
export function TamTongQ3({ ky, onClose, onNguoi }: { ky: string; onClose: () => void; onNguoi: (tk: string) => void }) {
  const q = useQuery({ queryKey: ["q3-don", "giai-thich", ky], queryFn: () => api.get<GiaiThichKy>(`/q3-giai-thich?ky=${ky}`) }), g = q.data, tong = g?.nguoi.reduce((s, x) => s + x.q3, 0) ?? 0;
  return <TamTruot tieuDe={`Q3 cả kỳ · ${kyNhan(ky)}`} onClose={onClose} rong={600}><div className="gt">{!g ? <p className="muted">{q.isError ? loiVN(q.error) : "Đang tải…"}</p> : <>
    <p className="gt-so">{tien(g.tong)} đ</p>
    {tong === g.tong && !g.lech.length ? <p className="gt-kiem ok">✓ Cộng {so(g.nguoi.length)} người đúng bằng tổng, phép tính của từng người đều khớp.</p> : <p className="gt-kiem sai"><b>Có số chưa khớp:</b> {g.lech.join(", ") || `cộng từng người ra ${tien(tong)}`}. Báo Quản trị.</p>}
    <section><h4><span>1</span>Đơn được tính<b>{so(g.so_don)} đơn</b></h4><p>Doanh thu {tien(g.dt)} đ. App chỉ kéo đơn Thành công, ngày hẹn trong kỳ, thuộc các tỉnh và nguồn đơn ghi ở Chính sách Q3.</p>
      {g.khong_tinh.map((x) => <Dong key={x.l} d={{ l: `Không tính: ${x.l}`, phep: `${so(x.so_don)} đơn, ${tien(x.tien)} đ`, tien: null }} />)}</section>
    <section><h4><span>2</span>Cộng từng người<b>{tien(g.tong)} đ</b></h4><p>Bấm một người để xem từng bước.</p>{g.nguoi.map((x) => <button key={x.tai_khoan} className="gt-ng" onClick={() => onNguoi(x.tai_khoan)}><span><b>{x.tai_khoan}</b> <span className="muted">{x.ten ?? ""}</span></span><b className="tnum">{tien(x.q3)} ›</b></button>)}{!g.nguoi.length && <p className="muted">Chưa ai đạt Q3.</p>}</section></>}</div></TamTruot>;
}
