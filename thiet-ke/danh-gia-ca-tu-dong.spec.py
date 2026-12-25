# BRD: Danh gia ca tu dong - bat / tat tung tieu chi, de xuat cho duyet co han, qua han tu chot, tu day bao cao luong.
# Dung: python ~/.claude/mau-BRD/dung_brd.py thiet-ke/danh-gia-ca-tu-dong.spec.py thiet-ke/danh-gia-ca-tu-dong.html
# Khong co du lieu that (ten, ma KTV, so tien tung nguoi). So tong hop T10 la so da cong bo trong TONG_HOP_LOGIC.md.

RAIL = ('<div class="rail" style="background:linear-gradient(#7d7bff,#5856d6)"><div class="lg"></div>'
        '<div class="it on">Kỳ lương</div><div class="it">Tham số</div><div class="it">Hệ thống</div></div>')


def menu(on):
    m = lambda t: f'<div class="m sub{" on" if t == on else ""}">{t}</div>'
    return ('<div class="menu2"><h4>Kỳ lương</h4><div class="mo-ta">Kỳ 12/2026 · tạm tính</div><div class="nh">Đánh giá ca</div>'
            + m("Luồng đánh giá") + m("Việc chờ tôi") + m("Cảnh báo & vi phạm") + m("Ngoại lệ")
            + '<div class="nh">Lương</div>' + m("Bảng lương (tạm tính)") + m("Phát hành báo cáo") + '</div>')


def hdr(tieu, loc):
    return f'<div class="hdr"><h2>{tieu}</h2><div>{loc}</div></div>'


def bang(cot, dong, phai=()):
    r = lambda i: ' class="r"' if i in phai else ""
    return ('<div style="overflow-x:auto"><table class="lon"><tr>' + "".join(f"<th{r(i)}>{c}</th>" for i, c in enumerate(cot)) + "</tr>"
            + "".join("<tr>" + "".join(f"<td{r(i)}>{x}</td>" for i, x in enumerate(d)) + "</tr>" for d in dong) + "</table></div>")


ST = {"tu": '<span class="st da">Tự động</span>', "de": '<span class="st dang">Đề xuất · chờ duyệt</span>',
      "tay": '<span class="st toi">Thủ công · áp số tạm</span>', "tat": '<span class="st chua">Tắt</span>', "chua": '<span class="st tim">Chưa có dữ liệu</span>'}

# Danh muc tieu chi: (nhom, tieu chi, che do de xuat, ben danh gia, han, gia tri tam khi chua chot, do vao khoan)
DM = [
    ("A · Có tính không", "Kỳ hoàn thành · loại người · lọc nước / điều hoà", "tu", "Máy", "—", "—", "Vào bảng lương nào"),
    ("A · Có tính không", "Ca trùng / lặp / loại trừ", "de", "Rà công ca", "ngày 4", "Máy gợi ý: cùng khách + cùng sản phẩm trong 7 ngày", "0đ nếu loại"),
    ("A · Có tính không", "Ca không thu phí (KTV, 10 điều kiện)", "chua", "Làm lương", "ngày 9", "Tính như ca thu phí", "Lương KTV (đợt S4)"),
    ("B · Loại dịch vụ", "Khảo sát / BH tại nhà / Lắp đặt / Quầy kệ…", "de", "TNGS", "ngày 4", "Kết quả máy (9 quy tắc)", "Công ca, sàn miền núi"),
    ("C · Sự vụ cấp 1", "Không / Nạp gas / Thay block + gas…", "de", "TNGS", "ngày 4", "Kết quả máy (bảng lỗi LK)", "Công ca gas, di chuyển cộng thêm"),
    ("D · Mã dịch vụ", "Thiết bị + dịch vụ + sự vụ → mã DV, hệ số thưởng", "tu", "Máy", "—", "—", "Đơn giá công ca"),
    ("D · Mã dịch vụ", "Sản phẩm mới chưa có mã EO", "tay", "Đào tạo", "ngày 4", "Mã gần nhất cùng nhóm thiết bị", "Đơn giá công ca"),
    ("E · Doanh thu", "Doanh thu SP / LK / DV · xuất hoá đơn", "tu", "Máy (báo cáo DVBH)", "—", "—", "ĐMX / thay lõi, phí DV"),
    ("E · Doanh thu", "ĐMX / thay lõi theo mức ≤390K / 390K–1M / ≥1M", "tu", "Máy", "—", "—", "Di chuyển 0 / 50% / đủ"),
    ("F · Địa điểm", "Điểm xuất phát · vùng · khu vực · miền núi", "tu", "Máy", "—", "—", "Di chuyển, sàn, bảng thưởng"),
    ("F · Địa điểm", "Km cặp điểm chưa đo", "de", "Minh Anh", "ngày 4", "Km cùng huyện gần nhất đã đo", "Tiền di chuyển"),
    ("G · Thực hiện", "Mang về bảo hành · nhiều máy cùng khách cùng ngày", "tu", "Máy", "—", "—", "Di chuyển ×2 / chỉ ca đầu"),
    ("G · Thực hiện", "Có chở máy", "tay", "Rà công ca", "ngày 4", "Không (dữ liệu T10: không suy ra được từ ca mang về, khớp 1 / 75)", "+50K"),
    ("G · Thực hiện", "Ca B2B đi 2 lần", "tay", "B2B", "ngày 4", "Không", "+1 lần di chuyển"),
    ("G · Thực hiện", "Tiền đò phà", "tay", "Quản lý duyệt theo mức", "ngày 9", "0đ cho tới khi duyệt", "Di chuyển"),
    ("H · Thời gian", "Giờ xử lý · ưu tiên · ĐMX ≤24h · gas nhanh", "tu", "Máy", "—", "—", "Thưởng"),
    ("H · Thời gian", "Giờ trừ (app lỗi, chờ gửi hàng B2B)", "tay", "Rà công ca", "ngày 4", "0 giờ", "Thưởng"),
    ("I · Danh sách", "Ca SVIP · tỷ lệ SVIP", "tay", "Làm lương", "ngày 4", "Danh sách kỳ trước", "Thưởng SVIP"),
    ("I · Danh sách", "Không thưởng (có lý do)", "tay", "Làm lương / Rà công ca", "ngày 9", "Được thưởng", "Thưởng"),
    ("I · Danh sách", "Thưởng BH019 / chương trình ATG", "tay", "B2B", "ngày 9", "0đ", "Thưởng"),
    ("J · KPI", "Hài lòng · đúng hạn · 24h · RTAT · hẹn lịch · doanh thu LK", "de", "Làm lương (chốt KPI)", "ngày 9", "Tính từ báo cáo DVBH; thiếu thì KPI kỳ trước", "× mọi ca của người"),
    ("J · KPI", "Lỗi lặp (QC phân xử khi khiếu nại)", "de", "QC", "ngày 9", "Máy đếm theo nguyên tắc lặp", "KPI"),
    ("J · KPI", "Bài test · đào tạo", "tay", "Đào tạo", "ngày 9", "Điểm kỳ trước", "KPI"),
    ("K · Giảm trừ", "Thẻ phạt", "tay", "KSNB", "ngày 9", "Chưa trừ cho tới khi chốt", "Phạt thẻ"),
    ("K · Giảm trừ", "LK cắt mã / thu hồi / mua thiếu · cọc · thu hộ", "tay", "HCNS", "ngày 11", "0đ", "Giảm trừ"),
    ("L · B2B", "Giải trình ca B2B / thiếu mã EO", "chua", "B2B", "ngày 4", "Tính theo đơn giá thường", "Công ca B2B"),
]

LOC = '<span class="chip">Kỳ 12/2026 ▾</span><span class="chip on">Chế độ: Đề xuất +1 ×</span><span class="chip">Bên đánh giá ▾</span><span class="btn">Excel</span>'
DONG_CH = [[d[0], d[1], ST[d[2]], d[3], d[4], d[5]] for d in DM[:9]]
BANG_CH = bang(["Nhóm", "Tiêu chí", "Chế độ", "Bên đánh giá", "Hạn", "Số tạm khi chưa chốt"], DONG_CH)
_DEM = {k: sum(1 for d in DM if d[2] == k) for k in ST}
KPI1 = ('<div class="kv4" style="display:grid;grid-template-columns:repeat(4,1fr)">'
        f'<div><small>Tự động 100%</small><b>{_DEM["tu"]} nhóm tiêu chí</b></div><div><small>Đề xuất chờ duyệt</small><b>{_DEM["de"]}</b></div>'
        f'<div><small>Thủ công · áp số tạm</small><b>{_DEM["tay"]}</b></div><div><small>Chưa có dữ liệu</small><b>{_DEM["chua"]}</b></div></div>')

POP_CH = ('<div class="fs"><div class="pop" style="max-width:420px;margin:0 auto"><div class="ph"><b>Loại dịch vụ (B)</b><span>×</span></div><div class="pb">'
          '<div class="seg"><span>Tắt</span><span>Tự động</span><span class="on">Đề xuất · chờ duyệt</span><span>Thủ công</span></div>'
          '<p class="lu">Bên đánh giá: <b>TNGS (Rà công ca)</b> · Hạn: <b>ngày 4</b> tháng sau · Cảnh báo trước <b>2 ngày</b></p>'
          '<p class="lu">Chỉ đưa vào hàng chờ: ca điểm rủi ro cao nhất <b>33%</b> + ca máy xếp gas. Ca còn lại: <b>máy tự chốt</b>.</p>'
          '<p class="lu">Quá hạn: <b>tự chốt theo đề xuất máy</b> + ghi 1 vi phạm cho bên đánh giá.</p>'
          '<div class="in">Lý do thay đổi (bắt buộc)…</div></div>'
          '<div class="pf"><span class="btn">Huỷ</span><span class="btn p">Lưu · áp từ kỳ 12/2026</span></div></div></div>')

MB_CH = ('<div class="mb"><div class="top"><span>Luồng đánh giá · 12/2026</span><span class="chip on">Đề xuất ×</span></div><div style="padding:8px">'
         '<div class="dg"><span><b>Loại dịch vụ</b><br><small>TNGS · hạn ngày 4 · rà 33% ca rủi ro</small></span>' + ST["de"] + '</div>'
         '<div class="dg"><span><b>Km cặp chưa đo</b><br><small>Minh Anh · hạn ngày 4</small></span>' + ST["de"] + '</div>'
         '<div class="dg"><span><b>Mã dịch vụ</b><br><small>Máy · tính lại mỗi lần</small></span>' + ST["tu"] + '</div></div>'
         '<div class="ft"><span class="on">Kỳ lương</span><span>Tham số</span><span>Hệ thống</span></div></div>')

# buoc 2 - may danh gia
KPI2 = ('<div class="kv4" style="display:grid;grid-template-columns:repeat(4,1fr)"><div><small>Ca trong kỳ</small><b>9.140</b></div>'
        '<div><small>Máy tự chốt</small><b>6.020 ca</b></div><div><small>Đề xuất chờ duyệt</small><b>3.120 ca</b></div><div><small>Đã người chốt</small><b>0</b></div></div>')
BANG_CA = bang(["Mã ca", "Loại dịch vụ", "Sự vụ", "Km", "Trạng thái đánh giá", "Tiền tạm"],
               [["SC0000001", "BH tại nhà <small>(máy)</small>", "Không", "12", ST["tu"], "142.000"],
                ["SC0000002", "BH tại nhà <small>(máy · rủi ro cao)</small>", "Không", "8", '<span class="st dang">Đề xuất · chờ TNGS · hạn 04/01</span>', "115.000"],
                ["SC0000003", "Khảo sát", "Nạp gas <small>(máy)</small>", "35", '<span class="st dang">Đề xuất · chờ TNGS</span>', "510.000"],
                ["SC0000004", "Lắp đặt", "Không", "— <small>(chưa đo)</small>", '<span class="st dang">Đề xuất km 18 · chờ Minh Anh</span>', "170.000"]], (5,))

# buoc 3 - hang cho
BANG_CHO = bang(["", "Mã ca", "Máy đề xuất", "Vì sao vào hàng chờ", "Hạn"],
                [["☑", "SC0000002", "BH tại nhà · Không", "Điểm rủi ro cao (KTV ghi “vệ sinh, kiểm tra”)", "04/01 · còn 3 ngày"],
                 ["☑", "SC0000003", "Khảo sát · Nạp gas", "Mọi ca gas phải xác nhận", "04/01 · còn 3 ngày"],
                 ["☐", "SC0000005", "BH tại nhà · Thay lõi", "Lỗi linh kiện chưa có trong bảng", "04/01 · còn 3 ngày"]])
MB_CHO = ('<div class="mb"><div class="top"><span>Việc chờ tôi · 312 ca</span><span class="chip on">Hạn 04/01</span></div><div style="padding:8px">'
          '<div class="dg"><span><b>SC0000002</b><br><small>Máy: BH tại nhà · rủi ro cao</small></span><span class="st dang">còn 3 ngày</span></div>'
          '<div class="dg"><span><b>SC0000003</b><br><small>Máy: Nạp gas · cần xác nhận</small></span><span class="st dang">còn 3 ngày</span></div></div>'
          '<div class="ft"><span>Giữ như máy (2)</span><span class="on">Sửa…</span></div></div>')

# buoc 4 - canh bao
BANG_CB = bang(["Bên đánh giá", "Tiêu chí", "Còn chờ", "Hạn", "Mức", "Hệ quả"],
               [["TNGS", "Loại dịch vụ · sự vụ", "312 ca", "04/01", '<span class="st dang">Cảnh báo · còn 2 ngày</span>', "Nhắc App Nhiệm vụ + mail"],
                ["Minh Anh", "Km cặp chưa đo", "14 cặp", "04/01", '<span class="st dang">Cảnh báo · còn 2 ngày</span>', "Nhắc"],
                ["KSNB", "Thẻ phạt chờ chốt", "3 thẻ", "09/01", '<span class="st da">Trong hạn</span>', "—"],
                ["B2B", "Ca đi 2 lần", "6 ca", "04/01 (đã qua)", '<span class="st qua">Quá hạn 1 ngày</span>', "Tự chốt theo số tạm · ghi 1 vi phạm B2B"]])

# buoc 5 - phat hanh
KPI5 = ('<div class="kv4" style="display:grid;grid-template-columns:repeat(4,1fr)"><div><small>Tổng thực lĩnh tạm</small><b>Cập nhật 06:00</b></div>'
        '<div><small>Ca đã chốt</small><b>96%</b></div><div><small>Còn chặn phát hành</small><b>2 ngoại lệ</b></div><div><small>Mốc kế</small><b>Phiếu lương 12/01</b></div></div>')
BANG_PH = bang(["Báo cáo", "Mốc", "Điều kiện tự phát hành", "Trạng thái"],
               [["Tạm tính trạm (mail + cổng)", "ngày 5", "Luôn tự gửi (đã là số tạm, chênh lệch trừ kỳ sau)", '<span class="st da">Đã tự gửi 05/01 08:00</span>'],
                ["Bảng KPI CTV", "ngày 9", "KPI mọi người đã chốt hoặc quá hạn tự chốt", '<span class="st da">Đã chốt 09/01</span>'],
                ["Tờ trình EO + phiếu lương", "ngày 12", "0 ngoại lệ mở; còn ngoại lệ → chờ Làm lương bấm 1 nút", '<span class="st dang">Chờ: 2 ngoại lệ</span>'],
                ["Danh sách chi", "ngày 15", "Phiếu lương đã phát hành, hết hạn khiếu nại", '<span class="st chua">Chưa tới</span>']])

# buoc 6 - ngoai le
BANG_NL = bang(["Loại ngoại lệ", "Ví dụ", "Ai xử lý", "Chặn phát hành?"],
               [["Khiếu nại CTV / Trạm (cổng)", "“Thiếu 1 ca chưa tính”", "Làm lương", "Có, tới khi trả lời"],
                ["Lương 1 người lệch > 30% so với 3 kỳ trước", "Thực lĩnh tăng mạnh bất thường", "Làm lương", "Có"],
                ["Đề xuất bị sửa nhiều bất thường", "1 người rà sửa > 40% ca của 1 KTV", "Làm lương", "Không (cảnh báo)"],
                ["Dữ liệu báo cáo DVBH thiếu / lỗi", "Đồng bộ thiếu ca, trường rỗng", "Quản trị", "Có"]])

DANH_MUC = bang(["Nhóm", "Tiêu chí", "Chế độ đề xuất", "Bên đánh giá", "Hạn", "Số tạm khi chưa chốt", "Đổ vào"],
                [[d[0], d[1], ST[d[2]], d[3], d[4], d[5], d[6]] for d in DM])

BRD = {
    "ten": "Đánh giá ca tự động — bật / tắt từng tiêu chí, đề xuất chờ duyệt có hạn, quá hạn tự chốt, tự phát hành báo cáo lương",
    "ban": 1, "ngay": "25/12/2026", "lan": "đầy đủ", "ma_may": "TDH-060",
    "thay": "Bản đầu", "trang_thai": "Chờ chốt",
    "phu": "App Tính lương BO Bảo hành › Kỳ lương › nhóm menu mới <b>Đánh giá ca</b>. Mỗi bước: thẻ đầu (ai · ở đâu · khi nào · trạng thái · app ghi), "
           "thao tác theo thứ tự, màn hình máy tính và điện thoại. Số minh hoạ dựng theo quy mô kỳ T10 (≈ 9.100 ca CTV/Trạm), mã ca / tên minh hoạ. "
           "Phân tích nền: <code>PHAN_TICH_DANH_GIA_CA.md</code> (13 nhóm, ≈ 60 dữ kiện / ca).",
    "hien_trang": [
        "Mỗi ca phải qua <b>13 nhóm đánh giá (≈ 60 dữ kiện)</b> trước khi ra tiền: loại dịch vụ, sự vụ, mã DV, doanh thu, km, mang về, thời gian, danh sách thưởng, KPI, giảm trừ…",
        "App đã tự đánh giá đúng 100% T10 khoảng 35 dữ kiện (17.755 / 17.755 ca khớp loại dịch vụ, km, mã DV, thưởng), nhưng <b>chế độ của từng tiêu chí đang viết cứng trong mã</b>: "
        "không xem được tiêu chí nào máy tự chốt, tiêu chí nào chờ người, không bật / tắt được khi thực tế đổi.",
        "Phần người đánh giá (TNGS rà dịch vụ, Minh Anh nhập km, HCNS khoản, KSNB thẻ phạt, B2B, Đào tạo) <b>chưa có hạn trên app</b>: trễ thì kỳ lương trễ theo, "
        "không ai bị nhắc, không có số tạm để chạy tiếp. KPI vẫn lấy từ file.",
        "Mốc cứng: lương T12 (kỳ 01/2027) chạy trên app, chi CTV / Trạm ngày 15.",
    ],
    "khung_chung": "<b>Nguyên tắc:</b> mỗi tiêu chí đánh giá có 1 <b>chế độ</b>: <b>Tự động</b> (máy lấy từ báo cáo thực tế, chốt luôn) · <b>Đề xuất · chờ duyệt</b> "
                   "(máy đưa số, chỉ ca cần xem mới vào hàng chờ của 1 bên, có hạn) · <b>Thủ công · áp số tạm</b> (chưa có dữ liệu tự động → máy áp số tạm theo logic, "
                   "chờ bên phụ trách nhập) · <b>Tắt</b>. Lương <b>luôn tạm tính</b> theo số hiện có (tự động + đề xuất + số tạm); quá hạn mà chưa ai đánh giá → "
                   "<b>số đề xuất / số tạm tự chốt</b> và ghi vi phạm cho bên trễ. Báo cáo lương <b>tự phát hành</b> theo mốc; người chỉ vào khi có ngoại lệ.<br>"
                   "<b>Khung:</b> menu Kỳ lương › nhóm <b>Đánh giá ca</b> (Luồng đánh giá · Việc chờ tôi · Cảnh báo & vi phạm · Ngoại lệ). Bảng kiểu Excel (lọc chọn nhiều, "
                   "sắp xếp, Excel trên thanh trên 1 dòng), phân trang 50 / 100 / 200, điện thoại dạng thẻ + tấm trượt. Mọi thay đổi chế độ / kết quả có lý do và nhật ký.",
    "cot_buoc": ["#", "Bước", "Ai", "Ở đâu", "Hạn / khi nào", "Trạng thái khi xong"],
    "buoc": [
        {"so": 1, "ten": "Cấu hình luồng đánh giá", "mo_ta": "bật / tắt, chọn chế độ, bên đánh giá, hạn, số tạm cho từng tiêu chí",
         "ai": "<b>Làm lương</b> (Quản trị duyệt khi đổi tiêu chí đụng tiền)", "o_dau_ngan": "Đánh giá ca › Luồng đánh giá", "han": "Đầu kỳ; khi thực tế thay đổi",
         "o_dau": "Kỳ lương › Đánh giá ca › <kbd>Luồng đánh giá</kbd>", "khi_nao": "Trước ngày 1 của kỳ; đổi giữa kỳ được nếu kỳ chưa khoá",
         "trang_thai": "D1 · Đã cấu hình", "app_ghi": "Phiên bản cấu hình theo kỳ + nhật ký trước / sau + lý do",
         "thao_tac": ["Mở <kbd>Luồng đánh giá</kbd>: bảng 26 nhóm tiêu chí (mục <b>Danh mục tiêu chí</b> dưới), mỗi dòng 1 chế độ, bên đánh giá, hạn, số tạm.",
                      "Bấm 1 dòng ⇒ tấm sửa: chọn chế độ <kbd>Tắt</kbd> / <kbd>Tự động</kbd> / <kbd>Đề xuất · chờ duyệt</kbd> / <kbd>Thủ công</kbd>; chọn bên đánh giá, hạn (ngày thứ n tháng sau), "
                      "cảnh báo trước mấy ngày, phạm vi đưa vào hàng chờ (vd 33% ca rủi ro cao nhất), số tạm khi chưa chốt.",
                      "Nhập <b>lý do</b> ⇒ <kbd>Lưu</kbd>. Tiêu chí đụng tiền (đổi Tự động ↔ Tắt) cần Quản trị bấm <kbd>Duyệt</kbd> mới có hiệu lực.",
                      "<kbd>Xem trước ảnh hưởng</kbd>: máy chạy thử trên kỳ trước, hiện số ca / số tiền thay đổi trước khi áp."],
         "ghi_lai": ["Cấu hình lưu theo kỳ (như tham số) — kỳ đã khoá không đổi được.",
                     "Log: <code>25/12 09:10 · Làm lương · Loại dịch vụ: Đề xuất (rà 33%) → Đề xuất (rà 40%) · lý do: T11 TNGS sửa nhiều</code>."],
         "man_hinh": [
             {"tieu_de": "Màn hình bước 1 — máy tính",
              "html": '<div class="mk">' + RAIL + menu("Luồng đánh giá") + '<div class="main">' + hdr("Luồng đánh giá", LOC) + KPI1 + BANG_CH + '</div></div>',
              "chu_thich": "Thẻ số đếm tiêu chí theo chế độ; bảng lọc theo chế độ / bên đánh giá; mỗi dòng nói rõ ai chịu trách nhiệm, hạn, số tạm."},
             {"tieu_de": "Tấm sửa 1 tiêu chí — máy tính", "html": POP_CH,
              "chu_thich": "Segmented control 4 chế độ; phạm vi hàng chờ + hệ quả quá hạn viết thành câu để người chốt đọc được."},
             {"tieu_de": "Màn hình bước 1 — điện thoại", "html": MB_CH, "chu_thich": "Mỗi tiêu chí 1 thẻ, bấm ⇒ tấm trượt sửa như máy tính."},
         ]},
        {"so": 2, "ten": "Máy đánh giá tự động mỗi ngày", "mo_ta": "lấy báo cáo thực tế, áp luật, gắn trạng thái cho từng ca × tiêu chí",
         "ai": "<b>Máy</b> (Làm lương xem)", "o_dau_ngan": "Ca của kỳ · cột Trạng thái đánh giá", "han": "06:00 hằng ngày + khi bấm Chạy ngay",
         "o_dau": "Kỳ lương › <kbd>Ca của kỳ</kbd> (cột mới) · chi tiết ca › tab <kbd>Đánh giá</kbd>", "khi_nao": "Từ ngày 1 tới khi khoá kỳ, mỗi sáng",
         "trang_thai": "D2 · Đã tạm chốt", "app_ghi": "Mỗi ca × tiêu chí: giá trị · nguồn (máy / đề xuất / số tạm / người) · trạng thái · hạn",
         "thao_tac": ["06:00 máy kéo báo cáo DVBH (ca hoàn thành, doanh thu đã fix, giờ, địa chỉ, khảo sát hài lòng, lặp…) qua cổng DVBH.",
                      "Áp luật từng tiêu chí theo chế độ ở bước 1: Tự động ⇒ chốt; Đề xuất ⇒ ca nằm trong phạm vi rà vào hàng chờ, ca ngoài phạm vi máy tự chốt; "
                      "Thủ công ⇒ áp số tạm và mở việc cho bên phụ trách.",
                      "Ca đã người chốt <b>không bị ghi đè</b> khi dữ liệu đổi — chỉ bật cờ “dữ liệu nguồn đã đổi sau khi chốt” để xem lại.",
                      "Xong ⇒ tính lại bảng lương tạm (bước 5). Mở 1 ca ⇒ luồng ngang các tiêu chí: xanh đã chốt · cam chờ · xám tắt; <kbd>▾ Xem chi tiết</kbd> ra nguồn + nhật ký."],
         "ghi_lai": ["Bảng kết quả đánh giá theo ca × tiêu chí (giữ cả giá trị máy và giá trị người).",
                     "Log: <code>02/01 06:00 · Máy · 9.140 ca · tự chốt 6.020 · vào hàng chờ 3.120 (TNGS 312 · Minh Anh 14 cặp km …)</code>."],
         "man_hinh": [
             {"tieu_de": "Màn hình bước 2 — máy tính",
              "html": '<div class="mk">' + RAIL + menu("Bảng lương (tạm tính)") + '<div class="main">' + hdr("Ca của kỳ", '<span class="chip">Trạng thái đánh giá ▾</span><span class="btn">Chạy ngay</span>')
                      + KPI2 + BANG_CA + '</div></div>',
              "chu_thich": "Cột Trạng thái đánh giá nói ca đang tạm theo đâu và chờ ai; tiền tạm luôn có, không ca nào bị treo 0đ vì chờ người."},
         ]},
        {"so": 3, "ten": "Bên đánh giá xử lý hàng chờ", "mo_ta": "đồng ý đề xuất hàng loạt hoặc sửa có lý do, trong hạn",
         "ai": "<b>TNGS · Minh Anh · HCNS · KSNB · B2B · Đào tạo · QC</b> (mỗi bên phần của mình)", "o_dau_ngan": "Đánh giá ca › Việc chờ tôi", "han": "Theo hạn từng tiêu chí (ngày 4 / 9 / 11)",
         "o_dau": "Kỳ lương › Đánh giá ca › <kbd>Việc chờ tôi</kbd> (+ dòng việc trên App Nhiệm vụ eOffice)", "khi_nao": "Từ khi có việc tới hạn",
         "trang_thai": "D3 · Người đã chốt", "app_ghi": "Giá trị chốt · người · giờ · lý do (khi sửa khác máy)",
         "thao_tac": ["Mở <kbd>Việc chờ tôi</kbd>: chỉ thấy ca / việc của bên mình, sắp theo hạn; mỗi dòng ghi rõ vì sao vào hàng chờ.",
                      "Đồng ý: tick nhiều ⇒ <kbd>Giữ như máy</kbd> (1 bấm cho cả trang).",
                      "Không đồng ý: <kbd>Sửa…</kbd> ⇒ chọn giá trị đúng + lý do (bắt buộc) ⇒ máy tính lại tiền ca đó ngay.",
                      "Việc thủ công (km, khoản HCNS, thẻ phạt, giờ trừ…) nhập trên màn sẵn có (Rà ngoại lệ, Các khoản, Thẻ phạt, Danh sách theo ca) — trạng thái tự chuyển “đã chốt”."],
         "ghi_lai": ["Mỗi lần chốt / sửa ghi nhật ký trước → sau; số đã sửa dùng để máy học lại điểm rủi ro kỳ sau.",
                     "App Nhiệm vụ eOffice: 1 dòng / bên “Rà 312 ca · hạn 04/01”, tự mất khi xong."],
         "man_hinh": [
             {"tieu_de": "Màn hình bước 3 — máy tính",
              "html": '<div class="mk">' + RAIL + menu("Việc chờ tôi") + '<div class="main">'
                      + hdr("Việc chờ tôi · TNGS", '<span class="chip on">Hạn 04/01 ×</span><span class="chip">Vì sao ▾</span><span class="btn">Excel</span>') + BANG_CHO
                      + '<p class="lu">Thanh việc đáy: <b>Giữ như máy (2)</b> · Sửa… · Bỏ chọn</p></div></div>',
              "chu_thich": "Người chỉ xem ca máy không chắc (T10: rà 33% ca bắt được 83% ca cần sửa)."},
             {"tieu_de": "Màn hình bước 3 — điện thoại", "html": MB_CHO, "chu_thich": "Rà trên điện thoại: vuốt thẻ, nút đáy Giữ như máy / Sửa."},
         ]},
        {"so": 4, "ten": "Cảnh báo gần hạn · quá hạn tự chốt + vi phạm", "mo_ta": "máy nhắc trước hạn, quá hạn chốt theo số đề xuất / số tạm và ghi vi phạm",
         "ai": "<b>Máy</b> · Làm lương / Quản lý xem", "o_dau_ngan": "Đánh giá ca › Cảnh báo & vi phạm", "han": "Trước hạn N ngày (mặc định 2) · ngay khi qua hạn",
         "o_dau": "Kỳ lương › Đánh giá ca › <kbd>Cảnh báo &amp; vi phạm</kbd>", "khi_nao": "Máy kiểm 06:00 và 17:00 hằng ngày",
         "trang_thai": "D4 · Tự chốt do quá hạn", "app_ghi": "Danh sách cảnh báo · bản ghi vi phạm (bên, tiêu chí, số việc trễ, số ngày trễ)",
         "thao_tac": ["Còn ≤ N ngày tới hạn mà bên đánh giá còn việc ⇒ vào <b>danh sách cảnh báo</b>, nhắc qua App Nhiệm vụ + mail cho bên đó và quản lý trực tiếp.",
                      "Qua hạn ⇒ máy <b>tự chốt</b> mọi việc còn chờ theo số đề xuất / số tạm (đánh dấu “chốt do quá hạn”), lương tiếp tục chạy không chờ.",
                      "Ghi <b>1 vi phạm</b> cho bên trễ (số việc, số ngày trễ) vào bảng vi phạm theo kỳ — xử lý vi phạm theo câu chốt số 2.",
                      "Sau hạn bên đó vẫn sửa được nếu có lý do + Làm lương duyệt (ca thành “mở lại”), tới khi khoá kỳ; sau khoá ⇒ truy lĩnh / truy thu kỳ sau."],
         "ghi_lai": ["Log: <code>05/01 06:00 · Máy · B2B quá hạn “Ca đi 2 lần” · 6 ca tự chốt = Không · vi phạm #12 (1 ngày)</code>."],
         "man_hinh": [
             {"tieu_de": "Màn hình bước 4 — máy tính",
              "html": '<div class="mk">' + RAIL + menu("Cảnh báo & vi phạm") + '<div class="main">' + hdr("Cảnh báo & vi phạm", '<span class="chip">Mức ▾</span><span class="chip">Bên ▾</span>')
                      + BANG_CB + '</div></div>',
              "chu_thich": "Mức: trong hạn (xanh) · cảnh báo (cam) · quá hạn (đỏ). Quá hạn không chặn lương — chỉ ghi vi phạm."},
         ]},
        {"so": 5, "ten": "Tạm tính liên tục + tự phát hành báo cáo", "mo_ta": "bảng lương luôn có số, tới mốc tự gửi báo cáo khi đủ điều kiện",
         "ai": "<b>Máy</b> · Làm lương bấm 1 nút khi còn ngoại lệ", "o_dau_ngan": "Lương › Phát hành báo cáo", "han": "Mốc ngày 5 / 9 / 12 / 15",
         "o_dau": "Kỳ lương › <kbd>Phát hành báo cáo</kbd>", "khi_nao": "Mỗi sáng tính lại; tới mốc thì kiểm điều kiện",
         "trang_thai": "D5 · Đã phát hành", "app_ghi": "Bản chụp số đã phát hành (để tính chênh lệch kỳ sau) + mail / cổng đã gửi",
         "thao_tac": ["Bảng lương <b>tạm tính</b> cập nhật sau mỗi lần máy đánh giá; nhãn “x% ca đã chốt”.",
                      "Tới mốc: máy kiểm điều kiện của từng báo cáo (bảng dưới). Đủ ⇒ tự lên lịch gửi (mail + cổng CTV/Trạm, tờ trình). Thiếu ⇒ báo Làm lương “còn 2 ngoại lệ”.",
                      "Làm lương xử lý ngoại lệ (bước 6) hoặc bấm <kbd>Phát hành dù còn ngoại lệ</kbd> (bắt buộc lý do).",
                      "Sau phát hành mà số còn đổi (khiếu nại được chấp nhận) ⇒ chênh lệch tự vào kỳ sau như tạm tính trạm."],
         "ghi_lai": ["Log: <code>05/01 08:00 · Máy · Tự gửi tạm tính 40 trạm (96% ca đã chốt, 4% theo đề xuất)</code>."],
         "man_hinh": [
             {"tieu_de": "Màn hình bước 5 — máy tính",
              "html": '<div class="mk">' + RAIL + menu("Phát hành báo cáo") + '<div class="main">' + hdr("Phát hành báo cáo", '<span class="chip">Kỳ 12/2026 ▾</span>') + KPI5 + BANG_PH + '</div></div>',
              "chu_thich": "Mỗi báo cáo có mốc + điều kiện tự phát hành viết thành câu; dùng lại mail / cổng / tạm tính đã có (v0.009–v0.012)."},
         ]},
        {"so": 6, "ten": "Xử lý ngoại lệ", "mo_ta": "người chỉ vào khi có vấn đề",
         "ai": "<b>Làm lương</b> (Quản trị với lỗi dữ liệu)", "o_dau_ngan": "Đánh giá ca › Ngoại lệ", "han": "Trước mốc phát hành kế tiếp",
         "o_dau": "Kỳ lương › Đánh giá ca › <kbd>Ngoại lệ</kbd>", "khi_nao": "Khi máy bật cờ",
         "trang_thai": "D6 · Ngoại lệ đã xử lý", "app_ghi": "Cách xử lý + lý do; ngoại lệ đóng thì báo cáo bị chặn được phát hành",
         "thao_tac": ["Mở <kbd>Ngoại lệ</kbd>: chỉ các cờ máy bật (bảng dưới), mỗi dòng ghi có chặn phát hành hay không.",
                      "Bấm dòng ⇒ chi tiết ca / người ⇒ sửa ở đúng màn (rà, khoản, trả lời khiếu nại) ⇒ <kbd>Đóng ngoại lệ</kbd> + lý do.",
                      "Không còn ngoại lệ chặn ⇒ báo cáo tự phát hành ở lần kiểm kế tiếp."],
         "ghi_lai": ["Log: <code>11/01 15:20 · Làm lương · Đóng ngoại lệ “lương lệch > 30%” · lý do: tháng này làm thêm 2 tỉnh</code>."],
         "man_hinh": [
             {"tieu_de": "Màn hình bước 6 — máy tính",
              "html": '<div class="mk">' + RAIL + menu("Ngoại lệ") + '<div class="main">' + hdr("Ngoại lệ", '<span class="chip">Chặn phát hành ▾</span>') + BANG_NL + '</div></div>',
              "chu_thich": "Ngưỡng bật cờ (30%, 40%…) là tham số theo kỳ, sửa ở bước 1."},
         ]},
    ],
    "muc_them": [
        {"tieu_de": "Danh mục tiêu chí và chế độ đề xuất ban đầu",
         "html": '<p class="phu">Rút từ <code>PHAN_TICH_DANH_GIA_CA.md</code>. Chế độ, bên, hạn, số tạm là <b>đề xuất</b> — chỉnh được ở bước 1. '
                 '“Chưa có dữ liệu” = cần nguồn mới (đợt S4 / chờ mẫu) — trong lúc chờ vẫn áp số tạm.</p>' + DANH_MUC},
        {"tieu_de": "Trạng thái 1 kết quả đánh giá (ca × tiêu chí)",
         "html": bang(["Mã", "Trạng thái", "Nghĩa", "Lương dùng số nào"],
                      [["D2a", "Tự động chốt", "Lấy thẳng từ báo cáo / máy chắc chắn", "Số máy"],
                       ["D2b", "Đề xuất · chờ &lt;bên&gt; · hạn", "Máy đưa số, ca trong phạm vi rà", "Số đề xuất (tạm)"],
                       ["D2c", "Số tạm · chờ &lt;bên&gt; · hạn", "Chưa có dữ liệu tự động", "Số tạm theo logic"],
                       ["D3", "Người chốt", "Bên đánh giá giữ / sửa", "Số người chốt"],
                       ["D4", "Chốt do quá hạn", "Hết hạn chưa ai đánh giá", "Số đề xuất / số tạm"],
                       ["D4b", "Mở lại", "Sửa sau hạn có duyệt, hoặc khiếu nại", "Số mới; sau khoá → kỳ sau"]])},
    ],
    "phan_quyen": {"tieu_de": "Phân quyền", "cot": ["Vai", "Làm gì", "Quyền đặc biệt", "Cài thế nào"],
                   "dong": [["<b>Làm lương</b>", "Cấu hình luồng, xử lý ngoại lệ, phát hành dù còn ngoại lệ, duyệt sửa sau hạn", "Đổi chế độ tiêu chí đụng tiền cần Quản trị duyệt", "Quyền mới “cấu hình đánh giá”"],
                            ["<b>Quản trị</b>", "Duyệt thay đổi tiêu chí, xử lý lỗi dữ liệu", "Mọi quyền", "Có sẵn"],
                            ["<b>TNGS · Rà công ca · Minh Anh</b>", "Hàng chờ loại dịch vụ, sự vụ, trùng, chở máy, km", "Chỉ việc của bên mình", "Quyền rà có sẵn"],
                            ["<b>HCNS · KSNB · B2B · Đào tạo · QC</b>", "Hàng chờ phần của mình", "Chỉ việc của bên mình", "Quyền có sẵn + Đào tạo / QC mới"],
                            ["Mọi vai trò", "Xem luồng, trạng thái, cảnh báo, vi phạm", "Chỉ xem", "Không đổi"]]},
    "anh_huong": [
        ("Không thay đổi", "Công thức tính tiền (tinhLuong, thưởng, KPI) giữ nguyên, T10 vẫn phải lệch 0đ. Chế độ mặc định ban đầu = cách app đang chạy, nên bật tính năng không đổi số tiền."),
        ("Hệ thống liên quan", "Cổng DVBH (đang chờ endpoint + khoá) để lấy báo cáo hằng ngày; App Nhiệm vụ eOffice (đẩy việc chờ, cần khoá cổng nhiệm vụ cho app tính lương); Gmail (đã có)."),
        ("Chi phí", "Không phát sinh dịch vụ ngoài (Workers + D1 sẵn có, cron đã có). 1 người làm (Chuyên gia AI)."),
        ("Thời gian", "≈ 5–6 ngày làm sau khi chốt, chia 6 phần theo 6 bước (mỗi phần 1 commit, có thể chạy thử T11). KPI tính thẳng từ DVBH phụ thuộc cổng DVBH."),
        ("Cách kiểm", "Chạy lại T10 + T11 với cấu hình mặc định ⇒ lệch 0đ · đổi 1 tiêu chí sang Tắt / Thủ công ⇒ số tạm đúng logic, có nhật ký · giả lập quá hạn ⇒ tự chốt + 1 vi phạm · "
                      "giả lập khiếu nại ⇒ chặn phát hành phiếu lương tới khi đóng · điện thoại 375px không tràn."),
    ],
    "xin_chot": [
        "<b>Quá hạn mà bên đánh giá chưa làm thì xử lý ca thế nào?</b>"
        + ab("A · Treo ca, không trả", "Ca chờ TNGS quá hạn ⇒ <b>0đ</b> tới khi có người rà.",
             "CTV / Trạm bị chậm lương vì lỗi của bộ phận khác; kỳ lương trễ.",
             "B · Tự chốt theo số đề xuất / số tạm", "Ca chờ TNGS quá hạn ⇒ trả theo <b>kết quả máy</b>; sai thì điều chỉnh kỳ sau.",
             "Lương đúng hạn ngày 15; T10 máy đúng 88% ca trước khi rà.")
        + "Em đề xuất <b>B</b>. Anh chọn A hay B?",
        "<b>Vi phạm khi quá hạn ghi cho ai và xử lý ra sao?</b>"
        + ab("A · Trừ tiền cá nhân tự động", "Mỗi việc trễ ⇒ thẻ phạt tiền cho người phụ trách.",
             "Cần quy định công ty; dễ tranh cãi khi trễ do dữ liệu nguồn.",
             "B · Ghi vi phạm cho bộ phận, báo cáo tuần", "Đếm việc trễ / ngày trễ theo bên, gửi Quản lý + Giám đốc; xử lý theo quy chế.",
             "Minh bạch, không tự trừ tiền khi chưa có quy định.")
        + "Em đề xuất <b>B</b>; nếu cần trừ tiền thì đưa sang mục xin Giám đốc. Anh chọn A hay B?",
        "<b>Báo cáo nào được tự gửi khi còn việc chờ?</b> Em đề xuất: <b>tạm tính trạm luôn tự gửi</b> (đã là số tạm, chênh lệch trừ kỳ sau); <b>phiếu lương + tờ trình EO</b> chỉ tự gửi khi "
        "không còn ngoại lệ chặn, còn thì chờ Làm lương bấm 1 nút. Anh đồng ý không?",
        "<b>Cảnh báo trước hạn bao lâu, qua kênh nào?</b> Em đề xuất trước <b>2 ngày</b> + sáng ngày hạn, qua <b>App Nhiệm vụ eOffice + mail</b> cho bên đánh giá và quản lý trực tiếp.",
        "<b>Đổi chế độ tiêu chí có hiệu lực khi nào?</b>"
        + ab("A · Ngay trong kỳ đang chạy", "Đổi “Loại dịch vụ” sang Tự động ngày 10 ⇒ áp luôn cho kỳ hiện tại.",
             "Linh hoạt nhưng số tạm đã gửi có thể đổi.",
             "B · Ngay trong kỳ chưa phát hành, kèm xem trước ảnh hưởng + Quản trị duyệt", "Đổi ⇒ xem trước số ca / số tiền đổi ⇒ Quản trị duyệt ⇒ áp.",
             "Không ai đổi ngầm số đã ra.")
        + "Em đề xuất <b>B</b>. Anh chọn A hay B?",
        "<b>Ngưỡng bật cờ ngoại lệ</b> (lương 1 người lệch > 30% so với trung bình 3 kỳ; người rà sửa > 40% ca của 1 KTV) — em đề xuất dùng mức này cho T12 rồi chỉnh theo thực tế.",
    ],
    "ban_cu": [],
}
