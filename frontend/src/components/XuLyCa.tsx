import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, loiVN } from "../api/client";
import { useToast } from "../gd/ThanhTren";
import { useQuyen } from "../lib/quyen";
import { useSauLuu } from "../lib/viec";

export interface SuaCa { km: number | null; dv: string | null; sv: string | null; loai: string | null; ds_loai: string[]; hoi: { loai: string; ten: string; ly_do: string | null }[] }
export interface CaXuLy { ky: string; id: string; ktv_id: string | null; trong_bang: boolean; tep: boolean; khoa: unknown; sua: SuaCa; buoc: { k: string; tt: string; viec: string | null }[] }
export const docKm = (s: string) => { const n = Number(s.trim().replace(",", ".")); return s.trim() && Number.isFinite(n) && n >= 0 && n < 2000 ? n : null; };
/** Moi noi doc so cua ca: tai lai sau khi luu */
export function useLamMoiCa() {
  const qc = useQueryClient();
  return () => Promise.all(["ca-tien-do", "ca-ket-luan", "viec-cho", "ra-soat", "ds-ca", "nhan-su", "tu-dong"].map((k) => qc.invalidateQueries({ queryKey: [k] })));
}
type Quyen = { raSoat: boolean; nhap: boolean };
/** Buoc nguoi nay xu ly duoc ngay tren trang ca */
export const duocXuLy = (d: CaXuLy, k: string, q: Quyen) => !d.khoa && !d.tep && (k === "nguoi" ? q.nhap && !!d.ktv_id : ["km", "cong_ca", "danh_sach"].includes(k) && q.raSoat && d.trong_bang);
/** Buoc con phai xem ma nguoi nay xu ly duoc: het thi tu sang ca sau */
export const conViec = (d: CaXuLy, q: Quyen) => d.buoc.filter((b) => (b.tt === "cho" || b.tt === "thieu") && duocXuLy(d, b.k, q)).length;

/** Khung xu ly cua 1 buoc tren trang ca. onXong: goi sau khi da luu */
export function XuLyCa({ d, k, onXong }: { d: CaXuLy; k: string; onXong: () => Promise<unknown> }) {
  const q = useQuyen(), toast = useToast(), sau = useSauLuu(d.ky), S = d.sua, b = d.buoc.find((x) => x.k === k)!, can = b.tt === "cho" || b.tt === "thieu";
  const [ban, setBan] = useState(false), [mo, setMo] = useState(false), [km, setKm] = useState(""), [f, setF] = useState({ dv: S.dv ?? "", sv: S.sv ?? "Không", ly: "" }), [loai, setLoai] = useState(S.loai ?? ""), [lyLoai, setLyLoai] = useState("");
  const lc = useQuery({ queryKey: ["ra-soat-lua-chon"], queryFn: () => api.get<{ dich_vu: string[]; su_vu: string[] }>("/ra-soat/lua-chon"), enabled: mo && k === "cong_ca", staleTime: Infinity });
  if (!duocXuLy(d, k, q)) return null;
  const goi = async (duong: string, than: object, chu: string) => {
    if (ban) return;
    setBan(true);
    try { await api.post(duong, than); toast(`${chu}. ${sau}`); setMo(false); setKm(""); await onXong(); } catch (e) { toast(loiVN(e)); } finally { setBan(false); }
  };
  const C = { ky: d.ky, ids: [d.id] };
  if (k === "km") {
    const luu = () => { const n = docKm(km); if (n == null) return toast("Km phải là số từ 0 đến 2.000"); goi("/ra-soat/km", { ...C, km: n }, `Đã lưu ${n.toLocaleString("vi-VN")} km`); };
    return <form className="xuly" onSubmit={(e) => { e.preventDefault(); luu(); }}>
      {S.km != null && <button type="button" className={`btn sm${can ? " pri" : ""}`} disabled={ban} onClick={() => goi("/ra-soat/km", { ...C, km: S.km, ly_do: "Xác nhận km đúng" }, `Đã chốt ${S.km!.toLocaleString("vi-VN")} km`)}>Đúng {S.km.toLocaleString("vi-VN")} km</button>}
      <label>{S.km != null ? "Sửa thành" : "Km 1 chiều"}<input inputMode="decimal" value={km} onChange={(e) => setKm(e.target.value)} placeholder="vd 45" /></label>
      <button className={`btn sm${S.km == null ? " pri" : ""}`} disabled={ban || !km.trim()}>Lưu km</button>
      <span className="ghichu">Lưu cho cả cặp điểm này, kỳ sau máy tự dùng.</span></form>;
  }
  if (k === "cong_ca") {
    const choKm = d.buoc.some((x) => x.k === "km" && (x.tt === "cho" || x.tt === "thieu"));
    if (choKm) return <div className="xuly"><span className="ghichu">Xử lý bước Km trước: chốt công ca là chốt cả ca.</span></div>;
    const luu = () => { if (!f.dv) return toast("Chọn dịch vụ"); if (!f.ly.trim()) return toast("Cần nhập lý do sửa"); goi("/ra-soat/sua", { ...C, phan_loai: f.dv, su_vu_1: f.sv, ly_do: f.ly }, "Đã sửa công ca"); }, them = (ds: string[] | undefined, v: string) => [...new Set([v, ...(ds ?? [])])].filter(Boolean);
    return <div className="xuly">
      {b.tt !== "tay" && S.dv && <button className={`btn sm${can && !mo ? " pri" : ""}`} disabled={ban} onClick={() => goi("/ra-soat/giu", C, "Đã chốt đúng như máy")}>Đúng, giữ như máy</button>}
      {!mo ? <button className="btn sm" onClick={() => setMo(true)}>{b.tt === "tay" ? "Sửa lại…" : S.dv ? "Sai, sửa…" : "Chọn dịch vụ…"}</button>
        : <form className="xuly-form" onSubmit={(e) => { e.preventDefault(); luu(); }}>
          <label>Dịch vụ<select value={f.dv} onChange={(e) => setF({ ...f, dv: e.target.value })}>{!f.dv && <option value="">chọn</option>}{them(lc.data?.dich_vu, f.dv).map((x) => <option key={x}>{x}</option>)}</select></label>
          <label>Sự vụ<select value={f.sv} onChange={(e) => setF({ ...f, sv: e.target.value })}>{them(lc.data?.su_vu, f.sv).map((x) => <option key={x}>{x}</option>)}</select></label>
          <label className="rong">Lý do (bắt buộc)<input autoFocus value={f.ly} onChange={(e) => setF({ ...f, ly: e.target.value })} placeholder="vd: ảnh cho thấy chỉ kiểm tra, không thay linh kiện" /></label>
          <span className="nut"><button className="btn sm pri" disabled={ban}>Lưu</button><button type="button" className="btn sm" onClick={() => setMo(false)}>Bỏ</button></span></form>}
    </div>;
  }
  if (k === "danh_sach") return S.hoi.length ? <div className="xuly cot">{S.hoi.map((h) => { const tl = (gia_tri: string) => goi("/ds-ca/ghi", { ky: d.ky, nguon: `trang ca: ${gia_tri}`, dong: [{ ma: d.id, loai: h.loai, gia_tri }] }, `Đã trả lời ${gia_tri}`);
    return <div key={h.loai} className="xuly" style={{ marginTop: 0 }}><b>Ca này có {h.ten}?</b><button className="btn sm pri" disabled={ban} onClick={() => tl("Có")}>Có</button><button className="btn sm" disabled={ban} onClick={() => tl("Không")}>Không</button></div>; })}</div> : null;
  // nguoi lam: xac nhan loai, hoac them nguoi chua co trong danh sach
  if (!can) return null;
  const moi = b.viec === "nguoi_la", doi = !moi && loai !== S.loai;
  const luu = () => { if (!loai) return toast("Chọn loại"); if ((doi || moi) && !lyLoai.trim()) return toast("Cần nhập lý do"); goi("/nhan-su/sua", { them: moi, ly_do: lyLoai.trim() || "Xác nhận loại đúng", dong: [{ id: d.ktv_id, loai }] }, moi ? `Đã thêm ${d.ktv_id}` : `Đã xác nhận ${d.ktv_id}`); };
  return <form className="xuly" onSubmit={(e) => { e.preventDefault(); luu(); }}>
    <label>Loại<select value={loai} onChange={(e) => setLoai(e.target.value)}><option value="">chọn</option>{S.ds_loai.map((x) => <option key={x}>{x}</option>)}</select></label>
    {(doi || moi) && <label>Lý do<input value={lyLoai} onChange={(e) => setLyLoai(e.target.value)} placeholder="bắt buộc" /></label>}
    <button className="btn sm pri" disabled={ban || !loai}>{moi ? "Thêm vào danh sách" : doi ? "Lưu loại" : "Đúng loại này"}</button>
    <span className="ghichu">Áp cho mọi ca của {d.ktv_id}{doi ? " ở các kỳ chưa khoá" : ""}.</span></form>;
}
