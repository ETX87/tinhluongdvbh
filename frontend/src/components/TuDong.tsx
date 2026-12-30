import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiLoi, loiVN } from "../api/client";
import { LuongMoc, type MocLuong } from "../gd/Khoi";
import { useToast } from "../gd/ThanhTren";
import { useQuyen } from "../lib/quyen";
import { gioDu, kyNhan } from "../lib/ky";

interface TuDongKy { bat: number; buoc: string | null; hen_luc: string | null; dang_tu: string | null; yeu_cau: string | null; so_loi: number; loi: string | null; xong_luc: string | null; ket_qua: Record<string, any> }
const n = (v: unknown) => (typeof v === "number" ? v.toLocaleString("vi-VN") : "–");
/** Dong tom tat + cho can bo sung sau cua tung buoc (backend lib/tuDong.ts) */
const MO_TA: Record<string, (k: any) => [string, string[]]> = {
  nhan_su: (k) => [`${n(k.so_nguoi)} người từ app Linh kiện, thêm ${n(k.them)}`, []],
  lay_ca: (k) => [`${n(k.so_ca)} ca hoàn thành (mới ${n(k.them)}, đổi ${n(k.doi)}, bỏ ${n(k.bo)})`, [k.thieu_xa ? `${n(k.thieu_xa)} ca thiếu xã / phường` : "", k.thieu_nguoi ? `${n(k.thieu_nguoi)} ca không có người làm` : "",
    k.khong_co_danh_ba ? `${n(k.khong_co_danh_ba)} người chưa có trong danh sách, ca không vào lương` : "", k.cho_xac_nhan_loai ? `${n(k.cho_xac_nhan_loai)} người chưa xác nhận loại (ảnh hưởng thuế)` : "", k.cho_lk?.loi ? "chưa lấy được giờ chờ linh kiện" : ""]],
  de_xuat: (k) => [`Đánh giá ${n(k.so_ca)} ca${k.may_hoc ? `, học từ ${kyNhan(k.may_hoc)}` : ", theo quy tắc"}`, [k.can_ra ? `${n(k.can_ra)} ca máy chưa chắc, xem ở Rà ngoại lệ` : "", k.goi_y ? `${n(k.goi_y)} gợi ý ở Danh sách theo ca` : ""]],
  tinh_luong: (k) => [`${n(k.so_nguoi)} người, ${n(k.so_ca)} ca`, [k.ca_co_canh_bao ? `${n(k.ca_co_canh_bao)} ca có cảnh báo khi tính` : "", k.kpi !== "ok" ? "KPI chưa tính được (thiếu bảng ngưỡng)" : ""]],
};

/** The "Máy tự chạy" o man Tien do ky */
export function TuDong({ ky, khoa }: { ky: string; khoa: boolean }) {
  const qc = useQueryClient(), toast = useToast(), { nhap } = useQuyen(), [mo, setMo] = useState(false);
  const { data } = useQuery({ queryKey: ["tu-dong", ky], queryFn: () => api.get<{ buoc: { k: string; l: string }[]; x: TuDongKy | null }>(`/ky/${ky}/tu-dong`),
    refetchInterval: (q) => { const x = q.state.data?.x; return x?.bat && (x.buoc || x.yeu_cau) ? 8000 : 60_000; } });
  const x = data?.x ?? null, cu = useRef<string | null | undefined>(undefined);
  useEffect(() => {      // may vua tinh xong -> cac man khac tai lai so moi
    if (!x) return;
    if (cu.current !== undefined && cu.current !== x.xong_luc) qc.invalidateQueries({ predicate: (q) => q.queryKey[0] !== "tu-dong" });
    cu.current = x.xong_luc;
  }, [x, qc]);
  if (!data || (!x && !nhap)) return null;
  const viec = (v: "chay" | "tat") => api.post(`/ky/${ky}/tu-dong`, { viec: v }).then(() => { toast(v === "chay" ? "Máy sẽ chạy trong khoảng 1 phút" : "Đã tắt tự chạy"); qc.invalidateQueries({ queryKey: ["tu-dong", ky] }); }).catch((e) => toast(loiVN(e)));
  const vt = x?.buoc ? data.buoc.findIndex((b) => b.k === x.buoc) : data.buoc.length, loi = x?.loi ? loiVN(new ApiLoi(0, x.loi, null)) : null;
  const moc: MocLuong[] = data.buoc.map((b, i) => { const k = x?.ket_qua[b.k]; return { k: `B${i + 1}`, l: b.l, anNhan: !(loi && i === vt), tt: !x ? "" : i < vt && k ? "done" : i === vt ? "cur" : "", loi: loi && i === vt ? 1 : 0, nhanLoi: loi && i === vt ? "Đang lỗi" : undefined,
    ngay: i < vt && k ? k.luc.slice(11, 16) : undefined, tip: k ? `${b.l} · ${gioDu(k.luc)} · ${MO_TA[b.k]?.(k)[0] ?? ""}` : b.l }; });
  const bs = x ? data.buoc.flatMap((b) => (x.ket_qua[b.k] ? MO_TA[b.k]?.(x.ket_qua[b.k])[1].filter(Boolean) ?? [] : [])) : [];
  const tt = !x ? "Kỳ này chưa bật tự chạy" : khoa ? "Kỳ đã khoá, máy không tính lại" : !x.bat ? "Đang tắt tự chạy" : loi ? `${loi} Máy tự thử lại${x.hen_luc ? ` lúc ${x.hen_luc.slice(11, 16)}` : ""}.`
    : x.buoc ? `Đang chạy: ${data.buoc[vt]?.l}` : x.yeu_cau ? "Vừa có người sửa, máy sẽ tính lại sau khoảng 1 phút" : `Đã tính xong ${gioDu(x.xong_luc!)}. Sửa hoặc bổ sung ở đâu, máy tự tính lại`;
  return (
    <div className="card" style={{ marginBottom: 10 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 6 }}>
        <b>Máy tự chạy</b><span className={`badge ${loi ? "b-err" : !x?.bat ? "" : x.buoc || x.yeu_cau ? "b-warn" : "b-ok"}`}>{loi ? "Đang lỗi" : !x?.bat ? "Tắt" : x.buoc || x.yeu_cau ? "Đang chạy" : "Xong"}</span>
        <span className="muted" style={{ fontSize: 12.5 }}>{tt}</span><span style={{ flex: 1 }} />
        {nhap && !khoa && <button className="btn sm" onClick={() => viec("chay")}>{x?.bat ? "Chạy lại từ đầu" : "Bật tự chạy"}</button>}
      </div>
      <LuongMoc ds={moc} />
      <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 4 }}>
        <span className="muted" style={{ fontSize: 12.5 }}>{bs.length ? `${bs.length} mục có thể bổ sung sau, không chặn lương` : ""}</span><span style={{ flex: 1 }} />
        {x && <button className="lnk" onClick={() => setMo(!mo)}>{mo ? "▴ Thu gọn" : "▾ Xem chi tiết"}</button>}
      </div>
      {mo && x && <div className="moc-ds">{data.buoc.map((b, i) => { const k = x.ket_qua[b.k], [t, c] = k ? MO_TA[b.k](k) : ["Chưa chạy", []]; return (
        <div className="d" key={b.k}><span className={`so ${i < vt && k ? "ok" : i === vt ? "cur" : ""}`}>{i < vt && k ? "✓" : i + 1}</span><b>{b.l}</b><span className="muted">{k ? `${gioDu(k.luc)} · ${k.giay} giây` : "—"}</span>
          <span className="an">{t}{c.filter(Boolean).map((z) => <span key={z} className="so-duong"> · {z}</span>)}</span><span /></div>); })}
        {nhap && !khoa && !!x.bat && <button className="btn sm" style={{ marginTop: 8 }} onClick={() => viec("tat")}>Tắt tự chạy</button>}</div>}
    </div>
  );
}
