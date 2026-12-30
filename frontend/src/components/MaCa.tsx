import { createContext, useContext, useState, type MutableRefObject } from "react";
import { useLocation, useNavigate } from "react-router-dom";

/** Cac dong dang hien cua bang bao quanh (sau loc / sap xep): mo 1 ca xong bam Ca sau / Ca truoc di dung thu tu nay */
export const DongHien = createContext<MutableRefObject<any[]> | null>(null);
const KHOA = "ca-dang-duyet";
export const dsCaDuyet = (): { ids: string[]; ve: string } => { try { return JSON.parse(sessionStorage.getItem(KHOA) ?? "") ?? { ids: [], ve: "" }; } catch { return { ids: [], ve: "" }; } };

/** Nut sao chep canh moi ma / ID: chep dung ma, khong mo dong */
export function NutChep({ ma }: { ma: string }) {
  const [xong, setXong] = useState(false);
  return <button className={`chep${xong ? " ok" : ""}`} title={`Sao chép ${ma}`} aria-label={`Sao chép ${ma}`} onClick={(e) => { e.stopPropagation(); e.preventDefault();
    navigator.clipboard.writeText(ma).then(() => { setXong(true); setTimeout(() => setXong(false), 1200); }).catch(() => {}); }}>{xong ? "✓" : "⧉"}</button>;
}
export const duongCa = (id: string, ky: string | null) => `/ca/${encodeURIComponent(id)}${ky ? `?ky=${ky}` : ""}`;

/** Ma ca: bam mo trang ca, kem nut sao chep */
export function MaCa({ id, ky }: { id: string; ky: string | null }) {
  const nav = useNavigate(), loc = useLocation(), ds = useContext(DongHien), to = duongCa(id, ky);
  return <span className="maca"><a href={to} onClick={(e) => { e.stopPropagation(); if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; e.preventDefault();
    const ids = [...new Set((ds?.current ?? []).map((r) => String(r.id ?? r.ma ?? "")).filter(Boolean))].slice(0, 5000);
    try { sessionStorage.setItem(KHOA, JSON.stringify({ ids, ve: loc.pathname + loc.search })); } catch { /* day bo nho: chi mat nut Ca sau */ }
    nav(to); }}>{id}</a><NutChep ma={id} /></span>;
}
