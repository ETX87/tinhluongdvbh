import { useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiLoi, loiVN } from "../api/client";
import { BangDemo } from "../gd/Bang";
import { Kpi } from "../gd/Khoi";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { VaiTroToi, useQuyen } from "../lib/quyen";
import { gioDu, kyNhan, ngayDu, tien, useKy } from "../lib/ky";
import { TabDuyet, useDuyetQ3 } from "../components/DuyetQ3";
import { TamCo, TEN_CO, coXuLyDuoc, trangThaiCo, type Co } from "../components/CoQ3";
import { CHE_DO, LOAI_Q3, TamNguoiQ3, TamTongQ3, trangThaiQ3, type NguoiQ3, type TienLoai } from "../components/NguoiQ3";

interface Sp { ma: string | null; ten: string; sl: number; duoi: string | null }
interface Don { id_lada: string; ma_ca: string | null; tai_khoan: string; ktv: string; tinh: string; ngay_hen: string; ngay_chot: string | null; nguon_lead: string; loai_lead: string | null; san_pham: Sp[]; tong: number; con: number; them_luc: string; doi_luc: string | null; tong_dvbh: number | null; kiem: string; tinh_cho: string; tach: TienLoai | null; thieu_gia: string[]; tong_lada: number; bo: boolean }
interface Lan { id: number; bat_dau: string; xong_luc: string | null; boi: string; trang_thai: string; so_don: number | null; them: number | null; doi: number | null; mat: number | null; chi_tiet: string | null }
interface Dl { rows: Don[]; nguoi: NguoiQ3[]; co: Co[]; ky_chinh_sach: string | null; ky_gia: string | null; lan_keo: Lan[]; khoa: boolean; co_khoa_lada: boolean; co_chinh_sach: boolean }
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

/** Q3 doanh thu: tab Nguoi (Q3 tam tung nguoi) + tab Don (don Lada, so voi ca DVBH) + tab Co (canh bao) + tab Duyet. Backend routes/q3Don.ts, lib/tinhQ3.ts, lib/coQ3.ts; BRD thiet-ke/tinh-q3-tu-lada.html buoc 2-4. */
export default function Q3DoanhThu() {
  const { ky } = useKy();
  const { nhap } = useQuyen();
  const qc = useQueryClient();
  const toast = useToast();
  const [sp, setSp] = useSearchParams(), tab = ["don", "co", "duyet"].includes(sp.get("tab") ?? "") ? sp.get("tab")! : "nguoi", locNguoi = sp.get("nguoi");
  const datSp = (t: string, ng?: string) => { const n = new URLSearchParams(sp); n.set("tab", t); if (ng) n.set("nguoi", ng); else n.delete("nguoi"); setSp(n, { replace: true }); };
  const [xemNg, setXemNg] = useState<NguoiQ3 | null>(null), [mocNg, setMocNg] = useState<string | undefined>(), [xemTong, setXemTong] = useState(false);
  /** o so bam duoc: mo dung buoc giai thich cua so do */
  const oSo = (r: NguoiQ3, k: string, nd: ReactNode) => <button className="so-bam" title="Bấm để xem phép tính" onClick={(e) => { e.stopPropagation(); setMocNg(k); setXemNg(r); }}>{nd}</button>;
  const [chonCo, setChonCo] = useState<Set<string | number>>(new Set()), [xemCo, setXemCo] = useState<Co[] | null>(null);
  const [ban, setBan] = useState(false), [xem, setXem] = useState<Don | null>(null), [tam, setTam] = useState<null | "lich_su" | "giam">(null);
  const q = useQuery({ queryKey: ["q3-don", ky], queryFn: () => api.get<Dl>(`/q3-don?ky=${ky}`), enabled: !!ky });
  const d = q.data, rows = d?.rows ?? [], ng = d?.nguoi ?? [], co = d?.co ?? [], cuoi = d?.lan_keo[0], xongCuoi = d?.lan_keo.find((x) => x.trang_thai === "ok");
  const dy = useDuyetQ3(ky).data, soCho = dy?.rows.filter((x) => x.trang_thai === "cho_duyet").length ?? 0;
  useThanhTren({ tieuDe: "Q3 doanh thu", phu: ky ? `${kyNhan(ky)}${d?.khoa ? " · đã khoá" : ""}` : undefined, tab, onTab: (t) => datSp(t),
    tabs: [{ k: "nguoi", l: "Người", c: so(ng.length) }, { k: "don", l: "Đơn", c: so(rows.filter((x) => x.con).length) }, { k: "co", l: "Cờ", c: so(co.filter((x) => x.chan && !x.xu_ly).length), red: co.some((x) => x.chan && !x.xu_ly) }, { k: "duyet", l: "Duyệt", c: soCho ? so(soCho) : "", red: soCho > 0 }] }, [ky, d, tab, soCho, sp.toString()]);
  const n = useMemo(() => ({ dat: ng.filter((x) => x.q3 > 0).length, tong: ng.reduce((s, x) => s + x.q3, 0), sat: ng.filter((x) => trangThaiQ3(x)[0] === "Dưới ngưỡng").length, thieuGia: rows.filter((x) => x.thieu_gia.length).length }), [ng, rows]);
  const rowsHien = useMemo(() => (locNguoi ? rows.filter((x) => x.tinh_cho === locNguoi && x.tach) : rows), [rows, locNguoi]);
  const cm = useMemo(() => {
    const mo = co.filter((x) => !x.xu_ly), nguoi = new Map<string, number>();
    for (const x of mo) if (x.chan) for (const u of x.nguoi) nguoi.set(u, (nguoi.get(u) ?? 0) + 1);
    return { chan: mo.filter((x) => x.chan).length, khong: mo.filter((x) => !x.chan).length, xong: co.length - mo.length, nguoi };
  }, [co]);
  const khoaCo = (x: Co) => `${x.loai}|${x.khoa}`, coChon = co.filter((x) => chonCo.has(khoaCo(x)) && !x.xu_ly && coXuLyDuoc(x)), cungLoai = coChon.length > 0 && coChon.every((x) => x.loai === coChon[0].loai) && (coChon.length === 1 || coChon[0].loai !== "thieu_gia");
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
    finally { setBan(false); qc.invalidateQueries({ queryKey: ["q3-don", ky] }); qc.invalidateQueries({ queryKey: ["q3-duyet"] }); }
  };
  const choXn = cuoi?.trang_thai === "cho_xac_nhan", chan = !d ? "Đang tải…" : d.khoa ? "Kỳ đã khoá — đơn giữ nguyên, không kéo nữa" : !d.co_khoa_lada ? "Chưa có khoá đọc Lada cho app này — báo Quản trị" : !d.co_chinh_sach ? "Kỳ này chưa có chính sách Q3 — tạo ở Tham số › Chính sách Q3" : null;
  return (
    <div className="gd-p">
      {tab === "duyet" && ky ? <TabDuyet ky={ky} coDon={rows.some((x) => x.con)} onTab={datSp} /> : <>
      {tab === "nguoi" ? <div className="g5" style={{ marginBottom: 10 }}>
        <Kpi l="Q3 tạm tính" v={tien(n.tong)} s={`${so(n.dat)} người đạt · bấm xem cách tính`} cls={n.dat ? "ok" : ""} onClick={() => setXemTong(true)} />
        <Kpi l="Dưới ngưỡng" v={so(n.sat)} s="bấm từng người xem còn thiếu bao nhiêu" />
        <Kpi l="Đơn thiếu giá" v={so(n.thieuGia)} s="mã màng / Korihome chưa có trong bảng giá" cls={n.thieuGia ? "cam" : ""} onClick={() => datSp("don")} />
        <Kpi l="Đang dùng" v={d?.ky_chinh_sach ? `Chính sách ${d.ky_chinh_sach.slice(4)}/${d.ky_chinh_sach.slice(0, 4)}` : "Chưa có chính sách"} s={d?.ky_gia ? `Bảng giá Q3 ${d.ky_gia.slice(4)}/${d.ky_gia.slice(0, 4)}` : "Chưa có bảng giá Q3 — chưa tính được"} cls={d && (!d.ky_gia || !d.ky_chinh_sach) ? "cam" : ""} />
      </div> : tab === "co" ? <div className="g5" style={{ marginBottom: 10 }}>
        <Kpi l="Chặn duyệt" v={so(cm.chan)} s={cm.chan ? "phải xử lý trước khi gửi duyệt" : "không còn cờ chặn"} cls={cm.chan ? "red" : "ok"} />
        <Kpi l="Chờ xem" v={so(cm.khong)} s="không chặn duyệt" cls={cm.khong ? "cam" : ""} />
        <Kpi l="Đã xử lý" v={so(cm.xong)} s="bấm vào để xem lý do hoặc mở lại" />
        <Kpi l="Q3 tạm tính" v={tien(n.tong)} s={`${so(n.dat)} người đạt`} />
      </div> : <div className="g5" style={{ marginBottom: 10 }}>
        <Kpi l="Đơn trong kỳ" v={so(k.con)} s={`${so(k.nguoi)} tài khoản · ${tien(k.tong)} đ`} />
        <Kpi l="Khớp tiền với DVBH" v={k.khop + k.lech ? `${(Math.floor((k.khop / (k.khop + k.lech)) * 1000) / 10).toLocaleString("vi-VN")}%` : "—"} s={k.khop + k.lech ? `${so(k.khop)} khớp · ${so(k.lech)} lệch` : "chưa có ca để so"} cls={k.lech ? "cam" : k.khop ? "ok" : ""} />
        <Kpi l="Không so được" v={so(k.khongMa + k.khongThay + k.chuaCo)} s={k.chuaCo ? `${so(k.khongMa)} không mã · ${so(k.chuaCo)} chưa có ca của kỳ` : `${so(k.khongMa)} không mã ca · ${so(k.khongThay)} không thấy ca`} cls={k.khongMa + k.khongThay ? "cam" : ""} />
        <Kpi l="Lần kéo đủ gần nhất" v={xongCuoi ? gioDu(xongCuoi.xong_luc).replace(/\/\d{4}/, "") : "Chưa kéo"} s={xongCuoi ? `${xongCuoi.boi} · ${k.mat ? `${so(k.mat)} đơn không còn trên Lada` : "không mất đơn nào"}` : "máy kéo 06:15 mỗi ngày"} onClick={() => setTam("lich_su")} />
      </div>}
      {cuoi?.trang_thai === "loi" && <p className="so-duong" style={{ margin: "0 2px 8px" }}><b>Lần kéo {gioDu(cuoi.bat_dau)} bị lỗi:</b> {loiLan(cuoi.chi_tiet)} Bảng dưới vẫn là số của lần kéo đủ trước đó.</p>}
      {choXn && <p className="so-duong" style={{ margin: "0 2px 8px" }}><b>Số đơn giảm bất thường nên chưa ghi.</b> {cuoi!.chi_tiet}. Kiểm Lada rồi kéo lại, hoặc xác nhận để ghi.</p>}
      {tab === "nguoi" ? <><p className="ghichu" style={{ margin: "0 2px 8px" }}>Số tạm, tính lại ngay khi có đơn mới, đổi giá hoặc đổi chính sách. Chỉ vào bảng lương sau khi duyệt ở tab Duyệt. Bấm vào số nào cũng ra phép tính của số đó.</p>
      <BangDemo<NguoiQ3> id="q3-nguoi-tinh" dong={ng} tieuDe="Q3 theo người" khoa={(r) => r.tai_khoan} bam={(r) => { setMocNg(undefined); setXemNg(r); }} soDongTrang={[50, 100]} tenFile={`q3-nguoi-${ky ?? ""}`}
        cot={[
          { k: "tai_khoan", l: "Người", t: "text", m: "title", v: (r) => `${r.tai_khoan} ${r.ten ?? r.ktv ?? ""}`, r: (r) => <span className="o-gon" title={r.ten ?? r.ktv ?? ""}><b>{r.tai_khoan}</b> <span className="ghichu">{r.ten ?? r.ktv ?? ""}</span></span> },
          { k: "vung", l: "Vùng", t: "set", m: "meta", v: (r) => (r.vung === "bac" ? "Miền Bắc" : "Miền Nam") },
          { k: "dt", l: "Doanh thu", t: "num", al: "r", m: "meta", r: (r) => oSo(r, "2", tien(r.dt)) },
          { k: "q3", l: "Q3 tạm", t: "num", al: "r", m: "amt", r: (r) => oSo(r, "6", <b>{tien(r.q3)}</b>) },
          { k: "tt", l: "Trạng thái", t: "set", m: "badge", v: (r) => trangThaiQ3(r)[0], r: (r) => <span className={`badge ${trangThaiQ3(r)[1]}`}>{trangThaiQ3(r)[0]}</span> },
          { k: "co", l: "Cờ chặn", t: "num", al: "r", v: (r) => cm.nguoi.get(r.tai_khoan) ?? 0, r: (r) => (cm.nguoi.get(r.tai_khoan) ? <span className="badge b-err">{cm.nguoi.get(r.tai_khoan)}</span> : "—") },
          { k: "bac", l: "Bậc", t: "set", v: (r) => (r.giai_doan.length ? r.giai_doan.map((g) => (g.thu_viec ? "thử việc" : g.ho_tro ? "1 (hỗ trợ)" : g.bac || "—")).join(" · ") : "—"), r: (r) => (r.giai_doan.length ? oSo(r, "3", r.giai_doan.map((g) => (g.thu_viec ? "thử việc" : g.ho_tro ? "1 (hỗ trợ)" : g.bac || "—")).join(" · ")) : "—") },
          ...LOAI_Q3.map(([l, t]) => ({ k: `l_${l}`, l: t, t: "num" as const, al: "r" as const, v: (r: NguoiQ3) => r.loai[l], r: (r: NguoiQ3) => (r.loai[l] ? oSo(r, "2", tien(r.loai[l])) : "—") })),
          { k: "moc", l: "Thưởng mốc", t: "num", al: "r", v: (r) => r.moc?.tien ?? 0, r: (r) => (r.moc ? oSo(r, "5", tien(r.moc.tien)) : "—") },
          { k: "so_don", l: "Số đơn", t: "num", al: "r" },
          { k: "so_khong_ma", l: "Đơn không mã ca", t: "num", al: "r" },
          { k: "so_thieu_gia", l: "Đơn thiếu giá", t: "num", al: "r" },
          { k: "hang", l: "Hạng", t: "set" }, { k: "che_do", l: "Chế độ", t: "set", v: (r) => CHE_DO[r.che_do] ?? r.che_do },
        ]}
        chanCot={(rs) => ({ dt: tien(rs.reduce((s, x) => s + x.dt, 0)), moc: tien(rs.reduce((s, x) => s + (x.moc?.tien ?? 0), 0)), q3: tien(rs.reduce((s, x) => s + x.q3, 0)) })}
        trong={q.isLoading ? "Đang tải…" : chan ?? (!d?.ky_gia ? "Chưa có bảng giá Q3 cho kỳ này — tạo ở Tham số › Bảng giá Q3" : "Chưa có đơn — bấm Kéo từ Lada")} /></> : tab === "co" ? <>
      <p className="ghichu" style={{ margin: "0 2px 8px" }}>Máy tự bật cờ khi không chắc. Bấm 1 dòng để xử lý, hoặc tick nhiều cờ cùng loại để xử lý một lần.</p>
      <BangDemo<Co> id="q3-co" dong={co} tieuDe="Cờ cảnh báo" khoa={khoaCo} bam={(r) => setXemCo([r])} chon={nhap && !d?.khoa ? chonCo : undefined} onChon={nhap && !d?.khoa ? setChonCo : undefined} soDongTrang={[50, 100]} tenFile={`q3-co-${ky ?? ""}`}
        cot={[
          { k: "loai", l: "Cờ", t: "set", m: "title", v: (r) => TEN_CO[r.loai] ?? r.loai, r: (r) => <b>{TEN_CO[r.loai] ?? r.loai}</b> },
          { k: "tt", l: "Trạng thái", t: "set", m: "badge", v: (r) => trangThaiCo(r)[0], r: (r) => <span className={`badge ${trangThaiCo(r)[1]}`}>{trangThaiCo(r)[0]}</span> },
          { k: "khoa", l: "Đối tượng", t: "text", m: "sub", v: (r) => (r.khoa === "*" ? "Cả kỳ" : r.khoa), r: (r) => <span className="o-gon" title={r.khoa}>{r.khoa === "*" ? "Cả kỳ" : r.khoa}</span> },
          { k: "noi_dung", l: "Vướng gì", t: "text", m: "meta", r: (r) => <span className="o-gon" title={r.noi_dung}>{r.noi_dung}</span> },
          { k: "nguoi", l: "Người bị ảnh hưởng", t: "set", v: (r) => r.nguoi, r: (r) => <span className="o-gon" title={r.nguoi.join(", ")}>{r.nguoi.join(", ") || "—"}</span> },
          { k: "so_don", l: "Số đơn", t: "num", al: "r" },
          { k: "tien", l: "Tiền liên quan", t: "num", al: "r", m: "amt", r: (r) => tien(r.tien) },
          { k: "chan", l: "Chặn duyệt", t: "set", v: (r) => (r.chan ? "Có" : "Không") },
          { k: "ly_do", l: "Lý do xử lý", t: "text", v: (r) => r.xu_ly?.ly_do ?? "" }, { k: "boi", l: "Xử lý bởi", t: "set", v: (r) => r.xu_ly?.boi ?? "" }, { k: "luc", l: "Xử lý lúc", t: "date", v: (r) => r.xu_ly?.luc.slice(0, 10) ?? "", r: (r) => (r.xu_ly ? gioDu(r.xu_ly.luc) : "—") },
        ]}
        trong={q.isLoading ? "Đang tải…" : chan ?? (!d?.ky_gia ? "Chưa có bảng giá Q3 cho kỳ này — tạo ở Tham số › Bảng giá Q3" : rows.length ? "Không có cờ nào" : "Chưa có đơn — bấm Kéo từ Lada")} /></> : <>
      {locNguoi && <p style={{ margin: "0 2px 8px" }}><button className="btn sm" onClick={() => datSp("don")} title="Bỏ lọc theo người">Đơn tính cho: <b>{locNguoi}</b> ×</button></p>}
      <p className="ghichu" style={{ margin: "0 2px 8px" }}>Đơn Lada trạng thái Thành công, ngày hẹn trong kỳ, tại 4 tỉnh áp Q3 và đúng nguồn đơn của chính sách. Bấm 1 dòng để xem sản phẩm.</p>
      <BangDemo<Don> id="q3-don" dong={rowsHien} tieuDe="Đơn Q3" khoa={(r) => r.id_lada} bam={(r) => setXem(r)} soDongTrang={[50, 100, 200]} tenFile={`q3-don-${ky ?? ""}`}
        cot={[
          { k: "id_lada", l: "ID Lada", t: "text", m: "title" },
          { k: "ma_ca", l: "Mã ca", t: "text", v: (r) => r.ma_ca ?? "", r: (r) => r.ma_ca ?? "—" },
          { k: "tai_khoan", l: "Tài khoản", t: "set", m: "sub" },
          { k: "ktv", l: "Tên trên Lada", t: "text", r: (r) => <span className="o-gon" title={r.ktv}>{r.ktv}</span> },
          { k: "tinh", l: "Tỉnh", t: "set", m: "meta" },
          { k: "ngay_hen", l: "Ngày hẹn", t: "date", m: "meta", r: (r) => ngayDu(r.ngay_hen) },
          { k: "ngay_chot", l: "Ngày chốt", t: "date", v: (r) => r.ngay_chot ?? "", r: (r) => ngayDu(r.ngay_chot) },
          { k: "tong", l: "Tổng tiền", t: "num", al: "r", m: "amt", r: (r) => <b title={r.tong !== r.tong_lada ? `Lada ghi ${tien(r.tong_lada)} đ, đã chọn dùng tiền DVBH` : undefined}>{tien(r.tong)}{r.tong !== r.tong_lada ? " *" : ""}</b> },
          { k: "tong_dvbh", l: "Tiền ca DVBH", t: "num", al: "r", v: (r) => r.tong_dvbh ?? "", r: (r) => (r.tong_dvbh == null ? "—" : tien(r.tong_dvbh)) },
          { k: "kiem", l: "So với DVBH", t: "set", m: "badge", v: (r) => (r.bo ? "Đã bỏ, không tính" : KIEM[r.kiem][0]), r: (r) => (r.bo ? <span className="badge">Đã bỏ, không tính</span> : <span className={`badge ${KIEM[r.kiem][1]}`} title={KIEM[r.kiem][2]}>{KIEM[r.kiem][0]}</span>) },
          ...LOAI_Q3.map(([l, t]) => ({ k: `t_${l}`, l: t, t: "num" as const, al: "r" as const, v: (r: Don) => r.tach?.[l] ?? 0, r: (r: Don) => (r.tach?.[l] ? tien(r.tach[l]) : "—") })),
          { k: "thieu_gia", l: "Mã thiếu giá", t: "text", v: (r) => r.thieu_gia.join(", "), r: (r) => (r.thieu_gia.length ? <span className="badge b-warn">{r.thieu_gia.join(", ")}</span> : "—") },
          { k: "so_sp", l: "Số sản phẩm", t: "num", al: "r", v: (r) => r.san_pham.length },
          { k: "sp", l: "Sản phẩm", t: "text", v: (r) => r.san_pham.map((x) => `${x.ma ?? ""} ${x.ten} x${x.sl}`).join("; "), r: (r) => <span className="o-gon">{r.san_pham.map((x) => x.ten).join("; ")}</span> },
          { k: "nguon_lead", l: "Nguồn đơn", t: "set" },
          { k: "loai_lead", l: "Loại lead", t: "set", v: (r) => r.loai_lead ?? "" },
        ]}
        trong={q.isLoading ? "Đang tải…" : chan ?? "Chưa có đơn — bấm Kéo từ Lada"} /></>}
      {nhap && tab === "co" && coChon.length > 0 && <ThanhViec buoc={`Đã chọn ${so(coChon.length)} cờ`} buocXanh vaiTro={<VaiTroToi />} moTa={cungLoai ? TEN_CO[coChon[0].loai] : coChon.every((x) => x.loai === "thieu_gia") ? "Mỗi mã 1 giá — mở từng cờ để nhập" : "Chỉ xử lý chung được các cờ cùng loại"}
        chinh={{ label: "Xử lý…", onClick: () => setXemCo(coChon), tat: !cungLoai }} phu={[{ label: "Bỏ chọn", onClick: () => setChonCo(new Set()) }]} />}
      {nhap && !(tab === "co" && coChon.length > 0) && <ThanhViec buoc={tab === "nguoi" ? "Q3 tạm tính" : tab === "co" ? (cm.chan ? `Còn ${so(cm.chan)} cờ chặn` : "Hết cờ chặn") : "Đơn Q3"} vaiTro={<VaiTroToi />} moTa={ban ? "Đang kéo từ Lada, thường dưới 1 phút" : chan ?? "Máy tự kéo 06:15 mỗi ngày; bấm khi cần số mới ngay"}
        chinh={choXn && !chan ? { label: "Ghi dù số đơn giảm…", onClick: () => setTam("giam"), tat: ban } : { label: ban ? "Đang kéo…" : rows.length ? "Kéo lại từ Lada" : "Kéo từ Lada", onClick: () => keo(), tat: ban || !!chan }}
        phu={[...(choXn && !chan && !ban ? [{ label: "Kéo lại từ Lada", onClick: () => keo() }] : []), { label: "Lịch sử kéo", onClick: () => setTam("lich_su") }]} />}
      </>}
      {xemTong && ky && <TamTongQ3 ky={ky} onClose={() => setXemTong(false)} onNguoi={(u) => { const r = ng.find((x) => x.tai_khoan === u); if (r) { setXemTong(false); setMocNg(undefined); setXemNg(r); } }} />}
      {xemNg && ky && <TamNguoiQ3 key={xemNg.tai_khoan} ky={ky} moc={mocNg} x={xemNg} onClose={() => setXemNg(null)} onDon={() => { const t = xemNg.tai_khoan; setXemNg(null); datSp("don", t); }} />}
      {xemCo && ky && <TamCo ds={xemCo} dung={{ ky, kyCs: d?.ky_chinh_sach ?? null, kyGia: d?.ky_gia ?? null, sua: nhap && !d?.khoa, goiY: ng.filter((x) => !co.some((z) => z.loai === "tk_la" && z.khoa === x.tai_khoan)).map((x) => ({ id: x.tai_khoan, ten: x.ten ?? x.ktv })) }}
        onClose={() => setXemCo(null)} onXong={() => { setXemCo(null); setChonCo(new Set()); qc.invalidateQueries({ queryKey: ["q3-don"] }); qc.invalidateQueries({ queryKey: ["q3-duyet"] }); }} onDon={(u) => { setXemCo(null); datSp("don", u); }} />}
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
  const dong: [string, string][] = [["Mã ca", x.ma_ca ?? "không có"], ["Tài khoản", x.tai_khoan], ["Tên trên Lada", x.ktv], ["Tỉnh", x.tinh], ["Ngày hẹn", ngayDu(x.ngay_hen)], ["Ngày chốt", ngayDu(x.ngay_chot)], ["Nguồn đơn", x.nguon_lead], ["Tổng tiền đơn", `${tien(x.tong)} đ`], ["Tiền ca DVBH", x.tong_dvbh == null ? "—" : `${tien(x.tong_dvbh)} đ`], ["So với DVBH", n],
    ...(x.tach ? LOAI_Q3.filter(([l]) => x.tach![l]).map(([l, t]): [string, string] => [`Tách: ${t.toLowerCase()}`, `${tien(x.tach![l])} đ`]) : []), ...(x.thieu_gia.length ? [["Mã thiếu giá", x.thieu_gia.join(", ")] as [string, string]] : [])];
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
