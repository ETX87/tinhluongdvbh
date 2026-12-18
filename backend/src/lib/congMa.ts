/**
 * MA LINK CONG CTV / TRAM (KE_HOACH_MAN_HINH_VAI_TRO.md M3): /p/<ma>, khong can dang nhap.
 * ma = base64url(JSON {k: ky, u: ktv_id, e: het han (giay)}) + "." + base64url(HMAC-SHA256). Khoa HMAC dan xuat tu SESSION_SECRET
 * voi tien to rieng "cong:v1:" (khong trung khoa phien dang nhap). Khong luu DB; sai 1 ky tu / het han -> null.
 */
const TIEN_TO = "cong:v1:";
export const HAN_LINK_NGAY = 60;

const b64u = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const tuB64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));

async function khoa(secret: string) {
  return crypto.subtle.importKey("raw", new TextEncoder().encode(TIEN_TO + secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function taoMaCong(secret: string, ky: string, ktvId: string, ngay = HAN_LINK_NGAY): Promise<string> {
  const than = b64u(new TextEncoder().encode(JSON.stringify({ k: ky, u: ktvId, e: Math.floor(Date.now() / 1000) + ngay * 86400 })));
  const ky_ = new Uint8Array(await crypto.subtle.sign("HMAC", await khoa(secret), new TextEncoder().encode(than)));
  return `${than}.${b64u(ky_)}`;
}

/** Kiem ma (so sanh hang so thoi gian qua crypto.subtle.verify). Tra {ky, ktv_id} hoac null. */
export async function docMaCong(secret: string, ma: string): Promise<{ ky: string; ktv_id: string } | null> {
  const [than, ch] = String(ma ?? "").split(".");
  if (!than || !ch || ma.length > 600) return null;
  try {
    const dung = await crypto.subtle.verify("HMAC", await khoa(secret), tuB64u(ch), new TextEncoder().encode(than));
    if (!dung) return null;
    const p = JSON.parse(new TextDecoder().decode(tuB64u(than)));
    if (typeof p.k !== "string" || typeof p.u !== "string" || typeof p.e !== "number" || p.e < Date.now() / 1000) return null;
    return { ky: p.k, ktv_id: p.u };
  } catch { return null; }
}
