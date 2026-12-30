/** Muc "Việc chờ" phia giao dien. Vai tro, nhanh, cach dem: backend/src/lib/viecCho.ts (nguon duy nhat) */
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import { useKy } from "./ky";

export interface NhanhViec { k: string; l: string; so: number; moc: string; moc_ten: string; han: string; qua_han: boolean; hau_qua: string }
export interface VaiViec { k: string; l: string; vai_tro: string; so: number; qua_han: boolean; nhanh: NhanhViec[] }
export interface DlViec { vai: VaiViec[]; tong: number; khoa: boolean; ky_khac: { ky: string; so: number }[]; kv: string[]; kv_co_dinh: boolean; ds_kv: string[] }

/** Khu vuc dang loc, giu tren URL (?kv=MB1,MB2). Giam sat co gan khu vuc: may chu tu ap, bo qua o nay */
export function useKv() {
  const [sp, setSp] = useSearchParams(), chu = sp.get("kv") ?? "", kv = chu ? chu.split(",") : [];
  return { kv, thamSo: chu ? `&kv=${encodeURIComponent(chu)}` : "", dat: (v: string[]) => { const n = new URLSearchParams(sp); if (v.length) n.set("kv", v.join(",")); else n.delete("kv"); setSp(n, { replace: true }); } };
}
export function useViec(bat = true) {
  const { ky } = useKy(), { thamSo } = useKv();
  return useQuery({ queryKey: ["viec-cho", ky, thamSo], queryFn: () => api.get<DlViec>(`/viec-cho?ky=${ky}${thamSo}`), enabled: bat && !!ky, refetchInterval: 60_000 });
}
export const soViec = (n: number) => n.toLocaleString("vi-VN");
export const conNgay = (han: string, nay: string) => { const d = Math.round((Date.parse(han) - Date.parse(nay)) / 86_400_000); return d < 0 ? `quá hạn ${-d} ngày` : d === 0 ? "hạn hôm nay" : `còn ${d} ngày`; };
/** Cau noi sau khi luu: ky dang bat tu chay thi may tu tinh lai, khong thi phai bam tay */
export function useSauLuu(ky: string | null) {
  const q = useQuery({ queryKey: ["tu-dong", ky], queryFn: () => api.get<{ x: { bat: number } | null }>(`/ky/${ky}/tu-dong`), enabled: !!ky });
  return q.data && !q.data.x?.bat ? "Kỳ này đang tắt tự chạy, nhớ bấm Tính lại lương" : "Máy tự tính lại sau khoảng 1 phút";
}
