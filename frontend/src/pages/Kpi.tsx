import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiLoi, loiVN } from "../api/client";
import { BangDemo, type CotBang } from "../gd/Bang";
import { Kpi as The } from "../gd/Khoi";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { VaiTroToi, useQuyen } from "../lib/quyen";
import { kyNhan, tien, useKy } from "../lib/ky";
import { docFile, taiMau } from "../lib/docExcel";
import { useSauLuu } from "../lib/viec";

type Vao = Record<string, unknown>;
interface Dong { ktv_id: string; ten: string | null; loai: string; so_ln: number; so_dh: number; ln: Vao | null; dh: Vao | null; kpi: number | null; dat: Record<string, number | null> | null; kpi_dh: number | null; thieu: string[]; nguon: string | null }
interface Dl { rows: Dong[]; chua_kpi: string[]; thieu_nguon: string[]; khoa: boolean; tu_file: boolean; chi_tieu: { nhom: "LN" | "DH"; k: string; l: string; toi_da: number }[] }
const so = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const pt = (v: unknown, n = 1) => (so(v) ? `${(Math.round(v * 100 * 10 ** n) / 10 ** n).toLocaleString("vi-VN")}%` : "—");
const gio = (v: unknown) => (so(v) ? `${(Math.round(v * 10) / 10).toLocaleString("vi-VN")} giờ` : "—");
/** [khoa, ten, trong so, may tinh?, kieu hien] - khop backend lib/kpi.ts */
const LN: [string, string, number, boolean, (v: unknown) => string][] = [["hai_long", "Hài lòng", 10, false, pt], ["dung_han", "Đúng hạn", 15, true, pt], ["xl24", "Xử lý trong 24h", 15, true, pt], ["lap", "Lỗi lặp (càng thấp càng tốt)", 10, false, (v) => pt(v, 2)], ["dt", "Doanh thu linh kiện, dịch vụ", 20, true, (v) => (so(v) ? tien(v) : "—")],
  ["rtat", "Thời gian xử lý TB (càng thấp càng tốt)", 10, true, gio], ["bai_test", "Bài test", 5, false, pt], ["dao_tao", "Tham gia đào tạo", 5, false, pt], ["hen_lich", "Hẹn lịch 120'", 10, false, pt]];
const DH: [string, string, number, boolean][] = [["hai_long", "Tổng quan KTV", 10, false], ["dap_ung", "Hài lòng", 30, false], ["sla_4_ngay", "Đáp ứng 2 giờ", 10, false], ["dung_hen", "Xử lý trong 4 ngày", 25, true], ["hai_long_2", "Đúng hẹn", 10, false], ["lap", "Không lặp lại", 15, false]];

/** Nguon so cua 1 chi tieu: nguoi nap thang may; hai long, lap, hen lich keo tu DVBH */
const TU_DVBH = ["hai_long", "lap", "hen_lich"];
const nguonSo = (o: Record<string, unknown> | null | undefined, k: string, may: boolean, dvbh = TU_DVBH) => (may ? "máy tính từ ca" : ((o?.tay as string[]) ?? []).includes(k) ? "người nạp" : dvbh.includes(k) ? (o?.[k] == null ? "chưa có từ DVBH" : "từ DVBH") : "nạp file");

/** Go 98, 98% hoac 0,98 -> ty le; null = khong hop le (cung quy tac backend /kpi/nap) */
const docPt = (s: string) => { const t = s.trim(), n = Number(t.replace("%", "").replace(",", ".")), v = t.endsWith("%") || n > 1 ? n / 100 : n; return t && Number.isFinite(v) && v >= 0 && v <= 1 ? v : null; };

/** KPI CTV / Tram: phan may tinh tu ca + phan nap file (backend routes/kpi.ts, lib/kpiNguon.ts, lib/kpi.ts) */
export default function Kpi({ viec, ten }: { viec?: "bai_test" | "dao_tao"; ten?: string }) {
  const { ky } = useKy();
  const { nhap, kpiNap } = useQuyen(), sau = useSauLuu(ky), [go, setGo] = useState<Record<string, string>>({});       // go: so dang go o tung dong (nhanh Đào tạo)
  const toast = useToast(), qc = useQueryClient(), file = useRef<HTMLInputElement>(null);
  const [xem, setXem] = useState<Dong | null>(null), [ban, setBan] = useState(false), [loi, setLoi] = useState<{ ten: string; ds: { dong: number; loi: string }[]; so: number } | null>(null);
  const q = useQuery({ queryKey: ["kpi", ky], queryFn: () => api.get<Dl>(`/ky/${ky}/kpi`), enabled: !!ky });
  const d = q.data, rows = (d?.rows ?? []).filter((r) => !viec || (r.ln && r.ln[viec] == null)), coKpi = rows.filter((r) => so(r.kpi)), tb = coKpi.length ? coKpi.reduce((s, r) => s + r.kpi!, 0) / coKpi.length : null, mo = !!d && !d.khoa && !d.tu_file, sua = kpiNap && mo;
  const oNhap = viec ? rows.filter((r) => go[r.ktv_id]?.trim()) : [], sai = oNhap.filter((r) => docPt(go[r.ktv_id]) == null);
  useThanhTren({ tieuDe: ten ?? "KPI", phu: ky ? kyNhan(ky) + (d?.tu_file ? " · nạp từ file đã chốt" : d?.khoa ? " · đã khoá" : "") : undefined }, [ky, d?.tu_file, d?.khoa, ten]);
  const lamMoi = () => { qc.invalidateQueries({ queryKey: ["kpi"] }); qc.invalidateQueries({ queryKey: ["viec-cho"] }); };
  useEffect(() => { setGo({}); }, [ky]);
  const tinh = async () => {
    if (ban) return;
    setBan(true);
    try { const k = await api.post<{ so_nguoi: number }>(`/ky/${ky}/kpi/tinh`); toast(`Đã tính KPI từ ca cho ${k.so_nguoi} người`); } catch (e) { toast(loiVN(e)); } finally { setBan(false); lamMoi(); }
  };
  const luuGo = async () => {
    if (ban || !oNhap.length) return;
    if (sai.length) return toast(`${sai.map((r) => r.ktv_id).slice(0, 3).join(", ")}: cần số từ 0 đến 100%`);
    setBan(true);
    try { const k = await api.post<{ so_nguoi: number }>(`/ky/${ky}/kpi/nap`, { nguon: "nhập trên app", dong: oNhap.map((r) => ({ ktv_id: r.ktv_id, [`LN.${viec}`]: go[r.ktv_id].trim() })) }); toast(`Đã lưu ${k.so_nguoi} người. ${sau}`); setGo({}); lamMoi(); } catch (e) { toast(loiVN(e)); } finally { setBan(false); }
  };
  const cotFile = (d?.chi_tieu ?? []).filter((t) => !viec || (t.nhom === "LN" && t.k === viec)).map((t) => [t.l, `${t.nhom}.${t.k}`] as const);
  const cotGhiChu = nhap && !viec;
  const nap = async (f: File) => {
    try {
      const dong = await docFile(f, { "ID KTV": "ktv_id", ...(cotGhiChu ? { "Ghi chú": "ghi_chu" } : {}), ...Object.fromEntries(cotFile) }, ["ID KTV"]);
      const k = await api.post<{ so_nguoi: number; so_o: number }>(`/ky/${ky}/kpi/nap`, { nguon: `excel: ${f.name}`, dong });
      toast(`Đã nạp ${k.so_o.toLocaleString("vi-VN")} ô của ${k.so_nguoi} người. ${sau}`); setLoi(null); lamMoi();
    } catch (e) {
      if (e instanceof ApiLoi && e.ma === "DU_LIEU_LOI") { const c = e.chiTiet as any; setLoi({ ten: f.name, ds: c.loi, so: c.so_loi }); } else toast(loiVN(e));
    } finally { if (file.current) file.current.value = ""; }
  };
  const cot: CotBang<Dong>[] = [
    { k: "ktv_id", l: "Người", t: "text", m: "title", v: (r) => `${r.ktv_id} ${r.ten ?? ""}`, r: (r) => <span className="o-gon" title={r.ten ?? ""}><b>{r.ktv_id}</b> <span className="ghichu">{r.ten ?? ""}</span></span> },
    ...(viec && sua ? [{ k: "nhap", l: ten?.split(" · ").pop() ?? "Nhập", m: "badge", r: (r: Dong) => { const s = go[r.ktv_id] ?? "", hong = !!s.trim() && docPt(s) == null;
      return <input className={`inp o-nhap${hong ? " sai" : ""}`} inputMode="decimal" aria-label={`${ten} của ${r.ktv_id}`} placeholder="vd 95%" value={s} onClick={(e) => e.stopPropagation()} onChange={(e) => { const v = e.target.value; setGo((g) => ({ ...g, [r.ktv_id]: v })); }}
        onKeyDown={(e) => { if (e.key !== "Enter") return; e.preventDefault(); const o = [...document.querySelectorAll<HTMLInputElement>(".o-nhap")].filter((x) => x.offsetParent), j = o.indexOf(e.currentTarget); (o[j + 1] ?? o[j]).focus(); }} />; } } as CotBang<Dong>] : []),
    { k: "loai", l: "Loại", t: "set", m: "meta" },
    { k: "kpi", l: "KPI", t: "num", al: "r", m: "amt", v: (r) => (so(r.kpi) ? Math.round(r.kpi * 1000) / 10 : ""), r: (r) => (so(r.kpi) ? <b>{pt(r.kpi)}</b> : r.so_ln ? <span className="badge b-err">chưa có</span> : "—") },
    { k: "thieu", l: "Chưa có số", t: "set", m: "badge", v: (r) => r.thieu, r: (r) => (r.thieu.length ? <span className="badge b-warn" title={r.thieu.join(" · ")}>{r.thieu.length} chỉ tiêu</span> : <span className="badge b-ok">Đủ</span>) },
    { k: "so_ln", l: "Ca lọc nước", t: "num", al: "r", m: "meta" },
    ...LN.map(([k, l, , , f]): CotBang<Dong> => ({ k: `ln_${k}`, l, t: "num", al: "r", v: (r) => (so(r.ln?.[k]) ? Math.round((r.ln![k] as number) * (k === "dt" || k === "rtat" ? 1 : 100) * 100) / 100 : ""), r: (r) => f(r.ln?.[k]) })),
    { k: "so_dh", l: "Ca điều hoà", t: "num", al: "r" },
    { k: "kpi_dh", l: "KPI điều hoà", t: "num", al: "r", v: (r) => (so(r.kpi_dh) ? Math.round(r.kpi_dh * 1000) / 10 : ""), r: (r) => (r.so_dh ? (so(r.kpi_dh) ? pt(r.kpi_dh) : <span className="badge b-err">chưa có</span>) : "—") },
  ];
  return (
    <div className="gd-p">
      {viec ? <p className="ghichu" style={{ margin: "0 2px 8px" }}>{sua ? <>Gõ 95, 95% hoặc 0,95 vào từng dòng (Enter xuống dòng kế) rồi bấm <b>Lưu</b>, hoặc nạp file. Chỉ hiện người chưa có số; muốn sửa số đã nhập thì mở Kỳ lương › KPI.</> : "Chỉ hiện người chưa có số. Đào tạo hoặc Làm lương nhập."}</p> : <>
      <div className="g5" style={{ marginBottom: 10 }}>
        <The l="KPI trung bình" v={tb == null ? "—" : pt(tb)} s={`${coKpi.length} người có KPI`} cls={tb == null ? "" : "ok"} />
        <The l="Chưa có KPI" v={String(d?.chua_kpi.length ?? 0)} s="công ca và di chuyển sẽ là 0đ" cls={d?.chua_kpi.length ? "red" : "ok"} />
        <The l="Chỉ tiêu chưa nạp" v={String(d?.thieu_nguon.length ?? 0)} s={d?.thieu_nguon.length ? d.thieu_nguon.join(", ") : "đã có đủ nguồn"} cls={d?.thieu_nguon.length ? "cam" : "ok"} />
        <The l="Dưới 70%" v={String(coKpi.filter((r) => r.kpi! < 0.7).length)} s="hưởng mức sàn 70%" />
      </div>
      {!!d?.thieu_nguon.length && !d.tu_file && <p className="so-duong" style={{ margin: "0 2px 8px" }}><b>KPI đang tính thiếu:</b> chưa ai có số {d.thieu_nguon.join(", ")}. Chỉ tiêu thiếu bị bỏ khỏi mẫu số nên KPI có thể thấp hoặc cao hơn thật. Chưa chốt bộ phận được cho tới khi nạp đủ.</p>}
      <p className="ghichu" style={{ margin: "0 2px 8px" }}>Máy tính đúng hạn, 24h, doanh thu, thời gian xử lý từ ca (tính lại mỗi lần tính lương). Hài lòng, lỗi lặp, hẹn lịch 120' lấy từ DVBH khi Lấy ca. Bài test, đào tạo do Đào tạo nhập ở Việc chờ hoặc nạp file; số người nhập luôn thắng số máy lấy. Bấm 1 người để xem vì sao ra KPI này.</p></>}
      {loi && <div className="card" style={{ marginBottom: 10, boxShadow: "0 0 0 2px var(--coral-500)" }}><b className="so-duong">File {loi.ten}: {loi.so} lỗi, chưa nạp dòng nào.</b> Sửa file rồi nạp lại.
        <ul style={{ margin: "6px 0 0", paddingLeft: 18, fontSize: 13, maxHeight: 180, overflow: "auto" }}>{loi.ds.map((x, i) => <li key={i}>Dòng dữ liệu thứ {x.dong}: {x.loi}</li>)}</ul><button className="lnk" onClick={() => setLoi(null)}>Đóng ×</button></div>}
      <BangDemo<Dong> id="kpi" dong={rows} tieuDe="KPI" khoa={(r) => r.ktv_id} bam={(r) => setXem(r)} soDongTrang={[50, 100, 200]} tenFile={`kpi-${ky}`} cot={cot} trong={q.isLoading ? "Đang tải…" : viec && d?.rows.length ? "Mọi người đã có số" : "Kỳ này chưa có ca của CTV / Trạm, lấy ca ở màn Tiến độ kỳ trước"} />
      <input ref={file} type="file" accept=".xlsx,.xls,.csv" hidden onChange={(e) => e.target.files?.[0] && nap(e.target.files[0])} />
      {sua && viec && <ThanhViec buoc={oNhap.length ? `Đã gõ ${oNhap.length} người` : `Còn ${rows.length} người`} buocXanh={oNhap.length > 0} vaiTro={<VaiTroToi />} moTa={sai.length ? `${sai.length} ô chưa đúng, cần từ 0 đến 100%` : oNhap.length ? "Bấm Lưu để ghi vào KPI" : "Gõ vào từng dòng hoặc nạp file"}
        chinh={oNhap.length ? { label: ban ? "Đang lưu…" : "Lưu", onClick: luuGo, tat: ban || sai.length > 0 } : { label: "Nạp file", onClick: () => file.current?.click() }}
        phu={oNhap.length ? [{ label: "Bỏ hết", onClick: () => setGo({}) }] : [{ label: "Tải file mẫu có sẵn tên", onClick: () => taiMau(`${viec === "bai_test" ? "bai-test" : "dao-tao"}-${ky}.xlsx`, ["ID KTV", ...cotFile.map(([l]) => l)], rows.map((r) => [r.ktv_id, ""])) }]} />}
      {sua && !viec && <ThanhViec buoc={d.chua_kpi.length ? `${d.chua_kpi.length} người chưa có KPI` : "KPI"} vaiTro={<VaiTroToi />} moTa={d.thieu_nguon.length ? `Còn thiếu: ${d.thieu_nguon.join(", ")}` : "Nạp lại file nếu có số mới; ô trống giữ nguyên"}
        chinh={{ label: "Nạp file chỉ tiêu", onClick: () => file.current?.click() }}
        phu={[...(nhap ? [{ label: ban ? "Đang tính…" : "Tính KPI từ ca", onClick: tinh }] : []), { label: "Tải file mẫu", onClick: () => taiMau("mau-chi-tieu-kpi.xlsx", ["ID KTV", ...cotFile.map(([l]) => l), ...(cotGhiChu ? ["Ghi chú"] : [])], [["ví dụ — xoá dòng này", ...cotFile.map(([l]) => (/lặp/i.test(l) ? "0,5%" : "95%"))]]) }]} />}
      {xem && <TamKpi x={xem} ky={ky!} sua={sua} chiTieu={d?.chi_tieu ?? []} onClose={() => setXem(null)} onXong={() => { setXem(null); lamMoi(); }} />}
    </div>
  );
}

function TamKpi({ x, ky, sua, chiTieu, onClose, onXong }: { x: Dong; ky: string; sua: boolean; chiTieu: Dl["chi_tieu"]; onClose: () => void; onXong: () => void }) {
  const toast = useToast(), sau = useSauLuu(ky), { nhap } = useQuyen(), [mo, setMo] = useState(false), [f, setF] = useState<Record<string, string>>({}), [ban, setBan] = useState(false);
  const O = { padding: "6px 4px", borderBottom: "1px solid #f0f0f3" } as const, P = { ...O, textAlign: "right", whiteSpace: "nowrap" } as const;
  const luu = async () => {
    if (ban) return;
    const dong = Object.fromEntries(Object.entries(f).filter(([, v]) => v.trim()));
    if (!Object.keys(dong).length) return toast("Chưa nhập gì");
    setBan(true);
    try { await api.post(`/ky/${ky}/kpi/nap`, { nguon: "sửa tay", dong: [{ ktv_id: x.ktv_id, ...dong }] }); toast(`Đã lưu. ${sau}`); onXong(); } catch (e) { toast(loiVN(e)); } finally { setBan(false); }
  };
  const co = LN.filter(([k]) => so(x.dat?.[k])), ts = co.reduce((s, [, , w]) => s + w, 0), ghi = String(x.ln?.ghi_chu ?? "");
  return (
    <TamTruot tieuDe={`${x.ten ?? x.ktv_id} · KPI`} onClose={onClose} rong={640} nutOk={sua ? (mo ? (ban ? "Đang lưu…" : "Lưu") : "Nhập / sửa chỉ tiêu") : undefined} onOk={sua ? (mo ? luu : () => setMo(true)) : undefined}>
      <p style={{ margin: "0 0 4px", fontSize: 24, fontWeight: 700 }}>{so(x.kpi) ? pt(x.kpi, 2) : "Chưa có KPI"}</p>
      <p className="ghichu" style={{ marginTop: 0 }}>{x.ktv_id} · {x.loai} · {x.so_ln.toLocaleString("vi-VN")} ca lọc nước{x.so_dh ? ` · ${x.so_dh} ca điều hoà` : ""}{x.nguon ? ` · ${x.nguon}` : ""}</p>
      {mo ? <><div className="form-luoi">{chiTieu.filter((t) => t.nhom === "LN" || x.so_dh).map((t) => { const k = `${t.nhom}.${t.k}`, c = (t.nhom === "LN" ? x.ln : x.dh)?.[t.k]; return <label key={k}>{t.l}<input value={f[k] ?? ""} onChange={(e) => setF({ ...f, [k]: e.target.value })} placeholder={so(c) ? `đang là ${pt(t.nhom === "DH" && t.k === "lap" ? 1 - c : c, 2)}` : "chưa có"} /></label>; })}
          {nhap && <label style={{ gridColumn: "1 / -1" }}>Ghi chú<input value={f.ghi_chu ?? ""} onChange={(e) => setF({ ...f, ghi_chu: e.target.value })} placeholder={ghi || 'ghi "Chủ yếu làm ĐMX" thì KPI = 100%'} /></label>}</div>
          <p className="ghichu">Gõ 98% hoặc 0,98. Ô trống giữ nguyên, gõ dấu "-" để bỏ số đã nạp (máy lấy lại từ DVBH nếu có).</p></>
        : <>{x.ln && <><table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}><thead><tr className="ghichu"><td style={O}>Chỉ tiêu</td><td style={P}>Giao</td><td style={P}>Thực đạt</td><td style={P}>Đạt</td><td style={P}>Trọng số</td></tr></thead>
          <tbody>{LN.map(([k, l, w, may, h]) => <tr key={k}><td style={O}>{l}<br /><span className="ghichu">{nguonSo(x.ln, k, may)}</span></td><td style={P}>{h(x.ln![`${k}_ct`])}</td><td style={P}>{h(x.ln![k])}</td><td style={P}><b>{pt(x.dat?.[k])}</b></td><td style={P}>{so(x.dat?.[k]) ? `${w}%` : "bỏ qua"}</td></tr>)}</tbody></table>
          <p className="ghichu">{ghi === "Chủ yếu làm ĐMX" ? "Chủ yếu làm ĐMX: KPI = 100%." : x.so_ln + x.so_dh < 5 ? "Dưới 5 ca: KPI = 100%." : `KPI = tổng (đạt × trọng số) chia ${ts}% trọng số có số liệu.`}{ghi && ghi !== "Chủ yếu làm ĐMX" ? ` Ghi chú: ${ghi}` : ""}</p></>}
          {x.so_dh > 0 && <><h4 style={{ margin: "14px 0 4px", fontSize: 14 }}>Điều hoà · {pt(x.kpi_dh, 2)}</h4>{x.so_dh < 10 && <p className="ghichu" style={{ margin: "0 0 4px" }}>Dưới 10 ca điều hoà: KPI = 100%.</p>}
            {DH.map(([k, l, w, may]) => <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "5px 4px", borderBottom: "1px solid #f0f0f3", fontSize: 13.5 }}><span>{l} <span className="ghichu">{w}% · {nguonSo(x.dh, k, may, ["lap"])}</span></span><b>{pt(x.dh?.[k])}</b></div>)}</>}</>}
    </TamTruot>
  );
}
