# BRD: menu theo vai tro + tien do 1 ca. Dung: python ~/.claude/mau-BRD/dung_brd.py thiet-ke/viec-theo-vai-tro.spec.py thiet-ke/viec-theo-vai-tro.html
# KHO CONG KHAI: ten nguoi, ma ca, so tien trong hinh deu la minh hoa. So viec cho = dem that ky 11/2026 ngay 30/12/2026.
RAIL = ('<div class="rail" style="background:linear-gradient(#7d7bff,#5856d6)"><div class="lg"></div><div class="it on">Việc chờ</div>'
        '<div class="it">Kỳ lương</div><div class="it">Tham số</div><div class="it">Hệ thống</div></div>')
S = lambda t, m="#6e6e73", n="#f0f0f3": f'<span style="float:right;background:{n};color:{m};border-radius:99px;padding:0 7px;font-size:11px;font-weight:700">{t}</span>'
DO_ = lambda t: S(t, "#d70015", "#ffe7e5")
CAM_ = lambda t: S(t, "#9c4f00", "#fff1dc")
XL = lambda t="✓": S(t, "#1d8a3c", "#e2f6e7")
VIEC = [("Công ca máy chưa chắc", DO_("1.278")), ("Nạp gas", DO_("142")), ("Điều hoà", DO_("71")), ("Km ước, km xa, thiếu km", CAM_("287")), ("Chở máy, 2 lần, ca trùng", CAM_("226")), ("Doanh thu cần xem", XL("0"))]


def menu(on, mo=True):
    vai = lambda t, n: f'<div class="m{" on" if t == on else ""}"><b>{t}</b>{n}</div>'
    x = vai("Tất cả việc chờ", DO_("1.960"))
    x += vai("Giám sát", DO_("1.674"))
    if mo:
        x += "".join(f'<div class="m sub{" on" if t == on else ""}" style="padding-left:20px">{t}{n}</div>' for t, n in VIEC)
    x += vai("Đào tạo", CAM_("280")) + vai("Làm lương", CAM_("6")) + vai("B2B", XL()) + vai("KSNB", XL()) + vai("Quản lý duyệt", XL()) + vai("HCNS", XL())
    return f'<div class="menu2"><h4>Việc chờ</h4><div class="mo-ta">Kỳ 11/2026 · hạn gần xếp trên</div>{x}</div>'


hdr = lambda tieu, loc="": f'<div class="hdr"><h2>{tieu}</h2><div>{loc}</div></div>'
man = lambda on, tieu, loc, than, mo=True: '<div class="mk">' + RAIL + menu(on, mo) + '<div class="main">' + hdr(tieu, loc) + than + '</div></div>'
KY = '<span class="chip">Kỳ 11/2026 ▾</span>'
XANH, CAM, DO, XAM = (lambda t: f'<span class="st da">{t}</span>'), (lambda t: f'<span class="st" style="background:#fff1dc;color:#9c4f00">{t}</span>'), (lambda t: f'<span class="st qua">{t}</span>'), (lambda t: f'<span class="st chua">{t}</span>')
CP = '<span title="Sao chép" style="color:#86868b;cursor:pointer"> ⧉</span>'
LK = lambda t: f'<a style="color:#0058b0;font-weight:600;text-decoration:none">{t} ↗</a>'


def bang(cot, dong, phai=()):
    r = lambda i: ' class="r"' if i in phai else ""
    return ('<div style="overflow-x:auto"><table class="lon"><tr>' + "".join(f"<th{r(i)}>{c}</th>" for i, c in enumerate(cot)) + "</tr>"
            + "".join("<tr>" + "".join(f"<td{r(i)}>{x}</td>" for i, x in enumerate(d)) + "</tr>" for d in dong) + "</table></div>")


def luong(ds, nho=False):
    mau = {"may": ("#0071e3", "#fff", "M"), "tay": ("#2fb350", "#fff", "✓"), "cho": ("#ff9500", "#fff", "!"), "thieu": ("#ff3b30", "#fff", "✕"), "khoa": ("#e8e8ed", "#6e6e73", "🔒"), "chua": ("#fff", "#86868b", "")}
    o = ""
    for i, (ten, tt, phu) in enumerate(ds):
        n, c, k = mau[tt]
        o += (f'<div style="flex:1;min-width:0;text-align:center;position:relative">' + ('<i style="position:absolute;top:13px;left:calc(-50% + 14px);width:calc(100% - 28px);height:3px;background:#e3e3e8"></i>' if i else "")
              + f'<span style="position:relative;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:{n};color:{c};font-weight:700;font-size:13px;box-shadow:0 0 0 2px #fff{",0 0 0 4px #ffd9a0" if tt == "cho" else ""}">{k or i + 1}</span>'
              + ("" if nho else f'<div style="font-size:12px;font-weight:600;margin-top:4px">{ten}</div><div style="font-size:11px;color:#6e6e73">{phu}</div>') + '</div>')
    return f'<div style="display:flex;padding:10px 0">{o}</div>'


CA = [("Lấy ca", "may", "DVBH 01/12"), ("Người làm", "may", "CTV A"), ("Km", "cho", "ước 24 km"), ("Công ca", "cho", "chưa chắc 61%"), ("Danh sách riêng", "may", "không có"), ("KPI", "may", "đúng hạn"), ("Tiền của ca", "may", "tạm tính"), ("Chốt kỳ", "chua", "hạn 09/12")]
GHI = ('<p class="lu"><span style="color:#0071e3">● M</span> máy chốt · <span style="color:#2fb350">● ✓</span> người chốt · <span style="color:#ff9500">● !</span> cần người xem · '
       '<span style="color:#ff3b30">● ✕</span> thiếu, chưa tính được · 🔒 bị khoá</p>')
DS = bang(["Mã ca", "Người làm", "Tiến độ", "Máy chọn", "Vì sao cần xem", "Hạn", "Xử lý nhanh"],
          [["<b>SC0000001</b>" + CP + " " + LK("DVBH"), "CTV A" + CP, luong(CA, True), "Khảo sát", "Máy chắc 61%", DO("quá hạn 26 ngày"), '<span class="btn p">Đúng</span> <span class="btn">Sửa…</span>'],
           ["<b>SC0000002</b>" + CP + " " + LK("DVBH"), "Trạm B" + CP, luong([("", "may", ""), ("", "may", ""), ("", "may", ""), ("", "cho", ""), ("", "may", ""), ("", "may", ""), ("", "may", ""), ("", "chua", "")], True), "Bảo hành tại nhà", "Máy chắc 58%", DO("quá hạn 26 ngày"), '<span class="btn p">Đúng</span> <span class="btn">Sửa…</span>'],
           ["<b>SC0000003</b>" + CP + " " + LK("DVBH"), "CTV C" + CP, luong([("", "may", ""), ("", "may", ""), ("", "thieu", ""), ("", "cho", ""), ("", "may", ""), ("", "may", ""), ("", "chua", ""), ("", "chua", "")], True), "Lắp đặt", "Thiếu km", DO("quá hạn 26 ngày"), '<span class="btn">Nhập km…</span>']])
TONG = bang(["Bước trong luồng", "Việc", "Vai trò", "Đang chờ", "Hạn", "Không làm thì sao"],
            [["M1 Nhận dữ liệu", "Người chưa có trong danh sách, chưa xác nhận loại", "Làm lương", "<b>6</b>", DO("01/12"), "Ca của họ không vào lương, thuế có thể sai"],
             ["M3 Rà ngoại lệ", "Công ca, nạp gas, điều hoà", "Giám sát", "<b>1.491</b>", DO("04/12"), "Hết hạn máy tự chốt theo đề xuất"],
             ["M3 Rà ngoại lệ", "Km ước, km xa, thiếu km", "Giám sát", "<b>287</b>", DO("04/12"), "19 ca thiếu km bị tính 0đ di chuyển"],
             ["M3 Rà ngoại lệ", "Chở máy, đi 2 lần, ca trùng", "Giám sát", "<b>226</b>", DO("04/12"), "Không trả lời thì không tính"],
             ["M4 Chốt bộ phận", "Bài test, đào tạo", "Đào tạo", "<b>280</b>", DO("09/12"), "KPI tính thiếu 2 chỉ tiêu"],
             ["M4 Chốt bộ phận", "Các khoản trừ, thu hộ, cọc", "HCNS", "chưa nạp", DO("09/12"), "Thực lĩnh chưa trừ"],
             ["M6 Trình EO", "Bảng lương đã chốt", "Làm lương", XAM("chưa tới"), "12/12", "—"]], (3,))
POP = ('<div class="fs"><div class="pop" style="max-width:470px;margin:0 auto"><div class="ph"><b>Bước 4 · Công ca</b><span>×</span></div><div class="pb">'
       '<p><b>Máy chọn: Khảo sát · Không</b> ' + CAM("chắc 61%") + '</p><p class="lu">Vì sao: lỗi “Không có lỗi”, không thu tiền linh kiện, cách xử lý có chữ “kiểm tra”. Quy tắc cũ ra: Bảo hành tại nhà.</p>'
       + bang(["", "Dịch vụ", "Sự vụ", "Công ca", "Ai"], [["Máy", "Khảo sát", "Không", "***", "Máy 30/12 08:39"], ["Bản cũ", "—", "—", "—", "chưa ai sửa"]])
       + '<div class="in">Dịch vụ: Khảo sát ▾</div><div class="in">Sự vụ: Không ▾</div><div class="in">Lý do (bắt buộc khi sửa)…</div><p class="lu">Lưu xong lương của người này tự tính lại sau khoảng 1 phút.</p></div>'
       '<div class="pf"><span class="btn">Ca sau ›</span><span class="btn">Lưu sửa</span><span class="btn p">Đúng, giữ như máy</span></div></div></div>')
CHITIET = ('<div class="kv4" style="display:grid;grid-template-columns:repeat(4,1fr)"><div><small>Còn thiếu</small><br><b style="color:#c26400">2 bước</b></div><div><small>Máy chốt</small><br><b>5</b></div><div><small>Người chốt</small><br><b>0</b></div><div><small>Tiền ca tạm tính</small><br><b>***</b></div></div>'
           + luong(CA) + GHI + '<p><b>Việc cần làm ngay:</b> ' + CAM("Km: máy ước theo huyện, bấm để sửa") + " " + CAM("Công ca: máy chắc 61%") + '</p>'
           + bang(["Thông tin", "Giá trị", "Dữ liệu gốc"], [["Mã ca", "SC0000001" + CP, LK("Mở ca ở DVBH")], ["Người làm", "ctv.a01" + CP + " · CTV A", LK("Bảng lương người này")], ["Đơn linh kiện", "PO0000001" + CP, LK("Mở app Linh kiện")], ["Đơn Lada", "D0000001" + CP, XAM("Lada chưa có đường mở thẳng")]]))
KHOA = bang(["Tình huống", "Nút hiện ra sao", "Câu báo", "Cách gỡ"],
            [["Kỳ đã khoá sổ", "🔒 mờ", "Kỳ 10/2026 đã khoá 15/11 bởi Làm lương", "Chỉ Quản trị bỏ khoá, có lý do"], ["Đã chốt bộ phận", "🔒 mờ", "Đã chốt bộ phận 09/12, sửa sẽ làm lệch bảng đã trình", "Làm lương bỏ đánh dấu mốc"],
             ["Không đúng vai trò", "🔒 mờ", "Việc này của Đào tạo. Bạn đang là Giám sát", "Nút “Nhắc Đào tạo”"], ["Bước trước chưa xong", "Mờ", "Chưa có người làm nên chưa tính được công ca", "Bấm để tới bước 2"],
             ["Máy đang tính lại", "Đang chạy", "Máy đang tính lại, xong lúc khoảng 08:41", "Tự hết"], ["Dữ liệu gốc sai", "Bấm được", "Doanh thu lấy từ DVBH, sửa ở DVBH", LK("Mở đúng ca ở DVBH")]])
MB1 = ('<div class="mb"><div class="top"><span>Việc chờ · 11/2026</span><span class="chip on">Giám sát ▾</span></div><div style="padding:8px">'
       + "".join(f'<div class="dg"><span><b>{t}</b><br><small>{h}</small></span>{s}</div>' for t, h, s in [("Công ca máy chưa chắc", "quá hạn 26 ngày", DO("1.278")), ("Nạp gas", "quá hạn 26 ngày", DO("142")), ("Điều hoà", "quá hạn 26 ngày", DO("71")), ("Km cần xem", "quá hạn 26 ngày", CAM("287")), ("Chở máy, 2 lần, trùng", "quá hạn 26 ngày", CAM("226"))])
       + '</div><div class="ft"><span class="on">Việc chờ</span><span>Kỳ lương</span><span>Tìm</span></div></div>')
MB2 = ('<div class="mb"><div class="top"><span>SC0000001 ⧉ ↗</span>' + CAM("còn 2 bước") + '</div><div style="padding:8px">' + luong(CA, True)
       + '<div class="dg"><span><b>3 · Km</b><br><small>máy ước 24 km theo huyện</small></span>' + CAM("cần xem") + '</div><div class="dg"><span><b>4 · Công ca</b><br><small>Khảo sát, máy chắc 61%</small></span>' + CAM("cần xem")
       + '</div><div class="dg"><span><b>6 · KPI</b><br><small>đúng hạn, trong 24h</small></span>' + XANH("máy chốt") + '</div></div><div class="ft"><span>‹ Ca trước</span><span class="on">Đúng, giữ như máy</span><span>Ca sau ›</span></div></div>')

BRD = {
    "ten": "Việc chờ theo vai trò và tiến độ từng ca", "ban": 1, "ngay": "30/12/2026", "lan": "đầy đủ", "ma_may": "TDH-060", "thay": "Bản đầu", "trang_thai": "Chờ chốt",
    "phu": "App Tính lương BO Bảo hành › mục mới <b>Việc chờ</b>. Tên người, mã ca, mã đơn trong hình là minh hoạ. Số việc chờ là số đếm thật của kỳ 11/2026 trên bản thật, ngày 30/12/2026.",
    "hien_trang": [
        "Menu đang xếp theo <b>màn hình</b> (15 mục ở Kỳ lương), không theo người dùng. Muốn biết việc của mình phải mở từng màn rồi lọc.",
        "Máy đã tự chạy hết T11, để lại <b>1.593 ca</b> cần xem và <b>226 gợi ý</b> cần trả lời. Hai con số này nằm ở 2 màn khác nhau, không nơi nào cộng lại theo vai trò.",
        "Mở 1 ca <b>không thấy ca đang ở bước nào</b>: km ở màn Rà ngoại lệ, KPI ở màn khác, tiền ở Bảng lương. Không phân biệt được số do máy chốt hay do người chốt.",
        "Mã ca, mã người, mã đơn <b>chưa có nút sao chép</b> và chưa mở được sang dữ liệu gốc. Bị khoá thì chỉ hiện lỗi sau khi bấm.",
    ],
    "khung_chung": "<b>Thêm 1 mục đầu tiên ở cột trái: Việc chờ.</b> Cột 2 của mục này là danh sách vai trò, bấm vai trò thì xổ ra các nhánh việc, mỗi nhánh có số đang chờ. Các màn cũ giữ nguyên ở mục Kỳ lương.<br>"
                   "<b>Màu số:</b> đỏ = quá hạn · cam = còn hạn hoặc nên xem · xanh ✓ = hết việc. <b>Thứ tự:</b> hạn gần nhất lên đầu, hết việc xuống cuối.<br>"
                   "<b>Đếm không trùng:</b> 1 ca vướng 2 lý do thì hiện ở cả 2 nhánh nhưng số của vai trò chỉ đếm 1 lần. Vì vậy cộng các nhánh có thể lớn hơn số ở vai trò.<br>"
                   "<b>Nguyên tắc giữ nguyên:</b> máy vẫn tự tính 100%, việc chờ không chặn lương; người sửa xong máy tự tính lại sau khoảng 1 phút.<br>"
                   "<b>Bảng:</b> kiểu Excel, lọc và sắp xếp trên tiêu đề, phân trang 50 / 100 / 200; điện thoại dạng thẻ + tấm trượt.",
    "cot_buoc": ["#", "Bước", "Ai", "Ở đâu", "Khi nào", "Kết quả"],
    "buoc": [
        {"so": 1, "ten": "Bấm vai trò, thấy khối lượng việc", "mo_ta": "menu theo vai trò, nhánh theo việc",
         "ai": "<b>Mọi vai trò</b>", "o_dau_ngan": "Việc chờ · cột 2", "han": "Mỗi lần mở app",
         "o_dau": "<kbd>Việc chờ</kbd> › tên vai trò › nhánh việc", "khi_nao": "Đăng nhập là vào thẳng đây, mở sẵn đúng vai trò của mình", "trang_thai": "Biết ngay còn bao nhiêu việc", "app_ghi": "Không ghi, chỉ đếm; số tự cập nhật mỗi phút",
         "thao_tac": ["Mở app ⇒ cột 2 hiện các vai trò kèm số việc, vai trò của mình xổ sẵn.", "Bấm vai trò khác ⇒ xem việc đang chờ họ (chỉ xem nếu không đủ quyền).", "Bấm nhánh việc ⇒ danh sách đúng các ca / người cần xử lý.", "Chuột phải hoặc rê vào số ⇒ thấy: đang chờ · quá hạn · máy tự chốt lúc nào."],
         "ghi_lai": ["Danh sách vai trò và nhánh ở bảng dưới mục Phân quyền.", "Đường dẫn giữ vai trò + nhánh, gửi cho người khác mở đúng chỗ."],
         "man_hinh": [{"tieu_de": "Màn hình bước 1 — máy tính", "html": man("Công ca máy chưa chắc", "Giám sát · Công ca máy chưa chắc", KY + '<span class="chip">🔍 Mã ca, người…</span><span class="chip">≡ Bộ lọc</span><span class="btn">Excel</span>', DS), "chu_thich": "Cột 2: vai trò và nhánh việc kèm số chờ thật T11. Cột Tiến độ cho thấy ngay ca vướng ở bước nào."},
                      {"tieu_de": "Màn hình bước 1 — điện thoại", "html": MB1, "chu_thich": "Chọn vai trò ở góc phải; mỗi nhánh 1 thẻ."}]},
        {"so": 2, "ten": "Xem tổng tất cả việc", "mo_ta": "xếp theo luồng xử lý của kỳ", "ai": "<b>Làm lương · Quản lý · Quản trị</b>", "o_dau_ngan": "Việc chờ · Tất cả việc chờ", "han": "Hằng ngày khi chạy kỳ",
         "o_dau": "<kbd>Việc chờ</kbd> › <kbd>Tất cả việc chờ</kbd>", "khi_nao": "Muốn biết kỳ đang nghẽn ở đâu, ai đang giữ việc", "trang_thai": "Biết chỗ nghẽn", "app_ghi": "Không ghi; bấm Nhắc thì ghi nhật ký",
         "thao_tac": ["Bấm <kbd>Tất cả việc chờ</kbd> ⇒ các nhánh của mọi vai trò xếp theo 8 mốc của kỳ, mốc quá hạn tô đỏ.", "Cột “Không làm thì sao” nói rõ hậu quả, để biết việc nào phải làm trước.", "Bấm 1 dòng ⇒ vào đúng danh sách của nhánh đó."],
         "ghi_lai": ["Tổng = số việc không trùng của mọi vai trò."],
         "man_hinh": [{"tieu_de": "Màn hình bước 2 — máy tính", "html": man("Tất cả việc chờ", "Tất cả việc chờ", KY + '<span class="btn">Excel</span>', TONG, False), "chu_thich": "Xếp theo luồng xử lý M1 → M8, không theo vai trò."}]},
        {"so": 3, "ten": "Mở 1 ca, 3 giây biết tới đâu", "mo_ta": "8 bước nằm ngang, máy chốt hay người chốt", "ai": "<b>Mọi vai trò</b>", "o_dau_ngan": "Trang ca, mở từ mọi nơi", "han": "Khi cần xem 1 ca",
         "o_dau": "Bấm mã ca ở bất kỳ màn nào, hoặc tìm mã ca ở ô tìm trên cùng", "khi_nao": "Xử lý ca, trả lời khiếu nại", "trang_thai": "Biết bước xong, bước thiếu", "app_ghi": "Ai chốt từng bước, lúc nào, bản trước / sau",
         "thao_tac": ["Bấm mã ca ⇒ dòng đầu nói <b>còn thiếu mấy bước</b>; luồng 8 bước nằm ngang ngay dưới.", "Mỗi bước có ký hiệu: <b>M</b> máy chốt · <b>✓</b> người chốt · <b>!</b> cần xem · <b>✕</b> thiếu · 🔒 khoá. Rê chuột thấy người, giờ, giá trị.",
                      "Bấm vào bước ⇒ mở đúng ô xử lý của bước đó (bước 4 bên dưới).", "<kbd>▾ Xem chi tiết</kbd> ⇒ toàn bộ thông tin, công thức tiền, nhật ký. <kbd>Ca sau ›</kbd> ⇒ sang ca kế trong danh sách."],
         "ghi_lai": ["8 bước: Lấy ca → Người làm → Km → Công ca → Danh sách riêng → KPI → Tiền của ca → Chốt kỳ.", "Dữ liệu các bước đã có sẵn, không phải nhập thêm."],
         "man_hinh": [{"tieu_de": "Màn hình bước 3 — máy tính", "html": man("Công ca máy chưa chắc", "Ca SC0000001 <small>⧉ ↗</small>", CAM("còn 2 bước") + ' <span class="btn">‹ Ca trước</span><span class="btn">Ca sau ›</span>', CHITIET), "chu_thich": "2 bước cam là việc phải làm; các bước khác máy đã chốt."},
                      {"tieu_de": "Màn hình bước 3 — điện thoại", "html": MB2, "chu_thich": "Bước cần xem nằm trên cùng, nút chính ghim đáy."}]},
        {"so": 4, "ten": "Bấm vào bước để xử lý hoặc đánh giá", "mo_ta": "giữ như máy, sửa, hoặc bổ sung", "ai": "<b>Vai trò của bước đó</b>", "o_dau_ngan": "Trang ca · bấm vào bước", "han": "Trước hạn của mốc",
         "o_dau": "Trang ca › bấm bước, hoặc nút <kbd>Đúng</kbd> <kbd>Sửa…</kbd> ngay trên danh sách", "khi_nao": "Bước màu cam / đỏ; bước máy đã chốt vẫn đánh giá lại được", "trang_thai": "Bước chuyển sang ✓ người chốt", "app_ghi": "Người, giờ, giá trị trước / sau, lý do",
         "thao_tac": ["Bấm bước ⇒ hiện máy chọn gì, <b>vì sao</b>, chắc bao nhiêu phần trăm.", "<kbd>Đúng, giữ như máy</kbd> ⇒ xong, tự sang ca kế.", "Sai ⇒ chọn lại, ghi lý do ⇒ <kbd>Lưu sửa</kbd>. Máy tự tính lại lương người đó và học cho kỳ sau.", "Danh sách nhiều ca giống nhau ⇒ tick nhiều dòng ⇒ làm 1 lần."],
         "ghi_lai": ["Log: <code>30/12 09:20 · Giám sát A · SC0000001 · Công ca Khảo sát → Lắp đặt · lý do…</code>", "Bỏ kết quả người chốt thì bước quay về máy chốt."],
         "man_hinh": [{"tieu_de": "Ô xử lý bước Công ca", "html": POP, "chu_thich": "Các bước khác cùng kiểu: Km nhập số km, Người làm chọn người, Danh sách riêng trả lời Có / Không."}]},
        {"so": 5, "ten": "Mã nào cũng sao chép và mở được gốc", "mo_ta": "⧉ sao chép, ↗ mở dữ liệu gốc", "ai": "<b>Mọi vai trò</b>", "o_dau_ngan": "Mọi bảng, thẻ, trang chi tiết", "han": "Bất kỳ lúc nào",
         "o_dau": "Cạnh mọi mã ca, mã người, mã đơn, mã dịch vụ", "khi_nao": "Đối chiếu, gửi mã cho người khác", "trang_thai": "Đã chép / đã mở", "app_ghi": "Không ghi",
         "thao_tac": ["Bấm <kbd>⧉</kbd> ⇒ chép đúng mã, hiện ✓ khoảng 1 giây, không mở dòng.", "Bấm <kbd>↗</kbd> ⇒ mở tab mới tới đúng dữ liệu gốc. Mã ca ⇒ mở đúng ca ở DVBH.", "Mã người ⇒ bảng lương của người đó. Số tiền ⇒ các ca tạo ra số đó.", "Số cần cập nhật ⇒ bấm vào số là tới đúng ô sửa, không phải tự tìm màn."],
         "ghi_lai": ["DVBH đã có đường mở thẳng 1 ca, dùng được ngay.", "Đơn Lada và app Linh kiện: kiểm khi làm. Nơi nào chưa có đường mở thẳng thì chỉ hiện ⧉, <b>không hiện link hỏng</b>."]},
        {"so": 6, "ten": "Bị khoá thì nói rõ lý do", "mo_ta": "báo trước khi bấm, kèm cách gỡ", "ai": "<b>Mọi vai trò</b>", "o_dau_ngan": "Mọi nút và bước", "han": "Khi không được sửa",
         "o_dau": "Ngay trên nút / bước bị khoá", "khi_nao": "Kỳ khoá, sai vai trò, thiếu bước trước, máy đang tính", "trang_thai": "Hiểu vì sao và làm gì tiếp", "app_ghi": "Không ghi",
         "thao_tac": ["Bước bị khoá hiện 🔒 ngay từ đầu, không đợi bấm mới báo.", "Bấm vào ⇒ thấy lý do, ai khoá, lúc nào, cách gỡ.", "Việc của vai trò khác ⇒ có nút <kbd>Nhắc</kbd> gửi vào Việc chờ của họ."],
         "ghi_lai": ["Bấm Nhắc: ghi người nhắc, ca, giờ. Không gửi mail."],
         "man_hinh": [{"tieu_de": "Các trường hợp khoá", "html": KHOA, "chu_thich": "Máy chủ vẫn kiểm quyền như cũ, phần này chỉ giúp hiểu trước khi bấm."}]},
    ],
    "phan_quyen": {"tieu_de": "Vai trò, nhánh việc và quyền", "cot": ["Vai trò trên menu", "Nhánh việc (xếp theo hạn)", "Đang chờ T11", "Quyền hiện nay → đổi"],
                   "dong": [["<b>Làm lương</b>", "Người chưa có trong danh sách · chưa xác nhận loại · phản hồi CTV / Trạm · chốt, trình EO, gửi bảng lương · máy báo lỗi", "6", "Giữ nguyên"],
                            ["<b>Giám sát</b>", "Công ca · nạp gas · điều hoà · km · chở máy, 2 lần, ca trùng · doanh thu cần xem", "1.674", "Là vai trò “Rà công ca” đang có, đổi tên hiển thị (câu 1)"],
                            ["<b>B2B</b>", "Thưởng BH019 / ATG", "0", "Giữ nguyên"], ["<b>Đào tạo</b>", "Bài test · đào tạo", "280", "Đang chỉ xem → <b>cho nhập 2 chỉ tiêu này</b> (câu 5)"],
                            ["<b>KSNB</b>", "Thẻ phạt chờ chốt · giải trình mới", "0", "Giữ nguyên"], ["<b>Quản lý duyệt</b>", "Đò phà chờ duyệt · Q3 chờ duyệt", "0", "Giữ nguyên"],
                            ["<b>HCNS</b>", "Các khoản trừ · kiểm bảng lương · ghi nhận đã chi", "chưa nạp", "Giữ nguyên"], ["<b>Quản trị</b>", "Tài khoản chờ duyệt · lỗi hệ thống", "0", "Giữ nguyên, thấy mọi vai trò"]]},
    "anh_huong": [
        ("Không thay đổi", "Cách tính lương, KPI, luồng tự chạy, 8 mốc và hạn. Các màn cũ và đường dẫn cũ vẫn dùng được. Đối chiếu T10 vẫn phải 0đ."),
        ("Thay đổi", "Màn mở đầu là Việc chờ. Mã ca ở mọi bảng bấm được. Vai trò Đào tạo được nhập 2 chỉ tiêu (nếu chốt câu 5)."),
        ("Hệ thống liên quan", "Chỉ mở đường dẫn sang DVBH, không cần DVBH sửa gì. Không thêm khoá."),
        ("Chi phí", "Không phát sinh dịch vụ ngoài."),
        ("Thời gian", "Khoảng 2 giờ làm của Claude, chia 5 phần, mỗi phần 1 commit: (1) đếm việc + menu · (2) trang ca 8 bước · (3) xử lý tại chỗ · (4) mã sao chép + link · (5) khoá có lý do + kiểm thử. Chưa tính thời gian chờ chốt."),
        ("Cách kiểm", "Số ở menu = số dòng khi bấm vào, đủ 8 vai trò. Tổng không đếm trùng. Mỗi trạng thái bước thử 1 ca thật. Sai vai trò thì máy chủ chặn. Người mới nhìn 1 ca nói đúng bước đang thiếu trong 3 giây. Điện thoại 390px không tràn."),
    ],
    "xin_chot": [
        "<b>Giám sát xem ca nào?</b>" + ab("A · Mọi giám sát thấy tất cả", "Mở ra thấy cả 1.674 việc toàn quốc.", "Không ai biết phần nào của mình.",
                                          "B · Mỗi giám sát thấy khu vực của mình", "Giám sát miền Bắc 1 chỉ thấy việc của KTV khu vực đó; Quản trị thấy hết.", "Rõ trách nhiệm; cần anh/chị gửi danh sách giám sát – khu vực.")
        + "Em đề xuất <b>B</b>. Anh/chị chọn A hay B?",
        "<b>Nhánh “Doanh thu” của Giám sát gồm gì?</b> A: chỉ đơn Q3 có cảnh báo (Q3 chưa bật nên hiện là 0). B: thêm ca có doanh thu không khớp công ca, ví dụ có tiền linh kiện mà máy xếp Khảo sát. Em đề xuất <b>B</b>.",
        "<b>Có cho xem việc của vai trò khác không?</b> A: chỉ thấy vai trò của mình. B: thấy số của mọi vai trò nhưng chỉ xử lý được việc của mình. Em đề xuất <b>B</b>, đúng ý bấm vai trò nào cũng xem được khối lượng.",
        "<b>Ca máy đã chốt, có cần người xác nhận không?</b> A: phải xác nhận từng ca. B: không cần, nhưng bấm vào vẫn đánh giá Đúng / Sai được. Em đề xuất <b>B</b>, giữ hướng tự động 100%.",
        "<b>Đào tạo tự nhập bài test và đào tạo?</b> A: vẫn gửi file cho Làm lương. B: Đào tạo nhập hoặc tải file ngay ở việc của mình. Em đề xuất <b>B</b>.",
        "<b>Số trên menu tính cho kỳ nào?</b> A: cộng mọi kỳ chưa khoá. B: theo kỳ đang chọn, có dấu nhắc nếu kỳ khác còn việc. Em đề xuất <b>B</b>, để T10 và T11 không lẫn nhau.",
    ],
}
