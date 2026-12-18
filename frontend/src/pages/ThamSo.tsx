import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import { BangDemo, type CotBang } from "../gd/Bang";
import { useThanhTren } from "../gd/ThanhTren";
import { gioDu, kyNhan, tien } from "../lib/ky";

interface PhienBan { ky_hieu_luc: string; nguon: string | null; nap_luc: string; nap_boi: string; ghi_chu: string | null; so_ma: number; so_tieu_chuan: number }
interface MaDv { ma: string; ma_3t: string | null; thiet_bi: string | null; doi_tac: string | null; ma_doi_tac: string | null; nhom_tb: string | null; dich_vu: string | null;
  su_vu_1: string | null; su_vu_2: string | null; dvt: string | null; ghi_chu: string | null; don_gia: Record<string, number> }
interface TieuChuan { id: number; san_pham: string; san_pham_goc: string | null; hang: string | null; nhom_hang: string | null; dhkk: string | null; tinh_dt: string | null;
  nhom_tb_doi_tac: string | null; nhom_tb_3t: string | null; thiet_bi_3t: string | null; dich_vu: string | null; su_vu_1: string | null; ma_dv: string | null;
  he_so_thuong: number | null; cong_ca_ctv: number | null; thang_phan_loai: string | null; ghi_chu: string | null }

/** Chon phien ban tham so (?pb=YYYYMM) - mac dinh moi nhat. */
function usePhienBan() {
  const [sp, setSp] = useSearchParams();
  const q = useQuery({ queryKey: ["tham-so"], queryFn: () => api.get<{ ds: PhienBan[] }>("/tham-so") });
  const ds = q.data?.ds ?? [];
  const pb = sp.get("pb") ?? ds[0]?.ky_hieu_luc ?? null;
  const chon = (
    <span className="kychon gd-p">
      <select value={pb ?? ""} onChange={(e) => { const n = new URLSearchParams(sp); n.set("pb", e.target.value); setSp(n, { replace: true }); }} title="Phiên bản tham số (hiệu lực từ kỳ)">
        {ds.map((x) => <option key={x.ky_hieu_luc} value={x.ky_hieu_luc}>Tham số từ {kyNhan(x.ky_hieu_luc).replace("Kỳ ", "")}</option>)}
      </select>
    </span>
  );
  return { pb, ds, row: ds.find((x) => x.ky_hieu_luc === pb), chon };
}
const gon = (s: string | null) => <span className="o-gon" title={s ?? ""}>{s ?? ""}</span>;
const so = (n: number | null | undefined) => (n == null ? "" : Number(n).toLocaleString("vi-VN"));

export function MaDichVu() {
  const { pb, row, chon } = usePhienBan();
  const q = useQuery({ queryKey: ["ma-dv", pb], queryFn: () => api.get<{ rows: MaDv[]; don_gia_nhan: [string, string][] }>(`/tham-so/ma-dich-vu?ky=${pb}`), enabled: !!pb });
  useThanhTren({ tieuDe: "Mã dịch vụ & đơn giá", truoc: chon }, [pb, row?.ky_hieu_luc]);
  const nhan = q.data?.don_gia_nhan ?? [];
  const HIEN = new Set(["gia_san_hn", "gia_san_hcm", "b2b_ctv_hn_cong", "b2b_ctv_hn_thuong"]);
  const cot: CotBang<MaDv>[] = [
    { k: "ma", l: "Mã DV", t: "text", m: "title" },
    { k: "ma_3t", l: "Mã 3T", t: "text" },
    { k: "nhom_tb", l: "Nhóm thiết bị", t: "set", v: (r) => r.nhom_tb ?? "" },
    { k: "thiet_bi", l: "Thiết bị", t: "text", m: "sub", r: (r) => gon(r.thiet_bi) },
    { k: "dich_vu", l: "Dịch vụ", t: "set", m: "badge", v: (r) => r.dich_vu ?? "" },
    { k: "su_vu_1", l: "Nhóm sự vụ cấp 1", t: "text", r: (r) => gon(r.su_vu_1) },
    { k: "su_vu_2", l: "Nhóm sự vụ cấp 2", t: "text", r: (r) => gon(r.su_vu_2) },
    { k: "doi_tac", l: "Đối tác", t: "set", v: (r) => r.doi_tac ?? "" },
    { k: "dvt", l: "ĐVT", t: "set", v: (r) => r.dvt ?? "" },
    ...nhan.map(([k, l]): CotBang<MaDv> => ({ k: "dg_" + k, l, t: "num", al: "r", v: (r) => r.don_gia[k] ?? null as any, r: (r) => so(r.don_gia[k]) })),
    { k: "ghi_chu", l: "Ghi chú", t: "text", r: (r) => gon(r.ghi_chu) },
  ];
  return (
    <div className="gd-p">
      {row && <p className="ghichu" style={{ margin: "0 2px 8px" }}>Phiên bản hiệu lực từ <b>{kyNhan(row.ky_hieu_luc)}</b> · {row.so_ma} mã · nạp {gioDu(row.nap_luc)} bởi {row.nap_boi} · nguồn: {row.nguon}</p>}
      <BangDemo id="ma-dv" cot={cot} dong={q.data?.rows ?? []} tieuDe="Mã dịch vụ" khoa={(r) => r.ma} soDongTrang={[20, 50, 100, 500]} tenFile={`ma-dich-vu-${pb}`}
        anMacDinh={["ma_3t", "su_vu_2", "doi_tac", "ghi_chu", ...nhan.filter(([k]) => !HIEN.has(k)).map(([k]) => "dg_" + k)]}
        trong={q.isLoading ? "Đang tải…" : "Chưa có tham số — chạy scripts/nap_t10.py"} />
    </div>
  );
}

export function MaTieuChuan() {
  const { pb, row, chon } = usePhienBan();
  const q = useQuery({ queryKey: ["ma-tc", pb], queryFn: () => api.get<{ rows: TieuChuan[] }>(`/tham-so/ma-tieu-chuan?ky=${pb}`), enabled: !!pb });
  useThanhTren({ tieuDe: "Mã tiêu chuẩn", truoc: chon }, [pb]);
  const cot: CotBang<TieuChuan>[] = [
    { k: "san_pham", l: "Sản phẩm", t: "text", m: "title", r: (r) => gon(r.san_pham) },
    { k: "san_pham_goc", l: "Tên gốc SP", t: "text", r: (r) => gon(r.san_pham_goc) },
    { k: "hang", l: "Hãng", t: "set", v: (r) => r.hang ?? "" },
    { k: "nhom_hang", l: "Nhóm hãng", t: "set", v: (r) => r.nhom_hang ?? "" },
    { k: "dhkk", l: "ĐHKK", t: "set", v: (r) => r.dhkk ?? "" },
    { k: "tinh_dt", l: "Tính doanh thu", t: "set", v: (r) => r.tinh_dt ?? "" },
    { k: "nhom_tb_doi_tac", l: "Nhóm TB (đối tác)", t: "set", v: (r) => r.nhom_tb_doi_tac ?? "" },
    { k: "nhom_tb_3t", l: "Nhóm TB (3T)", t: "set", v: (r) => r.nhom_tb_3t ?? "" },
    { k: "thiet_bi_3t", l: "Thiết bị (3T)", t: "set", v: (r) => r.thiet_bi_3t ?? "" },
    { k: "dich_vu", l: "Dịch vụ", t: "set", m: "badge", v: (r) => r.dich_vu ?? "" },
    { k: "su_vu_1", l: "Nhóm sự vụ cấp 1", t: "set", v: (r) => r.su_vu_1 ?? "" },
    { k: "ma_dv", l: "Mã DV", t: "text", m: "sub" },
    { k: "he_so_thuong", l: "Hệ số thưởng", t: "num", al: "r", r: (r) => so(r.he_so_thuong) },
    { k: "cong_ca_ctv", l: "Công ca CTV", t: "num", al: "r", m: "amt", r: (r) => tien(r.cong_ca_ctv) },
    { k: "thang_phan_loai", l: "Tháng phân loại", t: "set", v: (r) => r.thang_phan_loai ?? "" },
    { k: "ghi_chu", l: "Ghi chú", t: "text", r: (r) => gon(r.ghi_chu) },
  ];
  return (
    <div className="gd-p">
      {row && <p className="ghichu" style={{ margin: "0 2px 8px" }}>Khoá ghép mã: <b>Tên gốc SP + Dịch vụ + Nhóm sự vụ cấp 1</b> → Mã DV · {row.so_tieu_chuan} dòng · hiệu lực từ {kyNhan(row.ky_hieu_luc)}</p>}
      <BangDemo id="ma-tc" cot={cot} dong={q.data?.rows ?? []} tieuDe="Mã tiêu chuẩn" khoa={(r) => r.id} soDongTrang={[20, 50, 100, 500]} tenFile={`ma-tieu-chuan-${pb}`}
        anMacDinh={["san_pham_goc", "nhom_hang", "dhkk", "tinh_dt", "nhom_tb_doi_tac", "thang_phan_loai", "ghi_chu"]}
        trong={q.isLoading ? "Đang tải…" : "Chưa có mã tiêu chuẩn"} />
    </div>
  );
}
