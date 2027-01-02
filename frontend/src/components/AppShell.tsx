import { TamXemNhu } from "./XemNhu";
import { docXemNhu } from "../lib/xemNhu";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useIsFetching, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import { I } from "../lib/icons";
import { KhungCtx, TamTruot, type CauHinhTren } from "../gd/ThanhTren";
import { APP_VERSION } from "../version";
import { ChonKy, useKy } from "../lib/ky";
import { MenuViec } from "./MenuViec";
import { duongCa, dsCaDuyet } from "./MaCa";
import { useViec } from "../lib/viec";
import { coQuyen, TEN_VAI_TRO, type Me, type Quyen } from "../lib/quyen";

/** Menu 2 cap: cot 1 = nhom (icon), cot 2 = muc con. Giu ?ky=&den= khi chuyen man. */
interface MucCon { to: string; label: string; icon: keyof typeof I; nhom?: string; quyen?: Quyen; dem?: "duyet" }
interface MucGoc { to: string; label: string; icon: keyof typeof I; con: MucCon[] }
export const NAV: MucGoc[] = [
  { to: "/viec", label: "Việc chờ", icon: "bell", con: [{ to: "/viec", label: "Tất cả việc chờ", icon: "bell" }] },
  { to: "/tien-do", label: "Kỳ lương", icon: "calendar", con: [
    { to: "/tien-do", label: "Tiến độ kỳ", icon: "trend" },
    { to: "/ra-soat", label: "Rà ngoại lệ", icon: "filter" },
    { to: "/kpi", label: "KPI", icon: "trend" },
    { to: "/khoan", label: "Các khoản theo người", icon: "clipboard" },
    { to: "/do-pha", label: "Tiền đò phà", icon: "send" },
    { to: "/ds-ca", label: "Danh sách theo ca", icon: "tag" },
    { to: "/luong", label: "Bảng lương CTV / Trạm", icon: "users" },
    { to: "/tam-tinh", label: "Tạm tính trạm", icon: "send" },
    { to: "/q3", label: "Q3 doanh thu", icon: "trend" },
    { to: "/phan-hoi", label: "Phản hồi CTV / Trạm", icon: "clipboard" },
    { to: "/the-phat", label: "Thẻ phạt", icon: "tag" },
    { to: "/chi-tra", label: "Chi trả", icon: "check" },
    { to: "/doi-chieu", label: "Đối chiếu số chốt", icon: "check" },
    { to: "/ca", label: "Ca của kỳ", icon: "list" },
    { to: "/nhat-ky", label: "Nhật ký", icon: "clock" },
  ] },
  { to: "/tham-so", label: "Tham số", icon: "gear", con: [
    { to: "/tham-so", label: "Mã dịch vụ & đơn giá", icon: "tag" },
    { to: "/tham-so/tieu-chuan", label: "Mã tiêu chuẩn", icon: "clipboard" },
    { to: "/tham-so/hang-so", label: "Hằng số & bảng nhỏ", icon: "gear" },
    { to: "/tham-so/gia-q3", label: "Bảng giá Q3", icon: "tag" },
    { to: "/tham-so/chinh-sach-q3", label: "Chính sách Q3", icon: "clipboard" },
    { to: "/nhan-su", label: "KTV / CTV / Trạm", icon: "users" },
  ] },
  { to: "/nguon", label: "Hệ thống", icon: "shield", con: [
    { to: "/nguon", label: "Nguồn dữ liệu", icon: "upload" },
    { to: "/mail", label: "Hộp thư gửi", icon: "send" },
    { to: "/tai-khoan", label: "Tài khoản & phân quyền", icon: "shield", quyen: "quan_tri" },
  ] },
];

const chuDau = (n: string) => n.split(/[ .@]/).filter(Boolean).slice(0, 2).map((x) => x[0]).join("").toUpperCase();

export function AppShell({ me, children }: { me: Me; children: ReactNode }) {
  const [tren, setTren] = useState<CauHinhTren | null>(null);
  const [q, setQ] = useState("");
  const [soDock, setSoDock] = useState(0);
  const datDock = useCallback((d: number) => setSoDock((x) => x + d), []);
  const [toastTxt, setToastTxt] = useState<string | null>(null);
  const toastT = useRef<number>();
  const toast = useCallback((s: string) => { setToastTxt(s); clearTimeout(toastT.current); toastT.current = window.setTimeout(() => setToastTxt(null), 2600); }, []);
  const [tam, setTam] = useState<null | "taikhoan" | "luoi" | "giaithich" | "xemnhu">(null);
  const [c2An, setC2An] = useState(() => localStorage.getItem("c2-an") === "1");
  const [tnMo, setTnMo] = useState(false);
  const loc = useLocation();
  const nav = useNavigate();
  const { ky } = useKy();
  useEffect(() => { setTam(null); }, [loc.pathname]);
  const qs = ky ? `?ky=${ky}` : "";
  const ctx = useMemo(() => ({ datTren: setTren, q, datQ: setQ, datDock, toast }), [q, datDock, toast]);

  const conOn = (to: string) => loc.pathname === to || (to === "/ca" && loc.pathname.startsWith("/ca/"));
  // trang 1 ca: giu nguyen menu cua noi vua mo ca
  const laCa = loc.pathname.startsWith("/ca/"), laViec = loc.pathname.startsWith("/viec") || (laCa && dsCaDuyet().ve.startsWith("/viec")), kvQs = new URLSearchParams(loc.search).get("kv");
  const goc = laViec ? NAV[0] : NAV.find((n) => n.con.some((c) => conOn(c.to))) ?? NAV[0];
  const viec = useViec();
  const soCuaToi = viec.data?.vai.find((v) => v.vai_tro === me.vai_tro && v.k !== "quan_tri")?.so ?? viec.data?.tong ?? 0;
  const mucDang = goc.con.find((c) => conOn(c.to));
  const tieuDe = tren?.tieuDe ?? mucDang?.label ?? "Tính lương BO";
  const ten = me.ten ?? me.email;
  const demMuc = (c: MucCon) => (c.to === "/viec" ? soCuaToi : 0);
  const hien = (c: MucCon) => !c.quyen || coQuyen(me.vai_tro, c.quyen);

  const tim = useQuery({ queryKey: ["tim-nhanh", q], queryFn: () => api.get<{ nhom: { l: string; ds: any[] }[] }>(`/tim-nhanh?q=${encodeURIComponent(q.trim())}`),
    enabled: tnMo && q.trim().length >= 2, staleTime: 30_000 });
  const moKq = (l: string, x: any) => {
    setTnMo(false);
    if (l === "Nhân sự") { setQ(x.id); nav(`/nhan-su${qs}`); }
    else if (l === "Ca") { setQ(""); nav(duongCa(x.id, x.ky)); }
    else if (l === "Mã dịch vụ") { setQ(x.ma); nav(`/tham-so${qs}`); }
  };

  return (
    <KhungCtx.Provider value={ctx}>
      <div className="gd" id="gd-goc">
        <div className={`app${c2An ? " c2off" : ""}`}>
          <div className="mbar">
            <img className="logo" src="/icon-192.png" alt="Tính lương BO" onClick={() => nav(`/${qs}`)} />
            <b>{goc.label}</b>
            <button className="ib" aria-label="Chuyển mục" onClick={() => setTam("luoi")}>
              <svg viewBox="0 0 24 24"><rect x="4" y="4" width="6" height="6" rx="1.5" /><rect x="14" y="4" width="6" height="6" rx="1.5" /><rect x="4" y="14" width="6" height="6" rx="1.5" /><rect x="14" y="14" width="6" height="6" rx="1.5" /></svg>
            </button>
            <span className="av" role="button" onClick={() => setTam("taikhoan")}>{chuDau(ten)}</span>
          </div>

          <nav className="nav" aria-label="Menu chính">
            <img className="logo" src="/icon-192.png" alt="Tính lương BO" title="Tính lương BO" style={{ cursor: "pointer" }} onClick={() => nav(`/${qs}`)} />
            {NAV.map((n) => { const Icon = I[n.icon]; const v = n.con.filter(hien).reduce((s, c) => s + demMuc(c), 0); return (
              <Link key={n.to} to={n.to + qs} className={n === goc ? "on" : ""} title={n.label}><Icon />{n.label}{v > 0 && <span className="bd">{v > 99 ? "99+" : v}</span>}</Link>); })}
            <div className="sp" />
            <a role="button" title={ten} onClick={() => setTam("taikhoan")}><span className="av">{chuDau(ten)}</span>{ten.split(/[ @]/)[0]}</a>
          </nav>

          <aside className="side gd-p" aria-label={`Menu ${goc.label}`}>
            <div className="shd"><b>{goc.label}</b><button className="icb c2t" onClick={() => setC2An((v) => { localStorage.setItem("c2-an", v ? "0" : "1"); return !v; })} title="Thu gọn cột">«</button></div>
            {laViec ? <MenuViec me={me} qs={qs + (qs && kvQs ? `&kv=${encodeURIComponent(kvQs)}` : "")} /> : goc.con.filter(hien).map((c) => { const CI = I[c.icon]; const n = demMuc(c); return (
              <Link key={c.to} to={c.to + qs} className={`it${conOn(c.to) ? " on" : ""}`}><CI /><span className="l">{c.label}</span>{n > 0 && <span className="n red">{n}</span>}</Link>); })}
          </aside>

          <main className={`main${soDock > 0 ? "" : " nodock"}`}>
            <header className="top gd-p">
              {c2An && <button className="icb c2t" onClick={() => { localStorage.setItem("c2-an", "0"); setC2An(false); }} title="Mở cột menu">»</button>}
              {tren?.back && <button className="icb" onClick={tren.back} aria-label="Quay lại">‹</button>}
              <div className="ttl" title={tieuDe}>{tieuDe}{tren?.phu && <small>{tren.phu}</small>}</div>
              <ChonKy />
              {tren?.truoc}
              {tren?.tabs && (
                <div className="tabs">{tren.tabs.map((t) => (
                  <button key={t.k} className={tren.tab === t.k ? "on" : ""} onClick={() => tren.onTab?.(t.k)}>{t.l}{t.c != null && t.c !== "" && <span className={`c${t.red ? " red" : ""}`}>{t.c}</span>}</button>))}
                </div>)}
              <div className="sp" />
              {tren?.sau}
              <div className="tb-tren" id="tb-tren" />
              <NutTaiLai />
              <button className="rl gt" title="Quy trình kỳ lương" onClick={() => setTam("giaithich")}>? Quy trình</button>
              <label className="srch" style={{ position: "relative" }}><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
                <input placeholder="Tìm KTV / mã ca / mã dịch vụ…" value={q} onChange={(e) => { setQ(e.target.value); setTnMo(true); }}
                  onFocus={() => setTnMo(true)} onBlur={() => setTimeout(() => setTnMo(false), 200)} onKeyDown={(e) => { if (e.key === "Escape") setTnMo(false); }} />
                {tnMo && q.trim().length >= 2 && tim.data && (
                  <div className="pop" style={{ position: "absolute", top: 38, right: 0, width: 360, maxHeight: 420, overflow: "auto", zIndex: 80, background: "#fff", borderRadius: 14, boxShadow: "var(--shadow-lg)", padding: 8 }}>
                    {tim.data.nhom.filter((n) => n.ds.length).map((n) => (
                      <div key={n.l}><div className="muted" style={{ fontSize: 11, fontWeight: 650, padding: "6px 8px", textTransform: "uppercase" }}>{n.l}</div>
                        {n.ds.map((x, i) => (
                          <div key={i} role="button" onMouseDown={() => moKq(n.l, x)} style={{ padding: "6px 8px", borderRadius: 8, cursor: "pointer", fontSize: 13 }}
                            onMouseEnter={(e) => (e.currentTarget.style.background = "var(--brand-soft)")} onMouseLeave={(e) => (e.currentTarget.style.background = "")}>
                            {n.l === "Nhân sự" ? <><b>{x.id}</b> · {x.ten ?? ""} <span className="muted">{x.loai ?? ""} · {x.tinh ?? ""}</span></>
                              : n.l === "Ca" ? <><b>{x.id}</b> · {x.ktv_id ?? ""} <span className="muted">kỳ {x.ky}{x.bo ? " · không vào kỳ" : ""}</span></>
                              : <><b>{x.ma}</b> · {x.thiet_bi ?? ""} <span className="muted">{x.dich_vu ?? ""}</span></>}
                          </div>))}
                      </div>))}
                    {!tim.data.nhom.some((n) => n.ds.length) && <div className="muted" style={{ padding: 8 }}>Không thấy kết quả — chữ đang gõ vẫn lọc bảng của màn này.</div>}
                  </div>)}
              </label>
            </header>
            <div className="scroll">{children}</div>
          </main>
        </div>

        {tam === "luoi" && <>
          <div className="scrim open" onClick={() => setTam(null)} />
          <div className="sheet open" role="dialog" aria-label="Chuyển mục"><div className="grab" /><h5>Chuyển mục</h5>
            <div className="mgrid">{NAV.flatMap((n) => n.con).filter(hien).map((c) => { const CI = I[c.icon]; return (
              <Link key={c.to} to={c.to + qs} className={conOn(c.to) ? "on" : ""}><span className="ic"><CI /></span>{c.label}</Link>); })}</div>
          </div>
        </>}
        {tam === "taikhoan" && (
          <TamTruot tieuDe="Tài khoản" onClose={() => setTam(null)} nutOk="Đăng xuất" okCls="warn" onOk={() => api.post("/auth/logout").then(() => (location.href = "/"))}>
            <b style={{ fontSize: 16 }}>{ten}</b><div className="muted">{me.email} · {TEN_VAI_TRO[me.vai_tro ?? ""] ?? me.vai_tro}</div>
            {me.vai_tro === "Admin" && !docXemNhu() && <button className="btn" style={{ marginTop: 14 }} onClick={() => setTam("xemnhu")}>Xem như người khác…</button>}
            <div className="muted" style={{ marginTop: 14, fontSize: 12.5 }}>Phiên bản v{APP_VERSION}</div>
          </TamTruot>
        )}
        {tam === "xemnhu" && <TamXemNhu onClose={() => setTam(null)} />}
        {tam === "giaithich" && <GiaiThich onClose={() => setTam(null)} />}
        <div className={`toast${toastTxt ? " show" : ""}`}>{toastTxt}</div>
      </div>
    </KhungCtx.Provider>
  );
}

function NutTaiLai() {
  const qc = useQueryClient();
  const dang = useIsFetching();
  return <button className="rl" onClick={() => qc.refetchQueries({ type: "active" })} title="Tải lại dữ liệu">↻ {dang ? "Đang tải…" : new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}</button>;
}

function GiaiThich({ onClose }: { onClose: () => void }) {
  return (
    <TamTruot tieuDe="Quy trình kỳ lương CTV / Trạm" onClose={onClose} rong={640}>
      <div className="ghichu">
        <p><b>Kỳ lương tháng N</b> = các ca hoàn thành từ ngày 1 đến cuối tháng N. Lương trả trong tháng N+1.</p>
        <p><b>8 mốc (hạn theo ngày của tháng N+1)</b>: 1 Nhận dữ liệu (ngày 1) · 2 Máy tính (ngày 2) · 3 Rà ngoại lệ (ngày 4) · 4 Chốt bộ phận (ngày 9) ·
          5 HCNS kiểm (ngày 11) · 6 Trình EO (ngày 12) · 7 Gửi phiếu + khiếu nại (ngày 14) · 8 Chi lương + khoá kỳ (ngày 15).</p>
        <p><b>Nguyên tắc</b>: máy chốt mặc định, người chỉ rà ca ngoại lệ. Khiếu nại trên app trong hạn, quá hạn coi như đồng ý. Giải trình 1 lần.</p>
        <p><b>Tham số</b> (đơn giá, mã dịch vụ, mã tiêu chuẩn) có phiên bản theo kỳ. Kỳ đã khoá giữ nguyên phiên bản đã dùng.</p>
        <p className="muted">Đợt S0: đã có khung kỳ, dữ liệu ca, tham số. Máy tính công ca / KPI / lương làm ở đợt S1.</p>
      </div>
    </TamTruot>
  );
}
