# BRD: minh bach tung buoc tinh luong. Dung: python ~/.claude/mau-BRD/dung_brd.py thiet-ke/minh-bach-tung-buoc.spec.py thiet-ke/minh-bach-tung-buoc.html
# KHO CONG KHAI: ten nguoi, ma ca, so tien, gio trong hinh deu la minh hoa. So dem ca = dem that ky 12/2026 ngay 30/12/2026.
import os, runpy
V = runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), "viec-theo-vai-tro.spec.py"))   # dung lai khung ve cua BRD Viec cho
bang, luong, hdr, XANH, CAM, DO, XAM, CP, LK = (V[k] for k in ("bang", "luong", "hdr", "XANH", "CAM", "DO", "XAM", "CP", "LK"))
RAIL = V["RAIL"].replace('it on">Việc chờ', 'it">Việc chờ').replace('it">Kỳ lương', 'it on">Kỳ lương')
KY = '<span class="chip">Kỳ 12/2026 ▾</span>'


def man(on, tieu, loc, than):
    m = "".join(f'<div class="m{" on" if t == on else ""}"><b>{t}</b></div>' for t in ("Tiến độ kỳ", "Ca trong kỳ", "KPI", "Các khoản", "Bảng lương", "Nhật ký"))
    return f'<div class="mk">{RAIL}<div class="menu2"><h4>Kỳ lương</h4><div class="mo-ta">12/2026</div>{m}</div><div class="main">{hdr(tieu, loc)}{than}</div></div>'


pop = lambda tieu, than, chan, rong=560: f'<div class="fs"><div class="pop" style="max-width:{rong}px;margin:0 auto"><div class="ph"><b>{tieu}</b><span>×</span></div><div class="pb" style="padding:10px 14px">{than}</div><div class="pf">{chan}</div></div></div>'
KV = lambda ds: '<table class="lon">' + "".join(f'<tr><td style="width:34%;color:#6e6e73">{a}</td><td>{b}</td></tr>' for a, b in ds) + "</table>"
may, tay = (lambda t="Máy tính": f'<span class="st" style="background:#e4f0ff;color:#0058b0">{t}</span>'), (lambda t="Người chốt": XANH(t))
o_tt = lambda nen, chu, t: f'<div style="background:{nen};color:{chu};border-radius:12px;padding:10px 14px;margin:6px 0;font-size:14px">{t}</div>'

MOC = luong([("Nhận dữ liệu", "tay", "01/01"), ("Máy tính", "may", "02/01"), ("Rà ngoại lệ", "cho", "chậm 2 ngày"), ("Chốt bộ phận", "chua", "09/01"), ("HCNS kiểm", "chua", "11/01"), ("Trình EO", "chua", "12/01"), ("Gửi, khiếu nại", "chua", "14/01"), ("Chi, khoá kỳ", "chua", "15/01")])
SO = bang(["Bước", "Tên", "Số đang hiện", "Do ai", "Chịu trách nhiệm", "Hạn", "Tình trạng"], [
    ["1.1", "Lấy ca từ DVBH", "17.560 ca", may("Máy · 05:00"), "Làm lương A", "01/01", XANH("đúng hạn")],
    ["1.2", "Người làm, loại người", "còn 10 người", may() + " " + CAM("chờ xác nhận"), "Làm lương A", "01/01", DO("chậm 5 ngày")],
    ["2.4", "KPI", "140 / 140 người", may(), "Làm lương A", "02/01", XANH("đúng hạn")],
    ["3.1", "Xác nhận công ca", "còn 312 / 1.420", tay("8 người"), "3 giám sát", "04/01", DO("chậm 2 ngày")],
    ["3.2", "Xác nhận km", "còn 20 ca thiếu", may("Máy ước"), "Giám sát B", "04/01", DO("chậm 2 ngày")],
    ["4.1", "Điểm bài test", "chưa nhập", XAM("chưa có"), CAM("chưa giao"), "09/01", CAM("còn 3 ngày")]])
TIEN_DO = MOC + '<p class="lu">Đang ở <b>Mốc 3 · Rà ngoại lệ</b>, hạn 04/01, <b style="color:#d70015">chậm 2 ngày</b>. Giữ việc: Giám sát B (212 ca), Giám sát C (100 ca). <a style="color:#0058b0">▴ Thu gọn</a></p>' + SO
GIAI = pop("Bước 2.4 · KPI", '<p class="lu">Mốc 2 / 8 Máy tính · bước 4 / 5 của mốc · đứng trước: 2.3 Danh sách riêng · đứng sau: 2.5 Tiền của ca</p>'
           + o_tt("#e4f0ff", "#0058b0", "<b>Số đang hiện do MÁY tính</b>, lúc 05:03 ngày 06/01/2027. Chưa ai sửa.")
           + "<p><b>Tính từ chỉ số nào</b></p>" + bang(["Chỉ số", "Lấy ở đâu", "Ai quyết định", "Cập nhật"], [
               ["Giờ xử lý từng ca", LK("Ca ở DVBH"), "KTV báo hoàn thành", "06/01 05:00"], ["Khách hài lòng", LK("Khảo sát DVBH"), "Khách hàng", "06/01 05:00 " + CAM("mới có 5 người")],
               ["Điểm bài test", "Đào tạo nhập", "Đào tạo", CAM("chưa nhập, đang bỏ khỏi KPI")], ["Trọng số, mức giao", LK("Tham số › Hằng số KPI"), "Quy định 01/11/2026", "sửa cuối 30/12"]])
           + KV([("Cách tính", "Mỗi chỉ tiêu: đạt / mức giao × trọng số, rồi cộng lại"), ("Ảnh hưởng tới", "2.5 Tiền của ca: công ca và di chuyển nhân với KPI"), ("Chịu trách nhiệm", "<b>Làm lương A</b> (được giao 30/12 bởi Quản trị)"), ("Hạn · xong lúc", "02/01/2027 · 30/12/2026 21:14 " + XANH("đúng hạn, sớm 3 ngày")), ("Lần đổi gần nhất", "Máy tính lại do có ca mới. Trước 87,3% → sau 87,5%")]),
           '<span class="btn">Lịch sử 6 lần</span><span class="btn">Mở màn KPI</span><span class="btn p">Bước sau ›</span>', 640)
CHUOI = pop("Lương 1 ca · SC0000001 · 146.000đ", bang(["Bước", "Phần", "Phép tính", "Kết quả", "Do ai"], [
    ["2.1", "Di chuyển", "24 km, bảng giá nhóm km", "40.000", may()], ["2.2", "Công ca", "Bảo hành tại nhà, đơn giá theo mã", "100.000", tay("Giám sát B")], ["", "<b>Cộng trước KPI</b>", "40.000 + 100.000", "<b>140.000</b>", ""],
    ["2.4", "Nhân KPI", "140.000 × 90%", "126.000", may()], ["2.5", "Thưởng hoàn thành sớm", "xong trong hạn thưởng", "+ 20.000", may()], ["2.5", "<b>Tiền của ca</b>", "126.000 + 20.000", "<b>146.000</b>", ""]], (3,))
    + '<p class="lu">Bấm từng dòng để mở diễn giải của bước đó. Đơn giá theo bảng mã áp dụng cho kỳ 12/2026.</p>', '<span class="btn">Mở ca</span><span class="btn p">Bảng lương người này</span>', 640)
CA = [("1.1 Lấy ca", "may", "31/12"), ("1.2 Người làm", "may", "CTV A"), ("2.1 Km", "thieu", "chậm 2 ngày"), ("2.2 Công ca", "tay", "Giám sát B"), ("2.3 Danh sách", "may", "không thuộc"), ("2.4 KPI", "may", "đúng hạn"), ("2.5 Tiền", "may", "tạm tính"), ("4–8 Chốt kỳ", "chua", "hạn 15/01")]
TON = bang(["Bước", "Tình trạng", "Vì sao", "Ai giữ", "Hạn", "Chậm", ""], [
    ["3.2 Xác nhận km", DO("còn tồn"), "Chưa đo được quãng đường, đang tính 0đ di chuyển", "Giám sát B", "04/01", DO("2 ngày"), '<span class="btn p">Nhập km</span>'],
    ["4–8 Chốt kỳ", XAM("chưa tới"), "Đợi chốt bộ phận 09/01", "Làm lương A", "15/01", "—", ""]])
XONG = bang(["Bước đã xong", "Kết quả", "Do ai", "Lúc", "Lý do"], [
    ["1.1 Lấy ca", "Hoàn thành 31/12", may(), "01/01 05:00", "—"], ["1.2 Người làm", "CTV A", may(), "01/01 05:00", "—"], ["2.2 Công ca", "Khảo sát → Bảo hành tại nhà", tay("Giám sát B"), "03/01 09:20", "Có thay lõi, xem ảnh ca"],
    ["2.3 Danh sách riêng", "Không thuộc", may(), "03/01 09:21", "—"], ["2.4 KPI", "Đúng hạn", may(), "06/01 05:03", "—"], ["2.5 Tiền của ca", "146.000đ, tạm tính", may(), "06/01 05:03", "—"]])
TRANG_CA = o_tt("#fff1dc", "#7a3d00", "<b>CÓ tính lương, số còn tạm.</b> Đang tính 146.000đ cho CTV A. Việc phải làm: <b>3.2 Xác nhận km</b>, Giám sát B giữ, chậm 2 ngày.") + luong(CA) + "<p><b>Còn lại 2 bước</b></p>" + TON + "<p><b>Đã xong 6 bước</b></p>" + XONG
KL = "".join([o_tt("#e2f6e7", "#1d6b32", "<b>CÓ tính lương.</b> Đủ mọi bước, chờ chốt kỳ."), o_tt("#fff1dc", "#7a3d00", "<b>CÓ tính lương, số còn tạm.</b> Còn bước cần người xem hoặc thiếu số."), o_tt("#ffe7e5", "#a3000f", "<b>CHƯA tính được.</b> Chưa có loại người. Làm lương A xác nhận thì máy tự tính."),
              o_tt("#f0f0f3", "#3a3a3c", "<b>KHÔNG tính theo ca.</b> Trạm thuộc diện tính riêng, tiền nhập ở Các khoản."), o_tt("#f0f0f3", "#3a3a3c", "<b>KHÔNG tính lương.</b> Ca trùng, đã tính ở ca SC0000009. Máy loại theo kết luận của DVBH."), o_tt("#f0f0f3", "#3a3a3c", "<b>KHÔNG thuộc bảng này.</b> Người làm là KTV công ty hoặc B2B, app đang tính CTV và Trạm."), o_tt("#f0f0f3", "#3a3a3c", "<b>KHÔNG vào kỳ này.</b> Ca chưa hoàn thành lúc lấy dữ liệu 05:00. Hoàn thành ở tháng nào thì tính ở kỳ đó.")])
MB1 = ('<div class="mb"><div class="top"><span>Bước 2.4 · KPI</span><span>×</span></div><div style="padding:8px">' + o_tt("#e4f0ff", "#0058b0", "<b>Do máy tính</b> 05:03 ngày 06/01. Chưa ai sửa.")
       + "".join(f'<div class="dg"><span><b>{a}</b><br><small>{b}</small></span>{c}</div>' for a, b, c in [("Giờ xử lý ca", "DVBH · KTV báo", XANH("đủ")), ("Khách hài lòng", "DVBH · khách chấm", CAM("5 người")), ("Điểm bài test", "Đào tạo nhập", CAM("chưa có")), ("Chịu trách nhiệm", "Làm lương A", ""), ("Hạn 02/01", "xong 30/12 21:14", XANH("đúng hạn"))])
       + '</div><div class="ft"><span>‹ Bước trước</span><span class="on">Mở màn KPI</span><span>Bước sau ›</span></div></div>')
MB2 = ('<div class="mb"><div class="top"><span>SC0000001 ⧉ ↗</span></div><div style="padding:8px">' + o_tt("#fff1dc", "#7a3d00", "<b>CÓ tính lương, số còn tạm.</b> 146.000đ. Còn tồn: Km.") + luong(CA, True)
       + '<div class="dg"><span><b>3.2 · Xác nhận km</b><br><small>Giám sát B giữ · hạn 04/01</small></span>' + DO("chậm 2 ngày") + '</div><div class="dg"><span><b>2.2 · Công ca</b><br><small>Giám sát B · 03/01 09:20</small></span>' + XANH("xong") + '</div></div><div class="ft"><span>‹ Ca trước</span><span class="on">Nhập km</span><span>Ca sau ›</span></div></div>')
GIAO = bang(["Bước", "Vai trò", "Khu vực", "Người chịu trách nhiệm", "Người thay khi vắng"], [["1.1 – 1.2", "Làm lương", "Tất cả", "Làm lương A ▾", "Quản trị ▾"], ["3.1 – 3.3", "Giám sát", "MB1", "Giám sát B ▾", "Giám sát C ▾"], ["3.1 – 3.3", "Giám sát", "MN1", CAM("chưa giao ▾"), "—"], ["4.1", "Đào tạo", "Tất cả", CAM("chưa giao ▾"), "—"]])

SO_BUOC = [
    "<b>Mốc 1 · Nhận dữ liệu</b> · hạn ngày 1",
    ["1.1", "Lấy ca", "Ca hoàn thành trong tháng", "DVBH, 05:00 mỗi ngày", "Máy", "Làm lương", "Thiếu ca trong kỳ"],
    ["1.2", "Người làm, loại người", "Mã người, loại CTV / Trạm / KTV", "DVBH, app Linh kiện", "Máy điền, người xác nhận loại", "Làm lương", "Ca không vào lương, thuế có thể sai"],
    "<b>Mốc 2 · Máy tính</b> · hạn ngày 2",
    ["2.1", "Km", "Điểm xuất phát, xã khách, bảng km", "App Linh kiện, DVBH, Tham số", "Máy tra hoặc ước. Chưa chắc thì sang 3.2", "Làm lương", "Thiếu km thì di chuyển 0đ"],
    ["2.2", "Công ca", "Lỗi, linh kiện, cách xử lý, mã dịch vụ", "DVBH, máy học từ kỳ đã chốt, Tham số", "Máy chọn. Chưa chắc thì sang 3.1", "Làm lương", "Tính theo máy đề xuất"],
    ["2.3", "Danh sách riêng", "SVIP, chở máy, đi 2 lần, ca trùng", "DVBH, máy so các ca", "Máy tự nhận SVIP, ca trùng. Còn nghi thì sang 3.3", "Làm lương", "Không trả lời thì không tính"],
    ["2.4", "KPI", "Giờ xử lý, lỗi lặp, hẹn lịch, hài lòng, bài test…", "DVBH, Đào tạo nhập, Tham số", "Máy", "Làm lương", "Công ca và di chuyển nhân sai KPI"],
    ["2.5", "Tiền của ca", "2.1 + 2.2, nhân 2.4, cộng thưởng", "Các bước trên, đơn giá theo kỳ", "Máy", "Làm lương", "—"],
    "<b>Mốc 3 · Rà ngoại lệ</b> · hạn ngày 4",
    ["3.1", "Xác nhận công ca", "Ca máy chưa chắc, nạp gas, điều hoà, doanh thu lệch", "Bước 2.2", "Giám sát, quá hạn máy chốt thay", "Giám sát", "Máy chốt theo đề xuất"],
    ["3.2", "Xác nhận km", "Km ước, km xa, thiếu km", "Bước 2.1", "Giám sát, quá hạn máy chốt thay", "Giám sát", "Ca thiếu km vẫn 0đ"],
    ["3.3", "Trả lời gợi ý", "Chở máy, đi 2 lần, ca trùng", "Bước 2.3", "Giám sát", "Giám sát", "Không tính khoản đó"],
    "<b>Mốc 4 · Chốt bộ phận</b> · hạn ngày 9",
    ["4.1", "Điểm bài test", "Điểm từng người", "Đào tạo nhập hoặc tải file", "Đào tạo", "Đào tạo", "KPI bỏ chỉ tiêu này"],
    ["4.2", "Các khoản cộng trừ", "Cọc, thu hộ, mua linh kiện thiếu, BH019…", "HCNS, B2B, Làm lương nhập", "Người nhập", "Người nhập loại khoản đó", "Thực lĩnh chưa trừ"],
    ["4.3", "Thẻ phạt, đò phà, Q3", "Thẻ đã chốt, tiền đò phà, thưởng doanh thu", "KSNB, Giám sát, Lada", "KSNB chốt thẻ, Quản lý duyệt đò phà và Q3", "KSNB, Quản lý duyệt", "Chưa duyệt thì chưa vào lương"],
    ["4.4", "Lương 1 người", "Tổng 2.5 + 4.2 + 4.3, thuế, VAT", "Các bước trên, loại người", "Máy tính, Làm lương chốt", "Làm lương", "Bước sau chưa bắt đầu"],
    "<b>Mốc 5 – 8</b> · hạn ngày 11, 12, 14, 15",
    ["5", "HCNS kiểm", "Bảng lương đã chốt ở 4.4", "Bảng lương", "HCNS", "HCNS", "Chưa trình được"],
    ["6", "Trình EO", "Bảng đã kiểm", "Bảng lương", "Giám đốc duyệt ở EO", "Làm lương", "Chưa gửi được"],
    ["7", "Gửi, khiếu nại", "Bảng từng người, phản hồi", "Mail, cổng CTV / Trạm", "Làm lương trả lời", "Làm lương", "Khiếu nại còn treo"],
    ["8", "Chi, khoá kỳ", "Thực lĩnh từng người", "HCNS ghi đã chi", "HCNS chi, Làm lương khoá", "HCNS, Làm lương", "Kỳ chưa khoá"]]


def bang_brd(cot, dong):
    return '<div class="bang"><table><tr>' + "".join(f"<th>{c}</th>" for c in cot) + "</tr>" + "".join(f'<tr><td colspan="{len(cot)}" style="background:#f5f5f7">{d}</td></tr>' if isinstance(d, str) else "<tr>" + "".join(f"<td>{x}</td>" for x in d) + "</tr>" for d in dong) + "</table></div>"


BRD = {
    "ten": "Minh bạch từng bước tính lương", "ban": 1, "ngay": "30/12/2026", "lan": "đầy đủ", "ma_may": "TDH-060", "thay": "Bản đầu", "trang_thai": "Chờ chốt",
    "phu": "App Tính lương BO Bảo hành › <b>Tiến độ kỳ</b>, <b>trang ca</b>, <b>Bảng lương</b>, <b>KPI</b>. Tên người, mã ca, số tiền, ngày giờ trong hình là minh hoạ. Số đếm ca ở phần Hiện trạng và bảng Kết luận của từng ca là số thật kỳ 12/2026, lấy ngày 30/12/2026.",
    "hien_trang": [
        "Tiến độ kỳ có 8 mốc và hạn, nhưng <b>bấm vào mốc không ra gì</b>: không biết mốc đó tính từ số nào, lấy ở đâu, ai quyết định.",
        "Trang ca đã có 8 bước, phân biệt máy chốt và người chốt. Còn thiếu câu trả lời đầu tiên: <b>ca này có được tính lương không, vì sao</b>.",
        "Kỳ 12 có 17.560 ca, <b>một nửa (8.780 ca) có tiền</b>. Nửa còn lại không có tiền vì 5 lý do khác nhau, hiện phải mở từng ca mới biết.",
        "3.339 ca chưa hoàn thành và 1.752 ca gọi điện tư vấn bị bỏ ngay lúc lấy dữ liệu. Tìm mã những ca này trong app <b>không thấy gì</b>, không có lời giải thích.",
        "Hạn mới đặt theo mốc của cả kỳ, trách nhiệm mới tới mức vai trò. Bản thật đang có <b>2 tài khoản, đều là Quản trị</b>, nên chưa chỉ ra được người cụ thể nào đang giữ việc và chậm bao lâu."],
    "khung_chung": "<b>Một bộ số bước duy nhất.</b> 8 mốc giữ nguyên, bên trong chia bước nhỏ 1.1, 1.2, 2.1… Tiến độ kỳ, trang ca, Bảng lương, Việc chờ đều gọi cùng số này.<br>"
                   "<b>Một tấm diễn giải duy nhất.</b> Bấm vào bước hoặc con số ở đâu cũng mở cùng một tấm, trả lời đủ: bước số mấy · tính từ chỉ số nào · lấy ở đâu · ai quyết định · máy hay người · lúc nào · lý do · ai chịu trách nhiệm · hạn · chậm bao lâu.<br>"
                   "<b>Màu:</b> xanh dương máy tính · xanh lá người chốt hoặc đúng hạn · cam cần xem · đỏ quá hạn hoặc thiếu · xám chưa tới.<br>"
                   "<b>Giữ nguyên:</b> cách tính tiền, luồng tự chạy, 8 mốc và hạn. Phần này chỉ giải thích và đo thời gian.",
    "cot_buoc": ["#", "Bước", "Ai", "Ở đâu", "Khi nào", "Kết quả"],
    "buoc": [
        {"so": 1, "ten": "Xem cả quy trình đang tới đâu", "mo_ta": "8 mốc, xổ ra từng bước nhỏ", "ai": "<b>Mọi vai trò</b>", "o_dau_ngan": "Tiến độ kỳ", "han": "Hằng ngày khi chạy kỳ",
         "o_dau": "Kỳ lương › Tiến độ kỳ", "khi_nao": "Muốn biết kỳ đang nghẽn ở đâu, ai giữ", "trang_thai": "Biết bước đang chậm", "app_ghi": "Không ghi, chỉ đọc",
         "thao_tac": ["Mở Tiến độ kỳ ⇒ 8 mốc nằm ngang, mốc chậm ghi luôn “chậm 2 ngày”.", "Dòng ngay dưới nói đang ở mốc nào, ai giữ bao nhiêu việc.", "Bấm <kbd>▾ Xem chi tiết</kbd> ⇒ bảng mọi bước nhỏ, lọc theo người chịu trách nhiệm hoặc tình trạng.", "Bấm mốc hoặc dòng ⇒ mở tấm diễn giải (bước 2)."],
         "ghi_lai": ["Tình trạng tính lại mỗi lần mở, không phải nhập."],
         "man_hinh": [{"tieu_de": "Màn hình bước 1 — máy tính", "html": man("Tiến độ kỳ", "Tiến độ kỳ", KY + '<span class="chip">≡ Bộ lọc</span><span class="btn">Excel</span>', TIEN_DO), "chu_thich": "Hình giả định ngày 06/01/2027. Bảng rút gọn 6 dòng, bản thật đủ mọi bước."}]},
        {"so": 2, "ten": "Bấm vào bước, xem diễn giải", "mo_ta": "tính từ đâu, ai quyết, đúng hạn không", "ai": "<b>Mọi vai trò</b>", "o_dau_ngan": "Tấm diễn giải", "han": "Khi cần hiểu 1 bước",
         "o_dau": "Bấm vào mốc, bước nhỏ, hoặc dòng trong bảng", "khi_nao": "Bất kỳ lúc nào, kể cả kỳ đã khoá", "trang_thai": "Hiểu số đến từ đâu", "app_ghi": "Không ghi, chỉ đọc",
         "thao_tac": ["Dòng đầu: bước số mấy, trước và sau nó là gì.", "Khung màu: <b>số đang hiện do máy hay do người</b>, lúc nào, lý do.", "Bảng chỉ số đầu vào: mỗi dòng có nơi lấy, người quyết định, giờ cập nhật, chỗ còn thiếu. Bấm ↗ mở đúng nguồn.", "Phần cuối: người chịu trách nhiệm, hạn, xong lúc nào, đúng hạn hay chậm bao lâu.", "<kbd>Lịch sử</kbd> ⇒ các lần đổi: trước, sau, ai, lý do."],
         "ghi_lai": ["Người sửa, giờ, lý do lấy từ nhật ký đang có.", "Số máy tính lại: ghi thêm số trước, số sau, vì sao tính lại.", "Quy định nào chưa có người ký trong app thì ghi rõ “theo file làm tay T10”, không để trống."],
         "man_hinh": [{"tieu_de": "Màn hình bước 2 — máy tính", "html": GIAI, "chu_thich": "Ví dụ bước 2.4 KPI. Mọi bước dùng cùng một khuôn."}, {"tieu_de": "Màn hình bước 2 — điện thoại", "html": MB1, "chu_thich": "Tấm trượt từ dưới lên, cùng nội dung."}]},
        {"so": 3, "ten": "Bấm vào con số, xem phép tính", "mo_ta": "từ lương 1 người xuống tới từng ca", "ai": "<b>Người đang xem được số tiền đó</b>", "o_dau_ngan": "Bảng lương, KPI, trang ca", "han": "Khi rà hoặc trả lời khiếu nại",
         "o_dau": "Bấm số tiền ở <b>Bảng lương</b>, số % ở <b>KPI</b>, số tiền ở <b>trang ca</b>", "khi_nao": "Có người hỏi “sao tôi được chừng này”", "trang_thai": "Giải thích được từng đồng", "app_ghi": "Không ghi, chỉ đọc",
         "thao_tac": ["Bấm lương 1 người ⇒ tổng tiền ca, khoản cộng, khoản trừ, thuế, mỗi dòng kèm số bước.", "Bấm dòng tiền ca ⇒ danh sách ca của người đó.", "Bấm tiền 1 ca ⇒ phép tính từng dòng như hình.", "Bấm 1 dòng ⇒ tấm diễn giải của bước đó."],
         "ghi_lai": ["Tổng các dòng luôn bằng số đang hiện. Lệch thì app báo đỏ, không giấu."],
         "man_hinh": [{"tieu_de": "Màn hình bước 3 — máy tính", "html": CHUOI, "chu_thich": "Số tiền minh hoạ."}]},
        {"so": 4, "ten": "Mở 1 ca, biết ngay có được tính lương không", "mo_ta": "bước đã xong, bước còn tồn", "ai": "<b>Mọi vai trò</b>", "o_dau_ngan": "Trang ca, Ca trong kỳ", "han": "Khi cần xem 1 ca",
         "o_dau": "Bấm mã ca ở mọi màn, hoặc gõ mã ca ở ô tìm", "khi_nao": "Rà ca, trả lời CTV / Trạm", "trang_thai": "Trả lời được ngay", "app_ghi": "Không ghi; xử lý bước tồn thì ghi như hiện nay",
         "thao_tac": ["Dòng đầu là 1 trong 7 kết luận (bảng bên dưới), kèm lý do và số tiền.", "Luồng bước nằm ngang, bước tồn tô cam hoặc đỏ.", "<b>Còn tồn</b> xếp trên: vì sao, ai giữ, hạn, chậm mấy ngày, nút xử lý ngay.", "<b>Đã xong</b> xếp dưới: kết quả, do máy hay ai, lúc nào, lý do.", "Màn Ca trong kỳ thêm 2 cột lọc được: <b>Được tính lương?</b> và <b>Bước còn tồn</b>."],
         "ghi_lai": ["Ca bị bỏ lúc lấy dữ liệu: lưu mã ca và lý do bỏ, để tìm là thấy. Không lưu thông tin khách."],
         "man_hinh": [{"tieu_de": "Màn hình bước 4 — máy tính", "html": man("Ca trong kỳ", "Ca SC0000001 <small>⧉ ↗</small>", '<span class="btn">‹ Ca trước</span><span class="btn">Ca sau ›</span>', TRANG_CA), "chu_thich": "Còn tồn ở trên, đã xong ở dưới."},
                      {"tieu_de": "Bảy kiểu kết luận", "html": KL, "chu_thich": "Mỗi ca chỉ rơi vào đúng 1 kiểu."}, {"tieu_de": "Màn hình bước 4 — điện thoại", "html": MB2, "chu_thich": "Kết luận nằm trên cùng, nút xử lý ghim đáy."}]},
        {"so": 5, "ten": "Giao người chịu trách nhiệm, đo chậm trễ", "mo_ta": "mỗi bước có tên người thật", "ai": "<b>Quản trị · Làm lương</b>", "o_dau_ngan": "Tiến độ kỳ › Giao việc", "han": "Lúc mở kỳ, đổi khi cần",
         "o_dau": "Tiến độ kỳ › nút Giao việc", "khi_nao": "Mở kỳ mới, hoặc có người nghỉ", "trang_thai": "Không bước nào vô chủ", "app_ghi": "Ai giao, giao cho ai, từ lúc nào, lý do đổi",
         "thao_tac": ["Bấm <kbd>Giao việc</kbd> ⇒ bảng bước, vai trò, khu vực.", "Chọn người ở từng dòng. Kỳ sau tự lấy lại danh sách kỳ trước.", "Bước chưa giao ⇒ hiện cam “chưa giao”, ghi vai trò phải giao.", "Đổi người giữa kỳ ⇒ thời gian chậm tính riêng cho từng người theo lúc nhận."],
         "ghi_lai": ["Giờ bắt đầu giữ việc, giờ xong, số ngày chậm từng bước.", "Hết hạn máy chốt thay thì vẫn ghi là quá hạn (câu 3 bên dưới)."],
         "man_hinh": [{"tieu_de": "Màn hình bước 5 — máy tính", "html": pop("Giao việc · Kỳ 12/2026", GIAO, '<span class="btn">Lấy như kỳ trước</span><span class="btn p">Lưu</span>', 720), "chu_thich": "Giám sát giao theo khu vực, vai trò khác giao 1 người cho tất cả."}]},
    ],
    "muc_them": [
        {"tieu_de": "Sổ quy trình: mỗi bước tính từ đâu, ai quyết định", "html": '<p class="phu">Đây là nội dung gốc của tấm diễn giải. Anh xem giúp cột “Ai quyết định” và “Chịu trách nhiệm” đã đúng thực tế chưa.</p>' + bang_brd(["Bước", "Tên", "Tính từ", "Lấy ở đâu", "Ai quyết định", "Chịu trách nhiệm", "Trễ hoặc thiếu thì sao"], SO_BUOC)},
        {"tieu_de": "Kết luận của từng ca, số thật kỳ 12/2026", "html": bang_brd(["Kết luận", "Khi nào", "Số ca 30/12"], [
            ["<b>CÓ tính lương</b> (đủ hoặc số còn tạm)", "Ca của CTV / Trạm đã có tiền. Còn bước tồn thì ghi “số còn tạm”", "8.780"],
            ["<b>CHƯA tính được</b>", "Người làm chưa có loại", "9"],
            ["<b>KHÔNG tính theo ca</b>", "Trạm thuộc diện tính riêng, tiền nhập ở Các khoản", "315 (1 trạm)"],
            ["<b>KHÔNG tính lương</b>", "Ca trùng, đã loại", "13"],
            ["<b>KHÔNG thuộc bảng này</b>", "Người làm là KTV công ty (8.225) hoặc B2B (218). App đang tính CTV và Trạm", "8.443"],
            "Cộng 17.560 ca trong kỳ",
            ["<b>KHÔNG vào kỳ</b>", "Chưa hoàn thành (3.339) hoặc gọi điện tư vấn (1.752)", "5.091"]])},
    ],
    "phan_quyen": {"tieu_de": "Phân quyền", "cot": ["Vai trò", "Xem diễn giải, tiến độ", "Xem số tiền", "Giao việc"],
                   "dong": [["<b>Quản trị · Làm lương</b>", "Tất cả", "Như hiện nay", "Có"], ["<b>Giám sát</b>", "Tất cả bước; ca theo khu vực mình", "Như hiện nay", "Không"], ["<b>Đào tạo · B2B · KSNB · Quản lý duyệt · HCNS</b>", "Tất cả", "Như hiện nay", "Không"], ["<b>CTV / Trạm (cổng xem lương)</b>", "Không đổi trong bản này", "Chỉ của mình", "Không"]]},
    "anh_huong": [
        ("Không thay đổi", "Cách tính lương, KPI, luồng tự chạy, 8 mốc, hạn, quyền xem tiền. Đối chiếu T10 vẫn phải lệch 0đ."),
        ("Thay đổi", "Tiến độ kỳ và trang ca trình bày lại. Thêm bảng giao việc, thêm danh sách mã ca bị bỏ kèm lý do."),
        ("Hệ thống liên quan", "Không cần DVBH hay app Linh kiện sửa gì. Không thêm khoá."),
        ("Chi phí", "Không phát sinh dịch vụ ngoài."),
        ("Thời gian", "Khoảng 1,5 giờ làm của Claude, 4 phần, mỗi phần 1 commit: (1) sổ quy trình, tấm diễn giải, Tiến độ kỳ · (2) kết luận ca, bước xong và tồn, ca bị bỏ · (3) giao việc, đo chậm trễ · (4) chuỗi phép tính ở Bảng lương, KPI và kiểm thử. Chưa tính thời gian chờ chốt."),
        ("Cách kiểm", "Mỗi bước bấm ra đủ 10 ý, không ý nào trống. Cộng các kết luận bằng đúng số ca trong kỳ. Thử mỗi kết luận 1 ca thật. Tổng phép tính bằng số trên Bảng lương ở mọi người. Số ngày chậm đúng với giờ trong nhật ký. T10 lệch 0đ. Điện thoại 390px không tràn."),
    ],
    "xin_chot": [
        "<b>Trách nhiệm ghi tới đâu?</b>" + ab("A · Chỉ ghi vai trò", "Bước 3.1 chậm 2 ngày, giữ việc: <b>Giám sát</b>.", "Không biết ai trong nhóm đang chậm.", "B · Ghi tên người", "Bước 3.1 chậm 2 ngày, giữ việc: <b>Giám sát B</b>, khu vực MB1.", "Rõ người. Cần anh gửi danh sách người theo bước và khu vực.") + "Em đề xuất <b>B</b>. Anh chọn A hay B?",
        "<b>Chậm trễ đếm theo ngày nào?</b>" + ab("A · Ngày làm việc", "Hạn thứ Sáu, xong thứ Hai ⇒ chậm <b>1 ngày</b>.", "Phải khai lịch nghỉ. Ngày chi 15 không dời theo.", "B · Ngày lịch", "Hạn thứ Sáu, xong thứ Hai ⇒ chậm <b>3 ngày</b>.", "Khớp với hạn đang đặt theo ngày trong tháng. Dưới 1 ngày thì ghi số giờ.") + "Em đề xuất <b>B</b>. Anh chọn A hay B?",
        "<b>Hết hạn, máy chốt thay thì ghi thế nào?</b>" + ab("A · Coi như xong", "3.1 ⇒ <b>xong, máy chốt 04/01 23:59</b>.", "Không ai rà mà bảng vẫn báo tốt.", "B · Ghi quá hạn", "3.1 ⇒ <b>quá hạn, máy chốt thay 312 ca</b>, giữ việc: Giám sát B.", "Lương vẫn chạy đúng giờ, trách nhiệm vẫn rõ.") + "Em đề xuất <b>B</b>. Anh chọn A hay B?",
        "<b>Ai thấy tên người chậm?</b>" + ab("A · Chỉ Quản trị, Làm lương", "Vai trò khác thấy bước chậm, không thấy tên.", "Muốn đôn đốc phải hỏi qua Làm lương.", "B · Mọi vai trò nội bộ", "Ai cũng thấy “Giám sát B, chậm 2 ngày”. CTV / Trạm không thấy.", "Khớp với điều đã chốt: ai cũng xem được việc của mọi vai trò.") + "Em đề xuất <b>B</b>. Anh chọn A hay B?",
        "<b>Lưu mã các ca bị bỏ lúc lấy dữ liệu?</b>" + ab("A · Không lưu", "Tìm mã ca ⇒ <b>không thấy</b>.", "Không trả lời được vì sao ca không có lương.", "B · Lưu mã ca và lý do", "Tìm mã ca ⇒ <b>không vào kỳ, chưa hoàn thành</b>.", "Khoảng 5.000 dòng ngắn mỗi kỳ, không có thông tin khách.") + "Em đề xuất <b>B</b>. Anh chọn A hay B?",
    ],
    "ban_cu": ['bản đầu, nối tiếp <a href="viec-theo-vai-tro.html">BRD Việc chờ theo vai trò</a>'],
}
