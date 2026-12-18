/**
 * MAU MAIL (dot S2, 2026-12-18): tam tinh tram (de nghi xuat hoa don, buoc B33) + phieu luong CTV / Tram (buoc B41).
 * HTML inline style (doc tot tren dien thoai / Gmail), moi gia tri qua esc(). So lieu lay tu luong_nguoi.ket_qua (lib/tinhLuong.ts COT_LUONG).
 */
import { hanMoc, kyCong } from "./ky";
import type { DongTamTinh } from "./tamTinh";
import { DAI_KM, NHOM_BK, type BangKeNguoi } from "./bangKe";

export const LOAI_MAIL: Record<string, string> = { tam_tinh_tram: "Tạm tính trạm (đề nghị xuất hoá đơn)", phieu_luong: "Phiếu lương CTV / Trạm", thu: "Mail thử" };
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const tien = (n: unknown) => `${Math.round(Number(n || 0)).toLocaleString("vi-VN")} đ`;
const kyTruoc = (ky: string) => kyCong(ky, -1);
const tienDau = (n: number) => `${n >= 0 ? "+ " : "− "}${Math.round(Math.abs(n)).toLocaleString("vi-VN")} đ`;
const thang = (ky: string) => `${ky.slice(4)}/${ky.slice(0, 4)}`;
const ngay = (s: string) => `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}`;

function khung(tieuDe: string, chao: string, bang: [string, string, boolean?][], cuoi: string, them = "", link?: string, nutLink = "Xem chi tiết & phản hồi") {
  const dong = bang.map(([a, b, dam]) =>
    `<tr><td style="padding:7px 0;color:#515154;border-bottom:1px solid #f0f0f3">${esc(a)}</td>` +
    `<td style="padding:7px 0;text-align:right;border-bottom:1px solid #f0f0f3;${dam ? "font-weight:700;color:#1d1d1f;font-size:16px" : "color:#1d1d1f"}">${esc(b)}</td></tr>`).join("");
  return `<!doctype html><html><body style="margin:0;background:#f5f5f7;font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif">
<div style="max-width:560px;margin:0 auto;padding:20px 14px">
<div style="background:#fff;border-radius:18px;padding:20px 20px 12px;box-shadow:0 6px 20px rgba(0,0,0,.06)">
<div style="font-size:12px;font-weight:600;letter-spacing:.06em;color:#5856d6;text-transform:uppercase">Trung tâm Bảo hành 3T</div>
<h2 style="margin:6px 0 10px;font-size:20px;color:#1d1d1f">${esc(tieuDe)}</h2>
<p style="margin:0 0 12px;color:#3a3a3c;font-size:14px;line-height:1.5">${chao}</p>
<table style="width:100%;border-collapse:collapse;font-size:14px">${dong}</table>
${link && /^https:\/\//.test(link) ? `<p style="margin:16px 0 4px;text-align:center"><a href="${esc(link)}" style="display:inline-block;background:#5856d6;color:#fff;text-decoration:none;font-weight:600;font-size:15px;padding:11px 22px;border-radius:999px">${esc(nutLink)}</a></p>` : ""}${them}<p style="margin:14px 0 6px;color:#3a3a3c;font-size:13.5px;line-height:1.55">${cuoi}</p>
</div>
<p style="text-align:center;color:#86868b;font-size:11.5px;margin:12px 0 0">Mail gửi tự động từ App Tính lương BO Bảo hành. Thắc mắc vui lòng trả lời trực tiếp mail này.</p>
</div></body></html>`;
}

export interface NguoiMail { ktv_id: string; ten: string | null; loai: string | null; kq: Record<string, any>; tt?: DongTamTinh[]; bk?: BangKeNguoi; link?: string }

/** Bang ke loc nuoc theo nhom cong viec x khoang km (lib/bangKe.ts) - chi cac o co ca. Tien = truoc KPI (di chuyen + cong + ho tro thoi tiet). */
function bangKeHtml(bk?: BangKeNguoi) {
  if (!bk || !bk.tong_ca) return "";
  const td = "padding:5px 0;border-bottom:1px solid #f0f0f3", tdR = `${td};text-align:right`;
  let dong = "";
  for (const n of NHOM_BK) {
    const [so, t] = bk.tong[n.k];
    if (!so) continue;
    dong += `<tr><td style="${td};font-weight:600;color:#1d1d1f;padding-top:9px">${esc(n.l)}</td><td style="${tdR};font-weight:600;padding-top:9px">${so} ca</td><td style="${tdR};font-weight:600;padding-top:9px">${tien(t)}</td></tr>`;
    for (const dk of DAI_KM) {
      const o = bk.o[n.k][dk];
      if (o?.[0]) dong += `<tr><td style="${td};color:#6e6e73;padding-left:12px">${esc(dk)}</td><td style="${tdR};color:#515154">${o[0]}</td><td style="${tdR};color:#515154">${tien(o[1])}</td></tr>`;
    }
  }
  return `<h3 style="margin:16px 0 4px;font-size:15px;color:#1d1d1f">Chi tiết ca lọc nước theo nhóm và khoảng cách</h3>
<p style="margin:0 0 6px;color:#6e6e73;font-size:12.5px">Tiền trước KPI (di chuyển + công + hỗ trợ thời tiết). Ca mang về bảo hành: ${bk.ca_mang_ve} · ca được cộng tiền vận chuyển: ${bk.ca_van_chuyen}.</p>
<table style="width:100%;border-collapse:collapse;font-size:13px">${dong}
<tr><td style="${td};font-weight:700;padding-top:9px">Tổng tiền trước KPI</td><td style="${tdR};font-weight:700;padding-top:9px">${bk.tong_ca} ca</td><td style="${tdR};font-weight:700;padding-top:9px">${tien(bk.tien_truoc_kpi)}</td></tr></table>`;
}

/**
 * Tam tinh tram: so de nghi xuat hoa don = tam tinh thang N + chenh lech thang N-1 (chuan - tam tinh), tach loc nuoc / dieu hoa.
 * Nguon so: lib/tamTinh.ts (giong cot U..Y sheet "Bang tong hop cac thang").
 */
export function mauTamTinh(ky: string, n: NguoiMail) {
  const ds = n.tt ?? [];
  const nhom = (l: "LN" | "DH") => ds.find((d) => d.loai === l);
  const bang: [string, string, boolean?][] = [];
  for (const [l, ten] of [["LN", "Lọc nước"], ["DH", "Điều hoà"]] as const) {
    const d = nhom(l);
    if (!d) continue;
    const pt = Math.round(d.thue_suat * 100);
    bang.push([`— ${ten} —`, ""]);
    if (l === "LN" && n.kq.so_ca != null) bang.push(["Số ca", String(n.kq.so_ca)]);
    if (l === "DH" && n.kq.dh_so_ca != null) bang.push(["Số ca", String(n.kq.dh_so_ca)]);
    bang.push([`Tạm tính tháng ${thang(ky)} (trước VAT)`, tien(d.tam_tinh.truoc_vat)]);
    if (Math.abs(d.chenh.truoc_vat) >= 0.5) bang.push([`Chênh lệch tháng ${thang(kyTruoc(ky))} (chuẩn − tạm tính, trước VAT)`, tienDau(d.chenh.truoc_vat)]);
    bang.push(["Tổng trước VAT", tien(d.de_nghi.truoc_vat)], [Math.round(d.de_nghi.vat) ? `VAT (${pt}%)` : "VAT", tien(d.de_nghi.vat)], [`Giá trị xuất hoá đơn ${ten.toLowerCase()}`, tien(d.de_nghi.sau_vat), true],
      ["Các khoản giảm trừ", `− ${tien(d.de_nghi.giam_tru)}`], ["Thực nhận dự kiến", tien(d.de_nghi.thuc_linh)]);
  }
  const hoaDon = ds.reduce((s, d) => s + d.de_nghi.sau_vat, 0), thucNhan = ds.reduce((s, d) => s + d.de_nghi.thuc_linh, 0);
  if (ds.length > 1) bang.push(["TỔNG GIÁ TRỊ XUẤT HOÁ ĐƠN", tien(hoaDon), true], ["TỔNG THỰC NHẬN DỰ KIẾN", tien(thucNhan), true]);
  return {
    tieu_de: `[3T] Tạm tính tháng ${thang(ky)} — đề nghị xuất hoá đơn ${tien(hoaDon)} · ${n.ten ?? n.ktv_id}`,
    html: khung(`Tạm tính tháng ${thang(ky)}`, `Kính gửi <b>${esc(n.ten ?? n.ktv_id)}</b> (${esc(n.ktv_id)}),<br>Trung tâm gửi bảng tạm tính tháng ${thang(ky)}. Đề nghị trạm xuất hoá đơn theo <b>giá trị xuất hoá đơn</b> dưới đây:`, bang,
      `Số liệu là <b>tạm tính</b>. Phần chênh lệch giữa số chuẩn và số tạm tính tháng này sẽ được cộng / trừ vào tạm tính tháng sau. ` +
      `Đồng ý hoặc phản hồi sai lệch bằng nút phía trên trước hết ngày <b>${ngay(hanMoc(ky, 9))}</b>; sau khi xuất hoá đơn, vui lòng khai số hoá đơn tại đó.`, bangKeHtml(n.bk), n.link, "Đồng ý / phản hồi · khai hoá đơn"),
  };
}

/** Phieu luong CTV / Tram */
export function mauPhieuLuong(ky: string, n: NguoiMail) {
  const k = n.kq, tram = n.loai === "3. Trạm";
  const bang: [string, string, boolean?][] = [
    ["KPI", k.kpi == null ? "—" : `${Math.round(Number(k.kpi) * 10000) / 100}%`], ["Số ca lọc nước / điều hoà", `${k.so_ca ?? 0} / ${k.dh_so_ca ?? 0}`],
    ["Công ca sau KPI", tien(k.cong_ca_sau_kpi)], ["Di chuyển sau KPI", tien(k.di_chuyen_sau_kpi)], ["Thưởng hoàn thành sớm", tien(k.thuong_som)],
    ...(Number(k.q3) ? [["Q3", tien(k.q3)] as [string, string]] : []),
    ...(Number(k.truy_linh_thue) || Number(k.truy_linh_khong_thue) ? [["Truy lĩnh", tien(Number(k.truy_linh_thue || 0) + Number(k.truy_linh_khong_thue || 0))] as [string, string]] : []),
    ["Tổng trước thuế", tien(k.tong_truoc_thue), true],
    tram ? [`VAT (${Math.round(Number(k.vat_ty_le || 0) * 100)}%)`, tien(k.vat)] : ["Thuế TNCN", `− ${tien(k.tncn)}`],
    ["Các khoản giảm trừ", `− ${tien(k.tong_giam_tru)}`],
    ["Thực lĩnh lọc nước", tien(k.thuc_linh)],
    ...(Number(k.dh_so_ca) ? [["Thực lĩnh điều hoà", tien(k.dh_thuc_linh)] as [string, string]] : []),
    ["TỔNG THỰC LĨNH", tien(k.tong_thuc_linh), true],
  ];
  return {
    tieu_de: `[3T] Phiếu lương tháng ${thang(ky)} · ${n.ten ?? n.ktv_id}`,
    html: khung(`Phiếu lương tháng ${thang(ky)}`, `Kính gửi <b>${esc(n.ten ?? n.ktv_id)}</b> (${esc(n.ktv_id)}),<br>Trung tâm gửi phiếu lương tháng ${thang(ky)} đã được duyệt:`, bang,
      `Nếu có thắc mắc, vui lòng khiếu nại bằng nút phía trên trước hết ngày <b>${ngay(hanMoc(ky, 14))}</b>. Quá hạn không phản hồi được coi như đồng ý với số liệu.` +
      (tram ? " Trạm vui lòng gửi hoá đơn theo tổng trước thuế + VAT." : ""), bangKeHtml(n.bk), n.link, "Xem chi tiết · khiếu nại"),
  };
}

export const mauThu = (email: string) => ({
  tieu_de: "[3T] Mail thử — App Tính lương",
  html: khung("Mail thử", `Gửi tới <b>${esc(email)}</b> để kiểm tra kết nối hộp thư gửi.`, [["Trạng thái", "Kết nối Gmail hoạt động", true]], "Nếu anh/chị nhận được mail này, App Tính lương đã gửi mail tự động được."),
});
