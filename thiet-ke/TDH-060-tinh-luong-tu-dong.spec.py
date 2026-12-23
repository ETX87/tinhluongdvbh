# BRD TDH-060. Dung: python ~/.claude/mau-BRD/dung_brd.py thiet-ke/TDH-060-tinh-luong-tu-dong.spec.py thiet-ke/TDH-060-tinh-luong-tu-dong.html
# So lieu trong man hinh la MINH HOA (repo cong khai: khong ghi ten / ma / so tien that).
RAIL = ('<div class="rail" style="background:linear-gradient(#6f6de0,#3f3db0)"><div class="lg"></div>'
        '<div class="it on">Kỳ lương</div><div class="it">Tham số</div><div class="it">Hệ thống</div></div>')
MUC = ["Tiến độ kỳ", "Rà ngoại lệ", "Các khoản theo người", "Tiền đò phà", "Danh sách theo ca", "Bảng lương CTV / Trạm", "Tạm tính trạm",
       "Phản hồi CTV / Trạm", "Thẻ phạt", "Chi trả", "Đối chiếu số chốt", "Ca của kỳ", "Nhật ký"]
MOC = [("Nhận dữ liệu", "01/01"), ("Máy tính", "02/01"), ("Rà ngoại lệ", "04/01"), ("Chốt bộ phận", "09/01"), ("HCNS kiểm", "11/01"),
       ("Trình EO", "12/01"), ("Gửi · khiếu nại", "14/01"), ("Chi · khoá kỳ", "15/01")]


def st(kieu, chu):
    return f'<span class="st {kieu}">{chu}</span>'


def luong(dang):
    o = ""
    for i, (t, h) in enumerate(MOC, 1):
        lop, so = ("ok", "✓") if i < dang else ("now", i) if i == dang else ("", i)
        o += f'<div class="s {lop}"><i>{so}</i>{t}<br>{h}</div>'
    return f'<div class="tl">{o}</div>'


def the_so(ds):
    return ('<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:0 0 8px">'
            + "".join(f'<div class="b"><small style="color:#6e6e73">{a}</small><br><b style="font-size:14px">{b}</b></div>' for a, b in ds) + '</div>')


def bang(cot, dong, phai=()):
    r = lambda i: ' class="r"' if i in phai else ""
    return ('<table class="lon"><tr>' + "".join(f"<th{r(i)}>{c}</th>" for i, c in enumerate(cot)) + "</tr>"
            + "".join("<tr>" + "".join(f"<td{r(i)}>{x}</td>" for i, x in enumerate(d)) + "</tr>" for d in dong) + "</table>")


def may(on, tren, than, trai, nut):
    menu = ('<div class="menu2"><h4>Kỳ lương</h4>' + "".join(f'<div class="m sub{" on" if m == on else ""}">{m}</div>' for m in MUC) + '</div>')
    bar = f'<div class="bar"><span>{trai}</span><span>{nut}</span></div>'
    return (f'<div class="mk">{RAIL}{menu}<div class="main"><div class="hdr"><h2>{on}</h2><div><span class="chip on">Kỳ 12/2026 ▾</span>{tren}</div></div>'
            f'{than}{bar}</div></div>')


def dt(tieu, dong, nut, chan=True):
    d = "".join(f'<div class="dg"><span><b>{a}</b><br><small>{b}</small></span>{c}</div>' for a, b, c in dong)
    c = '<div class="ft"><span class="on">Kỳ lương</span><span>Tham số</span><span>Hệ thống</span></div>' if chan else ""
    return (f'<div class="mb"><div class="top"><span>{tieu}</span></div><div style="padding:8px 12px;background:#fff">{d}'
            f'<div style="padding:10px 0 4px;text-align:center">{nut}</div></div>{c}</div>')


P = lambda x: f'<span class="btn p">{x}</span>'
N = lambda x: f'<span class="btn">{x}</span>'
CO = '<span class="nhan luc">Đã có</span> '
THIEU = '<span class="nhan vang">Phải làm</span> '
TIM = '<span class="chip">🔍 Tìm</span><span class="chip">Cột</span><span class="chip">Excel</span>'


def hinh(n, html_may, ct_may, html_dt, ct_dt):
    return [{"tieu_de": f"Màn hình bước {n} — máy tính", "html": html_may, "chu_thich": ct_may},
            {"tieu_de": f"Màn hình bước {n} — điện thoại", "html": html_dt, "chu_thich": ct_dt}]


CONG = ('<div class="mb"><div class="top"><span>Lương tháng 12/2026</span></div><div style="padding:10px 12px;background:#fff">'
        '<small style="color:#5856d6;font-weight:600">TRUNG TÂM BẢO HÀNH 3T</small><br><b>CTV 01</b>'
        + "".join(f'<div class="dg"><span>{a}</span><b>{b}</b></div>' for a, b in [
            ("Công ca sau KPI", "4.600.000"), ("Di chuyển sau KPI", "3.050.000"), ("Thưởng hoàn thành sớm", "350.000"), ("Tổng trước thuế", "8.000.000"),
            ("Thuế TNCN", "− 800.000"), ("Các khoản giảm trừ", "− 250.000"), ("TỔNG THỰC LĨNH", "6.950.000")])
        + '<p style="color:#6e6e73;margin:8px 0">Hạn khiếu nại: hết ngày <b>14/01/2027</b>. Quá hạn không phản hồi coi như đồng ý.</p>'
        + '<span class="btn p">Đồng ý phiếu lương</span> <span class="btn">Khiếu nại</span></div></div>')

BRD = {
    "ten": "Tính lương tự động BO Bảo hành (CTV · Trạm · KTV)",
    "tieu_de_phu": "BRD TDH-060",
    "ban": 1, "ngay": "23/12/2026", "lan": "đầy đủ", "ma_may": "TDH-060",
    "thay": "Bản đầu theo mẫu chuẩn", "trang_thai": "Chờ Giám đốc duyệt",
    "phu": "App Tính lương · tinhluongdvbh.dichvu3t.workers.dev · 8 bước = 8 mốc của một kỳ lương. Màn hình dưới đây minh hoạ kỳ 12/2026 "
           "(tên người và số tiền là ví dụ, không phải số thật).",
    "hien_trang": [
        "Mỗi kỳ, BO Bảo hành tính lương qua <b>52 bước làm tay</b> bằng Excel, Zalo và mail. File chuyển nhiều vòng giữa Làm lương, Rà công ca, HCNS, KSNB, B2B "
        "nên dễ lệch số, khó trả lời “vì sao ra số này”, và tới <b>ngày 18</b> mới chi lương CTV / Trạm.",
        "Giám đốc đã duyệt phương án ngày 17/12/2026: máy nhận 25 bước, bỏ 2 bước, 6 bước máy chuẩn bị để người quyết. Phần ký, HCNS kiểm và chi tiền vẫn do người làm.",
        "<b>Đã có:</b> app bản 0.012. Chạy lại kỳ 10/2026 cho CTV / Trạm, kết quả <b>lệch 0đ</b> so với bảng lương đã chốt (137 người, lọc nước và điều hoà).",
        "<b>Chưa chạy được kỳ mới:</b> số liệu T10 được nạp bằng công cụ kỹ thuật, không đi qua nút bấm trên app. Với kỳ 11 và 12, app còn thiếu 3 đoạn: "
        "cổng lấy ca từ DVBH, đoạn đưa ca vừa lấy vào phần tính lương, và chỗ nhập số KPI. Lương KTV cũng chưa có. Chi tiết ở mục “Việc phải xong trước kỳ T12”.",
    ],
    "khung_chung": "<style>.mk .btn.p,.mb .btn.p{background:#5856d6;border-color:#5856d6}.mk .chip.on{background:#5856d6;border-color:#5856d6}"
                   ".mk .menu2 .m.on{background:#eeeefc;color:#5856d6}.bar .btn{margin-left:5px}.mb .ft .on{color:#5856d6}.bang .st,.dau .st{font-size:12px;white-space:normal}.hoi li p{font-size:12.5px!important}"
                   "@media(max-width:860px){.mk{overflow-x:auto;grid-template-columns:52px 150px 640px}}</style>"
                   "<b>Khung chung:</b> mọi bước nằm trong menu <b>Kỳ lương</b>. Chọn kỳ ở thanh trên. Màn <b>Tiến độ kỳ</b> vẽ 8 mốc trên một đường ngang: "
                   "mốc đã xong, mốc đang làm, mốc quá hạn; bấm <b>▾ Xem chi tiết</b> để xem hạn, người và giờ.<br>"
                   "<b>Cách dùng giống nhau ở mọi màn:</b> bảng kiểu Excel, lọc và sắp xếp trên tiêu đề cột, tick nhiều dòng, xuất Excel ở thanh trên. "
                   "Nút làm việc nằm ở thanh dưới cùng. Điện thoại hiện mỗi dòng thành một thẻ.<br>"
                   "<b>Nguyên tắc:</b> máy tính mặc định, người chỉ xem ca có cờ. Mọi sửa tay phải có lý do. Đơn giá, mức phạt, trọng số đổi theo kỳ ngay trên app.",
    "cot_buoc": ["#", "Bước", "Ai", "Ở đâu", "Hạn (tháng sau)", "Trạng thái khi xong"],
    "chu_thich_bang": "Kỳ T12: hạn từ 01/01 đến 15/01/2027. Các bước 1–8 áp dụng cho CTV / Trạm; lương KTV có lịch riêng, xem mục “Lương KTV”.",
    "buoc": [
        {"so": 1, "ten": "Nhận dữ liệu", "mo_ta": "mở kỳ, lấy ca hoàn thành trong tháng", "ai": "<b>Làm lương</b>", "o_dau_ngan": "Tiến độ kỳ", "han": "Ngày 1",
         "o_dau": "Kỳ lương › <b>Tiến độ kỳ</b>", "khi_nao": "Ngày 1 tháng sau", "trang_thai": "L1 · Đã có dữ liệu", "app_ghi": "Bản chụp ca của kỳ, nguồn, giờ lấy",
         "thao_tac": ["Bấm <kbd>Mở kỳ lương</kbd>, chọn kỳ và phiên bản tham số (đơn giá, mức phạt, trọng số KPI).",
                      "Bấm <kbd>Lấy ca từ DVBH</kbd>. App chụp một lần toàn bộ ca hoàn thành trong tháng.",
                      "Xem thẻ số <b>Ca trong kỳ</b> và <b>KTV / CTV / Trạm có ca</b>, so với số ca trên DVBH.",
                      "Nếu lấy lại, ca của kỳ được thay toàn bộ, không cộng dồn."],
         "ghi_lai": ["Kỳ, phiên bản tham số, số ca, giờ lấy, người bấm.", "Log mẫu: <i>01/01/2027 08:05 · Làm lương · Đánh dấu xong mốc · Nhận dữ liệu</i>",
                     CO + "nút bấm và màn hình.", THIEU + "DVBH mở cổng trả ca và cấp khoá; hiện bấm nút sẽ báo lỗi chưa có khoá."],
         "man_hinh": hinh(1, may("Tiến độ kỳ", "", luong(1) + the_so([("Ca trong kỳ", "—"), ("Người có ca", "—"), ("Phiên bản tham số", "12/2026"), ("Lấy dữ liệu lúc", "—")])
                                 + bang(["Kỳ", "Đang ở mốc", "Số ca", "Nguồn ca"], [["<b>12/2026</b>", st("toi", "Nhận dữ liệu"), "—", "Chưa có"], ["10/2026", st("da", "Đã khoá"), "17.755", "Excel (đối chứng)"]], (2,)),
                                 "Mốc 1 · Nhận dữ liệu", P("Lấy ca từ DVBH")),
                          "Đường ngang 8 mốc cho biết ngay kỳ đang ở đâu; việc cần làm nằm ở thanh dưới.",
                          dt("Tiến độ kỳ · 12/2026", [("1 · Nhận dữ liệu", "Hạn 01/01/2027", st("toi", "Đang làm")), ("2 · Máy tính", "Hạn 02/01/2027", st("chua", "Chưa tới"))], P("Lấy ca từ DVBH")),
                          "Điện thoại xem được tiến độ và bấm được việc của mốc đang làm.")},
        {"so": 2, "ten": "Máy tính", "mo_ta": "máy đề xuất từng ca rồi tính ra lương", "ai": "<b>Làm lương</b> bấm, máy làm", "o_dau_ngan": "Rà ngoại lệ · Bảng lương", "han": "Ngày 2",
         "o_dau": "<b>Rà ngoại lệ</b> › <kbd>Máy đề xuất</kbd>, rồi <b>Bảng lương CTV / Trạm</b> › <kbd>Tính lương</kbd>", "khi_nao": "Ngày 2, và tính lại sau mỗi lần sửa",
         "trang_thai": "L2 · Đã tính lần đầu", "app_ghi": "Kết quả từng ca, từng người và cách tính",
         "thao_tac": ["Bấm <kbd>Máy đề xuất</kbd>. Máy xếp dịch vụ, sự vụ, km, vùng, mã dịch vụ và lập danh sách ca cần người rà.",
                      "Sang Bảng lương, bấm <kbd>Tính lương</kbd>.",
                      "Bấm một người để xem thu nhập, thuế, giảm trừ và từng ca gốc.",
                      "Ai có số bất thường thì kiểm từ ca gốc, không sửa thẳng vào tổng."],
         "ghi_lai": ["Từng ca: di chuyển, công ca, KPI, thưởng. Từng người: thu nhập → thuế / VAT → giảm trừ → thực lĩnh.",
                     CO + "công thức CTV / Trạm lọc nước và điều hoà, KPI, thưởng ca (T10 lệch 0đ).",
                     THIEU + "đưa ca lấy ở bước 1 vào phần tính lương, và chỗ nhập số KPI của kỳ mới."],
         "man_hinh": hinh(2, may("Bảng lương CTV / Trạm", TIM, bang(["Tên", "Loại", "Số ca", "KPI", "Trước thuế", "Thuế / VAT", "Giảm trừ", "Thực lĩnh"],
                                 [["<b>CTV 01</b>", "CTV", "62", "96%", "8.000.000", "− 800.000", "− 250.000", "<b>6.950.000</b>"],
                                  ["<b>Trạm A</b>", "Trạm", "148", "91%", "20.000.000", "+ 1.600.000", "− 300.000", "<b>21.300.000</b>"],
                                  ["<b>CTV 02</b>", "CTV", "21", "88%", "3.200.000", "0", "0", "<b>3.200.000</b>"]], (2, 3, 4, 5, 6, 7)),
                                 "Mốc 2 · Máy tính", N("Gửi phiếu lương…") + P("Tính lương")),
                          "CTV từ 5 triệu trở lên khấu trừ thuế TNCN 10%; Trạm cộng VAT theo từng trạm (ví dụ Trạm A 8%).",
                          dt("Bảng lương · 12/2026", [("CTV 01", "62 ca · KPI 96%", "<b>6.950.000</b>"), ("Trạm A", "148 ca · KPI 91%", "<b>21.300.000</b>")], P("Tính lương")),
                          "Mỗi người một thẻ; bấm thẻ để xem vì sao ra số.")},
        {"so": 3, "ten": "Rà ngoại lệ", "mo_ta": "người chỉ xem ca có cờ, một vòng duy nhất", "ai": "<b>Rà công ca</b> (TNGS, kỹ thuật, người nhập km)", "o_dau_ngan": "Rà ngoại lệ", "han": "Ngày 4",
         "o_dau": "Kỳ lương › <b>Rà ngoại lệ</b> › tab Cần rà", "khi_nao": "Ngày 2 đến hết ngày 4", "trang_thai": "L3 · Đã rà xong", "app_ghi": "Người rà, giờ, trước → sau, lý do",
         "thao_tac": ["Mở tab <kbd>Cần rà</kbd>. Danh sách gồm: 33% ca lọc nước rủi ro cao nhất, ca nạp gas, thiếu km hoặc trên 100 km, toàn bộ ca điều hoà.",
                      "Tick các ca đúng, bấm <kbd>Giữ như máy</kbd>.", "Ca sai: bấm <kbd>Sửa thành…</kbd>, chọn dịch vụ / sự vụ và ghi lý do.",
                      "Ca thiếu km: bấm <kbd>Nhập km…</kbd>. Cặp điểm đi – đến được lưu để kỳ sau máy tự tra.",
                      "Rà hết thì bấm <kbd>Xong: Rà ngoại lệ</kbd> ở Tiến độ kỳ; Làm lương tính lại."],
         "ghi_lai": ["Log mẫu: <i>03/01/2027 10:12 · Rà công ca · Bảo hành tại nhà → Khảo sát · lý do: khách không thay linh kiện</i>",
                     "Ca không nằm trong danh sách thì máy chốt.", "Thử trên T10: rà 33% số ca bắt được 83% ca cần sửa, nên vẫn có ca sai lọt qua; CTV / Trạm còn quyền khiếu nại ở bước 7.",
                     CO + "toàn bộ thao tác của bước này."],
         "man_hinh": hinh(3, may("Rà ngoại lệ", '<span class="seg"><span class="on" style="background:#5856d6">Cần rà</span><span>Tất cả</span></span>' + TIM,
                                 the_so([("Ca cần rà", "3.600"), ("Đã rà", "2.250"), ("Còn lại", "1.350"), ("Khác máy đề xuất", "410")])
                                 + bang(["☐", "Mã ca", "Người làm", "Lý do cần rà", "Máy đề xuất", "Kết quả hiện tại", "Km"],
                                        [["☑", "<b>CA-0001</b>", "CTV 01", st("toi", "Rủi ro cao"), "Bảo hành tại nhà", "Bảo hành tại nhà", "18"],
                                         ["☑", "<b>CA-0002</b>", "Trạm A", st("toi", "Nạp gas"), "Nạp gas", "Nạp gas", "42"],
                                         ["☐", "<b>CA-0003</b>", "CTV 02", st("qua", "Thiếu km"), "Khảo sát", "Khảo sát", "thiếu"]], (6,)),
                                 "Đã chọn 2 ca", N("Nhập km…") + N("Sửa thành…") + P("Giữ như máy")),
                          "Cột “Lý do cần rà” nói vì sao máy đưa ca ra; tick nhiều ca để xử lý một lần.",
                          dt("Rà ngoại lệ · còn 1.350", [("CA-0001 · CTV 01", "Máy: Bảo hành tại nhà · 18 km", st("toi", "Rủi ro cao")), ("CA-0003 · CTV 02", "Máy: Khảo sát", st("qua", "Thiếu km"))], N("Sửa thành…") + " " + P("Giữ như máy")),
                          "Bấm thẻ để đọc cách xử lý KTV đã ghi rồi quyết.")},
        {"so": 4, "ten": "Chốt bộ phận", "mo_ta": "các bộ phận nhập khoản của mình, gửi tạm tính cho Trạm", "ai": "<b>HCNS · KSNB · B2B · Quản lý duyệt · Làm lương</b>", "o_dau_ngan": "Các khoản · Đò phà · Thẻ phạt · Tạm tính trạm", "han": "Ngày 5 gửi tạm tính, ngày 9 chốt",
         "o_dau": "<b>Các khoản theo người · Tiền đò phà · Danh sách theo ca · Thẻ phạt · Tạm tính trạm</b>", "khi_nao": "Ngày 4 đến hết ngày 9",
         "trang_thai": "L4 · Bộ phận đã chốt", "app_ghi": "Từng khoản, người nhập, người duyệt, số tạm tính đã chốt",
         "thao_tac": ["<b>HCNS</b>: Các khoản theo người › <kbd>Nhập file Excel</kbd> (linh kiện, cọc, thu hộ, Q3). File có một dòng lỗi thì app không nạp dòng nào và chỉ rõ dòng sai.",
                      "<b>KSNB</b>: Thẻ phạt › <kbd>+ Ghi nhận thẻ</kbd> → người bị phạt giải trình 1 lần → <kbd>Chốt…</kbd> hoặc <kbd>Huỷ thẻ…</kbd>.",
                      "<b>Quản lý duyệt</b>: Tiền đò phà › <kbd>Duyệt</kbd> / <kbd>Từ chối…</kbd> theo mức tiền.",
                      "<b>B2B</b>: Danh sách theo ca › nhập thưởng BH019 / chương trình ATG.",
                      "<b>Làm lương</b>: Tạm tính trạm › <kbd>Gửi tạm tính trạm…</kbd> trong ngày 5. Trạm phản hồi đến hết ngày 9, rồi bấm <kbd>Xong: Chốt bộ phận</kbd>."],
         "ghi_lai": ["Số xuất hoá đơn của Trạm = tạm tính tháng này + chênh lệch tháng trước + VAT. Bấm gửi là số tạm tính được chốt.",
                     "Thẻ phạt đã chốt tự thành khoản “Phạt thẻ”. Xoá khoản phải có lý do.", CO + "cả 5 màn.",
                     THIEU + "giải trình ca B2B và mã EO (chờ mẫu của B2B); nút nhập thẻ phạt bằng Excel (code xong 22/12, chưa đưa lên)."],
         "man_hinh": hinh(4, may("Tạm tính trạm", TIM, the_so([("Tổng giá trị xuất hoá đơn", "33.260.000"), ("Chênh lệch tháng trước", "− 300.000"), ("Tổng thực nhận dự kiến", "32.960.000"), ("Trạng thái", "Chưa gửi")])
                                 + bang(["Trạm", "Tạm tính", "Chênh tháng trước", "VAT", "Giá trị xuất hoá đơn", "Giảm trừ", "Thực nhận dự kiến"],
                                        [["<b>Trạm A</b>", "20.000.000", "− 500.000", "1.560.000", "<b>21.060.000</b>", "300.000", "20.760.000"],
                                         ["<b>Trạm B</b>", "12.000.000", "+ 200.000", "0", "<b>12.200.000</b>", "0", "12.200.000"]], (1, 2, 3, 4, 5, 6)),
                                 "Mốc 4 · Chốt bộ phận", P("Gửi tạm tính trạm…")),
                          "Ví dụ Trạm A: (20.000.000 − 500.000) × 8% = 1.560.000 VAT, xuất hoá đơn 21.060.000.",
                          dt("Tiền đò phà · chờ duyệt", [("CA-0011 · CTV 01", "40.000đ · có ảnh vé", st("toi", "Mức 1")), ("CA-0015 · Trạm A", "150.000đ · có ảnh vé", st("toi", "Mức 2"))], N("Từ chối…") + " " + P("Duyệt")),
                          "Quản lý duyệt tiền đò phà trên điện thoại; mỗi khoản ghi rõ mức duyệt.")},
        {"so": 5, "ten": "HCNS kiểm", "mo_ta": "kiểm độc lập trước khi trình", "ai": "<b>HCNS</b>", "o_dau_ngan": "Bảng lương · Tiến độ kỳ", "han": "Ngày 11",
         "o_dau": "<b>Bảng lương CTV / Trạm</b>, <b>Nhật ký</b>, rồi <b>Tiến độ kỳ</b>", "khi_nao": "Ngày 10 đến hết ngày 11", "trang_thai": "L5 · HCNS đã kiểm", "app_ghi": "Người kiểm, giờ, ghi chú",
         "thao_tac": ["Mở Bảng lương, sắp theo <b>Thực lĩnh</b> để xem người cao nhất và thấp nhất; bấm từng người để xem từng khoản.",
                      "Mở <b>Nhật ký</b> xem các lần sửa tay trong kỳ và lý do.",
                      "Sai thì báo Làm lương sửa ở Rà ngoại lệ hoặc Các khoản, tính lại rồi kiểm lại.", "Đúng thì vào Tiến độ kỳ, bấm <kbd>Xong: HCNS kiểm</kbd> kèm ghi chú."],
         "ghi_lai": ["Log mẫu: <i>11/01/2027 15:40 · HCNS · Đánh dấu xong mốc · HCNS kiểm</i>", CO + "xem số, nhật ký, đánh dấu mốc.",
                     THIEU + "app chặn đánh dấu nhảy cóc: hiện mốc sau vẫn đánh dấu được khi mốc trước chưa xong."],
         "man_hinh": hinh(5, may("Tiến độ kỳ", "", luong(5) + bang(["Mốc", "Hạn", "Xong lúc", "Người"], [["✓ Máy tính", "02/01", "02/01 09:20", "Làm lương"], ["✓ Rà ngoại lệ", "04/01", "04/01 16:05", "Rà công ca"],
                                 ["✓ Chốt bộ phận", "09/01", "09/01 17:00", "Làm lương"], ["<b>5 · HCNS kiểm</b>", "<b>11/01</b>", "—", "HCNS"]]), "Mốc 5 · HCNS kiểm · vai trò: HCNS", P("Xong: HCNS kiểm")),
                          "HCNS chỉ thấy nút của mốc mình phụ trách.",
                          dt("Tiến độ kỳ · 12/2026", [("4 · Chốt bộ phận", "Xong 09/01 17:00", st("da", "Xong")), ("5 · HCNS kiểm", "Hạn 11/01/2027", st("toi", "Đang làm"))], P("Xong: HCNS kiểm")),
                          "Kiểm xong đánh dấu được ngay trên điện thoại.")},
        {"so": 6, "ten": "Trình EO", "mo_ta": "một tờ trình lương thay các tờ trình rời", "ai": "<b>Làm lương</b> trình, <b>Giám đốc</b> duyệt trên EO", "o_dau_ngan": "Bảng lương · EO · Tiến độ kỳ", "han": "Ngày 12",
         "o_dau": "<b>Bảng lương</b> › Excel → <b>EO</b> → <b>Tiến độ kỳ</b>", "khi_nao": "Ngày 12, sau khi HCNS kiểm", "trang_thai": "L6 · EO đã duyệt", "app_ghi": "Mã EO trong ghi chú mốc",
         "thao_tac": ["Bấm <kbd>Excel</kbd> ở Bảng lương để lấy bảng đủ cột.", "Lập một tờ trình lương trên EO, đính kèm bảng này.", "Giám đốc duyệt trên EO như hiện nay.",
                      "Có duyệt rồi mới bấm <kbd>Xong: Trình EO</kbd>, ghi mã EO vào ghi chú. Phiếu lương chỉ gửi được sau mốc này."],
         "ghi_lai": ["Mã EO, người đánh dấu, giờ.", CO + "xuất Excel, chặn gửi phiếu khi mốc này chưa xong.", THIEU + "nút xuất sẵn tờ trình (chờ mẫu tờ trình của Làm lương). Chưa có thì soạn tay như hiện nay."],
         "man_hinh": hinh(6, may("Tiến độ kỳ", "", luong(6) + '<div class="b"><h5>Xong mốc: Trình EO</h5><div class="pn" style="border:0;box-shadow:none;padding:0"><label>Ghi chú</label><div class="in">Mã EO tờ trình lương T12: (nhập mã)</div></div></div>',
                                 "Mốc 6 · Trình EO", N("Xem ca của kỳ") + P("Xong: Trình EO")),
                          "Mã EO ghi ngay tại mốc để sau này tra lại được tờ trình.",
                          dt("Tiến độ kỳ · 12/2026", [("5 · HCNS kiểm", "Xong 11/01 15:40", st("da", "Xong")), ("6 · Trình EO", "Hạn 12/01/2027", st("toi", "Đang làm"))], P("Xong: Trình EO")),
                          "Giám đốc xem tiến độ kỳ bất cứ lúc nào.")},
        {"so": 7, "ten": "Gửi phiếu · khiếu nại", "mo_ta": "CTV / Trạm xem số của mình và trả lời trong hạn", "ai": "<b>Làm lương</b> gửi, <b>CTV / Trạm</b> trả lời", "o_dau_ngan": "Bảng lương · Phản hồi · link riêng", "han": "Hết ngày 14",
         "o_dau": "<b>Bảng lương</b> › gửi; <b>Phản hồi CTV / Trạm</b> › xử lý; CTV / Trạm mở <b>link trong mail</b>", "khi_nao": "Ngày 12 đến hết ngày 14", "trang_thai": "L7 · Hết hạn khiếu nại",
         "app_ghi": "Mail đã gửi, đồng ý / khiếu nại, câu trả lời",
         "thao_tac": ["Làm lương bấm <kbd>Gửi phiếu lương…</kbd>, xem trước, chọn <kbd>Gửi ngay</kbd> hoặc hẹn giờ. App báo ai thiếu email.",
                      "CTV / Trạm mở link riêng trong mail (không cần đăng nhập), bấm <kbd>Đồng ý phiếu lương</kbd> hoặc <kbd>Khiếu nại</kbd> kèm mã ca.",
                      "Trạm bấm thêm <kbd>Khai hoá đơn đã xuất</kbd>.",
                      "Làm lương vào Phản hồi, bấm <kbd>Chấp nhận…</kbd> hoặc <kbd>Từ chối…</kbd> kèm trả lời. Chấp nhận không tự đổi tiền: phải sửa ca / khoản rồi tính lại.",
                      "Hết ngày 14 không phản hồi thì coi như đồng ý; nút tự khoá."],
         "ghi_lai": ["Từng mail: chờ / đã gửi / lỗi. Từng phản hồi: nội dung, mã ca, người xử lý, trả lời.", "Link chỉ mở được số của đúng người đó, hết hạn sau 60 ngày.", CO + "gửi mail, link riêng, màn Phản hồi.",
                     THIEU + "tạo và kết nối hộp thư lương, gửi thử, rồi mới bật gửi thật. Hiện app ở <b>chế độ thử</b>, không mail nào ra ngoài."],
         "man_hinh": hinh(7, may("Phản hồi CTV / Trạm", TIM, the_so([("Cần xử lý", "2"), ("Quá 2 ngày chưa xử lý", "0"), ("Đã đồng ý", "96"), ("Hoá đơn đã khai", "31")])
                                 + bang(["☐", "Người", "Loại", "Nội dung", "Mã ca", "Trạng thái"], [["☑", "<b>CTV 02</b>", "Khiếu nại", "Ca này đi 2 lần", "CA-0003", st("toi", "Mới")], ["☐", "<b>Trạm A</b>", "Hoá đơn", "Đã xuất 21.060.000", "—", st("toi", "Mới")]]),
                                 "Đã chọn 1", N("Từ chối…") + P("Chấp nhận…")),
                          "Mọi khiếu nại về một chỗ, có trạng thái và câu trả lời, thay cho Zalo / mail.", CONG,
                          "Trang CTV / Trạm mở từ link trong mail: thấy từng khoản, đồng ý hoặc khiếu nại trong hạn.")},
        {"so": 8, "ten": "Chi · khoá kỳ", "mo_ta": "ghi nhận đã chi rồi khoá số", "ai": "<b>HCNS / Kế toán</b> chi, <b>Làm lương</b> khoá", "o_dau_ngan": "Chi trả · Tiến độ kỳ", "han": "Ngày 15",
         "o_dau": "Kỳ lương › <b>Chi trả</b>, rồi <b>Tiến độ kỳ</b>", "khi_nao": "Ngày 15", "trang_thai": "L8 · Đã khoá", "app_ghi": "Ngày chi, chứng từ, số tiền từng người",
         "thao_tac": ["Chuyển tiền ngoài app theo quy trình hiện nay. App không chuyển tiền.", "Vào Chi trả, tick người đã chi, bấm <kbd>Ghi nhận đã chi…</kbd>, nhập ngày và số chứng từ.",
                      "Xem thẻ <b>Chưa chi</b> và <b>Lệch sau khi chi</b>, cả hai phải bằng 0.", "Bấm <kbd>Xong: Chi · khoá kỳ</kbd>. Từ đó không ai sửa được số của kỳ; chỉ Quản trị mở lại được."],
         "ghi_lai": ["Số tiền chi được giữ theo lúc ghi nhận; nếu lương tính lại sau đó, app báo lệch.", CO + "ghi nhận chi, khoá kỳ, mở khoá.",
                     THIEU + "chặn ghi nhận chi khi HCNS chưa kiểm hoặc EO chưa duyệt. Yêu cầu đã chốt, app hiện chưa chặn."],
         "man_hinh": hinh(8, may("Chi trả", TIM, the_so([("Phải chi", "31.450.000"), ("Đã chi", "28.250.000"), ("Chưa chi", "3.200.000"), ("Lệch sau khi chi", "0")])
                                 + bang(["☐", "Tên", "Loại", "Thực lĩnh", "Trạng thái", "Ngày chi", "Chứng từ"], [["", "<b>CTV 01</b>", "CTV", "6.950.000", st("da", "Đã chi"), "15/01/2027", "UNC-01"],
                                         ["", "<b>Trạm A</b>", "Trạm", "21.300.000", st("da", "Đã chi"), "15/01/2027", "UNC-01"], ["☑", "<b>CTV 02</b>", "CTV", "3.200.000", st("toi", "Chưa chi"), "—", "—"]], (3,)),
                                 "Đã chọn 1 người", P("Ghi nhận đã chi…")),
                          "Phải chi = 6.950.000 + 21.300.000 + 3.200.000 (3 người ở ví dụ bước 2).",
                          dt("Chi trả · 12/2026", [("CTV 01", "15/01/2027 · UNC-01", st("da", "6.950.000")), ("CTV 02", "Chưa chi", st("toi", "3.200.000"))], P("Ghi nhận đã chi…")),
                          "Còn ai chưa chi nhìn thấy ngay.")},
    ],
    "muc_them": [
        {"tieu_de": "Việc phải xong trước kỳ T12",
         "html": '<div class="the hoi">Ba dòng đầu là điều kiện bắt buộc: thiếu một dòng thì app không tính được kỳ mới bằng nút bấm.</div><div class="bang"><table>'
                 '<tr><th>#</th><th>Việc</th><th>Vì sao cần</th><th>Ai</th><th>Xong trước</th></tr>'
                 + "".join("<tr>" + "".join(f"<td>{x}</td>" for x in d) + "</tr>" for d in [
                     ("1", "<b>DVBH mở cổng trả ca</b> và cấp khoá cho app lương", "Chưa thấy phần này trong mã DVBH lưu trên máy (kiểm 23/12). Dự phòng: nhập ca bằng file Excel xuất từ DVBH", "Chuyên gia AI, cần đồng ý sửa app DVBH", "26/12"),
                     ("2", "<b>Đưa ca vừa lấy vào phần tính lương</b>", "Hiện ca lấy về chỉ xem được; máy đề xuất và tính lương đọc từ một bảng khác, mới nạp cho T10", "Chuyên gia AI", "26/12"),
                     ("3", "<b>Chỗ nhập số KPI của kỳ</b> (lọc nước 9 chỉ tiêu, điều hoà 6 tỷ lệ)", "T10 lấy từ file lương đã chốt. Kỳ mới chưa có đường nhập trên app", "Chuyên gia AI; Làm lương cấp file", "26/12"),
                     ("4", "Bảng lương CTV / Trạm và KTV <b>T11 đã chốt</b>", "Để chạy song song và so lệch 0đ. Chưa thấy trong thư mục dự án", "Làm lương", "26/12"),
                     ("5", "Logic <b>Q3</b>, file lỗi lặp 2 năm, dữ liệu đào tạo", "Cần cho lương KTV và KPI. Chưa có thì nhập tay trên app", "Quản lý Q3, kỹ thuật, đào tạo", "26/12"),
                     ("6", "Chặn đánh dấu mốc nhảy cóc; chặn ghi nhận chi khi chưa HCNS kiểm + EO", "Tránh chi trước khi duyệt", "Chuyên gia AI", "31/12"),
                     ("7", "Hộp thư lương: tạo, kết nối, gửi thử", "Chưa có thì không gửi được tạm tính ngày 5", "Chủ hệ thống", "31/12"),
                     ("8", "Xác nhận 5 trạm T10 có số thực trả khác số đề nghị", "Biết sửa tay vì quy tắc nào, để máy làm theo", "Làm lương", "26/12"),
                 ]) + '</table></div>'},
        {"tieu_de": "Lương KTV (đợt S4, chưa có trên app)",
         "html": '<div class="the"><b>Công thức:</b> thu nhập KTV = Q1 + phụ cấp + Q2 + Q3. Ca không thu được phí đối tác xét theo 10 điều kiện loại trừ.<ul>'
                 '<li><b>Ai:</b> Làm lương tính; Quản lý rà Q3; KTV xem lương của mình.</li><li><b>Khi nào:</b> ngày 20–28 hằng tháng. Kỳ đầu tiên trên app: T12, chạy 20–31/01/2027.</li>'
                 '<li><b>Ở đâu:</b> thêm mục “Bảng lương KTV” trong menu Kỳ lương, dùng lại khung của Bảng lương CTV / Trạm.</li>'
                 '<li><b>Điều kiện:</b> phải có logic Q3 và chạy lại KTV T10 / T11 lệch 0đ rồi mới dùng.</li></ul>Màn hình chi tiết của phần KTV sẽ vẽ ở bản BRD sau, khi có logic Q3.</div>'},
        {"tieu_de": "Mức duyệt tiền đò phà",
         "html": '<div class="bang"><table><tr><th>Mức</th><th>Số tiền</th><th>Ai duyệt</th></tr><tr><td>1</td><td>Dưới 50.000đ</td><td>TNGS (Rà công ca) hoặc Quản lý duyệt</td></tr>'
                 '<tr><td>2</td><td>Từ 50.000đ đến dưới 200.000đ</td><td>Quản lý duyệt</td></tr><tr><td>3</td><td>Từ 200.000đ</td><td>Người được chỉ định duyệt mức 3, hoặc Quản trị</td></tr></table></div>'
                 '<p class="phu">Tiền đã duyệt cộng vào phí di chuyển, không nhân KPI, vẫn chịu thuế (chủ hệ thống chốt 17/12/2026).</p>'},
    ],
    "phan_quyen": {"tieu_de": "Phân quyền", "cot": ["Vai", "Làm gì", "Không làm được", "Cài thế nào"],
                   "dong": [["<b>Làm lương</b>", "Mở kỳ, tính, rà, nhập khoản, gửi mail, xử lý khiếu nại, sửa đơn giá, ghi nhận chi, khoá kỳ", "Mở lại kỳ đã khoá; chốt thẻ phạt", "Vai trò “Làm lương”"],
                            ["<b>Rà công ca</b>", "Rà ngoại lệ, nhập km, khai và duyệt đò phà mức 1, đánh dấu mốc 3", "Nhập khoản tiền, gửi mail", "Vai trò “Rà công ca”"],
                            ["<b>HCNS</b>", "Nhập khoản trừ và Q3, đánh dấu mốc 5, ghi nhận chi", "Sửa ca, sửa đơn giá", "Vai trò “HCNS”"],
                            ["<b>CSKH / KSNB</b>", "Ghi nhận, chốt, huỷ thẻ phạt", "Các việc khác", "Vai trò “CSKH / KSNB”"],
                            ["<b>B2B</b>", "Nhập thưởng BH019 / ATG", "Các việc khác", "Vai trò “B2B”"],
                            ["<b>Quản lý duyệt</b>", "Duyệt đò phà trong mức", "Các việc khác", "Vai trò “Quản lý duyệt”"],
                            ["<b>Giám đốc · Chỉ xem · Đào tạo</b>", "Xem", "Thao tác", "Vai trò “Chỉ xem” / “Đào tạo”"],
                            ["<b>CTV / Trạm</b>", "Xem số của mình, đồng ý, khiếu nại, khai hoá đơn, giải trình thẻ", "Xem số người khác", "Link riêng trong mail"],
                            ["<b>Quản trị</b>", "Mọi việc, cấp tài khoản, mở lại kỳ đã khoá", "—", "Vai trò “Quản trị”"]]},
    "anh_huong": [
        ("Không thay đổi", "Chính sách và công thức lương đang áp dụng (trừ câu 5 bên dưới, nếu Giám đốc chọn B). Duyệt trên EO, HCNS kiểm, chuyển tiền vẫn do người làm."),
        ("Người bị ảnh hưởng", "Làm lương, Rà công ca, HCNS, KSNB, B2B, Quản lý duyệt làm trên app thay vì gửi file. CTV / Trạm phản hồi qua link, có hạn."),
        ("Hệ thống liên quan", "DVBH phải mở thêm cổng đọc ca (chỉ đọc). Không sửa dữ liệu trong DVBH."),
        ("Chi phí", "Dùng Cloudflare sẵn có và Gmail API miễn phí; dự kiến không phát sinh phí dịch vụ. Nếu cần lưu ảnh hoá đơn / vé trên app thì phải chọn nơi lưu, sẽ xin ý kiến riêng."),
        ("Thời gian", "Song song T11: 26–27/12 · KTV + Q3: 24–30/12 · nghiệm thu, đào tạo: 28–31/12 · chạy thật T12 từ 01/01/2027. "
                      "Lịch này <b>rất sát</b> và phụ thuộc cổng DVBH, bảng lương T11 và logic Q3."),
        ("Rủi ro chính", "Tính sai thì chi sai tiền: giữ HCNS kiểm + EO, đối chiếu lệch 0đ, có nhật ký và khoá kỳ. Dữ liệu tới muộn: nhập tay trên app hoặc làm cách cũ cho phần đó."),
        ("Nghiệm thu", "① T10 và T11 chạy lại lệch 0đ từng người, từng khoản; <b>T11 phải đi bằng nút bấm từ bước 1 đến 8</b>, không nạp bằng công cụ kỹ thuật. "
                       "② Mỗi vai trò chỉ làm được việc của mình. ③ Kỳ khoá không sửa được. ④ Gửi thử đúng người, đúng số. ⑤ Giám đốc ký biên bản nghiệm thu v1.0."),
        ("Đo sau kỳ T12", "Dữ liệu có ngày 1 (đang là ngày 4–8) · chi CTV / Trạm ngày 15 (đang là ngày 18) · không bước nào trễ vì chờ rà công ca · lệch 0đ · giờ công Làm lương giảm từ 30% (cần ghi giờ kỳ T11 làm mốc)."),
    ],
    "da_chot": {"ngay": "17/12/2026", "y": [
        "Phương án tự động hoá 52 bước; kỳ T12 chạy chính thức trên app từ 01/01/2027.",
        "Mốc mới: dữ liệu ngày 1 · rà công ca hạn ngày 4 · chi CTV / Trạm ngày 15.",
        "Máy chốt mặc định; khiếu nại trên app trong hạn, quá hạn coi như đồng ý; giải trình 1 lần; ca chỉ rà 1 vòng.",
        "Gộp các tờ trình vào một tờ trình lương. Giữ người ở khâu ký, HCNS kiểm và chi tiền."]},
    "xin_chot": [
        "<b>Cho sửa app DVBH để mở cổng trả ca cho app lương?</b> Cổng chỉ đọc, có khoá riêng. Em đề xuất đồng ý, đồng thời làm sẵn đường nhập ca bằng Excel phòng khi cổng chưa kịp ngày 01/01.",
        "<b>Nếu đến 31/12 chạy song song T11 vẫn còn lệch thì kỳ T12 làm thế nào?</b>"
        + ab("A · Vẫn chi theo app", "Đúng mốc T12 chạy hẳn trên app, sửa phần lệch ở kỳ sau.", "Có thể chi sai tiền rồi phải truy thu.",
             "B · Chạy cả hai cách", "Tính T12 bằng cả app và Excel, <b>chi theo Excel</b>, tìm hết nguyên nhân lệch.", "Tốn công thêm một kỳ nhưng không chi sai.")
        + "Em đề xuất <b>B</b>. Anh / chị chọn A hay B?",
        "<b>Lương KTV T11 vẫn tính bằng Excel?</b> App chỉ chạy để so; KTV dùng app từ kỳ T12. Em đề xuất đồng ý, vì phần KTV chưa có trên app.",
        "<b>Ban hành 2 quy định áp dụng từ kỳ T12:</b> (1) rà công ca xong trong ngày 4; (2) CTV / Trạm phản hồi tạm tính đến hết ngày 9, khiếu nại phiếu lương đến hết ngày 14, quá hạn coi như đồng ý. "
        "Em đề xuất ban hành trước 31/12 để có căn cứ khoá nút.",
        "<b>Thưởng hoàn thành sớm điều hoà khi một khách có từ 3 ca trong ngày.</b> Ví dụ 3 ca ở tỉnh, mỗi ca xong dưới 12 giờ, mức thưởng 90.000đ:"
        + ab("A · Như file hiện nay", "Ca 1: 90.000 · ca 2: 0 · ca 3: <b>90.000</b> → tổng 180.000đ.", "Công thức chỉ bỏ thưởng đúng ca thứ 2, giống lỗi hơn là chủ ý. T10 có 7 nhóm dạng này.",
             "B · Chỉ thưởng ca đầu", "Ca 1: 90.000 · ca 2: 0 · ca 3: <b>0</b> → tổng 90.000đ.", "Một khách, một ngày, một lần thưởng.")
        + "Em đề xuất <b>B</b>, áp dụng từ kỳ T12; T10 và T11 giữ nguyên để đối chiếu. Anh / chị chọn A hay B?",
        "<b>Ai được xem bảng lương của mọi người?</b>"
        + ab("A · Như hiện nay", "Mọi tài khoản đã duyệt đều xem được toàn bộ bảng lương, kể cả B2B, Đào tạo.", "Tiện nhưng lộ lương rộng hơn mức cần.",
             "B · Chỉ người cần", "Quản trị, Giám đốc, Làm lương, HCNS xem đủ. Vai trò khác chỉ thấy màn việc của mình.", "Kín hơn; cần sửa phân quyền trước kỳ T12.")
        + "Em đề xuất <b>B</b>. Anh / chị chọn A hay B?",
        "<b>Bật gửi mail thật từ kỳ T12?</b> Em đề xuất bật sau khi gửi thử nội bộ đúng; lần đầu gửi trước cho 2–3 trạm, ổn mới gửi hết.",
    ],
    "ban_cu": ["bản khai báo dạng chữ 21/12/2026 (lưu ở máy, không đưa lên GitHub)"],
}
