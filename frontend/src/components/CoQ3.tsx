import { useState } from "react";
import { api, loiVN } from "../api/client";
import { TamTruot, useToast } from "../gd/ThanhTren";
import { gioDu, kyNhan, tien } from "../lib/ky";

/** Co canh bao Q3 (khop backend lib/coQ3.ts) */
export interface Co { loai: string; khoa: string; chan: boolean; nguoi: string[]; so_don: number; tien: number; noi_dung: string; van_tay: string; xu_ly: { cach: string; ly_do: string; boi: string; luc: string } | null; het_hieu_luc: boolean; du_lieu?: { lada: number; dvbh: number } }
export const TEN_CO: Record<string, string> = { lech_dvbh: "Tiền Lada khác DVBH", sat_nguong: "Sát ngưỡng", thieu_gia: "Linh kiện chưa có giá", tk_la: "Tài khoản chưa nối được người", khong_ma: "Đơn không có mã ca", khong_thay_ca: "Không thấy ca trong app", chua_kiem: "Chưa kiểm DVBH" };
const TEN_CACH: Record<string, string> = { lada: "Dùng tiền Lada", dvbh: "Dùng tiền DVBH", xac_nhan: "Đã xác nhận", tinh: "Vẫn tính", bo: "Bỏ, không tính" };
/** khong_ma luon co the doi cach; chua_kiem chi de biet */
export const coXuLyDuoc = (c: Co) => c.loai !== "chua_kiem";
export const trangThaiCo = (c: Co): [string, string] => (c.xu_ly ? [TEN_CACH[c.xu_ly.cach] ?? "Đã xử lý", "b-ok"] : c.loai === "chua_kiem" ? ["Để biết", ""] : c.het_hieu_luc ? ["Mở lại do số đổi", "b-err"] : c.chan ? ["Chặn duyệt", "b-err"] : ["Chờ xem", "b-warn"]);
const HUONG_DAN: Record<string, string> = {
  lech_dvbh: "Kiểm đơn trên Lada và ca trên DVBH, chọn số đúng. Chọn tiền DVBH thì phần chênh được cộng / trừ vào đơn lớn nhất của ca. Số hai bên đổi sau này thì cờ tự mở lại.",
  sat_nguong: "Chỉ cần lệch một đơn là người này lên hoặc xuống bậc. Xem lại danh sách đơn rồi xác nhận. Doanh thu đổi sau này thì cờ tự mở lại.",
  khong_ma: "Không có mã ca nên không so được với DVBH. Chọn Bỏ thì mọi đơn không mã ca của tài khoản này trong kỳ, kể cả đơn kéo thêm sau, không tính Q3.",
  khong_thay_ca: "Mã ca có trên Lada nhưng app không có ca này ở kỳ đang xem và 2 kỳ liền kề. Tiền vẫn tính theo Lada.",
  tk_la: "Tài khoản này không có trong danh sách KTV / CTV / Trạm. Chọn doanh thu tính cho ai.",
  thieu_gia: "Nhập giá thì máy tách đúng loại màng RO / Korihome và tính lại ngay.",
  chua_kiem: "Khi app có ca DVBH của kỳ, máy tự so lại từng đơn và cờ này tự mất.",
};
type Dung = { ky: string; kyCs: string | null; kyGia: string | null; goiY: { id: string; ten: string | null }[]; sua: boolean };

export function TamCo({ ds, dung, onClose, onXong, onDon }: { ds: Co[]; dung: Dung; onClose: () => void; onXong: () => void; onDon: (nguoi: string) => void }) {
  const toast = useToast(), c = ds[0], loai = c.loai, daXl = ds.length === 1 && !!c.xu_ly, nhieu = ds.length > 1;
  const [cach, setCach] = useState(loai === "sat_nguong" || loai === "khong_thay_ca" ? "xac_nhan" : ""), [cho, setCho] = useState(""), [gia, setGia] = useState({ gia_ny: "", gia_dh: "" }), [lyDo, setLyDo] = useState(""), [ban, setBan] = useState(false);
  const doi = (r: { tong_truoc: number; tong_sau: number }) => (r.tong_truoc === r.tong_sau ? "Q3 tạm không đổi" : `Q3 tạm ${tien(r.tong_truoc)} → ${tien(r.tong_sau)}`);
  const lam = async () => {
    if (ban) return;
    if (!daXl && !cach && loai !== "thieu_gia") return toast("Chọn cách xử lý");
    if (cach === "gan" && !cho.trim()) return toast("Nhập người nhận doanh thu");
    if (loai === "thieu_gia" && !daXl && !gia.gia_ny.trim() && !gia.gia_dh.trim()) return toast("Nhập ít nhất 1 giá");
    if (!lyDo.trim()) return toast("Cần nhập lý do");
    setBan(true);
    try {
      if (daXl) { const r = await api.post<{ tong_truoc: number; tong_sau: number }>("/q3-co/mo-lai", { ky: dung.ky, loai, khoa: c.khoa, ly_do: lyDo }); toast(`Đã mở lại cờ. ${doi(r)}`); }
      else if (loai === "tk_la") {
        await api.post("/q3-chinh-sach/nguoi", { ky: dung.kyCs, ly_do: lyDo, dong: ds.map((x) => ({ tai_khoan: x.khoa, tinh_cho: cach === "gan" ? cho : "", hang: "LV1", che_do: cach === "loai" ? "loai" : "chinh_thuc", ghi_chu: x.noi_dung.startsWith("Đang gán cho") ? "" : x.noi_dung })) });
        toast(`Đã lưu ${ds.length} tài khoản`);
      } else if (loai === "thieu_gia") { await api.post("/gia-q3/sua", { ky: dung.kyGia, ma: c.khoa, ten: c.noi_dung.replace(/ chưa có giá, đang tính.*$/, ""), ...gia, ly_do: lyDo }); toast("Đã thêm giá, máy đã tính lại"); }
      else { const r = await api.post<{ so_co: number; tong_truoc: number; tong_sau: number }>("/q3-co/xu-ly", { ky: dung.ky, ly_do: lyDo, muc: ds.map((x) => ({ loai: x.loai, khoa: x.khoa, cach, van_tay: x.van_tay })) }); toast(`Đã đóng ${r.so_co} cờ. ${doi(r)}`); }
      onXong();
    } catch (e) { toast(loiVN(e)); if ((e as { ma?: string }).ma === "CO_DA_DOI") onXong(); }
    finally { setBan(false); }
  };
  const chonCach: [string, string][] = loai === "lech_dvbh" ? [["lada", nhieu ? "Dùng tiền Lada" : `Dùng tiền Lada: ${tien(c.du_lieu?.lada)} đ`], ["dvbh", nhieu ? "Dùng tiền DVBH" : `Dùng tiền DVBH: ${tien(c.du_lieu?.dvbh)} đ`]]
    : loai === "khong_ma" ? [["tinh", "Vẫn tính vào doanh thu"], ["bo", "Bỏ, không tính Q3"]] : loai === "tk_la" ? [["gan", "Gán doanh thu cho người khác"], ["rieng", "Đúng là 1 người riêng, tính cho chính tài khoản này"], ["loai", "Tài khoản dùng chung, không tính Q3"]] : [];
  const duoc = dung.sua && coXuLyDuoc(c), kyKhac = loai === "tk_la" ? dung.kyCs : loai === "thieu_gia" ? dung.kyGia : null;
  return (
    <TamTruot tieuDe={nhieu ? `${TEN_CO[loai]} · ${ds.length} cờ` : TEN_CO[loai]} onClose={onClose} rong={600} nutOk={duoc ? (ban ? "Đang lưu…" : daXl ? "Mở lại cờ" : loai === "sat_nguong" || loai === "khong_thay_ca" ? "Xác nhận" : "Lưu") : undefined} onOk={duoc ? lam : undefined}>
      <p className="ghichu" style={{ marginTop: 0 }}>{HUONG_DAN[loai]}{c.chan && !daXl && <> <b>Chưa xử lý thì chưa gửi duyệt Q3 được.</b></>}</p>
      <div style={{ maxHeight: 280, overflow: "auto" }}>{ds.map((x) => <div key={x.khoa} style={{ padding: "7px 0", borderBottom: "1px solid #f0f0f3", fontSize: 13.5, overflowWrap: "anywhere" }}>
        {x.khoa !== "*" && <b>{x.khoa}</b>} <span className="ghichu">{x.so_don.toLocaleString("vi-VN")} đơn · {loai === "lech_dvbh" ? `chênh ${tien(x.tien)}` : tien(x.tien)} đ</span><div>{x.noi_dung}</div>
        {x.nguoi.length > 0 && <div className="ghichu">Tính cho: {x.nguoi.map((n, i) => <span key={n}>{i > 0 && ", "}<a href="#" onClick={(e) => { e.preventDefault(); onDon(n); }} title="Xem đơn của người này">{n}</a></span>)}</div>}</div>)}</div>
      {daXl && <p style={{ margin: "10px 0" }}><b>{TEN_CACH[c.xu_ly!.cach]}</b> · {c.xu_ly!.boi} · {gioDu(c.xu_ly!.luc)}<br /><span className="ghichu">Lý do: {c.xu_ly!.ly_do}</span></p>}
      {!duoc && !dung.sua && !daXl && coXuLyDuoc(c) && <p className="ghichu">Làm lương xử lý cờ này.</p>}
      {duoc && <div style={{ marginTop: 12 }}>
        {!daXl && chonCach.map(([k, t]) => <label key={k} style={{ display: "flex", gap: 8, alignItems: "center", padding: "6px 0", fontSize: 14, cursor: "pointer" }}><input type="radio" name="cach-co" checked={cach === k} onChange={() => setCach(k)} style={{ width: "auto" }} />{t}</label>)}
        <div className="form-luoi" style={{ marginTop: 6 }}>
          {!daXl && cach === "gan" && <label style={{ gridColumn: "1 / -1" }}>Người nhận doanh thu<input list="q3-goi-y" value={cho} onChange={(e) => setCho(e.target.value)} placeholder="gõ tài khoản, vd ten.mn1" /><datalist id="q3-goi-y">{dung.goiY.map((n) => <option key={n.id} value={n.id}>{n.ten ?? ""}</option>)}</datalist></label>}
          {!daXl && loai === "thieu_gia" && <><label>Giá niêm yết (gồm VAT)<input inputMode="numeric" value={gia.gia_ny} onChange={(e) => setGia({ ...gia, gia_ny: e.target.value })} /></label><label>Giá Đồng Hành<input inputMode="numeric" value={gia.gia_dh} onChange={(e) => setGia({ ...gia, gia_dh: e.target.value })} /></label></>}
          <label style={{ gridColumn: "1 / -1" }}>Lý do (bắt buộc)<input value={lyDo} onChange={(e) => setLyDo(e.target.value)} /></label></div>
        {!daXl && kyKhac && <p className="ghichu">{loai === "tk_la" ? "Lưu vào danh sách Người xử lý riêng của Chính sách Q3" : "Lưu vào Bảng giá Q3"} {kyNhan(kyKhac).toLowerCase()}{kyKhac !== dung.ky && <b>, áp cho mọi kỳ đang dùng bản này</b>}.</p>}
      </div>}
    </TamTruot>
  );
}
