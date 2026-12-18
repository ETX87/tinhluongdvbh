/** Ky luong phia giao dien. Quy tac ky + moc: backend/src/lib/ky.ts (nguon duy nhat - backend tra san moc + han). */
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { api } from "../api/client";

export interface MocKy { k: string; l: string; vai_tro?: string[]; han: string; xong_luc: string | null; xong_boi: string | null; ghi_chu: string | null; qua_han: boolean }
export interface KyRow {
  ky: string; tham_so_ky: string | null; mo_luc: string; mo_boi: string; ghi_chu: string | null;
  so_ca: number; so_nguoi: number; dong_bo_luc: string | null; nguon: string | null; moc: MocKy[]; moc_dang: string | null;
}

export const kyNhan = (k: string) => `Kỳ ${k.slice(4)}/${k.slice(0, 4)}`;
export function kyCong(ky: string, d: number) {
  let y = +ky.slice(0, 4), m = +ky.slice(4) + d;
  while (m > 12) { m -= 12; y++; } while (m < 1) { m += 12; y--; }
  return `${y}${String(m).padStart(2, "0")}`;
}
export const ngayNgan = (s?: string | null) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}` : "—");
export const ngayDu = (s?: string | null) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : "—");
export const gioDu = (s?: string | null) => (s ? `${ngayDu(s)} ${s.slice(11, 16)}` : "—");
export const tien = (n: number | null | undefined) => Math.round(Number(n || 0)).toLocaleString("vi-VN");

/** Ky dang xem - luu tren URL (?ky=YYYYMM) de giu khi chuyen man / gui link. */
export function useKy() {
  const [sp, setSp] = useSearchParams();
  const q = useQuery({ queryKey: ["ky"], queryFn: () => api.get<{ ds: KyRow[]; mac_dinh: string; hom_nay: string }>("/ky") });
  const ky = sp.get("ky") ?? q.data?.mac_dinh ?? null;
  const dat = (k: string | null) => {
    const n = new URLSearchParams(sp);
    if (k) n.set("ky", k); else n.delete("ky");
    setSp(n, { replace: true });
  };
  const ds = q.data?.ds ?? [];
  const row = ds.find((x) => x.ky === ky);
  return { ky, dat, ds, row, homNay: q.data?.hom_nay, tai: q.isLoading };
}

/** O chon ky (che do xem - chon 1) dat tren thanh tren */
export function ChonKy() {
  const { ky, dat, ds, row } = useKy();
  if (!ky) return null;
  const co = ds.some((x) => x.ky === ky) ? ds : [{ ky } as KyRow, ...ds];
  const dang = row?.moc.find((m) => m.k === row.moc_dang);
  return (
    <span className="kychon gd-p">
      <select value={ky} onChange={(e) => dat(e.target.value)} title="Kỳ lương = tháng ca hoàn thành">
        {co.map((x) => <option key={x.ky} value={x.ky}>{kyNhan(x.ky)}</option>)}
      </select>
      <span className={`tt ${!row ? "" : row.moc_dang ? "mo" : "chot"}`}>{!row ? "Chưa mở" : dang ? dang.l : "Đã khoá"}</span>
    </span>
  );
}
