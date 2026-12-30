import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { api, loiVN } from "../api/client";
import { BangDemo, type CotBang } from "../gd/Bang";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { VaiTroToi, useQuyen } from "../lib/quyen";
import { gioDu, kyNhan, tien } from "../lib/ky";

interface PhienBan { ky_hieu_luc: string; nguon: string | null; nap_luc: string; nap_boi: string; ghi_chu: string | null; so_ma: number; so_tieu_chuan: number }
interface MaDv { ma: string; ma_3t: string | null; thiet_bi: string | null; doi_tac: string | null; ma_doi_tac: string | null; nhom_tb: string | null; dich_vu: string | null;
  su_vu_1: string | null; su_vu_2: string | null; dvt: string | null; ghi_chu: string | null; don_gia: Record<string, number> }
interface TieuChuan { id: number; san_pham: string; san_pham_goc: string | null; hang: string | null; nhom_hang: string | null; dhkk: string | null; tinh_dt: string | null;
  nhom_tb_doi_tac: string | null; nhom_tb_3t: string | null; thiet_bi_3t: string | null; dich_vu: string | null; su_vu_1: string | null; ma_dv: string | null;
  he_so_thuong: number | null; cong_ca_ctv: number | null; thang_phan_loai: string | null; ghi_chu: string | null }

/** Chon phien ban tham so (?pb=YYYYMM) - mac dinh moi nhat. */
function usePhienBan() {
  const [sp, setSp] = useSearchParams();
  const q = useQuery({ queryKey: ["tham-so"], queryFn: () => api.get<{ ds: PhienBan[] }>("/tham-so") });
  const ds = q.data?.ds ?? [];
  const pb = sp.get("pb") ?? ds[0]?.ky_hieu_luc ?? null;
  const chon = (
    <span className="kychon gd-p">
      <select value={pb ?? ""} onChange={(e) => { const n = new URLSearchParams(sp); n.set("pb", e.target.value); setSp(n, { replace: true }); }} title="Phiên bản tham số (hiệu lực từ kỳ)">
        {ds.map((x) => <option key={x.ky_hieu_luc} value={x.ky_hieu_luc}>Tham số từ {kyNhan(x.ky_hieu_luc).replace("Kỳ ", "")}</option>)}
      </select>
    </span>
  );
  return { pb, ds, row: ds.find((x) => x.ky_hieu_luc === pb), chon };
}
const gon = (s: string | null) => <span className="o-gon" title={s ?? ""}>{s ?? ""}</span>;
const so = (n: number | null | undefined) => (n == null ? "" : Number(n).toLocaleString("vi-VN"));

export function MaDichVu() {
  const { pb, row, chon } = usePhienBan();
  const { nhap } = useQuyen();
  const qc = useQueryClient();
  const [sua, setSua] = useState<MaDv | null>(null);
  const q = useQuery({ queryKey: ["ma-dv", pb], queryFn: () => api.get<{ rows: MaDv[]; don_gia_nhan: [string, string][] }>(`/tham-so/ma-dich-vu?ky=${pb}`), enabled: !!pb });
  useThanhTren({ tieuDe: "Mã dịch vụ & đơn giá", truoc: chon }, [pb, row?.ky_hieu_luc]);
  const nhan = q.data?.don_gia_nhan ?? [];
  const HIEN = new Set(["gia_san_hn", "gia_san_hcm", "b2b_ctv_hn_cong", "b2b_ctv_hn_thuong"]);
  const cot: CotBang<MaDv>[] = [
    { k: "ma", l: "Mã DV", t: "text", m: "title" },
    { k: "ma_3t", l: "Mã 3T", t: "text" },
    { k: "nhom_tb", l: "Nhóm thiết bị", t: "set", v: (r) => r.nhom_tb ?? "" },
    { k: "thiet_bi", l: "Thiết bị", t: "text", m: "sub", r: (r) => gon(r.thiet_bi) },
    { k: "dich_vu", l: "Dịch vụ", t: "set", m: "badge", v: (r) => r.dich_vu ?? "" },
    { k: "su_vu_1", l: "Nhóm sự vụ cấp 1", t: "text", r: (r) => gon(r.su_vu_1) },
    { k: "su_vu_2", l: "Nhóm sự vụ cấp 2", t: "text", r: (r) => gon(r.su_vu_2) },
    { k: "doi_tac", l: "Đối tác", t: "set", v: (r) => r.doi_tac ?? "" },
    { k: "dvt", l: "ĐVT", t: "set", v: (r) => r.dvt ?? "" },
    ...nhan.map(([k, l]): CotBang<MaDv> => ({ k: "dg_" + k, l, t: "num", al: "r", v: (r) => r.don_gia[k] ?? null as any, r: (r) => so(r.don_gia[k]) })),
    { k: "ghi_chu", l: "Ghi chú", t: "text", r: (r) => gon(r.ghi_chu) },
  ];
  return (
    <div className="gd-p">
      {row && <p className="ghichu" style={{ margin: "0 2px 8px" }}>Phiên bản hiệu lực từ <b>{kyNhan(row.ky_hieu_luc)}</b> · {row.so_ma} mã · nạp {gioDu(row.nap_luc)} bởi {row.nap_boi} · nguồn: {row.nguon}</p>}
      <BangDemo id="ma-dv" cot={cot} dong={q.data?.rows ?? []} tieuDe="Mã dịch vụ" khoa={(r) => r.ma} bam={nhap ? (r) => setSua(r) : undefined} soDongTrang={[20, 50, 100, 500]} tenFile={`ma-dich-vu-${pb}`}
        anMacDinh={["ma_3t", "su_vu_2", "doi_tac", "ghi_chu", ...nhan.filter(([k]) => !HIEN.has(k)).map(([k]) => "dg_" + k)]}
        trong={q.isLoading ? "Đang tải…" : "Chưa có tham số — chạy scripts/nap_t10.py"} />
      {sua && pb && <TamSuaDonGia pb={pb} ma={sua.ma} cu={sua.don_gia} onClose={() => setSua(null)} onXong={() => { setSua(null); qc.invalidateQueries({ queryKey: ["ma-dv"] }); }} />}
    </div>
  );
}

export function MaTieuChuan() {
  const { pb, row, chon } = usePhienBan();
  const q = useQuery({ queryKey: ["ma-tc", pb], queryFn: () => api.get<{ rows: TieuChuan[] }>(`/tham-so/ma-tieu-chuan?ky=${pb}`), enabled: !!pb });
  useThanhTren({ tieuDe: "Mã tiêu chuẩn", truoc: chon }, [pb]);
  const cot: CotBang<TieuChuan>[] = [
    { k: "san_pham", l: "Sản phẩm", t: "text", m: "title", r: (r) => gon(r.san_pham) },
    { k: "san_pham_goc", l: "Tên gốc SP", t: "text", r: (r) => gon(r.san_pham_goc) },
    { k: "hang", l: "Hãng", t: "set", v: (r) => r.hang ?? "" },
    { k: "nhom_hang", l: "Nhóm hãng", t: "set", v: (r) => r.nhom_hang ?? "" },
    { k: "dhkk", l: "ĐHKK", t: "set", v: (r) => r.dhkk ?? "" },
    { k: "tinh_dt", l: "Tính doanh thu", t: "set", v: (r) => r.tinh_dt ?? "" },
    { k: "nhom_tb_doi_tac", l: "Nhóm TB (đối tác)", t: "set", v: (r) => r.nhom_tb_doi_tac ?? "" },
    { k: "nhom_tb_3t", l: "Nhóm TB (3T)", t: "set", v: (r) => r.nhom_tb_3t ?? "" },
    { k: "thiet_bi_3t", l: "Thiết bị (3T)", t: "set", v: (r) => r.thiet_bi_3t ?? "" },
    { k: "dich_vu", l: "Dịch vụ", t: "set", m: "badge", v: (r) => r.dich_vu ?? "" },
    { k: "su_vu_1", l: "Nhóm sự vụ cấp 1", t: "set", v: (r) => r.su_vu_1 ?? "" },
    { k: "ma_dv", l: "Mã DV", t: "text", m: "sub" },
    { k: "he_so_thuong", l: "Hệ số thưởng", t: "num", al: "r", r: (r) => so(r.he_so_thuong) },
    { k: "cong_ca_ctv", l: "Công ca CTV", t: "num", al: "r", m: "amt", r: (r) => tien(r.cong_ca_ctv) },
    { k: "thang_phan_loai", l: "Tháng phân loại", t: "set", v: (r) => r.thang_phan_loai ?? "" },
    { k: "ghi_chu", l: "Ghi chú", t: "text", r: (r) => gon(r.ghi_chu) },
  ];
  return (
    <div className="gd-p">
      {row && <p className="ghichu" style={{ margin: "0 2px 8px" }}>Khoá ghép mã: <b>Tên gốc SP + Dịch vụ + Nhóm sự vụ cấp 1</b> → Mã DV · {row.so_tieu_chuan} dòng · hiệu lực từ {kyNhan(row.ky_hieu_luc)}</p>}
      <BangDemo id="ma-tc" cot={cot} dong={q.data?.rows ?? []} tieuDe="Mã tiêu chuẩn" khoa={(r) => r.id} soDongTrang={[20, 50, 100, 500]} tenFile={`ma-tieu-chuan-${pb}`}
        anMacDinh={["san_pham_goc", "nhom_hang", "dhkk", "tinh_dt", "nhom_tb_doi_tac", "thang_phan_loai", "ghi_chu"]}
        trong={q.isLoading ? "Đang tải…" : "Chưa có mã tiêu chuẩn"} />
    </div>
  );
}

// ---------- M2: sua hang so / bang nho / don gia tren app (backend routes/thamSoSua.ts) ----------
interface DongTs { bang: string; khoa: string; gia_tri: unknown }
interface DlTs { pb: string; khoa_boi: string | null; dung_boi: string[]; bang: [string, string, string][]; rows: DongTs[] }
const hienGt = (v: unknown): string => v == null ? "" : typeof v === "number" ? v.toLocaleString("vi-VN", { maximumFractionDigits: 6 })
  : typeof v === "boolean" ? (v ? "Có" : "Không") : Array.isArray(v) ? v.join(", ") : typeof v === "object" ? Object.entries(v as object).map(([k, x]) => `${k}: ${hienGt(x)}`).join(" · ") : String(v);

export function HangSo() {
  const { pb, ds, row, chon } = usePhienBan();
  const { nhap } = useQuyen();
  const qc = useQueryClient();
  const [sua, setSua] = useState<DongTs | null>(null);
  const [taoPb, setTaoPb] = useState(false);
  const q = useQuery({ queryKey: ["ts-bang", pb], queryFn: () => api.get<DlTs>(`/tham-so/bang?pb=${pb}`), enabled: !!pb });
  const d = q.data, tenBang = new Map((d?.bang ?? []).map((x) => [x[0], x[1]]));
  useThanhTren({ tieuDe: "Hằng số & bảng nhỏ", truoc: chon }, [pb, d?.khoa_boi]);
  const duocSua = nhap && !d?.khoa_boi;
  return (
    <div className="gd-p">
      <p className="ghichu" style={{ margin: "0 2px 8px" }}>
        {row && <>Phiên bản hiệu lực từ <b>{kyNhan(row.ky_hieu_luc)}</b> · dùng cho kỳ: {d?.dung_boi.length ? d.dung_boi.map(kyNhan).join(", ") : "chưa kỳ nào"}. </>}
        {d?.khoa_boi ? <b>Đang dùng cho {kyNhan(d.khoa_boi)} đã khoá — chỉ xem; muốn đổi số hãy tạo phiên bản mới.</b>
          : <>Bấm 1 dòng để sửa (bắt buộc lý do, ghi nhật ký). Kỳ dùng phiên bản này, nếu đang tự chạy, được máy tính lại sau khoảng 1 phút. Bảng lớn (đo km, địa điểm…) vẫn nạp bằng file.</>}
      </p>
      <BangDemo<DongTs> id="ts-bang" dong={d?.rows ?? []} tieuDe="Hằng số" khoa={(r) => `${r.bang}|${r.khoa}`} soDongTrang={[50, 100, 500]} tenFile={`hang-so-${pb}`}
        bam={duocSua ? (r) => setSua(r) : undefined}
        cot={[
          { k: "bang", l: "Bảng", t: "set", m: "badge", v: (r) => tenBang.get(r.bang) ?? r.bang },
          { k: "khoa", l: "Khoá", t: "text", m: "title" },
          { k: "gia_tri", l: "Giá trị", t: "text", v: (r) => hienGt(r.gia_tri), r: (r) => <span className="o-gon" title={hienGt(r.gia_tri)}>{hienGt(r.gia_tri)}</span> },
        ]}
        trong={q.isLoading ? "Đang tải…" : "Phiên bản này chưa có hằng số"} />
      {nhap && <ThanhViec buoc={d?.khoa_boi ? "Phiên bản đã khoá" : "Hằng số"} vaiTro={<VaiTroToi />}
        moTa={d?.khoa_boi ? "Tạo phiên bản mới (sao từ bản này) rồi gán cho kỳ cần dùng" : "Bấm 1 dòng để sửa · tạo phiên bản mới khi đổi số từ 1 kỳ"}
        chinh={{ label: "Tạo phiên bản cho kỳ…", onClick: () => setTaoPb(true) }} />}
      {sua && pb && <TamSuaTs pb={pb} dong={sua} ten={tenBang.get(sua.bang) ?? sua.bang} onClose={() => setSua(null)} onXong={() => { setSua(null); qc.invalidateQueries({ queryKey: ["ts-bang"] }); }} />}
      {taoPb && pb && <TamTaoPb tu={pb} daCo={ds.map((x) => x.ky_hieu_luc)} onClose={() => setTaoPb(false)} onXong={() => { setTaoPb(false); qc.invalidateQueries({ queryKey: ["tham-so"] }); }} />}
    </div>
  );
}

/** O nhap theo kieu gia tri cu: so / chu / co-khong / danh sach / doi tuong (moi truong 1 o) */
function OGiaTri({ cu, gt, setGt, nhan }: { cu: unknown; gt: unknown; setGt: (v: unknown) => void; nhan: string }) {
  if (typeof cu === "boolean") return <label>{nhan}<select value={gt ? "1" : "0"} onChange={(e) => setGt(e.target.value === "1")}><option value="1">Có</option><option value="0">Không</option></select></label>;
  if (typeof cu === "number") return <label>{nhan}<input inputMode="decimal" value={String(gt ?? "")} onChange={(e) => setGt(e.target.value)} /></label>;
  if (Array.isArray(cu)) return <label style={{ gridColumn: "1 / -1" }}>{nhan} (cách nhau dấu phẩy)<input value={Array.isArray(gt) ? gt.join(", ") : String(gt ?? "")} onChange={(e) => setGt(e.target.value)} /></label>;
  if (cu && typeof cu === "object") return <>{Object.keys(cu).map((k) => <OGiaTri key={k} cu={(cu as any)[k]} gt={(gt as any)?.[k]} nhan={k}
    setGt={(v) => setGt({ ...(gt as object), [k]: v })} />)}</>;
  return <label style={{ gridColumn: "1 / -1" }}>{nhan}<input value={String(gt ?? "")} onChange={(e) => setGt(e.target.value)} /></label>;
}
/** Doi chuoi nguoi go ve dung kieu gia tri cu */
function chuanGt(cu: unknown, gt: unknown): unknown {
  if (typeof cu === "number") { const n = Number(String(gt).replace(/\s/g, "").replace(",", ".")); return Number.isFinite(n) && String(gt).trim() !== "" ? n : NaN; }
  if (Array.isArray(cu)) { if (Array.isArray(gt)) return gt; const xs = String(gt).split(",").map((s) => s.trim()).filter(Boolean);
    return cu.every((x) => typeof x === "number") && xs.every((x) => Number.isFinite(Number(x))) ? xs.map(Number) : xs; }
  if (cu && typeof cu === "object") return Object.fromEntries(Object.keys(cu).map((k) => [k, chuanGt((cu as any)[k], (gt as any)?.[k])]));
  return gt;
}
function TamSuaTs({ pb, dong, ten, onClose, onXong }: { pb: string; dong: DongTs; ten: string; onClose: () => void; onXong: () => void }) {
  const toast = useToast();
  const [gt, setGt] = useState<unknown>(dong.gia_tri);
  const [lyDo, setLyDo] = useState("");
  const ok = async () => {
    if (!lyDo.trim()) return toast("Cần nhập lý do");
    const moi = chuanGt(dong.gia_tri, gt);
    if (JSON.stringify(moi).includes("null")) return toast("Có ô số chưa đúng");
    try { const k = await api.post<{ khong_doi?: boolean }>("/tham-so/sua", { pb, bang: dong.bang, khoa: dong.khoa, gia_tri: moi, ly_do: lyDo });
      toast(k.khong_doi ? "Giá trị không đổi" : "Đã sửa. Kỳ đang tự chạy sẽ được tính lại sau khoảng 1 phút"); onXong(); } catch (e) { toast(loiVN(e)); }
  };
  return (
    <TamTruot tieuDe={`Sửa ${ten} · ${dong.khoa}`} onClose={onClose} nutOk="Lưu" onOk={ok}>
      <p className="ghichu">Đang là: <b>{hienGt(dong.gia_tri)}</b></p>
      <div className="form-luoi">
        <OGiaTri cu={dong.gia_tri} gt={gt} setGt={setGt} nhan="Giá trị mới" />
        <label style={{ gridColumn: "1 / -1" }}>Lý do (bắt buộc)<input value={lyDo} onChange={(e) => setLyDo(e.target.value)} placeholder="vd quyết định tăng đơn giá từ kỳ 01/2027" /></label>
      </div>
    </TamTruot>
  );
}
function TamTaoPb({ tu, daCo, onClose, onXong }: { tu: string; daCo: string[]; onClose: () => void; onXong: () => void }) {
  const toast = useToast();
  const [den, setDen] = useState(""), [ghi, setGhi] = useState("");
  const ok = async () => {
    const k = den.replace(/\D/g, "");
    if (!/^20\d{2}(0[1-9]|1[0-2])$/.test(k)) return toast("Nhập kỳ dạng YYYYMM, vd 202701");
    if (daCo.includes(k)) return toast("Đã có phiên bản này");
    try { const r = await api.post<{ bang_tra: number; ma_dich_vu: number }>("/tham-so/phien-ban", { tu, den: k, ghi_chu: ghi || undefined });
      toast(`Đã tạo phiên bản ${kyNhan(k)} (${r.bang_tra.toLocaleString("vi-VN")} dòng bảng tra, ${r.ma_dich_vu} mã DV) — gán cho kỳ ở Tiến độ kỳ`); onXong(); } catch (e) { toast(loiVN(e)); }
  };
  return (
    <TamTruot tieuDe={`Tạo phiên bản tham số (sao từ ${kyNhan(tu)})`} onClose={onClose} nutOk="Tạo" onOk={ok}>
      <div className="form-luoi">
        <label>Hiệu lực từ kỳ (YYYYMM)<input value={den} onChange={(e) => setDen(e.target.value)} placeholder="vd 202701" /></label>
        <label>Ghi chú<input value={ghi} onChange={(e) => setGhi(e.target.value)} placeholder="vd tăng đơn giá km" /></label>
      </div>
      <p className="ghichu">Sao toàn bộ bảng tra, mã dịch vụ, mã tiêu chuẩn. Kỳ mở sau đó tự dùng phiên bản mới nhất ≤ kỳ.</p>
    </TamTruot>
  );
}

export function TamSuaDonGia({ pb, ma, cu, onClose, onXong }: { pb: string; ma: string; cu: Record<string, number>; onClose: () => void; onXong: () => void }) {
  const toast = useToast();
  const nhan = useQuery({ queryKey: ["tham-so"], queryFn: () => api.get<{ don_gia_nhan: [string, string][] }>("/tham-so") }).data?.don_gia_nhan ?? [];
  const [gt, setGt] = useState<Record<string, string>>(Object.fromEntries(Object.entries(cu).map(([k, v]) => [k, String(v)])));
  const [lyDo, setLyDo] = useState("");
  const ok = async () => {
    if (!lyDo.trim()) return toast("Cần nhập lý do");
    const don: Record<string, number | null> = {};
    for (const [k] of nhan) {
      const s = (gt[k] ?? "").trim(), cuS = cu[k] == null ? "" : String(cu[k]);
      if (s === cuS) continue;
      if (s === "") { don[k] = null; continue; }
      const n = Number(s.replace(/\s/g, "")); if (!Number.isFinite(n) || n < 0) return toast(`${k}: cần số ≥ 0`); don[k] = n;
    }
    if (!Object.keys(don).length) return toast("Chưa đổi ô nào");
    try { await api.post("/tham-so/ma-dich-vu/sua", { pb, ma, don_gia: don, ly_do: lyDo }); toast("Đã sửa đơn giá. Kỳ đang tự chạy sẽ được tính lại sau khoảng 1 phút"); onXong(); } catch (e) { toast(loiVN(e)); }
  };
  return (
    <TamTruot tieuDe={`Đơn giá mã ${ma}`} onClose={onClose} nutOk="Lưu" onOk={ok} rong={720}>
      <div className="form-luoi">
        {nhan.map(([k, l]) => <label key={k}>{l}<input inputMode="numeric" value={gt[k] ?? ""} onChange={(e) => setGt({ ...gt, [k]: e.target.value })} /></label>)}
        <label style={{ gridColumn: "1 / -1" }}>Lý do (bắt buộc)<input value={lyDo} onChange={(e) => setLyDo(e.target.value)} /></label>
      </div>
    </TamTruot>
  );
}
