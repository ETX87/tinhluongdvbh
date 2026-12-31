import { useSauLuu } from "../lib/viec";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, loiVN } from "../api/client";
import { BangDemo } from "../gd/Bang";
import { LuongMoc } from "../gd/Khoi";
import { TamTruot, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "./ThanhViec";
import { VaiTroToi, useQuyen } from "../lib/quyen";
import { gioDu, kyCong, kyNhan, ngayNgan, tien } from "../lib/ky";
import { TamNguoiQ3, type NguoiQ3 } from "./NguoiQ3";

/** Tab Duyet cua man Q3 doanh thu (khop backend lib/duyetQ3.ts, routes/duyetQ3.ts) */
interface Dong { tai_khoan: string; ktv_id: string | null; ten: string | null; loai_nguoi: string | null; trang_thai: "chua_gui" | "cho_duyet" | "da_duyet" | "tra_lai"; q3: number; chenh: number; dt: number; nguoi: NguoiQ3 | null;
  chi_tiet_chenh: { ky: string; da_duyet: number; tinh_lai: number; so_don_doi: number; don: { id_lada: string; truoc: number | null; sau: number | null }[] } | null;
  doi_sau_gui: boolean; sau_duyet: number; co_chan: number; ky_truoc: number; gui_boi: string | null; gui_luc: string | null; xu_boi: string | null; xu_luc: string | null; ly_do: string | null }
export interface DlDuyet { rows: Dong[]; vuong: { ma: string; loi: string }[]; so_can_gui: number; khoa: boolean }
const TT: Record<Dong["trang_thai"], [string, string]> = { chua_gui: ["Chưa gửi", ""], cho_duyet: ["Chờ duyệt", "b-warn"], da_duyet: ["Đã duyệt", "b-ok"], tra_lai: ["Trả lại", "b-err"] };
const so = (n: number) => n.toLocaleString("vi-VN"), dau = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${tien(Math.abs(n))}`;
const trangThai = (r: Dong): [string, string] => (r.doi_sau_gui ? ["Số đổi, cần gửi lại", "b-err"] : TT[r.trang_thai]);
const duyetDuoc = (r: Dong) => r.trang_thai === "cho_duyet" && !r.doi_sau_gui && !r.co_chan;
const soTruoc = (r: Dong) => (r.ky_truoc ? `${r.q3 + r.chenh >= r.ky_truoc ? "+" : "−"}${Math.round((Math.abs(r.q3 + r.chenh - r.ky_truoc) / Math.abs(r.ky_truoc)) * 100)}%` : r.q3 ? "Mới đạt" : "—");
const laKtv = (r: Dong) => !/^(2|3)\./.test(r.loai_nguoi ?? "");

export function useDuyetQ3(ky: string | null | undefined) { return useQuery({ queryKey: ["q3-duyet", ky], queryFn: () => api.get<DlDuyet>(`/q3-duyet?ky=${ky}`), enabled: !!ky }); }

export function TabDuyet({ ky, coDon, onTab }: { ky: string; coDon: boolean; onTab: (t: string) => void }) {
  const { nhap, q3Duyet, quanTri } = useQuyen();
  const toast = useToast(), sau = useSauLuu(ky), qc = useQueryClient(), q = useDuyetQ3(ky), d = q.data, rows = d?.rows ?? [];
  const [chon, setChon] = useState<Set<string | number>>(new Set()), [tam, setTam] = useState<null | "duyet" | "tra" | "bo">(null), [xem, setXem] = useState<Dong | null>(null), [lyDo, setLyDo] = useState(""), [ban, setBan] = useState(false);
  const ds = rows.filter((r) => chon.has(r.tai_khoan)), cho = rows.filter((r) => r.trang_thai === "cho_duyet"), da = rows.filter((r) => r.trang_thai === "da_duyet"), sua = !d?.khoa && (q3Duyet || quanTri);
  const chonDuyet = ds.filter(duyetDuoc), chonCho = ds.filter((r) => r.trang_thai === "cho_duyet"), chonDa = ds.filter((r) => r.trang_thai === "da_duyet"), tong = (l: Dong[]) => l.reduce((s, r) => s + r.q3 + r.chenh, 0);
  const chanCo = d?.vuong.some((v) => v.ma === "co");
  const goi = async (duong: string, body: object, xong: (r: any) => string) => {
    if (ban) return;
    setBan(true);
    try { toast(xong(await api.post<any>(duong, { ky, ...body }))); setTam(null); setLyDo(""); setChon(new Set()); }
    catch (e) { toast(loiVN(e)); }
    finally { setBan(false); for (const k of ["q3-duyet", "q3-don", "khoan"]) qc.invalidateQueries({ queryKey: [k] }); }
  };
  const gui = () => goi("/q3-duyet/gui", {}, (r) => `Đã gửi ${r.so_nguoi} người, tổng ${tien(r.tong)} đ`);
  const ok = () => {
    if (tam === "duyet") return goi("/q3-duyet/duyet", { muc: chonDuyet.map((r) => ({ tai_khoan: r.tai_khoan, q3: r.q3, chenh: r.chenh })) }, (r) => `Đã duyệt ${r.so_nguoi} người, đã ghi khoản Q3. ${sau}`);
    if (!lyDo.trim()) return toast("Cần nhập lý do");
    return tam === "tra" ? goi("/q3-duyet/tra-lai", { tai_khoan: chonCho.map((r) => r.tai_khoan), ly_do: lyDo }, (r) => `Đã trả lại ${r.so_nguoi} người`)
      : goi("/q3-duyet/bo", { tai_khoan: chonDa.map((r) => r.tai_khoan), ly_do: lyDo }, (r) => `Đã bỏ duyệt ${r.so_nguoi} người và gỡ khoản Q3`);
  };
  const guiLuc = cho[0]?.gui_luc ?? da[0]?.gui_luc, conLai = rows.some((r) => r.trang_thai !== "da_duyet"), xongHet = da.length > 0 && !conLai;
  const han = (n: number) => { const k = kyCong(ky, 1); return `${String(n).padStart(2, "0")}/${k.slice(4)}`; };
  const buoc = !coDon ? 0 : chanCo ? 1 : !guiLuc || (nhap && (d?.so_can_gui ?? 0) > 0 && !cho.length) ? 2 : !xongHet ? 3 : 4;
  const homNay = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10), hanISO = (n: number) => { const k = kyCong(ky, 1); return `${k.slice(0, 4)}-${k.slice(4)}-${String(n).padStart(2, "0")}`; };
  /** qua han: moc dang lam da qua han, hoac moc duyet xong tre han */
  const tre = (i: number) => (i === buoc ? homNay > hanISO(i <= 1 ? 7 : 9) && coDon : i === 3 && xongHet && da.some((r) => (r.xu_luc ?? "").slice(0, 10) > hanISO(9)));
  const MOC = [["Q1", "Có đơn", "Đơn Lada của kỳ"], ["Q2", "Hết cờ chặn", "Làm lương xử lý, hạn ngày 7"], ["Q3", "Gửi duyệt", "Làm lương gửi"], ["Q4", "Duyệt", "Quản lý duyệt, hạn ngày 9"]];
  const tam1 = (r: Dong[]) => <div style={{ maxHeight: 300, overflow: "auto" }}>{r.map((x) => <div key={x.tai_khoan} style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "6px 0", borderBottom: "1px solid #f0f0f3", fontSize: 13.5 }}><span style={{ minWidth: 0, overflowWrap: "anywhere" }}><b>{x.tai_khoan}</b> <span className="ghichu">{x.ten ?? ""}</span></span><b style={{ whiteSpace: "nowrap" }}>{tien(x.q3 + x.chenh)}</b></div>)}</div>;
  return <>
    <LuongMoc ds={MOC.map(([k, l, tip], i) => ({ k, l, tip, tt: i < buoc ? "done" : i === buoc ? "cur" : "", ngay: i === 1 && i >= buoc ? han(7) : i === 3 && i >= buoc ? han(9) : i === 2 && i < buoc && guiLuc ? ngayNgan(guiLuc) : i === 3 && xongHet ? ngayNgan(da[0].xu_luc) : "", anNhan: i !== 3 && i !== buoc, loi: tre(i) ? 1 : 0, nhanLoi: i === buoc ? "Quá hạn" : "Trễ hạn" }) as any)} />
    {!!d?.vuong.length && !d.khoa && !(d.vuong.length === 1 && d.vuong[0].ma === "trong") && <div className="card" style={{ margin: "10px 0", padding: "10px 14px", fontSize: 13.5 }}><b>Chưa gửi duyệt được:</b><ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>{d.vuong.map((v) => <li key={v.ma}>{v.loi}{v.ma === "co" && <> <a href="#" onClick={(e) => { e.preventDefault(); onTab("co"); }}>Mở tab Cờ</a></>}</li>)}</ul></div>}
    {rows.some(laKtv) && <p className="ghichu" style={{ margin: "8px 2px" }}>Khoản Q3 của CTV / Trạm vào bảng lương kỳ này sau khi Tính lại lương. Khoản của KTV được lưu sẵn; app chưa có bảng lương KTV nên tạm thời lấy số bằng nút Excel.</p>}
    <BangDemo<Dong> id="q3-duyet" dong={rows} tieuDe="Q3" khoa={(r) => r.tai_khoan} bam={(r) => setXem(r)} chon={sua ? chon : undefined} onChon={sua ? setChon : undefined} soDongTrang={[50, 100]} tenFile={`q3-duyet-${ky}`}
      cot={[
        { k: "tai_khoan", l: "Người", t: "text", m: "title", v: (r) => `${r.tai_khoan} ${r.ten ?? ""}`, r: (r) => <span className="o-gon" title={r.ten ?? ""}><b>{r.tai_khoan}</b> <span className="ghichu">{r.ten ?? ""}</span></span> },
        { k: "tt", l: "Trạng thái", t: "set", m: "badge", v: (r) => trangThai(r)[0], r: (r) => <span className={`badge ${trangThai(r)[1]}`}>{trangThai(r)[0]}</span> },
        { k: "tong", l: "Q3 đề nghị", t: "num", al: "r", m: "amt", v: (r) => r.q3 + r.chenh, r: (r) => <b>{tien(r.q3 + r.chenh)}</b> },
        { k: "chenh", l: "Trong đó chênh kỳ trước", t: "num", al: "r", r: (r) => (r.chenh ? dau(r.chenh) : "—") },
        { k: "so_truoc", l: "So kỳ trước", t: "num", al: "r", m: "meta", v: (r) => (r.ky_truoc ? Math.round(((r.q3 + r.chenh - r.ky_truoc) / Math.abs(r.ky_truoc)) * 100) : ""), r: soTruoc },
        { k: "dt", l: "Doanh thu", t: "num", al: "r", m: "meta", r: (r) => tien(r.dt) },
        { k: "bac", l: "Bậc", t: "set", v: (r) => r.nguoi?.giai_doan.map((g) => g.bac || "—").join(" · ") || "—" },
        { k: "co_chan", l: "Cờ chặn", t: "num", al: "r", r: (r) => (r.co_chan ? <span className="badge b-err">{r.co_chan}</span> : "—") },
        { k: "loai_nguoi", l: "KTV / CTV / Trạm", t: "set", v: (r) => r.loai_nguoi ?? "Chưa có trong danh sách" },
        { k: "ly_do", l: "Lý do trả lại", t: "text", v: (r) => r.ly_do ?? "" },
        { k: "gui_luc", l: "Gửi lúc", t: "date", v: (r) => r.gui_luc?.slice(0, 10) ?? "", r: (r) => gioDu(r.gui_luc) }, { k: "xu_boi", l: "Duyệt / trả bởi", t: "set", v: (r) => r.xu_boi ?? "" }, { k: "xu_luc", l: "Duyệt / trả lúc", t: "date", v: (r) => r.xu_luc?.slice(0, 10) ?? "", r: (r) => gioDu(r.xu_luc) },
        { k: "sau_duyet", l: "Đổi sau duyệt (sang kỳ sau)", t: "num", al: "r", r: (r) => (r.sau_duyet ? dau(r.sau_duyet) : "—") },
      ]}
      chanCot={(rs) => ({ tong: tien(tong(rs)), dt: tien(rs.reduce((s, x) => s + x.dt, 0)) })}
      trong={q.isLoading ? "Đang tải…" : "Chưa có ai đạt Q3 trong kỳ này"} />
    {!d?.khoa && (sua && ds.length ? <ThanhViec buoc={`Đã chọn ${so(ds.length)} người`} buocXanh vaiTro={<VaiTroToi />} moTa={chonDuyet.length ? `Duyệt được ${so(chonDuyet.length)} người, ${tien(tong(chonDuyet))} đ` : "Không có ai trong số đã chọn duyệt được"}
        chinh={{ label: `Duyệt (${so(chonDuyet.length)})…`, onClick: () => setTam("duyet"), tat: !chonDuyet.length || ban }}
        phu={[...(chonCho.length ? [{ label: "Trả lại…", onClick: () => setTam("tra") }] : []), ...(quanTri && chonDa.length ? [{ label: "Bỏ duyệt…", onClick: () => setTam("bo"), nguyHiem: true }] : []), { label: "Bỏ chọn", onClick: () => setChon(new Set()) }]} />
      : nhap ? <ThanhViec buoc={xongHet ? "Đã duyệt xong" : cho.length ? `${so(cho.length)} người chờ duyệt` : "Gửi duyệt Q3"} vaiTro={<VaiTroToi />} moTa={d?.vuong.length ? d.vuong[0].loi : d?.so_can_gui ? `${so(d.so_can_gui)} người cần gửi` : "Đang chờ Quản lý duyệt"}
        chinh={xongHet ? null : { label: ban ? "Đang gửi…" : cho.length ? "Gửi lại" : "Gửi duyệt", onClick: gui, tat: ban || !d || !!d.vuong.length || !d.so_can_gui }} />
      : q3Duyet ? <ThanhViec buoc={cho.length ? `${so(cho.length)} người chờ duyệt` : xongHet ? "Đã duyệt xong" : "Chưa có gì để duyệt"} vaiTro={<VaiTroToi />} moTa={cho.length ? "Tick người cần duyệt, hoặc chọn nhanh tất cả" : "Làm lương gửi thì hiện ở đây"}
        chinh={cho.some(duyetDuoc) ? { label: "Chọn tất cả", onClick: () => setChon(new Set(rows.filter(duyetDuoc).map((r) => r.tai_khoan))) } : null} /> : null)}
    {tam && <TamTruot tieuDe={tam === "duyet" ? `Duyệt Q3 · ${kyNhan(ky)}` : tam === "tra" ? "Trả lại Làm lương" : "Bỏ duyệt Q3"} onClose={() => setTam(null)} rong={520} nutOk={ban ? "Đang lưu…" : tam === "duyet" ? `Duyệt ${tien(tong(chonDuyet))} đ` : tam === "tra" ? "Trả lại" : "Bỏ duyệt"} onOk={ok}>
      {tam1(tam === "duyet" ? chonDuyet : tam === "tra" ? chonCho : chonDa)}
      {tam === "duyet" ? <p className="ghichu">Duyệt xong app tự ghi khoản Q3 cho từng người, không sửa / xoá được ở màn Các khoản.{ds.length > chonDuyet.length && ` Bỏ qua ${ds.length - chonDuyet.length} người chưa duyệt được.`}</p>
        : <div className="form-luoi" style={{ marginTop: 10 }}><label style={{ gridColumn: "1 / -1" }}>Lý do (bắt buộc)<input value={lyDo} onChange={(e) => setLyDo(e.target.value)} /></label></div>}
      {tam === "bo" && <p className="ghichu">Khoản Q3 của những người này bị gỡ khỏi kỳ lương; Làm lương sửa rồi gửi lại.</p>}
    </TamTruot>}
    {xem && (xem.nguoi && !xem.chi_tiet_chenh && !xem.sau_duyet ? <TamNguoiQ3 ky={ky} duyet={xem.trang_thai === "da_duyet"} x={{ ...xem.nguoi, ten: xem.ten }} onClose={() => setXem(null)} /> : <TamChenh ky={ky} x={xem} onClose={() => setXem(null)} />)}
  </>;
}

function TamChenh({ x, ky, onClose }: { x: Dong; ky: string; onClose: () => void }) {
  const [vi, setVi] = useState(false), c = x.chi_tiet_chenh, D = { display: "flex", justifyContent: "space-between", gap: 10, padding: "6px 0", borderBottom: "1px solid #f0f0f3", fontSize: 13.5 } as const;
  if (vi && x.nguoi) return <TamNguoiQ3 ky={ky} duyet={x.trang_thai === "da_duyet"} x={{ ...x.nguoi, ten: x.ten }} onClose={() => setVi(false)} />;
  return <TamTruot tieuDe={`${x.ten ?? x.tai_khoan} · Q3 đề nghị`} onClose={onClose} rong={560} nutOk={x.nguoi ? "Vì sao ra số kỳ này" : undefined} onOk={x.nguoi ? () => setVi(true) : undefined}>
    <div style={D}><span>Q3 kỳ này</span><b>{tien(x.q3)} đ</b></div>
    {c && <div style={D}><span>Chênh lệch {kyNhan(c.ky).toLowerCase()}<br /><span className="ghichu">đã duyệt {tien(c.da_duyet)}, tính lại {tien(c.tinh_lai)}</span></span><b>{dau(x.chenh)} đ</b></div>}
    <div style={D}><b>Tổng</b><b>{tien(x.q3 + x.chenh)} đ</b></div>
    {x.sau_duyet !== 0 && <p className="ghichu">Từ lúc duyệt tới nay số tính lại đổi {dau(x.sau_duyet)} đ. Phần này sẽ đưa sang kỳ sau, không sửa số đã duyệt.</p>}
    {c && <><h4 style={{ margin: "14px 0 4px", fontSize: 14 }}>Đơn kỳ trước đổi sau khi duyệt ({so(c.so_don_doi)})</h4>
      {c.don.map((o) => <div key={o.id_lada} style={D}><span>{o.id_lada}</span><span>{o.truoc == null ? "không có" : tien(o.truoc)} → <b>{o.sau == null ? "không còn" : tien(o.sau)}</b></span></div>)}
      {!c.don.length && <p className="ghichu">Không có đơn nào đổi; chênh lệch do đổi giá, chính sách hoặc do người này trước đó chưa đạt.</p>}</>}
  </TamTruot>;
}
