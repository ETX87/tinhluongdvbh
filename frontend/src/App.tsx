import { useQuery } from "@tanstack/react-query";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { api, ApiLoi } from "./api/client";
import { AppShell } from "./components/AppShell";
import TienDoKy from "./pages/TienDoKy";
import TrangCa from "./pages/TrangCa";
import ViecTong, { ViecNhanh } from "./pages/ViecCho";
import CaKy from "./pages/CaKy";
import BangLuong, { DoiChieu } from "./pages/BangLuong";
import RaSoat from "./pages/RaSoat";
import Khoan from "./pages/Khoan";
import DoPha from "./pages/DoPha";
import DsCa from "./pages/DsCa";
import TamTinhTram from "./pages/TamTinhTram";
import ChiTra from "./pages/ChiTra";
import PhanHoi from "./pages/PhanHoi";
import ThePhat from "./pages/ThePhat";
import GiaQ3 from "./pages/GiaQ3";
import ChinhSachQ3 from "./pages/ChinhSachQ3";
import Kpi from "./pages/Kpi";
import Q3DoanhThu from "./pages/Q3DoanhThu";
import HopThu from "./pages/HopThu";
import { HangSo, MaDichVu, MaTieuChuan } from "./pages/ThamSo";
import NhanSu from "./pages/NhanSu";
import NguonDuLieu from "./pages/NguonDuLieu";
import NhatKy from "./pages/NhatKy";
import TaiKhoan from "./pages/TaiKhoan";
import Cong from "./pages/Cong";
import { DaiXemNhu } from "./components/XemNhu";
import { docXemNhu, thoatXemNhu } from "./lib/xemNhu";
import { MeCtx, VAI_TRO, TEN_TRANG_THAI, useQuyen } from "./lib/quyen";

import type { Me } from "./lib/quyen";

/** /p/<ma> = cong CTV / Tram (khong dang nhap, routes/cong.ts) - tach khoi luong dang nhap cua app */
export default function App() {
  const m = location.pathname.match(/^\/p\/([^/]+)$/);
  return m ? <Cong ma={decodeURIComponent(m[1])} /> : <AppChinh />;
}

function AppChinh() {
  const me = useQuery({ queryKey: ["me"], queryFn: () => api.get<{ user: Me; that?: { email: string; ten: string | null } }>("/auth/me"), retry: false });
  if (me.isLoading) return <div className="dang-nhap"><div className="the">Đang tải…</div></div>;
  // nguoi dang xem nhu vua bi xoa / da het quyen Quan tri -> ve lai tai khoan that, khong ket o man loi
  if (docXemNhu() && ((me.error instanceof ApiLoi && me.error.ma === "XEM_NHU_SAI") || (me.data && !me.data.that))) { thoatXemNhu(); return null; }
  if (me.error instanceof ApiLoi && me.error.status === 401 || !me.data) {
    return (
      <div className="dang-nhap"><div className="the">
        <img src="/icon-192.png" alt="" width={64} height={64} style={{ borderRadius: 16 }} />
        <h2 style={{ margin: "12px 0 4px" }}>Tính lương BO Bảo hành</h2>
        <div style={{ color: "#6e6e73" }}>Lương KTV · CTV · Trạm tính tự động</div>
        <a href="/api/auth/login">Đăng nhập bằng Google</a>
      </div></div>
    );
  }
  const u = me.data.user;
  if (u.trang_thai_duyet !== "Da duyet" || !VAI_TRO.includes(u.vai_tro as any)) {
    return <>{me.data.that && <DaiXemNhu me={u} />}<div className="dang-nhap"><div className="the"><h3>{u.trang_thai_duyet === "Khoa" ? "Tài khoản đã bị khoá" : "Đang chờ Quản trị duyệt"}</h3>
      <div style={{ color: "#6e6e73" }}>{u.email} — {TEN_TRANG_THAI[u.trang_thai_duyet] ?? u.trang_thai_duyet}. Báo Quản trị app vào Hệ thống › Tài khoản để cấp vai trò.</div>
      <a href="#" onClick={(e) => { e.preventDefault(); api.post("/auth/logout").then(() => location.reload()); }}>Đăng xuất</a></div></div></>;
  }
  return (
    <MeCtx.Provider value={u}>{me.data.that && <DaiXemNhu me={u} />}<AppShell me={u}>
      <Routes>
        <Route path="/" element={<VeViecCho />} />
        <Route path="/viec" element={<ViecTong />} />
        <Route path="/viec/:nhanh" element={<ViecNhanh quanTri={u.vai_tro === "Admin"} />} />
        <Route path="/tien-do" element={<TienDoKy />} />
        <Route path="/ra-soat" element={<RaSoat />} />
        <Route path="/khoan" element={<Khoan />} />
        <Route path="/do-pha" element={<DoPha />} />
        <Route path="/ds-ca" element={<DsCa />} />
        <Route path="/mail" element={<HopThu />} />
        <Route path="/tam-tinh" element={<TamTinhTram />} />
        <Route path="/kpi" element={<Kpi />} />
        <Route path="/q3" element={<Q3DoanhThu />} />
        <Route path="/chi-tra" element={<ChiTra />} />
        <Route path="/phan-hoi" element={<PhanHoi />} />
        <Route path="/the-phat" element={<ThePhat />} />
        <Route path="/luong" element={<BangLuong />} />
        <Route path="/doi-chieu" element={<DoiChieu />} />
        <Route path="/ca" element={<CaKy />} />
        <Route path="/ca/:id" element={<TrangCa />} />
        <Route path="/nhat-ky" element={<NhatKy />} />
        <Route path="/tham-so" element={<MaDichVu />} />
        <Route path="/tham-so/tieu-chuan" element={<MaTieuChuan />} />
        <Route path="/tham-so/hang-so" element={<HangSo />} />
        <Route path="/tham-so/gia-q3" element={<GiaQ3 />} />
        <Route path="/tham-so/chinh-sach-q3" element={<ChinhSachQ3 />} />
        <Route path="/nhan-su" element={<NhanSu />} />
        <Route path="/nguon" element={<NguonDuLieu />} />
        <Route path="/tai-khoan" element={<ChiQuanTri><TaiKhoan /></ChiQuanTri>} />
        <Route path="*" element={<VeViecCho />} />
      </Routes>
    </AppShell></MeCtx.Provider>
  );
}

/** Mo app -> vao thang Viec cho, giu ?ky= */
const VeViecCho = () => <Navigate to={`/viec${useLocation().search}`} replace />;

function ChiQuanTri({ children }: { children: JSX.Element }) {
  return useQuyen().quanTri ? children : <div className="gd-p"><div className="empty">Chỉ Quản trị xem được màn này.</div></div>;
}
