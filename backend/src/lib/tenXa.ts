/**
 * TRA BANG THEO TEN XA DA CHUAN HOA. Bang "Do KM" / "TINH NOI DI" ghi ten 2 kieu ("Phường 1, Quận 3, Thành phố Hồ Chí Minh" / "01, 3, Hồ Chí Minh") nen tra nguyen chu bo sot nhieu cap da do.
 * Bo tien to hanh chinh nhung GIU DAU. Da thu tren T11/2026: giu dau 97% ca lech <= 1 km; bo dau / bo huyen sai nhieu -> khong dung.
 */
const TIEN_TO = /^(phường|xã|thị trấn|thị xã|thành phố|quận|huyện|tỉnh|tt|tx|tp|p|q)\.?\s+/;
const DAU = /[\u0300\u0301\u0303\u0309\u0323]/g;
/** Tinh doi ten: "Thừa Thiên Huế" = "Huế" */
const TINH: Record<string, string> = { "thừa thiên huế": "huế", "thừa thiên - huế": "huế" };
const nho = new Map<string, string>();      // ten xa lap lai nhieu lan trong 1 lan tinh

/** Bo tien to, so 0 dau, dau cau; dau thanh dua ve cuoi chu ("thuỷ" = "thủy") */
export function chuanTen(s: string): string {
  const cu = nho.get(s);
  if (cu !== undefined) return cu;
  let x = s.normalize("NFC").trim().toLowerCase().replace(/\s+/g, " ");
  x = (TINH[x] ?? x).replace(TIEN_TO, "").replace(/^0+(?=\d)/, "");
  const kq = (TINH[x] ?? x).split(/[\s\-–'’.]+/).map((t) => { const n = t.normalize("NFD"); return (n.replace(DAU, "") + (n.match(DAU) ?? []).join("")).normalize("NFC"); }).join("");
  if (nho.size > 50_000) nho.clear();
  nho.set(s, kq);
  return kq;
}
const diem = (s: string) => s.split(",").map(chuanTen).join(",");
/** khoa goc = "xa, huyen, tinh" hoac "diem di - xa, huyen, tinh" */
const khoa = (k: string) => { const i = k.indexOf(" - "); return i < 0 ? diem(k) : `${diem(k.slice(0, i))}>${diem(k.slice(i + 3))}`; };

/** Bang da lap 1 lan cho moi Map goc (nap lai bang -> Map moi -> lap lai) */
const bangTen = new WeakMap<Map<string, unknown>, Map<string, unknown[]>>();
function layBang<T>(goc: Map<string, T>): Map<string, T[]> {
  let m = bangTen.get(goc) as Map<string, T[]> | undefined;
  if (!m) {
    m = new Map();
    for (const [k, v] of goc) { const c = khoa(k), a = m.get(c); if (a) a.push(v); else m.set(c, [v]); }
    bangTen.set(goc, m as Map<string, unknown[]>);
  }
  return m;
}
/** Km cua cap diem theo ten chuan; cung 1 cap co nhieu so lech qua `lechToiDa` km -> null (de nguoi xem) */
export function kmTheoTen(b: Map<string, number>, cap: string, lechToiDa: number): number | null {
  const s = [...(layBang(b).get(khoa(cap)) ?? [])].sort((x, y) => x - y);
  return !s.length || s[s.length - 1] - s[0] > lechToiDa ? null : s[Math.floor((s.length - 1) / 2)];
}
/** Uoc km khi cap diem chua do: trung vi cac xa CUNG HUYEN da do tu cung diem xuat phat. Doi chieu: T10/2026 85% ca lech <= 10 km (trung vi 4 km), T11 49% (trung vi 11 km) -> luon gan co cho nguoi xem */
const bangHuyen = new WeakMap<Map<string, number>, Map<string, number[]>>();
export function kmTheoHuyen(b: Map<string, number>, diemDi: string, huyen: string, tinh: string): number | null {
  let m = bangHuyen.get(b);
  if (!m) {
    m = new Map();
    for (const [k, v] of b) { const [di, den] = khoa(k).split(">"), p = (den ?? "").split(","); if (p.length < 3 || typeof v !== "number") continue; const h = `${di}>${p.slice(-2).join(",")}`, a = m.get(h); if (a) a.push(v); else m.set(h, [v]); }
    for (const a of m.values()) a.sort((x, y) => x - y);
    bangHuyen.set(b, m);
  }
  const s = m.get(`${diem(diemDi)}>${diem(`${huyen}, ${tinh}`)}`);
  return s?.length ? s[Math.floor((s.length - 1) / 2)] : null;
}
/** Diem xuat phat theo ten chuan; mau thuan -> null */
export function diemTheoTen(b: Map<string, string>, ten: string): string | null {
  const s = layBang(b).get(khoa(ten)) ?? [];
  return s.length && new Set(s.map(diem)).size === 1 ? s[0] : null;
}
