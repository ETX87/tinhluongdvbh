import { useSauLuu } from "../lib/viec";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, loiVN } from "../api/client";
import { BangDemo } from "../gd/Bang";
import { Kpi } from "../gd/Khoi";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { VaiTroToi } from "../lib/quyen";
import { gioDu, kyNhan, tien, useKy } from "../lib/ky";

interface Dp { id: number; ca_id: string; ktv_id: string; ten: string | null; nhom: string; so_tien: number; mo_ta: string | null; bang_chung: string | null; muc: number;
  trang_thai: string; tao_boi: string; tao_luc: string; duyet_boi: string | null; duyet_luc: string | null; ly_do_tu_choi: string | null; toi_duyet: boolean }
interface Dl { rows: Dp[]; hang_so: { muc_1: number; muc_2: number }; duoc_khai: boolean; khoa: boolean }
const TT: Record<string, [string, string]> = { cho_duyet: ["Chờ duyệt", "b-warn"], da_duyet: ["Đã duyệt", "b-ok"], tu_choi: ["Từ chối", "b-err"] };

/** Tien do pha: khai theo ca -> duyet theo muc -> cong vao di chuyen trong bang luong. */
export default function DoPha() {
  const { ky } = useKy();
  const qc = useQueryClient();
  const toast = useToast(), sau = useSauLuu(ky);
  const [chon, setChon] = useState<Set<string | number>>(new Set());
  const [tam, setTam] = useState<null | "khai" | "tu_choi">(null);
  const q = useQuery({ queryKey: ["do-pha", ky], queryFn: () => api.get<Dl>(`/do-pha?ky=${ky}`), enabled: !!ky });
  const d = q.data, rows = d?.rows ?? [];
  const h = d?.hang_so;
  const tenMuc = (m: number) => !h ? `Mức ${m}` : m === 1 ? `< ${tien(h.muc_1)}` : m === 2 ? `< ${tien(h.muc_2)}` : `≥ ${tien(h.muc_2)}`;
  useThanhTren({ tieuDe: "Tiền đò phà", phu: ky ? kyNhan(ky) + (d?.khoa ? " · đã khoá" : "") : undefined }, [ky, d?.khoa]);
  const choToi = rows.filter((r) => r.toi_duyet);
  const ids = [...chon].map(Number);
  const chonDuocDuyet = ids.length > 0 && ids.every((i) => rows.find((r) => r.id === i)?.toi_duyet);
  const lamMoi = () => { setChon(new Set()); qc.invalidateQueries({ queryKey: ["do-pha"] }); };
  const duyet = async (dongY: boolean, lyDo?: string) => {
    try { const k = await api.post<{ so_dong: number }>("/do-pha/duyet", { ky, ids, dong_y: dongY, ly_do: lyDo });
      toast(`${dongY ? "Đã duyệt" : "Đã từ chối"} ${k.so_dong} khoản${dongY ? `. ${sau}` : ""}`); setTam(null); lamMoi(); }
    catch (e) { toast(loiVN(e)); }
  };
  const sum = (tt: string) => rows.filter((r) => r.trang_thai === tt).reduce((s, r) => s + r.so_tien, 0);
  return (
    <div className="gd-p">
      <div className="g5" style={{ marginBottom: 10 }}>
        <Kpi l="Chờ duyệt" v={tien(sum("cho_duyet"))} s={`${rows.filter((r) => r.trang_thai === "cho_duyet").length} khoản`} cls="cam" />
        <Kpi l="Chờ bạn duyệt" v={String(choToi.length)} s="khoản trong mức của bạn" cls={choToi.length ? "red" : ""} />
        <Kpi l="Đã duyệt" v={tien(sum("da_duyet"))} s="cộng vào di chuyển" cls="ok" />
        <Kpi l="Từ chối" v={tien(sum("tu_choi"))} />
      </div>
      <p className="ghichu" style={{ margin: "0 2px 8px" }}>Mức duyệt: {tenMuc(1)} — TNGS / Quản lý duyệt · {tenMuc(2)} — Quản lý duyệt · {tenMuc(3)} — Quản trị.
        Tiền đã duyệt cộng vào cột di chuyển của bảng lương (không nhân KPI).</p>
      <BangDemo<Dp> id="do-pha" dong={rows} tieuDe="Khoản đò phà" khoa={(r) => r.id} chon={d?.khoa ? undefined : chon} onChon={d?.khoa ? undefined : setChon}
        soDongTrang={[20, 50, 100]} tenFile={`do-pha-${ky}`}
        cot={[
          { k: "ca_id", l: "Mã ca", t: "text", m: "title" },
          { k: "ktv_id", l: "KTV / CTV / Trạm", t: "set", m: "sub", v: (r) => r.ktv_id },
          { k: "so_tien", l: "Số tiền", t: "num", al: "r", m: "amt", r: (r) => <b>{tien(r.so_tien)}</b> },
          { k: "muc", l: "Mức duyệt", t: "set", v: (r) => tenMuc(r.muc) },
          { k: "trang_thai", l: "Trạng thái", t: "set", m: "badge", v: (r) => TT[r.trang_thai][0],
            r: (r) => <span className={`badge ${TT[r.trang_thai][1]}`}>{TT[r.trang_thai][0]}{r.toi_duyet ? " · chờ bạn" : ""}</span> },
          { k: "mo_ta", l: "Mô tả", t: "text", r: (r) => <span className="o-gon" title={r.mo_ta ?? ""}>{r.mo_ta ?? ""}</span> },
          { k: "bang_chung", l: "Bằng chứng", t: "text", r: (r) => (r.bang_chung && /^https?:\/\//.test(r.bang_chung)
            ? <a className="lnk" href={r.bang_chung} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>Xem ảnh ↗</a> : r.bang_chung ?? "") },
          { k: "nhom", l: "Bảng", t: "set", v: (r) => (r.nhom === "DH" ? "Điều hoà" : "Lọc nước") },
          { k: "tao_boi", l: "Người khai", t: "set", m: "meta", v: (r) => r.tao_boi },
          { k: "tao_luc", l: "Khai lúc", t: "date", v: (r) => r.tao_luc.slice(0, 10), r: (r) => gioDu(r.tao_luc) },
          { k: "duyet_boi", l: "Duyệt bởi", t: "set", v: (r) => r.duyet_boi ?? "" },
          { k: "ly_do_tu_choi", l: "Lý do từ chối", t: "text" },
        ]}
        chanCot={(rs) => ({ so_tien: tien(rs.reduce((s, x) => s + x.so_tien, 0)) })}
        trong={q.isLoading ? "Đang tải…" : "Kỳ này chưa có khoản đò phà"} />
      {!d?.khoa && <ThanhViec buoc={chon.size ? `Đã chọn ${chon.size} khoản` : "Tiền đò phà"} buocXanh={chon.size > 0} vaiTro={<VaiTroToi />}
        moTa={chon.size ? (chonDuocDuyet ? "Duyệt hoặc từ chối (có lý do)" : "Có khoản đã xử lý hoặc vượt mức bạn được duyệt") : choToi.length ? `${choToi.length} khoản đang chờ bạn duyệt` : "Khai theo mã ca, kèm link ảnh vé / biên lai"}
        chinh={chon.size && chonDuocDuyet ? { label: "Duyệt", onClick: () => duyet(true) } : d?.duoc_khai ? { label: "+ Khai đò phà", onClick: () => setTam("khai") } : null}
        phu={chon.size ? [...(chonDuocDuyet ? [{ label: "Từ chối…", onClick: () => setTam("tu_choi"), nguyHiem: true }] : []), { label: "Bỏ chọn", onClick: () => setChon(new Set()) }]
          : choToi.length ? [{ label: `Chọn ${choToi.length} khoản chờ tôi`, onClick: () => setChon(new Set(choToi.map((r) => r.id))) }] : []} />}
      {tam === "khai" && <TamKhai ky={ky!} onClose={() => setTam(null)} onXong={() => { setTam(null); lamMoi(); }} />}
      {tam === "tu_choi" && <TamTuChoi n={ids.length} onClose={() => setTam(null)} onOk={(l) => duyet(false, l)} />}
    </div>
  );
}

function TamKhai({ ky, onClose, onXong }: { ky: string; onClose: () => void; onXong: () => void }) {
  const toast = useToast();
  const [g, setG] = useState({ ca_id: "", so_tien: "", mo_ta: "", bang_chung: "" });
  const ok = async () => {
    try { const k = await api.post<{ muc: number }>("/do-pha/khai", { ky, ...g }); toast(`Đã khai — chờ duyệt mức ${k.muc}`); onXong(); } catch (e) { toast(loiVN(e)); }
  };
  return (
    <TamTruot tieuDe="Khai tiền đò phà" onClose={onClose} nutOk="Gửi duyệt" onOk={ok}>
      <div className="form-luoi">
        <label>Mã ca<input value={g.ca_id} onChange={(e) => setG({ ...g, ca_id: e.target.value })} placeholder="vd SC0000000001" /></label>
        <label>Số tiền<input inputMode="numeric" value={g.so_tien} onChange={(e) => setG({ ...g, so_tien: e.target.value })} placeholder="vd 40000" /></label>
        <label style={{ gridColumn: "1 / -1" }}>Mô tả<input value={g.mo_ta} onChange={(e) => setG({ ...g, mo_ta: e.target.value })} placeholder="vd Đò Cát Lái 2 lượt" /></label>
        <label style={{ gridColumn: "1 / -1" }}>Link ảnh vé / biên lai<input value={g.bang_chung} onChange={(e) => setG({ ...g, bang_chung: e.target.value })} placeholder="https://…" /></label>
      </div>
      <p className="ghichu">KTV / bảng lương (lọc nước hay điều hoà) lấy theo mã ca. Mức duyệt tự xác định theo số tiền. Mọi lần khai / duyệt ghi nhật ký.</p>
    </TamTruot>
  );
}

function TamTuChoi({ n, onClose, onOk }: { n: number; onClose: () => void; onOk: (lyDo: string) => void }) {
  const toast = useToast();
  const [l, setL] = useState("");
  return (
    <TamTruot tieuDe={`Từ chối ${n} khoản`} onClose={onClose} nutOk="Từ chối" okCls="warn" onOk={() => (l.trim() ? onOk(l) : toast("Cần nhập lý do"))}>
      <div className="form-luoi"><label>Lý do (bắt buộc)<input value={l} onChange={(e) => setL(e.target.value)} placeholder="vd ảnh vé không đúng ngày" /></label></div>
    </TamTruot>
  );
}
