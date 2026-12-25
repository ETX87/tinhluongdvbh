import { useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiLoi, loiVN } from "../api/client";
import { BangDemo } from "../gd/Bang";
import { Kpi } from "../gd/Khoi";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { VaiTroToi, useQuyen } from "../lib/quyen";
import { gioDu, kyCong, kyNhan, tien } from "../lib/ky";
import { docBangGiaQ3, TEN_LOAI, type DongFile } from "../lib/docGiaQ3";
import { taiMau } from "../lib/docExcel";

interface Gia { ma: string; ten: string | null; dvt: string | null; loai: string; gia_ny: number | null; gia_dh: number | null; gia_dung: number | null; cap_nhat_boi: string; cap_nhat_luc: string }
interface KyGia { ky: string; cot_gia: string; nguon: string | null; tao_boi: string; tao_luc: string; so_ma: number }
interface Dl { cac_ky: KyGia[]; bang: (Omit<KyGia, "so_ma"> & { rows: Gia[] }) | null; khoa_boi: string | null }
interface Kq { them: number; doi: number; giu: number; vang: number; so_doi_gia: number; theo_loai: Record<string, number>;
  doi_gia: { ma: string; ten: string | null; truoc: { gia_ny: number | null; gia_dh: number | null; loai: string }; sau: { gia_ny: number | null; gia_dh: number | null; loai: string } }[] }
const TEN_COT: Record<string, string> = { dong_hanh: "Giá Đồng Hành", niem_yet: "Giá niêm yết" };
const LOAI_RIENG = ["mang_ro", "korihome", "goi_dv"];
const t0 = (n: number | null) => (n == null ? "—" : tien(n));

/** Bang gia linh kien tinh Q3, doi theo tung ky (backend routes/giaQ3.ts). */
export default function GiaQ3() {
  const [sp, setSp] = useSearchParams();
  const { nhap } = useQuyen();
  const qc = useQueryClient();
  const toast = useToast();
  const file = useRef<HTMLInputElement>(null);
  const [sua, setSua] = useState<Gia | "moi" | null>(null);
  const [tam, setTam] = useState<null | "sao" | "cot">(null);
  const [tep, setTep] = useState<{ ten: string; dong: DongFile[]; bo_qua: number; sheet: string[] } | null>(null);
  const ky = sp.get("kg");
  const q = useQuery({ queryKey: ["gia-q3", ky], queryFn: () => api.get<Dl>(`/gia-q3${ky ? `?ky=${ky}` : ""}`) });
  const d = q.data, b = d?.bang ?? null, rows = b?.rows ?? [];
  const chonKy = (k: string) => { const n = new URLSearchParams(sp); n.set("kg", k); setSp(n, { replace: true }); };
  useThanhTren({ tieuDe: "Bảng giá Q3", truoc: d?.cac_ky.length ? (
    <span className="kychon gd-p"><select value={b?.ky ?? ""} onChange={(e) => chonKy(e.target.value)} title="Bảng giá áp từ kỳ">
      {d.cac_ky.map((x) => <option key={x.ky} value={x.ky}>Giá Q3 {kyNhan(x.ky).toLowerCase()}</option>)}</select></span>) : undefined }, [b?.ky, d?.cac_ky.length]);
  const duoc = nhap && !d?.khoa_boi;
  const lamMoi = () => qc.invalidateQueries({ queryKey: ["gia-q3"] });
  const moFile = async (f: File) => {
    try { setTep({ ten: f.name, ...(await docBangGiaQ3(f)) }); } catch (e) { toast(loiVN(e)); }
    if (file.current) file.current.value = "";
  };
  const thieu = rows.filter((r) => LOAI_RIENG.includes(r.loai) && r.gia_dh == null).length;
  return (
    <div className="gd-p">
      {b && <div className="g5" style={{ marginBottom: 10 }}>
        <Kpi l="Số mã" v={rows.length.toLocaleString("vi-VN")} s={kyNhan(b.ky)} />
        <Kpi l="Màng RO · Korihome · Gói" v={LOAI_RIENG.map((l) => rows.filter((r) => r.loai === l).length).join(" · ")} s="loại có tỷ lệ Q3 riêng" cls="ok" />
        <Kpi l="Giá dùng tính Q3" v={TEN_COT[b.cot_gia]} s="ô trống thì lấy giá còn lại" />
        <Kpi l="Chưa có giá Đồng Hành" v={String(thieu)} s="trong 3 loại tỷ lệ riêng" cls={thieu && b.cot_gia === "dong_hanh" ? "cam" : ""} />
      </div>}
      {b && <p className="ghichu" style={{ margin: "0 2px 8px" }}>
        {d?.khoa_boi ? <b>Đang dùng cho {kyNhan(d.khoa_boi)} đã khoá — chỉ xem; muốn đổi giá hãy tạo bảng giá kỳ mới.</b>
          : <>Áp từ {kyNhan(b.ky)} cho tới kỳ có bảng giá riêng tiếp theo. Bấm 1 dòng để sửa.</>} Nguồn: {b.nguon ?? "—"} · tạo {gioDu(b.tao_luc)}.</p>}
      <BangDemo<Gia> id="gia-q3" dong={rows} tieuDe="Mã linh kiện" khoa={(r) => r.ma} soDongTrang={[50, 100, 200]} tenFile={`bang-gia-q3-${b?.ky ?? ""}`} bam={duoc ? (r) => setSua(r) : undefined}
        cot={[
          { k: "ma", l: "Mã", t: "text", m: "title" },
          { k: "ten", l: "Tên", t: "text", m: "sub", v: (r) => r.ten ?? "", r: (r) => <span className="o-gon" title={r.ten ?? ""}>{r.ten}</span> },
          { k: "loai", l: "Loại", t: "set", m: "badge", v: (r) => TEN_LOAI[r.loai] ?? r.loai, r: (r) => <span className={`badge ${LOAI_RIENG.includes(r.loai) ? "b-ok" : ""}`}>{TEN_LOAI[r.loai] ?? r.loai}</span> },
          { k: "gia_ny", l: "Giá niêm yết", t: "num", al: "r", r: (r) => t0(r.gia_ny) },
          { k: "gia_dh", l: "Giá Đồng Hành", t: "num", al: "r", r: (r) => t0(r.gia_dh) },
          { k: "gia_dung", l: "Giá tính Q3", t: "num", al: "r", m: "amt", r: (r) => <b>{t0(r.gia_dung)}</b> },
          { k: "dvt", l: "ĐVT", t: "set", v: (r) => r.dvt ?? "" },
          { k: "cap_nhat_boi", l: "Sửa bởi", t: "set", v: (r) => r.cap_nhat_boi },
          { k: "cap_nhat_luc", l: "Sửa lúc", t: "date", v: (r) => r.cap_nhat_luc.slice(0, 10), r: (r) => gioDu(r.cap_nhat_luc) },
        ]}
        trong={q.isLoading ? "Đang tải…" : "Chưa có bảng giá — bấm Nhập file Excel"} />
      <input ref={file} type="file" accept=".xlsx,.xls" hidden onChange={(e) => e.target.files?.[0] && moFile(e.target.files[0])} />
      {nhap && <ThanhViec buoc="Bảng giá Q3" vaiTro={<VaiTroToi />} moTa={d?.khoa_boi ? "Bảng giá đã khoá theo kỳ lương" : "Nhập file giá mới, hoặc tạo bảng giá cho kỳ kế tiếp rồi sửa"}
        chinh={{ label: "Nhập file Excel…", onClick: () => file.current?.click() }}
        phu={[...(b ? [{ label: "Tạo bảng giá kỳ mới…", onClick: () => setTam("sao") }] : []),
          ...(duoc && b ? [{ label: "+ Thêm mã", onClick: () => setSua("moi") }, { label: "Đổi cột giá…", onClick: () => setTam("cot") }] : []),
          { label: "Tải file mẫu", onClick: () => taiMau("mau-bang-gia-q3.xlsx", ["Mã", "Tên", "ĐVT", "Loại", "Giá niêm yết", "Giá Đồng Hành"], [["0000000001", "ví dụ — xoá dòng này", "PC", "Màng RO", 1000000, 900000]]) }]} />}
      {tep && <TamNhap tep={tep} kyMacDinh={b?.ky ?? ""} onClose={() => setTep(null)} onXong={(k) => { setTep(null); chonKy(k); lamMoi(); }} />}
      {sua && b && <TamSua ky={b.ky} x={sua === "moi" ? null : sua} onClose={() => setSua(null)} onXong={() => { setSua(null); lamMoi(); }} />}
      {tam === "sao" && b && <TamSao tu={b.ky} moiNhat={d!.cac_ky[0].ky} onClose={() => setTam(null)} onXong={(k) => { setTam(null); chonKy(k); lamMoi(); }} />}
      {tam === "cot" && b && <TamCot ky={b.ky} cu={b.cot_gia} onClose={() => setTam(null)} onXong={() => { setTam(null); lamMoi(); }} />}
    </div>
  );
}

const docKy = (s: string) => { const m = s.trim().match(/^(\d{1,2})\s*\/\s*(\d{4})$/); return m ? `${m[2]}${m[1].padStart(2, "0")}` : s.replace(/\D/g, ""); };
const kyDung = (k: string) => /^20\d{2}(0[1-9]|1[0-2])$/.test(k);
const hienKy = (k: string) => (kyDung(k) ? `${k.slice(4)}/${k.slice(0, 4)}` : "");

/** Nhap file: xem truoc thay doi -> ghi */
function TamNhap({ tep, kyMacDinh, onClose, onXong }: { tep: { ten: string; dong: DongFile[]; bo_qua: number; sheet: string[] }; kyMacDinh: string; onClose: () => void; onXong: (k: string) => void }) {
  const toast = useToast();
  const [ky, setKy] = useState(hienKy(kyMacDinh)), [lyDo, setLyDo] = useState("");
  const [kq, setKq] = useState<(Kq & { ky: string }) | null>(null), [loi, setLoi] = useState<string[]>([]), [ban, setBan] = useState(false);
  const goi = async (xem: boolean) => {
    const k = docKy(ky);
    if (!kyDung(k)) return toast("Nhập kỳ dạng tháng/năm, vd 11/2026");
    if (!xem && !lyDo.trim()) return toast("Cần nhập lý do");
    setBan(true); setLoi([]);
    try { const r = await api.post<Kq>("/gia-q3/nhap", { ky: k, nguon: tep.ten, xem_truoc: xem, ly_do: lyDo, dong: tep.dong });
      if (xem) setKq({ ...r, ky: k }); else { toast(`Đã ghi: thêm ${r.them}, đổi ${r.doi} mã`); onXong(k); } }
    catch (e) { setKq(null); if (e instanceof ApiLoi && e.ma === "DU_LIEU_LOI") setLoi(((e.chiTiet as any)?.loi ?? []).map((x: any) => `Dòng ${x.dong}: ${x.loi}`)); else toast(loiVN(e)); }
    finally { setBan(false); }
  };
  const sanSang = kq && kq.ky === docKy(ky);
  return (
    <TamTruot tieuDe="Nhập bảng giá Q3" onClose={onClose} rong={720} nutOk={ban ? "Đang xử lý…" : sanSang ? "Ghi bảng giá" : "Xem trước thay đổi"} onOk={() => !ban && goi(!sanSang)}>
      <p className="ghichu"><b>{tep.ten}</b> · đọc {tep.sheet.length} sheet ({tep.sheet.join(", ")}) · {tep.dong.length.toLocaleString("vi-VN")} mã có giá{tep.bo_qua ? ` · bỏ qua ${tep.bo_qua.toLocaleString("vi-VN")} mã không có giá` : ""}</p>
      <div className="form-luoi">
        <label>Áp từ kỳ (tháng/năm)<input value={ky} onChange={(e) => setKy(e.target.value)} placeholder="vd 11/2026" /></label>
        <label>Lý do (bắt buộc khi ghi)<input value={lyDo} onChange={(e) => setLyDo(e.target.value)} placeholder="vd bảng giá mới từ công ty" /></label>
      </div>
      {loi.length > 0 && <div className="card" style={{ marginTop: 10 }}><b className="so-duong">File có lỗi — chưa ghi gì</b><ul style={{ margin: "6px 0 0", paddingLeft: 18, fontSize: 13 }}>{loi.map((x) => <li key={x}>{x}</li>)}</ul></div>}
      {sanSang && <div style={{ marginTop: 12 }}>
        <p style={{ margin: "0 0 6px" }}><b>{kyNhan(kq.ky)}:</b> thêm <b>{kq.them.toLocaleString("vi-VN")}</b> · đổi <b>{kq.doi.toLocaleString("vi-VN")}</b> · giữ nguyên {kq.giu.toLocaleString("vi-VN")}{kq.vang ? ` · ${kq.vang.toLocaleString("vi-VN")} mã đang có nhưng không có trong file (giữ lại)` : ""}</p>
        <p className="ghichu">Trong file: {Object.entries(kq.theo_loai).filter(([, v]) => v).map(([k, v]) => `${TEN_LOAI[k]} ${v.toLocaleString("vi-VN")}`).join(" · ")}. Loại của mã mới do máy nhận theo tên — kiểm lại sau khi ghi.</p>
        {kq.so_doi_gia > 0 && <div style={{ maxHeight: 260, overflow: "auto", fontSize: 13 }}><b>{kq.so_doi_gia} mã đổi giá / loại{kq.so_doi_gia > kq.doi_gia.length ? ` (hiện ${kq.doi_gia.length})` : ""}</b>
          {kq.doi_gia.map((x) => <div key={x.ma} style={{ padding: "4px 0", borderBottom: "1px solid #f0f0f3" }}><b>{x.ma}</b> {x.ten} — niêm yết {t0(x.truoc.gia_ny)} → <b>{t0(x.sau.gia_ny)}</b> · Đồng Hành {t0(x.truoc.gia_dh)} → <b>{t0(x.sau.gia_dh)}</b>
            {x.truoc.loai !== x.sau.loai ? ` · ${TEN_LOAI[x.truoc.loai]} → ${TEN_LOAI[x.sau.loai]}` : ""}</div>)}</div>}
      </div>}
    </TamTruot>
  );
}

function TamSua({ ky, x, onClose, onXong }: { ky: string; x: Gia | null; onClose: () => void; onXong: () => void }) {
  const toast = useToast();
  const [g, setG] = useState({ ma: x?.ma ?? "", ten: x?.ten ?? "", loai: x?.loai ?? "", gia_ny: x?.gia_ny == null ? "" : String(x.gia_ny), gia_dh: x?.gia_dh == null ? "" : String(x.gia_dh), ly_do: "" });
  const o = (k: keyof typeof g) => ({ value: g[k], onChange: (e: { target: { value: string } }) => setG({ ...g, [k]: e.target.value }) });
  const ok = async () => {
    if (!g.ly_do.trim()) return toast("Cần nhập lý do");
    try { await api.post("/gia-q3/sua", { ky, ...g, loai: g.loai || undefined }); toast(x ? "Đã sửa giá" : "Đã thêm mã"); onXong(); } catch (e) { toast(loiVN(e)); }
  };
  return (
    <TamTruot tieuDe={x ? `Sửa giá · ${x.ma}` : "Thêm mã linh kiện"} onClose={onClose} nutOk="Lưu" onOk={ok}>
      <div className="form-luoi">
        {!x && <label>Mã<input {...o("ma")} /></label>}
        <label style={{ gridColumn: "1 / -1" }}>Tên<input {...o("ten")} /></label>
        <label>Loại<select {...o("loai")}>{!x && <option value="">Máy tự nhận theo tên</option>}{Object.entries(TEN_LOAI).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label>Giá niêm yết (gồm VAT)<input inputMode="numeric" {...o("gia_ny")} /></label>
        <label>Giá Đồng Hành<input inputMode="numeric" {...o("gia_dh")} placeholder="để trống = dùng giá niêm yết" /></label>
        <label style={{ gridColumn: "1 / -1" }}>Lý do (bắt buộc)<input {...o("ly_do")} /></label>
      </div>
      <p className="ghichu">Chỉ đổi cho bảng giá {kyNhan(ky).toLowerCase()}; các kỳ trước giữ nguyên.</p>
    </TamTruot>
  );
}

function TamSao({ tu, moiNhat, onClose, onXong }: { tu: string; moiNhat: string; onClose: () => void; onXong: (k: string) => void }) {
  const toast = useToast();
  const [den, setDen] = useState(hienKy(kyCong(moiNhat, 1)));
  const ok = async () => {
    const k = docKy(den);
    if (!kyDung(k)) return toast("Nhập kỳ dạng tháng/năm, vd 12/2026");
    try { const r = await api.post<{ so_ma: number }>("/gia-q3/sao", { tu, den: k }); toast(`Đã tạo bảng giá ${kyNhan(k)} (${r.so_ma.toLocaleString("vi-VN")} mã)`); onXong(k); } catch (e) { toast(loiVN(e)); }
  };
  return (
    <TamTruot tieuDe={`Tạo bảng giá kỳ mới (sao từ ${kyNhan(tu)})`} onClose={onClose} nutOk="Tạo" onOk={ok}>
      <div className="form-luoi"><label>Áp từ kỳ (tháng/năm)<input value={den} onChange={(e) => setDen(e.target.value)} placeholder="vd 12/2026" /></label></div>
      <p className="ghichu">Sao đủ giá, loại và cài đặt cột giá. Sau đó sửa từng mã hoặc nhập file giá mới cho kỳ này. Kỳ không có bảng riêng tự dùng bảng của kỳ gần nhất trước đó.</p>
    </TamTruot>
  );
}

function TamCot({ ky, cu, onClose, onXong }: { ky: string; cu: string; onClose: () => void; onXong: () => void }) {
  const toast = useToast();
  const [c, setC] = useState(cu), [lyDo, setLyDo] = useState("");
  const ok = async () => {
    if (c === cu) return toast("Chưa đổi cột giá");
    if (!lyDo.trim()) return toast("Cần nhập lý do");
    try { await api.post("/gia-q3/cai-dat", { ky, cot_gia: c, ly_do: lyDo }); toast(`Từ nay dùng ${TEN_COT[c]}`); onXong(); } catch (e) { toast(loiVN(e)); }
  };
  return (
    <TamTruot tieuDe={`Cột giá tính Q3 · ${kyNhan(ky)}`} onClose={onClose} nutOk="Lưu" onOk={ok}>
      <div className="form-luoi">
        <label>Dùng giá<select value={c} onChange={(e) => setC(e.target.value)}>{Object.entries(TEN_COT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label>Lý do (bắt buộc)<input value={lyDo} onChange={(e) => setLyDo(e.target.value)} /></label>
      </div>
      <p className="ghichu">Giá này để tách tiền màng RO / Korihome / gói dịch vụ khỏi tổng tiền đơn Lada. Mã trống giá ở cột đã chọn thì lấy cột còn lại.</p>
    </TamTruot>
  );
}
