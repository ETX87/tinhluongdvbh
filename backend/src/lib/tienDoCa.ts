/**
 * TIEN DO 1 CA: 8 buoc, moi buoc noi ro may chot / nguoi chot / can xem / thieu (BRD thiet-ke/viec-theo-vai-tro.html buoc 3).
 * Nguon dinh nghia DUY NHAT cua trang thai buoc. "Can xem" / "thieu" va ket luan lay tu lib/ketLuanCa.ts (dung DK_CA cua muc Việc chờ) -> trang ca, bang Ca trong ky va menu khong bao gio noi khac nhau. Chi doc, khong tinh lai tien.
 */
import { hanApDung, hanMoc, MOC, nowVN } from "./ky";
import { DK_CA, tachKv, type NhanhCa } from "./viecCho";
import { buocTon, COT_CO, FROM_CO, KET_LUAN, ketLuan, tenBuoc, type CoCa } from "./ketLuanCa";
import { chamBaoLau, SO_BUOC, TEN_VAI } from "./quyTrinh";
import { gioKpi, napBangKpi } from "./kpiNguon";
import { daNhapTay } from "./danhSachCa";
import { LOAI_NGUOI } from "./nhanSu";

/** may = may chot · tay = nguoi chot · cho = can nguoi xem · thieu = thieu so, chua tinh duoc · chua = chua toi / khong ap dung */
export type TtBuoc = "may" | "tay" | "cho" | "thieu" | "chua";
export interface BuocCa { k: string; l: string; tt: TtBuoc; tom: string; dong: [string, string][]; boi: string | null; luc: string | null; ly_do: string | null; viec: string | null;
  /** so buoc trong So quy trinh (1.1, 2.4…); cham = lam xong sau han / may chot thay */ so: string; cham: string | null }
/** 1 buoc con ton: vi sao, ai giu, han, cham bao lau */
export interface TonCa { k: string; so: string; l: string; tt: "cho" | "thieu" | "chua"; vi_sao: string; giu: string; han: string; cham: string | null }
const SO_CUA: Record<string, string> = { lay_ca: "1.1", nguoi: "1.2", km: "2.1", cong_ca: "2.2", danh_sach: "2.3", kpi: "2.4", tien: "2.5", chot: "4–8" };
const low = (v: unknown) => (v == null ? "" : String(v).trim().toLowerCase().normalize("NFC"));
const tien = (n: unknown) => `${Math.round(Number(n ?? 0)).toLocaleString("vi-VN")}đ`;
const gio = (n: number) => `${(Math.round(n * 10) / 10).toLocaleString("vi-VN")} giờ`;
const pt = (n: number) => `${Math.round(n * 100)}%`;
const dvsv = (a: string | null, b: string | null) => (a ? `${a}${b && b !== "Không" ? ` · ${b}` : ""}` : "chưa có");
const MUC_HL: Record<string, string> = { rat_khong_hai_long: "Rất không hài lòng", khong_hai_long: "Không hài lòng", binh_thuong: "Bình thường", hai_long: "Hài lòng", rat_hai_long: "Rất hài lòng" };
const TEN_DS: Record<string, string> = { cho_may: "chở máy", di_2_lan: "đi 2 lần", ca_trung: "ca trùng" };

export async function tienDoCa(db: D1Database, ky: string, id: string) {
  const viec = (Object.keys(DK_CA) as NhanhCa[]).map((k) => `(${DK_CA[k]}) AS viec_${k}`).join(", ");
  const [dR, cR, kR, lR, nR, gR, mR, tR, hR, oR, uR] = await db.batch([
    db.prepare(`SELECT d.*, ${viec} FROM danh_gia_ca d WHERE d.ky = ?1 AND d.id = ?2`).bind(ky, id),
    db.prepare("SELECT * FROM ca_ky WHERE ky = ? AND id = ?").bind(ky, id),
    db.prepare("SELECT * FROM ky_luong WHERE ky = ?").bind(ky),
    db.prepare("SELECT * FROM luong_ca WHERE ky = ? AND id = ?").bind(ky, id),
    db.prepare("SELECT n.* FROM nhan_su n WHERE n.id = (SELECT ktv_id FROM danh_gia_ca WHERE ky = ? AND id = ?)").bind(ky, id),
    db.prepare("SELECT loai, ly_do, tra_loi, boi, luc FROM goi_y_ca WHERE ky = ? AND id = ?").bind(ky, id),
    db.prepare("SELECT moc, xong_luc, xong_boi FROM ky_moc WHERE ky = ? AND xong_luc IS NOT NULL").bind(ky),
    db.prepare("SELECT buoc, yeu_cau, xong_luc, ket_qua FROM tu_dong WHERE ky = ? AND bat = 1").bind(ky),
    db.prepare("SELECT luc, nguoi, hanh_dong, sau, ly_do FROM nhat_ky WHERE ky = ?1 AND (doi_tuong LIKE ?2 OR sau LIKE ?2) ORDER BY luc DESC LIMIT 20").bind(ky, `%${id.replace(/[%_]/g, "")}%`),
    db.prepare(`SELECT ${COT_CO} ${FROM_CO} WHERE d.ky = ? AND d.id = ?`).bind(ky, id),
    db.prepare("SELECT email, ten, vai_tro, khu_vuc FROM users WHERE trang_thai_duyet = 'Da duyet' ORDER BY ten, email"),
  ]);
  const d = dR.results[0] as any, c = (cR.results[0] ?? {}) as any, k = kR.results[0] as any;
  if (!d || !k) return null;
  const l = lR.results[0] as any, ns = nR.results[0] as any, gy = gR.results as any[], moc = new Map((mR.results as any[]).map((x) => [x.moc, x])), td = tR.results[0] as any;
  const co = oR.results[0] as unknown as CoCa, ton = buocTon(co), T = new Map(ton.map((x) => [x.k as string, x.tt])), kq = td ? JSON.parse(td.ket_qua ?? "{}") : {};
  const tep = d.nguon === "excel", trongBang = d.loai_nguoi === "2. CTV" || d.loai_nguoi === "3. Trạm", dh = low(d.dhkk) === "đhkk", tuChot = d.trang_thai_ra === "tu_chot", nguoiRa = d.trang_thai_ra === "giu_may" || d.trang_thai_ra === "da_sua";
  // nguoi tinh rieng: Q2, phi dich vu nhap o Cac khoan, khong tinh theo tung ca loc nuoc (lib/tinhLuong.ts vaoBangLuongLN)
  const rieng = !!co.rieng;
  const RIENG = { tom: "người tính riêng", ly_do: "Người này thuộc diện tính riêng: tiền nhập ở màn Các khoản theo người, không tính theo từng ca." };
  const lyDoRa: string[] = String(d.can_ra ?? "").split(" · ").filter(Boolean), laKm = (s: string) => /km|xuất phát/i.test(s);
  const o = (x: Partial<BuocCa> & Pick<BuocCa, "k" | "l" | "tt" | "tom">): BuocCa => ({ dong: [], boi: null, luc: null, ly_do: null, viec: null, cham: null, so: SO_CUA[x.k], ...x });
  const B: BuocCa[] = [];

  B.push(o({ k: "lay_ca", l: "Lấy ca", tt: "may", tom: tep ? "từ file đã chốt" : "từ DVBH", luc: c.dong_bo_luc ?? null, boi: "Máy", dong: [["Hoàn thành", d.hoan_thanh ?? "—"], ["Tiếp nhận", d.tiep_nhan ?? "—"], ["Sản phẩm", d.san_pham ?? "—"], ["Yêu cầu", [d.nhom_yeu_cau, d.loai_yeu_cau].filter(Boolean).join(" · ") || "—"],
    ["Doanh thu linh kiện · phí dịch vụ", `${tien(d.dt_lk)} · ${tien(d.phi_dv)}`]] }));

  const nguoi = !d.ktv_id ? o({ k: "nguoi", l: "Người làm", tt: "thieu", tom: "DVBH chưa ghi người làm", ly_do: "Ca không có người làm nên không vào lương ai. Bổ sung ở DVBH, máy tự kéo lại lúc 05:00." })
    : !ns ? o({ k: "nguoi", l: "Người làm", tt: "thieu", tom: `${d.ktv_id} chưa có trong danh sách`, ly_do: "Người này chưa có trong danh sách KTV / CTV / Trạm nên ca không vào lương.", viec: "nguoi_la" })
    : ns.cho_xac_nhan || !ns.loai ? o({ k: "nguoi", l: "Người làm", tt: "cho", tom: `${d.ktv_id} · chưa xác nhận loại`, ly_do: "Loại do máy điền theo app Linh kiện. Loại quyết định thuế, cần người xác nhận.", viec: "loai_nguoi" })
    : o({ k: "nguoi", l: "Người làm", tt: tep ? "tay" : "may", tom: `${d.ktv_id} · ${String(d.loai_nguoi ?? "").replace(/^\d+\.\s*/, "")}` });
  nguoi.dong = [["Mã người", d.ktv_id ?? "—"], ["Tên", ns?.ten ?? c.ktv ?? "—"], ["Loại", d.loai_nguoi ?? "—"], ["Khu vực", ns?.lk_khu_vuc ?? "—"]];
  B.push(nguoi);
  const daTinh = td && (td.buoc || td.yeu_cau) ? "Máy đang tính lại" : null;

  if (!trongBang) {
    // KTV cong ty...: ca co trong ky nhung khong tinh o bang luong CTV / Tram
    const khong = d.loai_nguoi ? "không tính ở bảng CTV / Trạm" : "chờ biết loại người";
    for (const [x, y] of [["km", "Km"], ["cong_ca", "Công ca"], ["danh_sach", "Danh sách riêng"], ["kpi", "KPI"], ["tien", "Tiền của ca"]]) B.push(o({ k: x, l: y, tt: "chua", tom: khong, ly_do: d.loai_nguoi ? `Người làm là ${d.loai_nguoi}. App đang tính lương CTV và Trạm.` : "Chưa biết người làm là CTV, Trạm hay KTV nên máy chưa tính bước này." }));
  } else {
    // 3 km
    // nguoi da chot km: khac so may, hoac chi moi chot km (nguon = nguoi ma chua chot cong ca), hoac nhat ky co ghi (xac nhan dung so may uoc)
    const nkKm = (hR.results as any[]).find((x) => x.hanh_dong === "Nhập km"), nhapKm = !tep && d.km != null && d.nguon === "nguoi" && (d.km !== d.km_may || !d.trang_thai_ra || !!nkKm), coKm = lyDoRa.filter(laKm);
    B.push(o({ k: "km", l: "Km", tt: T.get("km") ?? (tep || nhapKm ? "tay" : coKm.length && nguoiRa ? "tay" : "may"), tom: d.km == null ? "chưa có km" : `${d.km.toLocaleString("vi-VN")} km${d.viec_km && coKm.some((x) => /ước/.test(x)) ? " (ước)" : ""}`,
      boi: nhapKm ? nkKm?.nguoi ?? d.ra_boi : coKm.length && nguoiRa ? d.ra_boi : null, luc: nhapKm ? nkKm?.luc ?? d.ra_luc : coKm.length && nguoiRa ? d.ra_luc : null, viec: d.km == null || d.viec_km ? "km" : null,
      ly_do: d.km == null ? "Chưa đo cặp điểm này nên tiền di chuyển đang là 0đ." : d.viec_km ? coKm.map((x) => (/ước/.test(x) ? "Chưa đo đúng cặp điểm này, máy lấy số giữa của các xã cùng huyện" : /^Km >/.test(x) ? `Quãng đường xa (${x}), nên kiểm lại` : x)).join(". ") || null : null,
      dong: [["Từ", d.diem_di ?? "chưa có điểm xuất phát"], ["Đến", [d.xa, d.huyen, d.tinh].filter(Boolean).join(", ") || "—"], ["Km máy tra", d.km_may == null ? "—" : String(d.km_may)], ["Km đang dùng", d.km == null ? "—" : String(d.km)]] }));
    // 4 cong ca
    const vCc = (["dieu_hoa", "nap_gas", "cong_ca", "doanh_thu"] as const).find((x) => d[`viec_${x}`]) ?? null, dv = dh ? d.phan_loai_tngs : d.phan_loai, sv = dh ? d.su_vu_tngs : d.su_vu_1;
    B.push(o({ k: "cong_ca", l: "Công ca", tt: T.get("cong_ca") ?? (tep || nguoiRa ? "tay" : "may"), tom: dvsv(dv, sv), boi: nguoiRa ? d.ra_boi : tuChot ? "Máy (hết hạn xác nhận)" : null, luc: d.trang_thai_ra ? d.ra_luc : null, viec: vCc ?? (!dv ? "cong_ca" : null),
      ly_do: nguoiRa ? (d.trang_thai_ra === "giu_may" ? "Người xem xác nhận đúng như máy" : d.ly_do) : vCc ? [vCc === "doanh_thu" || d.viec_doanh_thu ? "Có tiền linh kiện nhưng đang tính Khảo sát" : "", ...lyDoRa.filter((x) => !laKm(x)).map((x) => (x === "Máy học chưa chắc" && d.tin_cay != null ? `Máy chỉ chắc ${pt(d.tin_cay)}` : x))].filter(Boolean).join(". ") : null,
      dong: [["Máy chọn", `${dh && !nguoiRa ? dvsv(d.phan_loai_tngs, d.su_vu_tngs) : dvsv(d.phan_loai_hoc ?? d.phan_loai_may, d.su_vu_hoc ?? d.su_vu_may)}${d.tin_cay != null ? ` (chắc ${pt(d.tin_cay)})` : ""}`], ["Theo quy tắc cũ", dvsv(d.phan_loai_may, d.su_vu_may)], ["Lỗi linh kiện", d.luu_y_lk ?? "—"], ["Cách xử lý KTV ghi", d.cach_xu_ly ?? "—"], ["Hình thức", d.hinh_thuc_bh ?? "—"], ["Mã dịch vụ", d.ma_dv ?? "—"]] }));
    // 5 danh sach rieng
    const thuoc = [d.svip ? "SVIP" : "", d.cho_may === "Có vận chuyển" ? "chở máy" : "", d.di_2_lan === 2 ? "đi 2 lần" : "", low(d.loai_tru).startsWith("9.") ? "ca trùng, không tính" : "", d.khong_thuong_ca || d.khong_thuong ? "không thưởng" : "", d.thuong_bh019 > 0 ? "BH019" : "", d.gio_tru > 0 ? `trừ ${d.gio_tru} giờ` : "", d.tien_gas > 0 ? `gas ${tien(d.tien_gas)}` : ""].filter(Boolean);
    const cho = gy.filter((x) => x.tra_loi == null), xong = gy.filter((x) => x.tra_loi != null), dsTay = String(d.ds_tay ?? "").split(",").filter((x) => x && x !== "cho_lk").length > 0;
    B.push(o({ k: "danh_sach", l: "Danh sách riêng", tt: T.get("danh_sach") ?? (tep || dsTay ? "tay" : "may"), tom: cho.length ? `nghi ${cho.map((x) => TEN_DS[x.loai] ?? x.loai).join(", ")}` : thuoc.join(", ") || "không thuộc", viec: cho.length ? "danh_sach" : null, boi: xong[0]?.boi ?? null, luc: xong[0]?.luc ?? null,
      ly_do: cho.length ? `${cho.map((x) => `Nghi ${TEN_DS[x.loai] ?? x.loai}: ${x.ly_do}`).join(". ")}. Chưa trả lời thì không tính` : null, dong: [["Đang thuộc", thuoc.join(", ") || "không"], ...xong.map((x): [string, string] => [`Hỏi: ${TEN_DS[x.loai] ?? x.loai}`, x.tra_loi === "co" ? "Có" : "Không"])] }));
    // 6 KPI cua ca (KPI % la cua ca nguoi trong ky)
    const b = k.tham_so_ky ? await napBangKpi(db, k.tham_so_ky) : null, g = b ? gioKpi({ ...d, hen_xu_ly: c.hen_xu_ly ?? null, doi_tac: c.kenh ?? null }, b.h) : null, han = b?.sla.get(`${low(d.khu_vuc)}|${low(b.loi.get(low(d.luu_y_lk)))}`) ?? null, kpi = l?.kpi as number | null | undefined;
    if (rieng) B.push(o({ k: "kpi", l: "KPI", tt: "chua", ...RIENG }), o({ k: "tien", l: "Tiền của ca", tt: "chua", ...RIENG }));
    else {
    if (!l) B.push(o({ k: "kpi", l: "KPI", tt: "chua", tom: co.bi_loai ? "không xét, ca loại trừ" : "tính cùng tiền của ca" }));
    else B.push(o({ k: "kpi", l: "KPI", tt: T.has("kpi") ? "thieu" : tep || daNhapTay(d, "cho_lk") ? "tay" : "may", tom: kpi == null ? "người này chưa có KPI" : g == null ? `KPI ${pt(kpi)}` : dh ? gio(g) : han == null ? gio(g) : g <= han ? "đúng hạn" : `quá hạn ${gio(g - han)}`, ly_do: kpi == null ? "Chưa có KPI thì công ca và di chuyển ra 0đ." : null,
      dong: [["Thời gian tính KPI", g == null ? "—" : gio(g)], ["Hạn xử lý", han == null ? "không xét" : gio(han)], ["Trong 24 giờ", g == null ? "—" : g <= 24 ? "Có" : "Không"], ["Trừ giờ chờ linh kiện", d.cho_lk_gio ? gio(d.cho_lk_gio) : "không"], ["Khách đánh giá", MUC_HL[c.hai_long] ?? "chưa có"], ["Lỗi lặp", c.lap_loi ? "Có" : "Không"], ["KPI của người này trong kỳ", kpi == null ? "—" : `${(Math.round(kpi * 1000) / 10).toLocaleString("vi-VN")}%`]] }));
    // 7 tien
    const gt = l ? JSON.parse(l.giai_thich ?? "{}") : {}, loai = !!co.bi_loai;
    B.push(o({ k: "tien", l: "Tiền của ca", tt: T.has("tien") ? "thieu" : tep ? "tay" : "may", tom: !l ? (loai ? "0đ, ca loại trừ" : "chưa tính") : tien((l.sau_kpi ?? 0) + (l.thuong ?? 0)), luc: td?.xong_luc ?? null, boi: "Máy", ly_do: daTinh ?? ((gt.co ?? []).join(". ") || (!l && !loai ? "Ca chưa có trong bảng lương" : null)),
      dong: !l ? [] : [["Di chuyển", `${tien(l.di_chuyen)}${gt.dai_km ? ` (${gt.dai_km}${gt.che_do_di_chuyen === "50" ? ", tính 50%" : gt.che_do_di_chuyen === "0d" ? ", không tính" : ""})` : ""}`], ["Công ca", tien(l.cong_ca)], ["Tổng trước KPI", tien(l.tong_truoc_kpi)], ["Nhân KPI", l.kpi == null ? "—" : `${(Math.round(l.kpi * 1000) / 10).toLocaleString("vi-VN")}%`], ["Sau KPI", tien(l.sau_kpi)], ["Thưởng hoàn thành sớm", tien(l.thuong)], ["Phí dịch vụ đã thu, trừ lại", tien(l.phi_dv_tru)]] }));
    }
  }
  const khoa = moc.get("chi_khoa"), chot = moc.get("chot_bo_phan"), mocKhoa = MOC.find((m) => m.k === "chi_khoa")!;
  B.push(o({ k: "chot", l: "Chốt kỳ", tt: khoa || chot ? "tay" : "chua", tom: khoa ? "đã khoá, đã chi" : chot ? "đã chốt bộ phận" : `hạn ${hanMoc(ky, mocKhoa.han).split("-").reverse().slice(0, 2).join("/")}`, boi: (khoa ?? chot)?.xong_boi ?? null, luc: (khoa ?? chot)?.xong_luc ?? null,
    dong: MOC.map((m): [string, string] => { const x = moc.get(m.k); return [m.l, x ? `xong ${x.xong_luc.slice(0, 16)} · ${x.xong_boi}` : `hạn ${hanMoc(ky, m.han)}`]; }) }));
  // may lam buoc nao thi ghi gio may chay buoc do
  for (const b of B) if (b.tt === "may" && b.k !== "lay_ca") { b.boi ??= "Máy"; b.luc ??= (b.k === "nguoi" ? kq.nhan_su : b.k === "kpi" || b.k === "tien" ? kq.tinh_luong : kq.de_xuat)?.luc ?? null; }
  // ai giu, han, cham: theo So quy trinh. Buoc nguoi xem lai -> han moc Ra ngoai le
  const nay = nowVN(), kv = ns?.lk_khu_vuc ?? null, hanBuoc = (so: string) => hanApDung(ky, MOC.find((m) => m.k === SO_BUOC.find((b) => b.k === so)?.moc) ?? MOC[0], k.han_xac_nhan), hanRa = hanBuoc("3.1"), ngayN = (s: string) => s.split("-").reverse().join("/");
  const ten = new Map((uR.results as any[]).map((x) => [String(x.email).toLowerCase(), x.ten || x.email])), goi = (x: string | null) => (x ? ten.get(x.toLowerCase()) ?? x : null);
  const giuBuoc = (so: string) => (SO_BUOC.find((b) => b.k === so)?.vai ?? ["Lam luong"]).map((v) => { const ds = (uR.results as any[]).filter((x) => x.vai_tro === v && (v !== "Ra cong ca" || !tachKv(x.khu_vuc).length || (kv && tachKv(x.khu_vuc).includes(kv)))).map((x) => x.ten || x.email); return ds.length > 2 ? `${ds.length} người vai trò ${TEN_VAI[v]}` : ds.length ? ds.join(", ") : `${TEN_VAI[v]} (chưa có tài khoản)`; }).join(" · ");
  if (!tep) for (const b of B) if (["km", "cong_ca", "danh_sach"].includes(b.k)) b.cham = b.k === "cong_ca" && tuChot ? "Quá hạn, máy chốt thay" : b.tt === "tay" && b.luc ? ((x) => (x ? `Xong, chậm ${x}` : null))(chamBaoLau(hanRa, b.luc)) : null;
  for (const b of B) b.boi = goi(b.boi);
  const chotSo = !!khoa || tep, dsTon: TonCa[] = ton.map((x) => { const b = B.find((y) => y.k === x.k)!, han = hanBuoc(x.so); return { k: x.k, so: x.so, l: tenBuoc(x.so).slice(x.so.length + 1), tt: x.tt, vi_sao: b.ly_do || b.tom, giu: giuBuoc(x.so), han, cham: chotSo ? null : chamBaoLau(han, nay) }; });
  const kl = ketLuan(co, chotSo, ton.length), mocSau = MOC.slice(3).find((m) => !moc.has(m.k));
  if (!chotSo && mocSau && (kl === "co" || kl === "tam" || kl === "chua")) { const han = hanMoc(ky, mocKhoa.han); dsTon.push({ k: "chot", so: "4–8", l: "Chốt kỳ", tt: "chua", vi_sao: `Đợi mốc ${mocSau.l}, hạn ${ngayN(hanMoc(ky, mocSau.han))}`, giu: giuBuoc("4.4"), han, cham: chamBaoLau(han, nay) }); }
  // cau ket luan
  const tong = l ? (l.sau_kpi ?? 0) + (l.thuong ?? 0) : null, dau = dsTon[0], loaiGon = String(d.loai_nguoi ?? "").replace(/^\d+\.\s*/, ""), traTrung = gy.find((x) => x.loai === "ca_trung" && x.tra_loi === "co");
  const viecTon = ton.length ? `Việc phải làm: ${dau.so} ${dau.l}, ${dau.giu} giữ${dau.cham ? `, chậm ${dau.cham}` : ""}${ton.length > 1 ? `; còn ${ton.length - 1} việc nữa` : ""}.` : "";
  const giaiThich: Record<typeof kl, string> = {
    co: `${chotSo || chot ? "Tính" : "Đang tính"} ${tien(tong)} cho ${d.ktv_id}. ${tep ? "Theo bảng lương làm tay đã chốt." : khoa ? `Kỳ đã khoá${ton.length ? `, lúc khoá còn ${ton.length} bước chưa làm` : ""}.` : chot ? "Đã chốt bộ phận." : "Đủ mọi bước của ca, chờ chốt kỳ."}`,
    tam: `Đang tính ${tien(tong)} cho ${d.ktv_id}. ${viecTon}`,
    chua: !d.ktv_id ? "DVBH chưa ghi người làm. Bổ sung ở DVBH, máy tự lấy lại lúc 05:00." : !co.co_nguoi ? `${d.ktv_id} chưa có trong danh sách người làm. ${viecTon}` : !co.co_loai ? `${d.ktv_id} chưa có loại (CTV, Trạm hay KTV). ${viecTon || "Máy tự tính ở lần chạy sau."}` : "Ca chưa có trong lần tính lương gần nhất. Máy tự tính ở lần chạy sau.",
    rieng: `${d.ktv_id} thuộc diện tính riêng, tiền nhập ở màn Các khoản theo người.`,
    trung: `${low(d.loai_tru).startsWith("9.") ? "Ca trùng, lặp" : d.loai_tru}. ${traTrung ? `${goi(traTrung.boi) ?? "Người rà"} xác nhận là ca trùng.` : daNhapTay(d, "ca_trung") ? "Người rà nhập ở Danh sách theo ca." : tep ? "Theo bảng lương làm tay đã chốt." : "Máy loại theo kết luận của DVBH."}`,
    khac: `Người làm là ${loaiGon}. App đang tính CTV và Trạm.${co.chua_loai ? " Loại này do máy điền, chưa có người xác nhận." : ""}`,
  };
  const can = B.filter((x) => x.tt === "cho" || x.tt === "thieu");
  return { ky, id, ktv_id: d.ktv_id as string | null, ten: ns?.ten ?? null, san_pham: d.san_pham, hoan_thanh: d.hoan_thanh, buoc: B, con: can.length, may: B.filter((x) => x.tt === "may").length, tay: B.filter((x) => x.tt === "tay").length, tien: tong,
    ket_luan: { k: kl, dau: KET_LUAN[kl].dau, chu: giaiThich[kl], ghi_chu: ton.length && (kl === "rieng" || kl === "trung" || kl === "khac") ? "Bước còn tồn bên dưới không làm thay đổi tiền của ca này." : null }, ton: dsTon,
    /** so dang dung + cau hoi chua tra loi, de xu ly ngay tren trang ca */
    sua: { km: d.km as number | null, dv: (dh ? d.phan_loai_tngs : d.phan_loai) as string | null, sv: (dh ? d.su_vu_tngs : d.su_vu_1) as string | null, loai: (ns?.loai ?? null) as string | null, ds_loai: LOAI_NGUOI, hoi: gy.filter((x) => x.tra_loi == null).map((x) => ({ loai: x.loai as string, ten: TEN_DS[x.loai] ?? x.loai, ly_do: x.ly_do as string | null })) },
    trong_bang: trongBang, tep, dang_tinh: !!daTinh, khoa: khoa ? { luc: khoa.xong_luc, boi: khoa.xong_boi } : null, nhat_ky: hR.results };
}
/** Cac ky co ca nay (tim ca khong biet ky). Ky da bo ca nay: kyBoCa */
export const kyCuaCa = async (db: D1Database, id: string) => ((await db.prepare("SELECT k.ky FROM ky_luong k WHERE EXISTS (SELECT 1 FROM danh_gia_ca d WHERE d.ky = k.ky AND d.id = ?) ORDER BY k.ky DESC").bind(id).all()).results as { ky: string }[]).map((x) => x.ky);
export const kyBoCa = async (db: D1Database, id: string) => ((await db.prepare("SELECT k.ky FROM ky_luong k WHERE EXISTS (SELECT 1 FROM ca_bo_qua b WHERE b.ky = k.ky AND b.id = ?) ORDER BY k.ky DESC").bind(id).all()).results as { ky: string }[]).map((x) => x.ky);
