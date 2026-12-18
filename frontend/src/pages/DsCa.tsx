import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiLoi, loiVN } from "../api/client";
import { BangDemo } from "../gd/Bang";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { VaiTroToi } from "../lib/quyen";
import { gioDu, kyNhan, useKy } from "../lib/ky";
import { docFile, taiMau } from "../lib/docExcel";

interface Dong { khoa: string; loai: string; ma: string; ktv_id: string | null; gia_tri: unknown; hoan_thanh: string | null }
interface Loai { ten: string; kieu: "co" | "so" | "chu"; goi_y: string; theo_ktv: boolean }
interface Dl { rows: Dong[]; loai: Record<string, Loai>; loai_duoc_sua: string[]; khoa: boolean }
const MAP: Record<string, string> = { "Mã ca / ID KTV": "ma", "Mã": "ma", "Loại": "loai", "Giá trị": "gia_tri", "Ghi chú": "ghi_chu" };

/** Danh sach theo ca (SVIP, khong thuong, thuong BH019 / ATG, phong ban, cho may, 2 lan, ca trung, gas DH...) - thay cac sheet nhap tay. */
export default function DsCa() {
  const { ky } = useKy();
  const qc = useQueryClient();
  const toast = useToast();
  const file = useRef<HTMLInputElement>(null);
  const [chon, setChon] = useState<Set<string | number>>(new Set());
  const [tam, setTam] = useState<null | "them">(null);
  const [loi, setLoi] = useState<{ ten: string; ds: { dong: number; loi: string }[]; so: number } | null>(null);
  const q = useQuery({ queryKey: ["ds-ca", ky], queryFn: () => api.get<Dl>(`/ds-ca?ky=${ky}`), enabled: !!ky });
  const d = q.data, L = d?.loai ?? {};
  const sua = (d?.loai_duoc_sua.length ?? 0) > 0 && !d?.khoa;
  useThanhTren({ tieuDe: "Danh sách theo ca", phu: ky ? kyNhan(ky) + (d?.khoa ? " · đã khoá" : "") : undefined }, [ky, d?.khoa]);
  const lamMoi = () => { setChon(new Set()); qc.invalidateQueries({ queryKey: ["ds-ca"] }); };
  const ghi = async (dong: unknown[], nguon: string) => {
    try { const k = await api.post<{ so_dong: number; so_ca: number }>("/ds-ca/ghi", { ky, nguon, dong });
      toast(`Đã ghi ${k.so_dong} dòng (${k.so_ca} ca) — chạy lại Máy đề xuất / Tính lương`); setLoi(null); lamMoi(); return true; }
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
  return (
    <div className="gd-p">
      <p className="ghichu" style={{ margin: "0 2px 8px" }}>Thay các sheet nhập tay của file Phí DV / lương: SVIP, không thưởng, thưởng BH019 (chương trình ATG), phòng ban, giờ gửi hàng B2B,
        chở máy, di chuyển 2 lần, ca trùng, gas và không thưởng điều hoà. Ghi xong chạy lại <b>Máy đề xuất</b> (ca trùng / chở máy) rồi <b>Tính lương</b>.</p>
      {loi && <div className="card" style={{ marginBottom: 10, boxShadow: "0 0 0 2px var(--coral-500)" }}>
        <b className="so-duong">{loi.ten}: {loi.so} lỗi — chưa ghi dòng nào.</b>
        <ul style={{ margin: "6px 0 0", paddingLeft: 18, fontSize: 13, maxHeight: 180, overflow: "auto" }}>{loi.ds.map((x, i) => <li key={i}>Dòng dữ liệu thứ {x.dong}: {x.loi}</li>)}</ul>
        <button className="lnk" onClick={() => setLoi(null)}>Đóng ×</button>
      </div>}
      <BangDemo<Dong> id="ds-ca" dong={d?.rows ?? []} tieuDe="Mục đang có" khoa={(r) => r.khoa} chon={sua ? chon : undefined} onChon={sua ? setChon : undefined}
        soDongTrang={[20, 50, 100, 500]} tenFile={`danh-sach-theo-ca-${ky}`}
        cot={[
          { k: "loai", l: "Loại", t: "set", m: "badge", v: (r) => L[r.loai]?.ten ?? r.loai },
          { k: "ma", l: "Mã ca / ID KTV", t: "text", m: "title" },
          { k: "ktv_id", l: "KTV / CTV / Trạm", t: "set", m: "sub", v: (r) => r.ktv_id ?? "" },
          { k: "gia_tri", l: "Giá trị", t: "text", m: "amt", v: (r) => String(r.gia_tri ?? ""),
            r: (r) => { const t = typeof r.gia_tri === "number" ? (r.loai === "ty_le_svip" ? `${Math.round(r.gia_tri * 1000) / 10}%` : r.gia_tri.toLocaleString("vi-VN")) : String(r.gia_tri);
              return <b className="o-gon" title={t} style={{ display: "inline-block", maxWidth: 220, verticalAlign: "bottom" }}>{t}</b>; } },
          { k: "hoan_thanh", l: "Hoàn thành", t: "date", v: (r) => r.hoan_thanh?.slice(0, 10) ?? "", r: (r) => gioDu(r.hoan_thanh) },
        ]}
        trong={q.isLoading ? "Đang tải…" : "Kỳ này chưa có mục nào"} />
      <input ref={file} type="file" accept=".xlsx,.xls,.csv" hidden onChange={(e) => e.target.files?.[0] && nhapFile(e.target.files[0])} />
      {sua && <ThanhViec buoc={chon.size ? `Đã chọn ${chon.size} mục` : "Danh sách theo ca"} buocXanh={chon.size > 0} vaiTro={<VaiTroToi />}
        moTa={chon.size ? "Bỏ các mục đã chọn (ghi nhật ký)" : `Được sửa: ${(d?.loai_duoc_sua ?? []).map((l) => L[l]?.ten).join(", ")}`}
        chinh={chon.size ? { label: "Bỏ mục đã chọn", onClick: boChon } : { label: "Nhập file Excel", onClick: () => file.current?.click() }}
        phu={chon.size ? [{ label: "Bỏ chọn", onClick: () => setChon(new Set()) }]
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
