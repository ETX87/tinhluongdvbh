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
  phan_loai_cong_ca: string | null; nguon: string;
}
const gon = (s: string | null) => <span className="o-gon" title={s ?? ""}>{s ?? ""}</span>;

export default function CaKy() {
  const { ky } = useKy();
  const q = useQuery({ queryKey: ["ca", ky], queryFn: () => api.get<{ ca: Ca[] }>(`/ca?ky=${ky}`), enabled: !!ky });
  useThanhTren({ tieuDe: "Ca của kỳ", phu: ky ? kyNhan(ky) : undefined }, [ky]);
  const cot: CotBang<Ca>[] = [
    { k: "id", l: "Mã ca", t: "text", m: "title", r: (r) => <MaCa id={r.id} ky={r.ky} /> },
    { k: "ktv_id", l: "ID KTV", t: "text", m: "sub" },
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
  return (
    <div className="gd-p">
      <BangDemo id="ca-ky" cot={cot} dong={q.data?.ca ?? []} tieuDe="Ca" khoa={(r) => r.id} soDongTrang={[20, 50, 100, 200]} tenFile={`ca-ky-${ky}`}
        anMacDinh={["ktv", "huyen", "xa", "seri", "luu_y_lk", "mo_ta_loi", "tiep_nhan", "hen_xu_ly", "ly_do_qua_han", "dt_sp", "nguon", "kenh"]}
        chanCot={(rs) => ({ dt_sp: tien(rs.reduce((s, x) => s + x.dt_sp, 0)), dt_lk: tien(rs.reduce((s, x) => s + x.dt_lk, 0)), dt_dv: tien(rs.reduce((s, x) => s + x.dt_dv, 0)) })}
        trong={q.isLoading ? "Đang tải…" : "Kỳ này chưa có ca — vào Tiến độ kỳ › Lấy ca từ DVBH"} />
    </div>
  );
}
