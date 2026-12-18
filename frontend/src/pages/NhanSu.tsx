import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import { BangDemo, type CotBang } from "../gd/Bang";
import { useThanhTren } from "../gd/ThanhTren";
import { ngayDu } from "../lib/ky";

interface Ns { id: string; ten: string | null; loai: string | null; mien: string | null; tinh: string | null; email: string | null; tinh_trang: string | null;
  ma_ns: string | null; ma_nv: string | null; ma_hd: string | null; truong_nhom: string | null; huyen_nha: string | null; xa_nha: string | null; dia_chi_nha: string | null;
  ngay_bat_dau: string | null; ngay_nghi: string | null; thue_suat: number | null; nguon: string | null }

export default function NhanSu() {
  const q = useQuery({ queryKey: ["nhan-su"], queryFn: () => api.get<{ rows: Ns[] }>("/nhan-su") });
  useThanhTren({ tieuDe: "KTV / CTV / Trạm" }, []);
  const cot: CotBang<Ns>[] = [
    { k: "id", l: "ID (user DVBH)", t: "text", m: "title" },
    { k: "ten", l: "Tên", t: "text", m: "sub" },
    { k: "loai", l: "Loại", t: "set", m: "badge", v: (r) => r.loai ?? "" },
    { k: "mien", l: "Miền", t: "set", v: (r) => r.mien ?? "" },
    { k: "tinh", l: "Tỉnh", t: "set", v: (r) => r.tinh ?? "" },
    { k: "tinh_trang", l: "Tình trạng", t: "set", m: "meta", v: (r) => r.tinh_trang ?? "" },
    { k: "truong_nhom", l: "Trưởng nhóm", t: "set", v: (r) => r.truong_nhom ?? "" },
    { k: "ma_nv", l: "Mã nhân viên", t: "text" },
    { k: "ma_ns", l: "Mã NS", t: "text" },
    { k: "ma_hd", l: "Mã hợp đồng", t: "text" },
    { k: "email", l: "Email", t: "text" },
    { k: "huyen_nha", l: "Huyện nhà", t: "text" },
    { k: "xa_nha", l: "Xã nhà", t: "text" },
    { k: "dia_chi_nha", l: "Địa chỉ nhà (đo km)", t: "text", r: (r) => <span className="o-gon" title={r.dia_chi_nha ?? ""}>{r.dia_chi_nha ?? ""}</span> },
    { k: "thue_suat", l: "Thuế suất (Trạm)", t: "num", al: "r", r: (r) => (r.thue_suat == null ? "" : `${Math.round(r.thue_suat * 1000) / 10}%`) },
    { k: "ngay_bat_dau", l: "Bắt đầu hợp tác", t: "date", r: (r) => ngayDu(r.ngay_bat_dau) },
    { k: "ngay_nghi", l: "Ngày nghỉ", t: "date", r: (r) => ngayDu(r.ngay_nghi) },
  ];
  return (
    <div className="gd-p">
      <BangDemo id="nhan-su" cot={cot} dong={q.data?.rows ?? []} tieuDe="Nhân sự" khoa={(r) => r.id} soDongTrang={[20, 50, 100, 500]} tenFile="nhan-su"
        anMacDinh={["ma_ns", "ma_hd", "email", "huyen_nha", "xa_nha", "ngay_bat_dau", "ngay_nghi"]}
        trong={q.isLoading ? "Đang tải…" : "Chưa có danh bạ — chạy scripts/nap_t10.py"} />
    </div>
  );
}
