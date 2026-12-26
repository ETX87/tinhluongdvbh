/** Man Ky luong > Q3 doanh thu, tab Duyet (BRD buoc 5). Gui: quyen "nhap". Duyet / tra lai: "q3_duyet" (Quan ly duyet, Quan tri). Bo duyet: Quan tri. Logic: lib/duyetQ3.ts. Ky khoa: middleware routes/api.ts chan. */
import type { Hono, Context } from "hono";
import type { Env } from "../types";
import { kyCong, kyHopLe, kyKhoa, nowVN } from "../lib/ky";
import { banChup, nguonChenh, nguonQ3, xemDuyet } from "../lib/duyetQ3";

type C = Context<{ Bindings: Env }>;
export function dangKyDuyetQ3(r: Hono<{ Bindings: Env }>, ghiNhatKy: (db: D1Database, x: any) => Promise<void>) {
  r.get("/q3-duyet", async (c: C) => {
    const ky = c.req.query("ky") ?? "", db = c.env.DB;
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    const [x, khoa] = await Promise.all([xemDuyet(db, ky), kyKhoa(db, ky)]);
    return c.json({ rows: x.rows, vuong: x.vuong, so_can_gui: x.can.filter((z) => z.trang_thai !== "cho_duyet" || z.doi_sau_gui).length, khoa });
  });
  /** Gui (hoac gui lai) moi nguoi chua duyet; nguoi khong con Q3 thi rut khoi hang cho */
  r.post("/q3-duyet/gui", async (c: C) => {
    const b = await c.req.json<{ ky: string }>(), db = c.env.DB;
    if (!kyHopLe(b.ky)) return c.json({ error: "KY_SAI" }, 400);
    const x = await xemDuyet(db, b.ky);
    if (x.vuong.length) return c.json({ error: "CHUA_GUI_DUOC", chi_tiet: x.vuong.map((z) => z.loi).join("; ") }, 409);
    const ai = c.get("user").email, luc = nowVN();
    await db.batch([
      db.prepare("DELETE FROM q3_duyet WHERE ky = ? AND trang_thai <> 'da_duyet'").bind(b.ky),
      ...x.can.map((z) => db.prepare(`INSERT INTO q3_duyet (ky, tai_khoan, ktv_id, trang_thai, q3, chenh, dt, du_lieu, gui_boi, gui_luc) VALUES (?, ?, ?, 'cho_duyet', ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING`)
        .bind(b.ky, z.tai_khoan, z.ktv_id, z.q3, z.chenh, z.dt, banChup(x, z.tai_khoan), ai, luc)),
    ]);
    const tong = x.can.reduce((s, z) => s + z.q3 + z.chenh, 0);
    await ghiNhatKy(db, { nguoi: ai, hanh_dong: "Gửi duyệt Q3", ky: b.ky, sau: { so_nguoi: x.can.length, tong } });
    return c.json({ ok: true, so_nguoi: x.can.length, tong });
  });
  /** Duyet: so nguoi duyet nhin thay = so da gui = so tinh lai ngay luc nay, neu khong thi tu choi ca luot */
  r.post("/q3-duyet/duyet", async (c: C) => {
    const b = await c.req.json<{ ky: string; muc: { tai_khoan: string; q3: number; chenh: number }[] }>(), db = c.env.DB;
    if (!kyHopLe(b.ky) || !Array.isArray(b.muc) || !b.muc.length || b.muc.length > 500) return c.json({ error: "THAM_SO_SAI" }, 400);
    const x = await xemDuyet(db, b.ky), R = new Map(x.rows.map((z) => [z.tai_khoan, z])), ds = [...new Map(b.muc.map((m) => [m.tai_khoan, m])).values()], loi: string[] = [];
    if (x.co_tay) loi.push(x.vuong.find((v) => v.ma === "tay")!.loi);
    for (const m of ds) {
      const z = R.get(m.tai_khoan);
      if (!z || z.trang_thai !== "cho_duyet") loi.push(`${m.tai_khoan}: không còn chờ duyệt`);
      else if (z.doi_sau_gui || z.q3 !== m.q3 || z.chenh !== m.chenh) loi.push(`${m.tai_khoan}: số đã đổi sau khi gửi, Làm lương cần gửi lại`);
      else if (z.co_chan) loi.push(`${m.tai_khoan}: còn ${z.co_chan} cờ chặn`);
    }
    if (loi.length) return c.json({ error: "CHUA_DUYET_DUOC", chi_tiet: loi.slice(0, 5).join("; ") }, 409);
    const ai = c.get("user").email, luc = nowVN(), st: D1PreparedStatement[] = [];
    // ghi khoan TRUOC, co dieu kien "con cho duyet", trong cung 1 giao dich voi doi trang thai -> bam 2 lan khong ghi 2 khoan
    const khoan = (u: string, tien: number, nguon: string, ghi: string) => db.prepare(`INSERT INTO khoan_ky (ky, ktv_id, loai, so_tien, ghi_chu, nguon, tao_boi, tao_luc)
      SELECT ky, ktv_id, 'q3', ?, ?, ?, ?, ? FROM q3_duyet WHERE ky = ? AND tai_khoan = ? AND trang_thai = 'cho_duyet'`).bind(tien, ghi, nguon, ai, luc, b.ky, u);
    for (const m of ds) {
      const z = R.get(m.tai_khoan)!;
      if (z.q3) st.push(khoan(m.tai_khoan, z.q3, nguonQ3(b.ky), `Q3 duyệt trên app: ${z.nguoi?.so_don ?? 0} đơn, doanh thu ${Math.round(z.dt).toLocaleString("vi-VN")}đ`));
      if (z.chenh) st.push(khoan(m.tai_khoan, z.chenh, nguonChenh(b.ky), `Chênh lệch Q3 kỳ ${kyCong(b.ky, -1).slice(4)}/${kyCong(b.ky, -1).slice(0, 4)} do đơn đổi sau duyệt`));
      st.push(db.prepare("UPDATE q3_duyet SET trang_thai = 'da_duyet', xu_boi = ?, xu_luc = ?, ly_do = NULL WHERE ky = ? AND tai_khoan = ? AND trang_thai = 'cho_duyet'").bind(ai, luc, b.ky, m.tai_khoan));
    }
    await db.batch(st);
    const tong = ds.reduce((s, m) => s + m.q3 + m.chenh, 0);
    await ghiNhatKy(db, { nguoi: ai, hanh_dong: "Duyệt Q3", ky: b.ky, doi_tuong: ds.map((m) => m.tai_khoan).join(", ").slice(0, 500), sau: { so_nguoi: ds.length, tong } });
    return c.json({ ok: true, so_nguoi: ds.length, tong, can_tinh_lai: true });
  });
  const doi = async (c: C, tu: "cho_duyet" | "da_duyet", hanhDong: string) => {
    const b = await c.req.json<{ ky: string; tai_khoan: string[]; ly_do: string }>(), db = c.env.DB, lyDo = String(b.ly_do ?? "").trim().slice(0, 500);
    if (!kyHopLe(b.ky) || !Array.isArray(b.tai_khoan) || !b.tai_khoan.length) return c.json({ error: "THAM_SO_SAI" }, 400);
    if (!lyDo) return c.json({ error: "CAN_LY_DO" }, 400);
    const ids = JSON.stringify(b.tai_khoan), cu = (await db.prepare("SELECT tai_khoan, ktv_id, q3, chenh FROM q3_duyet WHERE ky = ? AND trang_thai = ? AND tai_khoan IN (SELECT value FROM json_each(?))").bind(b.ky, tu, ids).all()).results as { tai_khoan: string; ktv_id: string; q3: number; chenh: number }[];
    if (!cu.length) return c.json({ error: "KHONG_TIM_THAY" }, 404);
    if (tu === "da_duyet" && (await db.prepare("SELECT 1 FROM q3_duyet WHERE ky = ? AND trang_thai = 'da_duyet' LIMIT 1").bind(kyCong(b.ky, 1)).first())) return c.json({ error: "KHONG_DUOC", chi_tiet: "Kỳ sau đã duyệt Q3 dựa trên số kỳ này" }, 409);
    const ai = c.get("user").email, dung = JSON.stringify(cu.map((x) => x.tai_khoan));
    await db.batch([
      ...(tu === "da_duyet" ? [db.prepare("DELETE FROM khoan_ky WHERE ky = ? AND loai = 'q3' AND nguon IN (?, ?) AND ktv_id IN (SELECT value FROM json_each(?))").bind(b.ky, nguonQ3(b.ky), nguonChenh(b.ky), JSON.stringify(cu.map((x) => x.ktv_id)))] : []),
      db.prepare("UPDATE q3_duyet SET trang_thai = 'tra_lai', xu_boi = ?, xu_luc = ?, ly_do = ? WHERE ky = ? AND trang_thai = ? AND tai_khoan IN (SELECT value FROM json_each(?))").bind(ai, nowVN(), lyDo, b.ky, tu, dung),
    ]);
    await ghiNhatKy(db, { nguoi: ai, hanh_dong: hanhDong, ky: b.ky, doi_tuong: cu.map((x) => x.tai_khoan).join(", ").slice(0, 500), truoc: cu.map((x) => [x.tai_khoan, x.q3, x.chenh]), ly_do: lyDo });
    return c.json({ ok: true, so_nguoi: cu.length, can_tinh_lai: tu === "da_duyet" });
  };
  r.post("/q3-duyet/tra-lai", (c: C) => doi(c, "cho_duyet", "Trả lại Q3"));
  r.post("/q3-duyet/bo", (c: C) => doi(c, "da_duyet", "Bỏ duyệt Q3"));
}
