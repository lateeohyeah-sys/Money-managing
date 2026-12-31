// Các cụm dễ lẫn: học thì tách xa nhau (xem tools/lo-trinh.mjs), học xong thì đặt cạnh nhau để phân biệt.
// Nội dung thẻ lấy từ PDF; lời phân biệt ở đây là phần app viết thêm.
// Mỗi cụm: [tên cụm, { số thẻ: điểm khác của thẻ đó trong cụm }]

export const CONFUSABLES = [
  ['Còn tùy', {
    1: 'Tùy vào một điều kiện cụ thể, đứng ngay trước 次第: 返事次第, 予算次第.',
    2: 'Mỗi trường hợp một khác, nên không nói chung được.',
    146: 'Tả hiện trạng: mỗi người, mỗi nơi đang làm một kiểu.',
  }],
  ['Đưa ra hai mức', {
    5: 'Hai mức mong muốn: tốt nhất là A, cùng lắm thì B.',
    10: 'Hai mốc thời gian: sớm nhất và muộn nhất.',
  }],
  ['Tới mức này thì được', {
    8: 'Cho phép trong phạm vi nhỏ: chỉ… thì không sao.',
    18: 'Mức nhỏ còn bỏ qua được, đằng này đã vượt quá. Dùng để phàn nàn.',
    42: 'Mức nhỏ thì được, lên mức lớn thì phải tính lại. Dùng để chặn trước.',
    37: 'Tới bước này mình tự làm được, từ đó trở đi mới cần nhờ.',
  }],
  ['Đằng nào thì cũng', {
    41: 'Kết quả nào thì việc này cũng cần, nên làm luôn.',
    50: 'Đã chắc chắn làm rồi thì làm cho đáng.',
    39: 'Tranh cãi gì thì rốt cuộc sự thật vẫn là vậy.',
  }],
  ['Cứ coi như', {
    29: 'Giả định để lên kế hoạch: số người, kết quả, lịch.',
    49: 'Tâm thế lúc làm: nhẹ như tập, hoặc quyết như 10 năm.',
  }],
  ['Không phải A mà là B', {
    11: 'Đổi cái nhãn cho đúng hơn: không hẳn A, mà là B.',
    36: 'Rào trước để người nghe khỏi hiểu sai ý mình.',
    45: 'Chia trách nhiệm: không phải chỉ tại một bên.',
    15: 'Nới phạm vi: không chỉ là chuyện của phòng mình.',
    28: 'Nhắc là còn việc: xong bước này chưa phải là hết.',
  }],
  ['Mình biết, mình tưởng', {
    7: 'Nói điều mình biết, chừa đường lui nếu sai.',
    38: 'Nhận sai: tưởng đã làm rồi mà thực ra chưa.',
    32: 'Nói lại cách hiểu của mình để xin xác nhận.',
  }],
  ['Chưa được ngay', {
    21: 'Phải qua một bước đã rồi mới làm tiếp được.',
    26: 'Phần mình xong rồi, chỉ còn chờ người khác.',
  }],
  ['Lỡ rồi thì', {
    25: 'Tiếc công đã bỏ ra, nên làm tới cùng.',
    30: 'Ngại mất mặt vì đã lỡ nói, nên không rút lại được.',
  }],
  ['Chọn cách làm', {
    23: 'Bỏ cách sửa nửa vời, nhảy hẳn sang cách mạnh tay.',
    24: 'Làm thử trước đã, rồi chỉnh dần.',
  }],
  ['Nhìn lại mới thấy', {
    14: 'Tự mình lật sang mặt kia của cùng một sự thật.',
    20: 'Nhờ người khác nói mới nhận ra.',
    35: 'Đổi sang chỗ đứng của người khác mà nhìn.',
  }],
  ['Câu mở đầu', {
    17: 'Khen là chính, buộc lắm mới chỉ ra một điểm.',
    31: 'Rào là mình diễn đạt chưa rõ.',
    33: 'Báo trước là sắp rẽ sang chuyện khác.',
    34: 'Nói kết quả trước, lý do sau.',
    40: 'Kéo mọi người về câu hỏi gốc.',
  }],
  ['Họ nhà 詰', {
    58: 'Cả công việc đang ở chặng cuối, sắp xong.',
    67: 'Cuộc bàn tự chín, sắp ra kết luận.',
    69: 'Mình chủ động bàn nốt cho ra chi tiết.',
  }],
  ['Quay vòng vòng', {
    66: 'Lời bàn quay về chỗ cũ.',
    93: 'Sửa chỗ này lòi chỗ kia, đuổi nhau không dứt.',
    126: 'Một người cố nhiều mà không ra kết quả.',
  }],
  ['Tay và nhịp', {
    90: 'Bận quá, làm không xuể.',
    91: 'Phản ứng chậm một nhịp, phải chạy theo sự việc.',
    124: 'Chưa biết đường, vừa làm vừa dò.',
  }],
  ['Nghe mà chưa thông', {
    111: 'Đã nghe giải thích, mà lý trí vẫn chưa chịu.',
    143: 'Cảm giác chưa vừa, sai sai, khó nói vì sao.',
    144: 'Chưa hình dung ra, chưa thấy liên quan tới mình.',
    110: 'Lời người kia rối, nghe xong không nắm được ý.',
    142: 'Chính ý tưởng còn lơ lửng, thiếu con số, thiếu ngày.',
  }],
  ['Lệch nhau', {
    103: 'Hai bên hiểu vênh nhau về cùng một điều.',
    112: 'Chênh nhau về độ nhiệt tình.',
    145: 'Các phần không ăn nhập: nói một đằng, làm một nẻo.',
    65: 'Bàn mãi mà không ai nhường ai.',
    146: 'Mỗi nơi một kiểu, chưa có chuẩn chung.',
  }],
  ['Họ nhà 足', {
    80: 'Đã muốn bước mà chùn lại, còn chần chừ.',
    100: 'Quy định hay hoàn cảnh trói chân mình.',
    130: 'Làm chậm cả nhóm.',
    131: 'Tiêu lố ngân sách.',
  }],
  ['Gác, dừng, hủy', {
    52: 'Việc tự ứ lại, không ai quyết định dừng.',
    59: 'Tạm gác, sau này bàn tiếp.',
    60: 'Hủy sạch, làm lại từ con số không.',
    75: 'Chưa trả lời, mang về bàn đã.',
    76: 'Đã quyết: lần này không làm.',
  }],
  ['Tìm điểm chung', {
    62: 'So cách hiểu, so lịch cho khớp nhau.',
    63: 'Chính là cái điểm mà hai bên cùng chịu được.',
    64: 'Hành động: mỗi bên nhường một chút.',
  }],
  ['Đi trước một bước', {
    71: 'Nói trước với từng người liên quan để lúc họp khỏi bị phản đối.',
    72: 'Hỏi dò xem một bên phản ứng ra sao.',
    78: 'Dặn trước cho chắc, để người ta đừng làm sai.',
  }],
  ['Việc nằm ở tay ai', {
    81: 'Đẩy nguyên cục cho người khác.',
    82: 'Ôm hết một mình, không nhờ ai.',
    83: 'Hỏi xem việc đang tới lượt bên nào.',
    84: 'Chủ động nhận lại việc dở của người khác để làm tiếp.',
    87: 'Phải dọn hậu quả người khác để lại, nghe là thấy bực.',
  }],
  ['Hậu quả lan ra', {
    86: 'Hậu quả dồn sang khâu sau, chỗ yếu hơn.',
    92: 'Kéo một cái, lòi ra cả chuỗi cái khác.',
    96: 'Ý tốt mà kết quả ngược lại.',
    99: 'Vẫn thứ đó, nhưng cứ phình to dần.',
  }],
  ['Chữa cháy', {
    94: 'Vá tạm cho qua, gốc vẫn còn đó.',
    95: 'Chặn cái đà đang tăng.',
    97: 'Chạy đi xử lý chuyện đang cháy.',
  }],
  ['Vướng ở đâu', {
    98: 'Nói về kết quả: việc bị ảnh hưởng xấu. Nghe trang trọng.',
    100: 'Thứ trói buộc khiến mình không chạy nhanh được.',
    105: 'Đúng một điểm nghẽn, vướng nhất.',
  }],
  ['Nói cho gọn, cho dễ', {
    108: 'Đổi sang lời dễ hiểu, không nhất thiết ngắn hơn.',
    109: 'Chỉ gắp vài ý chính, bỏ phần còn lại.',
    141: 'Nói nét lớn, đại khái thôi.',
  }],
  ['Con số áng chừng', {
    134: 'Tính ẩu, không sổ sách. Nghĩa chê.',
    139: 'Con số ước tính đàng hoàng, dùng được trong báo giá.',
    141: 'Đại khái, dùng cho mọi thứ chứ không riêng tiền.',
  }],
  ['Có đáng tiền không', {
    132: 'Gỡ lại đủ số đã bỏ ra.',
    133: 'Công bỏ ra không xứng với số nhận về.',
    138: 'Số tiền ít tới mức buồn cười.',
  }],
  ['Giấy tờ tiền nong', {
    135: 'Xin báo giá nhiều nơi để so.',
    136: 'Từng khoản nằm trong con số tổng.',
    137: 'Chia đôi chi phí.',
    140: 'Con số bị nâng cao hơn thực tế.',
  }],
  ['Né cho qua', {
    115: 'Trả lời lấp lửng để khỏi phải nói rõ.',
    147: 'Việc bị để chìm, rốt cuộc không ai rõ.',
    148: 'Làm chuyện đó mà mặt tỉnh bơ.',
  }],
  ['Lời khó nghe', {
    113: 'Mình làm người ta mất hứng.',
    114: 'Mình là người nghe, thấy nhột vì đúng quá.',
    116: 'Cách nói làm người khác mất lòng.',
  }],
  ['Ngại và chần chừ', {
    79: 'Bên kia tỏ ý không muốn.',
    80: 'Bản thân muốn mà còn chùn, vì giá hay vì rủi ro.',
    117: 'Giữ kẽ, sợ làm phiền người khác.',
    129: 'Mãi không chịu bắt tay vào làm.',
  }],
  ['Linh hoạt', {
    122: 'Tình hình sao thì xử lý vậy, nói về hành động.',
    123: 'Có độ co giãn: giờ giấc, quy định, tính người.',
  }],
  ['Mọi thứ trôi chảy', {
    53: 'Bắt đầu thấy được lúc nào xong.',
    54: 'Qua đoạn vất vả, giờ chạy ổn định.',
    149: 'Việc nối việc, nhanh và trơn tru bất ngờ.',
  }],
  ['Gỡ vấn đề', {
    101: 'Lôi hết ra thành danh sách.',
    102: 'Tách xem phần nào là chỗ lỗi.',
    104: 'Thứ còn sót lại ngoài danh sách.',
  }],
  ['Đứng giữa mọi người', {
    85: 'Bị kẹt giữa hai bên, khổ sở.',
    88: 'Đứng đầu, cầm trịch kéo cả nhóm đi.',
    89: 'Chủ động nối hai bên lại với nhau.',
  }],
  ['Liều một chút', {
    56: 'Chưa chuẩn bị xong đã chạy.',
    57: 'Lúc nào cũng sát nút, sơ sẩy là hỏng.',
    77: 'Không được cũng chẳng mất gì, cứ thử.',
  }],
  // ---- lời thoại trong truyện ----
  ['Mất mặt với người ta', {
    119: 'Ngược lại: giữ thể diện cho người khác.',
    153: 'Bị quê ngay trước mặt người khác.',
    204: 'Mình có lỗi với chính người đó, ngại gặp họ.',
    220: 'Không cần ai nhìn: tự mình thấy mình tệ.',
  }],
  ['Êm chuyện', {
    152: 'Chuyện đã xảy ra rồi, giờ coi như không có.',
    165: 'Kết quả: mọi chuyện tự êm, hai bên cùng vui.',
    234: 'Cách làm: hai bên ngồi xuống nói chuyện với nhau.',
    242: 'Ngược lại: làm cho chuyện to ra.',
  }],
  ['Ơn và nợ', {
    166: 'Coi sự giúp đỡ như món nợ, nên ngại nhận.',
    172: 'Nhận được ơn, nói là sẽ nhớ mãi.',
    201: 'Đã tới lúc trả lại ơn đó.',
    243: 'Trả xong hết, hai bên huề.',
  }],
  ['Để cảm xúc thắng', {
    173: 'Cảm xúc xen vào nên hết tỉnh táo.',
    209: 'Máu nóng bốc lên trong chốc lát.',
  }],
  ['Lo cho ai đó', {
    162: 'Trong lòng lo tới mức chịu không nổi.',
    208: 'Âm thầm để ý, quan tâm lâu dài.',
  }],
  ['Buồn hoài chưa dứt', {
    180: 'Cứ rầu rĩ, nghĩ hoài về chuyện nhỏ hay chuyện đã rồi.',
    222: 'Chuyện cũ còn bám theo, ảnh hưởng tới bây giờ.',
    239: 'Đã dứt được, nhẹ lòng. Ngược với ba câu kia.',
    241: 'Vừa gặp chuyện không vui nên xìu hẳn xuống.',
  }],
  ['Trễ mất rồi', {
    169: 'Trễ quá rồi, giờ làm gì cũng vô ích.',
    178: 'Trách: giờ này mới nói, mới làm thì để làm gì.',
    233: 'Hậu quả nặng, không sửa lại được.',
  }],
  ['Đứng về phía ai', {
    190: 'Có người ở ngay sau lưng nên yên tâm.',
    206: 'Phụ một việc cụ thể, xắn tay vào làm.',
    224: 'Lời hứa giúp đỡ nói chung, cả lúc cần người nghe.',
    250: 'Người cùng phe với mình.',
  }],
  ['Coi thường', {
    159: 'Không thèm để ý tới, coi như không có.',
    210: 'Tưởng yếu, tưởng dễ nên chủ quan.',
    213: 'Cười nhạo, coi người ta như đồ ngốc.',
  }],
  ['Quyết tâm', {
    177: 'Biết trước điều xấu và sẵn lòng chịu.',
    227: 'Nghe theo điều mình thật sự muốn.',
    247: 'Lỡ nói ra rồi thì phải làm tới cùng.',
  }],
  ['Nặng và nhẹ', {
    238: 'Gánh nặng còn đang đè.',
    245: 'Hết vướng, nhẹ cả người.',
  }],
  ['Trách nhiệm của ai', {
    168: 'Đẩy lỗi của mình qua cho người khác.',
    175: 'Làm đúng lý từ đầu tới cuối.',
    216: 'Đứng ra chịu hậu quả của việc mình làm.',
  }],
  ['Nghe có lọt không', {
    111: 'Nghe rồi mà trong lòng vẫn thấy sai sai.',
    164: 'Nghe giải thích xong thì thấy xuôi, chịu.',
  }],
  ['Hết cách', {
    179: 'Chuyện ngoài tầm tay, không có cách nào.',
    181: 'Giơ hai tay đầu hàng: việc này mình chịu.',
    221: 'Đã thử mọi cách, không ân hận.',
    232: 'Còn đúng một cách, nên phải làm cách đó.',
    248: 'Chấp nhận cho qua, không tiếc nữa.',
  }],
  ['Lời nói bề ngoài', {
    160: 'Nói mà không làm.',
    161: 'Nói điều đạo đức nghe cho đẹp.',
    167: 'Khen hoặc mỉa: nói năng lanh lẹ.',
    249: 'Phép xã giao, ai cũng hiểu là chưa phải lòng thật.',
  }],
  ['Biết mà làm lơ', {
    195: 'Bị hỏi tới thì giả bộ không biết.',
    197: 'Tự mình thấy chuyện sai mà bỏ qua.',
    215: 'Việc phải lo mà bỏ đó, không ngó tới.',
  }],
  ['Uổng quá', {
    230: 'Một việc, một buổi, một cảnh đẹp bị phá.',
    237: 'Đồ tốt, dịp tốt mà để phí.',
  }],
  ['Qua cơn khó', {
    200: 'Khuyên ráng chịu, sắp hết rồi.',
    214: 'Tự sức mình vượt lên trên cái khó.',
    219: 'Đã thoát được, thở phào. Cũng là lời cảm ơn.',
  }],
  ['Dứt và nối', {
    212: 'Cắt quan hệ với một người.',
    218: 'Bắt đầu lại từ đầu, cả chuyện tình lẫn công việc.',
    225: 'Bỏ một lối sống, một nghề không hay.',
    240: 'Đổi hẳn, như thành người khác.',
  }],
  ['Xin đừng giận', {
    155: 'Xin người nghe đừng trách mình.',
    157: 'Giao hẹn trước: kết quả sao cũng không giận.',
  }],
  ['Quay lại chỗ cũ', {
    66: 'Họp hay cãi mà cứ lòng vòng, không ra kết luận.',
    196: 'Chuyện không hay lại xảy ra y như lần trước.',
  }],
  ['Nghĩ như là', {
    49: 'Tâm thế của mình lúc làm: nhẹ như tập, hoặc quyết như 10 năm.',
    187: 'Lời nhờ, lời rủ: cứ nghĩ là vậy cho dễ nhận.',
  }],
].map(([title, d]) => ({ title, ids: Object.keys(d).map(Number), diff: d }));
