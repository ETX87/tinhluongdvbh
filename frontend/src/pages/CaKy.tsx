import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MaCa } from "../components/MaCa";
import { api } from "../api/client";
import { BangDemo, type CotBang } from "../gd/Bang";
import { useThanhTren } from "../gd/ThanhTren";
import { gioDu, kyNhan, tien, useKy } from "../lib/ky";

interface Ca {
  ky: string; id: string; ktv_id: string | null; ktv: string | null; kenh: string | null; bo_phan: string | null; tinh: string | null; huyen: string | null; xa: string | null;
  hang: string | null; san_pham: string | null; seri: string | null; nhom_yeu_cau: string | null; loai_yeu_cau: string | null; mo_ta_loi: string | null;
  luu_y_lk: string | null; cach_xu_ly: string | null; tien_do: string | null; hinh_thuc_bh: string | null; tiep_nhan: string | null; hen_xu_ly: string | null;
  hoan_thanh: string | null; ly_do_qua_han: string | null; ngay_sx: string | null; ngay_mua: string | null; dt_sp: number; dt_lk: number; dt_dv: number;
  phan_loai_cong_ca: string | null; nguon: string; kl?: KetLuan; ton?: string;
}
type KetLuan = "co" | "tam" | "chua" | "rieng" | "trung" | "khac" | "bo";
interface CaBo { id: string; ly_do: string; gia_tri: string | null; hoan_thanh: string | null; luc: string }
interface KlKy { rows: [string, KetLuan, string][]; dem: Record<KetLuan, number>; nhan: Record<KetLuan, string>; buoc: Record<string, string>; nhan_bo: Record<string, string>; bo: CaBo[] }
const MAU: Record<KetLuan, string> = { co: "b-ok", tam: "b-warn", chua: "b-err", rieng: "", trung: "", khac: "", bo: "" };
const so = (n: number) => n.toLocaleString("vi-VN");
const gon = (s: string | null) => <span className="o-gon" title={s ?? ""}>{s ?? ""}</span>;

export default function CaKy() {
  const { ky } = useKy();
  const q = useQuery({ queryKey: ["ca", ky], queryFn: () => api.get<{ ca: Ca[] }>(`/ca?ky=${ky}`), enabled: !!ky });
  // ket luan tung ca (backend lib/ketLuanCa.ts, cung nguon voi trang ca): tai rieng de bang hien truoc
  const kq = useQuery({ queryKey: ["ca-ket-luan", ky], queryFn: () => api.get<KlKy>(`/ca-ket-luan?ky=${ky}`), enabled: !!ky }), K = kq.data;
  const [tab, setTab] = useState("trong");
  useThanhTren({ tieuDe: "Ca của kỳ", phu: ky ? kyNhan(ky) : undefined, tab, onTab: setTab, tabs: [{ k: "trong", l: "Trong kỳ", c: q.data ? so(q.data.ca.length) : null }, { k: "bo", l: "Không vào kỳ", c: K ? so(K.bo.length) : null }] }, [ky, tab, q.data, K]);
  const dong = useMemo(() => { const m = new Map(K?.rows.map((r) => [r[0], r])); return (q.data?.ca ?? []).map((c) => { const r = m.get(c.id); return r ? { ...c, kl: r[1], ton: r[2] } : c; }); }, [q.data, K]);
  const cho = kq.isError ? "chưa tải được" : "đang tải…", tenTon = (r: Ca) => !r.kl ? [cho] : r.ton ? r.ton.split(",").map((s) => K!.buoc[s] ?? s) : [r.kl === "co" || r.kl === "tam" ? "Đủ mọi bước" : "Không áp dụng"];
  const cot: CotBang<Ca>[] = [
    { k: "id", l: "Mã ca", t: "text", m: "title", r: (r) => <MaCa id={r.id} ky={r.ky} /> },
    { k: "ktv_id", l: "ID KTV", t: "text", m: "sub" },
    { k: "kl", l: "Được tính lương?", t: "set", m: "badge", v: (r) => (r.kl ? K!.nhan[r.kl] : cho), r: (r) => (r.kl ? <span className={`badge ${MAU[r.kl]}`}>{K!.nhan[r.kl]}</span> : <span className="muted">{cho}</span>) },
    { k: "ton", l: "Bước còn tồn", t: "set", m: "meta", v: tenTon, r: (r) => (r.ton ? tenTon(r).map((x) => <div key={x} style={{ whiteSpace: "nowrap" }}>{x}</div>) : <span className="muted">{tenTon(r)[0]}</span>) },
    { k: "ktv", l: "KTV / CTV / Trạm", t: "text", r: (r) => gon(r.ktv) },
    { k: "kenh", l: "Kênh tiếp nhận", t: "set", v: (r) => r.kenh ?? "" },
    { k: "tinh", l: "Tỉnh", t: "set", v: (r) => r.tinh ?? "" },
    { k: "huyen", l: "Quận / Huyện", t: "text" },
    { k: "xa", l: "Phường / Xã", t: "text" },
    { k: "hang", l: "Hãng", t: "set", v: (r) => r.hang ?? "" },
    { k: "san_pham", l: "Sản phẩm", t: "text", r: (r) => gon(r.san_pham) },
    { k: "seri", l: "Seri", t: "text" },
    { k: "nhom_yeu_cau", l: "Nhóm yêu cầu", t: "set", v: (r) => r.nhom_yeu_cau ?? "" },
    { k: "loai_yeu_cau", l: "Loại yêu cầu", t: "set", v: (r) => r.loai_yeu_cau ?? "" },
    { k: "hinh_thuc_bh", l: "Hình thức BH", t: "set", v: (r) => r.hinh_thuc_bh ?? "" },
    { k: "cach_xu_ly", l: "Cách xử lý", t: "text", r: (r) => gon(r.cach_xu_ly) },
    { k: "mo_ta_loi", l: "Mô tả lỗi", t: "text", r: (r) => gon(r.mo_ta_loi) },
    { k: "luu_y_lk", l: "Lưu ý lỗi LK", t: "text", r: (r) => gon(r.luu_y_lk) },
    { k: "phan_loai_cong_ca", l: "Phân loại công ca (file tay)", t: "set", m: "badge", v: (r) => r.phan_loai_cong_ca ?? "" },
    { k: "tiep_nhan", l: "Tiếp nhận", t: "date", v: (r) => r.tiep_nhan?.slice(0, 10) ?? "", r: (r) => gioDu(r.tiep_nhan) },
    { k: "hen_xu_ly", l: "Hẹn xử lý", t: "date", v: (r) => r.hen_xu_ly?.slice(0, 10) ?? "", r: (r) => gioDu(r.hen_xu_ly) },
    { k: "hoan_thanh", l: "Hoàn thành", t: "date", m: "meta", v: (r) => r.hoan_thanh?.slice(0, 10) ?? "", r: (r) => gioDu(r.hoan_thanh) },
    { k: "ly_do_qua_han", l: "Lý do quá hạn", t: "set", v: (r) => r.ly_do_qua_han ?? "" },
    { k: "dt_sp", l: "DT sản phẩm", t: "num", al: "r", r: (r) => tien(r.dt_sp) },
    { k: "dt_lk", l: "DT linh kiện", t: "num", al: "r", r: (r) => tien(r.dt_lk) },
    { k: "dt_dv", l: "DT dịch vụ", t: "num", al: "r", m: "amt", r: (r) => tien(r.dt_dv) },
    { k: "nguon", l: "Nguồn", t: "set", v: (r) => (r.nguon === "excel" ? "Excel" : "DVBH") },
  ];
  if (tab === "bo") return (
    <div className="gd-p">
      <p className="ghichu" style={{ margin: "0 2px 8px" }}>Ca có ở DVBH trong tháng nhưng máy không đưa vào kỳ lương. Mỗi lần lấy dữ liệu máy xét lại; ca hoàn thành rồi thì tự vào kỳ.</p>
      <BangDemo<CaBo> key="bo" id="ca-bo" dong={K?.bo ?? []} tieuDe="Ca không vào kỳ" khoa={(r) => r.id} soDongTrang={[20, 50, 100, 200]} tenFile={`ca-khong-vao-ky-${ky}`} trong={kq.isLoading ? "Đang tải…" : kq.isError ? "Chưa tải được, bấm ↻ để thử lại" : "Chưa có ca nào được ghi. App bắt đầu ghi từ lần lấy ca kế tiếp"}
        cot={[
          { k: "id", l: "Mã ca", t: "text", m: "title", r: (r) => <MaCa id={r.id} ky={ky} /> },
          { k: "ly_do", l: "Vì sao", t: "set", m: "badge", v: (r) => K!.nhan_bo[r.ly_do] ?? r.ly_do, r: (r) => <span className="badge">{K!.nhan_bo[r.ly_do] ?? r.ly_do}</span> },
          { k: "gia_tri", l: "DVBH đang ghi", t: "set", m: "sub", v: (r) => r.gia_tri ?? "" },
          { k: "hoan_thanh", l: "Ngày ở DVBH", t: "date", m: "meta", v: (r) => r.hoan_thanh?.slice(0, 10) ?? "", r: (r) => gioDu(r.hoan_thanh) },
          { k: "luc", l: "Bỏ từ lần lấy", t: "date", m: "meta", v: (r) => r.luc.slice(0, 10), r: (r) => gioDu(r.luc) },
        ]} />
    </div>
  );
  const D = K?.dem, tong = D ? D.co + D.tam + D.chua + D.rieng + D.trung + D.khac : 0;
  return (
    <div className="gd-p">
      {D && tong > 0 && <p className="ghichu" style={{ margin: "0 2px 8px" }}><b>{so(D.co + D.tam)} ca có tiền</b> ({so(D.co)} đủ mọi bước, {so(D.tam)} còn tạm) · {so(D.chua)} chưa tính được · {so(D.rieng)} tính riêng · {so(D.trung)} ca trùng · {so(D.khac)} không thuộc bảng CTV / Trạm. Cộng {so(tong)} ca.</p>}
      <BangDemo key="trong" id="ca-ky" cot={cot} dong={dong} tieuDe="Ca" khoa={(r) => r.id} soDongTrang={[20, 50, 100, 200]} tenFile={`ca-ky-${ky}`}
        anMacDinh={["ktv", "huyen", "xa", "seri", "luu_y_lk", "mo_ta_loi", "tiep_nhan", "hen_xu_ly", "ly_do_qua_han", "dt_sp", "nguon", "kenh"]}
        chanCot={(rs) => ({ dt_sp: tien(rs.reduce((s, x) => s + x.dt_sp, 0)), dt_lk: tien(rs.reduce((s, x) => s + x.dt_lk, 0)), dt_dv: tien(rs.reduce((s, x) => s + x.dt_dv, 0)) })}
        trong={q.isLoading ? "Đang tải…" : "Kỳ này chưa có ca — vào Tiến độ kỳ › Lấy ca từ DVBH"} />
    </div>
  );
}
