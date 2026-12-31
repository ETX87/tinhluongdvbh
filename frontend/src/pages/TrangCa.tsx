import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
import { api, ApiLoi, loiVN } from "../api/client";
import { useMayTinh, useThanhTren, useToast } from "../gd/ThanhTren";
import { dsCaDuyet, duongCa, NutChep } from "../components/MaCa";
import { TamBuoc, useQuyTrinh } from "../components/QuyTrinh";
import { ThanhViec } from "../components/ThanhViec";
import { conViec, duocXuLy, useLamMoiCa, XuLyCa, type SuaCa } from "../components/XuLyCa";
import { useQuyen } from "../lib/quyen";
import { gioDu, kyNhan, ngayDu, useKy } from "../lib/ky";

type Tt = "may" | "tay" | "cho" | "thieu" | "chua";
interface Buoc { k: string; l: string; tt: Tt; tom: string; dong: [string, string][]; boi: string | null; luc: string | null; ly_do: string | null; viec: string | null; so: string; cham: string | null }
interface Ton { k: string; so: string; l: string; tt: "cho" | "thieu" | "chua"; vi_sao: string; giu: string; han: string; cham: string | null }
interface KetLuan { k: "co" | "tam" | "chua" | "rieng" | "trung" | "khac" | "bo"; dau: string; chu: string; ghi_chu: string | null }
/** ca bi bo luc lay du lieu: chi co ket luan, khong co buoc nao */
interface Bo { ky: string; id: string; bo: { ten_ly_do: string; gia_tri: string | null; hoan_thanh: string | null; luc: string }; ky_co: string[]; ket_luan: KetLuan; dvbh: string }
interface Dl { ket_luan: KetLuan; ton: Ton[]; bo?: undefined; ky: string; id: string; ktv_id: string | null; ten: string | null; san_pham: string | null; hoan_thanh: string | null; buoc: Buoc[]; con: number; may: number; tay: number; tien: number | null; trong_bang: boolean; tep: boolean; dang_tinh: boolean; sua: SuaCa;
  khoa: { luc: string; boi: string } | null; nhat_ky: { luc: string; nguoi: string; hanh_dong: string; ly_do: string | null }[]; dvbh: string }
const LAM: Record<string, [string, string]> = { nguoi: ["Xác nhận loại", "Xác nhận loại"], km: ["Nhập km", "Xem km"], cong_ca: ["Chọn công ca", "Chốt công ca"], danh_sach: ["Trả lời", "Trả lời"] };      // [thieu, can xem]
const TT: Record<Tt, [string, string, string]> = { may: ["M", "Máy chốt", "b-info"], tay: ["✓", "Người chốt", "b-ok"], cho: ["!", "Cần xem", "b-warn"], thieu: ["✕", "Thiếu", "b-err"], chua: ["", "Chưa tới", ""] };

/** 1 ca: dong dau tra loi co duoc tinh luong khong, roi buoc con ton, buoc da xong (BRD minh-bach-tung-buoc buoc 4). Trang thai buoc: backend lib/tienDoCa.ts */
export default function TrangCa() {
  const { id = "" } = useParams(), { ky, dat } = useKy(), nav = useNavigate(), quyen = useQuyen(), toast = useToast(), lamMoi = useLamMoiCa();
  const q = useQuery({ queryKey: ["ca-tien-do", ky, id], queryFn: () => api.get<Dl | Bo>(`/ca-tien-do?ky=${ky}&id=${encodeURIComponent(id)}`), enabled: !!ky, retry: false, refetchInterval: (x) => (x.state.data && !x.state.data.bo && x.state.data.dang_tinh ? 8000 : false) });
  const bo = q.data?.bo ? q.data : null, d = q.data && !q.data.bo ? q.data : undefined, mayTinh = useMayTinh(), loi = q.error instanceof ApiLoi ? q.error : null, kyCo = ((loi?.chiTiet as any)?.ky_co ?? []) as string[], kyBo = ((loi?.chiTiet as any)?.ky_bo ?? []) as string[];
  const [mo, setMo] = useState<string | null>(null), [het, setHet] = useState(false), [dienGiai, setDienGiai] = useState<string | null>(null), qt = useQuyTrinh(dienGiai ? ky : null).data;
  useEffect(() => { setMo(null); setDienGiai(null); }, [id, ky]);
  const dang = d?.buoc.find((b) => b.k === mo) ?? d?.buoc.find((b) => b.tt === "thieu") ?? d?.buoc.find((b) => b.tt === "cho") ?? null;
  const ds = dsCaDuyet(), i = ds.ids.indexOf(id), sang = (j: number) => ds.ids[j] && nav(duongCa(ds.ids[j], ky), { replace: true });
  useThanhTren({ tieuDe: `Ca ${id}`, phu: d ? [d.ktv_id, d.san_pham].filter(Boolean).join(" · ") : undefined, back: () => nav(ds.ve || `/ca?ky=${ky}`),
    sau: i >= 0 ? <span style={{ display: "flex", gap: 6, alignItems: "center", flex: "none" }}><button className="btn sm" disabled={i <= 0} onClick={() => sang(i - 1)}>‹ Ca trước</button><span className="muted tnum" style={{ fontSize: 12 }}>{(i + 1).toLocaleString("vi-VN")} / {ds.ids.length.toLocaleString("vi-VN")}</span><button className="btn sm" disabled={i >= ds.ids.length - 1} onClick={() => sang(i + 1)}>Ca sau ›</button></span> : undefined }, [id, d, ky, i]);
  // luu xong: het viec nguoi nay lam duoc -> tu sang ca sau cua danh sach dang duyet; con viec -> mo buoc ke
  const xong = async (truoc: Dl) => {
    const coViec = conViec(truoc, quyen) > 0;
    await lamMoi();
    const nay = (await q.refetch()).data;
    if (!nay || nay.bo || nay.id !== truoc.id) return;
    if (conViec(nay, quyen)) return setMo(null);
    if (coViec && i >= 0) { if (ds.ids[i + 1]) sang(i + 1); else toast("Hết danh sách đang duyệt"); }
  };
  if (q.isLoading || !ky) return <div className="gd-p"><div className="empty">Đang tải…</div></div>;
  const sangKy = (ds: string[]) => ds.map((k) => <button key={k} className="lnk" onClick={() => dat(k)}>{kyNhan(k)}</button>);
  if (bo) return <div className="gd-p trangca"><div className="card">
    <div className="dauca"><span className="maca lon"><b>{bo.id}</b><NutChep ma={bo.id} /></span><a className="lnk" href={bo.dvbh} target="_blank" rel="noreferrer">Mở ở DVBH ↗</a></div>
    <KhungKl kl={bo.ket_luan} />
    <dl className="dlca"><div><dt>Lý do bỏ</dt><dd>{bo.bo.ten_ly_do}</dd></div><div><dt>DVBH đang ghi</dt><dd>{bo.bo.gia_tri ?? "—"}</dd></div><div><dt>Ngày ở DVBH</dt><dd>{gioDu(bo.bo.hoan_thanh)}</dd></div><div><dt>Bỏ từ lần lấy dữ liệu</dt><dd>{gioDu(bo.bo.luc)}</dd></div></dl>
    {bo.ky_co.length > 0 && <p style={{ margin: "12px 0 0" }}>Ca này đang nằm ở {sangKy(bo.ky_co)}</p>}</div></div>;
  if (!d) return <div className="gd-p"><div className="card"><b>{loi?.ma === "KHONG_THAY_CA" ? `${kyNhan(ky)} không có ca ${id}` : loiVN(q.error)}</b>
    {loi?.ma === "KHONG_THAY_CA" && <p className="ghichu">{kyCo.length ? <>Ca này nằm ở {sangKy(kyCo)}</> : kyBo.length ? <>Ca này không vào kỳ, xem lý do ở {sangKy(kyBo)}</> : "Ca chưa hoàn thành, chỉ gọi điện tư vấn, hoặc thuộc kỳ chưa mở."}</p>}</div></div>;
  const viec = d.ton.filter((t) => t.tt !== "chua"), xongDs = d.buoc.filter((b) => b.tt === "may" || b.tt === "tay"), lam = viec.find((t) => duocXuLy(d, t.k, quyen));
  const moBuoc = (k: string, cuon = innerWidth < 980) => { setMo(k); if (cuon) setTimeout(() => document.querySelector(".trangca .buocca")?.scrollIntoView({ behavior: "smooth", block: "center" }), 60); };
  const nhanLam = (t: Ton) => LAM[t.k]?.[t.tt === "thieu" ? 0 : 1] ?? "Xem";
  return (
    <div className="gd-p trangca">
      <div className="card" style={{ marginBottom: 10 }}>
        <div className="dauca">
          <span className="maca lon"><b>{d.id}</b><NutChep ma={d.id} /></span>
          <a className="lnk" href={d.dvbh} target="_blank" rel="noreferrer">Mở ở DVBH ↗</a>
          {d.khoa && <span className="badge" title={`Khoá ${gioDu(d.khoa.luc)} · ${d.khoa.boi}`}>🔒 Kỳ đã khoá {gioDu(d.khoa.luc)}</span>}
          {d.dang_tinh && <span className="badge b-info">Máy đang tính lại</span>}
          <span style={{ flex: 1 }} />
          <span className="muted" style={{ fontSize: 12.5 }}>Máy chốt {d.may} · người chốt {d.tay}</span>
        </div>
        <KhungKl kl={d.ket_luan} />
        <div className="luongca" role="tablist" aria-label="8 bước của ca">
          {d.buoc.map((b) => (
            <button key={b.k} role="tab" aria-selected={dang?.k === b.k} className={`b ${b.tt}${dang?.k === b.k ? " on" : ""}`} onClick={() => moBuoc(b.k)} title={`${b.so} ${b.l}: ${TT[b.tt][1]}${b.boi ? ` · ${b.boi}` : ""}${b.luc ? ` · ${gioDu(b.luc)}` : ""}\n${b.tom}`}>
              <span className="cham">{TT[b.tt][0] || d.buoc.indexOf(b) + 1}</span><span className="ten"><small>{b.so}</small> {b.l}</span><span className="tom">{b.tom}</span></button>))}
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 6 }}>
          <span className="chugiai"><i className="may">M</i> máy chốt <i className="tay">✓</i> người chốt <i className="cho">!</i> cần xem <i className="thieu">✕</i> thiếu</span><span style={{ flex: 1 }} />
          <button className="lnk" onClick={() => setHet(!het)}>{het ? "▴ Thu gọn" : "▾ Xem chi tiết"}</button>
        </div>
      </div>
      {!het && d.ton.length > 0 && <div className="card dsbuoc"><b>{d.khoa || d.tep ? `Chưa làm khi chốt: ${viec.length} bước` : `Còn lại ${d.ton.length} bước`}</b>{d.ket_luan.ghi_chu && <span className="ghichu"> · {d.ket_luan.ghi_chu}</span>}
        <div className="h"><span>Bước</span><span>Vì sao</span><span>Ai giữ</span><span>Hạn</span><span /></div>
        {d.ton.map((t) => <div key={t.k} className={`d ${t.tt}${dang?.k === t.k ? " on" : ""}`}>
          <span className="t"><b>{t.so} {t.l}</b><span className={`badge ${t.tt === "thieu" ? "b-err" : t.tt === "cho" ? "b-warn" : ""}`}>{t.tt === "chua" && t.cham ? "Chưa làm" : TT[t.tt][1]}</span></span><span className="v">{ngayGio(t.vi_sao)}</span><span className="g"><i>Ai giữ</i>{t.giu}</span>
          <span className="hn"><i>Hạn</i>{ngayDu(t.han)}{t.cham && <span className="badge b-err">chậm {t.cham}</span>}</span>
          <span className="n">{t.tt !== "chua" && <button className={`btn sm${t.k === lam?.k ? " pri" : ""}`} onClick={() => moBuoc(t.k, true)}>{duocXuLy(d, t.k, quyen) ? nhanLam(t) : "Xem"}</button>}</span></div>)}</div>}
      {!het && dang && <TheBuoc key={`${d.id}-${dang.k}`} b={dang} dienGiai={setDienGiai} d={d} onXong={() => xong(d)} />}
      {!het && xongDs.length > 0 && <div className="card dsbuoc" style={{ marginTop: 10 }}><b>Đã xong {xongDs.length} bước</b>
        <div className="h xong"><span>Bước</span><span>Kết quả</span><span>Do ai</span><span>Lúc</span><span>Lý do</span></div>
        {xongDs.map((b) => <button key={b.k} className={`d xong${dang?.k === b.k ? " on" : ""}`} onClick={() => moBuoc(b.k, true)}>
          <span className="t"><b>{b.so} {b.l}</b></span><span className="v">{b.tom}</span><span className="g"><i>Do ai</i><span className={`badge ${TT[b.tt][2]}`}>{b.boi ?? (b.tt === "tay" ? (d.tep ? "File đã chốt" : "Người chốt") : "Máy")}</span></span>
          <span className="hn"><i>Lúc</i>{gioDu(b.luc)}</span><span className="ly">{b.cham && <span className="badge b-warn">{b.cham}</span>}{b.ly_do && <span>{ngayGio(b.ly_do)}</span>}</span></button>)}</div>}
      {!het && !dang && <p className="ghichu" style={{ margin: "8px 2px 0" }}>Bấm vào một bước để xem máy hoặc người đã chốt thế nào, sai thì sửa ngay tại đó.</p>}
      {het && <><div className="g2ca">{d.buoc.map((b) => <TheBuoc key={`${d.id}-${b.k}`} b={b} dienGiai={setDienGiai} d={d} onXong={() => xong(d)} />)}</div>
        <div className="card" style={{ marginTop: 10 }}><b>Nhật ký của ca</b>{d.nhat_ky.length ? <div className="moc-ds">{d.nhat_ky.map((n, j) => <div className="d" key={j} style={{ display: "block" }}><span className="muted">{gioDu(n.luc)} · {n.nguoi}</span> · {n.hanh_dong}{n.ly_do ? ` · ${n.ly_do}` : ""}</div>)}</div> : <p className="ghichu" style={{ margin: "4px 0 0" }}>Chưa ai sửa ca này.</p>}</div></>}
      {dienGiai && qt && <TamBuoc qt={qt} buoc={dienGiai} onDoi={setDienGiai} onClose={() => setDienGiai(null)} />}
      {!mayTinh && !het && lam && <ThanhViec buoc={`${lam.so} ${lam.l}`} moTa={lam.cham ? `Chậm ${lam.cham}` : `Hạn ${ngayDu(lam.han)}`} chinh={{ label: nhanLam(lam), onClick: () => moBuoc(lam.k, true) }} />}
    </div>
  );
}
const KhungKl = ({ kl }: { kl: KetLuan }) => <div className={`ketluan ${kl.k}`} role="status"><b>{kl.dau}</b> {kl.chu}</div>;
/** "2026-11-12 20:16:06" -> "12/11/2026 20:16" o moi cho trong chu */
const ngayGio = (v: string) => v.replace(/(20\d\d)-(\d\d)-(\d\d)(?: (\d\d:\d\d)(?::\d\d)?)?/g, (_, y, m, d, g) => `${d}/${m}/${y}${g ? ` ${g}` : ""}`);
function TheBuoc({ b, d, dienGiai, onXong }: { b: Buoc; d: Dl; dienGiai: (so: string) => void; onXong: () => Promise<unknown> }) {
  const { ky } = useKy(), nav = useNavigate(), quyen = useQuyen();
  return (
    <div className="card buocca">
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}><b>{b.so} {b.l}</b><span className={`badge ${TT[b.tt][2]}`}>{TT[b.tt][1]}</span><b>{b.tom}</b>
        {(b.boi || b.luc) && <span className="muted" style={{ fontSize: 12.5 }}>{[b.boi, b.luc ? gioDu(b.luc) : null].filter(Boolean).join(" · ")}</span>}</div>
      {b.ly_do && <p className={b.tt === "cho" || b.tt === "thieu" ? "lydo" : "ghichu"} style={{ margin: "8px 0 0" }}>{b.ly_do}</p>}
      {duocXuLy(d, b.k, quyen) && <XuLyCa d={d} k={b.k} onXong={onXong} />}
      {b.dong.length > 0 && <dl className="dlca">{b.dong.map(([a, v]) => <div key={a} className={v.length > 90 ? "dai" : undefined}><dt>{a}</dt><dd>{ngayGio(v)}</dd></div>)}</dl>}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }}><button className="lnk" onClick={() => dienGiai(b.k === "chot" ? "4.4" : b.so)}>Bước này tính từ đâu, ai quyết định ›</button>
        {b.viec && <button className="lnk" onClick={() => nav(`/viec/${b.viec}?ky=${ky}`)}>Xem cả danh sách việc loại này ›</button>}</div>
    </div>
  );
}
