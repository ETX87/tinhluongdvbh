/** So quy trinh: bang moi buoc cua ky + tam dien giai 1 buoc (BRD thiet-ke/minh-bach-tung-buoc.html). Noi dung va cach tinh dung han: backend lib/quyTrinh.ts */
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { BangDemo } from "../gd/Bang";
import { TamTruot } from "../gd/ThanhTren";
import { gioDu, ngayDu } from "../lib/ky";

export interface BuocKy {
  k: string; l: string; moc: string; moc_so: number; moc_ten: string; cach: string; anh_huong: string; tre: string; man: string; truoc: string | null; sau: string | null;
  so: string; con: number; tt: "xong" | "dang" | "qua" | "chua"; kieu: "may" | "nguoi" | "tep" | "chua"; boi: string | null; cap_nhat: string | null; ly_do: string | null;
  vai: { l: string; nguoi: string[] }[]; han: string; xong_luc: string | null; cham: string | null; som: string | null; may_chot_thay: number; ghi_chu: string | null;
  vao: { l: string; o_dau: string; duong: string | null; ai: string; luc: string | null; thieu: string | null }[];
}
export interface QuyTrinh { ky: string; luc: string; khoa: boolean; tep: boolean; dang_tinh: boolean; moc: { k: string; han: string; xong_luc: string | null; cham: string | null }[]; buoc: BuocKy[] }
interface LanDoi { luc: string; boi: string; viec: string; truoc: string | null; sau: string | null; vi_sao: string | null }

export const useQuyTrinh = (ky: string | null) => useQuery({ queryKey: ["quy-trinh", ky], queryFn: () => api.get<QuyTrinh>(`/ky/${ky}/quy-trinh`), enabled: !!ky });

const soN = (x: number) => x.toLocaleString("vi-VN");
/** nguoi giu viec: ten that neu da co tai khoan, chua co thi ghi vai tro */
export const tenGiu = (b: BuocKy) => b.vai.map((v) => (v.nguoi.length ? (v.nguoi.length > 2 ? `${v.nguoi.length} ${v.l.toLowerCase()}` : v.nguoi.join(", ")) : v.l)).join(" · ");
const conNgay = (han: string, luc: string) => Math.round((Date.parse(han) - Date.parse(luc.slice(0, 10))) / 86_400_000);
/** [chu, mau, nhom de loc] */
export function tinhTrang(b: BuocKy, luc: string): [string, string, string] {
  if (b.tt === "xong") return b.cham ? [`Xong, chậm ${b.cham}`, "b-warn", "Xong, chậm hạn"] : ["Xong đúng hạn", "b-ok", "Xong đúng hạn"];
  if (b.tt === "qua") return b.may_chot_thay ? [`Quá hạn, máy chốt thay ${soN(b.may_chot_thay)} ca`, "b-err", "Đang quá hạn"] : [`Chậm ${b.cham}`, "b-err", "Đang quá hạn"];
  const d = conNgay(b.han, luc);
  return b.tt === "dang" ? [d <= 0 ? "Hạn hôm nay" : `Còn ${d} ngày`, "b-warn", "Đang làm, còn hạn"] : ["Chưa tới", "", "Chưa tới"];
}
const DO_AI: Record<BuocKy["kieu"], [string, string]> = { may: ["Máy tính", "b-info"], nguoi: ["Người chốt", "b-ok"], tep: ["Theo file làm tay", "b-ok"], chua: ["Chưa ai làm", ""] };

export function BangBuoc({ ds, ky, bam }: { ds: BuocKy[]; ky: string; bam: (k: string) => void }) {
  const luc = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
  return <div style={{ marginTop: 10 }}><BangDemo<BuocKy> id="buoc-ky" dong={ds} tieuDe="Các bước tính lương" khoa={(r) => r.k} bam={(r) => bam(r.k)} lenTren={false} noq tenFile={`quy-trinh-${ky}`}
    cot={[
      { k: "k", l: "Bước", t: "text", m: "sub", r: (r) => <b className="tnum">{r.k}</b> },
      { k: "l", l: "Tên", t: "text", m: "title", r: (r) => <b>{r.l}</b> },
      { k: "moc_ten", l: "Mốc", t: "set", v: (r) => `${r.moc_so} ${r.moc_ten}` },
      { k: "so", l: "Số đang hiện", t: "text", m: "meta" },
      { k: "kieu", l: "Do ai", t: "set", v: (r) => (r.kieu === "nguoi" && r.boi ? r.boi : DO_AI[r.kieu][0]), r: (r) => <span className={`badge ${DO_AI[r.kieu][1]}`} title={r.cap_nhat ? gioDu(r.cap_nhat) : undefined}>{r.kieu === "nguoi" && r.boi ? r.boi : DO_AI[r.kieu][0]}</span> },
      { k: "vai", l: "Chịu trách nhiệm", t: "set", v: (r) => r.vai.map((v) => v.l), r: (r) => tenGiu(r), x: (r) => tenGiu(r) },
      { k: "han", l: "Hạn", t: "date" },
      { k: "tt", l: "Tình trạng", t: "set", m: "badge", v: (r) => tinhTrang(r, luc)[2], r: (r) => { const [c, m] = tinhTrang(r, luc); return <span className={`badge ${m}`}>{c}</span>; }, x: (r) => tinhTrang(r, luc)[0] },
    ]} /></div>;
}

/** Tam dien giai 1 buoc: buoc may / tinh tu dau / ai quyet / may hay nguoi / luc nao / ly do / ai chiu trach nhiem / han / cham bao lau */
export function TamBuoc({ qt, buoc, onDoi, onClose, moc }: { qt: QuyTrinh; buoc: string; onDoi: (k: string) => void; onClose: () => void; moc?: { l: string; xong_luc: string | null; xong_boi: string | null; ghi_chu: string | null; bo?: () => void } | null }) {
  const nav = useNavigate(), i = qt.buoc.findIndex((x) => x.k === buoc), b = qt.buoc[i], [mo, setMo] = useState(false);
  const ls = useQuery({ queryKey: ["quy-trinh", qt.ky, buoc], queryFn: () => api.get<{ lich_su: LanDoi[] }>(`/ky/${qt.ky}/quy-trinh/${buoc}`), enabled: mo && !!b });
  if (!b) return null;
  const cung = qt.buoc.filter((x) => x.moc === b.moc), [tt, mauTt] = tinhTrang(b, qt.luc), di = (d: string) => { onClose(); nav(`${d}?ky=${qt.ky}`); };
  const dau = b.kieu === "may" ? <><b>Số đang hiện do MÁY tính</b>{b.cap_nhat && <>, lúc {gioDu(b.cap_nhat)}</>}.</> : b.kieu === "nguoi" ? <><b>Do NGƯỜI chốt: {b.boi ?? "—"}</b>{b.cap_nhat && <>, lúc {gioDu(b.cap_nhat)}</>}.</> : b.kieu === "tep" ? <><b>Lấy từ file lương làm tay đã chốt</b>, nạp lúc {gioDu(b.cap_nhat)}.</> : <><b>Chưa ai làm bước này.</b></>;
  return (
    <TamTruot tieuDe={`Bước ${b.k} · ${b.l}`} onClose={onClose} rong={680}
      ft={<><button className="btn" disabled={i <= 0} onClick={() => onDoi(qt.buoc[i - 1].k)}>‹ Bước trước</button><button className="btn" disabled={i >= qt.buoc.length - 1} onClick={() => onDoi(qt.buoc[i + 1].k)}>Bước sau ›</button><span style={{ flex: 1 }} /><button className="btn pri" onClick={() => di(b.man)}>Mở màn xử lý</button></>}>
      <div className="qt">
        <p className="muted nho">Mốc {b.moc_so} / 8 {b.moc_ten} · bước thứ {i + 1} / {qt.buoc.length}{b.truoc && <> · trước: {b.truoc}</>}{b.sau && <> · sau: {b.sau}</>}</p>
        {cung.length > 1 && <div className="tabs-b" role="tablist">{cung.map((x) => <button key={x.k} role="tab" aria-selected={x.k === b.k} className={x.k === b.k ? "on" : ""} onClick={() => onDoi(x.k)}><i className={x.tt} />{x.k} {x.l}</button>)}</div>}
        <div className={`dau ${b.kieu}`}><div>{dau} <b>{b.so}</b></div>{b.ly_do && <div>Lý do: {b.ly_do}</div>}{b.ghi_chu && <div className="nho">{b.ghi_chu}</div>}</div>
        <h4>Tính từ chỉ số nào</h4>
        <div className="vao"><div className="h"><span>Chỉ số</span><span>Lấy ở đâu</span><span>Ai quyết định</span><span>Cập nhật</span></div>
          {b.vao.map((v) => { const noi = /^Bước ([\d.]+)$/.exec(v.o_dau)?.[1]; return <div className="d" key={v.l}><b>{v.l}</b>
            <span>{noi ? <button className="lnk" onClick={() => onDoi(noi)}>{v.o_dau} ›</button> : v.duong ? <button className="lnk" onClick={() => di(v.duong!)}>{v.o_dau} ›</button> : v.o_dau}</span>
            <span>{noi ? ((x) => (x ? tenGiu(x) : ""))(qt.buoc.find((x) => x.k === noi)) : v.ai}</span>
            <span>{v.luc ? gioDu(v.luc) : v.thieu ? null : <span className="muted">chưa có</span>}{v.thieu && <span className="badge b-warn">{v.thieu}</span>}</span></div>; })}</div>
        <dl>
          <dt>Cách tính</dt><dd>{b.cach}</dd>
          <dt>Ảnh hưởng tới</dt><dd>{b.anh_huong}</dd>
          <dt>Chịu trách nhiệm</dt><dd>{b.vai.map((v, j) => <span key={v.l}>{j > 0 && " · "}<b>{v.l}</b>: {v.nguoi.length ? v.nguoi.join(", ") : <span className="so-duong">chưa có tài khoản</span>}</span>)}</dd>
          <dt>Hạn</dt><dd>{ngayDu(b.han)}{b.xong_luc && <> · xong {gioDu(b.xong_luc)}{b.som && <>, sớm {b.som}</>}</>} <span className={`badge ${mauTt}`}>{tt}</span></dd>
          <dt>Nếu trễ hoặc thiếu</dt><dd>{b.tre}</dd>
          {moc?.xong_luc && <><dt>Mốc {b.moc_ten}</dt><dd>Đánh dấu xong {gioDu(moc.xong_luc)} · {moc.xong_boi}{moc.ghi_chu && <> · {moc.ghi_chu}</>} {moc.bo && <button className="btn sm" onClick={moc.bo}>Bỏ đánh dấu mốc</button>}</dd></>}
        </dl>
        <button className="lnk" onClick={() => setMo(!mo)}>{mo ? "▴ Thu gọn lịch sử" : "▾ Lịch sử thay đổi"}</button>
        {mo && (ls.data ? ls.data.lich_su.length ? <div className="ls">{ls.data.lich_su.map((x, j) => <div key={j}><span className="tnum">{gioDu(x.luc)}</span><div><b>{x.boi}</b> · {x.viec}{x.sau && <div>{x.truoc && x.truoc !== x.sau ? <>{x.truoc} → <b>{x.sau}</b></> : x.sau}</div>}{x.vi_sao && <div className="muted">Vì sao: {x.vi_sao}</div>}</div></div>)}</div>
          : <p className="muted">Kỳ này chưa có lần thay đổi nào ở bước này.</p> : <p className="muted">{ls.isError ? "Chưa tải được lịch sử, bấm lại để thử." : "Đang tải…"}</p>)}
      </div>
    </TamTruot>
  );
}
