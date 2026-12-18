import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import { BangDemo } from "../gd/Bang";
import { Kpi } from "../gd/Khoi";
import { useThanhTren } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { VaiTroToi, useQuyen } from "../lib/quyen";
import { kyNhan, tien, useKy } from "../lib/ky";
import { TamLenLich } from "./HopThu";

type BoSo = { truoc_vat: number; vat: number; sau_vat: number; giam_tru: number; thuc_linh: number };
interface Dong { ktv_id: string; loai: "LN" | "DH"; thue_suat: number; tam_tinh: BoSo; nguon_tam_tinh: string; chenh: BoSo; nguon_chenh: string; de_nghi: BoSo;
  ten: string | null; email: string | null; mien: string | null; tinh: string | null }
interface Dl { rows: Dong[]; tong: { hoa_don: number; thuc_linh: number; chenh_sau_vat: number; so_tram: number }; da_chot: boolean }
const NGUON_TT: Record<string, string> = { da_chot_app: "Đã chốt (gửi mail)", da_chot_excel: "Đã chốt (file tay)", chua_chot: "Chưa chốt — số hiện tại" };
const NGUON_CH: Record<string, string> = { may: "Máy tính (chuẩn − tạm tính)", excel: "Nhập từ file tay", khong_co: "Không có (tháng trước chưa chốt tạm tính)" };
const t0 = (n: number) => tien(Math.round(n));
const dau = (n: number) => (Math.round(n) === 0 ? "0" : `${n > 0 ? "+" : "−"}${tien(Math.round(Math.abs(n)))}`);

/** Tam tinh tram: so de nghi xuat hoa don = tam tinh thang N + chenh lech thang N-1 (logic: backend lib/tamTinh.ts) */
export default function TamTinhTram() {
  const { ky } = useKy();
  const { nhap } = useQuyen();
  const [gui, setGui] = useState(false);
  const q = useQuery({ queryKey: ["tam-tinh", ky], queryFn: () => api.get<Dl>(`/ky/${ky}/tam-tinh`), enabled: !!ky });
  const d = q.data, rows = d?.rows ?? [];
  useThanhTren({ tieuDe: "Tạm tính trạm", phu: ky ? kyNhan(ky) + (d?.da_chot ? " · đã chốt tạm tính" : " · chưa chốt") : undefined }, [ky, d?.da_chot]);
  const coChenh = rows.filter((r) => Math.round(r.chenh.sau_vat) !== 0).length;
  return (
    <div className="gd-p">
      <div className="g5" style={{ marginBottom: 10 }}>
        <Kpi l="Tổng giá trị xuất hoá đơn" v={t0(d?.tong.hoa_don ?? 0)} s={`${d?.tong.so_tram ?? 0} trạm · LN + ĐH`} cls="ok" />
        <Kpi l="Chênh lệch tháng trước" v={dau(d?.tong.chenh_sau_vat ?? 0)} s={`${coChenh} dòng có chênh (sau VAT)`} cls={coChenh ? "cam" : ""} />
        <Kpi l="Tổng thực nhận dự kiến" v={t0(d?.tong.thuc_linh ?? 0)} s="sau giảm trừ" />
        <Kpi l="Trạng thái" v={d?.da_chot ? "Đã chốt" : "Chưa chốt"} s={d?.da_chot ? "số đã gửi trạm" : "chốt khi gửi mail tạm tính"} cls={d?.da_chot ? "ok" : "cam"} />
      </div>
      <p className="ghichu" style={{ margin: "0 2px 8px" }}>Đề nghị xuất hoá đơn = tạm tính tháng này + chênh lệch tháng trước (số chuẩn − số tạm tính đã gửi).
        Số tạm tính được <b>chốt</b> lúc bấm "Gửi tạm tính trạm"; tháng sau máy tự tính phần chênh lệch.</p>
      <BangDemo<Dong> id="tam-tinh" dong={rows} tieuDe="Tạm tính trạm" khoa={(r) => `${r.ktv_id}|${r.loai}`} soDongTrang={[50, 100]} tenFile={`tam-tinh-${ky}`}
        cot={[
          { k: "ktv_id", l: "Trạm", t: "text", m: "title", v: (r) => `${r.ktv_id} ${r.ten ?? ""}`, r: (r) => <span title={r.ten ?? ""}><b>{r.ktv_id}</b> <span className="ghichu">{r.ten ?? ""}</span></span> },
          { k: "loai", l: "Bảng", t: "set", m: "badge", v: (r) => (r.loai === "DH" ? "Điều hoà" : "Lọc nước") },
          { k: "mien", l: "Miền", t: "set", v: (r) => r.mien ?? "" },
          { k: "tt_truoc_vat", l: "Tạm tính (trước VAT)", t: "num", al: "r", v: (r) => r.tam_tinh.truoc_vat, r: (r) => t0(r.tam_tinh.truoc_vat) },
          { k: "ch_truoc_vat", l: "Chênh tháng trước (trước VAT)", t: "num", al: "r", v: (r) => r.chenh.truoc_vat,
            r: (r) => <span style={{ color: Math.round(r.chenh.truoc_vat) < 0 ? "var(--coral-600)" : Math.round(r.chenh.truoc_vat) > 0 ? "var(--teal-600)" : undefined }}>{dau(r.chenh.truoc_vat)}</span> },
          { k: "dn_truoc_vat", l: "Đề nghị trước VAT", t: "num", al: "r", v: (r) => r.de_nghi.truoc_vat, r: (r) => t0(r.de_nghi.truoc_vat) },
          { k: "dn_vat", l: "VAT", t: "num", al: "r", v: (r) => r.de_nghi.vat, r: (r) => t0(r.de_nghi.vat) },
          { k: "dn_sau_vat", l: "Giá trị xuất hoá đơn", t: "num", al: "r", m: "amt", v: (r) => r.de_nghi.sau_vat, r: (r) => <b>{t0(r.de_nghi.sau_vat)}</b> },
          { k: "dn_giam_tru", l: "Giảm trừ", t: "num", al: "r", v: (r) => r.de_nghi.giam_tru, r: (r) => t0(r.de_nghi.giam_tru) },
          { k: "dn_thuc_linh", l: "Thực nhận dự kiến", t: "num", al: "r", v: (r) => r.de_nghi.thuc_linh, r: (r) => <b>{t0(r.de_nghi.thuc_linh)}</b> },
          { k: "nguon_tam_tinh", l: "Số tạm tính", t: "set", v: (r) => NGUON_TT[r.nguon_tam_tinh] ?? r.nguon_tam_tinh },
          { k: "nguon_chenh", l: "Nguồn chênh lệch", t: "set", v: (r) => NGUON_CH[r.nguon_chenh] ?? r.nguon_chenh },
          { k: "email", l: "Email", t: "text", m: "meta", v: (r) => r.email ?? "", r: (r) => r.email ?? <span className="badge b-err">thiếu email</span> },
          { k: "tt_sau_vat", l: "Tạm tính sau VAT", t: "num", al: "r", v: (r) => r.tam_tinh.sau_vat, r: (r) => t0(r.tam_tinh.sau_vat) },
          { k: "ch_sau_vat", l: "Chênh sau VAT", t: "num", al: "r", v: (r) => r.chenh.sau_vat, r: (r) => dau(r.chenh.sau_vat) },
          { k: "ch_giam_tru", l: "Chênh giảm trừ", t: "num", al: "r", v: (r) => r.chenh.giam_tru, r: (r) => dau(r.chenh.giam_tru) },
        ]}
        chanCot={(rs) => ({ dn_sau_vat: t0(rs.reduce((s, x) => s + x.de_nghi.sau_vat, 0)), dn_thuc_linh: t0(rs.reduce((s, x) => s + x.de_nghi.thuc_linh, 0)),
          ch_truoc_vat: dau(rs.reduce((s, x) => s + x.chenh.truoc_vat, 0)) })}
        trong={q.isLoading ? "Đang tải…" : "Kỳ này chưa có trạm nào (chưa tính lương, chưa có tạm tính tháng trước)"} />
      <ThanhViec buoc={d?.da_chot ? "Đã chốt tạm tính" : "Tạm tính trạm"} buocXanh={!!d?.da_chot} vaiTro={<VaiTroToi />}
        moTa={d?.da_chot ? "Gửi lại cho trạm nào thì số của trạm đó được chốt lại theo lần gửi mới" : "Kiểm số rồi gửi mail — lúc gửi số tạm tính được chốt"}
        chinh={nhap && rows.length ? { label: d?.da_chot ? "Gửi lại tạm tính…" : "Gửi tạm tính trạm…", onClick: () => setGui(true) } : null} />
      {gui && ky && <TamLenLich ky={ky} loai="tam_tinh_tram" onClose={() => { setGui(false); q.refetch(); }} />}
    </div>
  );
}
