import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, loiVN } from "../api/client";
import { BangDemo, type CotBang } from "../gd/Bang";
import { Kpi } from "../gd/Khoi";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { VaiTroToi, useQuyen } from "../lib/quyen";
import { gioDu, ngayDu, useKy } from "../lib/ky";

interface Ns { id: string; ten: string | null; loai: string | null; mien: string | null; tinh: string | null; email: string | null; tinh_trang: string | null;
  ma_ns: string | null; ma_nv: string | null; ma_hd: string | null; truong_nhom: string | null; huyen_nha: string | null; xa_nha: string | null; dia_chi_nha: string | null;
  ngay_bat_dau: string | null; ngay_nghi: string | null; thue_suat: number | null; nguon: string | null;
  lk_vai_tro: string | null; lk_email: string | null; lk_khu_vuc: string | null; lk_dang_lam: number | null; cho_xac_nhan: number; so_ca: number; lech: string[] }
interface Dl { rows: Ns[]; loai: string[]; co_khoa: boolean; lan_cuoi: { luc: string; boi: string; so_dong: number; ket_qua: string } | null }
const VAI: Record<string, string> = { KTV: "KTV", CTV: "CTV", Tram: "Trạm", "Ve tinh": "Vệ tinh" };
const so = (n: number) => n.toLocaleString("vi-VN");

export default function NhanSu({ viec, ten }: { viec?: string; ten?: string }) {
  const { nhap } = useQuyen();
  const toast = useToast(), qc = useQueryClient();
  const [chon, setChon] = useState<Set<string | number>>(new Set()), [sua, setSua] = useState<Ns[] | "moi" | null>(null), [ban, setBan] = useState(false);
  const q = useQuery({ queryKey: ["nhan-su"], queryFn: () => api.get<Dl>("/nhan-su") });
  const { ky } = useKy(), la = useQuery({ queryKey: ["nguoi-la", ky], queryFn: () => api.get<{ rows: { id: string; so_ca: number }[]; cho_loai: string[] }>(`/viec-cho/nguoi?ky=${ky}`), enabled: !!viec && !!ky });
  const d = q.data, rows = (d?.rows ?? []).filter((x) => viec !== "loai_nguoi" || !!la.data?.cho_loai.includes(x.id)), dem = (l: string) => rows.filter((x) => x.lech.includes(l)).length, ds = rows.filter((x) => chon.has(x.id));
  const lamMoi = () => { setSua(null); setChon(new Set()); qc.invalidateQueries({ queryKey: ["nhan-su"] }); qc.invalidateQueries({ queryKey: ["nguoi-la"] }); qc.invalidateQueries({ queryKey: ["viec-cho"] }); };
  const capNhat = async () => {
    if (ban) return;
    setBan(true);
    try { const k = await api.post<{ so_nguoi: number; them: number; doi: number; mat: number }>("/nhan-su/dong-bo"); toast(k.them || k.doi || k.mat ? `${so(k.so_nguoi)} người bên Linh kiện: thêm ${so(k.them)}, đổi ${so(k.doi)}${k.mat ? `, ${so(k.mat)} không còn` : ""}` : `${so(k.so_nguoi)} người bên Linh kiện, không có gì thay đổi`); }
    catch (e) { toast(loiVN(e)); }
    finally { setBan(false); lamMoi(); }
  };
  useThanhTren({ tieuDe: ten ?? "KTV / CTV / Trạm" }, [ten]);
  const cot: CotBang<Ns>[] = [
    { k: "id", l: "ID (user DVBH)", t: "text", m: "title" },
    { k: "ten", l: "Tên", t: "text", m: "sub" },
    { k: "loai", l: "Loại", t: "set", m: "badge", v: (r) => r.loai ?? "" },
    { k: "lech", l: "Cần xem", t: "set", v: (r) => r.lech, r: (r) => (r.lech.length ? <span className="badge b-warn" title={r.lech.join(" · ")}>{r.lech[0]}{r.lech.length > 1 ? ` +${r.lech.length - 1}` : ""}</span> : "—") },
    { k: "lk_vai_tro", l: "Bên Linh kiện", t: "set", m: "meta", v: (r) => (r.lk_vai_tro ? VAI[r.lk_vai_tro] ?? r.lk_vai_tro : "Không có"), r: (r) => (r.lk_vai_tro ? `${VAI[r.lk_vai_tro] ?? r.lk_vai_tro}${r.lk_dang_lam ? "" : " · ngừng"}` : "—") },
    { k: "so_ca", l: "Ca 2 kỳ gần nhất", t: "num", al: "r", r: (r) => (r.so_ca ? so(r.so_ca) : "—") },
    { k: "mien", l: "Miền", t: "set", v: (r) => r.mien ?? "" },
    { k: "tinh", l: "Tỉnh", t: "set", v: (r) => r.tinh ?? "" },
    { k: "tinh_trang", l: "Tình trạng", t: "set", m: "meta", v: (r) => r.tinh_trang ?? "" },
    { k: "truong_nhom", l: "Trưởng nhóm", t: "set", v: (r) => r.truong_nhom ?? "" },
    { k: "ma_nv", l: "Mã nhân viên", t: "text" },
    { k: "ma_ns", l: "Mã NS", t: "text" },
    { k: "ma_hd", l: "Mã hợp đồng", t: "text" },
    { k: "email", l: "Email", t: "text" },
    { k: "lk_email", l: "Email bên Linh kiện", t: "text" },
    { k: "huyen_nha", l: "Huyện nhà", t: "text" },
    { k: "xa_nha", l: "Xã nhà", t: "text" },
    { k: "dia_chi_nha", l: "Địa chỉ nhà (đo km)", t: "text", r: (r) => <span className="o-gon" title={r.dia_chi_nha ?? ""}>{r.dia_chi_nha ?? ""}</span> },
    { k: "thue_suat", l: "Thuế suất (Trạm)", t: "num", al: "r", r: (r) => (r.thue_suat == null ? "" : `${Math.round(r.thue_suat * 1000) / 10}%`) },
    { k: "ngay_bat_dau", l: "Bắt đầu hợp tác", t: "date", r: (r) => ngayDu(r.ngay_bat_dau) },
    { k: "ngay_nghi", l: "Ngày nghỉ", t: "date", r: (r) => ngayDu(r.ngay_nghi) },
  ];
  return (
    <div className="gd-p">
      {viec === "nguoi_la" && <div className="card" style={{ marginBottom: 10 }}>
        <b>{la.data?.rows.length ? `${la.data.rows.length} người có ca trong kỳ nhưng chưa có trong danh sách` : "Không còn ai thiếu trong danh sách"}</b>
        {!!la.data?.rows.length && <><p className="ghichu" style={{ margin: "4px 0 8px" }}>Ca của họ không vào lương. Bấm <b>Cập nhật từ Linh kiện</b> ở thanh dưới; nếu vẫn thiếu thì thêm người với đúng ID dưới đây.</p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>{la.data.rows.map((x) => <span key={x.id} className="badge b-warn">{x.id} · {so(x.so_ca)} ca</span>)}</div></>}
      </div>}
      <div className="g5" style={{ marginBottom: 10 }}>
        <Kpi l="Người trong danh sách" v={so(rows.length)} s={d?.lan_cuoi?.ket_qua === "ok" ? `Linh kiện ${gioDu(d.lan_cuoi.luc)}` : "chưa cập nhật từ Linh kiện"} />
        <Kpi l="Chờ xác nhận loại" v={so(dem("Chờ xác nhận loại"))} s="người mới có ca, loại do máy điền" cls={dem("Chờ xác nhận loại") ? "cam" : "ok"} />
        <Kpi l="Loại khác Linh kiện" v={so(dem("Loại khác Linh kiện"))} s="đang tính theo loại bên này" cls={dem("Loại khác Linh kiện") ? "cam" : "ok"} />
        <Kpi l="Email khác Linh kiện" v={so(dem("Email khác Linh kiện"))} s="mail lương gửi theo email bên này" cls={dem("Email khác Linh kiện") ? "cam" : "ok"} />
      </div>
      <p className="ghichu" style={{ margin: "0 2px 8px" }}>Loại quyết định cách tính thuế: Trạm tính VAT, CTV trừ thuế TNCN. Cập nhật từ Linh kiện không tự đổi loại hay email đang dùng, chỉ báo chỗ khác ở cột "Cần xem".</p>
      <BangDemo id="nhan-su" cot={cot} dong={q.data?.rows ?? []} tieuDe="Nhân sự" khoa={(r) => r.id} soDongTrang={[20, 50, 100, 500]} bam={nhap ? (r) => setSua([r]) : undefined} chon={nhap ? chon : undefined} onChon={nhap ? setChon : undefined} tenFile="nhan-su"
        anMacDinh={["ma_ns", "ma_hd", "email", "lk_email", "huyen_nha", "xa_nha", "ngay_bat_dau", "ngay_nghi"]}
        trong={q.isLoading ? "Đang tải…" : "Chưa có ai — bấm Cập nhật từ Linh kiện"} />
      {nhap && (ds.length ? <ThanhViec buoc={`Đã chọn ${so(ds.length)} người`} buocXanh vaiTro={<VaiTroToi />} moTa="Đặt loại cho mọi người đã chọn" chinh={{ label: "Đặt loại…", onClick: () => setSua(ds) }} phu={[{ label: "Bỏ chọn", onClick: () => setChon(new Set()) }]} />
        : <ThanhViec buoc="Danh sách nhân sự" vaiTro={<VaiTroToi />} moTa={d && !d.co_khoa ? "Chưa có khoá đọc app Linh kiện" : "Bấm 1 người để sửa, tick nhiều người để đặt loại"}
          chinh={{ label: ban ? "Đang cập nhật…" : "Cập nhật từ Linh kiện", onClick: capNhat, tat: ban || !d?.co_khoa }} phu={[{ label: "+ Thêm người", onClick: () => setSua("moi") }]} />)}
      {sua && <TamSua ds={sua === "moi" ? null : sua} loai={d?.loai ?? []} onClose={() => setSua(null)} onXong={lamMoi} />}
    </div>
  );
}

/** Sua 1 nguoi / dat loai nhieu nguoi / them nguoi (ds = null) */
function TamSua({ ds, loai, onClose, onXong }: { ds: Ns[] | null; loai: string[]; onClose: () => void; onXong: () => void }) {
  const toast = useToast(), x = ds?.length === 1 ? ds[0] : null, nhieu = (ds?.length ?? 0) > 1;
  const [f, setF] = useState({ id: "", ten: x?.ten ?? "", loai: x?.loai ?? "", email: x?.email ?? "", tinh: x?.tinh ?? "" }), [lyDo, setLyDo] = useState(""), [ban, setBan] = useState(false);
  const o = (k: keyof typeof f) => ({ value: f[k], onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }) });
  const ok = async () => {
    if (ban) return;
    if (!f.loai) return toast("Chọn loại");
    if (!lyDo.trim()) return toast("Cần nhập lý do");
    setBan(true);
    try {
      const k = await api.post<{ so_nguoi: number; doi_loai: number; ca_cap_nhat: number }>("/nhan-su/sua", { them: !ds, ly_do: lyDo, dong: nhieu ? ds!.map((z) => ({ id: z.id, loai: f.loai })) : [{ ...f, id: ds ? x!.id : f.id }] });
      toast(k.ca_cap_nhat ? `Đã lưu ${so(k.so_nguoi)} người, cập nhật ${so(k.ca_cap_nhat)} ca của kỳ chưa khoá. Kỳ đang tự chạy sẽ được tính lại sau khoảng 1 phút` : `Đã lưu ${so(k.so_nguoi)} người`); onXong();
    } catch (e) { toast(loiVN(e)); } finally { setBan(false); }
  };
  return (
    <TamTruot tieuDe={!ds ? "Thêm người" : nhieu ? `Đặt loại · ${so(ds.length)} người` : x!.id} onClose={onClose} nutOk={ban ? "Đang lưu…" : x?.cho_xac_nhan ? "Xác nhận và lưu" : "Lưu"} onOk={ok} rong={560}>
      {x && (x.lech.length > 0 || x.lk_vai_tro) && <div className="card" style={{ marginBottom: 12, fontSize: 13.5 }}>
        {x.lech.length > 0 && <p className="so-duong" style={{ margin: "0 0 4px" }}><b>{x.lech.join(" · ")}</b></p>}
        <span className="ghichu">App Linh kiện ghi: {x.lk_vai_tro ? <><b>{VAI[x.lk_vai_tro] ?? x.lk_vai_tro}</b> · {x.lk_email ?? "không có email"} · {x.lk_dang_lam ? "đang làm" : "ngừng hoạt động"}</> : "không có người này"}</span>
        {x.lk_email && x.lk_email.toLowerCase() !== (f.email ?? "").toLowerCase() && <> <button className="lnk" onClick={() => setF({ ...f, email: x.lk_email! })}>Dùng email này</button></>}</div>}
      {nhieu && <div style={{ maxHeight: 200, overflow: "auto", fontSize: 13, marginBottom: 10 }}>{ds!.map((z) => <div key={z.id}><b>{z.id}</b> <span className="ghichu">{z.ten ?? ""} · đang là {z.loai ?? "chưa có loại"}{z.lk_vai_tro ? ` · Linh kiện: ${VAI[z.lk_vai_tro] ?? z.lk_vai_tro}` : ""}</span></div>)}</div>}
      <div className="form-luoi">
        {!ds && <label>Mã (trong ngoặc ở DVBH)<input {...o("id")} placeholder="vd ten.mb1" /></label>}
        <label>Loại<select {...o("loai")}><option value="">— chọn —</option>{loai.map((l) => <option key={l} value={l}>{l}</option>)}</select></label>
        {!nhieu && <><label>Tên<input {...o("ten")} /></label><label>Email nhận lương<input type="email" {...o("email")} /></label><label>Tỉnh<input {...o("tinh")} /></label></>}
        <label style={{ gridColumn: "1 / -1" }}>Lý do (bắt buộc)<input value={lyDo} onChange={(e) => setLyDo(e.target.value)} /></label>
      </div>
      <p className="ghichu">Đổi loại thì ca của các kỳ chưa khoá được cập nhật theo; kỳ đã khoá giữ nguyên. Kỳ đang tự chạy sẽ được tính lại sau khoảng 1 phút.</p>
    </TamTruot>
  );
}
