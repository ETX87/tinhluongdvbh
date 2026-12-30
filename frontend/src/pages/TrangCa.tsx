import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
import { api, ApiLoi, loiVN } from "../api/client";
import { useThanhTren, useToast } from "../gd/ThanhTren";
import { dsCaDuyet, duongCa, NutChep } from "../components/MaCa";
import { conViec, duocXuLy, useLamMoiCa, XuLyCa, type SuaCa } from "../components/XuLyCa";
import { useQuyen } from "../lib/quyen";
import { gioDu, kyNhan, tien, useKy } from "../lib/ky";

type Tt = "may" | "tay" | "cho" | "thieu" | "chua";
interface Buoc { k: string; l: string; tt: Tt; tom: string; dong: [string, string][]; boi: string | null; luc: string | null; ly_do: string | null; viec: string | null }
interface Dl { ky: string; id: string; ktv_id: string | null; ten: string | null; san_pham: string | null; hoan_thanh: string | null; buoc: Buoc[]; con: number; may: number; tay: number; tien: number | null; trong_bang: boolean; tep: boolean; dang_tinh: boolean; sua: SuaCa;
  khoa: { luc: string; boi: string } | null; nhat_ky: { luc: string; nguoi: string; hanh_dong: string; ly_do: string | null }[]; dvbh: string }
const TT: Record<Tt, [string, string, string]> = { may: ["M", "Máy chốt", "b-info"], tay: ["✓", "Người chốt", "b-ok"], cho: ["!", "Cần xem", "b-warn"], thieu: ["✕", "Thiếu", "b-err"], chua: ["", "Chưa tới", ""] };

/** 1 ca: nhin 3 giay biet toi dau (BRD viec-theo-vai-tro buoc 3). Trang thai buoc: backend lib/tienDoCa.ts */
export default function TrangCa() {
  const { id = "" } = useParams(), { ky, dat } = useKy(), nav = useNavigate(), quyen = useQuyen(), toast = useToast(), lamMoi = useLamMoiCa();
  const q = useQuery({ queryKey: ["ca-tien-do", ky, id], queryFn: () => api.get<Dl>(`/ca-tien-do?ky=${ky}&id=${encodeURIComponent(id)}`), enabled: !!ky, retry: false, refetchInterval: (x) => (x.state.data?.dang_tinh ? 8000 : false) });
  const d = q.data, loi = q.error instanceof ApiLoi ? q.error : null, kyCo = ((loi?.chiTiet as any)?.ky_co ?? []) as string[];
  const [mo, setMo] = useState<string | null>(null), [het, setHet] = useState(false);
  useEffect(() => { setMo(null); }, [id, ky]);
  const dang = d?.buoc.find((b) => b.k === mo) ?? d?.buoc.find((b) => b.tt === "thieu") ?? d?.buoc.find((b) => b.tt === "cho") ?? null;
  const ds = dsCaDuyet(), i = ds.ids.indexOf(id), sang = (j: number) => ds.ids[j] && nav(duongCa(ds.ids[j], ky), { replace: true });
  useThanhTren({ tieuDe: `Ca ${id}`, phu: d ? [d.ktv_id, d.san_pham].filter(Boolean).join(" · ") : undefined, back: () => nav(ds.ve || `/ca?ky=${ky}`),
    sau: i >= 0 ? <span style={{ display: "flex", gap: 6, alignItems: "center", flex: "none" }}><button className="btn sm" disabled={i <= 0} onClick={() => sang(i - 1)}>‹ Ca trước</button><span className="muted tnum" style={{ fontSize: 12 }}>{(i + 1).toLocaleString("vi-VN")} / {ds.ids.length.toLocaleString("vi-VN")}</span><button className="btn sm" disabled={i >= ds.ids.length - 1} onClick={() => sang(i + 1)}>Ca sau ›</button></span> : undefined }, [id, d, ky, i]);
  // luu xong: het viec nguoi nay lam duoc -> tu sang ca sau cua danh sach dang duyet; con viec -> mo buoc ke
  const xong = async (truoc: Dl) => {
    const coViec = conViec(truoc, quyen) > 0;
    await lamMoi();
    const nay = (await q.refetch()).data;
    if (!nay || nay.id !== truoc.id) return;
    if (conViec(nay, quyen)) return setMo(null);
    if (coViec && i >= 0) { if (ds.ids[i + 1]) sang(i + 1); else toast("Hết danh sách đang duyệt"); }
  };
  if (q.isLoading || !ky) return <div className="gd-p"><div className="empty">Đang tải…</div></div>;
  if (!d) return <div className="gd-p"><div className="card"><b>{loi?.ma === "KHONG_THAY_CA" ? `${kyNhan(ky)} không có ca ${id}` : loiVN(q.error)}</b>
    {loi?.ma === "KHONG_THAY_CA" && <p className="ghichu">{kyCo.length ? <>Ca này nằm ở {kyCo.map((k) => <button key={k} className="lnk" onClick={() => dat(k)}>{kyNhan(k)}</button>)}</> : "Ca chưa hoàn thành, chỉ gọi điện tư vấn, hoặc thuộc kỳ chưa mở."}</p>}</div></div>;
  const can = d.buoc.filter((b) => b.tt === "cho" || b.tt === "thieu");
  return (
    <div className="gd-p trangca">
      <div className="card" style={{ marginBottom: 10 }}>
        <div className="dauca">
          <span className="maca lon"><b>{d.id}</b><NutChep ma={d.id} /></span>
          <a className="lnk" href={d.dvbh} target="_blank" rel="noreferrer">Mở ở DVBH ↗</a>
          <span className={`badge ${d.con ? (can.some((b) => b.tt === "thieu") ? "b-err" : "b-warn") : "b-ok"}`} style={{ fontSize: 13 }}>{d.con ? `Còn ${d.con} bước: ${can.map((b) => b.l).join(", ")}` : d.trong_bang || d.tep ? "Đủ số, không còn gì phải xem" : "Ca không thuộc bảng CTV / Trạm"}</span>
          {d.khoa && <span className="badge" title={`Khoá ${gioDu(d.khoa.luc)} · ${d.khoa.boi}`}>🔒 Kỳ đã khoá {gioDu(d.khoa.luc)}</span>}
          {d.dang_tinh && <span className="badge b-info">Máy đang tính lại</span>}
          <span style={{ flex: 1 }} />
          <span className="muted" style={{ fontSize: 12.5 }}>Máy chốt {d.may} · người chốt {d.tay}{d.tien != null ? <> · tiền ca <b style={{ color: "var(--ink9)" }}>{tien(d.tien)}đ</b></> : null}</span>
        </div>
        <div className="luongca" role="tablist" aria-label="8 bước của ca">
          {d.buoc.map((b) => (
            <button key={b.k} role="tab" aria-selected={dang?.k === b.k} className={`b ${b.tt}${dang?.k === b.k ? " on" : ""}`} onClick={() => { setMo(b.k); if (innerWidth < 980) setTimeout(() => document.querySelector(".trangca .buocca")?.scrollIntoView({ behavior: "smooth", block: "center" }), 60); }} title={`${b.l}: ${TT[b.tt][1]}${b.boi ? ` · ${b.boi}` : ""}${b.luc ? ` · ${gioDu(b.luc)}` : ""}\n${b.tom}`}>
              <span className="cham">{TT[b.tt][0] || d.buoc.indexOf(b) + 1}</span><span className="ten">{b.l}</span><span className="tom">{b.tom}</span></button>))}
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 6 }}>
          <span className="chugiai"><i className="may">M</i> máy chốt <i className="tay">✓</i> người chốt <i className="cho">!</i> cần xem <i className="thieu">✕</i> thiếu</span><span style={{ flex: 1 }} />
          <button className="lnk" onClick={() => setHet(!het)}>{het ? "▴ Thu gọn" : "▾ Xem chi tiết"}</button>
        </div>
      </div>
      {!het && dang && <TheBuoc key={`${d.id}-${dang.k}`} b={dang} so={d.buoc.indexOf(dang) + 1} d={d} onXong={() => xong(d)} />}
      {!het && !dang && <p className="ghichu" style={{ margin: "0 2px" }}>Bấm vào một bước để xem máy hoặc người đã chốt thế nào, sai thì sửa ngay tại đó.</p>}
      {het && <><div className="g2ca">{d.buoc.map((b, j) => <TheBuoc key={`${d.id}-${b.k}`} b={b} so={j + 1} d={d} onXong={() => xong(d)} />)}</div>
        <div className="card" style={{ marginTop: 10 }}><b>Nhật ký của ca</b>{d.nhat_ky.length ? <div className="moc-ds">{d.nhat_ky.map((n, j) => <div className="d" key={j} style={{ display: "block" }}><span className="muted">{gioDu(n.luc)} · {n.nguoi}</span> · {n.hanh_dong}{n.ly_do ? ` · ${n.ly_do}` : ""}</div>)}</div> : <p className="ghichu" style={{ margin: "4px 0 0" }}>Chưa ai sửa ca này.</p>}</div></>}
    </div>
  );
}
/** "2026-11-12 20:16:06" -> "12/11/2026 20:16" o moi cho trong chu */
const ngayGio = (v: string) => v.replace(/(20\d\d)-(\d\d)-(\d\d)(?: (\d\d:\d\d)(?::\d\d)?)?/g, (_, y, m, d, g) => `${d}/${m}/${y}${g ? ` ${g}` : ""}`);
function TheBuoc({ b, so, d, onXong }: { b: Buoc; so: number; d: Dl; onXong: () => Promise<unknown> }) {
  const { ky } = useKy(), nav = useNavigate(), quyen = useQuyen();
  return (
    <div className="card buocca">
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}><b>{so} · {b.l}</b><span className={`badge ${TT[b.tt][2]}`}>{TT[b.tt][1]}</span><b>{b.tom}</b>
        {(b.boi || b.luc) && <span className="muted" style={{ fontSize: 12.5 }}>{[b.boi, b.luc ? gioDu(b.luc) : null].filter(Boolean).join(" · ")}</span>}</div>
      {b.ly_do && <p className={b.tt === "cho" || b.tt === "thieu" ? "lydo" : "ghichu"} style={{ margin: "8px 0 0" }}>{b.ly_do}</p>}
      {duocXuLy(d, b.k, quyen) && <XuLyCa d={d} k={b.k} onXong={onXong} />}
      {b.dong.length > 0 && <dl className="dlca">{b.dong.map(([a, v]) => <div key={a} className={v.length > 90 ? "dai" : undefined}><dt>{a}</dt><dd>{ngayGio(v)}</dd></div>)}</dl>}
      {b.viec && <button className="lnk" style={{ marginTop: 10 }} onClick={() => nav(`/viec/${b.viec}?ky=${ky}`)}>Xem cả danh sách việc loại này ›</button>}
    </div>
  );
}
