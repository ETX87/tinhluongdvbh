import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, loiVN } from "../api/client";
import { BangDemo } from "../gd/Bang";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { ngayDu } from "../lib/ky";
import { docXemNhu, xemNhu } from "../lib/xemNhu";
import { ChonNhieu } from "../components/ChonNhieu";
import { TEN_TRANG_THAI, TEN_VAI_TRO, VAI_TRO, useQuyen, VaiTroToi } from "../lib/quyen";

interface TK { email: string; ten: string | null; vai_tro: string | null; trang_thai_duyet: string; tao_luc: string | null; duyet_boi: string | null; duyet_luc: string | null; dang_nhap_cuoi: string | null; so_lan: number; khu_vuc: string | null }
const tachKv = (s: string | null | undefined) => (s ?? "").split(",").filter(Boolean)
const gio = (s: string | null) => (s ? `${ngayDu(s)} ${s.slice(11, 16)}` : "—");

export default function TaiKhoan() {
  const { me } = useQuyen();
  const qc = useQueryClient();
  const toast = useToast();
  const [sua, setSua] = useState<null | { moi: boolean; gt: Partial<TK> }>(null);
  const q = useQuery({ queryKey: ["tai-khoan"], queryFn: () => api.get<{ rows: TK[]; ds_kv: string[] }>("/tai-khoan") });
  const choDuyet = (q.data?.rows ?? []).filter((x) => x.trang_thai_duyet === "Cho duyet").length;
  useThanhTren({ tieuDe: "Tài khoản & phân quyền", phu: choDuyet ? `${choDuyet} chờ duyệt` : undefined }, [choDuyet]);
  const luu = async () => {
    const g = sua!.gt;
    try {
      if (sua!.moi) await api.post("/tai-khoan", { email: g.email, ten: g.ten, vai_tro: g.vai_tro, khu_vuc: tachKv(g.khu_vuc) });
      else await api.put(`/tai-khoan/${encodeURIComponent(g.email!)}`, { ten: g.ten ?? "", vai_tro: g.vai_tro || null, trang_thai_duyet: g.trang_thai_duyet, khu_vuc: tachKv(g.khu_vuc) });
      toast("Đã lưu"); setSua(null); qc.invalidateQueries({ queryKey: ["tai-khoan"] }); 
    } catch (e) { toast(loiVN(e)); }
  };
  const duyetNhanh = async (r: TK, vai: string) => {
    try { await api.put(`/tai-khoan/${encodeURIComponent(r.email)}`, { vai_tro: vai, trang_thai_duyet: "Da duyet" }); toast(`Đã duyệt ${r.email}`); qc.invalidateQueries(); }
    catch (e) { toast(loiVN(e)); }
  };
  return (
    <div className="gd-p">
      <p className="ghichu" style={{ margin: "0 2px 10px" }}>
        <b>Quản trị</b>: toàn quyền + tài khoản. <b>Làm lương</b>: mở kỳ, lấy dữ liệu, đánh dấu mốc. Các vai trò <b>Giám sát, HCNS, B2B, Đào tạo, Quản lý duyệt</b>
        hiện chỉ xem; quyền thao tác riêng mở dần từ đợt S2. <b>Chỉ xem</b>: xem, xuất Excel. Người mới đăng nhập Google lần đầu ở trạng thái <b>Chờ duyệt</b> cho tới khi Quản trị cấp vai trò.
      </p>
      <BangDemo id="tai-khoan" dong={q.data?.rows ?? []} tieuDe="Tài khoản" khoa={(r) => r.email} bam={(r) => setSua({ moi: false, gt: { ...r } })}
        cot={[
          { k: "email", l: "Email", t: "text", m: "title", r: (r) => <>{r.email}{r.email === me?.email && <span className="muted"> (bạn)</span>}</> },
          { k: "ten", l: "Tên", t: "text", m: "sub" },
          { k: "vai_tro", l: "Vai trò", t: "set", v: (r) => (r.vai_tro ? TEN_VAI_TRO[r.vai_tro] ?? r.vai_tro : "—"), m: "badge" },
          { k: "trang_thai_duyet", l: "Trạng thái", t: "set", v: (r) => TEN_TRANG_THAI[r.trang_thai_duyet] ?? r.trang_thai_duyet,
            r: (r) => <span className={`badge ${r.trang_thai_duyet === "Cho duyet" ? "b-warn" : r.trang_thai_duyet === "Da duyet" ? "b-ok" : "b-err"}`}>{TEN_TRANG_THAI[r.trang_thai_duyet] ?? r.trang_thai_duyet}</span> },
          { k: "khu_vuc", l: "Khu vực giám sát", t: "set", v: (r) => tachKv(r.khu_vuc), r: (r) => (r.vai_tro !== "Ra cong ca" ? "" : tachKv(r.khu_vuc).join(", ") || <span className="muted">tất cả</span>) },
          { k: "dang_nhap_cuoi", l: "Đăng nhập gần nhất", t: "date", r: (r) => gio(r.dang_nhap_cuoi) },
          { k: "so_lan", l: "Số lần đăng nhập", t: "num", al: "r" },
          { k: "duyet_boi", l: "Duyệt bởi", t: "set", v: (r) => r.duyet_boi ?? "" },
          { k: "duyet_luc", l: "Duyệt lúc", t: "date", r: (r) => gio(r.duyet_luc) },
          { k: "xem", l: "", r: (r) => (r.email !== me?.email && !docXemNhu() ? <button className="btn sm" title="Thấy đúng màn hình của người này, chỉ xem" onClick={(e) => { e.stopPropagation(); xemNhu(`nguoi:${r.email}`); }}>Xem như</button> : null) },
          { k: "x", l: "", r: (r) => (r.trang_thai_duyet === "Cho duyet" ? <span style={{ display: "flex", gap: 6 }} onClick={(e) => e.stopPropagation()}>
            <button className="btn sm" onClick={() => duyetNhanh(r, "Xem")}>Duyệt · Chỉ xem</button>
            <button className="btn sm" onClick={() => duyetNhanh(r, "Lam luong")}>Duyệt · Làm lương</button></span> : null) },
        ]}
        trong={q.isLoading ? "Đang tải…" : "Chưa có tài khoản"} />
      <ThanhViec buoc="Tài khoản" vaiTro={<VaiTroToi />} moTa={choDuyet ? `${choDuyet} tài khoản đang chờ duyệt` : "Bấm 1 dòng để đổi vai trò / khoá tài khoản"}
        chinh={{ label: "+ Thêm tài khoản", onClick: () => setSua({ moi: true, gt: { vai_tro: "Xem" } }) }} />
      {sua && <TamTruot tieuDe={sua.moi ? "Thêm tài khoản" : `Phân quyền — ${sua.gt.email}`} onClose={() => setSua(null)} nutOk="Lưu" onOk={luu}>
        <div className="form-luoi">
          <label>Email Google{sua.moi ? <input value={sua.gt.email ?? ""} onChange={(e) => setSua({ ...sua, gt: { ...sua.gt, email: e.target.value } })} placeholder="ten@gmail.com" />
            : <input value={sua.gt.email} disabled />}</label>
          <label>Tên hiển thị<input value={sua.gt.ten ?? ""} onChange={(e) => setSua({ ...sua, gt: { ...sua.gt, ten: e.target.value } })} /></label>
          <label>Vai trò<select value={sua.gt.vai_tro ?? ""} onChange={(e) => setSua({ ...sua, gt: { ...sua.gt, vai_tro: e.target.value || null } })}>
            {!sua.moi && <option value="">(Chưa cấp)</option>}{VAI_TRO.map((v) => <option key={v} value={v}>{TEN_VAI_TRO[v]}</option>)}</select></label>
          {!sua.moi && <label>Trạng thái<select value={sua.gt.trang_thai_duyet} onChange={(e) => setSua({ ...sua, gt: { ...sua.gt, trang_thai_duyet: e.target.value } })}>
            {Object.entries(TEN_TRANG_THAI).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>}
          {sua.gt.vai_tro === "Ra cong ca" && <label>Khu vực giám sát<ChonNhieu value={tachKv(sua.gt.khu_vuc)} onChange={(v) => setSua({ ...sua, gt: { ...sua.gt, khu_vuc: v.join(",") } })} options={q.data?.ds_kv ?? []} placeholder="Tất cả khu vực" width="100%" /></label>}
        </div>
        <p className="ghichu">Thêm trước email → người đó đăng nhập Google là dùng được ngay. Không tự hạ quyền / khoá chính mình; luôn phải còn ít nhất 1 Quản trị.
          Mọi thay đổi ghi nhật ký.</p>
      </TamTruot>}
    </div>
  );
}
