import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, loiVN } from "../api/client";

/**
 * CONG CTV / TRAM (M3) - trang /p/<ma> mo tu link trong mail, KHONG dang nhap. Dien thoai truoc.
 * Xem tam tinh (Tram) + phieu luong + bang ke; dong y / khieu nai trong han; Tram khai hoa don; giai trinh the phat 1 lan.
 * Backend: routes/cong.ts.
 */
type BoSo = { truoc_vat: number; vat: number; sau_vat: number; giam_tru: number; thuc_linh: number };
interface Tt { loai: "LN" | "DH"; thue_suat: number; tam_tinh: BoSo; chenh: BoSo; de_nghi: BoSo }
interface Ph { id: number; giai_doan: string; loai: string; noi_dung: string | null; ca_ids: string[]; so_hd: string | null; ngay_hd: string | null; so_tien: number | null;
  trang_thai: string; tra_loi: string | null; xu_ly_luc: string | null; tao_luc: string }
interface Tp { id: number; ca_id: string | null; loai_vi_pham: string; so_tien: number; mo_ta: string | null; trang_thai: string; giai_trinh: string | null; chot_tien: number | null; ly_do: string | null }
interface Dl { ky: string; ktv_id: string; ten: string | null; loai: string | null; tram: boolean; co_tam_tinh: boolean; co_phieu: boolean; q3?: { q3: number; chenh: number; dt: number; so_don: number; loai: Record<"thuong" | "mang" | "goi_thuong" | "goi_cao", number> | null; moc: number } | null; khoa: boolean;
  han_tam_tinh: string; han_phieu: string; mo_tam_tinh: boolean; mo_phieu: boolean; tam_tinh: Tt[]; phieu: Record<string, number | null> | null;
  bang_ke: { tong: Record<string, [number, number]>; tong_ca: number; tien_truoc_kpi: number } | null; phan_hoi: Ph[]; the_phat: Tp[] }

const t = (n: number | null | undefined) => `${Math.round(Number(n || 0)).toLocaleString("vi-VN")} đ`;
const ngay = (s: string) => `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}`;
const thang = (ky: string) => `${ky.slice(4)}/${ky.slice(0, 4)}`;
const NHOM: Record<string, string> = { kiem_tra: "Kiểm tra, tư vấn", sua_chua: "Sửa chữa", lap_dat: "Lắp đặt", nap_gas: "Thay block + Nạp gas" };
const TT_PH: Record<string, [string, string]> = { moi: ["Đã gửi", "#ff9500"], dang_xu_ly: ["Đang xử lý", "#ff9500"], chap_nhan: ["Chấp nhận", "#34c759"], tu_choi: ["Không chấp nhận", "#ff3b30"], xong: ["Đã ghi nhận", "#34c759"] };
const TT_TP: Record<string, string> = { ghi_nhan: "Chờ giải trình", da_giai_trinh: "Đã giải trình — chờ chốt", chot: "Đã chốt", huy: "Đã huỷ" };

const S = {
  nen: { minHeight: "100vh", background: "#f5f5f7", font: "15px/1.5 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif", color: "#1d1d1f" } as const,
  khung: { maxWidth: 560, margin: "0 auto", padding: "18px 14px 40px" } as const,
  the: { background: "#fff", borderRadius: 18, boxShadow: "0 6px 20px rgba(0,0,0,.06)", padding: "16px 18px", marginBottom: 14 } as const,
  h: { margin: "0 0 8px", fontSize: 17 } as const,
  dong: { display: "flex", justifyContent: "space-between", gap: 12, padding: "6px 0", borderBottom: "1px solid #f0f0f3" } as const,
  nut: { border: 0, borderRadius: 999, padding: "10px 18px", fontWeight: 600, fontSize: 15, cursor: "pointer" } as const,
  o: { width: "100%", boxSizing: "border-box", border: "1px solid #d2d2d7", borderRadius: 10, padding: "9px 11px", font: "inherit", marginTop: 4 } as const,
};
const Dong = ({ a, b, dam }: { a: string; b: string; dam?: boolean }) => (
  <div style={S.dong}><span style={{ color: "#515154" }}>{a}</span><span style={{ fontWeight: dam ? 700 : 500, textAlign: "right" }}>{b}</span></div>);

export default function Cong({ ma }: { ma: string }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["cong", ma], queryFn: () => api.get<Dl>(`/cong/${encodeURIComponent(ma)}`), retry: false });
  const [form, setForm] = useState<null | { giai_doan: "tam_tinh" | "phieu_luong"; loai: "khieu_nai" | "hoa_don" }>(null);
  const [thongBao, setThongBao] = useState<string | null>(null);
  const lamMoi = (tb: string) => { setThongBao(tb); setForm(null); qc.invalidateQueries({ queryKey: ["cong", ma] }); };
  const dongY = async (gd: "tam_tinh" | "phieu_luong") => {
    try { await api.post(`/cong/${encodeURIComponent(ma)}/phan-hoi`, { giai_doan: gd, loai: "dong_y" }); lamMoi("Đã ghi nhận bạn đồng ý với số liệu."); } catch (e) { setThongBao(loiVN(e)); }
  };
  if (q.isLoading) return <div style={S.nen}><div style={S.khung}><div style={S.the}>Đang tải…</div></div></div>;
  if (q.error || !q.data) return <div style={S.nen}><div style={S.khung}><div style={S.the}><h3 style={S.h}>Link không dùng được</h3>
    <p style={{ color: "#515154" }}>Link đã hết hạn hoặc không đúng. Vui lòng mở lại từ mail mới nhất, hoặc liên hệ người làm lương của Trung tâm Bảo hành 3T.</p></div></div></div>;
  const d = q.data, p = d.phieu;
  const daDongY = (gd: string) => d.phan_hoi.some((x) => x.giai_doan === gd && x.loai === "dong_y");
  const hoaDon = d.tam_tinh.reduce((s, x) => s + x.de_nghi.sau_vat, 0);
  return (
    <div style={S.nen}><div style={S.khung}>
      <div style={{ fontSize: 12, fontWeight: 600, letterSpacing: ".06em", color: "#5856d6", textTransform: "uppercase" }}>Trung tâm Bảo hành 3T</div>
      <h2 style={{ margin: "4px 0 2px", fontSize: 22 }}>Lương tháng {thang(d.ky)}</h2>
      <div style={{ color: "#6e6e73", marginBottom: 14 }}>{d.ten ?? d.ktv_id} · {d.ktv_id}{d.khoa ? " · kỳ đã chi, chỉ xem" : ""}</div>
      {thongBao && <div style={{ ...S.the, background: "#eef0ff", color: "#3a3a8c" }}>{thongBao}</div>}

      {d.tram && d.co_tam_tinh && d.tam_tinh.length > 0 && <div style={S.the}>
        <h3 style={S.h}>Tạm tính — đề nghị xuất hoá đơn</h3>
        {d.tam_tinh.map((x) => <div key={x.loai} style={{ marginBottom: 8 }}>
          <div style={{ fontWeight: 600, marginTop: 6 }}>{x.loai === "DH" ? "Điều hoà" : "Lọc nước"}</div>
          <Dong a="Tạm tính tháng này (trước VAT)" b={t(x.tam_tinh.truoc_vat)} />
          {Math.round(x.chenh.truoc_vat) !== 0 && <Dong a="Chênh lệch tháng trước" b={(x.chenh.truoc_vat > 0 ? "+ " : "− ") + t(Math.abs(x.chenh.truoc_vat))} />}
          <Dong a={`VAT ${Math.round(x.thue_suat * 100)}%`} b={t(x.de_nghi.vat)} />
          <Dong a="Giá trị xuất hoá đơn" b={t(x.de_nghi.sau_vat)} dam />
          <Dong a="Giảm trừ" b={"− " + t(x.de_nghi.giam_tru)} />
          <Dong a="Thực nhận dự kiến" b={t(x.de_nghi.thuc_linh)} />
        </div>)}
        {d.tam_tinh.length > 1 && <Dong a="TỔNG GIÁ TRỊ XUẤT HOÁ ĐƠN" b={t(hoaDon)} dam />}
        <p style={{ color: "#6e6e73", fontSize: 13.5 }}>Hạn phản hồi: hết ngày <b>{ngay(d.han_tam_tinh)}</b>. Quá hạn coi như đồng ý.</p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {d.mo_tam_tinh && !daDongY("tam_tinh") && <button style={{ ...S.nut, background: "#34c759", color: "#fff" }} onClick={() => dongY("tam_tinh")}>Đồng ý số tạm tính</button>}
          {d.mo_tam_tinh && <button style={{ ...S.nut, background: "#f2f2f7", color: "#1d1d1f" }} onClick={() => setForm({ giai_doan: "tam_tinh", loai: "khieu_nai" })}>Báo sai lệch</button>}
          {!d.khoa && <button style={{ ...S.nut, background: "#5856d6", color: "#fff" }} onClick={() => setForm({ giai_doan: "tam_tinh", loai: "hoa_don" })}>Khai hoá đơn đã xuất</button>}
        </div>
        {daDongY("tam_tinh") && <p style={{ color: "#34c759", fontWeight: 600, margin: "8px 0 0" }}>✓ Bạn đã đồng ý số tạm tính</p>}
      </div>}

      {p ? <div style={S.the}>
        <h3 style={S.h}>Phiếu lương</h3>
        {p.kpi != null && <Dong a="KPI" b={`${Math.round(Number(p.kpi) * 10000) / 100}%`} />}
        <Dong a="Số ca lọc nước / điều hoà" b={`${p.so_ca ?? 0} / ${p.dh_so_ca ?? 0}`} />
        <Dong a="Công ca sau KPI" b={t(p.cong_ca_sau_kpi)} />
        <Dong a="Di chuyển sau KPI" b={t(p.di_chuyen_sau_kpi)} />
        <Dong a="Thưởng hoàn thành sớm" b={t(p.thuong_som)} />
        {!!Number(p.q3) && <Dong a="Q3" b={t(p.q3)} />}
        {d.q3 && !!Number(p.q3) && <div style={{ padding: "0 0 6px 12px", color: "#6e6e73", fontSize: 13.5 }}>{d.q3.so_don.toLocaleString("vi-VN")} đơn · doanh thu {t(d.q3.dt)}{d.q3.loai && ([["thuong", "hàng thường"], ["mang", "màng RO, Korihome"], ["goi_thuong", "gói thường"], ["goi_cao", "gói giá trị cao"]] as const).filter(([k]) => d.q3!.loai![k]).map(([k, l]) => <div key={k}>{l}: {t(d.q3!.loai![k])}</div>)}{!!d.q3.moc && <div>thưởng mốc: {t(d.q3.moc)}</div>}{!!d.q3.chenh && <div>chênh lệch tháng trước: {d.q3.chenh > 0 ? "+ " : "− "}{t(Math.abs(d.q3.chenh))}</div>}</div>}
        {!!(Number(p.truy_linh_thue) || Number(p.truy_linh_khong_thue)) && <Dong a="Truy lĩnh" b={t(Number(p.truy_linh_thue || 0) + Number(p.truy_linh_khong_thue || 0))} />}
        <Dong a="Tổng trước thuế" b={t(p.tong_truoc_thue)} dam />
        {d.tram ? <Dong a={`VAT ${Math.round(Number(p.vat_ty_le || 0) * 100)}%`} b={t(p.vat)} /> : <Dong a="Thuế TNCN" b={"− " + t(p.tncn)} />}
        <Dong a="Các khoản giảm trừ" b={"− " + t(p.tong_giam_tru)} />
        <Dong a="Thực lĩnh lọc nước" b={t(p.thuc_linh)} />
        {!!Number(p.dh_so_ca) && <Dong a="Thực lĩnh điều hoà" b={t(p.dh_thuc_linh)} />}
        <Dong a="TỔNG THỰC LĨNH" b={t(p.tong_thuc_linh)} dam />
        <p style={{ color: "#6e6e73", fontSize: 13.5 }}>Hạn khiếu nại: hết ngày <b>{ngay(d.han_phieu)}</b>. Quá hạn không phản hồi coi như đồng ý.</p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {d.mo_phieu && !daDongY("phieu_luong") && <button style={{ ...S.nut, background: "#34c759", color: "#fff" }} onClick={() => dongY("phieu_luong")}>Đồng ý phiếu lương</button>}
          {d.mo_phieu && <button style={{ ...S.nut, background: "#f2f2f7", color: "#1d1d1f" }} onClick={() => setForm({ giai_doan: "phieu_luong", loai: "khieu_nai" })}>Khiếu nại</button>}
        </div>
        {daDongY("phieu_luong") && <p style={{ color: "#34c759", fontWeight: 600, margin: "8px 0 0" }}>✓ Bạn đã đồng ý phiếu lương</p>}
      </div> : !d.tram || !d.co_tam_tinh ? <div style={S.the}><p style={{ margin: 0, color: "#515154" }}>Phiếu lương tháng {thang(d.ky)} chưa phát hành. Bạn sẽ nhận mail khi có.</p></div> : null}

      {d.bang_ke && d.bang_ke.tong_ca > 0 && <div style={S.the}>
        <h3 style={S.h}>Ca lọc nước theo nhóm</h3>
        {Object.entries(d.bang_ke.tong).filter(([, v]) => v[0]).map(([k, v]) => <Dong key={k} a={`${NHOM[k] ?? k} · ${v[0]} ca`} b={t(v[1])} />)}
        <Dong a={`Tổng trước KPI · ${d.bang_ke.tong_ca} ca`} b={t(d.bang_ke.tien_truoc_kpi)} dam />
      </div>}

      {d.the_phat.length > 0 && <div style={S.the}>
        <h3 style={S.h}>Thẻ phạt</h3>
        {d.the_phat.map((x) => <TheP key={x.id} ma={ma} x={x} khoa={d.khoa} onXong={lamMoi} onLoi={setThongBao} />)}
      </div>}

      {d.phan_hoi.length > 0 && <div style={S.the}>
        <h3 style={S.h}>Phản hồi của bạn</h3>
        {d.phan_hoi.map((x) => <div key={x.id} style={{ ...S.dong, display: "block" }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
            <b>{x.loai === "dong_y" ? "Đồng ý" : x.loai === "hoa_don" ? `Hoá đơn ${x.so_hd} · ${t(x.so_tien)}` : "Khiếu nại"} · {x.giai_doan === "tam_tinh" ? "tạm tính" : "phiếu lương"}</b>
            <span style={{ color: TT_PH[x.trang_thai]?.[1], fontWeight: 600, whiteSpace: "nowrap" }}>{TT_PH[x.trang_thai]?.[0] ?? x.trang_thai}</span></div>
          {x.noi_dung && <div style={{ color: "#515154" }}>{x.noi_dung}{x.ca_ids.length ? ` · ca: ${x.ca_ids.join(", ")}` : ""}</div>}
          {x.tra_loi && <div style={{ background: "#f5f5f7", borderRadius: 10, padding: "6px 10px", marginTop: 4 }}><b>Trả lời:</b> {x.tra_loi}</div>}
          <div style={{ color: "#86868b", fontSize: 12 }}>{x.tao_luc.slice(0, 16)}</div>
        </div>)}
      </div>}

      {form && <FormPh ma={ma} form={form} goiY={form.loai === "hoa_don" ? Math.round(hoaDon) : 0} onHuy={() => setForm(null)} onXong={lamMoi} />}
      <p style={{ textAlign: "center", color: "#86868b", fontSize: 12 }}>Link riêng của bạn — không chuyển cho người khác.</p>
    </div></div>
  );
}

function FormPh({ ma, form, goiY, onHuy, onXong }: { ma: string; form: { giai_doan: string; loai: string }; goiY: number; onHuy: () => void; onXong: (tb: string) => void }) {
  const [g, setG] = useState({ noi_dung: "", ca: "", so_hd: "", ngay_hd: new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10), so_tien: goiY ? String(goiY) : "" });
  const [loi, setLoi] = useState<string | null>(null);
  const hd = form.loai === "hoa_don";
  const gui = async () => {
    try {
      await api.post(`/cong/${encodeURIComponent(ma)}/phan-hoi`, { giai_doan: form.giai_doan, loai: form.loai, noi_dung: g.noi_dung,
        ca_ids: g.ca.split(/[\s,;]+/).filter(Boolean), so_hd: g.so_hd, ngay_hd: g.ngay_hd, so_tien: Number(g.so_tien.replace(/\D/g, "")) });
      onXong(hd ? "Đã ghi nhận hoá đơn." : "Đã gửi khiếu nại — người làm lương sẽ trả lời tại trang này.");
    } catch (e) { setLoi(loiVN(e)); }
  };
  return (
    <div style={{ ...S.the, border: "2px solid #5856d6" }}>
      <h3 style={S.h}>{hd ? "Khai hoá đơn đã xuất" : form.giai_doan === "tam_tinh" ? "Báo sai lệch tạm tính" : "Khiếu nại phiếu lương"}</h3>
      {hd ? <>
        <label>Số hoá đơn<input style={S.o} value={g.so_hd} onChange={(e) => setG({ ...g, so_hd: e.target.value })} /></label>
        <label>Ngày hoá đơn<input style={S.o} type="date" value={g.ngay_hd} onChange={(e) => setG({ ...g, ngay_hd: e.target.value })} /></label>
        <label>Số tiền (gồm VAT)<input style={S.o} inputMode="numeric" value={g.so_tien} onChange={(e) => setG({ ...g, so_tien: e.target.value })} /></label>
        <label>Ghi chú<input style={S.o} value={g.noi_dung} onChange={(e) => setG({ ...g, noi_dung: e.target.value })} /></label>
      </> : <>
        <label>Nội dung<textarea style={{ ...S.o, minHeight: 90 }} value={g.noi_dung} onChange={(e) => setG({ ...g, noi_dung: e.target.value })} placeholder="Ca nào, sai ở đâu, số đúng là bao nhiêu…" /></label>
        <label>Mã ca liên quan (nếu có, cách nhau dấu phẩy)<input style={S.o} value={g.ca} onChange={(e) => setG({ ...g, ca: e.target.value })} placeholder="vd SC0000000001" /></label>
      </>}
      {loi && <p style={{ color: "#ff3b30" }}>{loi}</p>}
      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
        <button style={{ ...S.nut, background: "#5856d6", color: "#fff" }} onClick={gui}>Gửi</button>
        <button style={{ ...S.nut, background: "#f2f2f7", color: "#1d1d1f" }} onClick={onHuy}>Huỷ</button>
      </div>
    </div>
  );
}

function TheP({ ma, x, khoa, onXong, onLoi }: { ma: string; x: Tp; khoa: boolean; onXong: (tb: string) => void; onLoi: (s: string) => void }) {
  const [mo, setMo] = useState(false), [nd, setNd] = useState("");
  const gui = async () => {
    try { await api.post(`/cong/${encodeURIComponent(ma)}/giai-trinh`, { the_phat_id: x.id, noi_dung: nd }); onXong("Đã gửi giải trình — KSNB sẽ xem xét và chốt."); } catch (e) { onLoi(loiVN(e)); }
  };
  return (
    <div style={{ ...S.dong, display: "block" }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}><b>{x.loai_vi_pham}{x.ca_id ? ` · ${x.ca_id}` : ""}</b>
        <span style={{ fontWeight: 600 }}>{t(x.trang_thai === "chot" && x.chot_tien != null ? x.chot_tien : x.so_tien)}</span></div>
      {x.mo_ta && <div style={{ color: "#515154" }}>{x.mo_ta}</div>}
      <div style={{ color: x.trang_thai === "huy" ? "#34c759" : "#ff9500", fontSize: 13 }}>{TT_TP[x.trang_thai] ?? x.trang_thai}{x.ly_do ? ` · ${x.ly_do}` : ""}</div>
      {x.giai_trinh && <div style={{ background: "#f5f5f7", borderRadius: 10, padding: "6px 10px", marginTop: 4 }}><b>Giải trình:</b> {x.giai_trinh}</div>}
      {x.trang_thai === "ghi_nhan" && !khoa && (mo
        ? <div><textarea style={{ ...S.o, minHeight: 70 }} value={nd} onChange={(e) => setNd(e.target.value)} placeholder="Giải trình (chỉ gửi được 1 lần)" />
            <button style={{ ...S.nut, background: "#5856d6", color: "#fff", marginTop: 6 }} onClick={gui}>Gửi giải trình</button></div>
        : <button style={{ ...S.nut, background: "#f2f2f7", color: "#1d1d1f", marginTop: 6 }} onClick={() => setMo(true)}>Giải trình</button>)}
    </div>
  );
}
