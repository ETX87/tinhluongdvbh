import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { api, loiVN } from "../api/client";
import { BangDemo } from "../gd/Bang";
import { Kpi } from "../gd/Khoi";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { useQuyen, VaiTroToi } from "../lib/quyen";
import { gioDu, kyNhan, useKy } from "../lib/ky";

interface Thu { id: number; dot: string; ky: string; loai: string; ktv_id: string | null; den: string; ten: string | null; tieu_de: string; hen_gio: string;
  trang_thai: string; so_lan: number; loi: string | null; gui_luc: string | null; che_do: string | null; tao_boi: string }
interface TrangThai { ket_noi: { email: string; ket_noi_boi: string; ket_noi_luc: string } | null; che_do: "thu" | "that"; loai: Record<string, string> }
const TT: Record<string, [string, string]> = { cho: ["Chờ gửi", "b-warn"], da_gui: ["Đã gửi", "b-ok"], loi: ["Lỗi", "b-err"], huy: ["Đã huỷ", ""] };
const KET_NOI: Record<string, string> = { ok: "Đã kết nối hộp thư gửi", loi_state: "Kết nối lỗi (phiên hết hạn) — thử lại", loi_token: "Google từ chối đổi mã — thử lại",
  thieu_refresh: "Google không trả quyền dùng lâu dài — thử lại và bấm Cho phép", thieu_quyen_gui: "Chưa tick quyền gửi mail — thử lại và cho phép gửi mail", loi_email: "Không đọc được địa chỉ hộp thư" };

/** Hop thu gui: ket noi Gmail, hang doi mail, gui lai / huy. */
export default function HopThu() {
  const { ky } = useKy();
  const { quanTri, nhap } = useQuyen();
  const qc = useQueryClient();
  const toast = useToast();
  const [sp, setSp] = useSearchParams();
  const [chon, setChon] = useState<Set<string | number>>(new Set());
  const [xem, setXem] = useState<Thu | null>(null);
  const tt = useQuery({ queryKey: ["gmail-tt"], queryFn: () => api.get<TrangThai>("/gmail/trang-thai") });
  const q = useQuery({ queryKey: ["mail", ky], queryFn: () => api.get<{ rows: Thu[]; loai: Record<string, string> }>(`/mail${ky ? `?ky=${ky}` : ""}`), enabled: !!ky, refetchInterval: 15_000 });
  const rows = q.data?.rows ?? [], L = q.data?.loai ?? {};
  useThanhTren({ tieuDe: "Hộp thư gửi", phu: ky ? kyNhan(ky) : undefined }, [ky]);
  useEffect(() => { const k = sp.get("ket_noi"); if (k) { toast(KET_NOI[k] ?? k); const n = new URLSearchParams(sp); n.delete("ket_noi"); setSp(n, { replace: true }); qc.invalidateQueries({ queryKey: ["gmail-tt"] }); } }, [sp]);
  const lamMoi = () => { setChon(new Set()); qc.invalidateQueries({ queryKey: ["mail"] }); };
  const goi = async (duong: string, body: unknown, tb: (k: any) => string) => { try { const k = await api.post<any>(duong, body); toast(tb(k)); lamMoi(); } catch (e) { toast(loiVN(e)); } };
  const dem = (t: string) => rows.filter((r) => r.trang_thai === t).length;
  const k = tt.data?.ket_noi;
  const ids = [...chon].map(Number);
  return (
    <div className="gd-p">
      <div className="card" style={{ marginBottom: 10, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 220 }}>
          <b>Hộp thư gửi:</b> {k ? <><span className="badge b-ok">{k.email}</span> <span className="muted" style={{ fontSize: 12.5 }}>kết nối bởi {k.ket_noi_boi} · {gioDu(k.ket_noi_luc)}</span></>
            : <span className="badge b-err">Chưa kết nối</span>}
          <div style={{ fontSize: 12.5, marginTop: 4 }}>{tt.data?.che_do === "that"
            ? <span className="so-duong"><b>Chế độ GỬI THẬT</b> — mail đi tới người nhận.</span>
            : <span className="muted"><b>Chế độ thử</b> — app xếp hàng và đánh dấu như đã gửi nhưng <b>không gửi mail nào</b>. Bật gửi thật bằng biến MAIL_CHE_DO=that.</span>}</div>
        </div>
        {quanTri && <a className="btn" href="/api/gmail/ket-noi">{k ? "Kết nối lại" : "Kết nối Gmail"}</a>}
      </div>
      <div className="g5" style={{ marginBottom: 10 }}>
        <Kpi l="Chờ gửi" v={String(dem("cho"))} cls="cam" /><Kpi l="Đã gửi" v={String(dem("da_gui"))} cls="ok" />
        <Kpi l="Lỗi" v={String(dem("loi"))} cls={dem("loi") ? "red" : ""} /><Kpi l="Đã huỷ" v={String(dem("huy"))} />
      </div>
      <BangDemo<Thu> id="hop-thu" dong={rows} tieuDe="Mail" khoa={(r) => r.id} chon={nhap ? chon : undefined} onChon={nhap ? setChon : undefined} bam={(r) => setXem(r)}
        soDongTrang={[20, 50, 100, 500]} tenFile={`hop-thu-${ky}`}
        cot={[
          { k: "ten", l: "Người nhận", t: "text", m: "title", v: (r) => r.ten ?? r.ktv_id ?? r.den },
          { k: "den", l: "Email", t: "text", m: "sub" },
          { k: "loai", l: "Loại", t: "set", v: (r) => L[r.loai] ?? r.loai },
          { k: "trang_thai", l: "Trạng thái", t: "set", m: "badge", v: (r) => TT[r.trang_thai]?.[0] ?? r.trang_thai,
            r: (r) => <span className={`badge ${TT[r.trang_thai]?.[1] ?? ""}`}>{TT[r.trang_thai]?.[0] ?? r.trang_thai}{r.che_do === "thu" ? " (thử)" : ""}</span> },
          { k: "hen_gio", l: "Hẹn gửi", t: "date", m: "meta", v: (r) => r.hen_gio.slice(0, 10), r: (r) => gioDu(r.hen_gio) },
          { k: "gui_luc", l: "Gửi lúc", t: "date", v: (r) => r.gui_luc?.slice(0, 10) ?? "", r: (r) => gioDu(r.gui_luc) },
          { k: "so_lan", l: "Số lần thử", t: "num", al: "r" },
          { k: "loi", l: "Lỗi", t: "text", r: (r) => <span className="o-gon so-duong" title={r.loi ?? ""}>{r.loi ?? ""}</span> },
          { k: "ktv_id", l: "ID", t: "text" },
          { k: "dot", l: "Đợt", t: "set", v: (r) => r.dot },
          { k: "tao_boi", l: "Lên lịch bởi", t: "set", v: (r) => r.tao_boi },
        ]}
        anMacDinh={["ktv_id", "dot", "tao_boi", "so_lan"]}
        trong={q.isLoading ? "Đang tải…" : "Chưa có mail nào — lên lịch ở màn Bảng lương"} />
      {nhap && <ThanhViec buoc={chon.size ? `Đã chọn ${chon.size} mail` : "Hộp thư gửi"} buocXanh={chon.size > 0} vaiTro={<VaiTroToi />}
        moTa={chon.size ? "Gửi lại mail lỗi / đã huỷ, hoặc huỷ mail đang chờ" : "Mail tự gửi mỗi phút khi tới giờ hẹn · bấm 1 dòng để xem nội dung"}
        chinh={chon.size ? { label: "Gửi lại", onClick: () => goi("/mail/gui-lai", { ids }, (k) => `Đã xếp lại ${k.so_thu} mail`) }
          : { label: "Gửi thử cho tôi", onClick: () => goi("/mail/gui-thu", {}, (k) => k.gui ? `Đã gửi mail thử${k.che_do === "thu" ? " (chế độ thử — không gửi thật)" : " — kiểm tra hộp thư của bạn"}` : `Lỗi: ${k.bo_qua ?? "xem cột Lỗi"}`) }}
        phu={chon.size ? [{ label: "Huỷ mail chờ", onClick: () => goi("/mail/huy", { ids }, (k) => `Đã huỷ ${k.so_thu} mail`), nguyHiem: true }, { label: "Bỏ chọn", onClick: () => setChon(new Set()) }]
          : [{ label: "Xử lý hàng đợi ngay", onClick: () => goi("/mail/xu-ly-ngay", {}, (k) => `Đã gửi ${k.gui} · lỗi ${k.loi}${k.bo_qua ? ` · ${k.bo_qua}` : ""}`) }]} />}
      {xem && <TamTruot tieuDe={xem.tieu_de} onClose={() => setXem(null)} rong={680}>
        <div className="muted" style={{ fontSize: 12.5, marginBottom: 8 }}>Tới {xem.den} · {TT[xem.trang_thai]?.[0]} · hẹn {gioDu(xem.hen_gio)}{xem.loi ? ` · lỗi: ${xem.loi}` : ""}</div>
        <iframe title="Nội dung mail" src={`/api/mail/${xem.id}/xem`} sandbox="" style={{ width: "100%", height: 560, border: 0, borderRadius: 14, background: "#f5f5f7" }} />
      </TamTruot>}
    </div>
  );
}

/** Tam "Len lich gui" - mo tu man Bang luong */
export function TamLenLich({ ky, loai, onClose }: { ky: string; loai: "tam_tinh_tram" | "phieu_luong"; onClose: () => void }) {
  const toast = useToast();
  const qc = useQueryClient();
  const [cach, setCach] = useState<"ngay" | "hen">("ngay");
  const [hen, setHen] = useState("");
  const [guiLai, setGuiLai] = useState(false);
  const q = useQuery({ queryKey: ["mail-xem-truoc", ky, loai], queryFn: () => api.post<any>("/mail/xem-truoc", { ky, loai }) });
  const d = q.data;
  const ten = loai === "tam_tinh_tram" ? "tạm tính cho trạm" : "phiếu lương CTV / Trạm";
  const ok = async () => {
    if (cach === "hen" && !hen) return toast("Chọn giờ hẹn gửi");
    try { const k = await api.post<any>("/mail/len-lich", { ky, loai, hen_gio: cach === "hen" ? hen : null, gui_lai: guiLai });
      toast(`Đã lên lịch ${k.so_thu} mail${cach === "ngay" ? " — đang gửi" : ` — gửi lúc ${gioDu(k.hen_gio)}`}`); qc.invalidateQueries({ queryKey: ["mail"] }); onClose(); }
    catch (e) { toast(loiVN(e)); }
  };
  const soGui = d ? (guiLai ? d.co_email : d.co_email - d.da_gui) : 0;
  return (
    <TamTruot tieuDe={`Gửi ${ten} — ${kyNhan(ky)}`} onClose={onClose} rong={720} nutOk={d?.chan ? undefined : `Lên lịch gửi ${soGui} mail`} onOk={ok}>
      {!d ? <div className="empty">{q.isLoading ? "Đang chuẩn bị…" : loiVN(q.error)}</div> : <>
        {d.chan && <div className="card so-duong" style={{ marginBottom: 10 }}><b>Chưa gửi được:</b> {d.chan}.</div>}
        {d.che_do === "thu" && <p className="ghichu"><b>Chế độ thử:</b> mail được xếp hàng và đánh dấu đã gửi nhưng không gửi thật.</p>}
        <div className="g3" style={{ marginBottom: 8 }}>
          <div className="box"><h4>Người nhận</h4><dl><dt>Có trong kỳ</dt><dd>{d.so_nguoi}</dd><dt>Có email</dt><dd>{d.co_email}</dd>
            <dt>Đã nhận / đang chờ</dt><dd>{d.da_gui}</dd><dt>Thiếu email</dt><dd className={d.thieu_email.length ? "red" : undefined}>{d.thieu_email.length}</dd></dl></div>
          <div className="box"><h4>Khi nào gửi</h4>
            <div className="seg" style={{ margin: "6px 0" }}>{(["ngay", "hen"] as const).map((x) => <button key={x} className={cach === x ? "on" : ""} onClick={() => setCach(x)}>{x === "ngay" ? "Gửi ngay" : "Hẹn giờ"}</button>)}</div>
            {cach === "hen" && <div className="form-luoi"><label>Giờ gửi<input type="datetime-local" value={hen} onChange={(e) => setHen(e.target.value)} /></label></div>}
            <label style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 13, marginTop: 6 }}><input type="checkbox" checked={guiLai} onChange={(e) => setGuiLai(e.target.checked)} /> Gửi lại cả người đã nhận</label>
          </div>
        </div>
        {d.thieu_email.length > 0 && <p className="ghichu so-duong">Thiếu / sai email (không gửi): {d.thieu_email.slice(0, 15).map((x: any) => x.ktv_id).join(", ")}{d.thieu_email.length > 15 ? ` +${d.thieu_email.length - 15}` : ""} — bổ sung email ở danh bạ KTV / CTV / Trạm.</p>}
        {d.mau && <><div className="muted" style={{ fontSize: 12.5, margin: "6px 0" }}>Xem trước (người đầu tiên — {d.mau.den}): <b>{d.mau.tieu_de}</b></div>
          <iframe title="Xem trước" srcDoc={d.mau.html} sandbox="" style={{ width: "100%", height: 460, border: 0, borderRadius: 14, background: "#f5f5f7" }} /></>}
      </>}
    </TamTruot>
  );
}
