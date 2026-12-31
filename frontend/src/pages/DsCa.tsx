import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MaCa } from "../components/MaCa";
import { api, ApiLoi, loiVN } from "../api/client";
import { BangDemo, type CotBang } from "../gd/Bang";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { VaiTroToi } from "../lib/quyen";
import { gioDu, kyNhan, useKy } from "../lib/ky";
import { docFile, taiMau } from "../lib/docExcel";
import { useKv, useSauLuu } from "../lib/viec";

interface Dong { khoa: string; loai: string; ma: string; ktv_id: string | null; gia_tri: unknown; hoan_thanh: string | null; tu: string }
interface GoiY { khoa: string; ma: string; loai: string; diem: number; ly_do: string; ktv_id: string | null; hoan_thanh: string | null; san_pham: string | null; loai_yeu_cau: string | null; luu_y_lk: string | null; cach_xu_ly: string | null }
interface Loai { ten: string; kieu: "co" | "so" | "chu"; goi_y: string; theo_ktv: boolean }
interface Dl { rows: Dong[]; loai: Record<string, Loai>; loai_duoc_sua: string[]; khoa: boolean }
const MAP: Record<string, string> = { "Mã ca / ID KTV": "ma", "Mã": "ma", "Loại": "loai", "Giá trị": "gia_tri", "Ghi chú": "ghi_chu" };

/** Danh sach theo ca (SVIP, khong thuong, thuong BH019 / ATG, phong ban, cho may, 2 lan, ca trung, gas DH...) - thay cac sheet nhap tay. */
export default function DsCa({ nghiTruoc, ten }: { nghiTruoc?: boolean; ten?: string }) {
  const { ky } = useKy();
  const qc = useQueryClient();
  const toast = useToast();
  const file = useRef<HTMLInputElement>(null);
  const [chon, setChon] = useState<Set<string | number>>(new Set());
  const [tam, setTam] = useState<null | "them">(null);
  const [loi, setLoi] = useState<{ ten: string; ds: { dong: number; loi: string }[]; so: number } | null>(null);
  const [tab, setTab] = useState<"co" | "nghi">(nghiTruoc ? "nghi" : "co"), { thamSo: kvTs } = useKv(), sau = useSauLuu(ky);
  const g = useQuery({ queryKey: ["ds-ca", "goi-y", ky, kvTs], queryFn: () => api.get<{ rows: GoiY[] }>(`/ds-ca/goi-y?ky=${ky}${nghiTruoc ? kvTs : ""}`), enabled: !!ky });
  const nghi = g.data?.rows ?? [];
  const doiTab = (k: "co" | "nghi") => { setTab(k); setChon(new Set()); };
  const q = useQuery({ queryKey: ["ds-ca", ky], queryFn: () => api.get<Dl>(`/ds-ca?ky=${ky}`), enabled: !!ky });
  const d = q.data, L = d?.loai ?? {};
  const sua = (d?.loai_duoc_sua.length ?? 0) > 0 && !d?.khoa;
  useThanhTren({ tieuDe: ten ?? "Danh sách theo ca", phu: ky ? kyNhan(ky) + (d?.khoa ? " · đã khoá" : "") : undefined,
    truoc: <span className="seg" style={{ flex: "none" }}>{([["co", "Đang có"], ["nghi", `Máy nghi ngờ (${nghi.length})`]] as const).map(([k, l]) =>
      <button key={k} className={tab === k ? "on" : ""} onClick={() => doiTab(k)}>{l}</button>)}</span> }, [ky, d?.khoa, tab, nghi.length, ten]);
  const lamMoi = () => { setChon(new Set()); qc.invalidateQueries({ queryKey: ["ds-ca"] }); qc.invalidateQueries({ queryKey: ["viec-cho"] }); qc.invalidateQueries({ queryKey: ["ca-tien-do"] }); qc.invalidateQueries({ queryKey: ["ca-ket-luan"] }); };
  const ghi = async (dong: unknown[], nguon: string) => {
    try { const k = await api.post<{ so_dong: number; so_ca: number }>("/ds-ca/ghi", { ky, nguon, dong });
      toast(`Đã ghi ${k.so_dong} dòng (${k.so_ca} ca). ${sau}`); setLoi(null); lamMoi(); return true; }
    catch (e) {
      if (e instanceof ApiLoi && e.ma === "DU_LIEU_LOI") { const c = e.chiTiet as any; setLoi({ ten: nguon, ds: c.loi, so: c.so_loi }); } else toast(loiVN(e));
      return false;
    }
  };
  const nhapFile = async (f: File) => {
    try { await ghi(await docFile(f, MAP, ["Loại", "Giá trị"]), `excel: ${f.name}`); } catch (e) { toast(loiVN(e)); } finally { if (file.current) file.current.value = ""; }
  };
  const boChon = () => {
    const rows = (d?.rows ?? []).filter((r) => chon.has(r.khoa));
    ghi(rows.map((r) => ({ ma: r.ma, loai: r.loai, gia_tri: L[r.loai]?.kieu === "co" ? "Không" : "" })), "bỏ mục đã chọn");
  };
  const traLoi = (co: boolean, rows = nghi.filter((x) => chon.has(x.khoa))) => {
    ghi(rows.map((x) => ({ ma: x.ma, loai: x.loai, gia_tri: co ? "Có" : "Không" })), `trả lời máy nghi ngờ: ${co ? "Có" : "Không"}`);
  };
  const gon = (t: string | null) => <span className="o-gon" title={t ?? ""}>{t ?? ""}</span>;
  return (
    <div className="gd-p">
      {tab === "nghi" ? <p className="ghichu" style={{ margin: "0 2px 8px" }}>Máy thấy các ca này giống ca chở máy, đi 2 lần hoặc ca trùng, nhưng chưa đủ chắc. Bấm <b>Có</b> hoặc <b>Không</b> ở từng dòng, hoặc tick nhiều ca rồi trả lời 1 lần.
        Ca chưa trả lời thì <b>không tính</b>. Danh sách có sau khi máy đánh giá ca.</p>
      : <p className="ghichu" style={{ margin: "0 2px 8px" }}>SVIP và tỷ lệ SVIP do máy tính từ ngày mua; nhập tay thì giữ số của người. Các loại khác thay các sheet nhập tay của file Phí DV / lương: không thưởng, thưởng BH019 (chương trình ATG), phòng ban, giờ gửi hàng B2B,
        chở máy, di chuyển 2 lần, ca trùng, gas và không thưởng điều hoà. {sau}.</p>}
      {loi && <div className="card" style={{ marginBottom: 10, boxShadow: "0 0 0 2px var(--coral-500)" }}>
        <b className="so-duong">{loi.ten}: {loi.so} lỗi — chưa ghi dòng nào.</b>
        <ul style={{ margin: "6px 0 0", paddingLeft: 18, fontSize: 13, maxHeight: 180, overflow: "auto" }}>{loi.ds.map((x, i) => <li key={i}>Dòng dữ liệu thứ {x.dong}: {x.loi}</li>)}</ul>
        <button className="lnk" onClick={() => setLoi(null)}>Đóng ×</button>
      </div>}
      {tab === "nghi" && <BangDemo<GoiY> id="ds-ca-nghi" dong={nghi} tieuDe="Ca máy nghi ngờ" khoa={(r) => r.khoa} chon={sua ? chon : undefined} onChon={sua ? setChon : undefined}
        soDongTrang={[20, 50, 100, 500]} tenFile={`ca-may-nghi-ngo-${ky}`}
        cot={[
          { k: "loai", l: "Loại", t: "set", m: "badge", v: (r) => L[r.loai]?.ten ?? r.loai },
          { k: "ma", l: "Mã ca", t: "text", m: "title", r: (r) => <MaCa id={r.ma} ky={ky} /> },
          ...(sua ? [{ k: "xu_ly", l: "Trả lời", m: "badge", r: (r: GoiY) => d!.loai_duoc_sua.includes(r.loai) && <span className="xuly-dong">{([["Có", true], ["Không", false]] as const).map(([l, co]) => <button key={l} className={`btn xs${co ? " pri" : ""}`} onClick={(e) => { e.stopPropagation(); traLoi(co, [r]); }}>{l}</button>)}</span> } as CotBang<GoiY>] : []),
          { k: "ktv_id", l: "KTV / CTV / Trạm", t: "set", m: "sub", v: (r) => r.ktv_id ?? "" },
          { k: "ly_do", l: "Vì sao nghi", t: "text", m: "meta", r: (r) => gon(r.ly_do) },
          { k: "diem", l: "Mức nghi ngờ", t: "num", al: "r", v: (r) => Math.round(r.diem * 100), r: (r) => `${Math.round(r.diem * 100)}%` },
          { k: "cach_xu_ly", l: "Cách xử lý (KTV ghi)", t: "text", r: (r) => gon(r.cach_xu_ly) },
          { k: "loai_yeu_cau", l: "Loại yêu cầu", t: "set", v: (r) => r.loai_yeu_cau ?? "" },
          { k: "luu_y_lk", l: "Lỗi linh kiện", t: "text", r: (r) => gon(r.luu_y_lk) },
          { k: "san_pham", l: "Sản phẩm", t: "text", r: (r) => gon(r.san_pham) },
          { k: "hoan_thanh", l: "Hoàn thành", t: "date", v: (r) => r.hoan_thanh?.slice(0, 10) ?? "", r: (r) => gioDu(r.hoan_thanh) },
        ]}
        trong={g.isLoading ? "Đang tải…" : "Không có ca nghi ngờ nào đang chờ"} />}
      {tab === "co" && <BangDemo<Dong> id="ds-ca" dong={d?.rows ?? []} tieuDe="Mục đang có" khoa={(r) => r.khoa} chon={sua ? chon : undefined} onChon={sua ? setChon : undefined}
        soDongTrang={[20, 50, 100, 500]} tenFile={`danh-sach-theo-ca-${ky}`}
        cot={[
          { k: "loai", l: "Loại", t: "set", m: "badge", v: (r) => L[r.loai]?.ten ?? r.loai },
          { k: "ma", l: "Mã ca / ID KTV", t: "text", m: "title", r: (r) => (r.hoan_thanh ? <MaCa id={r.ma} ky={ky} /> : r.ma) },
          { k: "ktv_id", l: "KTV / CTV / Trạm", t: "set", m: "sub", v: (r) => r.ktv_id ?? "" },
          { k: "gia_tri", l: "Giá trị", t: "text", m: "amt", v: (r) => String(r.gia_tri ?? ""),
            r: (r) => { const t = typeof r.gia_tri === "number" ? (r.loai === "ty_le_svip" ? `${Math.round(r.gia_tri * 1000) / 10}%` : r.gia_tri.toLocaleString("vi-VN")) : String(r.gia_tri);
              return <b className="o-gon" title={t} style={{ display: "inline-block", maxWidth: 220, verticalAlign: "bottom" }}>{t}</b>; } },
          { k: "tu", l: "Nguồn", t: "set", m: "meta", v: (r) => r.tu },
          { k: "hoan_thanh", l: "Hoàn thành", t: "date", v: (r) => r.hoan_thanh?.slice(0, 10) ?? "", r: (r) => gioDu(r.hoan_thanh) },
        ]}
        trong={q.isLoading ? "Đang tải…" : "Kỳ này chưa có mục nào"} />}
      <input ref={file} type="file" accept=".xlsx,.xls,.csv" hidden onChange={(e) => e.target.files?.[0] && nhapFile(e.target.files[0])} />
      {sua && <ThanhViec buoc={chon.size ? `Đã chọn ${chon.size} mục` : "Danh sách theo ca"} buocXanh={chon.size > 0} vaiTro={<VaiTroToi />}
        moTa={chon.size ? (tab === "nghi" ? "Có = đưa vào danh sách và tính · Không = bỏ qua, máy không hỏi lại" : "Bỏ các mục đã chọn (ghi nhật ký)") : `Được sửa: ${(d?.loai_duoc_sua ?? []).map((l) => L[l]?.ten).join(", ")}`}
        chinh={chon.size ? (tab === "nghi" ? { label: "Có", onClick: () => traLoi(true) } : { label: "Bỏ mục đã chọn", onClick: boChon }) : { label: "Nhập file Excel", onClick: () => file.current?.click() }}
        phu={chon.size ? [...(tab === "nghi" ? [{ label: "Không", onClick: () => traLoi(false) }] : []), { label: "Bỏ chọn", onClick: () => setChon(new Set()) }]
          : [{ label: "+ Thêm / sửa 1 mục", onClick: () => setTam("them") },
             { label: "Tải file mẫu", onClick: () => taiMau("mau-danh-sach-theo-ca.xlsx", ["Mã ca / ID KTV", "Loại", "Giá trị", "Ghi chú"],
               (d?.loai_duoc_sua ?? []).slice(0, 4).map((l) => [L[l].theo_ktv ? "ten.mb1" : "SC0000000001", L[l].ten, L[l].kieu === "co" ? "Có" : L[l].kieu === "so" ? 50000 : "lý do", `${L[l].goi_y} — xoá dòng ví dụ`])) }]} />}
      {tam === "them" && d && <TamThem d={d} onClose={() => setTam(null)} onLuu={async (g) => { if (await ghi([g], "tay")) setTam(null); }} />}
    </div>
  );
}

function TamThem({ d, onClose, onLuu }: { d: Dl; onClose: () => void; onLuu: (g: { ma: string; loai: string; gia_tri: string; ghi_chu: string }) => void }) {
  const [g, setG] = useState({ ma: "", loai: d.loai_duoc_sua[0] ?? "", gia_tri: "", ghi_chu: "" });
  const L = d.loai[g.loai];
  return (
    <TamTruot tieuDe="Thêm / sửa 1 mục" onClose={onClose} nutOk="Lưu" onOk={() => onLuu(g)}>
      <div className="form-luoi">
        <label>Loại<select value={g.loai} onChange={(e) => setG({ ...g, loai: e.target.value, gia_tri: "" })}>{d.loai_duoc_sua.map((l) => <option key={l} value={l}>{d.loai[l].ten}</option>)}</select></label>
        <label>{L?.theo_ktv ? "ID KTV" : "Mã ca"}<input value={g.ma} onChange={(e) => setG({ ...g, ma: e.target.value })} placeholder={L?.theo_ktv ? "vd ten.mb1" : "vd SC0000000001"} /></label>
        <label>Giá trị{L?.kieu === "co"
          ? <select value={g.gia_tri || "Có"} onChange={(e) => setG({ ...g, gia_tri: e.target.value })}><option>Có</option><option>Không</option></select>
          : <input value={g.gia_tri} onChange={(e) => setG({ ...g, gia_tri: e.target.value })} placeholder={L?.goi_y} />}</label>
        <label>Ghi chú<input value={g.ghi_chu} onChange={(e) => setG({ ...g, ghi_chu: e.target.value })} /></label>
      </div>
      <p className="ghichu">{L?.goi_y}. Ghi đè giá trị cũ của ca; "Không" / để trống = bỏ khỏi danh sách. Mọi lần ghi lưu nhật ký.</p>
    </TamTruot>
  );
}
