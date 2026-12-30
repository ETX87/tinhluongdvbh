import { useSauLuu } from "../lib/viec";
import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiLoi, loiVN } from "../api/client";
import { BangDemo } from "../gd/Bang";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { useQuyen, VaiTroToi } from "../lib/quyen";
import { gioDu, kyNhan, tien, useKy } from "../lib/ky";
import { docFile, taiMau } from "../lib/docExcel";

interface Khoan { id: number; ktv_id: string; ten: string | null; loai_nguoi: string | null; loai: string; so_tien: number; ghi_chu: string | null; nguon: string;
  tao_boi: string | null; tao_luc: string | null }
interface Dl { rows: Khoan[]; ten_khoan: Record<string, string>; loai_duoc_nhap: string[]; khoa: boolean; q3_tu_dong?: boolean }
const MAP: Record<string, string> = { "ID KTV": "ktv_id", "Loại khoản": "loai", "Số tiền": "so_tien", "Ghi chú": "ghi_chu" };

/** Cac khoan theo nguoi (Q3, tru tien LK, truy linh / thu, phat the...) - thay file gui qua Zalo / mail. */
export default function Khoan() {
  const { ky } = useKy();
  const { khoan } = useQuyen();
  const qc = useQueryClient();
  const toast = useToast(), sau = useSauLuu(ky);
  const file = useRef<HTMLInputElement>(null);
  const [chon, setChon] = useState<Set<string | number>>(new Set());
  const [tam, setTam] = useState<null | "them" | "xoa">(null);
  const [loi, setLoi] = useState<{ ten: string; ds: { dong: number; loi: string }[]; so: number } | null>(null);
  const q = useQuery({ queryKey: ["khoan", ky], queryFn: () => api.get<Dl>(`/khoan?ky=${ky}`), enabled: !!ky });
  const d = q.data;
  const ten = d?.ten_khoan ?? {};
  useThanhTren({ tieuDe: "Các khoản theo người", phu: ky ? kyNhan(ky) + (d?.khoa ? " · đã khoá" : "") : undefined }, [ky, d?.khoa]);
  const lamMoi = () => { setChon(new Set()); qc.invalidateQueries({ queryKey: ["khoan"] }); };
  const nhapFile = async (f: File) => {
    try {
      const dong = await docFile(f, MAP, ["ID KTV", "Loại khoản", "Số tiền"]);
      const k = await api.post<{ so_dong: number }>("/khoan/them", { ky, nguon: `excel: ${f.name}`, dong });
      toast(`Đã nhập ${k.so_dong} dòng từ ${f.name}. ${sau}`); setLoi(null); lamMoi();
    } catch (e) {
      if (e instanceof ApiLoi && e.ma === "DU_LIEU_LOI") { const c = e.chiTiet as any; setLoi({ ten: f.name, ds: c.loi, so: c.so_loi }); }
      else toast(loiVN(e));
    } finally { if (file.current) file.current.value = ""; }
  };
  const coThe = khoan && !d?.khoa;
  return (
    <div className="gd-p">
      {loi && <div className="card" style={{ marginBottom: 10, boxShadow: "0 0 0 2px var(--coral-500)" }}>
        <b className="so-duong">File {loi.ten}: {loi.so} lỗi — chưa nạp dòng nào.</b> Sửa file rồi nhập lại.
        <ul style={{ margin: "6px 0 0", paddingLeft: 18, fontSize: 13, maxHeight: 180, overflow: "auto" }}>{loi.ds.map((x, i) => <li key={i}>Dòng dữ liệu thứ {x.dong}: {x.loi}</li>)}</ul>
        <button className="lnk" onClick={() => setLoi(null)}>Đóng ×</button>
      </div>}
      {d?.q3_tu_dong && <p className="ghichu" style={{ margin: "0 2px 8px" }}>Q3 kỳ này do máy tính và duyệt ở Kỳ lương › Q3 doanh thu, không nhập tay ở đây.</p>}
      <BangDemo<Khoan> id="khoan" dong={d?.rows ?? []} tieuDe="Khoản" khoa={(r) => r.id} chon={coThe ? chon : undefined} onChon={coThe ? setChon : undefined}
        soDongTrang={[20, 50, 100, 500]} tenFile={`khoan-${ky}`}
        cot={[
          { k: "ktv_id", l: "ID KTV", t: "text", m: "title" },
          { k: "ten", l: "Tên", t: "text", m: "sub" },
          { k: "loai_nguoi", l: "CTV / Trạm", t: "set", v: (r) => r.loai_nguoi ?? "" },
          { k: "loai", l: "Loại khoản", t: "set", m: "badge", v: (r) => ten[r.loai] ?? r.loai },
          { k: "so_tien", l: "Số tiền", t: "num", al: "r", m: "amt", r: (r) => <b>{tien(r.so_tien)}</b> },
          { k: "ghi_chu", l: "Ghi chú", t: "text", r: (r) => <span className="o-gon" title={r.ghi_chu ?? ""}>{r.ghi_chu ?? ""}</span> },
          { k: "nguon", l: "Nguồn", t: "set", v: (r) => (r.nguon.startsWith("excel:") ? "File Excel" : r.nguon === "tay" ? "Nhập tay" : r.nguon.startsWith("q3:") ? "Q3 đã duyệt" : r.nguon.startsWith("q3_chenh:") ? "Q3 chênh kỳ trước" : r.nguon) },
          { k: "tao_boi", l: "Người nhập", t: "set", m: "meta", v: (r) => r.tao_boi ?? "" },
          { k: "tao_luc", l: "Lúc", t: "date", v: (r) => r.tao_luc?.slice(0, 10) ?? "", r: (r) => gioDu(r.tao_luc) },
        ]}
        chanCot={(rs) => ({ so_tien: tien(rs.reduce((s, x) => s + x.so_tien, 0)) })}
        trong={q.isLoading ? "Đang tải…" : "Kỳ này chưa có khoản nào"} />
      <input ref={file} type="file" accept=".xlsx,.xls,.csv" hidden onChange={(e) => e.target.files?.[0] && nhapFile(e.target.files[0])} />
      {coThe && <ThanhViec buoc={chon.size ? `Đã chọn ${chon.size} khoản` : "Khoản theo người"} buocXanh={chon.size > 0} vaiTro={<VaiTroToi />}
        moTa={chon.size ? "Xoá các khoản đã chọn (cần lý do)" : `Được nhập: ${(d?.loai_duoc_nhap ?? []).map((l) => ten[l]).join(", ")}`}
        chinh={chon.size ? { label: "Xoá…", onClick: () => setTam("xoa") } : { label: "Nhập file Excel", onClick: () => file.current?.click() }}
        phu={chon.size ? [{ label: "Bỏ chọn", onClick: () => setChon(new Set()) }]
          : [{ label: "+ Thêm 1 khoản", onClick: () => setTam("them") },
             { label: "Tải file mẫu", onClick: () => taiMau("mau-khoan-theo-nguoi.xlsx", ["ID KTV", "Loại khoản", "Số tiền", "Ghi chú"],
               (d?.loai_duoc_nhap ?? []).slice(0, 3).map((l) => ["ten.mb1", ten[l], 100000, "ví dụ — xoá dòng này"])) }]} />}
      {tam === "them" && d && <TamThem ky={ky!} d={d} onClose={() => setTam(null)} onXong={() => { setTam(null); lamMoi(); }} />}
      {tam === "xoa" && <TamXoa ky={ky!} ids={[...chon].map(Number)} onClose={() => setTam(null)} onXong={() => { setTam(null); lamMoi(); }} />}
    </div>
  );
}

function TamThem({ ky, d, onClose, onXong }: { ky: string; d: Dl; onClose: () => void; onXong: () => void }) {
  const toast = useToast(), sau = useSauLuu(ky);
  const [g, setG] = useState({ ktv_id: "", loai: d.loai_duoc_nhap[0] ?? "", so_tien: "", ghi_chu: "" });
  const ok = async () => {
    try { await api.post("/khoan/them", { ky, nguon: "tay", dong: [g] }); toast(`Đã thêm. ${sau}`); onXong(); }
    catch (e) { if (e instanceof ApiLoi && e.ma === "DU_LIEU_LOI") toast((e.chiTiet as any).loi.map((x: any) => x.loi).join(" · ")); else toast(loiVN(e)); }
  };
  return (
    <TamTruot tieuDe="Thêm khoản" onClose={onClose} nutOk="Lưu" onOk={ok}>
      <div className="form-luoi">
        <label>ID KTV / CTV / Trạm<input value={g.ktv_id} onChange={(e) => setG({ ...g, ktv_id: e.target.value })} placeholder="vd ten.mb1" /></label>
        <label>Loại khoản<select value={g.loai} onChange={(e) => setG({ ...g, loai: e.target.value })}>{d.loai_duoc_nhap.map((l) => <option key={l} value={l}>{d.ten_khoan[l]}</option>)}</select></label>
        <label>Số tiền<input inputMode="numeric" value={g.so_tien} onChange={(e) => setG({ ...g, so_tien: e.target.value })} placeholder="vd 150000" /></label>
        <label>Ghi chú<input value={g.ghi_chu} onChange={(e) => setG({ ...g, ghi_chu: e.target.value })} /></label>
      </div>
      <p className="ghichu">Số dương là khoản đúng như tên (vd "Truy thu" 200.000 = trừ 200.000). Mọi lần nhập ghi nhật ký.</p>
    </TamTruot>
  );
}

function TamXoa({ ky, ids, onClose, onXong }: { ky: string; ids: number[]; onClose: () => void; onXong: () => void }) {
  const toast = useToast(), sau = useSauLuu(ky);
  const [lyDo, setLyDo] = useState("");
  const ok = async () => {
    if (!lyDo.trim()) return toast("Cần nhập lý do xoá");
    try { const k = await api.post<{ so_dong: number }>("/khoan/xoa", { ky, ids, ly_do: lyDo }); toast(`Đã xoá ${k.so_dong} khoản. ${sau}`); onXong(); }
    catch (e) { toast(loiVN(e)); }
  };
  return (
    <TamTruot tieuDe={`Xoá ${ids.length} khoản`} onClose={onClose} nutOk="Xoá" okCls="warn" onOk={ok}>
      <div className="form-luoi"><label>Lý do (bắt buộc)<input value={lyDo} onChange={(e) => setLyDo(e.target.value)} /></label></div>
      <p className="ghichu">Nhật ký giữ lại số đã xoá.</p>
    </TamTruot>
  );
}
