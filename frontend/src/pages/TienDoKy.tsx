import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { api, ApiLoi, loiVN } from "../api/client";
import { BangDemo } from "../gd/Bang";
import { Kpi, LuongMoc, type MocLuong } from "../gd/Khoi";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { TuDong } from "../components/TuDong";
import { BangBuoc, TamBuoc, tenGiu, useQuyTrinh } from "../components/QuyTrinh";
import { useQuyen, VaiTroToi } from "../lib/quyen";
import { gioDu, kyCong, kyNhan, ngayDu, ngayNgan, tien, useKy, type KyRow } from "../lib/ky";

/** Man chinh: tien do ky luong dang chon (luong 8 moc + Xem chi tiet) + danh sach cac ky. */
export default function TienDoKy() {
  const { ky, ds, row, dat, homNay, tai } = useKy();
  const { nhap, me } = useQuyen();
  /** duoc danh dau moc: Admin / Lam luong, hoac vai tro rieng cua moc (backend lib/ky.ts MOC[].vai_tro) */
  const duocMoc = (m: { vai_tro?: string[] } | null) => nhap || !!(m && me?.vai_tro && m.vai_tro?.includes(me.vai_tro));
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const [mo, setMo] = useState(false);
  const [tam, setTam] = useState<null | "mo_ky" | "moc">(null);
  useThanhTren({ tieuDe: "Tiến độ kỳ lương" }, []);

  const dang = row?.moc.find((m) => m.k === row.moc_dang) ?? null;
  // so quy trinh: moi moc chia thanh buoc nho, bam vao ra dien giai (backend lib/quyTrinh.ts)
  const qt = useQuyTrinh(row ? ky : null).data, [xem, setXem] = useState<string | null>(null);
  const moMoc = (k: string | null) => { const m = k && row?.moc[+k.slice(1) - 1], b = m && qt?.buoc.filter((x) => x.moc === m.k); if (b && b.length) setXem((b.find((x) => x.tt === "qua") ?? b.find((x) => x.tt === "dang") ?? b[0]).k); };
  const chamMoc = (k: string) => qt?.moc.find((x) => x.k === k)?.cham ?? null, giu = dang ? (qt?.buoc ?? []).filter((b) => b.moc === dang.k && b.con) : [];
  const boDanhDau = (k: string) => api.post(`/ky/${row!.ky}/moc/${k}`, { xong: false }).then(() => { setXem(null); qc.invalidateQueries({ queryKey: ["ky"] }); qc.invalidateQueries({ queryKey: ["quy-trinh"] }); }).catch((e) => toast(loiVN(e)));
  const mocLuong: MocLuong[] = (row?.moc ?? []).map((m, i) => ({
    k: `M${i + 1}`, l: m.l,
    tt: m.xong_luc ? "done" : m.k === row?.moc_dang ? "cur" : "",
    ngay: m.xong_luc ? ngayNgan(m.xong_luc) : ngayNgan(m.han),
    loi: m.qua_han || chamMoc(m.k) ? 1 : 0, anNhan: !!m.xong_luc && !qt,
    nhanLoi: m.qua_han || chamMoc(m.k) ? (chamMoc(m.k) ? `Chậm ${chamMoc(m.k)}` : "Quá hạn") : undefined,
    tip: `${m.l} · hạn ${ngayDu(m.han)}${m.xong_luc ? ` · xong ${gioDu(m.xong_luc)} · ${m.xong_boi}` : m.qua_han ? " · QUÁ HẠN" : ""}`,
  }));
  const [kqKeo, setKqKeo] = useState<KqKeo | null>(null), [giam, setGiam] = useState<{ cu: number; moi: number } | null>(null), [dangKeo, setDangKeo] = useState(false);
  const dongBo = async (lyDo?: string) => {
    if (dangKeo) return;
    setDangKeo(true);
    try { setKqKeo(await api.post<KqKeo>(`/ky/${ky}/dong-bo-dvbh`, lyDo ? { cho_giam: true, ly_do: lyDo } : {})); setGiam(null); qc.invalidateQueries(); }
    catch (e) { if (e instanceof ApiLoi && e.ma === "SO_CA_GIAM") setGiam(e.chiTiet as { cu: number; moi: number }); else toast(loiVN(e)); }
    finally { setDangKeo(false); }
  };
  return (
    <div className="gd-p">
      {!row ? (
        <div className="card ghichu" style={{ marginBottom: 12 }}>
          {tai ? "Đang tải…" : <>{ky ? <><b>{kyNhan(ky)}</b> chưa mở. </> : null}Bấm <b>Mở kỳ lương</b> ở thanh dưới để bắt đầu kỳ mới (chọn phiên bản tham số, rồi lấy ca từ DVBH).</>}
        </div>
      ) : <>
        <div className="card" style={{ marginBottom: 10 }}>
          <LuongMoc ds={mocLuong} onChon={qt ? moMoc : undefined} loiBam="Bấm để xem diễn giải: tính từ đâu, ai quyết định, đúng hạn hay chậm" />
          <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 4 }}>
            <span className="muted dangmoc" style={{ fontSize: 12.5 }}>
              {dang ? <>Đang ở <b>{dang.l}</b> · hạn {ngayDu(dang.han)}{dang.qua_han && <b className="so-duong"> · chậm {chamMoc(dang.k) ?? ""}</b>}{giu.length > 0 && <> · còn: {giu.map((b, i) => <span key={b.k}>{i > 0 && ", "}<button className="lnk" onClick={() => setXem(b.k)}>{b.k} {b.l}</button> {b.so.replace(/^còn /, "")} ({tenGiu(b)})</span>)}</>}</> : "Kỳ đã khoá"}
            </span>
            <span style={{ flex: 1 }} /><button className="lnk" onClick={() => setMo(!mo)}>{mo ? "▴ Thu gọn" : "▾ Xem chi tiết"}</button>
          </div>
          {mo && (qt ? <BangBuoc ds={qt.buoc} ky={row.ky} bam={setXem} /> : <div className="muted" style={{ padding: 10 }}>Đang tải…</div>)}
        </div>
        {row.nguon !== "excel" && <TuDong key={row.ky} ky={row.ky} khoa={!row.moc_dang} />}
        <div className="g5" style={{ marginBottom: 10 }}>
          <Kpi l="Ca trong kỳ" v={tien(row.so_ca)} s={row.so_ca ? `nguồn: ${row.nguon === "excel" ? "file Excel (đối chứng)" : "DVBH"}` : "chưa có dữ liệu"} onClick={() => nav(`/ca?ky=${row.ky}`)} />
          <Kpi l="KTV / CTV / Trạm có ca" v={tien(row.so_nguoi)} />
          <Kpi l="Phiên bản tham số" v={row.tham_so_ky ? kyNhan(row.tham_so_ky).replace("Kỳ ", "") : "—"} s="bảng mã + đơn giá" cls={row.tham_so_ky ? "" : "red"} onClick={() => nav(`/tham-so?ky=${row.ky}`)} />
          <Kpi l="Lấy dữ liệu lúc" v={row.dong_bo_luc ? ngayNgan(row.dong_bo_luc) : "—"} s={row.dong_bo_luc ? row.dong_bo_luc.slice(11, 16) : ""} />
        </div>
      </>}
      <BangDemo<KyRow> id="ds-ky" dong={ds} tieuDe="Các kỳ lương" khoa={(r) => r.ky} bam={(r) => dat(r.ky)}
        cot={[
          { k: "ky", l: "Kỳ", t: "set", v: (r) => kyNhan(r.ky), m: "title", r: (r) => <b>{kyNhan(r.ky)}</b> },
          { k: "moc_dang", l: "Đang ở mốc", t: "set", m: "badge", v: (r) => r.moc.find((m) => m.k === r.moc_dang)?.l ?? "Đã khoá",
            r: (r) => { const m = r.moc.find((x) => x.k === r.moc_dang); return <span className={`badge ${!m ? "b-ok" : m.qua_han ? "b-err" : "b-warn"}`}>{m?.l ?? "Đã khoá"}{m?.qua_han ? " · quá hạn" : ""}</span>; } },
          { k: "so_ca", l: "Số ca", t: "num", al: "r", m: "amt", r: (r) => tien(r.so_ca) },
          { k: "so_nguoi", l: "Số người", t: "num", al: "r", r: (r) => tien(r.so_nguoi) },
          { k: "nguon", l: "Nguồn ca", t: "set", v: (r) => (r.nguon === "excel" ? "Excel (đối chứng)" : r.nguon === "dvbh" ? "DVBH" : "Chưa có") },
          { k: "tham_so_ky", l: "Tham số", t: "set", v: (r) => (r.tham_so_ky ? kyNhan(r.tham_so_ky) : "—") },
          { k: "mo_luc", l: "Mở lúc", t: "date", v: (r) => r.mo_luc.slice(0, 10), r: (r) => gioDu(r.mo_luc) },
          { k: "mo_boi", l: "Mở bởi", t: "set", m: "meta" },
          { k: "ghi_chu", l: "Ghi chú", t: "text", r: (r) => <span className="o-gon" title={r.ghi_chu ?? ""}>{r.ghi_chu ?? ""}</span> },
        ]}
        trong={tai ? "Đang tải…" : "Chưa có kỳ nào"} />
      {!nhap && row && dang && duocMoc(dang) && <ThanhViec buoc={`Mốc ${row.moc.indexOf(dang) + 1} · ${dang.l}`} vaiTro={<VaiTroToi />}
        moTa="Mốc này thuộc vai trò của bạn — đánh dấu xong khi đã làm xong"
        chinh={{ label: `Xong: ${dang.l}`, onClick: () => setTam("moc") }}
        phu={dang.k === "ra_ngoai_le" ? [{ label: "Rà ngoại lệ", onClick: () => nav(`/ra-soat?ky=${row.ky}`) }] : []} />}
      {nhap && <ThanhViec buoc={row ? (dang ? `Mốc ${row.moc.indexOf(dang) + 1} · ${dang.l}` : "Đã khoá") : "Chưa mở kỳ"} vaiTro={<VaiTroToi />}
        moTa={!row ? "Mở kỳ lương mới để bắt đầu" : dang?.k === "nhan_du_lieu" ? "Lấy ca hoàn thành trong tháng từ DVBH" : "Đánh dấu xong mốc khi bước đã hoàn tất"}
        chinh={!row ? { label: "Mở kỳ lương", onClick: () => setTam("mo_ky") }
          : dang?.k === "nhan_du_lieu" ? { label: dangKeo ? "Đang lấy ca…" : "Lấy ca từ DVBH", onClick: () => dongBo(), tat: dangKeo }
          : dang?.k === "may_tinh" ? { label: "Tính lương", onClick: () => nav(`/luong?ky=${row.ky}`) }
          : dang?.k === "ra_ngoai_le" ? { label: "Rà ngoại lệ", onClick: () => nav(`/ra-soat?ky=${row.ky}`) }
          : dang ? { label: `Xong: ${dang.l}`, onClick: () => setTam("moc") } : null}
        phu={[
          ...(row && dang && dang.k !== "nhan_du_lieu" && row.nguon !== "excel" ? [{ label: dangKeo ? "Đang lấy ca…" : "Lấy lại ca từ DVBH", onClick: () => dongBo() }] : []),
          ...(row && (dang?.k === "nhan_du_lieu" || dang?.k === "ra_ngoai_le") ? [{ label: `Xong: ${dang.l}`, onClick: () => setTam("moc") }] : []),
          ...(row ? [{ label: "Mở kỳ lương mới…", onClick: () => setTam("mo_ky") }] : []),
          { label: "Xem ca của kỳ", onClick: () => nav(`/ca${ky ? `?ky=${ky}` : ""}`) },
        ]} />}
      {xem && qt && row && <TamBuoc qt={qt} buoc={xem} onDoi={setXem} onClose={() => setXem(null)}
        moc={(() => { const b = qt.buoc.find((x) => x.k === xem), m = row.moc.find((x) => x.k === b?.moc); return m ? { ...m, bo: m.xong_luc && duocMoc(m) ? () => boDanhDau(m.k) : undefined } : null; })()} />}
      {kqKeo && <TamKqKeo x={kqKeo} onClose={() => setKqKeo(null)} onRa={() => nav(`/ra-soat?ky=${ky}`)} />}
      {giam && <TamGiam x={giam} ban={dangKeo} onClose={() => setGiam(null)} onOk={dongBo} />}
      {tam === "mo_ky" && <TamMoKy goiY={ds.length ? kyCong(ds[0].ky, 1) : kyCong(`${homNay?.slice(0, 4)}${homNay?.slice(5, 7)}`, -1)} daCo={ds.map((x) => x.ky)}
        onClose={() => setTam(null)} onXong={(k) => { setTam(null); dat(k); qc.invalidateQueries({ queryKey: ["ky"] }); }} />}
      {tam === "moc" && row && dang && <TamMoc ky={row.ky} moc={dang.k} ten={dang.l} onClose={() => setTam(null)}
        onXong={() => { setTam(null); qc.invalidateQueries({ queryKey: ["ky"] }); qc.invalidateQueries({ queryKey: ["quy-trinh"] }); }} />}
    </div>
  );
}

interface KqKeo { so_ca: number; cu: number; them: number; doi: number; bo: number; bo_da_ra: string[]; bo_qua_tien_do: number; bo_qua_hinh_thuc: number; thieu_nguoi: number; khong_co_danh_ba: { id: string; so_ca: number }[]; cho_xac_nhan_loai: { id: string; so_ca: number }[]; thieu_xa: number; la_loi: number; kpi_dvbh?: { hai_long: number; lap: number | null; hen_lich: number | null }; cho_lk?: { ca_cho?: number; loi?: string } }
/** Ket qua keo ca DVBH (backend lib/keoCa.ts): so ca + nhung cho can nguoi xem */
function TamKqKeo({ x, onClose, onRa }: { x: KqKeo; onClose: () => void; onRa: () => void }) {
  const n = (v: number) => v.toLocaleString("vi-VN"), soLa = x.khong_co_danh_ba.reduce((s, z) => s + z.so_ca, 0);
  const D = ({ a, b, do_ }: { a: string; b: string; do_?: boolean }) => <div style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "7px 0", borderBottom: "1px solid #f0f0f3", fontSize: 13.5 }}><span>{a}</span><b className={do_ ? "so-duong" : ""} style={{ textAlign: "right" }}>{b}</b></div>;
  return (
    <TamTruot tieuDe="Đã lấy ca từ DVBH" onClose={onClose} nutOk="Sang Rà ngoại lệ" onOk={onRa} rong={560}>
      <p style={{ margin: "0 0 6px", fontSize: 22, fontWeight: 700 }}>{n(x.so_ca)} ca</p>
      <D a="Ca mới" b={n(x.them)} /><D a="Ca đổi thông tin" b={n(x.doi)} /><D a="Ca không còn trên DVBH, đã bỏ khỏi kỳ" b={n(x.bo)} />
      <D a="Bỏ qua vì chưa hoàn thành" b={n(x.bo_qua_tien_do)} />
      <D a="Bỏ qua vì chỉ gọi điện tư vấn" b={n(x.bo_qua_hinh_thuc)} />
      <D a="Ca không có người làm" b={n(x.thieu_nguoi)} do_={x.thieu_nguoi > 0} /><D a="Ca thiếu xã / phường (không tra được km)" b={n(x.thieu_xa)} do_={x.thieu_xa > 0} />
      {x.kpi_dvbh && <D a="KPI từ DVBH" b={`${n(x.kpi_dvbh.hai_long)} ca khảo sát · ${x.kpi_dvbh.lap == null ? "chưa có ca lặp" : `${n(x.kpi_dvbh.lap)} ca lỗi lặp`} · ${x.kpi_dvbh.hen_lich == null ? "chưa có hẹn lịch" : `hẹn lịch ${n(x.kpi_dvbh.hen_lich)} người`}`} />}
      {x.cho_lk && <D a="Ca có giờ chờ linh kiện (trừ khi tính KPI)" b={x.cho_lk.loi ? "chưa lấy được từ app Linh kiện, bấm Lấy lại ca" : n(x.cho_lk.ca_cho ?? 0)} do_={!!x.cho_lk.loi} />}
      <D a="Ca có nội dung lỗi chưa có trong bảng tra" b={n(x.la_loi)} do_={x.la_loi > 0} />
      <D a="Ca của người chưa có trong danh sách KTV" b={n(soLa)} do_={soLa > 0} />
      {soLa > 0 && <><p className="so-duong" style={{ margin: "10px 0 4px" }}><b>Người chưa có trong danh sách thì ca không vào bảng lương:</b></p>
        <div style={{ maxHeight: 180, overflow: "auto", fontSize: 13 }}>{x.khong_co_danh_ba.map((z) => <div key={z.id}>{z.id} <span className="ghichu">{n(z.so_ca)} ca</span></div>)}</div></>}
      {x.cho_xac_nhan_loai.length > 0 && <><p className="so-duong" style={{ margin: "10px 0 4px" }}><b>{n(x.cho_xac_nhan_loai.length)} người chưa xác nhận loại (ảnh hưởng thuế), xem ở Tham số › KTV / CTV / Trạm:</b></p>
        <div style={{ maxHeight: 140, overflow: "auto", fontSize: 13 }}>{x.cho_xac_nhan_loai.map((z) => <div key={z.id}>{z.id} <span className="ghichu">{n(z.so_ca)} ca</span></div>)}</div></>}
      {x.bo_da_ra.length > 0 && <p className="so-duong">Trong số ca bị bỏ có {n(x.bo_da_ra.length)} ca đã được người rà hoặc nhập tay: {x.bo_da_ra.slice(0, 10).join(", ")}{x.bo_da_ra.length > 10 ? "…" : ""}</p>}
      <p className="ghichu">Phần người đã rà và danh sách nhập tay của các ca còn lại được giữ nguyên. Bước kế: chạy Máy đề xuất ở màn Rà ngoại lệ.</p>
    </TamTruot>
  );
}
function TamGiam({ x, ban, onClose, onOk }: { x: { cu: number; moi: number }; ban: boolean; onClose: () => void; onOk: (l: string) => void }) {
  const toast = useToast(), [l, setL] = useState("");
  return (
    <TamTruot tieuDe="Số ca giảm bất thường" onClose={onClose} nutOk={ban ? "Đang lấy…" : "Vẫn ghi"} onOk={() => { if (ban) return; if (!l.trim()) return toast("Cần nhập lý do"); onOk(l.trim()); }}>
      <p>Lần trước <b>{x.cu.toLocaleString("vi-VN")}</b> ca, lần này DVBH chỉ trả <b>{x.moi.toLocaleString("vi-VN")}</b> ca. <b>Chưa ghi gì.</b> Kiểm DVBH trước; nếu đúng là ca bị huỷ thì nhập lý do để ghi.</p>
      <div className="form-luoi"><label style={{ gridColumn: "1 / -1" }}>Lý do (bắt buộc)<input value={l} onChange={(e) => setL(e.target.value)} /></label></div>
    </TamTruot>
  );
}

function TamMoKy({ goiY, daCo, onClose, onXong }: { goiY: string; daCo: string[]; onClose: () => void; onXong: (k: string) => void }) {
  const toast = useToast();
  const [ky, setKy] = useState(goiY);
  const [ghi, setGhi] = useState("");
  const ok = async () => {
    if (daCo.includes(ky)) return toast("Kỳ này đã mở");
    try { await api.post("/ky", { ky, ghi_chu: ghi || undefined }); toast(`Đã mở ${kyNhan(ky)}`); onXong(ky); } catch (e) { toast(loiVN(e)); }
  };
  return (
    <TamTruot tieuDe="Mở kỳ lương" onClose={onClose} nutOk="Mở kỳ" onOk={ok}>
      <div className="form-luoi">
        <label>Tháng ca hoàn thành<input type="month" value={`${ky.slice(0, 4)}-${ky.slice(4)}`} onChange={(e) => setKy(e.target.value.replace("-", ""))} /></label>
        <label>Ghi chú<input value={ghi} onChange={(e) => setGhi(e.target.value)} /></label>
      </div>
      <p className="ghichu">Kỳ dùng phiên bản tham số mới nhất có hiệu lực từ tháng này trở về trước. Mở xong máy tự lấy ca, đánh giá, tính KPI và lương; người chỉ sửa hoặc bổ sung sau.</p>
    </TamTruot>
  );
}

function TamMoc({ ky, moc, ten, onClose, onXong }: { ky: string; moc: string; ten: string; onClose: () => void; onXong: () => void }) {
  const toast = useToast();
  const [ghi, setGhi] = useState("");
  const ok = async () => {
    try { await api.post(`/ky/${ky}/moc/${moc}`, { xong: true, ghi_chu: ghi || undefined }); toast(`Đã xong: ${ten}`); onXong(); } catch (e) { toast(loiVN(e)); }
  };
  return (
    <TamTruot tieuDe={`Xong mốc: ${ten}`} onClose={onClose} nutOk="Xác nhận xong" onOk={ok}>
      <div className="form-luoi"><label>Ghi chú (không bắt buộc)<input value={ghi} onChange={(e) => setGhi(e.target.value)} /></label></div>
      <p className="ghichu">Đợt S0 đánh dấu tay; từ đợt S1 các mốc tự chuyển khi bước tương ứng làm xong trên app. Mọi lần đánh dấu ghi nhật ký.</p>
    </TamTruot>
  );
}
