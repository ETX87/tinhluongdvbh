import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiLoi, loiVN } from "../api/client";
import { BangDemo } from "../gd/Bang";
import { Kpi } from "../gd/Khoi";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { VaiTroToi, useQuyen } from "../lib/quyen";
import { gioDu, kyNhan, ngayDu, tien, useKy } from "../lib/ky";

interface Sp { ma: string | null; ten: string; sl: number; duoi: string | null }
interface Don { id_lada: string; ma_ca: string | null; tai_khoan: string; ktv: string; tinh: string; ngay_hen: string; ngay_chot: string | null; nguon_lead: string; loai_lead: string | null; san_pham: Sp[]; tong: number; con: number; them_luc: string; doi_luc: string | null; tong_dvbh: number | null; kiem: string }
interface Lan { id: number; bat_dau: string; xong_luc: string | null; boi: string; trang_thai: string; so_don: number | null; them: number | null; doi: number | null; mat: number | null; chi_tiet: string | null }
interface Dl { rows: Don[]; lan_keo: Lan[]; khoa: boolean; co_khoa_lada: boolean; co_chinh_sach: boolean }
interface Kq { trang_thai: "ok" | "cho_xac_nhan"; so_don: number; them: number; doi: number; mat: number; cu?: number }
const KIEM: Record<string, [string, string, string]> = {
  khop: ["Khớp DVBH", "b-ok", "Tổng tiền đơn bằng tổng tiền ca trong app"],
  lech: ["Lệch tiền", "b-err", "Tổng tiền đơn khác tổng tiền ca trong app"],
  khong_ma: ["Không có mã ca", "b-warn", "Ghi chú đơn Lada không có mã SC — không so được với DVBH"],
  khong_thay: ["Không thấy ca", "b-warn", "Có mã SC nhưng app không có ca này ở kỳ đang xem và 2 kỳ liền kề"],
  chua_co: ["Chưa có ca của kỳ", "", "App chưa kéo ca DVBH của kỳ này"],
  mat: ["Không còn trên Lada", "b-err", "Lần kéo cuối không còn đơn này (huỷ, đổi trạng thái, đổi ngày hẹn) — không tính"],
};
const TT: Record<string, [string, string]> = { ok: ["Xong", "b-ok"], loi: ["Lỗi", "b-err"], dang_chay: ["Đang kéo", "b-warn"], cho_xac_nhan: ["Chờ xác nhận", "b-warn"] };
const so = (n: number) => n.toLocaleString("vi-VN");
/** chi_tiet cua lan keo: "MA_LOI" hoac "MA_LOI: noi dung" -> cau tieng Viet */
const loiLan = (s: string | null) => { const m = (s ?? "").match(/^([A-Z0-9_]+)(?:: (.*))?$/); return m ? loiVN(new ApiLoi(0, m[1], m[2] ? { chi_tiet: m[2] } : undefined)) : s ?? ""; };

/** Q3 doanh thu, tab Don: don Lada cua ky + so voi ca DVBH (backend routes/q3Don.ts, BRD thiet-ke/tinh-q3-tu-lada.html buoc 2). */
export default function Q3DoanhThu() {
  const { ky } = useKy();
  const { nhap } = useQuyen();
  const qc = useQueryClient();
  const toast = useToast();
  const [ban, setBan] = useState(false), [xem, setXem] = useState<Don | null>(null), [tam, setTam] = useState<null | "lich_su" | "giam">(null);
  const q = useQuery({ queryKey: ["q3-don", ky], queryFn: () => api.get<Dl>(`/q3-don?ky=${ky}`), enabled: !!ky });
  const d = q.data, rows = d?.rows ?? [], cuoi = d?.lan_keo[0], xongCuoi = d?.lan_keo.find((x) => x.trang_thai === "ok");
  useThanhTren({ tieuDe: "Q3 doanh thu", phu: ky ? `${kyNhan(ky)}${d?.khoa ? " · đã khoá" : ""}` : undefined }, [ky, d?.khoa]);
  const k = useMemo(() => {
    const con = rows.filter((r) => r.con), dem = (x: string) => con.filter((r) => r.kiem === x).length, khop = dem("khop"), lech = dem("lech");
    return { con: con.length, tong: con.reduce((s, r) => s + r.tong, 0), khop, lech, khongMa: dem("khong_ma"), khongThay: dem("khong_thay"), chuaCo: dem("chua_co"), mat: rows.length - con.length, nguoi: new Set(con.map((r) => r.tai_khoan)).size };
  }, [rows]);
  const keo = async (lyDo?: string) => {
    if (!ky) return;
    setBan(true);
    try {
      const r = await api.post<Kq>("/q3-don/keo", lyDo ? { ky, cho_giam: true, ly_do: lyDo } : { ky });
      if (r.trang_thai === "ok") { setTam(null); toast(r.them || r.doi || r.mat ? `Đã kéo ${so(r.so_don)} đơn: thêm ${so(r.them)}, đổi ${so(r.doi)}, mất ${so(r.mat)}` : `Đã kéo ${so(r.so_don)} đơn, không có gì thay đổi`); }
    } catch (e) { toast(loiVN(e)); }
    finally { setBan(false); qc.invalidateQueries({ queryKey: ["q3-don", ky] }); }
  };
  const choXn = cuoi?.trang_thai === "cho_xac_nhan", chan = !d ? "Đang tải…" : d.khoa ? "Kỳ đã khoá — đơn giữ nguyên, không kéo nữa" : !d.co_khoa_lada ? "Chưa có khoá đọc Lada cho app này — báo Quản trị" : !d.co_chinh_sach ? "Kỳ này chưa có chính sách Q3 — tạo ở Tham số › Chính sách Q3" : null;
  return (
    <div className="gd-p">
      <div className="g5" style={{ marginBottom: 10 }}>
        <Kpi l="Đơn trong kỳ" v={so(k.con)} s={`${so(k.nguoi)} tài khoản · ${tien(k.tong)} đ`} />
        <Kpi l="Khớp tiền với DVBH" v={k.khop + k.lech ? `${(Math.floor((k.khop / (k.khop + k.lech)) * 1000) / 10).toLocaleString("vi-VN")}%` : "—"} s={k.khop + k.lech ? `${so(k.khop)} khớp · ${so(k.lech)} lệch` : "chưa có ca để so"} cls={k.lech ? "cam" : k.khop ? "ok" : ""} />
        <Kpi l="Không so được" v={so(k.khongMa + k.khongThay + k.chuaCo)} s={k.chuaCo ? `${so(k.khongMa)} không mã · ${so(k.chuaCo)} chưa có ca của kỳ` : `${so(k.khongMa)} không mã ca · ${so(k.khongThay)} không thấy ca`} cls={k.khongMa + k.khongThay ? "cam" : ""} />
        <Kpi l="Lần kéo đủ gần nhất" v={xongCuoi ? gioDu(xongCuoi.xong_luc).replace(/\/\d{4}/, "") : "Chưa kéo"} s={xongCuoi ? `${xongCuoi.boi} · ${k.mat ? `${so(k.mat)} đơn không còn trên Lada` : "không mất đơn nào"}` : "máy kéo 06:15 mỗi ngày"} onClick={() => setTam("lich_su")} />
      </div>
      {cuoi?.trang_thai === "loi" && <p className="so-duong" style={{ margin: "0 2px 8px" }}><b>Lần kéo {gioDu(cuoi.bat_dau)} bị lỗi:</b> {loiLan(cuoi.chi_tiet)} Bảng dưới vẫn là số của lần kéo đủ trước đó.</p>}
      {choXn && <p className="so-duong" style={{ margin: "0 2px 8px" }}><b>Số đơn giảm bất thường nên chưa ghi.</b> {cuoi!.chi_tiet}. Kiểm Lada rồi kéo lại, hoặc xác nhận để ghi.</p>}
      <p className="ghichu" style={{ margin: "0 2px 8px" }}>Đơn Lada trạng thái Thành công, ngày hẹn trong kỳ, tại 4 tỉnh áp Q3 và đúng nguồn đơn của chính sách. Bấm 1 dòng để xem sản phẩm.</p>
      <BangDemo<Don> id="q3-don" dong={rows} tieuDe="Đơn Q3" khoa={(r) => r.id_lada} bam={(r) => setXem(r)} soDongTrang={[50, 100, 200]} tenFile={`q3-don-${ky ?? ""}`}
        cot={[
          { k: "id_lada", l: "ID Lada", t: "text", m: "title" },
          { k: "ma_ca", l: "Mã ca", t: "text", v: (r) => r.ma_ca ?? "", r: (r) => r.ma_ca ?? "—" },
          { k: "tai_khoan", l: "Tài khoản", t: "set", m: "sub" },
          { k: "ktv", l: "Tên trên Lada", t: "text", r: (r) => <span className="o-gon" title={r.ktv}>{r.ktv}</span> },
          { k: "tinh", l: "Tỉnh", t: "set", m: "meta" },
          { k: "ngay_hen", l: "Ngày hẹn", t: "date", m: "meta", r: (r) => ngayDu(r.ngay_hen) },
          { k: "ngay_chot", l: "Ngày chốt", t: "date", v: (r) => r.ngay_chot ?? "", r: (r) => ngayDu(r.ngay_chot) },
          { k: "tong", l: "Tổng tiền", t: "num", al: "r", m: "amt", r: (r) => <b>{tien(r.tong)}</b> },
          { k: "tong_dvbh", l: "Tiền ca DVBH", t: "num", al: "r", v: (r) => r.tong_dvbh ?? "", r: (r) => (r.tong_dvbh == null ? "—" : tien(r.tong_dvbh)) },
          { k: "kiem", l: "So với DVBH", t: "set", m: "badge", v: (r) => KIEM[r.kiem][0], r: (r) => <span className={`badge ${KIEM[r.kiem][1]}`} title={KIEM[r.kiem][2]}>{KIEM[r.kiem][0]}</span> },
          { k: "so_sp", l: "Số sản phẩm", t: "num", al: "r", v: (r) => r.san_pham.length },
          { k: "sp", l: "Sản phẩm", t: "text", v: (r) => r.san_pham.map((x) => `${x.ma ?? ""} ${x.ten} x${x.sl}`).join("; "), r: (r) => <span className="o-gon">{r.san_pham.map((x) => x.ten).join("; ")}</span> },
          { k: "nguon_lead", l: "Nguồn đơn", t: "set" },
          { k: "loai_lead", l: "Loại lead", t: "set", v: (r) => r.loai_lead ?? "" },
        ]}
        trong={q.isLoading ? "Đang tải…" : chan ?? "Chưa có đơn — bấm Kéo từ Lada"} />
      {nhap && <ThanhViec buoc="Đơn Q3" vaiTro={<VaiTroToi />} moTa={ban ? "Đang kéo từ Lada, thường dưới 1 phút" : chan ?? "Máy tự kéo 06:15 mỗi ngày; bấm khi cần số mới ngay"}
        chinh={choXn && !chan ? { label: "Ghi dù số đơn giảm…", onClick: () => setTam("giam"), tat: ban } : { label: ban ? "Đang kéo…" : rows.length ? "Kéo lại từ Lada" : "Kéo từ Lada", onClick: () => keo(), tat: ban || !!chan }}
        phu={[...(choXn && !chan && !ban ? [{ label: "Kéo lại từ Lada", onClick: () => keo() }] : []), { label: "Lịch sử kéo", onClick: () => setTam("lich_su") }]} />}
      {xem && <TamDon x={xem} onClose={() => setXem(null)} />}
      {tam === "giam" && <TamGiam ban={ban} chiTiet={cuoi?.chi_tiet ?? ""} onClose={() => setTam(null)} onOk={keo} />}
      {tam === "lich_su" && <TamTruot tieuDe={`Lịch sử kéo · ${ky ? kyNhan(ky) : ""}`} onClose={() => setTam(null)} rong={560}>
        {d?.lan_keo.length ? d.lan_keo.map((x) => <div key={x.id} style={{ padding: "8px 0", borderBottom: "1px solid #f0f0f3", fontSize: 13.5 }}>
          <b>{gioDu(x.bat_dau)}</b> · {x.boi} <span className={`badge ${TT[x.trang_thai][1]}`}>{TT[x.trang_thai][0]}</span>
          <div className="ghichu">{x.so_don != null && `${so(x.so_don)} đơn · thêm ${so(x.them ?? 0)} · đổi ${so(x.doi ?? 0)} · mất ${so(x.mat ?? 0)}`}{x.chi_tiet && <span> {loiLan(x.chi_tiet)}</span>}</div></div>) : <p className="ghichu">Kỳ này chưa kéo lần nào.</p>}
      </TamTruot>}
    </div>
  );
}

function TamDon({ x, onClose }: { x: Don; onClose: () => void }) {
  const [n, , y] = KIEM[x.kiem];
  const dong: [string, string][] = [["Mã ca", x.ma_ca ?? "không có"], ["Tài khoản", x.tai_khoan], ["Tên trên Lada", x.ktv], ["Tỉnh", x.tinh], ["Ngày hẹn", ngayDu(x.ngay_hen)], ["Ngày chốt", ngayDu(x.ngay_chot)], ["Nguồn đơn", x.nguon_lead], ["Tổng tiền đơn", `${tien(x.tong)} đ`], ["Tiền ca DVBH", x.tong_dvbh == null ? "—" : `${tien(x.tong_dvbh)} đ`], ["So với DVBH", n]];
  return (
    <TamTruot tieuDe={`Đơn ${x.id_lada}`} onClose={onClose} rong={560}>
      {dong.map(([a, b]) => <div key={a} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "6px 0", borderBottom: "1px solid #f0f0f3", fontSize: 13.5 }}><span className="ghichu">{a}</span><b style={{ textAlign: "right", minWidth: 0, overflowWrap: "anywhere" }}>{b}</b></div>)}
      <p className="ghichu">{y}.</p>
      <h4 style={{ margin: "14px 0 6px", fontSize: 14 }}>Sản phẩm ({x.san_pham.length})</h4>
      {x.san_pham.map((s, i) => <div key={i} style={{ padding: "6px 0", borderBottom: "1px solid #f0f0f3", fontSize: 13.5 }}><b>{s.ma ?? "Không đọc được mã"}</b> × {s.sl}<div>{s.ten}{s.duoi && <span className="ghichu"> · {s.duoi}</span>}</div></div>)}
      {!x.san_pham.length && <p className="ghichu">Đơn không ghi sản phẩm.</p>}
    </TamTruot>
  );
}

function TamGiam({ ban, chiTiet, onClose, onOk }: { ban: boolean; chiTiet: string; onClose: () => void; onOk: (lyDo: string) => void }) {
  const toast = useToast();
  const [l, setL] = useState("");
  return (
    <TamTruot tieuDe="Ghi dù số đơn giảm" onClose={onClose} nutOk={ban ? "Đang kéo…" : "Kéo lại và ghi"} onOk={() => { if (ban) return; if (!l.trim()) return toast("Cần nhập lý do"); onOk(l.trim()); }}>
      <p className="ghichu">{chiTiet}. Đơn không còn trên Lada sẽ chuyển thành "Không còn trên Lada" và không tính Q3.</p>
      <div className="form-luoi"><label style={{ gridColumn: "1 / -1" }}>Lý do (bắt buộc)<input value={l} onChange={(e) => setL(e.target.value)} placeholder="vd Lada đã huỷ loạt đơn trùng" /></label></div>
    </TamTruot>
  );
}
