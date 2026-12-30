import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, loiVN } from "../api/client";
import { BangDemo } from "../gd/Bang";
import { Kpi } from "../gd/Khoi";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { VaiTroToi, useQuyen } from "../lib/quyen";
import { gioDu, kyNhan, ngayDu, tien, useKy } from "../lib/ky";

interface Ph { id: number; ky: string; ktv_id: string; ten: string | null; loai_nguoi: string | null; email: string | null; giai_doan: string; loai: string; noi_dung: string | null;
  ca_ids: string[]; so_hd: string | null; ngay_hd: string | null; so_tien: number | null; trang_thai: string; tra_loi: string | null; xu_ly_boi: string | null; xu_ly_luc: string | null; tao_luc: string }
interface Dl { rows: Ph[]; han_tam_tinh: string; han_phieu: string }
const LOAI: Record<string, string> = { dong_y: "Đồng ý", khieu_nai: "Khiếu nại", hoa_don: "Hoá đơn", giai_trinh: "Giải trình" };
const TT: Record<string, [string, string]> = { moi: ["Mới", "b-warn"], dang_xu_ly: ["Đang xử lý", "b-warn"], chap_nhan: ["Chấp nhận", "b-ok"], tu_choi: ["Từ chối", "b-err"], xong: ["Xong", "b-ok"] };
const quaNgay = (luc: string) => (Date.now() - Date.parse(luc.replace(" ", "T") + "+07:00")) / 86_400_000;

/** Phan hoi CTV / Tram tu cong (M4): Lam luong nhan xu ly / chap nhan / tu choi kem tra loi (hien lai tren cong). */
export default function PhanHoi() {
  const { ky } = useKy();
  const { phanHoi } = useQuyen();
  const qc = useQueryClient();
  const toast = useToast();
  const [chon, setChon] = useState<Set<string | number>>(new Set());
  const [tam, setTam] = useState<null | "chap_nhan" | "tu_choi" | "dang_xu_ly" | "xong">(null);
  const q = useQuery({ queryKey: ["phan-hoi", ky], queryFn: () => api.get<Dl>(`/phan-hoi?ky=${ky}`), enabled: !!ky });
  const d = q.data, rows = d?.rows ?? [];
  useThanhTren({ tieuDe: "Phản hồi CTV / Trạm", phu: ky ? kyNhan(ky) : undefined }, [ky]);
  const can = rows.filter((r) => ["moi", "dang_xu_ly"].includes(r.trang_thai) && r.loai !== "dong_y");
  const tre = can.filter((r) => quaNgay(r.tao_luc) > 2);
  const ids = [...chon].map(Number);
  const moLink = async (ktv: string) => {
    try { const k = await api.get<{ link: string }>(`/phan-hoi/link?ky=${ky}&ktv=${encodeURIComponent(ktv)}`); await navigator.clipboard?.writeText(k.link).catch(() => {}); window.open(k.link, "_blank", "noopener"); toast("Đã mở cổng của người này (link đã chép)"); }
    catch (e) { toast(loiVN(e)); }
  };
  return (
    <div className="gd-p">
      <div className="g5" style={{ marginBottom: 10 }}>
        <Kpi l="Cần xử lý" v={String(can.length)} s="khiếu nại / hoá đơn chưa xong" cls={can.length ? "cam" : ""} />
        <Kpi l="Quá 2 ngày chưa xử lý" v={String(tre.length)} s="cần trả lời ngay" cls={tre.length ? "red" : ""} />
        <Kpi l="Đã đồng ý" v={String(new Set(rows.filter((r) => r.loai === "dong_y").map((r) => r.ktv_id + r.giai_doan)).size)} s="lượt (tạm tính + phiếu)" cls="ok" />
        <Kpi l="Hoá đơn đã khai" v={tien(rows.filter((r) => r.loai === "hoa_don").reduce((s, r) => s + (r.so_tien ?? 0), 0))}
          s={`${rows.filter((r) => r.loai === "hoa_don").length} hoá đơn`} />
      </div>
      {d && <p className="ghichu" style={{ margin: "0 2px 8px" }}>Hạn phản hồi tạm tính hết {ngayDu(d.han_tam_tinh)} · khiếu nại phiếu lương hết {ngayDu(d.han_phieu)} — quá hạn cổng tự khoá (coi như đồng ý).
        Chấp nhận <b>không tự sửa tiền</b>: sửa ở Rà ngoại lệ hoặc Các khoản, máy tính lại sau khoảng 1 phút nếu kỳ đang tự chạy. Câu trả lời hiện trên cổng của người đó.</p>}
      <BangDemo<Ph> id="phan-hoi" dong={rows} tieuDe="Phản hồi" khoa={(r) => r.id} chon={phanHoi ? chon : undefined} onChon={phanHoi ? setChon : undefined}
        soDongTrang={[50, 100]} tenFile={`phan-hoi-${ky}`} bam={(r) => moLink(r.ktv_id)}
        cot={[
          { k: "ktv_id", l: "Người", t: "text", m: "title", v: (r) => `${r.ktv_id} ${r.ten ?? ""}`, r: (r) => <span><b>{r.ktv_id}</b> <span className="ghichu">{r.ten ?? ""}</span></span> },
          { k: "loai", l: "Loại", t: "set", m: "badge", v: (r) => LOAI[r.loai] ?? r.loai },
          { k: "giai_doan", l: "Giai đoạn", t: "set", v: (r) => (r.giai_doan === "tam_tinh" ? "Tạm tính" : "Phiếu lương") },
          { k: "trang_thai", l: "Trạng thái", t: "set", v: (r) => TT[r.trang_thai]?.[0] ?? r.trang_thai,
            r: (r) => <span className={`badge ${TT[r.trang_thai]?.[1] ?? ""}`}>{TT[r.trang_thai]?.[0] ?? r.trang_thai}{["moi", "dang_xu_ly"].includes(r.trang_thai) && r.loai !== "dong_y" && quaNgay(r.tao_luc) > 2 ? " · trễ" : ""}</span> },
          { k: "noi_dung", l: "Nội dung", t: "text", r: (r) => <span className="o-gon" title={r.noi_dung ?? ""}>{r.loai === "hoa_don" ? `HĐ ${r.so_hd} · ${r.ngay_hd} · ${tien(r.so_tien)} ` : ""}{r.noi_dung ?? ""}</span> },
          { k: "ca_ids", l: "Mã ca", t: "text", v: (r) => r.ca_ids.join(", ") },
          { k: "tra_loi", l: "Trả lời", t: "text", r: (r) => <span className="o-gon" title={r.tra_loi ?? ""}>{r.tra_loi ?? ""}</span> },
          { k: "tao_luc", l: "Gửi lúc", t: "date", v: (r) => r.tao_luc.slice(0, 10), r: (r) => gioDu(r.tao_luc) },
          { k: "xu_ly_boi", l: "Xử lý bởi", t: "set", v: (r) => r.xu_ly_boi ?? "" },
          { k: "loai_nguoi", l: "CTV / Trạm", t: "set", v: (r) => r.loai_nguoi ?? "" },
        ]}
        trong={q.isLoading ? "Đang tải…" : "Chưa có phản hồi nào trong kỳ"} />
      {phanHoi && <ThanhViec buoc={chon.size ? `Đã chọn ${chon.size} phản hồi` : "Phản hồi"} buocXanh={chon.size > 0} vaiTro={<VaiTroToi />}
        moTa={chon.size ? "Trả lời — hiện lại trên cổng của người gửi" : can.length ? `${can.length} phản hồi cần xử lý · bấm 1 dòng để xem cổng của người đó` : "Bấm 1 dòng để xem cổng của người đó"}
        chinh={chon.size ? { label: "Chấp nhận…", onClick: () => setTam("chap_nhan") } : can.length ? { label: `Chọn ${can.length} cần xử lý`, onClick: () => setChon(new Set(can.map((r) => r.id))) } : null}
        phu={chon.size ? [{ label: "Từ chối…", onClick: () => setTam("tu_choi"), nguyHiem: true }, { label: "Đang xử lý", onClick: () => setTam("dang_xu_ly") },
          { label: "Xong (hoá đơn)", onClick: () => setTam("xong") }, { label: "Bỏ chọn", onClick: () => setChon(new Set()) }] : []} />}
      {tam && <TamXuLy ids={ids} tt={tam} onClose={() => setTam(null)} onXong={() => { setTam(null); setChon(new Set()); qc.invalidateQueries({ queryKey: ["phan-hoi"] }); }} />}
    </div>
  );
}

function TamXuLy({ ids, tt, onClose, onXong }: { ids: number[]; tt: string; onClose: () => void; onXong: () => void }) {
  const toast = useToast();
  const [l, setL] = useState("");
  const ok = async () => {
    if (tt === "tu_choi" && !l.trim()) return toast("Từ chối cần câu trả lời");
    try { const k = await api.post<{ so_dong: number }>("/phan-hoi/xu-ly", { ids, trang_thai: tt, tra_loi: l }); toast(`Đã cập nhật ${k.so_dong} phản hồi`); onXong(); } catch (e) { toast(loiVN(e)); }
  };
  const ten = { chap_nhan: "Chấp nhận", tu_choi: "Từ chối", dang_xu_ly: "Đang xử lý", xong: "Xong" }[tt] ?? tt;
  return (
    <TamTruot tieuDe={`${ten} · ${ids.length} phản hồi`} onClose={onClose} nutOk={ten} okCls={tt === "tu_choi" ? "warn" : "pri"} onOk={ok}>
      <div className="form-luoi"><label style={{ gridColumn: "1 / -1" }}>Trả lời {tt === "tu_choi" ? "(bắt buộc)" : "(không bắt buộc)"}
        <input value={l} onChange={(e) => setL(e.target.value)} placeholder={tt === "chap_nhan" ? "vd Đã cộng 1 ca, số mới có trong phiếu lương" : "vd Ca này khách huỷ, không tính"} /></label></div>
      <p className="ghichu">Chấp nhận không tự sửa tiền — nhớ sửa ở Rà ngoại lệ hoặc Các khoản.</p>
    </TamTruot>
  );
}
