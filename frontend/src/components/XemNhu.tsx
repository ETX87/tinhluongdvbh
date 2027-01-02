/** Xem app nhu nguoi khac (chi Quan tri, chi xem): dai bao dang xem + tam chon nguoi / vai tro. Logic: lib/xemNhu.ts, backend lib/xemNhu.ts */
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useQuery } from "@tanstack/react-query";
import { api, loiVN } from "../api/client";
import { boDau } from "../gd/Bang";
import { TamTruot } from "../gd/ThanhTren";
import { ChonNhieu } from "./ChonNhieu";
import { docXemNhu, thoatXemNhu, xemNhu } from "../lib/xemNhu";
import { TEN_TRANG_THAI, TEN_VAI_TRO, VAI_TRO, type Me } from "../lib/quyen";

const kvChu = (s?: string | null) => (s ?? "").split(",").filter(Boolean).join(", ");
const VIEC: Record<string, string> = { "Lam luong": "mở kỳ, tính lương, chốt, gửi", "Ra cong ca": "rà công ca, km, danh sách theo ca", HCNS: "khoản trừ, kiểm bảng lương, ghi đã chi", KSNB: "thẻ phạt", B2B: "danh sách BH019, ATG", "Dao tao": "bài test, đào tạo", Duyet: "duyệt đò phà, Q3", Xem: "chỉ xem" };

/** Dai co dinh tren cung; class tren <html> de khung app nhuong cho (theme.css .dang-xem-nhu) */
export function DaiXemNhu({ me }: { me: Me }) {
  const [chon, setChon] = useState(false);
  useEffect(() => { document.documentElement.classList.add("dang-xem-nhu"); return () => document.documentElement.classList.remove("dang-xem-nhu"); }, []);
  const laNguoi = !!docXemNhu()?.startsWith("nguoi:"), vai = TEN_VAI_TRO[me.vai_tro ?? ""] ?? "chưa có vai trò", kv = me.vai_tro === "Ra cong ca" ? kvChu(me.khu_vuc) || "mọi khu vực" : "";
  return createPortal(<>
    <div className="dai-xem" role="status"><span className="chu"><span className="dt">Đang xem như: </span><b>{laNguoi ? me.ten ?? me.email : vai}</b>{laNguoi && <> · {vai}</>}{kv && <> · {kv}</>}<span className="dt"> · chỉ xem, không ghi được</span></span>
      <button onClick={() => setChon(true)}>Đổi</button><button className="ra" onClick={thoatXemNhu}>Thoát xem</button></div>
    {chon && <TamXemNhu onClose={() => setChon(false)} />}
  </>, document.body);
}

/** dang dung truoc, Quan tri sau, cho duyet / khoa cuoi */
const hang = (x: TK) => (x.trang_thai_duyet !== "Da duyet" ? 2 : x.vai_tro === "Admin" ? 1 : 0);
interface TK { email: string; ten: string | null; vai_tro: string | null; trang_thai_duyet: string; khu_vuc: string | null }
export function TamXemNhu({ onClose }: { onClose: () => void }) {
  const q = useQuery({ queryKey: ["tai-khoan", "xem-nhu"], queryFn: () => api.docThat<{ rows: TK[]; ds_kv: string[] }>("/tai-khoan") }), [tim, setTim] = useState(""), [vai, setVai] = useState<string | null>(null), [kv, setKv] = useState<string[]>([]);
  const ds = (q.data?.rows ?? []).filter((x) => !tim.trim() || boDau(`${x.ten ?? ""} ${x.email} ${TEN_VAI_TRO[x.vai_tro ?? ""] ?? ""} ${kvChu(x.khu_vuc)}`).includes(boDau(tim.trim())))
    .sort((a, b) => hang(a) - hang(b) || (a.ten ?? a.email).localeCompare(b.ten ?? b.email, "vi"));
  return (
    <TamTruot tieuDe="Xem như người khác" onClose={onClose} z={70} nutOk={vai ? `Xem như ${TEN_VAI_TRO[vai]}` : undefined} onOk={() => xemNhu(`vai:${vai}:${vai === "Ra cong ca" ? kv.join(",") : ""}`)}>
      <div className="xem-nhu">
        <p className="ghichu" style={{ marginTop: 0 }}>App hiện đúng màn hình, nút và khu vực người đó đang thấy. Chỉ xem, không ghi gì vào dữ liệu.</p>
        <h4>Chọn người</h4>
        <input className="tim" placeholder="Tìm tên, email, vai trò…" value={tim} onChange={(e) => setTim(e.target.value)} />
        {ds.map((x) => <button key={x.email} className="nguoi" onClick={() => xemNhu(`nguoi:${x.email}`)}><span><b>{x.ten ?? x.email}</b><small>{x.ten ? x.email : ""}</small></span>
          <span className="ph">{x.trang_thai_duyet === "Da duyet" ? <>{TEN_VAI_TRO[x.vai_tro ?? ""] ?? "Chưa có vai trò"}{x.vai_tro === "Ra cong ca" && ` · ${kvChu(x.khu_vuc) || "mọi khu vực"}`}</> : TEN_TRANG_THAI[x.trang_thai_duyet]} ›</span></button>)}
        {!ds.length && <p className="muted">{q.isError ? loiVN(q.error) : q.isLoading ? "Đang tải…" : "Không thấy ai. Thêm tài khoản ở Hệ thống › Tài khoản trước, người đó chưa cần đăng nhập."}</p>}
        <h4>Hoặc chọn vai trò (chưa cần có tài khoản)</h4>
        {VAI_TRO.filter((v) => v !== "Admin").map((v) => <button key={v} className={`nguoi${vai === v ? " on" : ""}`} aria-pressed={vai === v} onClick={() => setVai(vai === v ? null : v)}><b>{TEN_VAI_TRO[v]}</b><span className="ph">{VIEC[v]}</span></button>)}
        {vai === "Ra cong ca" && <label style={{ display: "block", marginTop: 8 }}>Khu vực giám sát<ChonNhieu value={kv} onChange={setKv} options={q.data?.ds_kv ?? []} placeholder="Tất cả khu vực" width="100%" /></label>}
      </div>
    </TamTruot>
  );
}
