import { Link, useNavigate, useParams, useLocation } from "react-router-dom";
import { BangDemo } from "../gd/Bang";
import { useThanhTren } from "../gd/ThanhTren";
import { ChonNhieu } from "../components/ChonNhieu";
import { kyNhan, ngayDu, useKy } from "../lib/ky";
import { conNgay, soViec, useKv, useViec, type NhanhViec } from "../lib/viec";
import RaSoat from "./RaSoat";
import DsCa from "./DsCa";
import Kpi from "./Kpi";
import NhanSu from "./NhanSu";
import PhanHoi from "./PhanHoi";
import ThePhat from "./ThePhat";
import DoPha from "./DoPha";
import Q3DoanhThu from "./Q3DoanhThu";
import Khoan from "./Khoan";
import ChiTra from "./ChiTra";
import TienDoKy from "./TienDoKy";
import TaiKhoan from "./TaiKhoan";

/** Nhanh viec -> man xu ly. Man dung chung voi muc Ky luong, chi loc san dung viec */
export function ViecNhanh({ quanTri }: { quanTri: boolean }) {
  const { nhanh = "" } = useParams(), { data } = useViec(), v = data?.vai.find((x) => x.nhanh.some((n) => n.k === nhanh)), n = v?.nhanh.find((x) => x.k === nhanh);
  const ten = v && n ? `${v.l} · ${n.l}` : "Việc chờ";
  switch (nhanh) {
    case "cong_ca": case "nap_gas": case "dieu_hoa": case "km": case "doanh_thu": return <RaSoat key={nhanh} viec={nhanh} ten={ten} />;
    case "danh_sach": return <DsCa key="nghi" nghiTruoc ten={ten} />;
    case "bh019": return <DsCa key="bh019" ten={ten} />;
    case "bai_test": case "dao_tao": return <Kpi key={nhanh} viec={nhanh} ten={ten} />;
    case "nguoi_la": case "loai_nguoi": return <NhanSu key={nhanh} viec={nhanh} ten={ten} />;
    case "phan_hoi": return <PhanHoi />;
    case "the_phat": return <ThePhat />;
    case "do_pha": return <DoPha />;
    case "q3_co": case "q3_duyet": return <Q3DoanhThu />;
    case "khoan_hcns": return <Khoan />;
    case "chi_tra": return <ChiTra />;
    case "loi_may": case "moc_lam_luong": case "moc_hcns": return <TienDoKy />;
    case "tai_khoan": return quanTri ? <TaiKhoan /> : <div className="gd-p"><div className="empty">Việc này của Quản trị.</div></div>;
    default: return <ViecTong />;
  }
}

type Dong = NhanhViec & { vai: string };
/** Tat ca viec cho, xep theo luong xu ly cua ky (moc M1 -> M8) */
export default function ViecTong() {
  const { ky, homNay } = useKy(), { data, isLoading } = useViec(), { kv, dat } = useKv(), nav = useNavigate(), loc = useLocation();
  useThanhTren({ tieuDe: "Tất cả việc chờ", phu: ky ? kyNhan(ky) + (data?.khoa ? " · đã khoá" : "") : undefined,
    sau: data && !data.kv_co_dinh ? <ChonNhieu value={kv} onChange={dat} options={data.ds_kv} placeholder="Khu vực giám sát" width={170} /> : undefined }, [ky, data?.khoa, data?.kv_co_dinh, kv.join()]);
  const dong: Dong[] = (data?.vai ?? []).flatMap((v) => v.nhanh.filter((n) => n.so).map((n) => ({ ...n, vai: v.l }))).sort((a, b) => a.moc_ten.localeCompare(b.moc_ten) || b.so - a.so);
  return (
    <div className="gd-p">
      {data?.kv_co_dinh && <p className="ghichu" style={{ margin: "0 2px 8px" }}>Bạn đang xem ca của khu vực <b>{data.kv.join(", ")}</b>. Quản trị đổi khu vực ở màn Tài khoản.</p>}
      {data?.khoa && <p className="ghichu" style={{ margin: "0 2px 8px" }}>🔒 {kyNhan(ky!)} đã khoá nên không còn việc chờ. Chỉ Quản trị bỏ khoá được, ở Kỳ lương › Tiến độ kỳ.</p>}
      {!!data?.ky_khac.length && <p className="ghichu" style={{ margin: "0 2px 8px" }}>Kỳ khác còn ca chờ xem: {data.ky_khac.map((x, i) => <span key={x.ky}>{i ? " · " : ""}<Link className="lnk" to={`/viec?ky=${x.ky}`}>{kyNhan(x.ky)} ({soViec(x.so)})</Link></span>)}</p>}
      <BangDemo<Dong> id="viec-tong" dong={dong} tieuDe="Việc chờ" khoa={(r) => r.k} bam={(r) => nav(`/viec/${r.k}${loc.search}`)} tenFile={`viec-cho-${ky}`}
        cot={[
          { k: "moc_ten", l: "Bước trong luồng", t: "set", m: "meta" },
          { k: "l", l: "Việc", t: "text", m: "title", r: (r) => <b>{r.l}</b> },
          { k: "vai", l: "Vai trò", t: "set", m: "sub" },
          { k: "so", l: "Đang chờ", t: "num", al: "r", m: "amt", r: (r) => <b>{soViec(r.so)}</b> },
          { k: "han", l: "Hạn", t: "date", m: "badge", r: (r) => <span className={`badge ${r.qua_han ? "b-err" : "b-warn"}`} title={`Hạn ${ngayDu(r.han)}`}>{homNay ? conNgay(r.han, homNay) : ngayDu(r.han)}</span> },
          { k: "hau_qua", l: "Không làm thì sao", t: "text", m: "meta" },
        ]}
        trong={isLoading ? "Đang tải…" : "Hết việc chờ. Máy đã tính xong, không ai phải làm gì thêm"} />
      <p className="ghichu" style={{ margin: "8px 2px 0" }}>Việc chờ không chặn lương: máy vẫn tính theo số hiện có, ai bổ sung xong thì máy tự tính lại. 1 ca có thể vướng nhiều lý do nên cộng các dòng của Giám sát có thể lớn hơn số ở menu (số ở menu chỉ đếm mỗi ca 1 lần).</p>
    </div>
  );
}
