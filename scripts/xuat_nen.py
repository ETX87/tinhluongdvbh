"""Bo du lieu NEN dua len ban that: tham so + bang tra, nhan su, mau may hoc, so chot de doi chieu (KHONG co ca, khoan, Q3) + mo cac ky cho may tu chay.
Dung: python scripts/xuat_nen.py <file sqlite da nap T10 va da hoc> 202610 202611   -> seed/nen_1.sql, nen_2.sql ... (khong commit: co ten nguoi, so tien)
Chi chay tren CSDL TRONG: cau dau tien se loi (trung khoa) neu bang da co du lieu, khong ghi de gi."""
import glob, json, os, sqlite3, sys
f, ky = sys.argv[1], sys.argv[2:]
d = sqlite3.connect(f"file:{f}?mode=ro", uri=True)
BANG = ["tham_so_phien_ban", "nhan_su", "ma_dich_vu", "ma_tieu_chuan", "bang_tra", "mo_hinh_dv", "mo_hinh_ds", "mo_hinh_ra", "chot_nguoi", "chot_ca"]
def q(v): return "NULL" if v is None else repr(v) if isinstance(v, (int, float)) else "'" + str(v).replace("'", "''") + "'"
def ghi(ten, cau):
    with open(f"seed/{ten}.sql", "w", encoding="utf-8", newline="\n") as o: o.write("\n".join(cau) + "\n")
    print(ten, len(cau), "cau", os.path.getsize(f"seed/{ten}.sql") // 1024, "KB")
def gop(b, rows):
    cot = [r[1] for r in d.execute(f"pragma table_info({b})")]; ra, lo, n = [], [], 0
    dau = f"INSERT INTO {b} ({', '.join(cot)}) VALUES "
    for r in rows:
        v = "(" + ", ".join(q(x) for x in r) + ")"
        if lo and (len(lo) >= 20 or n + len(v.encode()) > 90_000): ra.append(dau + ",".join(lo) + ";"); lo, n = [], 0
        lo.append(v); n += len(v.encode())
    if lo: ra.append(dau + ",".join(lo) + ";")
    return ra
for x in glob.glob("seed/nen_*.sql"): os.remove(x)
quy = {k: v for k, v in json.load(open("seed/gan-ktv-dvbh.json", encoding="utf-8")).items() if isinstance(v, list)}
to = 1; cau = []
for b in BANG:
    rows = d.execute(f"SELECT * FROM {b}").fetchall()
    if b == "mo_hinh_dv" or b == "mo_hinh_ds":        # 1 dong > 100 KB (gioi han 1 cau SQL cua D1) -> ghi noi tung khuc
        c = [r[1] for r in d.execute(f"pragma table_info({b})")]; i = c.index("du_lieu")
        for r in rows:
            s = r[i]; k = [s[j:j + 60_000] for j in range(0, len(s), 60_000)]; r = list(r); r[i] = k[0]
            cau.append(f"INSERT INTO {b} ({', '.join(c)}) VALUES ({', '.join(q(x) for x in r)});")
            dk = " AND ".join(f"{n} = {q(r[c.index(n)])}" for n in (["phien_ban"] if b == "mo_hinh_dv" else ["phien_ban", "loai"]))
            cau += [f"UPDATE {b} SET du_lieu = du_lieu || {q(z)} WHERE {dk};" for z in k[1:]]
        continue
    cau += gop(b, rows)
pb = d.execute("SELECT MAX(ky_hieu_luc) FROM tham_so_phien_ban").fetchone()[0]
cau += [f"INSERT OR REPLACE INTO bang_tra (ky_hieu_luc, bang, khoa, gia_tri) VALUES ({q(pb)}, 'nguon_dvbh', {q(k)}, {q(json.dumps(v, ensure_ascii=False))});" for k, v in quy.items()]
lo, n = [], 0
for x in cau:
    lo.append(x); n += len(x.encode())
    if n > 4_000_000: ghi(f"nen_{to}", lo); to += 1; lo, n = [], 0
if lo: ghi(f"nen_{to}", lo)
ghi("nen_mo_ky", [f"INSERT INTO ky_luong (ky, tham_so_ky, mo_luc, mo_boi, ghi_chu) VALUES ({q(k)}, {q(pb)}, strftime('%Y-%m-%d %H:%M:%S', 'now', '+7 hours'), 'Máy', 'Chạy thử tự động 100%');" for k in ky] + [f"INSERT INTO tu_dong (ky, buoc) VALUES ({q(k)}, 'nhan_su');" for k in ky])
