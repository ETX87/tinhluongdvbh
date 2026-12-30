/** Phan quyen phia giao dien - ban sao coQuyen() o backend/src/middleware/session.ts (doi 1 ben phai doi ben kia). Server van chan khi thieu quyen. */
import { createContext, useContext } from "react";

export interface Me { email: string; ten: string | null; vai_tro: string | null; trang_thai_duyet: string; khu_vuc?: string | null }
export const VAI_TRO = ["Admin", "Lam luong", "Ra cong ca", "HCNS", "KSNB", "B2B", "Dao tao", "Duyet", "Xem"] as const;
export const TEN_VAI_TRO: Record<string, string> = {
  Admin: "Quản trị", "Lam luong": "Làm lương", "Ra cong ca": "Giám sát", HCNS: "HCNS", KSNB: "CSKH / KSNB", B2B: "B2B", "Dao tao": "Đào tạo", Duyet: "Quản lý duyệt", Xem: "Chỉ xem",
};
export const TEN_TRANG_THAI: Record<string, string> = { "Cho duyet": "Chờ duyệt", "Da duyet": "Đang dùng", Khoa: "Đã khoá" };
export type Quyen = "xem" | "nhap" | "quan_tri" | "ra_soat" | "khoan" | "do_pha" | "ds_ca" | "moc" | "chi" | "phan_hoi" | "the_phat" | "q3_duyet" | "kpi_nap";
export function coQuyen(vaiTro: string | null | undefined, q: Quyen) {
  if (!VAI_TRO.includes(vaiTro as any)) return false;
  if (vaiTro === "Admin") return true;
  if (q === "xem") return true;
  if (q === "nhap") return vaiTro === "Lam luong";
  if (q === "ra_soat") return vaiTro === "Lam luong" || vaiTro === "Ra cong ca";
  if (q === "khoan") return vaiTro === "Lam luong" || vaiTro === "HCNS";
  if (q === "do_pha") return vaiTro === "Lam luong" || vaiTro === "Ra cong ca" || vaiTro === "Duyet";
  if (q === "chi") return vaiTro === "Lam luong" || vaiTro === "HCNS";             // ghi nhan da chi (routes/chiTra.ts)
  if (q === "phan_hoi") return vaiTro === "Lam luong";                            // xu ly phan hoi / khieu nai CTV-Tram (routes/phanHoi.ts)
  if (q === "kpi_nap") return vaiTro === "Lam luong" || vaiTro === "Dao tao";     // Dao tao chi 2 chi tieu: routes/kpi.ts CUA_DAO_TAO
  if (q === "q3_duyet") return vaiTro === "Duyet";                                // duyet / tra lai Q3 (routes/duyetQ3.ts) - Lam luong gui, khong tu duyet
  if (q === "the_phat") return vaiTro === "KSNB";                                 // ghi nhan / chot the phat (routes/thePhat.ts)
  if (q === "moc") return vaiTro === "Lam luong" || vaiTro === "Ra cong ca" || vaiTro === "HCNS";
  if (q === "ds_ca") return vaiTro === "Lam luong" || vaiTro === "Ra cong ca" || vaiTro === "B2B";   // loai duoc sua: routes/dsCa.ts LOAI_CA[].quyen
  return false;
}
export const MeCtx = createContext<Me | null>(null);
export function useQuyen() {
  const me = useContext(MeCtx);
  return { me, nhap: coQuyen(me?.vai_tro, "nhap"), quanTri: coQuyen(me?.vai_tro, "quan_tri"), raSoat: coQuyen(me?.vai_tro, "ra_soat"), khoan: coQuyen(me?.vai_tro, "khoan"), dsCa: coQuyen(me?.vai_tro, "ds_ca"),
    chi: coQuyen(me?.vai_tro, "chi"), phanHoi: coQuyen(me?.vai_tro, "phan_hoi"), thePhat: coQuyen(me?.vai_tro, "the_phat"), q3Duyet: coQuyen(me?.vai_tro, "q3_duyet"), kpiNap: coQuyen(me?.vai_tro, "kpi_nap") };
}
/** Nhan vai tro cua nguoi dang dang nhap (dung cho o "vai tro" tren thanh viec) */
export function VaiTroToi() {
  const me = useContext(MeCtx);
  return <>{TEN_VAI_TRO[me?.vai_tro ?? ""] ?? me?.vai_tro ?? ""}</>;
}
