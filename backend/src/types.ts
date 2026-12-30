export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  DVBH_SERVICE: Fetcher;
  LINHKIEN_SERVICE: Fetcher;
  BOOTSTRAP_ADMIN_EMAIL: string;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  GOOGLE_REDIRECT_URI: string;
  FRONTEND_URL: string;
  SESSION_SECRET: string;
  DVBH_API_BASE: string;
  /** Khoa cong /api/partner/tinh-luong ben DVBH (chua co - xem lib/dvbh.ts). */
  DVBH_TINH_LUONG_API_KEY?: string;
  LINHKIEN_API_BASE: string;
  /** Khoa doi tac ben app Linh kien, doc danh ba KTV (lib/nhanSu.ts) */
  LINHKIEN_API_KEY?: string;
  /** Doc don Lada tinh Q3 (lib/lada.ts). TOKEN la secret; chua dat -> khong keo, cac phan khac van chay. */
  CENTER3T_API_BASE?: string;
  CENTER3T_API_TOKEN?: string;
  LOCAL_DEV_BYPASS_AUTH?: string;
  /** "that" = gui mail that qua Gmail; khac / khong dat = che do thu (khong gui) - lib/gmail.ts */
  MAIL_CHE_DO?: string;
}

export interface AppUser {
  email: string;
  ten: string | null;
  vai_tro: string | null;
  trang_thai_duyet: string;
  /** Khu vuc cua giam sat, vd ",MB1,MB2,"; null = thay tat ca (lib/viecCho.ts) */
  khu_vuc: string | null;
}

declare module "hono" {
  interface ContextVariableMap {
    email: string;
    user: AppUser;
  }
}
