// Các cụm dễ lẫn: học thì tách xa nhau (xem tools/lo-trinh.mjs), học xong thì đặt cạnh nhau để phân biệt.
// Mỗi cụm: [tên cụm, { số thẻ: điểm khác của thẻ đó trong cụm }]

export const CONFUSABLES = [
  ['Còn tùy', {
    1: 'Đứng ngay sau thứ quyết định: 返事次第, 天気次第.',
    2: 'Nói mỗi cái mỗi khác: 人による, 場合による.',
    146: 'Tả hiện trạng: mỗi người, mỗi nơi đang làm một kiểu.',
  }],
  ['Đưa ra hai mức', {
    5: 'Hai mức mong muốn: tốt nhất là A, cùng lắm thì B.',
    10: 'Hai mốc thời gian: sớm nhất và muộn nhất.',
  }],
  ['Tới mức này thì được', {
    8: 'Cho phép trong phạm vi nhỏ: chỉ… thì không sao.',
    15: 'Nhiêu đó thì còn chịu được, nhưng thực tế to hơn. Dùng để báo động.',
    18: 'Mức nhỏ còn bỏ qua được, đằng này đã vượt quá. Dùng để phàn nàn.',
    37: 'Tới bước này mình tự làm được, từ đó trở đi mới cần nhờ.',
    42: 'Lên tới mức lớn thì phải tính lại. Dùng để chặn trước.',
  }],
  ['Đằng nào thì cũng', {
    39: 'Tranh cãi gì thì rốt cuộc sự thật vẫn là vậy.',
    41: 'Kết quả nào thì việc này cũng cần, nên làm luôn.',
    50: 'Đã chắc chắn làm rồi thì làm cho đáng.',
  }],
  ['Hai kiểu つもり', {
    29: 'Giả định để lên kế hoạch: số người, kết quả, lịch.',
    38: 'Sau thể た: tưởng đã làm rồi mà thực ra chưa.',
    49: 'つもりで: làm với tinh thần đó, coi như là vậy.',
  }],
  ['Không phải A mà là B', {
    11: 'Đổi cái nhãn cho đúng hơn: không hẳn A, mà là B.',
    36: 'Rào trước để người nghe khỏi hiểu sai ý mình.',
  }],
  ['Mình biết, mình tưởng', {
    7: 'Theo lẽ thì phải vậy, mà thực tế lại khác.',
    32: 'Nói lại cách hiểu của mình để xin xác nhận.',
    38: 'Nhận sai: tưởng đã làm rồi mà thực ra chưa.',
  }],
  ['Chưa xong đâu', {
    21: 'Phải qua một bước đã rồi mới làm tiếp được.',
    26: 'Phần mình xong rồi, chỉ còn chờ người khác.',
    28: 'Phần đầu xong rồi, phần chính giờ mới bắt đầu.',
  }],
  ['Lỡ rồi thì', {
    25: 'Đã tới khúc này rồi: chỉ còn làm tới cùng, hoặc chỉ còn chờ.',
    30: 'Lỡ mất rồi, nên giờ phải chịu theo.',
    91: 'Tiếc: phải chi làm sớm hơn thì đã khác.',
  }],
  ['Làm thử', {
    6: 'Chưa làm thì chưa biết: lý do để thử.',
    24: 'Làm trước đã, rồi chỉnh dần.',
    44: 'Làm thật rồi mới thấy khác lúc nghĩ.',
  }],
  ['Đổi góc nhìn', {
    14: 'Báo trước là sắp nói điều trái với cái người nghe đang nghĩ.',
    20: 'Nhờ người khác nói mới nhận ra.',
    35: 'Đổi sang chỗ đứng của người khác mà nhìn.',
  }],
  ['Câu mở đầu', {
    17: 'Khen là chính, buộc lắm mới chỉ ra một điểm.',
    31: 'Rào là mình diễn đạt chưa rõ.',
    33: 'Báo trước là sắp rẽ sang chuyện khác.',
    34: 'Nói ngay là chuyện gì để người nghe bắt kịp.',
    40: 'Kéo mọi người về câu hỏi gốc.',
  }],
  ['Họ nhà 詰', {
    52: '詰まる: tự nó bị nghẽn lại.',
    69: '詰める: mình chủ động bàn nốt cho ra chi tiết.',
  }],
  ['Gom lại', {
    67: 'まとまる: tự nó gom lại, ra đầu ra đuôi.',
    88: 'まとめる: có người đứng ra gom.',
    102: 'Sắp thứ đang lộn xộn cho rõ, chưa chắc gom làm một.',
  }],
  ['Mãi không xong', {
    55: 'Mong hoài mà chưa tới.',
    66: 'Nhiều người bàn mà không đi tới đâu.',
    93: 'Làm hoài mà lúc nào cũng còn.',
    126: 'Một người cố cỡ nào cũng không được.',
  }],
  ['Bận và rối', {
    90: 'Việc nhiều quá, làm không xuể.',
    97: 'Chạy tới chạy lui, tất bật cả buổi.',
    110: 'Đồ đạc hay lời nói lộn xộn, không nói về người bận.',
  }],
  ['Nghe mà chưa thông', {
    111: 'Nghe xong rồi mà trong lòng vẫn vướng.',
    142: 'Chính ý tưởng còn lơ lửng, thiếu con số, thiếu ngày.',
    143: 'Cảm giác chưa vừa, sai sai, khó nói vì sao.',
    144: 'Chưa hình dung ra, chưa thấy liên quan tới mình.',
  }],
  ['Lệch nhau', {
    65: 'Hai thứ không chập vào nhau được: số, lịch, tính nết.',
    103: 'Đáng lẽ khớp mà bị trượt đi: cách hiểu, giờ giấc.',
    112: 'Khác hẳn, không cùng một loại.',
    146: 'Nhiều người, mỗi người một kiểu.',
  }],
  ['Làm không tới nơi', {
    134: 'Làm đại cho có, không để tâm.',
    145: 'Làm nửa chừng rồi để đó.',
  }],
  ['Vướng ở đâu', {
    98: 'Nói về kết quả: việc bị cản trở. Nghe trang trọng.',
    100: 'Thứ chắn đường, chắn tay chân mình.',
    105: 'Đúng một điểm nghẽn, vướng nhất.',
    130: 'Một người làm chậm cả nhóm.',
  }],
  ['Gác, dừng, hủy', {
    59: 'Tạm để đó, làm việc khác trước.',
    60: 'Đã lên kế hoạch rồi mà bị hủy.',
    75: 'Chưa trả lời, mang về bàn đã.',
    76: 'Mình quyết là lần này không làm.',
  }],
  ['Tìm điểm chung', {
    62: 'So cách hiểu, so lịch cho khớp nhau.',
    63: 'Chính là cái điểm mà hai bên cùng chịu được.',
    64: 'Hành động: mỗi bên nhường một chút.',
  }],
  ['Đi trước một bước', {
    71: 'Nói trước với từng người liên quan để lúc họp khỏi bị phản đối.',
    72: 'Hỏi dò xem một bên phản ứng ra sao.',
  }],
  ['Cho chắc', {
    46: 'Phòng chuyện xấu ít khi xảy ra.',
    77: 'Không chắc lắm nhưng cứ làm một lượt.',
    78: 'Làm cho chắc: xem lại lần nữa, hoặc mang theo phòng hờ.',
  }],
  ['Việc nằm ở tay ai', {
    81: 'Đẩy nguyên cục cho người khác.',
    82: 'Ôm hết một mình, không nhờ ai.',
    84: 'Nhận lại việc của người khác để làm tiếp.',
    87: 'Người ta lỡ sai, mình đứng sau đỡ.',
    106: 'Chỉ có một người nắm.',
  }],
  ['Hậu quả lan ra', {
    86: 'Chuyện này làm chuyện kia đổi theo.',
    96: 'Ý tốt mà kết quả ngược lại.',
    99: 'Để đó hoài nên dồn thành đống.',
  }],
  ['Hết cái này tới cái khác', {
    92: 'Từng cái riêng, nối đuôi nhau mà tới.',
    149: 'Một việc cứ thế tiến, cứ thế tăng, không dừng.',
  }],
  ['Trấn an', {
    45: 'Đáp lại lời xin lỗi: ai cũng có lúc vậy.',
    47: 'Hạ yêu cầu xuống: đâu cần tới mức đó.',
    94: 'Tin là rồi sẽ ổn.',
    127: 'Hứa là từ từ sẽ quen.',
  }],
  ['Nói cho gọn, cho dễ', {
    107: 'Chỉ đúng chỗ quan trọng nhất.',
    108: 'Đổi sang lời dễ hiểu, không nhất thiết ngắn hơn.',
    109: 'Tóm cả câu chuyện còn một câu.',
    141: 'Nói nét lớn, đại khái thôi.',
  }],
  ['Con số áng chừng', {
    135: 'Xin con số chính thức, có giấy tờ.',
    139: 'Con số ước tính, chưa chính thức.',
    141: 'Đại khái, dùng cho mọi thứ chứ không riêng tiền.',
  }],
  ['Có đáng không', {
    48: 'Làm cũng chẳng thiệt gì.',
    132: 'Gỡ lại đủ số đã bỏ ra.',
    133: 'Bỏ ra nhiều mà nhận về ít.',
  }],
  ['Né cho qua', {
    115: 'Nói lảng để khỏi phải nói rõ.',
    140: 'Nói quá lên cho to, cho hay.',
    147: 'Để lấp lửng, rốt cuộc không ai rõ.',
    148: 'Làm chuyện đó mà mặt tỉnh bơ.',
  }],
  ['Chần chừ', {
    79: 'Nói lấp lửng mà thật ra là không ưng.',
    80: 'Thích mà chưa quyết được.',
    129: 'Mãi không chịu bắt tay vào làm.',
  }],
  ['Giữ ý với nhau', {
    117: 'Bảo người ta đừng ngại.',
    119: 'Mình phải để ý người khác, hay thành mệt.',
    125: 'Tự hiểu ý người ta, khỏi đợi nói.',
  }],
  ['Linh hoạt', {
    122: 'Tình hình sao thì xử lý vậy, nói về hành động.',
    123: 'Có độ co giãn: giờ giấc, quy định, tính người.',
  }],
  ['Mọi thứ trôi chảy', {
    53: 'Bắt đầu thấy được lúc nào xong.',
    54: 'Đang chạy tốt, không vướng gì.',
    165: 'Kết quả ra đúng như ý.',
  }],
  ['Gỡ vấn đề', {
    101: 'Lôi hết ra thành danh sách.',
    102: 'Sắp lại cho rõ, cho gọn.',
    104: 'Thứ còn sót lại ngoài danh sách.',
  }],
  ['Đứng giữa hai bên', {
    85: 'Bị kẹt giữa hai bên, khổ sở.',
    89: 'Chủ động nối hai bên lại với nhau.',
  }],
  ['Kịp hay không', {
    51: 'Làm sớm hơn lịch.',
    56: 'Đã trễ, hoặc chắc chắn sẽ trễ.',
    57: 'Vừa kịp, sát nút.',
    58: 'Ngày đó sắp tới nơi rồi.',
  }],
  ['Khác lúc tưởng', {
    74: 'Mức đó thì ai cũng phải chịu thua.',
    150: 'So với điều mình nghĩ lúc đầu: nhiều hơn, ít hơn.',
  }],
  // ---- lời thoại trong truyện ----
  ['Ngại với người ta', {
    153: 'Bị quê ngay trước mặt người khác.',
    204: 'Thấy có lỗi với chính người đó.',
    220: 'Không cần ai nhìn: tự mình thấy mình tệ.',
  }],
  ['Êm chuyện', {
    152: 'Chuyện đã xảy ra rồi, giờ coi như không có.',
    165: 'Kết quả: mọi chuyện êm xuôi, ai cũng vui.',
    234: 'Cách làm: hai bên ngồi xuống nói chuyện với nhau.',
    243: 'Dừng ở đây, không làm tiếp nữa.',
  }],
  ['Ơn và nợ', {
    166: 'Ngại, vì người ta cực tại mình.',
    172: 'Nhận được ơn, nói là sẽ nhớ mãi.',
    201: 'Đền ơn bằng quà hay bằng việc làm.',
    205: 'Đáp lại món đã nhận, có qua có lại.',
    223: 'Thấy quý vì có người giúp.',
  }],
  ['Nóng và nguội', {
    173: 'Kéo mình về lại bình tĩnh.',
    209: 'Đang bực bội trong người.',
    275: 'Nói với người đang hoảng: từ từ đã.',
    303: 'Sợ không kịp nên cuống lên.',
  }],
  ['Có người bên mình', {
    208: 'Để ý tới mình, lo cho mình.',
    224: 'Lời hứa giúp đỡ, cả lúc chỉ cần người nghe.',
    231: 'Có mặt ngay bên cạnh.',
    250: 'Đứng về phe mình.',
  }],
  ['Buồn hoài chưa dứt', {
    207: 'Bị lời nói hay chuyện gì làm đau.',
    222: 'Chuyện cũ còn bám theo, ảnh hưởng tới bây giờ.',
    239: 'Nhớ hoài, muốn quên mà không được. Chuyện vui cũng dùng.',
    241: 'Vừa gặp chuyện không vui nên xìu hẳn xuống.',
  }],
  ['Trễ mất rồi', {
    169: 'Trễ quá rồi, giờ làm gì cũng vô ích.',
    178: 'Trách: giờ này mới nói, mới làm thì để làm gì.',
    233: 'Mất rồi, không về lại như cũ được.',
  }],
  ['Coi thường', {
    159: 'Không quan tâm, sao cũng được.',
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
    157: 'Tự chọn thì tự chịu, nói trước để khỏi trách.',
    168: 'Đẩy lỗi của mình qua cho người khác.',
    216: 'Đứng ra chịu hậu quả của việc mình làm.',
  }],
  ['Nghe có lọt không', {
    111: 'Nghe rồi mà trong lòng vẫn vướng.',
    164: 'Nghe giải thích xong thì thấy xuôi, chịu.',
  }],
  ['Hết cách', {
    179: 'Chuyện ngoài tầm tay, không có cách nào.',
    181: 'Thôi, không theo đuổi nữa.',
    221: 'Đã thử mọi cách, không ân hận.',
    232: 'Còn đúng một cách, nên phải làm cách đó.',
    248: 'Chấp nhận cho qua, không tiếc nữa.',
  }],
  ['Lời nói và việc làm', {
    160: 'Nói mà không làm.',
    247: 'Đã nói thì phải làm.',
  }],
  ['Giả bộ', {
    195: 'Bị hỏi tới thì giả bộ không biết.',
    249: 'Giả bộ gì cũng được: giận, ngủ, không biết.',
  }],
  ['Biết mà làm lơ', {
    156: 'Làm dở rồi để nguyên đó.',
    197: 'Thấy người ta, nghe gọi mà lơ đi.',
    215: 'Việc phải lo mà bỏ đó, không ngó tới.',
    269: 'Ngược lại: thương quá, bỏ mặc không đành.',
  }],
  ['Uổng quá', {
    230: 'Một việc, một buổi, một cảnh đẹp bị phá.',
    237: 'Đồ tốt, dịp tốt mà để phí.',
    253: 'Nhấn vào công sức hay dịp hiếm đã có.',
  }],
  ['Qua cơn khó', {
    200: 'Khuyên ráng chịu, sắp hết rồi.',
    214: 'Tự sức mình vượt lên trên cái khó.',
    219: 'Đã thoát được, thở phào. Cũng là lời cảm ơn.',
  }],
  ['Bỏ và làm lại', {
    212: 'Thề là không có lần sau.',
    218: 'Bắt đầu lại từ đầu, cả chuyện tình lẫn công việc.',
    225: 'Muốn bỏ mà bỏ không được.',
    240: 'Đổi hẳn, như thành người khác.',
  }],
  ['Trách móc', {
    155: 'Than phiền, càm ràm chuyện không vừa ý.',
    198: 'Nói người ta có lỗi, bắt họ chịu.',
  }],
  ['Xin lỗi', {
    68: 'Ngại vì hỏi đi hỏi lại.',
    182: 'Đưa ra một thứ để chuộc lỗi.',
  }],
  ['Quay lại chỗ cũ', {
    66: 'Bàn hoài mà không tiến.',
    196: 'Chuyện không hay lại xảy ra y như lần trước.',
  }],
  ['Nghĩ như là', {
    49: 'Tinh thần của mình lúc làm: coi như tập, coi như đi chơi.',
    187: 'Lời nhờ, lời rủ: cứ nghĩ là vậy cho dễ nhận.',
  }],
  ['Lòng thật', {
    118: 'Danh từ: điều giấu trong lòng.',
    194: 'Mở đầu câu để nói ra điều thật.',
    227: 'Sống theo điều lòng mình muốn.',
  }],
  ['Hai kiểu ない', {
    188: 'わけない: không đời nào có chuyện đó.',
    242: 'ことない: không cần phải làm vậy.',
  }],
  ['Xin tha', {
    182: 'Đưa ra một thứ để chuộc lỗi.',
    270: 'Xin người bắt được lỗi cố ý làm ngơ.',
    292: 'Xin đừng bắt mình chịu nữa.',
  }],
  ['Rốt cuộc', {
    39: 'Than tới than lui mà cuối cùng vẫn làm.',
    344: 'Qua nhiều bước rồi, kết quả là vậy.',
  }],
  ['Lỡ', {
    293: 'Không để ý nên quên, nên sai.',
    332: 'Biết mà không kìm được.',
  }],
  ['Nghe na ná nhau', {
    332: 'つい: lỡ theo đà, không kìm lại.',
    339: 'ついでに: sẵn đang làm thì làm luôn.',
  }],
  ['Chưa chắc đúng', {
    306: 'Đứng cuối câu: không phải lúc nào cũng vậy.',
    316: 'Đứng giữa câu: lý do đó chưa đủ.',
  }],
  ['Cùng chữ 限', {
    306: '限らない: không bó vào một kiểu.',
    307: '限って: đúng ngay lúc không mong.',
  }],
  ['Lên tiếng', {
    258: 'Chen vào chuyện không phải của mình.',
    265: 'Báo trước một câu ngắn.',
    309: 'Gọi người ta, rủ người ta.',
    348: 'Nói giùm cho người khác.',
  }],
  ['Hết sức', {
    221: 'Đã thử mọi cách rồi, không ân hận.',
    322: 'Đang dốc hết sức mình có.',
    343: 'Sức đã cạn, không chịu thêm được.',
  }],
  ['Tại và nhờ', {
    168: 'Đẩy lỗi của mình qua cho người khác.',
    291: 'Kết quả tốt, cảm ơn người ta.',
    327: 'Không có thật, tại mình tưởng.',
  }],
  ['Tự mình làm', {
    262: 'Không hỏi ai: nghe như trách.',
    285: 'Không đợi ai nhắc: nghe như khen.',
  }],
  ['Khác với mình nghĩ', {
    150: 'So mức độ: hơn hẳn mình tưởng.',
    287: 'Vừa nghĩ vậy thì lại ra chuyện khác.',
    320: 'Hơi bất ngờ, đứng trước lời khen hay chê.',
  }],
  ['Lúc nào', {
    268: 'Ngay bây giờ, trước khi hết dịp.',
    274: 'Đã xong từ lâu.',
    282: 'Chưa biết ngày, mà rồi sẽ tới.',
  }],
  ['Ý của mình', {
    267: 'Có ý tốt mà kết quả lại dở.',
    298: 'Bị hiểu sai ý.',
  }],
  ['Cái nào ra cái đó', {
    283: 'Tách hai chuyện ra, không để lẫn.',
    319: 'Nhìn riêng chuyện đó thì cũng có cái hay.',
  }],
  ['Càng lúc càng', {
    154: 'Nói về kiểu người: ai càng như vậy thì càng…',
    328: 'Nói về hai thứ: cái này tăng thì cái kia tăng theo.',
  }],
  ['Làm cho to ra', {
    140: 'Kể chuyện cho hay hơn sự thật.',
    286: 'Làm cho chuyện nhỏ thành vụ lớn.',
    326: 'Phản ứng hay lời nói quá mức cần.',
  }],
  ['Đôi tay', {
    90: 'Việc nhiều quá, lo không xuể.',
    333: 'Bớt sức, không làm kỹ.',
    340: 'Đang bận tay, ngay lúc này không được.',
  }],
  ['Đủ rồi', {
    244: 'Từng đó là đủ dùng.',
    314: 'Không muốn nói tiếp nữa, dễ nghe như giận.',
  }],
  ['Nhớ ra', {
    20: 'Nghe người ta nói mới để ý thấy.',
    345: 'Tự nhiên nhớ ra, đổi sang chuyện khác.',
  }],
  ['Khó nói', {
    31: 'Có ý mà chưa tìm được lời.',
    276: 'Chưa biết kết quả nên không dám nói chắc.',
    280: 'Biết rõ mà ngại nói ra.',
  }],
  ['Đúng lúc, tình cờ', {
    264: 'Mừng vì vừa khớp lúc mình cần.',
    341: 'Không hẹn mà gặp, không có ý gì.',
  }],
  ['Giao và nhận', {
    81: 'Đẩy hết việc cho người khác, không ngó tới.',
    271: 'Nhận việc về mình: để tôi lo.',
  }],
  ['Nói thật', {
    118: 'Điều giấu trong lòng.',
    346: 'Làm thiệt, không đùa.',
    347: 'Mở đầu một câu nói thẳng.',
  }],
  ['Không khí căng', {
    263: 'Hai bên đang cãi, đang giằng nhau.',
    296: 'Không cãi, mà ngượng, không biết nói gì.',
  }],
  ['Nhìn mặt là biết', {
    299: 'Mặt xanh xao vì mệt, vì bệnh, vì lo.',
    312: 'Nghĩ gì là mặt hiện ra cái đó.',
  }],
  ['Nhầm', {
    254: 'Hiểu sai, nhớ sai.',
    327: 'Tưởng có mà không có gì.',
  }],
  ['Không được hết thì…', {
    278: 'Xin một mức tối thiểu.',
    323: 'So hai cái dở, chọn cái đỡ hơn.',
  }],
  ['Chủ quan', {
    210: 'Coi người ta là yếu, là dễ.',
    300: 'Tưởng xong rồi nên hết để ý.',
  }],
  ['Họ nhà 気', {
    208: 'Để ý lo cho người ta.',
    324: 'Hai người hợp tính nhau.',
    334: 'Một chuyện cứ vướng trong đầu.',
  }],
  ['さすが và さすがに', {
    74: 'さすがに: tới mức này thì hết chịu.',
    317: 'さすが: khen, đúng là giỏi.',
  }],
].map(([title, d]) => ({ title, ids: Object.keys(d).map(Number), diff: d }));
