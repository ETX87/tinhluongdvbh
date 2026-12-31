import { useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiLoi, loiVN } from "../api/client";
import { BangDemo } from "../gd/Bang";
import { TheHop } from "../gd/Khoi";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { VaiTroToi, useQuyen } from "../lib/quyen";
import { gioDu, kyCong, kyNhan, tien } from "../lib/ky";

type Ba = [number, number, number];
interface Vung { ten: string; tinh: string[]; nguong: Ba; tach_ngay: number | null; nguong_2: Ba | null; goi_cao_tu: number; moc: { tu: number; ty_le: number; ty_le_lv2: number | null }[] }
interface Cs { vung: { bac: Vung; nam: Vung }; ty_le: Record<string, Ba>; he_so_nguon: number; he_so_nang_suat: number; thu_viec: number; nguon_lead: string[]; canh_bao: { sat_nguong: number; don_giam: number } }
interface Nguoi { tai_khoan: string; ten: string | null; tinh_cho: string | null; hang: string; che_do: string; ghi_chu: string | null; sua_boi: string; sua_luc: string }
interface Dl { cac_ky: string[]; ban: { ky: string; du_lieu: Cs; nguoi: Nguoi[]; tao_boi: string; tao_luc: string; sua_boi: string | null; sua_luc: string | null } | null; khoa_boi: string | null; tinh: string[] }

const TEN_LOAI: [string, string][] = [["thuong", "Hàng thường"], ["goi_thuong", "Gói dịch vụ thường"], ["goi_cao", "Gói giá trị cao"], ["mang", "Màng RO · Korihome"]];
const CHE_DO: Record<string, string> = { chinh_thuc: "Chính thức", thu_viec: "Thử việc", ho_tro: "Hỗ trợ mức tối thiểu", loai: "Không tính Q3" };
const pt = (n: number) => `${(Math.round(n * 10000) / 100).toLocaleString("vi-VN")}%`;
const docKy = (s: string) => { const m = s.trim().match(/^(\d{1,2})\s*\/\s*(\d{4})$/); return m ? `${m[2]}${m[1].padStart(2, "0")}` : s.replace(/\D/g, ""); };
const kyDung = (k: string) => /^20\d{2}(0[1-9]|1[0-2])$/.test(k);
const hienKy = (k: string) => (kyDung(k) ? `${k.slice(4)}/${k.slice(0, 4)}` : "");

/** Chinh sach tinh Q3 theo ky (backend routes/chinhSachQ3.ts, BRD thiet-ke/tinh-q3-tu-lada.html buoc 1). */
export default function ChinhSachQ3() {
  const [sp, setSp] = useSearchParams();
  const { nhap } = useQuyen();
  const qc = useQueryClient();
  const toast = useToast();
  const file = useRef<HTMLInputElement>(null);
  const [tam, setTam] = useState<null | "sua" | "sao" | "xoa">(null);
  const [nguoi, setNguoi] = useState<Nguoi | "moi" | null>(null);
  const [tep, setTep] = useState<{ ten: string; du_lieu: Cs; nguoi: Partial<Nguoi>[] } | null>(null);
  const [chon, setChon] = useState<Set<string | number>>(new Set());
  const ky = sp.get("cs");
  const q = useQuery({ queryKey: ["q3-cs", ky], queryFn: () => api.get<Dl>(`/q3-chinh-sach${ky ? `?ky=${ky}` : ""}`) });
  const d = q.data, b = d?.ban ?? null, x = b?.du_lieu;
  const chonKy = (k: string) => { const n = new URLSearchParams(sp); n.set("cs", k); setSp(n, { replace: true }); };
  useThanhTren({ tieuDe: "Chính sách Q3", truoc: d?.cac_ky.length ? (
    <span className="kychon gd-p"><select value={b?.ky ?? ""} onChange={(e) => chonKy(e.target.value)} title="Chính sách áp từ kỳ">
      {d.cac_ky.map((k) => <option key={k} value={k}>Q3 từ {kyNhan(k).toLowerCase()}</option>)}</select></span>) : undefined }, [b?.ky, d?.cac_ky.length]);
  const duoc = nhap && !d?.khoa_boi;
  const xong = (k?: string) => { setTam(null); setNguoi(null); setTep(null); setChon(new Set()); if (k) chonKy(k); qc.invalidateQueries({ queryKey: ["q3-cs"] }); };
  const moFile = async (f: File) => {
    try { const j = JSON.parse(await f.text()); if (!j?.du_lieu?.vung) throw new Error("File không đúng mẫu chính sách Q3"); setTep({ ten: f.name, du_lieu: j.du_lieu, nguoi: j.nguoi ?? [] }); }
    catch (e) { toast(e instanceof SyntaxError ? "File không đọc được (cần file .json)" : loiVN(e)); }
    if (file.current) file.current.value = "";
  };
  return (
    <div className="gd-p">
      {b && x ? <>
        <p className="ghichu" style={{ margin: "0 2px 8px" }}>{d?.khoa_boi ? <b>Đang dùng cho {kyNhan(d.khoa_boi)} đã khoá — chỉ xem; muốn đổi hãy tạo chính sách kỳ mới.</b> : <>Áp từ {kyNhan(b.ky)} cho tới kỳ có chính sách riêng tiếp theo.</>}
          {" "}Sửa gần nhất {gioDu(b.sua_luc ?? b.tao_luc)} · {b.sua_boi ?? b.tao_boi}. Giá tách loại linh kiện nằm ở màn Bảng giá Q3.</p>
        <div className="g3" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))", gap: 10, marginBottom: 10 }}>
          {[x.vung.bac, x.vung.nam].map((v) => <TheHop key={v.ten} tieuDe={`${v.ten} · ${v.tinh.join(", ")}`} dong={[
            ...v.nguong.map((n, i): [string, string] => [`Bậc ${i + 1} từ`, tien(n)]),
            ...(v.tach_ngay ? [[<b key="t">Từ ngày {v.tach_ngay} xét riêng</b>, ""] as [any, string], ...(v.nguong_2 ?? []).map((n, i): [string, string] => [`Giai đoạn 2 · bậc ${i + 1} từ`, tien(n)])] : [["Tách giai đoạn", "Không"] as [string, string]]),
            ["Gói giá trị cao từ", tien(v.goi_cao_tu)]]} />)}
          <TheHop tieuDe="Tỷ lệ theo bậc 1 · 2 · 3" dong={[...TEN_LOAI.map(([k, l]): [string, string] => [l, x.ty_le[k].map(pt).join(" · ")]), ["Thử việc (khi chưa đạt ngưỡng)", pt(x.thu_viec)], ["Hệ số nguồn", String(x.he_so_nguon).replace(".", ",")], ["Hệ số năng suất", String(x.he_so_nang_suat).replace(".", ",")]]} />
          {[x.vung.bac, x.vung.nam].map((v) => <TheHop key={"m" + v.ten} tieuDe={`Thưởng mốc · ${v.ten}`} dong={v.moc.length ? v.moc.map((m): [string, string] => [`Từ ${tien(m.tu)}`, m.ty_le_lv2 == null ? pt(m.ty_le) : `${pt(m.ty_le)} (LV2/LV3: ${pt(m.ty_le_lv2)})`]) : [["Không có", ""]]} />)}
          <TheHop tieuDe="Lấy đơn và cảnh báo" dong={[...x.nguon_lead.map((n, i): [string, string] => [`Nguồn đơn ${i + 1}`, n]), ["Cờ sát ngưỡng", `± ${pt(x.canh_bao.sat_nguong)}`], ["Cờ số đơn giảm quá", pt(x.canh_bao.don_giam)]]} />
        </div>
        <BangDemo<Nguoi> id="q3-nguoi" dong={b.nguoi} tieuDe="Người xử lý riêng" khoa={(r) => r.tai_khoan} chon={duoc ? chon : undefined} onChon={duoc ? setChon : undefined} bam={duoc ? (r) => setNguoi(r) : undefined}
          soDongTrang={[20, 50, 100]} tenFile={`q3-nguoi-${b.ky}`}
          cot={[
            { k: "tai_khoan", l: "Tài khoản Lada", t: "text", m: "title" }, { k: "ten", l: "Tên", t: "text", m: "sub", v: (r) => r.ten ?? "" },
            { k: "che_do", l: "Chế độ", t: "set", m: "badge", v: (r) => CHE_DO[r.che_do], r: (r) => <span className={`badge ${r.che_do === "loai" ? "b-err" : r.che_do === "chinh_thuc" ? "b-ok" : "b-warn"}`}>{CHE_DO[r.che_do]}</span> },
            { k: "hang", l: "Hạng", t: "set", v: (r) => r.hang }, { k: "tinh_cho", l: "Doanh thu tính cho", t: "text", v: (r) => r.tinh_cho ?? "", r: (r) => r.tinh_cho ?? "chính người này" },
            { k: "ghi_chu", l: "Ghi chú", t: "text", v: (r) => r.ghi_chu ?? "" }, { k: "sua_boi", l: "Sửa bởi", t: "set", v: (r) => r.sua_boi }, { k: "sua_luc", l: "Sửa lúc", t: "date", v: (r) => r.sua_luc.slice(0, 10), r: (r) => gioDu(r.sua_luc) },
          ]}
          trong="Chưa có ai cần xử lý riêng — mọi người tính chính thức, hạng LV1" />
      </> : <div className="card" style={{ padding: 24, textAlign: "center" }}>{q.isLoading ? "Đang tải…" : <><b>Chưa có chính sách Q3.</b><p className="ghichu" style={{ margin: "6px 0 0" }}>Bấm “Nhập từ file” để nạp bộ đầu tiên, hoặc “Nhập tay”.</p></>}</div>}
      <input ref={file} type="file" accept=".json" hidden onChange={(e) => e.target.files?.[0] && moFile(e.target.files[0])} />
      {nhap && <ThanhViec buoc={chon.size ? `Đã chọn ${chon.size} người` : "Chính sách Q3"} buocXanh={chon.size > 0} vaiTro={<VaiTroToi />}
        moTa={d?.khoa_boi ? "Đã khoá theo kỳ lương" : b ? "Sửa áp cho kỳ đang chọn; đổi từ kỳ sau thì tạo bản mới" : "Nạp bộ chính sách đầu tiên"}
        chinh={chon.size ? { label: "Bỏ khỏi danh sách…", onClick: () => setTam("xoa") } : b ? (duoc ? { label: "Sửa chính sách…", onClick: () => setTam("sua") } : { label: "Tạo cho kỳ mới…", onClick: () => setTam("sao") }) : { label: "Nhập từ file…", onClick: () => file.current?.click() }}
        phu={chon.size ? [{ label: "Bỏ chọn", onClick: () => setChon(new Set()) }] : b ? [...(duoc ? [{ label: "+ Người xử lý riêng", onClick: () => setNguoi("moi") }, { label: "Tạo cho kỳ mới…", onClick: () => setTam("sao") }] : []), { label: "Nhập từ file…", onClick: () => file.current?.click() }]
          : [{ label: "Nhập tay…", onClick: () => setTam("sua") }]} />}
      {tam === "sua" && <TamSua ky={b?.ky ?? null} cu={x ?? null} tinh={d?.tinh ?? []} onClose={() => setTam(null)} onXong={xong} />}
      {tam === "sao" && b && <TamSao tu={b.ky} moiNhat={d!.cac_ky[0]} onClose={() => setTam(null)} onXong={xong} />}
      {tam === "xoa" && b && <TamXoa ky={b.ky} ds={[...chon].map(String)} onClose={() => setTam(null)} onXong={() => xong()} />}
      {nguoi && b && <TamNguoi ky={b.ky} x={nguoi === "moi" ? null : nguoi} onClose={() => setNguoi(null)} onXong={() => xong()} />}
      {tep && <TamTep tep={tep} kyMacDinh={b?.ky ?? null} onClose={() => setTep(null)} onXong={xong} />}
    </div>
  );
}

const loiDs = (e: unknown) => (e instanceof ApiLoi && e.ma === "DU_LIEU_LOI" ? ((e.chiTiet as any)?.loi ?? []).map((z: any) => z.loi as string) : null);
function HopLoi({ ds }: { ds: string[] }) { return ds.length ? <div className="card" style={{ marginTop: 10 }}><b className="so-duong">Chưa lưu — cần sửa:</b><ul style={{ margin: "6px 0 0", paddingLeft: 18, fontSize: 13 }}>{ds.map((x) => <li key={x}>{x}</li>)}</ul></div> : null; }

// ---- form: moi o la chuoi; tien go dong, ty le go % ----
type F = Record<string, string>;
const ST = (n: number | null | undefined) => (n == null ? "" : n.toLocaleString("vi-VN"));
const SP = (n: number | null | undefined) => (n == null ? "" : String(Math.round(n * 1e6) / 1e4).replace(".", ","));
const dt = (s: string | undefined) => { const t = (s ?? "").replace(/[\s.đ]/g, ""); return /^\d+$/.test(t) ? Number(t) : NaN; };
const dp = (s: string | undefined) => { const t = (s ?? "").replace(/[\s%]/g, "").replace(",", "."); return /^\d+(\.\d+)?$/.test(t) ? Math.round(Number(t) * 1e4) / 1e6 : NaN; };
const ds = (s: string | undefined) => { const t = (s ?? "").trim().replace(",", "."); return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN; };
const SO_MOC = 6;
function raForm(c: Cs | null): F {
  const f: F = { bac_ten: "Miền Bắc", nam_ten: "Miền Nam", bac_tinh: "Hà Nội", nam_tinh: "Hồ Chí Minh, Bình Dương, Đồng Nai", he_so_nguon: "1", he_so_nang_suat: "1", nguon_lead: "KRF Tổng đài Bảo hành\nKRF Sự cố" };
  if (!c) return f;
  for (const v of ["bac", "nam"] as const) { const z = c.vung[v]; f[`${v}_ten`] = z.ten; f[`${v}_tinh`] = z.tinh.join(", "); f[`${v}_tach`] = z.tach_ngay == null ? "" : String(z.tach_ngay); f[`${v}_goi`] = ST(z.goi_cao_tu);
    for (let i = 0; i < 3; i++) { f[`${v}_n${i}`] = ST(z.nguong[i]); f[`${v}_s${i}`] = ST(z.nguong_2?.[i]); }
    z.moc.forEach((m, i) => { f[`${v}_m${i}`] = ST(m.tu); f[`${v}_p${i}`] = SP(m.ty_le); f[`${v}_q${i}`] = SP(m.ty_le_lv2); }); }
  for (const [l] of TEN_LOAI) for (let i = 0; i < 3; i++) f[`tl_${l}${i}`] = SP(c.ty_le[l][i]);
  return { ...f, he_so_nguon: String(c.he_so_nguon).replace(".", ","), he_so_nang_suat: String(c.he_so_nang_suat).replace(".", ","), thu_viec: SP(c.thu_viec), nguon_lead: c.nguon_lead.join("\n"), cb_nguong: SP(c.canh_bao.sat_nguong), cb_giam: SP(c.canh_bao.don_giam) };
}
/** NaN -> JSON null -> may chu bao dung o nao sai */
function tuForm(f: F, soMoc: number): unknown {
  const v = (k: string) => { const tach = (f[`${k}_tach`] ?? "").trim(); return { ten: f[`${k}_ten`] ?? "", tinh: (f[`${k}_tinh`] ?? "").split(",").map((s) => s.trim()).filter(Boolean), nguong: [0, 1, 2].map((i) => dt(f[`${k}_n${i}`])), tach_ngay: tach ? Number(tach) : null,
    nguong_2: tach ? [0, 1, 2].map((i) => dt(f[`${k}_s${i}`])) : null, goi_cao_tu: dt(f[`${k}_goi`]),
    moc: Array.from({ length: soMoc }, (_, i) => i).filter((i) => ["m", "p", "q"].some((z) => (f[`${k}_${z}${i}`] ?? "").trim())).map((i) => ({ tu: dt(f[`${k}_m${i}`]), ty_le: dp(f[`${k}_p${i}`]), ty_le_lv2: (f[`${k}_q${i}`] ?? "").trim() ? dp(f[`${k}_q${i}`]) : null })) }; };
  return { vung: { bac: v("bac"), nam: v("nam") }, ty_le: Object.fromEntries(TEN_LOAI.map(([l]) => [l, [0, 1, 2].map((i) => dp(f[`tl_${l}${i}`]))])), he_so_nguon: ds(f.he_so_nguon), he_so_nang_suat: ds(f.he_so_nang_suat), thu_viec: dp(f.thu_viec),
    nguon_lead: (f.nguon_lead ?? "").split("\n").map((s) => s.trim()).filter(Boolean), canh_bao: { sat_nguong: dp(f.cb_nguong), don_giam: dp(f.cb_giam) } };
}

interface AnhHuong { ky_thu: string; cac_ky: string[]; so_don: number; truoc: { tong: number; nguoi: number } | null; sau: { tong: number; nguoi: number }; them_pham_vi: string[];
  doi: { tai_khoan: string; ten: string | null; ktv: string | null; dt: number; truoc: number; sau: number }[] }
/** Ket qua tinh thu: tong + tung nguoi doi so (backend /q3-chinh-sach/xem-truoc) */
function HopAnhHuong({ x, onKy }: { x: AnhHuong; onKy: (ky: string) => void }) {
  const dau = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${tien(Math.abs(n))}`, chenh = x.sau.tong - (x.truoc?.tong ?? 0);
  return <div className="card" style={{ marginTop: 10, fontSize: 13.5 }}>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}><b>Tính thử trên</b><select value={x.ky_thu} onChange={(e) => onKy(e.target.value)} title="Kỳ tính thử" style={{ width: "auto" }}>{x.cac_ky.map((k) => <option key={k} value={k}>{kyNhan(k)}</option>)}</select><span className="ghichu">{x.so_don.toLocaleString("vi-VN")} đơn</span></div>
    <p style={{ margin: "8px 0 4px" }}>{x.truoc ? <>Tổng Q3 {tien(x.truoc.tong)} → <b>{tien(x.sau.tong)}</b> ({chenh ? dau(chenh) : "không đổi"}) · số người đạt {x.truoc.nguoi} → <b>{x.sau.nguoi}</b></> : <>Kỳ này chưa có chính sách cũ để so. Tổng Q3 <b>{tien(x.sau.tong)}</b> · {x.sau.nguoi} người đạt</>}</p>
    {x.them_pham_vi.length > 0 && <p className="so-duong" style={{ margin: "4px 0" }}>Tỉnh / nguồn đơn mới thêm ({x.them_pham_vi.join(", ")}) chưa có đơn trong kỳ thử, nên số trên còn thiếu. Lưu xong cần kéo lại từ Lada.</p>}
    {x.doi.length ? <div style={{ maxHeight: 260, overflow: "auto" }}>{x.doi.map((d) => <div key={d.tai_khoan} style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "5px 0", borderTop: "1px solid #f0f0f3" }}><span style={{ minWidth: 0, overflowWrap: "anywhere" }}><b>{d.tai_khoan}</b> <span className="ghichu">{d.ten ?? ""} · doanh thu {tien(d.dt)}</span></span><span style={{ textAlign: "right", whiteSpace: "nowrap" }}>{tien(d.truoc)} → <b>{tien(d.sau)}</b><br /><span className="ghichu">{dau(d.sau - d.truoc)}</span></span></div>)}</div> : <p className="ghichu" style={{ margin: 0 }}>Không ai đổi số.</p>}
  </div>;
}

function TamSua({ ky, cu, tinh, onClose, onXong }: { ky: string | null; cu: Cs | null; tinh: string[]; onClose: () => void; onXong: (k?: string) => void }) {
  const toast = useToast();
  const soMoc = Math.max(SO_MOC, (cu?.vung.bac.moc.length ?? 0) + 1, (cu?.vung.nam.moc.length ?? 0) + 1);
  const [f, setF] = useState<F>(() => raForm(cu)), [k, setK] = useState(ky ? hienKy(ky) : ""), [lyDo, setLyDo] = useState(""), [loi, setLoi] = useState<string[]>([]);
  const [ah, setAh] = useState<AnhHuong | null>(null);
  const o = (n: string, nhan: string, kieu: "numeric" | "decimal" | "text" = "numeric") => <label key={n}>{nhan}<input inputMode={kieu} value={f[n] ?? ""} onChange={(e) => { setF({ ...f, [n]: e.target.value }); setAh(null); }} /></label>;
  const ok = async () => {
    const kk = docKy(k);
    if (!kyDung(kk)) return toast("Nhập kỳ dạng tháng/năm, vd 11/2026");
    if (!lyDo.trim()) return toast("Cần nhập lý do");
    try { const r = await api.post<{ khong_doi?: boolean }>("/q3-chinh-sach/ghi", { ky: kk, du_lieu: tuForm(f, soMoc), ly_do: lyDo }); toast(r.khong_doi ? "Không có gì thay đổi" : "Đã lưu chính sách Q3"); onXong(kk); }
    catch (e) { const l = loiDs(e); if (l) setLoi(l); else toast(loiVN(e)); }
  };
  const xemTruoc = async (kyThu?: string) => {
    const kk = docKy(k);
    if (!kyDung(kk)) return toast("Nhập kỳ dạng tháng/năm, vd 11/2026");
    setLoi([]);
    try { setAh(await api.post<AnhHuong>("/q3-chinh-sach/xem-truoc", { ky: kk, du_lieu: tuForm(f, soMoc), ky_thu: kyThu })); }
    catch (e) { setAh(null); const l = loiDs(e); if (l) setLoi(l); else toast(loiVN(e)); }
  };
  const h = (t: string) => <h4 style={{ margin: "16px 0 6px", fontSize: 14 }}>{t}</h4>;
  return (
    <TamTruot tieuDe={ky ? `Sửa chính sách Q3 · ${kyNhan(ky)}` : "Nhập chính sách Q3"} onClose={onClose} nutOk="Lưu" onOk={ok} rong={760}>
      <p className="ghichu">Tiền gõ số đồng, tỷ lệ gõ phần trăm (vd 7 hoặc 1,5). 4 tỉnh áp Q3: {tinh.join(", ")}.</p>
      <div className="form-luoi">{!ky && <label>Áp từ kỳ (tháng/năm)<input value={k} onChange={(e) => setK(e.target.value)} placeholder="vd 11/2026" /></label>}<label>Lý do (bắt buộc)<input value={lyDo} onChange={(e) => setLyDo(e.target.value)} /></label></div>
      <div style={{ marginTop: 10 }}><button className="btn sm" onClick={() => xemTruoc()}>Xem trước ảnh hưởng</button> <span className="ghichu">Tính thử trên đơn đã kéo, chưa lưu gì.</span></div>
      {ah && <HopAnhHuong x={ah} onKy={xemTruoc} />}
      <HopLoi ds={loi} />
      {(["bac", "nam"] as const).map((v) => <div key={v}>{h(f[`${v}_ten`] || v)}
        <div className="form-luoi">{o(`${v}_ten`, "Tên vùng", "text")}{o(`${v}_tinh`, "Tỉnh (cách nhau dấu phẩy)", "text")}{o(`${v}_goi`, "Gói giá trị cao từ")}</div>
        <div className="form-luoi" style={{ marginTop: 8 }}>{[0, 1, 2].map((i) => o(`${v}_n${i}`, `Bậc ${i + 1} từ`))}</div>
        <div className="form-luoi" style={{ marginTop: 8 }}>{o(`${v}_tach`, "Tách từ ngày (trống = không)")}{(f[`${v}_tach`] ?? "").trim() && [0, 1, 2].map((i) => o(`${v}_s${i}`, `Giai đoạn 2 · bậc ${i + 1} từ`))}</div>
        <p className="ghichu" style={{ margin: "10px 0 4px" }}>Thưởng mốc (dòng trống = bỏ)</p>
        {Array.from({ length: soMoc }, (_, i) => <div key={i} style={{ display: "grid", gridTemplateColumns: "minmax(0,2fr) minmax(0,1fr) minmax(0,1fr)", gap: 8, marginBottom: 6 }} className="form-luoi">{o(`${v}_m${i}`, i ? "" : "Doanh thu từ")}{o(`${v}_p${i}`, i ? "" : "Tỷ lệ %", "decimal")}{o(`${v}_q${i}`, i ? "" : "LV2/LV3 %", "decimal")}</div>)}
      </div>)}
      {h("Tỷ lệ theo bậc (%)")}
      {TEN_LOAI.map(([l, t]) => <div key={l} style={{ display: "grid", gridTemplateColumns: "minmax(0,1.6fr) repeat(3,minmax(0,1fr))", gap: 8, marginBottom: 6, alignItems: "end" }} className="form-luoi"><span style={{ fontSize: 13.5, paddingBottom: 8 }}>{t}</span>{[0, 1, 2].map((i) => o(`tl_${l}${i}`, l === "thuong" ? `Bậc ${i + 1}` : "", "decimal"))}</div>)}
      {h("Hệ số, nguồn đơn, cảnh báo")}
      <div className="form-luoi">{o("he_so_nguon", "Hệ số nguồn", "decimal")}{o("he_so_nang_suat", "Hệ số năng suất", "decimal")}{o("thu_viec", "Thử việc (% khi chưa đạt ngưỡng)", "decimal")}{o("cb_nguong", "Cờ sát ngưỡng ± %", "decimal")}{o("cb_giam", "Cờ số đơn giảm quá %", "decimal")}
        <label style={{ gridColumn: "1 / -1" }}>Nguồn đơn Lada được tính (mỗi dòng 1 nguồn)<textarea value={f.nguon_lead ?? ""} onChange={(e) => { setF({ ...f, nguon_lead: e.target.value }); setAh(null); }} /></label></div>
    </TamTruot>
  );
}

function TamTep({ tep, kyMacDinh, onClose, onXong }: { tep: { ten: string; du_lieu: Cs; nguoi: Partial<Nguoi>[] }; kyMacDinh: string | null; onClose: () => void; onXong: (k?: string) => void }) {
  const toast = useToast();
  const [k, setK] = useState(kyMacDinh ? hienKy(kyMacDinh) : ""), [lyDo, setLyDo] = useState(""), [loi, setLoi] = useState<string[]>([]);
  const ok = async () => {
    const kk = docKy(k);
    if (!kyDung(kk)) return toast("Nhập kỳ dạng tháng/năm, vd 11/2026");
    if (!lyDo.trim()) return toast("Cần nhập lý do");
    try { await api.post("/q3-chinh-sach/ghi", { ky: kk, du_lieu: tep.du_lieu, ly_do: lyDo }); if (tep.nguoi.length) await api.post("/q3-chinh-sach/nguoi", { ky: kk, dong: tep.nguoi, ly_do: lyDo }); toast("Đã nạp chính sách Q3 — kiểm lại số trên màn"); onXong(kk); }
    catch (e) { const l = loiDs(e); if (l) setLoi(l); else toast(loiVN(e)); }
  };
  return (
    <TamTruot tieuDe="Nhập chính sách từ file" onClose={onClose} nutOk="Ghi" onOk={ok}>
      <p className="ghichu"><b>{tep.ten}</b> · {tep.nguoi.length} người xử lý riêng. Nếu kỳ này đã có chính sách thì bộ trong file <b>thay thế</b> (nhật ký giữ bản cũ).</p>
      <div className="form-luoi"><label>Áp từ kỳ (tháng/năm)<input value={k} onChange={(e) => setK(e.target.value)} placeholder="vd 11/2026" /></label><label>Lý do (bắt buộc)<input value={lyDo} onChange={(e) => setLyDo(e.target.value)} /></label></div>
      <HopLoi ds={loi} />
    </TamTruot>
  );
}
function TamSao({ tu, moiNhat, onClose, onXong }: { tu: string; moiNhat: string; onClose: () => void; onXong: (k: string) => void }) {
  const toast = useToast();
  const [den, setDen] = useState(hienKy(kyCong(moiNhat, 1)));
  const ok = async () => { const k = docKy(den); if (!kyDung(k)) return toast("Nhập kỳ dạng tháng/năm, vd 12/2026"); try { await api.post("/q3-chinh-sach/sao", { tu, den: k }); toast(`Đã tạo chính sách Q3 ${kyNhan(k)}`); onXong(k); } catch (e) { toast(loiVN(e)); } };
  return <TamTruot tieuDe={`Tạo cho kỳ mới (sao từ ${kyNhan(tu)})`} onClose={onClose} nutOk="Tạo" onOk={ok}><div className="form-luoi"><label>Áp từ kỳ (tháng/năm)<input value={den} onChange={(e) => setDen(e.target.value)} /></label></div>
    <p className="ghichu">Sao cả chính sách và danh sách người xử lý riêng. Kỳ không có bản riêng tự dùng bản của kỳ gần nhất trước đó.</p></TamTruot>;
}
function TamXoa({ ky, ds: tk, onClose, onXong }: { ky: string; ds: string[]; onClose: () => void; onXong: () => void }) {
  const toast = useToast();
  const [l, setL] = useState("");
  const ok = async () => { if (!l.trim()) return toast("Cần nhập lý do"); try { await api.post("/q3-chinh-sach/nguoi-xoa", { ky, tai_khoan: tk, ly_do: l }); toast("Đã bỏ khỏi danh sách"); onXong(); } catch (e) { toast(loiVN(e)); } };
  return <TamTruot tieuDe={`Bỏ ${tk.length} người khỏi danh sách riêng`} onClose={onClose} nutOk="Bỏ" okCls="warn" onOk={ok}><div className="form-luoi"><label>Lý do (bắt buộc)<input value={l} onChange={(e) => setL(e.target.value)} /></label></div><p className="ghichu">Các tài khoản này quay về: chính thức, hạng LV1, doanh thu tính cho chính họ.</p></TamTruot>;
}
function TamNguoi({ ky, x, onClose, onXong }: { ky: string; x: Nguoi | null; onClose: () => void; onXong: () => void }) {
  const toast = useToast();
  const [g, setG] = useState({ tai_khoan: x?.tai_khoan ?? "", tinh_cho: x?.tinh_cho ?? "", hang: x?.hang ?? "LV1", che_do: x?.che_do ?? "chinh_thuc", ghi_chu: x?.ghi_chu ?? "" }), [l, setL] = useState("");
  const s = (k: keyof typeof g) => ({ value: g[k], onChange: (e: { target: { value: string } }) => setG({ ...g, [k]: e.target.value }) });
  const ok = async () => { if (!l.trim()) return toast("Cần nhập lý do"); try { await api.post("/q3-chinh-sach/nguoi", { ky, dong: [g], ly_do: l }); toast("Đã lưu"); onXong(); } catch (e) { toast(loiVN(e)); } };
  return (
    <TamTruot tieuDe={x ? `Sửa · ${x.tai_khoan}` : "Thêm người xử lý riêng"} onClose={onClose} nutOk="Lưu" onOk={ok}>
      <div className="form-luoi">{!x && <label>Tài khoản Lada<input {...s("tai_khoan")} placeholder="vd ten.mb1" /></label>}
        <label>Chế độ<select {...s("che_do")}>{Object.entries(CHE_DO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label>Hạng<select {...s("hang")}>{["LV1", "LV2", "LV3"].map((v) => <option key={v}>{v}</option>)}</select></label>
        <label>Doanh thu tính cho (trống = chính họ)<input {...s("tinh_cho")} placeholder="vd ten.mn1" /></label>
        <label style={{ gridColumn: "1 / -1" }}>Ghi chú<input {...s("ghi_chu")} /></label><label style={{ gridColumn: "1 / -1" }}>Lý do (bắt buộc)<input value={l} onChange={(e) => setL(e.target.value)} /></label></div>
      <p className="ghichu">Dùng cho: người thử việc, hỗ trợ mức tối thiểu, hạng LV2 / LV3, tài khoản thợ của trạm (gán doanh thu về trạm), tài khoản dùng chung (Không tính Q3).</p>
    </TamTruot>
  );
}
