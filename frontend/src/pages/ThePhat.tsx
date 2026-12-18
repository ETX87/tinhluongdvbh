import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, loiVN } from "../api/client";
import { BangDemo } from "../gd/Bang";
import { Kpi } from "../gd/Khoi";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { VaiTroToi, useQuyen } from "../lib/quyen";
import { gioDu, kyNhan, tien, useKy } from "../lib/ky";

interface Tp { id: number; ktv_id: string; ten: string | null; loai_nguoi: string | null; ca_id: string | null; loai_vi_pham: string; so_tien: number; mo_ta: string | null;
  trang_thai: string; giai_trinh: string | null; giai_trinh_luc: string | null; chot_tien: number | null; ly_do: string | null; chot_boi: string | null; tao_boi: string; tao_luc: string }
const TT: Record<string, [string, string]> = { ghi_nhan: ["Chờ giải trình", "b-warn"], da_giai_trinh: ["Đã giải trình", "b-warn"], chot: ["Đã chốt", "b-ok"], huy: ["Đã huỷ", ""] };

/** The phat (M5): KSNB ghi nhan -> CTV / Tram giai trinh tren cong -> KSNB chot (thanh khoan phat the) / huy. Backend routes/thePhat.ts */
export default function ThePhat() {
  const { ky } = useKy();
  const { thePhat } = useQuyen();
  const qc = useQueryClient();
  const toast = useToast();
  const [chon, setChon] = useState<Set<string | number>>(new Set());
  const [tam, setTam] = useState<null | "them" | "chot" | "huy">(null);
  const q = useQuery({ queryKey: ["the-phat", ky], queryFn: () => api.get<{ rows: Tp[] }>(`/the-phat?ky=${ky}`), enabled: !!ky });
  const rows = q.data?.rows ?? [];
  useThanhTren({ tieuDe: "Thẻ phạt", phu: ky ? kyNhan(ky) : undefined }, [ky]);
  const ids = [...chon].map(Number);
  const choChot = rows.filter((r) => r.trang_thai === "da_giai_trinh");
  const lamMoi = (tb: string) => { toast(tb); setTam(null); setChon(new Set()); qc.invalidateQueries({ queryKey: ["the-phat"] }); };
  const sum = (tt: string) => rows.filter((r) => r.trang_thai === tt).reduce((s, r) => s + (tt === "chot" ? r.chot_tien ?? r.so_tien : r.so_tien), 0);
  return (
    <div className="gd-p">
      <div className="g5" style={{ marginBottom: 10 }}>
        <Kpi l="Chờ giải trình" v={tien(sum("ghi_nhan"))} s={`${rows.filter((r) => r.trang_thai === "ghi_nhan").length} thẻ`} cls="cam" />
        <Kpi l="Đã giải trình — chờ chốt" v={String(choChot.length)} s="KSNB xem và chốt" cls={choChot.length ? "red" : ""} />
        <Kpi l="Đã chốt" v={tien(sum("chot"))} s="thành khoản phạt thẻ" cls="ok" />
        <Kpi l="Đã huỷ" v={String(rows.filter((r) => r.trang_thai === "huy").length)} s="thẻ" />
      </div>
      <p className="ghichu" style={{ margin: "0 2px 8px" }}>KSNB ghi nhận → CTV / Trạm giải trình <b>1 lần</b> trên link riêng trong mail → KSNB <b>chốt</b> (giữ hoặc sửa mức) hoặc <b>huỷ</b>.
        Thẻ đã chốt tự thành khoản "Phạt thẻ" của kỳ — nhớ <b>Tính lại lương</b>. Với Trạm, phạt thẻ trừ riêng ngoài thực lĩnh (như file làm tay).</p>
      <BangDemo<Tp> id="the-phat" dong={rows} tieuDe="Thẻ phạt" khoa={(r) => r.id} chon={thePhat ? chon : undefined} onChon={thePhat ? setChon : undefined}
        soDongTrang={[50, 100]} tenFile={`the-phat-${ky}`}
        cot={[
          { k: "ktv_id", l: "Người", t: "text", m: "title", v: (r) => `${r.ktv_id} ${r.ten ?? ""}`, r: (r) => <span><b>{r.ktv_id}</b> <span className="ghichu">{r.ten ?? ""}</span></span> },
          { k: "loai_vi_pham", l: "Vi phạm", t: "set", m: "badge", v: (r) => r.loai_vi_pham },
          { k: "so_tien", l: "Mức phạt", t: "num", al: "r", m: "amt", v: (r) => (r.trang_thai === "chot" ? r.chot_tien ?? r.so_tien : r.so_tien),
            r: (r) => <b>{tien(r.trang_thai === "chot" ? r.chot_tien ?? r.so_tien : r.so_tien)}{r.chot_tien != null && r.chot_tien !== r.so_tien ? ` (ghi nhận ${tien(r.so_tien)})` : ""}</b> },
          { k: "trang_thai", l: "Trạng thái", t: "set", v: (r) => TT[r.trang_thai]?.[0] ?? r.trang_thai, r: (r) => <span className={`badge ${TT[r.trang_thai]?.[1] ?? ""}`}>{TT[r.trang_thai]?.[0] ?? r.trang_thai}</span> },
          { k: "ca_id", l: "Mã ca", t: "text", v: (r) => r.ca_id ?? "" },
          { k: "mo_ta", l: "Mô tả", t: "text", r: (r) => <span className="o-gon" title={r.mo_ta ?? ""}>{r.mo_ta ?? ""}</span> },
          { k: "giai_trinh", l: "Giải trình", t: "text", r: (r) => <span className="o-gon" title={r.giai_trinh ?? ""}>{r.giai_trinh ?? ""}</span> },
          { k: "ly_do", l: "Lý do chốt / huỷ", t: "text", v: (r) => r.ly_do ?? "" },
          { k: "loai_nguoi", l: "CTV / Trạm", t: "set", v: (r) => r.loai_nguoi ?? "" },
          { k: "tao_luc", l: "Ghi nhận lúc", t: "date", v: (r) => r.tao_luc.slice(0, 10), r: (r) => gioDu(r.tao_luc) },
        ]}
        chanCot={(rs) => ({ so_tien: tien(rs.reduce((s, x) => s + (x.trang_thai === "huy" ? 0 : x.trang_thai === "chot" ? x.chot_tien ?? x.so_tien : x.so_tien), 0)) })}
        trong={q.isLoading ? "Đang tải…" : "Kỳ này chưa có thẻ phạt"} />
      {thePhat && <ThanhViec buoc={chon.size ? `Đã chọn ${chon.size} thẻ` : "Thẻ phạt"} buocXanh={chon.size > 0} vaiTro={<VaiTroToi />}
        moTa={chon.size ? "Chốt (thành khoản phạt thẻ) hoặc huỷ có lý do" : choChot.length ? `${choChot.length} thẻ đã giải trình chờ chốt` : "Ghi nhận thẻ mới theo người / ca"}
        chinh={chon.size ? { label: "Chốt…", onClick: () => setTam("chot") } : { label: "+ Ghi nhận thẻ", onClick: () => setTam("them") }}
        phu={chon.size ? [{ label: "Huỷ thẻ…", onClick: () => setTam("huy"), nguyHiem: true }, { label: "Bỏ chọn", onClick: () => setChon(new Set()) }]
          : choChot.length ? [{ label: `Chọn ${choChot.length} thẻ chờ chốt`, onClick: () => setChon(new Set(choChot.map((r) => r.id))) }] : []} />}
      {tam === "them" && ky && <TamThem ky={ky} onClose={() => setTam(null)} onXong={lamMoi} />}
      {tam === "chot" && ky && <TamChot ky={ky} ids={ids} onClose={() => setTam(null)} onXong={lamMoi} />}
      {tam === "huy" && ky && <TamHuy ky={ky} ids={ids} onClose={() => setTam(null)} onXong={lamMoi} />}
    </div>
  );
}

function TamThem({ ky, onClose, onXong }: { ky: string; onClose: () => void; onXong: (tb: string) => void }) {
  const toast = useToast();
  const [g, setG] = useState({ ktv_id: "", ca_id: "", loai_vi_pham: "", so_tien: "", mo_ta: "" });
  const ok = async () => {
    try { await api.post("/the-phat/them", { ky, dong: [g] }); onXong("Đã ghi nhận thẻ — CTV / Trạm giải trình trên link trong mail phiếu lương"); }
    catch (e) { const l = (e as any)?.chiTiet?.loi?.[0]?.loi; toast(l ?? loiVN(e)); }
  };
  return (
    <TamTruot tieuDe="Ghi nhận thẻ phạt" onClose={onClose} nutOk="Ghi nhận" onOk={ok}>
      <div className="form-luoi">
        <label>ID KTV / CTV / Trạm<input value={g.ktv_id} onChange={(e) => setG({ ...g, ktv_id: e.target.value })} placeholder="vd ten.mb1" /></label>
        <label>Mã ca (nếu có)<input value={g.ca_id} onChange={(e) => setG({ ...g, ca_id: e.target.value })} placeholder="vd SC0000000001" /></label>
        <label>Loại vi phạm<input value={g.loai_vi_pham} onChange={(e) => setG({ ...g, loai_vi_pham: e.target.value })} placeholder="vd Không mặc đồng phục" /></label>
        <label>Số tiền<input inputMode="numeric" value={g.so_tien} onChange={(e) => setG({ ...g, so_tien: e.target.value })} placeholder="vd 100000" /></label>
        <label style={{ gridColumn: "1 / -1" }}>Mô tả<input value={g.mo_ta} onChange={(e) => setG({ ...g, mo_ta: e.target.value })} /></label>
      </div>
    </TamTruot>
  );
}
function TamChot({ ky, ids, onClose, onXong }: { ky: string; ids: number[]; onClose: () => void; onXong: (tb: string) => void }) {
  const toast = useToast();
  const [g, setG] = useState({ so_tien: "", ly_do: "" });
  const ok = async () => {
    try { const k = await api.post<{ so_the: number }>("/the-phat/chot", { ky, ids, so_tien: g.so_tien.trim() || undefined, ly_do: g.ly_do || undefined });
      onXong(`Đã chốt ${k.so_the} thẻ — nhớ Tính lại lương`); } catch (e) { toast(loiVN(e)); }
  };
  return (
    <TamTruot tieuDe={`Chốt ${ids.length} thẻ phạt`} onClose={onClose} nutOk="Chốt" onOk={ok}>
      <div className="form-luoi">
        {ids.length === 1 && <label>Sửa mức phạt (để trống = giữ)<input inputMode="numeric" value={g.so_tien} onChange={(e) => setG({ ...g, so_tien: e.target.value })} /></label>}
        <label style={{ gridColumn: "1 / -1" }}>Lý do {ids.length === 1 ? "(bắt buộc nếu sửa mức)" : ""}<input value={g.ly_do} onChange={(e) => setG({ ...g, ly_do: e.target.value })} /></label>
      </div>
    </TamTruot>
  );
}
function TamHuy({ ky, ids, onClose, onXong }: { ky: string; ids: number[]; onClose: () => void; onXong: (tb: string) => void }) {
  const toast = useToast();
  const [l, setL] = useState("");
  const ok = async () => {
    if (!l.trim()) return toast("Cần nhập lý do");
    try { const k = await api.post<{ so_the: number }>("/the-phat/huy", { ky, ids, ly_do: l }); onXong(`Đã huỷ ${k.so_the} thẻ — nhớ Tính lại lương`); } catch (e) { toast(loiVN(e)); }
  };
  return (
    <TamTruot tieuDe={`Huỷ ${ids.length} thẻ phạt`} onClose={onClose} nutOk="Huỷ thẻ" okCls="warn" onOk={ok}>
      <div className="form-luoi"><label style={{ gridColumn: "1 / -1" }}>Lý do (bắt buộc)<input value={l} onChange={(e) => setL(e.target.value)} placeholder="vd giải trình hợp lệ" /></label></div>
    </TamTruot>
  );
}
