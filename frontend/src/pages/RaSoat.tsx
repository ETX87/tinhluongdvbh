import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MaCa } from "../components/MaCa";
import { api, loiVN } from "../api/client";
import { BangDemo, type CotBang } from "../gd/Bang";
import { Kpi } from "../gd/Khoi";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { useQuyen, VaiTroToi } from "../lib/quyen";
import { gioDu, kyNhan, tien, useKy } from "../lib/ky";
import { useKv, useSauLuu } from "../lib/viec";

interface Ca {
  id: string; ktv_id: string | null; loai_nguoi: string | null; dhkk: string | null; san_pham: string | null; luu_y_lk: string | null; cach_xu_ly: string | null;
  hinh_thuc_bh: string | null; dt_lk: number | null; phi_dv: number | null; km: number | null; tinh: string | null; huyen: string | null; hoan_thanh: string | null;
  phan_loai_may: string | null; su_vu_may: string | null; phan_loai_hoc: string | null; su_vu_hoc: string | null; tin_cay: number | null; phan_loai: string | null; su_vu_1: string | null; phan_loai_tngs: string | null; su_vu_tngs: string | null;
  km_may: number | null; diem_di: string | null; xa: string | null;
  diem_rui_ro: number | null; can_ra: string | null; trang_thai_ra: string | null; ra_boi: string | null; ra_luc: string | null; ly_do: string | null; nguon: string; cho_km?: number;
}
const TT: Record<string, [string, string]> = { giu_may: ["Giữ như máy", "b-ok"], da_sua: ["Đã sửa", "b-warn"], tu_chot: ["Máy tự chốt (hết hạn)", "b-warn"] };
interface Cho { han: string | null; cho: number; thieu_so: number; tu_chot: number }
const ngayVN = (s: string) => s.slice(0, 10).split("-").reverse().join("/");
const trangThai = (r: Ca) => (r.trang_thai_ra ? TT[r.trang_thai_ra][0] : r.nguon === "excel" ? "Theo file đã chốt" : !r.can_ra ? "Máy chốt" : r.km == null ? "Chờ km" : !r.phan_loai || !r.su_vu_1 ? "Chờ chọn dịch vụ" : "Chờ xác nhận");
const gon = (s: string | null) => <span className="o-gon" title={s ?? ""}>{s ?? ""}</span>;
const laDH = (r: Ca) => r.dhkk === "ĐHKK";
const ketQua = (r: Ca) => (laDH(r) ? `${r.phan_loai_tngs ?? "—"} · ${r.su_vu_tngs ?? "—"}` : `${r.phan_loai ?? "—"} · ${r.su_vu_1 ?? "—"}`);
/** De xuat cua may: may hoc neu co, khong thi quy tac */
const deXuat = (r: Ca) => [r.phan_loai_hoc ?? r.phan_loai_may, r.su_vu_hoc ?? r.su_vu_may];
const nhanDeXuat = (r: Ca) => deXuat(r).map((x) => x ?? "—").join(" · ");
const khacMay = (r: Ca) => !laDH(r) && ((r.phan_loai ?? "") !== (deXuat(r)[0] ?? "") || (r.su_vu_1 ?? "") !== (deXuat(r)[1] ?? ""));
const pct = (x: number | null) => (x == null ? "—" : `${Math.round(x * 100)}%`);

/** Ra ngoai le (moc 3): TNGS / Thien / Minh Anh chi xem ca may danh dau, giu hoac sua co ly do. */
export default function RaSoat({ viec, ten }: { viec?: string; ten?: string }) {
  const { ky } = useKy();
  const { raSoat, nhap } = useQuyen(), { thamSo: kvTs } = useKv(), sau = useSauLuu(ky);
  const qc = useQueryClient();
  const toast = useToast();
  const [tab, setTab] = useState<"can" | "tat">("can");
  const [chon, setChon] = useState<Set<string | number>>(new Set());
  const [mo, setMo] = useState<Ca | null>(null);
  const [sua, setSua] = useState<string[] | null>(null);
  const [dang, setDang] = useState(false);
  const [km, setKm] = useState<string[] | null>(null);
  const q = useQuery({ queryKey: ["ra-soat", ky, tab, viec, kvTs], queryFn: () => api.get<{ rows: Ca[]; lua_chon: { dich_vu: string[]; su_vu: string[] }; cho: Cho }>(`/ra-soat?ky=${ky}${viec ? `&viec=${viec}` : tab === "tat" ? "&tat_ca=1" : ""}${viec ? kvTs : ""}`), enabled: !!ky });
  const rows = q.data?.rows ?? [];
  const daRa = rows.filter((r) => r.trang_thai_ra === "giu_may" || r.trang_thai_ra === "da_sua").length, cho = q.data?.cho, choXn = cho ? cho.cho - cho.thieu_so : 0;
  const quaHan = !!cho?.han && cho.han.slice(0, 10) < new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
  const [doiHan, setDoiHan] = useState(false);
  const doiTab = (k: "can" | "tat") => { setTab(k); setChon(new Set()); };
  useThanhTren({ tieuDe: ten ?? "Rà ngoại lệ", phu: ky ? kyNhan(ky) : undefined,
    truoc: viec ? undefined : <span className="seg" style={{ flex: "none" }}>{([["can", "Cần rà"], ["tat", "Tất cả"]] as const).map(([k, l]) =>
      <button key={k} className={tab === k ? "on" : ""} onClick={() => doiTab(k)}>{l}</button>)}</span> }, [tab, ky, viec, ten]);
  const lyDoDs = useMemo(() => [...new Set(rows.flatMap((r) => (r.can_ra ?? "").split(" · ").filter(Boolean)))], [rows]);
  const lamMoi = () => { setChon(new Set()); qc.invalidateQueries({ queryKey: ["ra-soat"] }); qc.invalidateQueries({ queryKey: ["ky"] }); qc.invalidateQueries({ queryKey: ["viec-cho"] }); qc.invalidateQueries({ queryKey: ["ca-tien-do"] }); qc.invalidateQueries({ queryKey: ["ca-ket-luan"] }); };
  const giu = async (tatCa: string[]) => {
    // ca con cho km: chot cong ca se chot luon km uoc -> de lai, xem km truoc
    const choKm = new Set(viec ? rows.filter((r) => r.cho_km).map((r) => r.id) : []), ids = tatCa.filter((x) => !choKm.has(x)), bo = tatCa.length - ids.length;
    if (!ids.length) return toast(`${bo > 1 ? `${bo} ca này` : "Ca này"} còn chờ km, chốt km trước`);
    try { const k = await api.post<{ so_ca: number; bo_qua: number }>("/ra-soat/giu", { ky, ids }); toast(`Đã giữ kết quả máy cho ${k.so_ca} ca${bo + k.bo_qua ? `, để lại ${bo + k.bo_qua} ca còn thiếu km hoặc dịch vụ` : ""}. ${sau}`); lamMoi(); setMo(null); }
    catch (e) { toast(loiVN(e)); }
  };
  /** Nhanh km: xac nhan dung so km dang dung cua tung ca */
  const dungKm = async (rs: Ca[]) => {
    const co = rs.filter((r) => r.km != null); let n = 0;
    if (!co.length) return toast("Ca chưa có km, bấm Nhập km");
    const nhom = new Map<number, string[]>(); for (const r of co) nhom.set(r.km!, [...(nhom.get(r.km!) ?? []), r.id]);
    try { for (const [k, ids] of nhom) n += (await api.post<{ so_ca: number }>("/ra-soat/km", { ky, ids, km: k, ly_do: "Xác nhận km đúng" })).so_ca; toast(`Đã chốt km ${n} ca${rs.length > co.length ? `, còn ${rs.length - co.length} ca chưa có km` : ""}. ${sau}`); }
    catch (e) { toast(`${n ? `Đã chốt ${n} ca, phần còn lại lỗi: ` : ""}${loiVN(e)}`); } finally { lamMoi(); }
  };
  const nut = (chu: string, lam: () => void, chinh = false) => <button className={`btn xs${chinh ? " pri" : ""}`} onClick={(e) => { e.stopPropagation(); lam(); }}>{chu}</button>;
  const chay = async (duong: string, ten: string) => {
    setDang(true);
    try { const k = await api.post<any>(duong); toast(`${ten}: ${k.can_ra != null ? `${k.can_ra} ca cần rà` : `${k.so_ca} ca`}`); lamMoi(); } catch (e) { toast(loiVN(e)); } finally { setDang(false); }
  };
  const cot: CotBang<Ca>[] = [
    { k: "id", l: "Mã ca", t: "text", m: "title", r: (r) => <MaCa id={r.id} ky={ky} /> },
    ...(viec && raSoat ? [{ k: "xu_ly", l: "Xử lý", m: "badge", r: (r: Ca) => <span className="xuly-dong">{viec === "km" ? <>{r.km != null && nut(`Đúng ${r.km}`, () => dungKm([r]), true)}{nut("Nhập km…", () => setKm([r.id]), r.km == null)}</>
      : r.cho_km ? nut("Km trước…", () => setKm([r.id]), true) : <>{(laDH(r) ? r.phan_loai_tngs : r.phan_loai) && nut("Đúng", () => giu([r.id]), true)}{nut("Sửa…", () => setSua([r.id]))}</>}</span> } as CotBang<Ca>] : []),
    { k: "ktv_id", l: "KTV / CTV / Trạm", t: "set", m: "sub", v: (r) => r.ktv_id ?? "" },
    { k: "can_ra", l: "Lý do cần rà", t: "set", m: "badge", v: (r) => (r.can_ra ?? "").split(" · ").filter(Boolean),
      r: (r) => (r.can_ra ? <span className="badge b-warn" title={r.can_ra}>{r.can_ra.split(" · ")[0]}{r.can_ra.includes(" · ") ? " +" + (r.can_ra.split(" · ").length - 1) : ""}</span> : <span className="muted">máy chốt</span>) },
    { k: "diem_rui_ro", l: "Điểm rủi ro", t: "num", al: "r", r: (r) => (r.diem_rui_ro == null ? "—" : r.diem_rui_ro.toFixed(1)) },
    { k: "may", l: "Máy đề xuất", t: "set", v: nhanDeXuat },
    { k: "tin_cay", l: "Độ chắc của máy", t: "num", al: "r", v: (r) => (r.tin_cay == null ? null : Math.round(r.tin_cay * 100)), r: (r) => pct(r.tin_cay) },
    { k: "ket_qua", l: "Kết quả hiện tại", t: "set", m: "amt", v: ketQua, r: (r) => <span className={khacMay(r) ? "so-duong" : undefined} title={khacMay(r) ? "Khác máy đề xuất" : undefined}>{ketQua(r)}</span> },
    { k: "trang_thai_ra", l: "Trạng thái rà", t: "set", m: "meta", v: trangThai,
      r: (r) => (r.trang_thai_ra ? <span className={`badge ${TT[r.trang_thai_ra][1]}`}>{trangThai(r)}</span> : <span className={r.can_ra && r.nguon !== "excel" ? "so-duong" : "muted"}>{trangThai(r)}</span>) },
    { k: "luu_y_lk", l: "Lỗi linh kiện (KTV chọn)", t: "text", r: (r) => gon(r.luu_y_lk) },
    { k: "cach_xu_ly", l: "Cách xử lý (KTV ghi)", t: "text", r: (r) => gon(r.cach_xu_ly) },
    { k: "hinh_thuc_bh", l: "Hình thức BH", t: "set", v: (r) => r.hinh_thuc_bh ?? "" },
    { k: "dt_lk", l: "DT linh kiện", t: "num", al: "r", r: (r) => tien(r.dt_lk) },
    { k: "phi_dv", l: "Phí DV", t: "num", al: "r", r: (r) => tien(r.phi_dv) },
    { k: "km", l: "Km", t: "num", al: "r", r: (r) => (r.km == null ? <span className="so-duong">thiếu</span> : r.km) },
    { k: "km_may", l: "Km máy tra", t: "num", al: "r" },
    { k: "diem_di", l: "Điểm xuất phát → điểm đến", t: "text", v: (r) => `${r.diem_di ?? "?"} → ${r.xa ?? ""}, ${r.huyen ?? ""}, ${r.tinh ?? ""}`,
      r: (r) => gon(`${r.diem_di ?? "?"} → ${r.xa ?? ""}, ${r.huyen ?? ""}, ${r.tinh ?? ""}`) },
    { k: "san_pham", l: "Sản phẩm", t: "text", r: (r) => gon(r.san_pham) },
    { k: "tinh", l: "Tỉnh", t: "set", v: (r) => r.tinh ?? "" },
    { k: "hoan_thanh", l: "Hoàn thành", t: "date", v: (r) => r.hoan_thanh?.slice(0, 10) ?? "", r: (r) => gioDu(r.hoan_thanh) },
    { k: "ra_boi", l: "Rà bởi", t: "set", v: (r) => r.ra_boi ?? "" },
    { k: "ly_do", l: "Lý do sửa", t: "text", r: (r) => gon(r.ly_do) },
  ];
  const ids = [...chon].map(String);
  return (
    <div className="gd-p">
      {!viec && <div className="g5" style={{ marginBottom: 10 }}>
        <Kpi l={tab === "can" ? "Ca cần rà" : "Ca CTV / Trạm"} v={tien(rows.length)} s={tab === "can" ? "máy đánh dấu" : "lọc nước + điều hoà"} />
        <Kpi l="Chờ xác nhận" v={tien(choXn)} s={cho?.han ? `${quaHan ? "đã hết hạn" : "hạn"} ${ngayVN(cho.han)}` : "chưa đặt hạn"} cls={choXn ? "cam" : "ok"} />
        <Kpi l="Chờ bổ sung" v={tien(cho?.thieu_so ?? 0)} s="thiếu km / chưa có đề xuất" cls={cho?.thieu_so ? "cam" : "ok"} />
        <Kpi l="Người đã xác nhận" v={tien(daRa)} s={cho?.tu_chot ? `máy tự chốt ${tien(cho.tu_chot)}` : undefined} />
        <Kpi l="Khác máy đề xuất" v={tien(rows.filter(khacMay).length)} s="kết quả đang khác máy" />
      </div>}
      {!viec && tab === "can" && lyDoDs.length > 0 && <p className="ghichu" style={{ margin: "0 2px 8px" }}>
        Ca không nằm trong danh sách này do máy chốt. Hết hạn mà chưa ai xác nhận thì tính theo đề xuất của máy, trừ ca thiếu km hoặc máy chưa có đề xuất. Lý do: {lyDoDs.map((l) => `${l} (${rows.filter((r) => (r.can_ra ?? "").includes(l)).length})`).join(" · ")}.
      </p>}
      <BangDemo id={viec ? `viec-${viec}` : `ra-soat-${tab}`} cot={cot} dong={rows} tieuDe={viec ? "Đang chờ" : tab === "can" ? "Ca cần rà" : "Tất cả ca"} khoa={(r) => r.id}
        chon={raSoat ? chon : undefined} onChon={raSoat ? setChon : undefined} bam={(r) => setMo(r)} soDongTrang={[20, 50, 100, 200, 500]} tenFile={`ra-soat-${ky}-${tab}`}
        anMacDinh={["hinh_thuc_bh", "phi_dv", "san_pham", "tinh", "hoan_thanh", "ra_boi", "ly_do", "diem_rui_ro", "km_may", "diem_di"]}
        trong={q.isLoading ? "Đang tải…" : viec ? "Hết việc ở nhánh này" : "Chưa có danh sách — bấm Máy đề xuất ở thanh dưới"} />
      {(raSoat || nhap) && <ThanhViec buoc={chon.size ? `Đã chọn ${chon.size} ca` : (ten ?? "Mốc 3 · Rà ngoại lệ")} buocXanh={chon.size > 0} vaiTro={<VaiTroToi />}
        moTa={chon.size ? viec === "km" ? "Chốt số km đang dùng, hoặc nhập km cho các ca cùng cặp điểm" : "Giữ kết quả máy hoặc sửa dịch vụ / sự vụ (có lý do)" : "Tick ca để giữ / sửa hàng loạt · bấm 1 ca để xem cách xử lý đầy đủ"}
        chinh={chon.size && raSoat ? viec === "km" ? { label: "Đúng km này", onClick: () => dungKm(rows.filter((r) => chon.has(r.id))) } : { label: "Giữ như máy", onClick: () => giu(ids) } : nhap && !viec ? { label: dang ? "Đang chạy…" : "Máy đề xuất", onClick: () => chay(`/ky/${ky}/de-xuat`, "Máy đề xuất") } : null}
        phu={chon.size && raSoat ? [...(viec === "km" ? [] : [{ label: "Sửa thành…", onClick: () => setSua(ids) }]), { label: "Nhập km…", onClick: () => setKm(ids) }, { label: "Bỏ chọn", onClick: () => setChon(new Set()) }]
          : nhap && !viec ? [...(cho?.han ? [{ label: "Đổi hạn xác nhận…", onClick: () => setDoiHan(true) }] : []), { label: "Học mô hình từ kỳ này", onClick: () => chay(`/ky/${ky}/hoc-mo-hinh`, "Đã học") }] : []} />}
      {mo && <TamTruot tieuDe={<>{mo.id} · {mo.ktv_id}</>} onClose={() => setMo(null)} rong={720}
        ft={raSoat ? <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "flex-end", width: "100%" }}>
          <button className="btn" onClick={() => setMo(null)}>Đóng</button>
          <button className="btn" onClick={() => { setSua([mo.id]); }}>Sửa thành…</button>
          <button className="btn pri" onClick={() => giu([mo.id])}>Giữ như máy</button></div> : undefined}>
        <div className="kq" style={{ marginBottom: 10 }}><b>Cách xử lý KTV ghi:</b>{"\n"}{mo.cach_xu_ly ?? "—"}</div>
        <div className="g3">
          <div className="box"><h4>Máy đề xuất</h4><dl><dt>Dịch vụ · sự vụ</dt><dd>{nhanDeXuat(mo)}</dd><dt>Độ chắc của máy</dt><dd>{pct(mo.tin_cay)}</dd>{mo.phan_loai_hoc && <><dt>Theo quy tắc cũ</dt><dd>{mo.phan_loai_may ?? "—"} · {mo.su_vu_may ?? "—"}</dd></>}
            <dt>Điểm rủi ro</dt><dd>{mo.diem_rui_ro?.toFixed(2) ?? "—"}</dd></dl></div>
          <div className="box"><h4>Kết quả hiện tại</h4><dl><dt>Dịch vụ · sự vụ</dt><dd>{ketQua(mo)}</dd><dt>Trạng thái</dt><dd>{trangThai(mo)}</dd>
            <dt>Lý do</dt><dd>{mo.ly_do ?? "—"}</dd></dl></div>
          <div className="box"><h4>Dữ liệu ca</h4><dl><dt>Lỗi LK</dt><dd>{mo.luu_y_lk ?? "—"}</dd><dt>Hình thức</dt><dd>{mo.hinh_thuc_bh ?? "—"}</dd>
            <dt>DT LK · phí DV</dt><dd>{tien(mo.dt_lk)} · {tien(mo.phi_dv)}</dd><dt>Km</dt><dd>{mo.km ?? "—"}</dd><dt>Sản phẩm</dt><dd>{mo.san_pham ?? "—"}</dd></dl></div>
        </div>
        <p className="ghichu">Lý do cần rà: {mo.can_ra ?? "không (máy chốt)"}.</p>
      </TamTruot>}
      {doiHan && <TamHan ky={ky!} cho={cho!} onClose={() => setDoiHan(false)} onXong={() => { setDoiHan(false); lamMoi(); }} />}
      {km && <TamKm ids={km} ky={ky!} mau={rows.find((r) => r.id === km[0]) ?? null} onClose={() => setKm(null)} onXong={() => { setKm(null); lamMoi(); }} />}
      {sua && <TamSua ids={sua} ky={ky!} luaChon={q.data?.lua_chon ?? { dich_vu: [], su_vu: [] }} goiY={rows.find((r) => r.id === sua[0]) ?? null}
        onClose={() => setSua(null)} onXong={() => { setSua(null); setMo(null); lamMoi(); }} />}
    </div>
  );
}

function TamSua({ ids, ky, luaChon, goiY, onClose, onXong }: { ids: string[]; ky: string; luaChon: { dich_vu: string[]; su_vu: string[] }; goiY: Ca | null;
  onClose: () => void; onXong: () => void }) {
  const toast = useToast();
  const sau = useSauLuu(ky), dh = !!goiY && laDH(goiY);
  const [pl, setPl] = useState((dh ? goiY!.phan_loai_tngs : goiY?.phan_loai) ?? "Khảo sát");
  const [sv, setSv] = useState((dh ? goiY!.su_vu_tngs : goiY?.su_vu_1) ?? "Không");
  const [lyDo, setLyDo] = useState("");
  const ok = async () => {
    if (!lyDo.trim()) return toast("Cần nhập lý do sửa");
    try { const k = await api.post<{ so_ca: number; bo_qua: number }>("/ra-soat/sua", { ky, ids, phan_loai: pl, su_vu_1: sv, ly_do: lyDo }); toast(`Đã sửa ${k.so_ca} ca${k.bo_qua ? `, để lại ${k.bo_qua} ca thiếu km` : ""}. ${sau}`); onXong(); }
    catch (e) { toast(loiVN(e)); }
  };
  return (
    <TamTruot tieuDe={`Sửa đánh giá — ${ids.length} ca`} onClose={onClose} nutOk="Lưu" onOk={ok} z={60}>
      <div className="form-luoi">
        <label>Dịch vụ (phân loại công ca)<select value={pl} onChange={(e) => setPl(e.target.value)}>{luaChon.dich_vu.map((x) => <option key={x}>{x}</option>)}</select></label>
        <label>Nhóm sự vụ cấp 1<select value={sv} onChange={(e) => setSv(e.target.value)}>{luaChon.su_vu.map((x) => <option key={x}>{x}</option>)}</select></label>
        <label style={{ gridColumn: "1 / -1" }}>Lý do (bắt buộc)<textarea value={lyDo} onChange={(e) => setLyDo(e.target.value)} placeholder="Vd: ảnh cho thấy chỉ kiểm tra, không thay linh kiện" /></label>
      </div>
      <p className="ghichu">Giải trình 1 lần. Ghi nhật ký người sửa, giờ, số cũ → số mới. {sau}.</p>
    </TamTruot>
  );
}

function TamKm({ ids, ky, mau, onClose, onXong }: { ids: string[]; ky: string; mau: Ca | null; onClose: () => void; onXong: () => void }) {
  const toast = useToast();
  const sau = useSauLuu(ky);
  const [km, setKm] = useState(mau?.km != null ? String(mau.km) : "");
  const [lyDo, setLyDo] = useState("");
  const ok = async () => {
    const n = Number(km.replace(",", "."));
    if (!km.trim() || !Number.isFinite(n) || n < 0 || n >= 2000) return toast("Km phải là số từ 0 đến 2.000");
    try { const k = await api.post<{ so_ca: number; cap_diem_luu: number }>("/ra-soat/km", { ky, ids, km: n, ly_do: lyDo || undefined });
      toast(`Đã nhập km cho ${k.so_ca} ca · lưu ${k.cap_diem_luu} cặp điểm vào bảng Đo KM. ${sau}`); onXong(); }
    catch (e) { toast(loiVN(e)); }
  };
  return (
    <TamTruot tieuDe={`Nhập km — ${ids.length} ca`} onClose={onClose} nutOk="Lưu" onOk={ok} z={60}>
      {mau && <p className="ghichu">Cặp điểm: <b>{mau.diem_di ?? "chưa có điểm xuất phát"}</b> → <b>{mau.xa}, {mau.huyen}, {mau.tinh}</b></p>}
      <div className="form-luoi">
        <label>Km 1 chiều<input inputMode="decimal" value={km} onChange={(e) => setKm(e.target.value)} placeholder="vd 45" /></label>
        <label>Ghi chú<input value={lyDo} onChange={(e) => setLyDo(e.target.value)} placeholder="vd đo Google Maps" /></label>
      </div>
      <p className="ghichu">Km được lưu vào bảng "Đo KM" theo cặp điểm, kỳ sau máy tự tra. Áp cùng 1 số km cho mọi ca đã chọn — chỉ chọn các ca cùng cặp điểm.</p>
    </TamTruot>
  );
}

function TamHan({ ky, cho, onClose, onXong }: { ky: string; cho: Cho; onClose: () => void; onXong: () => void }) {
  const toast = useToast();
  const [han, setHan] = useState(cho.han?.slice(0, 10) ?? "");
  const [lyDo, setLyDo] = useState("");
  const ok = async () => {
    if (!han) return toast("Chọn hạn mới");
    if (!lyDo.trim()) return toast("Cần nhập lý do đổi hạn");
    try { const k = await api.post<{ ca_mo_lai: number }>(`/ky/${ky}/han-xac-nhan`, { han, ly_do: lyDo }); toast(`Đã đổi hạn${k.ca_mo_lai ? ` · ${k.ca_mo_lai} ca máy tự chốt quay lại chờ xác nhận` : ""}`); onXong(); }
    catch (e) { toast(loiVN(e)); }
  };
  return (
    <TamTruot tieuDe="Đổi hạn xác nhận" onClose={onClose} nutOk="Lưu" onOk={ok} z={60}>
      <div className="form-luoi">
        <label>Hạn mới (hết ngày)<input type="date" value={han} onChange={(e) => setHan(e.target.value)} /></label>
        <label>Lý do (bắt buộc)<input value={lyDo} onChange={(e) => setLyDo(e.target.value)} placeholder="vd: TNGS chưa rà xong khu vực MB3" /></label>
      </div>
      <p className="ghichu">Ca máy đã tự chốt sẽ quay lại chờ xác nhận. Ca người đã xác nhận giữ nguyên. Qua hạn mới, máy tự chốt tiếp theo đề xuất.</p>
    </TamTruot>
  );
}
