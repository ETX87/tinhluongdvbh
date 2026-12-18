import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, loiVN } from "../api/client";
import { BangDemo } from "../gd/Bang";
import { Kpi } from "../gd/Khoi";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { VaiTroToi, useQuyen } from "../lib/quyen";
import { gioDu, kyNhan, tien, useKy } from "../lib/ky";

interface Dong { ktv_id: string; loai: string | null; ten: string | null; email: string | null; mien: string | null; ma_ns: string | null; thuc_linh: number;
  da_chi: number | null; ngay_chi: string | null; chung_tu: string | null; ghi_boi: string | null; ghi_luc: string | null; lech: boolean }
interface Dl { rows: Dong[]; khoa: boolean }
const homNay = () => new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);

/** Chi tra (M1): ghi nhan da chi tung nguoi; ky khoa sau moc "Chi · khoa ky". Quyen: Lam luong, HCNS. */
export default function ChiTra() {
  const { ky } = useKy();
  const { chi, me } = useQuyen();
  const qc = useQueryClient();
  const toast = useToast();
  const [chon, setChon] = useState<Set<string | number>>(new Set());
  const [tam, setTam] = useState<null | "ghi" | "bo">(null);
  const q = useQuery({ queryKey: ["chi-tra", ky], queryFn: () => api.get<Dl>(`/chi-tra?ky=${ky}`), enabled: !!ky });
  const d = q.data, rows = d?.rows ?? [];
  useThanhTren({ tieuDe: "Chi trả", phu: ky ? kyNhan(ky) + (d?.khoa ? " · đã khoá" : "") : undefined }, [ky, d?.khoa]);
  const daChi = rows.filter((r) => r.da_chi != null), chua = rows.filter((r) => r.da_chi == null && r.thuc_linh > 0), lech = rows.filter((r) => r.lech);
  const ids = [...chon].map(String);
  const lamMoi = () => { setChon(new Set()); qc.invalidateQueries({ queryKey: ["chi-tra"] }); };
  const duocBo = chi && (!d?.khoa || me?.vai_tro === "Admin");
  return (
    <div className="gd-p">
      <div className="g5" style={{ marginBottom: 10 }}>
        <Kpi l="Phải chi" v={tien(rows.reduce((s, r) => s + Math.max(r.thuc_linh, 0), 0))} s={`${rows.filter((r) => r.thuc_linh > 0).length} người`} />
        <Kpi l="Đã chi" v={tien(daChi.reduce((s, r) => s + (r.da_chi ?? 0), 0))} s={`${daChi.length} người`} cls="ok" />
        <Kpi l="Chưa chi" v={tien(chua.reduce((s, r) => s + r.thuc_linh, 0))} s={`${chua.length} người`} cls={chua.length ? "cam" : ""} />
        <Kpi l="Lệch sau khi chi" v={String(lech.length)} s="lương tính lại sau lúc ghi chi" cls={lech.length ? "red" : ""} />
      </div>
      <p className="ghichu" style={{ margin: "0 2px 8px" }}>Ghi nhận đã chi theo ngày + số chứng từ (số tiền = tổng thực lĩnh lúc ghi). Khi đánh dấu mốc <b>Chi · khoá kỳ</b>,
        mọi sửa đổi của kỳ (tính lương, rà, khoản, đò phà, mail…) bị chặn; chỉ Quản trị bỏ khoá được.</p>
      <BangDemo<Dong> id="chi-tra" dong={rows} tieuDe="Chi trả" khoa={(r) => r.ktv_id} chon={chi ? chon : undefined} onChon={chi ? setChon : undefined}
        soDongTrang={[50, 100, 200]} tenFile={`chi-tra-${ky}`}
        cot={[
          { k: "ktv_id", l: "ID", t: "text", m: "title", v: (r) => `${r.ktv_id} ${r.ten ?? ""}`, r: (r) => <span><b>{r.ktv_id}</b> <span className="ghichu">{r.ten ?? ""}</span></span> },
          { k: "loai", l: "Loại", t: "set", m: "badge", v: (r) => r.loai ?? "" },
          { k: "mien", l: "Miền", t: "set", v: (r) => r.mien ?? "" },
          { k: "thuc_linh", l: "Thực lĩnh", t: "num", al: "r", m: "amt", r: (r) => <b>{tien(r.thuc_linh)}</b> },
          { k: "tt", l: "Trạng thái", t: "set", v: (r) => (r.da_chi == null ? (r.thuc_linh > 0 ? "Chưa chi" : "Không phải chi") : r.lech ? "Đã chi · lệch" : "Đã chi"),
            r: (r) => r.da_chi == null ? <span className={`badge ${r.thuc_linh > 0 ? "b-warn" : ""}`}>{r.thuc_linh > 0 ? "Chưa chi" : "Không phải chi"}</span>
              : <span className={`badge ${r.lech ? "b-err" : "b-ok"}`}>{r.lech ? `Đã chi ${tien(r.da_chi)} · lệch` : "Đã chi"}</span> },
          { k: "ngay_chi", l: "Ngày chi", t: "date", v: (r) => r.ngay_chi ?? "" },
          { k: "chung_tu", l: "Chứng từ", t: "text", v: (r) => r.chung_tu ?? "" },
          { k: "ma_ns", l: "Mã NS", t: "text", v: (r) => r.ma_ns ?? "" },
          { k: "email", l: "Email", t: "text", m: "meta", v: (r) => r.email ?? "" },
          { k: "ghi_boi", l: "Ghi bởi", t: "set", v: (r) => r.ghi_boi ?? "", r: (r) => (r.ghi_boi ? <span title={r.ghi_luc ? gioDu(r.ghi_luc) : ""}>{r.ghi_boi}</span> : "") },
        ]}
        chanCot={(rs) => ({ thuc_linh: tien(rs.reduce((s, x) => s + x.thuc_linh, 0)) })}
        trong={q.isLoading ? "Đang tải…" : "Kỳ này chưa tính lương"} />
      {chi && <ThanhViec buoc={chon.size ? `Đã chọn ${chon.size} người` : d?.khoa ? "Kỳ đã khoá" : "Chi trả"} buocXanh={chon.size > 0} vaiTro={<VaiTroToi />}
        moTa={chon.size ? "Ghi nhận đã chi (ngày + chứng từ) hoặc bỏ ghi nhận có lý do" : chua.length ? `${chua.length} người chưa ghi nhận chi` : "Đã ghi nhận đủ"}
        chinh={chon.size ? { label: "Ghi nhận đã chi…", onClick: () => setTam("ghi") } : chua.length ? { label: `Chọn ${chua.length} người chưa chi`, onClick: () => setChon(new Set(chua.map((r) => r.ktv_id))) } : null}
        phu={chon.size ? [...(duocBo ? [{ label: "Bỏ ghi nhận…", onClick: () => setTam("bo"), nguyHiem: true }] : []), { label: "Bỏ chọn", onClick: () => setChon(new Set()) }] : []} />}
      {tam === "ghi" && <TamGhi ky={ky!} ids={ids} rows={rows} onClose={() => setTam(null)} onXong={() => { setTam(null); lamMoi(); }} />}
      {tam === "bo" && <TamBo ky={ky!} ids={ids} onClose={() => setTam(null)} onXong={() => { setTam(null); lamMoi(); }} />}
    </div>
  );
}

function TamGhi({ ky, ids, rows, onClose, onXong }: { ky: string; ids: string[]; rows: Dong[]; onClose: () => void; onXong: () => void }) {
  const toast = useToast();
  const [g, setG] = useState({ ngay_chi: homNay(), chung_tu: "" });
  const tong = rows.filter((r) => ids.includes(r.ktv_id)).reduce((s, r) => s + r.thuc_linh, 0);
  const ok = async () => {
    try { const k = await api.post<{ so_nguoi: number }>("/chi-tra/ghi", { ky, ktv_ids: ids, ...g }); toast(`Đã ghi nhận chi ${k.so_nguoi} người`); onXong(); } catch (e) { toast(loiVN(e)); }
  };
  return (
    <TamTruot tieuDe={`Ghi nhận đã chi · ${ids.length} người · ${tien(tong)}`} onClose={onClose} nutOk="Ghi nhận" onOk={ok}>
      <div className="form-luoi">
        <label>Ngày chi<input type="date" value={g.ngay_chi} onChange={(e) => setG({ ...g, ngay_chi: e.target.value })} /></label>
        <label>Số chứng từ / UNC<input value={g.chung_tu} onChange={(e) => setG({ ...g, chung_tu: e.target.value })} placeholder="vd UNC 15/01 lô 1" /></label>
      </div>
      <p className="ghichu">Số tiền ghi = tổng thực lĩnh hiện tại của từng người. Nếu sau đó lương được tính lại, dòng sẽ báo "lệch".</p>
    </TamTruot>
  );
}
function TamBo({ ky, ids, onClose, onXong }: { ky: string; ids: string[]; onClose: () => void; onXong: () => void }) {
  const toast = useToast();
  const [l, setL] = useState("");
  const ok = async () => {
    if (!l.trim()) return toast("Cần nhập lý do");
    try { const k = await api.post<{ so_nguoi: number }>("/chi-tra/bo", { ky, ktv_ids: ids, ly_do: l }); toast(`Đã bỏ ghi nhận ${k.so_nguoi} người`); onXong(); } catch (e) { toast(loiVN(e)); }
  };
  return (
    <TamTruot tieuDe={`Bỏ ghi nhận chi · ${ids.length} người`} onClose={onClose} nutOk="Bỏ ghi nhận" okCls="warn" onOk={ok}>
      <div className="form-luoi"><label>Lý do (bắt buộc)<input value={l} onChange={(e) => setL(e.target.value)} placeholder="vd ghi nhầm người" /></label></div>
    </TamTruot>
  );
}
