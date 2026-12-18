import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import { BangDemo } from "../gd/Bang";
import { useThanhTren } from "../gd/ThanhTren";
import { gioDu, kyNhan, useKy } from "../lib/ky";

interface Nk { id: number; luc: string; nguoi: string; hanh_dong: string; doi_tuong: string | null; ky: string | null; truoc: string | null; sau: string | null; ly_do: string | null }

export default function NhatKy() {
  const { ky } = useKy();
  const q = useQuery({ queryKey: ["nhat-ky", ky], queryFn: () => api.get<{ rows: Nk[] }>(`/nhat-ky${ky ? `?ky=${ky}` : ""}`) });
  useThanhTren({ tieuDe: "Nhật ký", phu: ky ? kyNhan(ky) : undefined }, [ky]);
  return (
    <div className="gd-p">
      <BangDemo id="nhat-ky" dong={q.data?.rows ?? []} tieuDe="Nhật ký" khoa={(r) => r.id} soDongTrang={[20, 50, 100]} tenFile={`nhat-ky-${ky ?? "tat-ca"}`}
        cot={[
          { k: "luc", l: "Lúc", t: "date", m: "meta", v: (r) => r.luc.slice(0, 10), r: (r) => gioDu(r.luc) },
          { k: "nguoi", l: "Người", t: "set", m: "sub" },
          { k: "hanh_dong", l: "Hành động", t: "set", m: "title" },
          { k: "doi_tuong", l: "Đối tượng", t: "text" },
          { k: "truoc", l: "Trước", t: "text", r: (r) => <span className="o-gon" title={r.truoc ?? ""}>{r.truoc ?? ""}</span> },
          { k: "sau", l: "Sau", t: "text", r: (r) => <span className="o-gon" title={r.sau ?? ""}>{r.sau ?? ""}</span> },
          { k: "ly_do", l: "Lý do / ghi chú", t: "text" },
        ]}
        trong={q.isLoading ? "Đang tải…" : "Chưa có thao tác nào"} />
    </div>
  );
}
