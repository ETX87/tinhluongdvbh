"""Bang nguong KPI tu file cham cong (sheet SLA, 2026.Doanh thu, 24h tung CTV, Chi tieu CTV) -> seed/kpi_bang_<ky>.sql (khong commit: co ma nguoi).
Dung: python scripts/nap_kpi_bang.py seed/chamcong_t10.xlsx 202610 [ma nguoi khong giao chi tieu doanh thu, cach nhau dau phay]"""
import json, sys
import openpyxl

tep, ky = sys.argv[1], sys.argv[2]
khong_dt = [x for x in (sys.argv[3] if len(sys.argv) > 3 else "").split(",") if x]
wb = openpyxl.load_workbook(tep, read_only=True, data_only=True)
thap = lambda s: str(s or "").strip().lower()
dong = []
sla = list(wb["SLA"].iter_rows(min_row=1, max_row=13, max_col=14, values_only=True))
gio = sla[0]
for r in sla[1:]:
    dong.append(("kpi_sla", f"{thap(r[0])}|{thap(r[1])}", max(gio[j] for j in range(4, 14) if r[j] == "Đúng hạn")))
for r in wb["Dữ liệu SLA"].iter_rows(min_row=2, max_row=5, min_col=72, max_col=73, values_only=True):
    dong.append(("kpi_rtat", thap(r[0]), r[1]))
for r in wb["2026.Doanh thu"].iter_rows(min_row=5, max_row=67, max_col=5, values_only=True):
    if isinstance(r[4], (int, float)):
        dong.append(("kpi_dt_tinh", thap(r[1]), r[4]))
trong = 0
for r in wb["24h từng CTV"].iter_rows(min_row=3, max_row=2000, max_col=12, values_only=True):
    trong = 0 if r[0] else trong + 1
    if trong > 50:
        break
    if r[0] and isinstance(r[11], (int, float)):
        dong.append(("kpi_24h", thap(r[0]), r[11]))
dong = list({(b, k): (b, k, v) for b, k, v in reversed(dong)}.values())[::-1]
if khong_dt:
    dong.append(("hang_so_kpi_nguon", "nguoi_khong_dt", khong_dt))
q = lambda s: "'" + str(s).replace("'", "''") + "'"
with open(f"seed/kpi_bang_{ky}.sql", "w", encoding="utf-8") as f:
    f.write(f"DELETE FROM bang_tra WHERE ky_hieu_luc = '{ky}' AND bang IN ('kpi_sla', 'kpi_rtat', 'kpi_dt_tinh', 'kpi_24h');\n")
    for i in range(0, len(dong), 20):
        f.write("INSERT OR REPLACE INTO bang_tra (ky_hieu_luc, bang, khoa, gia_tri) VALUES\n" + ",\n".join(f"({q(ky)}, {q(b)}, {q(k)}, {q(json.dumps(v, ensure_ascii=False))})" for b, k, v in dong[i:i + 20]) + ";\n")
print({b: sum(x[0] == b for x in dong) for b in {x[0] for x in dong}})
