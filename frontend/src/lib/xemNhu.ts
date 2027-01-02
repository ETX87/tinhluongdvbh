/** "Xem nhu": Quan tri xem app nhu 1 nguoi / 1 vai tro. Luu theo TAB (sessionStorage): mo 2 tab xem 2 nguoi, dong tab la het. Backend: lib/xemNhu.ts */
const KHOA = "xem-nhu";
export const HEADER_XEM_NHU = "X-Xem-Nhu";
export const docXemNhu = () => { try { return sessionStorage.getItem(KHOA); } catch { return null; } };
/** gt = "nguoi:<email>" hoac "vai:<vai tro>:<MB1,MB2>". Tai lai trang de bo het so lieu cua vai tro cu dang nho; giu ky dang xem */
export function xemNhu(gt: string) {
  sessionStorage.setItem(KHOA, gt);
  const ky = new URLSearchParams(location.search).get("ky");
  location.href = ky ? `/?ky=${ky}` : "/";
}
export const boXemNhu = () => { try { sessionStorage.removeItem(KHOA); } catch { /* trinh duyet chan luu: khong co gi de bo */ } };
export function thoatXemNhu() { boXemNhu(); location.reload(); }
