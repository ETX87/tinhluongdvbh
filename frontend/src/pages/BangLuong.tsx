import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { MaCa } from "../components/MaCa";
import { api, loiVN } from "../api/client";
import { BangDemo, type CotBang } from "../gd/Bang";
import { TheHop } from "../gd/Khoi";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { useQuyen, VaiTroToi } from "../lib/quyen";
import { gioDu, kyNhan, ngayDu, tien, useKy } from "../lib/ky";
import { TamLenLich } from "./HopThu";

type Cot = [string, string, string];
interface Dong { ktv_id: string; ten: string | null; tinh: string | null; mien: string | null; ma_nv: string | null; loai: string | null; tinh_rieng: boolean;
  co_chot: boolean; lech: string[] | null; [k: string]: any }
const HIEN = new Set(["so_ca", "kpi", "q2", "thuong_som", "tong_truoc_thue", "tncn", "vat", "tong_giam_tru", "thuc_linh", "dh_so_ca", "dh_thuc_linh", "tong_thuc_linh"]);
const TEN_CT: Record<string, string> = { hai_long: "Hài lòng KH", b2b_sla: "B2B đúng cam kết", krf_sla: "KRF đúng cam kết", b2b_24: "B2B trong 24h", krf_24: "KRF trong 24h", dung_han: "Đúng hạn", xl24: "Xử lý trong 24h", lap: "Lỗi lặp", dt: "Doanh thu linh kiện",
  rtat: "RTAT (giờ xử lý)", bai_test: "Bài test", dao_tao: "Tham gia đào tạo", hen_lich: "Hẹn lịch" };
const pt = (v: number | null | undefined) => (v == null ? "—" : `${Math.round(v * 10000) / 100}%`);

/** Bang luong CTV / Tram loc nuoc cua ky (dot S1). */
export default function BangLuong() {
  const { ky } = useKy();
  const { nhap } = useQuyen();
  const qc = useQueryClient();
  const toast = useToast();
  const [sp, setSp] = useSearchParams();
  const mo = sp.get("ktv");
  const [dang, setDang] = useState(false);
  const [gui, setGui] = useState<null | "tam_tinh_tram" | "phieu_luong">(null);
  const q = useQuery({ queryKey: ["luong", ky], queryFn: () => api.get<{ rows: Dong[]; cot: Cot[]; tinh_luc: string | null }>(`/luong?ky=${ky}`), enabled: !!ky });
  const rows = q.data?.rows ?? [];
  const soLech = rows.filter((r) => r.lech?.length).length, coChot = rows.some((r) => r.co_chot);
  useThanhTren({ tieuDe: "Bảng lương CTV / Trạm", phu: q.data?.tinh_luc ? `tính lúc ${gioDu(q.data.tinh_luc)}` : undefined }, [q.data?.tinh_luc]);
  const tinh = async () => {
    setDang(true);
    try { const k = await api.post<{ so_ca: number; so_nguoi: number; ca_co_canh_bao: number }>(`/ky/${ky}/tinh-luong`);
      toast(`Đã tính ${k.so_ca} ca · ${k.so_nguoi} người${k.ca_co_canh_bao ? ` · ${k.ca_co_canh_bao} ca cần xem` : ""}`); qc.invalidateQueries(); }
    catch (e) { toast(loiVN(e)); } finally { setDang(false); }
  };
  const cotTien = (q.data?.cot ?? []).map(([k, l]): CotBang<Dong> => k === "kpi" || k === "vat_ty_le" || k === "kpi_dh"
    ? { k, l, t: "num", al: "r", r: (r) => pt(r[k]) }
    : k === "so_ca" || k === "dh_so_ca" ? { k, l, t: "num", al: "r", r: (r) => tien(r[k]) }
    : { k, l, t: "num", al: "r", m: k === "tong_thuc_linh" ? "amt" : undefined,
        r: (r) => <span className={r.lech?.includes(k) ? "so-duong" : undefined} title={r.lech?.includes(k) ? "Lệch so với số chốt" : undefined}>{k === "tong_thuc_linh" ? <b>{tien(r[k])}</b> : tien(r[k])}</span> });
  const cot: CotBang<Dong>[] = [
    { k: "ktv_id", l: "ID", t: "text", m: "title" },
    { k: "ten", l: "Tên", t: "text", m: "sub" },
    { k: "loai", l: "Loại", t: "set", m: "badge", v: (r) => r.loai ?? "" },
    { k: "mien", l: "Miền", t: "set", v: (r) => r.mien ?? "" },
    { k: "tinh", l: "Tỉnh", t: "set", v: (r) => r.tinh ?? "" },
    { k: "ma_nv", l: "Mã NV", t: "text" },
    ...cotTien,
    ...(coChot ? [{ k: "doi_chieu", l: "So với số chốt", t: "set" as const, m: "meta" as const,
      v: (r: Dong) => (!r.co_chot ? "Chưa có số chốt" : r.lech?.length ? "Lệch" : "Khớp"),
      r: (r: Dong) => (!r.co_chot ? <span className="muted">—</span> : <span className={`badge ${r.lech?.length ? "b-err" : "b-ok"}`}>{r.lech?.length ? `Lệch ${r.lech.length} cột` : "Khớp 0đ"}</span>) }] : []),
  ];
  const ten = Object.fromEntries((q.data?.cot ?? []).map(([k, l]) => [k, l]));
  return (
    <div className="gd-p">
      {!q.data ? <div className="empty">{q.isLoading ? "Đang tải…" : "—"}</div> : <BangDemo id="bang-luong" cot={cot} dong={rows} tieuDe="Bảng lương" khoa={(r) => r.ktv_id} soDongTrang={[20, 50, 100, 200]} tenFile={`bang-luong-ctv-tram-${ky}`}
        bam={(r) => { const n = new URLSearchParams(sp); n.set("ktv", r.ktv_id); setSp(n); }}
        anMacDinh={["mien", "ma_nv", ...(q.data?.cot ?? []).map(([k]) => k).filter((k) => !HIEN.has(k))]}
        chanCot={(rs) => Object.fromEntries((q.data?.cot ?? []).filter(([k]) => k !== "kpi" && k !== "vat_ty_le" && k !== "kpi_dh").map(([k]) => [k, tien(rs.reduce((s, x) => s + (x[k] ?? 0), 0))]))}
        trong="Kỳ này chưa tính lương — bấm Tính lương ở thanh dưới" />}
      {nhap && <ThanhViec buoc="Mốc 2 · Máy tính" vaiTro={<VaiTroToi />}
        moTa={!rows.length ? "Tính lương từ đánh giá ca + KPI + các khoản" : coChot ? (soLech ? `${soLech} người lệch so với số chốt` : `${rows.length} người · khớp số chốt 0đ`) : `${rows.length} người đã tính`}
        chinh={{ label: dang ? "Đang tính…" : rows.length ? "Tính lại" : "Tính lương", onClick: tinh }}
        phu={rows.length ? [{ label: "Gửi tạm tính trạm…", onClick: () => setGui("tam_tinh_tram") }, { label: "Gửi phiếu lương…", onClick: () => setGui("phieu_luong") }] : []} />}
      {gui && ky && <TamLenLich ky={ky} loai={gui} onClose={() => setGui(null)} />}
      {mo && ky && <ChiTiet ktv={mo} ky={ky} ten={ten} onClose={() => { const n = new URLSearchParams(sp); n.delete("ktv"); setSp(n); }} />}
    </div>
  );
}

function ChiTiet({ ktv, ky, ten, onClose }: { ktv: string; ky: string; ten: Record<string, string>; onClose: () => void }) {
  const [moCa, setMoCa] = useState(false);
  const q = useQuery({ queryKey: ["luong-nguoi", ky, ktv], queryFn: () => api.get<any>(`/luong/${encodeURIComponent(ktv)}?ky=${ky}`) });
  const d = q.data; const k = d?.nguoi?.ket_qua ?? {}; const ch = d?.chot;
  const dong = (key: string, cls?: string, dam?: true | "dam"): [string, React.ReactNode, string?, (true | "dam")?] => {
    const lech = ch && typeof ch[key] === "number" && Math.abs((k[key] ?? 0) - ch[key]) >= 0.5;
    return [ten[key] ?? key, <>{tien(k[key])}{lech && <span className="so-duong" title="Số chốt"> · chốt {tien(ch[key])}</span>}</>, cls, dam];
  };
  return (
    <TamTruot tieuDe={<>{ktv}{d?.ns?.ten ? ` · ${d.ns.ten}` : ""}</>} onClose={onClose} rong={1040}>
      {q.isLoading ? <div className="empty">Đang tải…</div> : !d ? <div className="empty">Không có số liệu.</div> : <>
        <div className="muted" style={{ fontSize: 12.5, marginBottom: 8 }}>
          {d.nguoi.loai ?? "—"} · {d.ns?.tinh ?? "—"} · KPI {pt(k.kpi)} · {k.so_ca} ca{k.tinh_rieng ? " · TÍNH RIÊNG (Q2, phí DV nhập tay)" : ""}
          {ch ? <> · <b className={Object.keys(ten).some((x) => typeof ch[x] === "number" && x !== "so_ca" && Math.abs((k[x] ?? 0) - ch[x]) >= 0.5) ? "so-duong" : "so-am"}>đối chiếu số chốt</b></> : null}
        </div>
        <div className="g3">
          <TheHop tieuDe="Thu nhập" dong={[dong("cong_ca_sau_kpi"), dong("di_chuyen_sau_kpi"), ...(k.do_pha ? [dong("do_pha")] : []), dong("q2", undefined, "dam"), dong("thuong_som"), dong("q3"), dong("thuong_thang_quy"),
            dong("truy_linh_thue"), dong("truy_thu_thue"), dong("tru_truoc_thue"), dong("tong_truoc_thue", "big", true)]} />
          <TheHop tieuDe="Thuế" dong={[dong("tncn"), [`VAT trạm (${pt(k.vat_ty_le)})`, tien(k.vat)], dong("sau_thue", "big", true), dong("truy_linh_khong_thue")]} />
          <TheHop tieuDe="Giảm trừ → Thực lĩnh" dong={[dong("phat_the"), dong("phi_dv"), dong("truy_thu_khong_thue"), dong("mua_lk_thieu"), dong("lk_thu_hoi"), dong("cat_ma"),
            dong("snk"), dong("thu_ho"), dong("coc"), dong("tong_giam_tru", "red", "dam"), dong("thuc_linh", "big grn", true)]} />
          {k.dh_so_ca > 0 && <TheHop tieuDe={`Điều hoà · ${k.dh_so_ca} ca · KPI ${pt(k.kpi_dh)}`} dong={[dong("dh_di_chuyen"), dong("dh_cong_ca"), dong("dh_gas"), dong("dh_thuong"),
            dong("dh_van_chuyen"), dong("dh_truy_linh"), dong("dh_truy_thu"), dong("dh_truoc_thue", undefined, "dam"), dong("dh_tncn"), dong("dh_vat"), dong("dh_phi_dv"),
            dong("dh_thuc_linh", "big grn", true)]} />}
          {k.kpi_chi_tieu && <TheHop tieuDe={`KPI lọc nước · ${pt(k.kpi)}`} dong={Object.entries(TEN_CT).filter(([c]) => c in k.kpi_chi_tieu).map(([c, l]) =>
            [l, k.kpi_chi_tieu[c] == null ? <span className="muted">không xét</span> : pt(k.kpi_chi_tieu[c]), k.kpi_chi_tieu[c] != null && k.kpi_chi_tieu[c] < 1 ? "cam" : undefined] as [string, React.ReactNode, string?])} />}
        </div>
        <div className="card" style={{ margin: "10px 0", display: "flex", alignItems: "center", gap: 10 }}>
          <b>Tổng thực lĩnh (lọc nước + điều hoà)</b><span style={{ flex: 1 }} /><b style={{ fontSize: 20 }} className="so-am">{tien(k.tong_thuc_linh)}</b>
        </div>
        {d.nguoi.loai === "3. Trạm" && <p className="ghichu">Trạm: không khấu trừ TNCN, cộng VAT theo trạm. Phạt thẻ không trừ trong thực lĩnh mà trừ riêng ở cột "Trừ vi phạm" khi nạp App lương HCNS.</p>}
        {d.khoan.length > 0 && <BangDemo id="luong-khoan" lenTren={false} tieuDe="Các khoản do bộ phận khác cung cấp" dong={d.khoan} khoa={(r: any) => r.id}
          cot={[{ k: "loai", l: "Khoản", t: "set", v: (r: any) => d.ten_khoan[r.loai] ?? r.loai }, { k: "so_tien", l: "Số tiền", t: "num", al: "r", r: (r: any) => tien(r.so_tien) },
            { k: "nguon", l: "Nguồn", t: "set" }, { k: "ghi_chu", l: "Ghi chú", t: "text" }]} />}
        <div style={{ display: "flex", alignItems: "center", margin: "10px 0 6px" }}>
          <b>{d.ca.length} ca được tính{d.ca.some((c: any) => c.nhom === "DH") ? ` (${d.ca.filter((c: any) => c.nhom === "DH").length} ca điều hoà)` : ""}</b><span style={{ flex: 1 }} /><button className="lnk" onClick={() => setMoCa(!moCa)}>{moCa ? "▴ Thu gọn" : "▾ Xem chi tiết từng ca"}</button>
        </div>
        {moCa && <BangDemo id="luong-ca" lenTren={false} tieuDe="Ca" dong={d.ca} khoa={(r: any) => r.id} max={1000} tenFile={`luong-ca-${ktv}-${ky}`}
          cot={[
            { k: "id", l: "Mã ca", t: "text", m: "title", r: (r: any) => <MaCa id={r.id} ky={ky} /> },
            { k: "nhom", l: "Bảng", t: "set", m: "badge", v: (r: any) => (r.nhom === "DH" ? "Điều hoà" : "Lọc nước") },
            { k: "hoan_thanh", l: "Hoàn thành", t: "date", v: (r: any) => r.hoan_thanh?.slice(0, 10) ?? "", r: (r: any) => ngayDu(r.hoan_thanh) },
            { k: "phan_loai", l: "Phân loại công ca", t: "set", v: (r: any) => (r.nhom === "DH" ? r.phan_loai_tngs : r.phan_loai) ?? "" },
            { k: "su_vu_1", l: "Sự vụ cấp 1", t: "set", v: (r: any) => r.su_vu_1 ?? "" },
            { k: "ma_dv", l: "Mã DV", t: "text" },
            { k: "km", l: "Km", t: "num", al: "r" },
            { k: "dai", l: "Dải km / chế độ", t: "set", v: (r: any) => r.nhom === "DH"
              ? `ĐH · ${r.giai_thich.thu_tu_trong_nhom > 1 ? `ca thứ ${r.giai_thich.thu_tu_trong_nhom} cùng khách` : "đủ"} · sửa ${r.giai_thich.gio_sua ?? "—"}h`
              : `${r.giai_thich.dai_km ?? "—"} · ${r.giai_thich.che_do_di_chuyen === "0d" ? "0đ" : r.giai_thich.che_do_di_chuyen === "50" ? "50%" : "đủ"}` },
            { k: "di_chuyen", l: "Di chuyển", t: "num", al: "r", r: (r: any) => tien(r.di_chuyen) },
            { k: "cong_ca", l: "Công ca", t: "num", al: "r", r: (r: any) => tien(r.cong_ca) },
            { k: "tong_truoc_kpi", l: "Trước KPI", t: "num", al: "r", r: (r: any) => tien(r.tong_truoc_kpi) },
            { k: "kpi", l: "KPI", t: "num", al: "r", r: (r: any) => pt(r.kpi) },
            { k: "sau_kpi", l: "Sau KPI", t: "num", al: "r", m: "amt", r: (r: any) => <b className={r.chot_sau_kpi != null && Math.abs(r.sau_kpi - r.chot_sau_kpi) >= 0.5 ? "so-duong" : undefined}>{tien(r.sau_kpi)}</b> },
            { k: "thuong", l: "Thưởng ca", t: "num", al: "r", r: (r: any) => tien(r.thuong) },
            { k: "phi_dv_tru", l: "Phí DV trừ", t: "num", al: "r", r: (r: any) => tien(r.phi_dv_tru) },
            { k: "co", l: "Cảnh báo", t: "set", v: (r: any) => r.giai_thich.co ?? [], r: (r: any) => (r.giai_thich.co ?? []).join(", ") },
          ]}
          anMacDinh={["su_vu_1", "ma_dv", "thuong"]}
          chanCot={(rs: any[]) => ({ sau_kpi: tien(rs.reduce((s, x) => s + x.sau_kpi, 0)), di_chuyen: tien(rs.reduce((s, x) => s + x.di_chuyen, 0)), cong_ca: tien(rs.reduce((s, x) => s + x.cong_ca, 0)) })} />}
      </>}
    </TamTruot>
  );
}

/** Doi chieu ky voi so da chot (lam tay). */
export function DoiChieu() {
  const { ky } = useKy();
  const q = useQuery({ queryKey: ["doi-chieu", ky], queryFn: () => api.get<any>(`/doi-chieu?ky=${ky}`), enabled: !!ky });
  const d = q.data;
  useThanhTren({ tieuDe: "Đối chiếu với số chốt", phu: ky ? kyNhan(ky) : undefined }, [ky]);
  const khop = d && !d.nguoi_lech.length && !d.ca.lech && !d.ca.thieu && !d.ca.thua;
  return (
    <div className="gd-p">
      {!d ? <div className="empty">{q.isLoading ? "Đang tải…" : "—"}</div> : !d.so_nguoi_chot ? <div className="card ghichu">Kỳ này chưa nạp số chốt để đối chiếu.</div> : <>
        <div className="card" style={{ marginBottom: 10 }}>
          <b style={{ fontSize: 17 }} className={khop ? "so-am" : "so-duong"}>{khop ? "✓ Khớp 0đ với số đã chốt" : "Còn lệch — xem các cột đỏ"}</b>
          <div className="muted" style={{ fontSize: 13, marginTop: 4 }}>
            Ca: {tien(d.ca.tong)} ca chốt · {d.ca.lech} lệch · {d.ca.thieu} app thiếu · {d.ca.thua} app thừa ·
            Người: {d.so_nguoi_chot} người chốt · {d.nguoi_lech.length} lệch{d.nguoi_thua.length ? ` · ${d.nguoi_thua.length} app thừa` : ""}
            {d.nguoi_lech.length > 0 && <> · {d.nguoi_lech.slice(0, 8).join(", ")}{d.nguoi_lech.length > 8 ? "…" : ""}</>}
          </div>
        </div>
        <BangDemo id="doi-chieu" dong={d.cot} tieuDe="Theo khoản" khoa={(r: any) => r.k}
          cot={[
            { k: "l", l: "Khoản", t: "text", m: "title", r: (r: any) => <b>{r.l}</b> },
            { k: "col", l: "Cột Excel", t: "text", m: "sub" },
            { k: "app", l: "App tính", t: "num", al: "r", m: "amt", r: (r: any) => tien(r.app) },
            { k: "chot", l: "Số chốt", t: "num", al: "r", r: (r: any) => tien(r.chot) },
            { k: "chenh", l: "Chênh", t: "num", al: "r", v: (r: any) => Math.round(r.app - r.chot), r: (r: any) => <span className={Math.abs(r.app - r.chot) >= 0.5 ? "so-duong" : "muted"}>{tien(r.app - r.chot)}</span> },
            { k: "so_lech", l: "Số người lệch", t: "num", al: "r", m: "badge", r: (r: any) => <span className={`badge ${r.so_lech ? "b-err" : "b-ok"}`}>{r.so_lech ? r.so_lech : "0 · khớp"}</span> },
          ]} />
      </>}
    </div>
  );
}
