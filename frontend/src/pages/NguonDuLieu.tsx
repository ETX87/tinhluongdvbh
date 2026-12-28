import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import { BangDemo } from "../gd/Bang";
import { useThanhTren } from "../gd/ThanhTren";
import { gioDu, kyNhan } from "../lib/ky";

interface Truong { truong: string; buoc: string; cot_dvbh: string; co: "co" | "mot_phan" | "chua"; ghi_chu: string }
interface Log { id: number; ky: string | null; nguon: string; luc: string; boi: string; so_dong: number | null; ket_qua: string | null }
const TEN_CO = { co: "Có sẵn", mot_phan: "Một phần", chua: "Chưa có" } as const;

/** Ket qua S0: truong can cho tinh luong <-> cot DVBH, + lich su lay du lieu. */
export default function NguonDuLieu() {
  const q = useQuery({ queryKey: ["nguon"], queryFn: () => api.get<{ truong: Truong[]; co_khoa_dvbh: boolean; log: Log[] }>("/nguon-du-lieu") });
  useThanhTren({ tieuDe: "Nguồn dữ liệu" }, []);
  const t = q.data?.truong ?? [];
  const dem = (k: Truong["co"]) => t.filter((x) => x.co === k).length;
  return (
    <div className="gd-p">
      <div className="card ghichu" style={{ marginBottom: 10 }}>
        <b>Cổng DVBH cho app lương:</b> {q.data?.co_khoa_dvbh ? "đã có khoá" : "chưa có khoá"} · cổng <code>GET /api/partner/tinh-luong/ca</code>. Lấy ca ở màn Tiến độ kỳ. Kỳ đối chứng T10 nạp từ file Excel làm tay. · Trường cần: <b>{dem("co")}</b> có sẵn · <b>{dem("mot_phan")}</b> một phần · <b className="so-duong">{dem("chua")}</b> chưa có.
      </div>
      <BangDemo id="truong-can" dong={t} tieuDe="Trường cần cho tính lương" khoa={(r) => r.truong}
        cot={[
          { k: "truong", l: "Trường cần", t: "text", m: "title", r: (r) => <b>{r.truong}</b> },
          { k: "buoc", l: "Dùng cho bước", t: "text", m: "sub" },
          { k: "co", l: "Trong DVBH", t: "set", m: "badge", v: (r) => TEN_CO[r.co],
            r: (r) => <span className={`badge ${r.co === "co" ? "b-ok" : r.co === "mot_phan" ? "b-warn" : "b-err"}`}>{TEN_CO[r.co]}</span> },
          { k: "cot_dvbh", l: "Cột DVBH", t: "text", r: (r) => <code style={{ fontSize: 12 }}>{r.cot_dvbh}</code> },
          { k: "ghi_chu", l: "Ghi chú / việc cần làm", t: "text" },
        ]}
        trong={q.isLoading ? "Đang tải…" : "—"} />
      <div style={{ height: 12 }} />
      <BangDemo id="dong-bo-log" lenTren={false} dong={q.data?.log ?? []} tieuDe="Lịch sử lấy dữ liệu" khoa={(r) => r.id}
        cot={[
          { k: "luc", l: "Lúc", t: "date", v: (r) => r.luc.slice(0, 10), r: (r) => gioDu(r.luc), m: "title" },
          { k: "ky", l: "Kỳ", t: "set", v: (r) => (r.ky ? kyNhan(r.ky) : "") },
          { k: "nguon", l: "Nguồn", t: "set", v: (r) => (r.nguon === "excel" ? "File Excel" : r.nguon === "linhkien" ? "Linh kiện" : "DVBH") },
          { k: "so_dong", l: "Số dòng", t: "num", al: "r", m: "amt" },
          { k: "ket_qua", l: "Kết quả", t: "set", m: "badge", v: (r) => r.ket_qua ?? "" },
          { k: "boi", l: "Bởi", t: "set", m: "meta" },
        ]}
        trong="Chưa lấy dữ liệu lần nào" />
    </div>
  );
}
