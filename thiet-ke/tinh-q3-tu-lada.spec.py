# BRD: Tinh Q3 tu dong tu Lada. Dung: python ~/.claude/mau-BRD/dung_brd.py thiet-ke/tinh-q3-tu-lada.spec.py thiet-ke/tinh-q3-tu-lada.html
# KHO CONG KHAI: khong ghi nguong / ty le thuong, ma KTV, so tien tung nguoi, tong doanh thu. Ban noi bo: seed/PHAN_TICH_Q3.md (khong commit).

RAIL = ('<div class="rail" style="background:linear-gradient(#7d7bff,#5856d6)"><div class="lg"></div>'
        '<div class="it on">Kỳ lương</div><div class="it">Tham số</div><div class="it">Hệ thống</div></div>')


def menu(on, nhom="Kỳ lương"):
    m = lambda t: f'<div class="m sub{" on" if t == on else ""}">{t}</div>'
    muc = ["Các khoản theo người", "Q3 doanh thu", "Bảng lương CTV / Trạm"] if nhom == "Kỳ lương" else ["Hằng số &amp; bảng nhỏ", "Bảng giá Q3", "Chính sách Q3"]
    return f'<div class="menu2"><h4>{nhom}</h4><div class="mo-ta">Kỳ 12/2026</div>' + "".join(map(m, muc)) + '</div>'


def hdr(tieu, loc):
    return f'<div class="hdr"><h2>{tieu}</h2><div>{loc}</div></div>'


def bang(cot, dong, phai=()):
    r = lambda i: ' class="r"' if i in phai else ""
    return ('<div style="overflow-x:auto"><table class="lon"><tr>' + "".join(f"<th{r(i)}>{c}</th>" for i, c in enumerate(cot)) + "</tr>"
            + "".join("<tr>" + "".join(f"<td{r(i)}>{x}</td>" for i, x in enumerate(d)) + "</tr>" for d in dong) + "</table></div>")


def the(ds):
    return ('<div class="kv4" style="display:grid;grid-template-columns:repeat(4,1fr)">' + "".join(f"<div><small>{a}</small><b>{b}</b></div>" for a, b in ds) + "</div>")


def man(on, tieu, loc, than, nhom="Kỳ lương"):
    return '<div class="mk">' + RAIL + menu(on, nhom) + '<div class="main">' + hdr(tieu, loc) + than + '</div></div>'


XANH, CAM, DO, XAM = (lambda t: f'<span class="st da">{t}</span>'), (lambda t: f'<span class="st dang">{t}</span>'), (lambda t: f'<span class="st qua">{t}</span>'), (lambda t: f'<span class="st chua">{t}</span>')
KY = '<span class="chip">Kỳ 12/2026 ▾</span>'

B1 = bang(["Mục", "Giá trị kỳ 12/2026", "Đổi được"],
          [["Tỉnh áp dụng", "Hà Nội · HCM · Bình Dương · Đồng Nai", "✓"], ["Ngưỡng và tỷ lệ theo bậc", "2 vùng × 3 bậc × 4 loại doanh thu", "✓"],
           ["Tách giai đoạn miền Nam", "Từ ngày 24 xét bậc riêng", "✓ bật / tắt"], ["Thưởng mốc", "5 mốc theo vùng, riêng hạng LV2 / LV3", "✓"],
           ["Hệ số nguồn · hệ số năng suất", "1 · 1", "✓"], ["Bảng giá tách loại linh kiện", "Bảng giá Q3 kỳ 11/2026 (2.540 mã)", "Màn riêng, đã có"]])
B2 = bang(["Đơn Lada", "Ca DVBH", "KTV", "Tỉnh", "Sản phẩm", "Kiểm tổng tiền"],
          [["D0000001", "SC0000001", "KTV A", "Hà Nội", "Màng RO ×1 · Phí dịch vụ ×1", XANH("Khớp DVBH")], ["D0000002", "SC0000002", "KTV B", "HCM", "Lõi 1, 2, 3", XANH("Khớp DVBH")],
           ["D0000003", "—", "KTV A", "Hà Nội", "Bơm 24V ×1", CAM("Không có mã ca")], ["D0000004", "SC0000004", "KTV C", "Đồng Nai", "Mã 2012010999 ×1", DO("Mã chưa có giá")]])
B3 = bang(["Người", "Thường", "Màng · Korihome", "Gói", "Bậc", "Q3 tạm", "Trạng thái"],
          [["<b>KTV A</b>", "31,0 tr", "11,0 tr", "2,1 tr", "2", "***", CAM("2 cờ")], ["<b>KTV B</b>", "36,5 tr", "1,2 tr", "0", "1", "***", XANH("Sạch")],
           ["KTV C", "24,0 tr", "3,1 tr", "0", "—", "0", XAM("Dưới ngưỡng")]], (1, 2, 3, 5))
B4 = bang(["Cờ", "Ví dụ", "Xử lý", "Chặn duyệt?"],
          [["Mã linh kiện chưa có giá", "Mã màng mới trên đơn", "Thêm vào Bảng giá Q3", "Có, nếu đơn của người đạt bậc"], ["Tổng tiền Lada khác DVBH", "Lệch 1 đơn", "Chọn số đúng + lý do", "Có"],
           ["Sát ngưỡng ± 5%", "Thiếu ít tiền là lên / xuống bậc", "Xem danh sách đơn, xác nhận", "Có"], ["Đơn không có mã ca", "Lead “Bảo hành”", "Xác nhận tính / bỏ", "Không, chỉ đếm"],
           ["Tài khoản không nối được người", "Tài khoản dùng chung, tài khoản trạm", "Gán người hoặc loại", "Có"], ["Đơn đổi sau khi duyệt", "Lada sửa / huỷ đơn", "Chênh lệch sang kỳ sau", "Không"]])
B5 = bang(["", "Người", "Bậc", "Q3 đề nghị", "So kỳ trước", "Cờ còn mở"], [["☑", "KTV A", "2", "***", "+8%", "0"], ["☑", "KTV B", "1", "***", "mới đạt", "0"], ["☐", "KTV D", "3", "***", "+62%", DO("1")]], (3, 4))
POP = ('<div class="fs"><div class="pop" style="max-width:430px;margin:0 auto"><div class="ph"><b>KTV A · Q3 kỳ 12/2026</b><span>×</span></div><div class="pb">'
       '<p class="lu">Vì sao ra số này</p>' + bang(["Loại", "Doanh thu", "Tỷ lệ", "Tiền"], [["Thường", "31,0 tr", "a%", "***"], ["Màng · Korihome", "11,0 tr", "b%", "***"], ["Gói từ mức giá trị cao", "2,1 tr", "c%", "***"], ["Thưởng mốc", "44,1 tr", "—", "0"]], (1, 2, 3))
       + '<p class="lu">57 đơn · 55 khớp DVBH · 2 không có mã ca. Bấm loại ⇒ danh sách đơn.</p></div><div class="pf"><span class="btn">Đóng</span><span class="btn p">Xem 57 đơn</span></div></div></div>')
MB = ('<div class="mb"><div class="top"><span>Q3 · 12/2026</span><span class="chip on">Chờ duyệt ×</span></div><div style="padding:8px">'
      '<div class="dg"><span><b>KTV A</b><br><small>44,1 tr · bậc 2 · 0 cờ</small></span>' + CAM("chờ duyệt") + '</div>'
      '<div class="dg"><span><b>KTV D</b><br><small>tăng 62% so kỳ trước</small></span>' + DO("1 cờ") + '</div></div>'
      '<div class="ft"><span class="on">Duyệt (1)</span><span>Trả lại…</span></div></div>')

BRD = {
    "ten": "Tính Q3 tự động từ Lada", "ban": 1, "ngay": "25/12/2026", "lan": "đầy đủ", "ma_may": "TDH-060", "thay": "Bản đầu", "trang_thai": "Chờ chốt",
    "phu": "App Tính lương BO Bảo hành › Kỳ lương › <b>Q3 doanh thu</b> (màn mới) và Tham số › <b>Chính sách Q3</b> (màn mới). Tên người, mã đơn, doanh thu trong hình là minh hoạ. "
           "Ngưỡng, tỷ lệ thưởng và số tiền thật để ở bản nội bộ, không ghi ở đây vì kho mã công khai.",
    "hien_trang": [
        "Q3 đang tính bằng file Excel dán tay. File T11/2026 có <b>2 lỗi</b>: cột tiền bị dán lệch 1 dòng (1.821 / 1.822 đơn), khiến <b>79% doanh thu tính sai người</b>; "
        "và cột “Mốc 2” có ký tự thừa nên hoa hồng của mọi người ra 0đ.",
        "Q3 có tỷ lệ riêng cho màng RO, lõi Korihome, gói dịch vụ. DVBH chỉ có tổng tiền linh kiện mỗi ca nên <b>không tính được từ DVBH</b>. Lada có mã + số lượng từng món và tổng tiền đơn.",
        "Đã thử trên dữ liệu thật: kéo 1.823 đơn T11 trong 1,6 giây; tổng tiền Lada khớp DVBH <b>1.063 / 1.068 ca</b> nối được; công thức khớp <b>88 / 88</b> khoản hoa hồng của bảng cũ T11/2024.",
        "Tính lại T10/2026: đúng cả <b>4 / 4 người</b> được trả; 3 người lệch 0,1–2,5%, <b>1 người máy cao hơn 17,5% chưa rõ nguyên nhân</b> (cần file Q3 T10). Khoảng 25% ca T10 chưa nối được với Lada, chủ yếu ca ngày 1–8.",
    ],
    "khung_chung": "<b>Nguyên tắc:</b> máy kéo đơn và tính mỗi ngày; người chỉ xử lý cờ và duyệt. Mỗi số Q3 bấm vào ra tới từng đơn. Chính sách và bảng giá áp <b>theo kỳ</b>, không viết cứng trong mã.<br>"
                   "<b>Phạm vi (đã chốt):</b> chỉ 4 tỉnh Hà Nội, HCM, Bình Dương, Đồng Nai.<br>"
                   "<b>Dữ liệu cá nhân:</b> app không lưu tên, SĐT, địa chỉ khách từ Lada; chỉ giữ mã đơn, mã ca, KTV, tỉnh, ngày, sản phẩm, tiền.<br>"
                   "<b>Khung:</b> bảng kiểu Excel (lọc chọn nhiều, sắp xếp, xuất Excel trên 1 dòng thanh trên), phân trang 50 / 100 / 200; điện thoại dạng thẻ + tấm trượt; nút duyệt ở thanh đáy.",
    "buoc": [
        {"so": 1, "ten": "Cài chính sách Q3 theo kỳ", "mo_ta": "tỉnh, ngưỡng, tỷ lệ, thưởng mốc, hệ số",
         "ai": "<b>Làm lương</b> (Quản lý duyệt xác nhận)", "o_dau_ngan": "Tham số · Chính sách Q3", "han": "Trước ngày 1 của kỳ, khi có thay đổi",
         "o_dau": "Tham số › <kbd>Chính sách Q3</kbd> · <kbd>Bảng giá Q3</kbd> (đã có từ v0.013)", "khi_nao": "Khi công ty đổi chính sách / giá; không đổi thì tự dùng của kỳ trước",
         "trang_thai": "Q1 · Đã có chính sách", "app_ghi": "Phiên bản theo kỳ, giá trị trước / sau, lý do, người sửa",
         "thao_tac": ["Mở <kbd>Chính sách Q3</kbd> ⇒ thấy bộ đang áp cho kỳ và kỳ nào đang dùng nó.", "<kbd>Tạo cho kỳ mới…</kbd> ⇒ sao từ kỳ trước ⇒ bấm dòng để sửa ⇒ lý do ⇒ <kbd>Lưu</kbd>.",
                      "<kbd>Xem trước ảnh hưởng</kbd> ⇒ máy tính thử trên kỳ gần nhất, hiện số người và tổng Q3 thay đổi.", "Nhập danh sách người hạng LV2 / LV3, thử việc, hỗ trợ tối thiểu (tay hoặc Excel)."],
         "ghi_lai": ["Kỳ đã khoá thì chính sách và bảng giá kỳ đó chỉ xem.", "Log: <code>28/12 09:10 · Làm lương · Q3 kỳ 01/2027 · hệ số nguồn 1 → 0,9 · lý do…</code>"],
         "man_hinh": [{"tieu_de": "Màn hình bước 1 — máy tính", "html": man("Chính sách Q3", "Chính sách Q3", KY + '<span class="btn">Xem trước ảnh hưởng</span>', B1, "Tham số"), "chu_thich": "Mỗi dòng 1 mục; bấm vào ra bảng ngưỡng / tỷ lệ chi tiết."}]},
        {"so": 2, "ten": "Máy kéo đơn Lada mỗi ngày", "mo_ta": "lọc đúng phạm vi, nối với ca DVBH, kiểm tổng tiền",
         "ai": "<b>Máy</b>", "o_dau_ngan": "Q3 doanh thu · tab Đơn", "han": "06:15 hằng ngày, tới khi duyệt",
         "o_dau": "Kỳ lương › Q3 doanh thu › tab <kbd>Đơn</kbd>", "khi_nao": "Tự động; Làm lương bấm <kbd>Kéo lại</kbd> khi cần",
         "trang_thai": "Q2 · Đã có đơn", "app_ghi": "Đơn (không có thông tin khách), lần kéo, số đơn thêm / đổi / mất",
         "thao_tac": ["Máy gọi Lada: đơn Thành công, 4 tỉnh, nguồn KRF Tổng đài Bảo hành + KRF Sự cố, ngày hẹn trong kỳ. Kéo lại cả tháng mỗi lần để bắt đơn sửa muộn.",
                      "Nối đơn với ca DVBH bằng mã ca trong ô ghi chú; so tổng tiền hai bên.", "Lada lỗi / bận ⇒ thử lại 3 lần, vẫn lỗi ⇒ giữ dữ liệu lần trước và báo Làm lương, <b>không</b> tính trên dữ liệu thiếu.",
                      "Số đơn giảm trên 10% so với lần kéo trước ⇒ không ghi đè, bật cờ để người xem."],
         "ghi_lai": ["Log: <code>02/01 06:15 · Máy · 1.826 đơn · thêm 12 · đổi 3 · khớp DVBH 1.390 · không có mã ca 419</code>"],
         "man_hinh": [{"tieu_de": "Màn hình bước 2 — máy tính", "html": man("Q3 doanh thu", "Q3 doanh thu", '<span class="chip on">Đơn</span><span class="chip">Người</span><span class="chip">Cờ 6</span>' + KY + '<span class="btn">Excel</span>',
                       the([("Đơn trong kỳ", "1.826"), ("Khớp DVBH", "1.390"), ("Không có mã ca", "419"), ("Lần kéo cuối", "06:15")]) + B2), "chu_thich": "Mỗi đơn nói rõ đã khớp chưa, vướng gì."}]},
        {"so": 3, "ten": "Máy tách tiền và tính Q3 tạm", "mo_ta": "từ sản phẩm ra 4 loại doanh thu, ra bậc, ra tiền",
         "ai": "<b>Máy</b> (Làm lương xem)", "o_dau_ngan": "Q3 doanh thu · tab Người", "han": "Ngay sau mỗi lần kéo / đổi giá / đổi chính sách",
         "o_dau": "Kỳ lương › Q3 doanh thu › tab <kbd>Người</kbd>", "khi_nao": "Tự động", "trang_thai": "Q3 · Tạm tính", "app_ghi": "Từng đơn tách thành thường / màng · Korihome / gói; bậc, tỷ lệ, tiền từng người",
         "thao_tac": ["Mỗi đơn: màng RO, Korihome = giá trong Bảng giá Q3 × số lượng (không vượt tổng đơn); đơn có gói thì phần còn lại là tiền gói; phần còn lại nữa là hàng thường.",
                      "Cộng theo người ⇒ xét bậc ⇒ nhân tỷ lệ từng loại, hệ số nguồn, hệ số năng suất ⇒ cộng thưởng mốc.", "Bấm 1 người ⇒ “Vì sao ra số này” ⇒ từng loại ⇒ từng đơn.",
                      "Người dưới ngưỡng vẫn hiện, kèm số còn thiếu để lên bậc."],
         "ghi_lai": ["Kết quả tạm ghi đè mỗi lần tính; bản đã duyệt được chụp riêng."],
         "man_hinh": [{"tieu_de": "Màn hình bước 3 — máy tính", "html": man("Q3 doanh thu", "Q3 doanh thu", '<span class="chip">Đơn</span><span class="chip on">Người</span><span class="chip">Cờ 6</span>' + KY, B3), "chu_thich": "Tiền che trong BRD; trên app hiện số thật."},
                      {"tieu_de": "Chi tiết 1 người", "html": POP, "chu_thich": "Mỗi con số truy được tới đơn."}]},
        {"so": 4, "ten": "Xử lý cờ cảnh báo", "mo_ta": "người chỉ vào khi máy không chắc", "ai": "<b>Làm lương</b>", "o_dau_ngan": "Q3 doanh thu · tab Cờ", "han": "Ngày 7",
         "o_dau": "Kỳ lương › Q3 doanh thu › tab <kbd>Cờ</kbd>", "khi_nao": "Từ ngày 1 tới ngày 7", "trang_thai": "Q4 · Hết cờ chặn", "app_ghi": "Cách xử lý, lý do, số trước / sau",
         "thao_tac": ["Mở tab <kbd>Cờ</kbd> ⇒ cờ chặn duyệt xếp trên cùng.", "Bấm cờ ⇒ tới đúng chỗ sửa (bảng giá, gán người, chọn số tiền) ⇒ lý do ⇒ <kbd>Đóng cờ</kbd>.", "Máy tính lại ngay; hết cờ chặn thì nút Gửi duyệt sáng."],
         "ghi_lai": ["Log: <code>05/01 10:20 · Làm lương · D0000004 · thêm giá mã 2012010999 · Q3 KTV C không đổi</code>"],
         "man_hinh": [{"tieu_de": "Các loại cờ", "html": B4, "chu_thich": "Ngưỡng ± 5% và 10% là tham số, sửa ở Chính sách Q3."}]},
        {"so": 5, "ten": "Duyệt và đưa vào bảng lương", "mo_ta": "1 lần duyệt, tự thành khoản Q3", "ai": "<b>Quản lý duyệt</b> · Làm lương gửi", "o_dau_ngan": "Q3 doanh thu · thanh đáy", "han": "Ngày 9 (cùng mốc Chốt bộ phận)",
         "o_dau": "Kỳ lương › Q3 doanh thu › <kbd>Duyệt</kbd> (máy tính, điện thoại)", "khi_nao": "Khi hết cờ chặn", "trang_thai": "Q5 · Đã duyệt", "app_ghi": "Bản chụp Q3 đã duyệt + khoản “Q3” trong bảng lương",
         "thao_tac": ["Làm lương bấm <kbd>Gửi duyệt</kbd>.", "Quản lý xem từng người (so kỳ trước, cờ) ⇒ tick ⇒ <kbd>Duyệt</kbd>, hoặc <kbd>Trả lại…</kbd> kèm lý do.",
                      "Duyệt xong app tự ghi khoản Q3, thay cho nhập tay; khoản này không sửa / xoá được ở màn Các khoản.", "Đơn đổi sau duyệt ⇒ chênh lệch đưa sang kỳ sau, có danh sách đơn."],
         "ghi_lai": ["Log: <code>09/01 14:05 · Quản lý duyệt · duyệt Q3 kỳ 12/2026 · 4 người</code>", "Phiếu lương trên cổng CTV hiện Q3 theo 4 loại doanh thu và số đơn."],
         "man_hinh": [{"tieu_de": "Màn hình bước 5 — máy tính", "html": man("Q3 doanh thu", "Q3 doanh thu · chờ duyệt", KY, B5 + '<p class="lu">Thanh đáy: <b>Duyệt (2)</b> · Trả lại… · Bỏ chọn</p>'), "chu_thich": "Người còn cờ chặn thì không tick được."},
                      {"tieu_de": "Màn hình bước 5 — điện thoại", "html": MB, "chu_thich": "Duyệt trên điện thoại."}]},
    ],
    "phan_quyen": {"tieu_de": "Phân quyền", "cot": ["Vai", "Làm gì", "Quyền đặc biệt", "Cài thế nào"],
                   "dong": [["<b>Làm lương</b>", "Chính sách, bảng giá, xử lý cờ, gửi duyệt", "Không tự duyệt", "Quyền có sẵn"], ["<b>Quản lý duyệt</b>", "Duyệt / trả lại Q3", "Quyền mới “duyệt Q3”", "Thêm vào vai trò có sẵn"],
                            ["<b>Quản trị</b>", "Mọi việc", "Bỏ duyệt có lý do", "Có sẵn"], ["Vai trò khác", "Xem", "—", "Xem câu chốt 8"]]},
    "anh_huong": [
        ("Không thay đổi", "Công thức Q2, thưởng ca, thuế, giảm trừ. Q3 vẫn vào bảng lương ở đúng chỗ cũ; đối chiếu T10 vẫn phải lệch 0đ ở các khoản khác."),
        ("Thay đổi", "Bỏ file Q3 Excel và việc nhập tay khoản Q3 cho 4 tỉnh. HCNS không nhập khoản Q3 nữa (nếu chốt câu 7)."),
        ("Hệ thống liên quan", "Lada (chỉ đọc) — cần cấp khoá đọc cho app Tính lương. DVBH: để kiểm tổng tiền cần dữ liệu ca của kỳ; khi chưa có thì vẫn tính theo Lada và bật cờ “chưa kiểm DVBH”."),
        ("Chi phí", "Không phát sinh dịch vụ ngoài."),
        ("Thời gian", "Khoảng 2–3 giờ làm của Claude, chia 5 phần theo 5 bước, mỗi phần 1 commit. Chưa tính thời gian chờ chốt, chờ khoá Lada và người đối chiếu."),
        ("Cách kiểm", "Công thức: 88 / 88 và 39 / 39 khoản của bảng cũ. T10: đúng 4 người, <b>giải thích được mọi khoản lệch</b> trước khi dùng thật. T11: khớp với file Q3 đã sửa đúng dòng. "
                      "Giả lập Lada lỗi, đơn giảm bất thường, mã chưa có giá, đơn đổi sau duyệt. Điện thoại 390px."),
    ],
    "da_chot": {"ngay": "25/12/2026", "y": ["Dữ liệu tính Q3 lấy từ Lada, không lấy từ DVBH.", "Q3 chỉ áp 4 tỉnh: Hà Nội, HCM, Bình Dương, Đồng Nai.", "Bảng giá linh kiện là cài đặt đổi được theo từng kỳ (đã có trên app, v0.013)."]},
    "xin_chot": [
        "<b>Miền Nam có xét bậc riêng cho đơn từ ngày 24 không?</b>" + ab("A · Không tách", "Cả tháng cộng 1 lần rồi xét bậc.", "T10: 1 người miền Nam lệch khoảng 5% so với số đã trả.", "B · Tách 1–23 và 24–cuối tháng", "Hai giai đoạn, mỗi giai đoạn 1 bộ ngưỡng.", "T10: cùng người đó chỉ lệch 0,1%.") + "Em đề xuất <b>B</b>.",
        "<b>Hệ số nguồn khách KRF?</b>" + ab("A · Theo văn bản chính sách (nhỏ hơn 1)", "Q3 giảm tương ứng cho mọi người.", "Không khớp số đã trả T10.", "B · Bằng 1 như đang làm", "Giữ cách tính thực tế.", "T10 khớp với hệ số 1.") + "Em đề xuất <b>B</b>, và sửa lại văn bản cho khớp.",
        "<b>Hệ số năng suất?</b> Văn bản: số ca thành công chia ngày công, tối đa 1. File đang gõ tay bằng 1 cho mọi người. Em đề xuất giữ <b>bằng 1</b> tới khi có dữ liệu ngày công trong app.",
        "<b>Đơn thuộc kỳ nào?</b>" + ab("A · Theo ngày chốt đơn", "Đơn làm cuối tháng, chốt đầu tháng sau ⇒ sang kỳ sau.", "T11 có 58 đơn bị đẩy sang T12.", "B · Theo ngày hẹn trên Lada", "Cả 1.823 đơn trong file T11 có ngày hẹn thuộc T11.", "Đúng cách chọn đơn của file hiện tại.") + "Em đề xuất <b>B</b>.",
        "<b>Lõi Korihome tính tỷ lệ riêng gồm những lõi nào?</b> File cũ chỉ tính lõi số 1 và số 2; tên trong chính sách là “lõi Korihome” nói chung. Em đề xuất <b>mọi lõi Korihome</b>; ảnh hưởng rất nhỏ.",
        "<b>Ai được hưởng Q3, và 1 người có nhiều tài khoản Lada thì sao?</b> T10 đã trả cho 3 KTV và 1 CTV. Có trạm dùng nhiều tài khoản thợ trên Lada. Em đề xuất: KTV + CTV + Trạm ở 4 tỉnh đều xét; "
        "tài khoản thợ của trạm <b>không tự gộp</b>, Làm lương gán tay; loại tài khoản dùng chung của công ty.",
        "<b>Ai duyệt Q3, và HCNS còn nhập khoản Q3 tay không?</b> Em đề xuất <b>Vũ (Quản lý duyệt)</b> duyệt, hạn ngày 9; tắt nhập tay Q3 khi phần này chạy.",
        "<b>Các vai trò khác có được xem Q3 từng người không?</b> Hiện mọi vai trò đã duyệt đều xem được bảng lương. Em đề xuất giữ như vậy; nếu muốn kín hơn thì chỉ Làm lương, Quản lý duyệt, Quản trị.",
        "<b>Cần anh cung cấp:</b> khoá đọc Lada cho app Tính lương (dùng chung khoá của app Khiếu nại hay xin khoá riêng — em đề xuất <b>khoá riêng</b> để thu hồi được từng app), và <b>file Q3 T10</b> để giải thích khoản lệch 17,5%.",
    ],
    "ban_cu": [],
}
