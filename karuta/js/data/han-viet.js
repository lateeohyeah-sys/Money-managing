// Hán Việt của từng thẻ và của các từ trong câu mẫu. Âm của mỗi chữ nằm ở chu-han.js, app tự ghép lại.

/** Từ đọc khác cách ghép từng chữ (長 là trưởng, 断 là đoán, 当 là đáng, 分 là phận). */
export const OWN = {
  部長: 'bộ trưởng',
  社長: 'xã trưởng',
  判断: 'phán đoán',
  適当: 'thích đáng',
  部分: 'bộ phận',
};

/**
 * Từ Hán trong các câu: từ | so với tiếng Việt | nghĩa | ghi chú.
 *   =  âm Hán Việt là từ quen, cùng nghĩa: hiểu thẳng được
 *   ~  gần nghĩa, ghi chú là từ Việt gần nhất
 *   !  lệch nghĩa, ghi chú nói lệch ở đâu
 *   (trống) tiếng Việt không dùng từ này
 */
export const WORDS = `
次第||thứ tự; tùy theo|
予算|~|ngân sách|dự toán
先方||phía bên kia, đối tác|
返事||trả lời|
問題|=|vấn đề|
一点||một điểm|
反対|=|phản đối|
最悪|!|tệ nhất, cùng lắm|Nghe "tối ác" dễ tưởng là rất độc ác. 悪 ở đây là xấu, tệ, không phải ác.
大丈夫|!|không sao, ổn|"Đại trượng phu" là người đàn ông chí lớn. Người Nhật giữ lại mỗi ý vững vàng: không sao đâu.
対面|!|gặp mặt trực tiếp|"Đối diện" trong tiếng Việt là nằm trước mặt nhau. 対面 là gặp tận mặt, không qua mạng.
直接|=|trực tiếp|
効果|=|hiệu quả|
記憶|=|ký ức, trí nhớ|
社内||trong công ty|
十分|!|đủ|"Thập phân" trong tiếng Việt là số thập phân. 十分 là đủ mười phần, tức là đủ rồi.
仕事||công việc|
来週||tuần tới|
全体|=|toàn thể, cả khối|
木曜||thứ Năm|
金曜||thứ Sáu|
現場|!|nơi làm việc thật|"Hiện trường" trong tiếng Việt hay đi với tai nạn, vụ án. 現場 là chỗ người ta trực tiếp làm: xưởng, công trường, cửa hàng.
我慢|!|chịu đựng, ráng nhịn|"Ngã mạn" trong tiếng Việt là kiêu ngạo (chữ nhà Phật). Tiếng Nhật đã đổi hẳn sang nghĩa nhịn.
値段||giá|
納期||hạn giao hàng|
事実|=|sự thật|
確認|=|xác nhận|
苦情|!|lời phàn nàn|Nghe "khổ tình" dễ tưởng là chuyện tình buồn. 苦情 là lời khách phàn nàn.
部署||phòng ban|
経験|=|kinh nghiệm|
半年||nửa năm|
最初||lúc đầu, đầu tiên|
時間|=|thời gian|
遅刻||đi trễ|
新人||người mới vào|
部長|!|trưởng phòng|Đừng thấy "bộ trưởng" mà tưởng ở chính phủ. 部 là phòng ban, 部長 là trưởng phòng.
全部|=|toàn bộ|
不安|=|bất an, lo|
自分||chính mình|
順番||thứ tự, lượt|
契約|~|hợp đồng|khế ước
作業||việc làm tay, thao tác|
下手|!|vụng, dở|"Hạ thủ" trong tiếng Việt là ra tay giết. 下手 là tay nghề thấp: làm dở.
延期||dời ngày lại|
外注||thuê ngoài|
様子||dáng vẻ, tình hình|
調整|=|điều chỉnh|
一旦||tạm thời, trước mắt|
最後|~|cuối cùng|tối hậu, như "tối hậu thư"
以上||từ đó trở lên; hết|
承認|!|duyệt, phê duyệt|"Thừa nhận" trong tiếng Việt là nhận là có, nhận lỗi. 承認 là cấp trên đồng ý cho làm.
逆算||tính ngược|
当日||đúng ngày hôm đó|
発注||đặt hàng|
予定|=|dự định, lịch|
本番||lúc làm thật|
前提|=|tiền đề|
用意|!|chuẩn bị sẵn|"Dụng ý" trong tiếng Việt là có ý ngầm. 用意 chỉ là chuẩn bị sẵn đồ.
準備|=|chuẩn bị|
目的|=|mục đích|
言葉||lời nói, từ ngữ|
認識|=|nhận thức, cách hiểu|
要点|!|ý chính|"Yếu điểm" không phải điểm yếu. 要 là chính, nên 要点 là ý chính. Điểm yếu là 弱点 (nhược điểm).
面倒||phiền, mất công|
変更||thay đổi|
一番||nhất, số một|
理由|=|lý do|
一度||một lần|
結局|~|rốt cuộc|kết cục
文句|!|lời phàn nàn|"Văn cú" là câu văn. Ở Nhật, 文句 giờ hay dùng nhất với nghĩa phàn nàn: 文句を言う.
本当||thật|
必要|!|cần thiết|"Tất yếu" trong tiếng Việt là chắc chắn sẽ xảy ra. 必要 là cần, phải có.
資料|~|tài liệu|tư liệu
有料||mất phí|
簡単|=|đơn giản, dễ|
緊張|!|căng thẳng, hồi hộp|"Khẩn trương" trong tiếng Việt là nhanh lên. 緊張 là hồi hộp, run trước giờ nói.
連絡|=|liên lạc|
電話|=|điện thoại|
練習|=|luyện tập|
気楽||thoải mái, nhẹ đầu|
半分||một nửa|
参加|=|tham gia|
工場|!|nhà máy, xưởng|"Công trường" trong tiếng Việt là chỗ xây nhà. 工場 là nhà máy. Chỗ xây nhà là 工事現場.
担当|~|phụ trách|đảm đương
目処||chỗ nhắm tới, triển vọng|
大変|!|vất vả; rất|Nghe "đại biến" dễ tưởng là biến cố lớn. 大変 là mệt, vất vả, hoặc "rất".
売上||doanh thu|
毎日||mỗi ngày|
状態|=|trạng thái|
企画||bản kế hoạch, ý tưởng|
日程||lịch theo ngày|
方向性||hướng đi chung|
詳細||chi tiết|
条件|=|điều kiện|
対応||xử lý, đáp lại|
打診||hỏi dò trước|
正式|=|chính thức|
数字||con số|
判断|=|phán đoán, quyết|
検討|!|cân nhắc, xem xét|"Kiểm thảo" trong tiếng Việt là tự kể lỗi của mình. 検討 là cân nhắc xem có làm không.
今回||lần này|
絶対|=|tuyệt đối|
商品|~|hàng hoá|thương phẩm
相談||bàn, hỏi ý kiến|
上司||cấp trên|
正直|!|thật lòng; nói thật thì|"Chính trực" trong tiếng Việt là ngay thẳng, một lời khen lớn. 正直 nhẹ hơn: thật lòng. Đứng đầu câu là "nói thật thì".
今週||tuần này|
原因|=|nguyên nhân|
支障||trở ngại|
課題||việc còn phải giải quyết|
説明|~|giải thích|thuyết minh
適当|!|qua loa; vừa đủ|"Thích đáng" trong tiếng Việt là xứng đáng, nghiêm túc. 適当に答える lại là trả lời đại cho xong.
意見|=|ý kiến|
職場||nơi làm việc|
臨機応変|~|tùy lúc mà đổi|tùy cơ ứng biến
融通||sự linh động|
大事|!|quan trọng|"Đại sự" trong tiếng Việt là việc lớn. 大事な là quan trọng, việc nhỏ cũng dùng được.
弁当||cơm hộp|
追加||thêm vào|
計算|!|tính toán|"Kế toán" trong tiếng Việt là một nghề. 計算 là tính. Nghề kế toán tiếng Nhật là 経理, 会計.
金額|~|số tiền|kim ngạch
合計||tổng cộng|
費用||chi phí|
会場代||tiền thuê hội trường|
手当||tiền trợ cấp|
概算|~|con số ước chừng|khái toán
指示|~|lời dặn, lời hướng dẫn|chỉ thị
責任|=|trách nhiệm|
来月||tháng tới|
約束||lời hứa, cuộc hẹn|
昨日||hôm qua|
今日||hôm nay|
怪我人||người bị thương|
間違||sai, nhầm|
仲間||đồng đội, bạn cùng nhóm|
八年前||tám năm trước|
意味|=|ý nghĩa|
実力|=|thực lực|
偽善者||kẻ đạo đức giả|
心配||lo lắng|
一生||cả đời|
何度||mấy lần|
人生|=|đời người|
世界|=|thế giới|
神様||thần, ông trời|
彼女||cô ấy; bạn gái|
兄貴||anh, đại ca|
一杯||một ly|
年寄||người già|
大怪我||bị thương nặng|
二日||hai ngày; mồng hai|
二人||hai người|
事情|!|hoàn cảnh, lý do riêng|"Sự tình" trong tiếng Việt là đầu đuôi câu chuyện. 事情 thường là hoàn cảnh riêng của một người.
安心|=|an tâm, yên tâm|
60万||sáu trăm ngàn|
二度||hai lần|
気持||cảm xúc, tấm lòng|
結婚|=|kết hôn|
一件||một vụ, chuyện đó|
親友|~|bạn thân|thân hữu
友達||bạn bè|
今度||lần này; lần tới|
結果|=|kết quả|
関係|=|quan hệ|
今夜||đêm nay|
味方||phe mình, người đứng về phía mình|
相手||người đối diện, đối thủ|
後悔||hối hận|
生活|~|cuộc sống|sinh hoạt
責任感||tinh thần trách nhiệm|
方法|=|cách làm, phương pháp|
犠牲|=|hy sinh|
解決|=|giải quyết|
無理|!|quá sức, không được; ép|"Vô lý" trong tiếng Việt là trái lẽ thường. 無理 là quá sức, không làm nổi; 無理に là ép cho bằng được.
天気||thời tiết|
場合|=|trường hợp|
影響|=|ảnh hưởng|
場所||chỗ, địa điểm|
毎回||lần nào cũng|
会議|~|cuộc họp|hội nghị
全然||hoàn toàn (không)|
中止||hủy, không làm nữa|
妥協|=|nhường nhau, thỏa hiệp|
根拠|=|căn cứ|
一応||tạm, cho chắc|
微妙|!|lưng chừng, không ưng lắm|Tiếng Việt "vi diệu" là khen. Ngoài đời 微妙 thường là chê khéo hoặc chưa chắc. 微妙な違い là khác biệt rất nhỏ, khó thấy.
順調||suôn sẻ|
整理|~|sắp cho gọn|chỉnh lý
名前||cái tên|
遠慮|!|giữ kẽ, ngại|"Viễn lự" là lo xa. Người Nhật dùng 遠慮 cho chuyện giữ kẽ, ngại phiền người khác.
本音||lòng thật|
雰囲気||không khí xung quanh|
邪魔|!|vướng, cản đường|"Tà ma" trong tiếng Việt là ma quỷ. 邪魔 chỉ là thứ vướng víu, cản đường.
中身||thứ bên trong|
中途半端||nửa vời|
曖昧|!|không rõ ràng|"Ái muội, ám muội" trong tiếng Việt là mờ ám, đáng ngờ. 曖昧 chỉ là không rõ.
失礼|~|bất lịch sự|thất lễ
自己|!|chính mình|"Tự kỷ" trong tiếng Việt là chứng tự kỷ. 自己 chỉ là chính mình.
迷惑|!|phiền phức cho người khác|"Mê hoặc" trong tiếng Việt là làm cho say mê. 迷惑 là chuyện làm phiền người ta.
体調||tình hình sức khoẻ|
冷静||bình tĩnh|
無視||lơ đi|
天才|=|thiên tài|
景色|=|cảnh sắc, cảnh đẹp|
最近||dạo này|
電車||tàu điện|
終電||chuyến tàu cuối trong ngày|
会話|=|hội thoại, nói chuyện|
電気|~|điện; đèn điện|điện khí
苦手||không giỏi, không hợp|
勉強|!|học, học bài|"Miễn cưỡng" trong tiếng Việt là làm mà trong bụng không muốn. 勉強 chỉ là học.
最高|~|tuyệt nhất|tối cao
先輩||đàn anh, người vào trước|
大勢||đông người|
調子||đà, nhịp; tình trạng|
気分||tâm trạng|
食欲||sự thèm ăn|
説教|~|lên lớp, dạy đời|thuyết giáo
父親|=|cha|
三日三晩||ba ngày ba đêm|
手紙||lá thư|
予感|=|linh cảm|
勝手||theo ý riêng của mình|
一言||một lời|
世話||sự chăm lo, giúp đỡ|
一晩中||suốt đêm|
勝負|~|trận hơn thua|thắng bại
手加減|~|sự nương tay|gia giảm
親戚|=|bà con|
病気||bệnh|
内緒||chuyện giữ kín|
勘弁||tha cho, bỏ qua cho|
寝不足||sự thiếu ngủ|
結婚式||đám cưới|
顔色|!|sắc mặt|"Nhan sắc" trong tiếng Việt là vẻ đẹp. 顔色 là màu da mặt, nhìn vào biết người ta khỏe hay mệt, vui hay lo.
油断||sự lơ là|
試合||trận đấu|
何日||mấy ngày|
有名|~|nổi tiếng|hữu danh
法律|=|pháp luật|
無罪|=|vô tội|
意外||không ngờ tới|
弁護士|~|luật sư|biện hộ
精一杯||hết sức mình|
一日中||suốt ngày|
一人||một mình; một người|
横断歩道||vạch qua đường|
貴重|!|hiếm và đáng giá|"Quý trọng" trong tiếng Việt là coi trọng một người. 貴重 tả thứ hiếm, đáng giá: thời giờ, ý kiến, dịp tốt.
大切||quan trọng, quý|
明日||ngày mai|
限界|~|mức cuối cùng|giới hạn
本気||thật lòng, làm thiệt|
冗談||lời nói đùa|
機会|=|cơ hội, dịp|
曜日||thứ trong tuần|
恋愛|~|chuyện yêu đương|luyến ái
単語||từ vựng|
旅行|~|du lịch|lữ hành
料理||món ăn; nấu ăn|
財布||cái ví|
段階|~|chặng, bước|giai đoạn
報告|=|báo cáo|
性格|=|tính cách|
元気|!|khỏe, tươi tỉnh|"Nguyên khí" trong tiếng Việt là sức sống gốc, nghe rất trang trọng. 元気 là lời hằng ngày: khỏe, vui, có sức.
本人||chính người đó|
無事|=|bình an, êm xuôi|
地図|=|bản đồ|
今月||tháng này|
風邪||bệnh cảm|
部屋||căn phòng|
残業||làm thêm giờ|
土曜||thứ Bảy|
一緒||cùng nhau|
先生|!|thầy cô; bác sĩ|"Tiên sinh" trong tiếng Việt là cách gọi kính trọng kiểu xưa. 先生 là thầy cô, và cũng để gọi bác sĩ, luật sư.
誕生日|~|ngày sinh|sinh nhật
今年||năm nay|
`;

/**
 * Gỡ mặt thẻ: số thẻ → [các mảnh, câu ghép lại, câu phụ].
 * Mảnh: [chữ, nghĩa đen, chữ Hán gốc nếu thẻ viết bằng kana, từ Việt quen hợp với nghĩa này]. Ô cuối bỏ thì lấy từ quen
 * của chữ, để trống ('') thì âm Hán Việt ở đây không giúp gì nên không hiện, '=' thì chỉ hiện âm.
 * Câu ghép lại chỉ nói nghĩa đen, vì nghĩa dùng đã nằm ngay trên. Thẻ một mảnh đã nói đủ thì bỏ.
 */
export const PARTS = {
  1: [[['{次第|しだい}', 'thứ tự trước sau, tức là tùy theo', '', '=']]],
  2: [[['に', 'theo'], ['よります', 'dựa vào']], 'Dựa vào từng cái mà ra khác nhau.'],
  3: [[['なく', 'không'], ['はない', 'thì không phải']], 'Hai lần *không* thành ra có, mà nói cho nhẹ.'],
  4: [[['という', 'gọi là'], ['ほど', 'mức', '程'], ['じゃない', 'không phải']], 'Không phải tới mức gọi như vậy.'],
  5: [[['できれば', 'nếu làm được'], ['{最悪|さいあく}', 'tệ nhất', '', ''], ['でも', 'thì cũng được']], 'Làm được thì A, tệ nhất thì B cũng được.'],
  6: [[['やって', 'làm'], ['みないと', 'không thử thì'], ['わからない', 'không biết']], 'Không làm thử thì không biết.'],
  7: [[['はず', 'theo lẽ phải là vậy'], ['なんですけど', 'nhưng mà']], 'Theo lẽ thì phải vậy, nhưng mà…'],
  8: [[['{分|ぶん}', 'phần'], ['には', 'thì']], 'Nếu chỉ trong phần đó thì…'],
  9: [[['{兼|か}ね', 'lo hai bên một lúc'], ['{合|あ}い', 'cho khớp nhau']], 'Còn phải lo cho hai bên khớp nhau.'],
  10: [[['{早|はや}くて', 'sớm thì'], ['{遅|おそ}くても', 'trễ thì cũng']], 'Sớm thì A, trễ thì cũng B.'],
  11: [[['って', 'lời vừa nói'], ['いう', 'gọi là'], ['か', 'hay sao']], 'Gọi như vậy, hay là gọi sao cho đúng.'],
  12: [[['のは', 'chuyện đó thì'], ['わかる', 'hiểu', '分', 'phân biệt'], ['んですけど', 'nhưng mà']], 'Chuyện đó thì mình hiểu, nhưng mà…', 'わかる có gốc là 分, tách ra. Tách ra thấy rõ, tức là hiểu.'],
  13: [[['いい', 'tốt, ổn'], ['んですけど', 'nhưng mà'], ['{問題|もんだい}は', 'còn vấn đề thì']], 'Cái này thì ổn, nhưng còn vấn đề là…'],
  14: [[['{逆|ぎゃく}に', 'theo chiều ngược lại']]],
  15: [[['だけ', 'chỉ'], ['なら', 'nếu'], ['いい', 'được, ổn'], ['んですけど', 'nhưng mà']], 'Nếu chỉ vậy thì được, nhưng mà…'],
  16: [[['って{言|い}って', 'nói là vậy'], ['も', 'thì cũng']], 'Có nói là vậy thì cũng chỉ…'],
  17: [[['{強|し}いて', 'ép'], ['{言|い}えば', 'nếu nói']], 'Nếu ép mình nói.'],
  18: [[['なら', 'nếu'], ['まだ', 'còn'], ['しも', 'nhấn mạnh chữ "còn"']], 'Nếu chỉ vậy thì còn đỡ.'],
  19: [[['かと', 'là vậy'], ['いって', 'dù nói']], 'Dù có nói vậy đi nữa…'],
  20: [[['{言|い}われて', 'được người ta nói'], ['みれば', 'thử nhìn lại thì']], 'Được người ta nói cho, thử nhìn lại thì…'],
  21: [[['てから', 'sau khi'], ['じゃないと', 'nếu không phải']], 'Chưa xong việc đó thì chưa được.'],
  22: [[['このままだと', 'cứ để vầy thì'], ['{下手|へた}', 'tay kém, vụng'], ['したら', 'nếu làm']], 'Cứ để vầy, lỡ làm dở thì…'],
  23: [[['くらい', 'mức đó'], ['なら', 'nếu đã'], ['いっそ', 'thà làm hẳn']], 'Nếu đã tới mức đó thì thà làm hẳn.'],
  24: [[['とりあえず', 'cứ làm cái trước mắt'], ['{様子|ようす}を', 'tình hình', '', 'hình dạng'], ['{見|み}ながら', 'vừa nhìn']], 'Làm cái trước mắt, vừa làm vừa nhìn tình hình.'],
  25: [[['ここまで', 'tới tận đây'], ['{来|き}たら', 'đã tới thì']], 'Đã đi tới tận đây thì…'],
  26: [[['あとは', 'còn lại thì', '後', ''], ['{待|ま}ち', 'chờ']], 'Phần còn lại chỉ là chờ.'],
  27: [[['から', 'từ'], ['{逆算|ぎゃくさん}', 'tính ngược']], 'Lấy ngày cuối rồi đếm lùi về hôm nay.'],
  28: [[['まだ', 'vẫn còn'], ['これから', 'từ giờ trở đi']], 'Vẫn còn, từ giờ trở đi mới tới.'],
  29: [[['{前提|ぜんてい}', 'điều đặt ra trước'], ['で', 'với']], 'Đặt điều đó ra trước, coi như chắc.'],
  30: [[['ちゃった', 'てしまった nói gọn: lỡ mất rồi'], ['ので', 'nên']], 'Lỡ mất rồi, nên…'],
  31: [[['うまく', 'cho khéo'], ['{言|い}えない', 'không nói được']], 'Không nói được cho khéo, nhưng…'],
  32: [[['って', 'rằng'], ['こと', 'chuyện'], ['で', 'với'], ['いいですか', 'được không']], 'Hiểu là chuyện như vậy, được không?'],
  33: [[['{関係|かんけい}ない', 'không dính dáng', '', 'quan hệ'], ['{話|はなし}', 'chuyện'], ['なんですけど', 'nhưng mà']], 'Chuyện không dính dáng gì, nhưng mà…'],
  34: [[['{件|けん}', 'vụ việc'], ['なんですけど', 'nhưng mà, để rào trước']], 'Là chuyện của vụ đó…'],
  35: [[['から', 'từ phía'], ['したら', 'mà nhìn thì']], 'Đứng từ phía người đó mà nhìn.'],
  36: [[['わけ', 'chuyện như vậy'], ['じゃない', 'không phải'], ['んですけど', 'nhưng mà']], 'Không phải chuyện như vậy đâu, nhưng mà…'],
  37: [[['までは', 'tới chỗ đó thì'], ['できるんですけど', 'làm được, nhưng']], 'Tới chỗ đó thì làm được, nhưng…'],
  38: [[['た', 'đã'], ['つもり', 'tính trong đầu']], 'Trong đầu tính là làm rồi, nhưng…'],
  39: [[['なんだかんだ', 'cái này cái kia'], ['{言|い}って', 'nói']], 'Nói cái này cái kia một hồi.'],
  40: [[['そもそも', 'ngay từ gốc, từ đầu']]],
  41: [[['どっち', 'bên nào'], ['みち', 'đường', '{道|みち}', '']], 'Đi đường nào thì cũng vậy.'],
  42: [[['と', 'như vậy'], ['なると', 'khi đã thành ra']], 'Khi đã thành ra tới cỡ đó thì…'],
  43: [[['その', 'cái đó'], ['{分|ぶん}', 'phần']], 'Mất phần này, được phần kia.'],
  44: [[['いざ', 'nào, tới lúc rồi'], ['てみると', 'thử làm thì']], 'Tới lúc rồi, làm thử mới thấy…'],
  45: [[['お{互|たが}い', 'hai bên với nhau'], ['{様|さま}', 'tình trạng', '', '']], 'Hai bên đều ở cùng một tình trạng.'],
  46: [[['{万|まん}が{一|いち}', 'một phần mười nghìn', '', '='], ['ときのために', 'dành cho lúc đó']], 'Để dành cho cái lúc mười nghìn lần mới có một.', 'Tiếng Việt cũng có chữ *vạn nhất*.'],
  47: [[['そこまで', 'tới mức đó'], ['なくて', 'không cần'], ['{大丈夫|だいじょうぶ}', 'không sao']], 'Không cần tới mức đó cũng không sao.'],
  48: [[['{損|そん}は', 'cái thiệt'], ['ない', 'không có']], 'Làm vậy không có gì thiệt.'],
  49: [[['つもり', 'ý tính trong đầu'], ['で', 'với']], 'Với cái ý đó trong đầu.'],
  50: [[['どうせ', 'đằng nào cũng vậy'], ['なら', 'nếu đã']], 'Đằng nào cũng phải làm, vậy thì…'],
  51: [[['{前|まえ}', 'phía trước'], ['{倒|だお}し', 'xô cho đổ']], 'Xô cả hàng việc đổ về phía trước.'],
  52: [[['{詰|つ}まる', 'bị nhét đầy, không thông']]],
  53: [[['{目処|めど}が', 'cái đích mắt nhắm tới'], ['{立|た}つ', 'dựng lên']], 'Cái đích đã dựng lên trước mắt.'],
  54: [[['{順調|じゅんちょう}', 'xuôi theo nhịp']]],
  55: [[['なかなか', 'mãi, chẳng dễ gì'], ['ない', 'không']], 'Mãi mà không được.'],
  56: [[['{間|ま}に', 'khoảng thời gian'], ['{合|あ}わない', 'không khớp']], 'Không khớp được vào khoảng giờ đó.'],
  57: [[['ギリギリ', '(tiếng tả) sát tới mép, hết mức']]],
  58: [[['いよいよ', 'càng lúc càng gần, sắp tới']]],
  59: [[['{後|あと}', 'phía sau'], ['{回|まわ}し', 'xoay, chuyển']], 'Xoay ra phía sau.'],
  60: [[['{中止|ちゅうし}に', 'dừng giữa chừng'], ['なる', 'thành ra']], 'Thành ra dừng giữa chừng.'],
  61: [[['たたき', 'gõ, đập'], ['{台|だい}', 'cái bệ']], 'Cái bệ để mọi người gõ lên.'],
  62: [[['すり', 'cọ, mài', '擦'], ['{合|あ}わせる', 'làm cho khớp']], 'Cọ hai mặt cho vừa nhau.'],
  63: [[['{落|お}とし', 'thả xuống', '', ''], ['どころ', 'chỗ']], 'Chỗ để thả xuống.'],
  64: [[['{妥協|だきょう}', 'thỏa hiệp', '', 'thỏa hiệp'], ['する', 'làm']], 'Hai bên thỏa hiệp.'],
  65: [[['{合|あ}わない', 'không chập vào nhau']]],
  66: [[['{話|はなし}が', 'câu chuyện'], ['{進|すす}まない', 'không tiến']], 'Câu chuyện không tiến lên.'],
  67: [[['まとまる', 'gom lại thành một khối']]],
  68: [[['{何度|なんど}も', 'bao nhiêu lần'], ['すみません', 'xin lỗi']], 'Xin lỗi vì tới bao nhiêu lần.'],
  69: [[['{詰|つ}める', 'nhét cho kín']]],
  70: [[['はっきり', '(từ tả) rõ nét'], ['させる', 'làm cho']], 'Làm cho rõ nét.'],
  71: [[['{根|ね}', 'rễ cây'], ['{回|まわ}し', 'làm vòng quanh']], 'Đào vòng quanh bộ rễ cho cây quen dần.'],
  72: [[['{打|だ}', 'gõ'], ['{診|しん}', 'khám']], 'Gõ nhẹ để khám.'],
  73: [[['{根拠|こんきょ}', 'cái gốc để dựa vào', '', 'căn cứ']]],
  74: [[['さすがに', 'giỏi mấy, quen mấy thì cũng…']]],
  75: [[['{持|も}ち', 'cầm'], ['{帰|かえ}る', 'về']], 'Cầm về.'],
  76: [[['やめて', 'dừng, thôi'], ['おく', 'để vậy']], 'Thôi, để vậy.'],
  77: [[['{一応|いちおう}', 'một lượt cho có', '', '']]],
  78: [[['{念|ねん}の', 'điều canh cánh trong lòng', '', ''], ['ため', 'vì']], 'Vì điều còn canh cánh trong lòng.'],
  79: [[['{微妙|びみょう}', 'khó nói rõ là hay hay dở', '', 'vi diệu']]],
  80: [[['{迷|まよ}う', 'lạc, không biết ngả nào']]],
  81: [[['{丸|まる}', 'nguyên cục'], ['{投|な}げ', 'ném']], 'Ném nguyên cục.'],
  82: [[['{抱|かか}え', 'ôm'], ['{込|こ}む', 'dồn vào trong']], 'Ôm hết vào người.'],
  83: [[['どう', 'thế nào'], ['なってますか', 'đang thành ra']], 'Đang thành ra thế nào?'],
  84: [[['{引|ひ}き', 'kéo về'], ['{継|つ}ぐ', 'nối tiếp']], 'Kéo về phía mình rồi nối tiếp.'],
  85: [[['{間|あいだ}に', 'vào khoảng giữa', '', ''], ['{挟|はさ}まれる', 'bị kẹp']], 'Bị kẹp vào khoảng giữa.'],
  86: [[['{影響|えいきょう}が', 'ảnh hưởng', '', '='], ['{出|で}る', 'ló ra']], 'Ảnh hưởng ló ra ngoài.'],
  87: [[['フォロー', 'follow: đi theo sau'], ['する', 'làm']], 'Đi theo sau mà đỡ.'],
  88: [[['まとめる', 'gom cho thành một khối']]],
  89: [[['つなぐ', 'nối liền lại']]],
  90: [[['{手|て}が', 'tay'], ['{回|まわ}らない', 'không xoay tới', '', '']], 'Tay xoay không tới.'],
  91: [[['もっと', 'hơn nữa'], ['{早|はや}く', 'sớm'], ['ばよかった', 'nếu đã… thì hay rồi']], 'Nếu đã làm sớm hơn nữa thì hay rồi.'],
  92: [[['{次々|つぎつぎ}と', 'kế rồi lại kế']]],
  93: [[['きり', 'chỗ cắt, chỗ dừng', '{切|き}', ''], ['がない', 'không có']], 'Không có chỗ nào để dừng.'],
  94: [[['なんとか', 'cách nào đó'], ['なる', 'sẽ thành']], 'Rồi cách nào đó cũng thành.'],
  95: [[['{抑|おさ}える', 'đè xuống, giữ lại']]],
  96: [[['{逆|ぎゃく}', 'ngược'], ['{効果|こうか}', 'hiệu quả', '', 'hiệu quả']], 'Hiệu quả theo chiều ngược.'],
  97: [[['バタバタ', '(tiếng chân chạy) bình bịch'], ['する', 'làm']], 'Chân chạy bình bịch.'],
  98: [[['{支障|ししょう}が', 'cái vướng', '', ''], ['{出|で}る', 'ló ra']], 'Cái vướng ló ra.'],
  99: [[['{溜|た}まる', 'đọng lại, dồn lại']]],
  100: [[['{邪魔|じゃま}に', 'thứ vướng víu', '', ''], ['なる', 'trở thành']], 'Trở thành thứ vướng víu.', 'Chữ viết là *tà ma*: ngày xưa chỉ con ma cản người tu hành.'],
  101: [[['{洗|あら}い', 'rửa'], ['{出|だ}す', 'cho lộ ra']], 'Rửa cho lộ ra.'],
  102: [[['{整理|せいり}', 'xếp cho ngay ngắn', '', ''], ['する', 'làm']], 'Xếp lại cho ngay ngắn.'],
  103: [[['ズレてる', 'đang trượt khỏi chỗ đúng']]],
  104: [[['{抜|ぬ}けてる', 'đang bị lọt ra ngoài']]],
  105: [[['ネック', 'cái cổ (tiếng Anh: neck)']]],
  106: [[['しか', 'ngoài ra thì'], ['わからない', 'không ai biết']], 'Ngoài người đó ra thì không ai biết.'],
  107: [[['ポイント', 'point: cái chấm, điểm']]],
  108: [[['わかり', 'hiểu'], ['やすく', 'một cách dễ']], 'Một cách dễ hiểu.'],
  109: [[['{要|よう}するに', 'lấy phần cốt yếu', '', '']]],
  110: [[['ごちゃごちゃ', '(từ tả) lẫn lộn đủ thứ vào nhau']]],
  111: [[['モヤモヤ', '(từ tả) mờ mịt như sương mù'], ['する', 'thấy']], 'Thấy trong lòng mờ mịt như sương.'],
  112: [[['{全然|ぜんぜん}', 'hoàn toàn', '', ''], ['{違|ちが}う', 'khác']], 'Hoàn toàn khác.'],
  113: [[['テンションが', 'độ hào hứng'], ['{下|さ}がる', 'tụt xuống']], 'Độ hào hứng tụt xuống.'],
  114: [[['おっしゃる', 'nói (kính trọng)'], ['{通|とお}り', 'đúng theo']], 'Đúng theo lời anh nói.'],
  115: [[['ごまかす', 'che đi, làm cho không ai thấy rõ']]],
  116: [[['{言|い}い', 'nói'], ['{方|かた}', 'cách']], 'Cách nói.'],
  117: [[['{遠慮|えんりょ}', 'giữ kẽ, ngại', '', ''], ['なく', 'không có']], 'Không giữ kẽ gì hết.'],
  118: [[['{本|ほん}', 'gốc, thật', '', ''], ['{音|ね}', 'tiếng']], 'Tiếng nói thật ở trong lòng.'],
  119: [[['{気|き}を', 'cái lòng, sự để ý'], ['{遣|つか}う', 'đem ra dùng']], 'Đem lòng mình ra mà để ý.'],
  120: [[['{雰囲気|ふんいき}が', 'cái không khí xung quanh', '', ''], ['いい', 'tốt']], 'Không khí xung quanh tốt.'],
  121: [[['{段|だん}', 'bậc'], ['{取|ど}り', 'lấy']], 'Lấy sẵn từng bậc.'],
  122: [[['{臨機応変|りんきおうへん}', 'gặp lúc nào thì đổi theo lúc đó']], 'Giống *tùy cơ ứng biến*, chỉ khác chữ đầu: *lâm* là tới sát, như *lâm trận*.'],
  123: [[['{融通|ゆうずう}が', 'tan ra, chảy thông khắp nơi'], ['{利|き}く', 'dùng được']], 'Mềm như nước, vướng đâu cũng lách qua được.'],
  124: [[['{手|て}', 'tay'], ['{探|さぐ}り', 'dò tìm']], 'Lấy tay mà dò.'],
  125: [[['{察|さっ}する', 'nhìn mà đoán ra']]],
  126: [[['いくら', 'bao nhiêu'], ['ても', 'thì cũng']], 'Bao nhiêu thì cũng vậy.'],
  127: [[['{慣|な}れる', 'quen']]],
  128: [[['まだまだ', 'vẫn còn, vẫn còn nữa']]],
  129: [[['{腰|こし}が', 'hông'], ['{重|おも}い', 'nặng']], 'Hông nặng, nhấc không lên.'],
  130: [[['{足|あし}を', 'chân'], ['{引|ひ}っ{張|ぱ}る', 'kéo', '', '']], 'Níu chân người ta lại.'],
  131: [[['{予算|よさん}', 'ngân sách', '', ''], ['オーバー', 'over: vượt quá']], 'Vượt quá ngân sách.'],
  132: [[['{元|もと}が', 'vốn', '', 'hoàn nguyên'], ['{取|と}れる', 'lấy lại được']], 'Lấy lại được phần vốn.'],
  133: [[['コスパが', 'cost performance: tiền bỏ ra so với cái nhận về'], ['{悪|わる}い', 'dở', '', '']], 'Bỏ ra nhiều, nhận về ít.'],
  134: [[['{適当|てきとう}', 'vừa vừa cho xong', '', '']]],
  135: [[['{見|み}', 'nhìn'], ['{積|つ}もりを', 'chất lên, cộng lại'], ['{取|と}る', 'lấy']], 'Nhờ người ta nhìn rồi cộng ra con số.'],
  136: [[['{中|なか}', 'bên trong'], ['{身|み}', 'thân, phần thịt']], 'Phần thịt ở bên trong.'],
  137: [[['{半分|はんぶん}', 'một nửa', '', ''], ['ずつ', 'đều cho mỗi bên']], 'Đều nhau, mỗi bên một nửa.'],
  138: [[['ほんの', 'chỉ có'], ['ちょっと', 'một chút']], 'Chỉ có một chút.'],
  139: [[['{概|がい}', 'nhìn chung'], ['{算|さん}', 'tính']], 'Tính ở mức nhìn chung.'],
  140: [[['{盛|も}る', 'đắp cho cao lên']]],
  141: [[['ざっくり', 'tiếng chặt một nhát to']]],
  142: [[['ふわっと', 'nhẹ, bồng bềnh']]],
  143: [[['しっくり', 'vừa khít'], ['こない', 'không tới']], 'Cảm giác vừa khít mãi không tới.'],
  144: [[['ピンと', 'loé lên trong đầu'], ['こない', 'không tới']], 'Trong đầu không loé lên gì.'],
  145: [[['{中途|ちゅうと}', 'giữa đường', '', ''], ['{半端|はんぱ}', 'phần lẻ, không trọn', '', '']], 'Mới giữa đường, không trọn.'],
  146: [[['バラバラ', '(từ tả) rời ra từng mảnh']]],
  147: [[['{曖昧|あいまい}', 'mờ mờ, không rõ', '', 'ái muội']]],
  148: [[['しれっと', 'mặt tỉnh như không']]],
  149: [[['どんどん', '(tiếng trống) thùng thùng, liên tục']]],
  150: [[['{思|おも}った', 'đã nghĩ'], ['より', 'so với']], 'So với điều đã nghĩ.'],
  // ---- lời thoại trong truyện ----
  151: [[['なんて', 'mấy câu như là'], ['{言|い}わないで', 'đừng nói']], 'Đừng nói mấy câu như là…'],
  152: [[['なかった', 'đã không có'], ['こと', 'chuyện'], ['にする', 'coi là']], 'Coi là chuyện chưa từng có.'],
  153: [[['かっこ', 'dáng vẻ bên ngoài'], ['{悪|わる}い', 'dở, xấu', '', '']], 'Dáng vẻ bên ngoài dở quá.'],
  154: [[['{人|ひと}', 'người'], ['ほど', 'mức', '{程|ほど}']], 'Người ở mức đó thì lại càng…'],
  155: [[['{文句|もんく}を', 'lời than phiền', '', ''], ['{言|い}う', 'nói']], 'Nói lời than phiền.'],
  156: [[['っぱなし', 'thả ra rồi để đó', '放']], 'Làm xong là thả đó luôn.'],
  157: [[['{自己|じこ}', 'chính mình', '', ''], ['{責任|せきにん}', 'trách nhiệm', '', '=']], 'Trách nhiệm của chính mình.'],
  158: [[['{会|あ}い', 'gặp'], ['たかった', 'đã rất muốn']], 'Đã rất muốn gặp.'],
  159: [[['どうでも', 'thế nào cũng'], ['いい', 'được']], 'Thế nào cũng được.'],
  160: [[['{口|くち}', 'miệng'], ['だけ', 'chỉ có']], 'Chỉ có cái miệng.'],
  161: [[['くせに', 'vậy mà, nói với ý trách']]],
  162: [[['て', 'đang vậy'], ['しょうがない', 'mà hết cách ngăn']], 'Đang vậy mà hết cách ngăn lại.'],
  163: [[['めったに', 'dễ dàng, thường xuyên'], ['ない', 'không']], 'Không phải lúc nào cũng có.'],
  164: [[['{納|なっ}', 'nạp vào'], ['{得|とく}', 'được'], ['する', 'làm']], 'Nghe mà nạp vào lòng được.'],
  165: [[['うまく', 'khéo, ngon lành'], ['いく', 'đi']], 'Mọi chuyện đi ngon lành.'],
  166: [[['{迷惑|めいわく}を', 'sự phiền phức', '', ''], ['かける', 'trút lên']], 'Trút sự phiền phức lên người ta.'],
  167: [[['には', 'với (người đó) thì'], ['{勝|か}てない', 'không thắng được']], 'Với người đó thì không thắng được.'],
  168: [[['{人|ひと}の', 'của người khác'], ['せいに', 'tại, lỗi'], ['する', 'coi là']], 'Coi là tại người khác.'],
  169: [[['{手|て}', 'tay, ra tay'], ['{遅|おく}れ', 'trễ']], 'Ra tay trễ mất rồi.'],
  170: [[['{無理|むり}', 'chuyện quá sức', '', ''], ['しなくて', 'không làm'], ['いい', 'cũng được']], 'Không làm chuyện quá sức cũng được.'],
  171: [[['{時間|じかん}を', 'thời gian', '', ''], ['ください', 'cho tôi xin']], 'Cho tôi xin thời gian.'],
  172: [[['{一生|いっしょう}', 'cả đời', '', 'nhất sinh'], ['{忘|わす}れない', 'không quên']], 'Suốt một đời không quên.'],
  173: [[['{冷|れい}', 'lạnh', '', ''], ['{静|せい}に', 'yên', '', ''], ['なる', 'trở nên']], 'Trở nên lạnh và yên.'],
  174: [[['まさか', 'chuyện không hề nghĩ tới']]],
  175: [[['プライド', 'pride: sự kiêu hãnh']]],
  176: [[['{楽|たの}しんだ', 'đã vui'], ['もん', 'người (nói nhanh của もの)', '者'], ['{勝|が}ち', 'thắng']], 'Người nào vui thì người đó thắng.'],
  177: [[['{覚悟|かくご}が', 'biết trước và chấp nhận', '', '='], ['できている', 'đã xong rồi']], 'Phần chấp nhận trong lòng đã xong.', 'Tiếng Việt *giác ngộ* là hiểu ra; tiếng Nhật là hiểu và sẵn lòng nhận.'],
  178: [[['{今|いま}', 'bây giờ'], ['さら', 'thêm lần nữa', '更']], 'Bây giờ lại còn bày thêm.'],
  179: [[['どう', 'thế nào'], ['しようも', 'cách làm'], ['ない', 'không có']], 'Làm thế nào cũng không có cách.'],
  180: [[['て', 'đang làm'], ['ばかり', 'chỉ toàn']], 'Chỉ toàn làm mỗi việc đó.'],
  181: [[['{諦|あきら}める', 'thôi, không theo nữa']]],
  182: [[['これで', 'bằng cái này'], ['{許|ゆる}して', 'tha cho']], 'Bằng cái này, tha cho nhé.'],
  183: [[['やり', 'làm'], ['すぎ', 'vượt quá mức', '{過|す}', '']], 'Làm vượt quá mức.'],
  184: [[['{一番|いちばん}', 'nhất, số một', '', ''], ['わかってる', 'đang hiểu rõ']], 'Hiểu rõ hơn ai hết.'],
  185: [[['{言|い}い', 'nói'], ['{訳|わけ}', 'lý do', '', ''], ['できない', 'không thể']], 'Không nêu được lý do nào nữa.'],
  186: [[['{大|たい}した', 'to tát', '', ''], ['もの', 'món'], ['じゃない', 'không phải']], 'Không phải món gì to tát.'],
  187: [[['だと', 'là như vậy'], ['{思|おも}って', 'cứ nghĩ']], 'Cứ nghĩ là như vậy.'],
  188: [[['わけ', 'cái lẽ'], ['ない', 'không có']], 'Không có cái lẽ nào như vậy.'],
  189: [[['て', 'đã làm vậy'], ['よかった', 'thật tốt']], 'Đã làm vậy, thật tốt quá.'],
  190: [[['{何|なに}も', 'cái gì cũng'], ['できない', 'không làm được']], 'Cái gì cũng không làm được.'],
  191: [[['{譲|ゆず}る', 'lui lại, đưa phần mình cho người']]],
  192: [[['あと', 'còn thêm', '後'], ['{二日|ふつか}', 'hai ngày', '', ''], ['だけ', 'chỉ']], 'Chỉ thêm hai ngày.'],
  193: [[['{手|て}を', 'tay'], ['{出|だ}す', 'thò ra']], 'Thò tay ra.'],
  194: [[['{本当|ほんとう}', 'sự thật', '', ''], ['は', 'thì']], 'Sự thật thì…'],
  195: [[['とぼける', 'làm mặt ngơ ngác']]],
  196: [[['{同|おな}じことの', 'cùng một chuyện'], ['{繰|く}り{返|かえ}し', 'lặp đi lặp lại']], 'Lặp đi lặp lại cùng một chuyện.'],
  197: [[['{無|む}', 'không'], ['{視|し}', 'nhìn', '', ''], ['する', 'làm']], 'Không nhìn tới.'],
  198: [[['{責|せ}める', 'bắt người ta nhận lỗi']]],
  199: [[['よく', 'hay, thường'], ['ある', 'có'], ['こと', 'chuyện']], 'Chuyện hay có.'],
  200: [[['{我慢|がまん}', 'nén mình lại', '', ''], ['する', 'làm']], 'Nén mình lại.'],
  201: [[['お{礼|れい}を', 'lễ, lòng cảm ơn', '', 'lễ'], ['する', 'làm']], 'Làm cho phải lễ.'],
  202: [[['{犠牲|ぎせい}に', 'vật hy sinh', '', '='], ['する', 'đem làm']], 'Đem làm vật hy sinh.'],
  203: [[['がっかり', '(từ tả) xìu hẳn xuống'], ['させる', 'làm cho']], 'Làm cho người ta xìu xuống.'],
  204: [[['{申|もう}し', 'nói (khiêm nhường)'], ['{訳|わけ}', 'lời giải thích', '', ''], ['ない', 'không có']], 'Không có lời nào để giải thích.'],
  205: [[['お{返|かえ}し', 'trả lại']]],
  206: [[['{当|あ}たり', 'phần mỗi người', '', ''], ['{前|まえ}', '(đuôi chỉ phần)', '', '']], 'Phần ai cũng phải có.'],
  207: [[['{傷|きず}', 'vết thương'], ['つく', 'dính vào', '付', '']], 'Trong lòng dính một vết thương.'],
  208: [[['{気|き}に', 'vào lòng'], ['かけて', 'treo vào'], ['くれる', 'cho mình']], 'Treo mình ở trong lòng.'],
  209: [[['イライラ', '(từ tả) như có gai đâm trong người'], ['する', 'thấy']], 'Thấy như có gai đâm trong người.'],
  210: [[['なめる', 'liếm']]],
  211: [[['わざわざ', 'cố ý bỏ công làm']]],
  212: [[['{二度|にど}と', 'lần thứ hai'], ['ない', 'không có']], 'Không có lần thứ hai.'],
  213: [[['バカに', 'đồ ngốc'], ['する', 'coi là']], 'Coi người ta là đồ ngốc.'],
  214: [[['{乗|の}り', 'trèo lên'], ['{越|こ}える', 'qua bên kia']], 'Trèo lên rồi qua được bên kia.'],
  215: [[['ほったらかし', 'quăng đó, không ngó tới']]],
  216: [[['{責任|せきにん}を', 'trách nhiệm', '', '='], ['{取|と}る', 'nhận lấy']], 'Nhận lấy trách nhiệm.'],
  217: [[['{一生|いっしょう}', 'cả đời', '', 'nhất sinh'], ['{後悔|こうかい}', 'hối hận', '', 'hối hận'], ['する', 'làm']], 'Hối hận suốt một đời.'],
  218: [[['やり', 'làm'], ['{直|なお}す', 'sửa cho ngay lại']], 'Làm lại cho ngay ngắn.'],
  219: [[['{助|たす}かった', 'được cứu, được đỡ']]],
  220: [[['{情|なさ}け', 'tình, lòng thương'], ['ない', 'không còn']], 'Tệ tới mức không ai thương nổi.'],
  221: [[['できることは', 'việc làm được'], ['{全部|ぜんぶ}', 'hết thảy', '', 'toàn bộ'], ['やった', 'đã làm']], 'Việc làm được, đã làm hết thảy.'],
  222: [[['{引|ひ}き', 'kéo'], ['ずる', 'lê sát đất']], 'Kéo lê sát mặt đất.'],
  223: [[['あり', 'có'], ['がたい', 'khó', '{難|むずか}', '']], 'Khó mà có được, nên quý.'],
  224: [[['{力|ちから}に', 'sức'], ['なる', 'thành ra']], 'Thành sức cho người ta.'],
  225: [[['やめられない', 'không dừng được']]],
  226: [[['ある', 'một… nào đó'], ['{意味|いみ}', 'ý nghĩa', '', 'ý vị']], 'Theo một ý nghĩa nào đó.'],
  227: [[['{自分|じぶん}に', 'với chính mình', '', ''], ['{正直|しょうじき}に', 'thật lòng, không dối', '', 'chính trực'], ['なる', 'trở nên']], 'Trở nên thật lòng với chính mình.', 'Tiếng Việt *chính trực* là ngay thẳng; tiếng Nhật là nói thật, không giấu.'],
  228: [[['バレる', 'chuyện giấu bị lòi ra']]],
  229: [[['{余|よ}', 'dư ra'], ['{裕|ゆう}', 'rộng rãi']], 'Còn dư, còn rộng.'],
  230: [[['{台|だい}', 'cái bệ, nền', '', ''], ['{無|な}し', 'không còn'], ['にする', 'làm cho']], 'Làm cho mất luôn cái nền.'],
  231: [[['そばに', 'bên cạnh'], ['いて', 'ở'], ['くれる', 'cho mình']], 'Ở bên cạnh cho mình.'],
  232: [[['こうする', 'làm thế này'], ['しか', 'ngoài ra thì'], ['ない', 'không có']], 'Ngoài cách này ra thì không có.'],
  233: [[['{戻|もど}って', 'quay về'], ['こない', 'không tới']], 'Không quay về nữa.'],
  234: [[['{話|はな}し{合|あ}いで', 'bằng cách nói chuyện với nhau'], ['{解決|かいけつ}', 'giải quyết', '', '='], ['する', 'làm']], 'Nói chuyện với nhau mà giải quyết.'],
  235: [[['{一度|いちど}', 'một lần'], ['たら', 'đã làm rồi thì']], 'Chỉ một lần đã làm rồi thì…'],
  236: [[['ため', 'vì'], ['なら', 'nếu là']], 'Nếu là vì cái đó.'],
  237: [[['もったい', 'vẻ quý giá'], ['ない', 'mất đi']], 'Để mất cái quý của nó.'],
  238: [[['{負担|ふたん}に', 'món phải gánh', '', ''], ['なる', 'trở thành']], 'Trở thành món người ta phải gánh.'],
  239: [[['{忘|わす}れ', 'quên'], ['られない', 'không thể']], 'Không thể quên.'],
  240: [[['{生|う}まれ', 'sinh ra'], ['{変|か}わる', 'đổi khác']], 'Sinh ra lần nữa, thành người khác.'],
  241: [[['{落|お}ち', 'rơi xuống'], ['{込|こ}む', 'vào sâu trong']], 'Rơi tuốt xuống đáy.'],
  242: [[['こと', 'chuyện phải làm'], ['ない', 'không có']], 'Không có chuyện gì phải làm vậy.'],
  243: [[['これで', 'với cái này'], ['{終|お}わり', 'kết thúc']], 'Với cái này là kết thúc.'],
  244: [[['もう', 'đã'], ['{十分|じゅうぶん}', 'đủ đầy', '', '']], 'Đã đủ đầy.'],
  245: [[['すっきり', '(tiếng tả) thông thoáng, hết vướng'], ['する', 'thấy']], 'Thấy thông thoáng, hết vướng.'],
  246: [[['{巻|ま}き', 'cuốn'], ['{込|こ}む', 'vào trong']], 'Cuốn vào bên trong.'],
  247: [[['{言|い}った', 'đã nói'], ['からには', 'một khi đã… thì phải']], 'Một khi đã nói thì phải theo.'],
  248: [[['{仕方|しかた}', 'cách làm', '', ''], ['ない', 'không có']], 'Không có cách làm nào khác.'],
  249: [[['ふり', 'cái dáng vẻ'], ['をする', 'làm ra']], 'Làm ra cái dáng vẻ đó.'],
  250: [[['{味方|みかた}', 'phe ta, người của mình', '', '']]],
  251: [[['{調子|ちょうし}に', 'nhịp, đà', '', ''], ['{乗|の}る', 'cưỡi lên']], 'Cưỡi lên cái đà đang có.'],
  252: [[['{考|かんが}え', 'suy nghĩ'], ['させて', 'cho tôi được làm']], 'Cho tôi được suy nghĩ.'],
  253: [[['せっかく', 'đã bỏ công, đâu dễ mà có']]],
  254: [[['{勘|かん}', 'linh cảm, cảm giác'], ['{違|ちが}い', 'sai, lệch']], 'Cảm giác bị lệch.'],
  255: [[['{偉|えら}', 'giỏi, vai vế cao'], ['そう', 'trông có vẻ']], 'Trông có vẻ vai vế cao.'],
  256: [[['おごる', 'bỏ tiền đãi người ta']]],
  257: [[['{聞|き}いて', 'nghe'], ['ない', 'chưa']], 'Chưa được nghe.'],
  258: [[['{口|くち}を', 'miệng'], ['{出|だ}す', 'thò ra']], 'Thò miệng ra.'],
  259: [[['きれ', 'làm tới dứt điểm', '切', ''], ['ない', 'không được']], 'Không làm tới dứt điểm được.'],
  260: [[['{嫌|いや}な', 'ghét, không hay', '', ''], ['{予感|よかん}が', 'cảm thấy trước', '', '='], ['する', 'thấy']], 'Cảm thấy trước chuyện không hay.'],
  261: [[['じっと', '(từ tả) yên một chỗ'], ['して', 'giữ'], ['られない', 'không thể']], 'Không thể giữ yên một chỗ.'],
  262: [[['{勝手|かって}に', 'theo ý riêng của mình', '', '']]],
  263: [[['もめる', 'cọ xát, giằng qua giằng lại']]],
  264: [[['ちょうど', 'vừa khớp'], ['よかった', 'thật tốt']], 'Vừa khớp, thật tốt.'],
  265: [[['{一|ひと}', 'một'], ['{言|こと}', 'lời']], 'Một lời.'],
  266: [[['わけには', 'theo cái lẽ đó thì'], ['いかない', 'không đi được']], 'Theo lẽ đó thì không đi được.'],
  267: [[['よかれと', 'rằng như vậy là tốt'], ['{思|おも}って', 'nghĩ']], 'Nghĩ rằng như vậy là tốt.'],
  268: [[['{今|いま}の', 'của bây giờ'], ['うちに', 'trong khoảng', '内', '']], 'Trong khoảng còn là bây giờ.'],
  269: [[['{放|ほう}って', 'thả đó'], ['おけない', 'không để yên được', '置', '']], 'Không thả đó để yên được.'],
  270: [[['{見|み}', 'nhìn thấy'], ['{逃|のが}す', 'để chạy thoát']], 'Nhìn thấy mà để cho chạy thoát.'],
  271: [[['{任|まか}せて', 'giao hẳn cho']]],
  272: [[['{思|おも}い', 'ý nghĩ'], ['つかない', 'không tới, không bật lên', '付', '']], 'Ý nghĩ không chịu bật lên.'],
  273: [[['ついて', 'bám theo', '付', ''], ['ない', 'không']], 'May mắn không chịu bám theo.'],
  274: [[['とっくに', 'từ lâu lắm rồi']]],
  275: [[['{落|お}ち', 'rơi xuống'], ['{着|つ}いて', 'đáp xuống, tới nơi']], 'Cho rơi xuống, đáp yên một chỗ.'],
  276: [[['{何|なん}とも', 'kiểu nào cũng'], ['{言|い}えない', 'không nói được']], 'Nói kiểu nào cũng không được.'],
  277: [[['それ', 'chuyện đó'], ['どころ', 'chỗ, lúc', '所', ''], ['じゃない', 'không phải']], 'Đâu phải lúc cho chuyện đó.'],
  278: [[['せめて', 'không được hết thì cũng phải cỡ này']]],
  279: [[['たび', 'lần', '度', ''], ['に', 'vào']], 'Vào mỗi một lần đó.'],
  280: [[['{言|い}い', 'nói'], ['にくい', 'khó làm']], 'Khó mà nói ra.'],
  281: [[['{大事|だいじ}な', 'quan trọng', '', ''], ['のは', 'cái mà… thì']], 'Cái mà quan trọng thì là…'],
  282: [[['その', 'đó'], ['うち', 'trong khoảng', '内', '']], 'Trong khoảng ngày tháng đó.'],
  283: [[['それはそれ', 'cái đó là cái đó'], ['これはこれ', 'cái này là cái này']], 'Cái đó là cái đó, cái này là cái này.'],
  284: [[['{心|こころ}が', 'lòng'], ['{折|お}れる', 'gãy']], 'Cái lòng bị gãy.'],
  285: [[['{自分|じぶん}', 'chính mình', '', ''], ['から', 'từ']], 'Bắt đầu từ chính mình.'],
  286: [[['{大|おお}', 'lớn'], ['ごとに', 'chuyện', '事'], ['する', 'làm thành']], 'Làm thành chuyện lớn.'],
  287: [[['かと', 'rằng chắc là'], ['{思|おも}ったら', 'vừa nghĩ thì']], 'Vừa nghĩ chắc là vậy thì…'],
  288: [[['{断|ことわ}れ', 'từ chối', '', 'đoạn tuyệt'], ['ない', 'không được']], 'Không từ chối được.'],
  289: [[['らしく', 'ra dáng, đúng chất'], ['ない', 'không']], 'Không ra dáng mọi ngày.'],
  290: [[['{内緒|ないしょ}', 'chuyện chỉ để bên trong', '', '']]],
  291: [[['の', 'của'], ['おかげで', 'nhờ bóng che', '陰', '']], 'Nhờ bóng che của người ta.'],
  292: [[['{勘弁|かんべん}', 'bỏ qua cho', '', ''], ['して', 'hãy làm']], 'Hãy bỏ qua cho.'],
  293: [[['うっかり', 'lúc đó không để ý']]],
  294: [[['ところ', 'chỗ, lúc', '所', ''], ['だった', 'đã là']], 'Đã tới đúng lúc sắp xảy ra.'],
  295: [[['{寝|ね}', 'ngủ'], ['{不足|ぶそく}', 'không đủ', '', '']], 'Ngủ không đủ.'],
  296: [[['{気|き}', 'không khí, tâm trạng'], ['まずい', 'dở, không ngon']], 'Không khí dở tệ.'],
  297: [[['{悔|くや}しい', 'tức vì thua, vì tiếc', '', 'hối tiếc']], '', 'Tiếng Việt *hối* là ân hận; 悔しい là tức vì mình thua, vì sắp được mà lại hụt.'],
  298: [[['そんな', 'như vậy'], ['つもり', 'ý định'], ['じゃない', 'không phải']], 'Ý định không phải như vậy.'],
  299: [[['{顔色|かおいろ}が', 'màu da mặt', '', ''], ['{悪|わる}い', 'xấu', '', '']], 'Màu da mặt xấu.'],
  300: [[['{油|ゆ}', 'dầu'], ['{断|だん}', 'đứt đoạn', '', 'đoạn tuyệt'], ['する', 'làm']], 'Để dầu đèn bị đứt đoạn.'],
  301: [[['{人|ひと}の', 'của người khác'], ['こと', 'chuyện'], ['{言|い}えない', 'không nói được']], 'Không nói được chuyện người khác.'],
  302: [[['しつこい', 'bám dính, gỡ không ra']]],
  303: [[['{焦|あせ}る', 'ruột gan như bị đốt', '', '']]],
  304: [[['ぼーっと', '(từ tả) mờ mờ, trống không'], ['する', 'đang ở trạng thái đó']], 'Đầu óc đang mờ mờ, trống không.'],
  305: [[['ほどほど', 'mức vừa phải', '程'], ['に', 'cho ở']], 'Cho ở mức vừa phải.'],
  306: [[['とは', 'rằng như vậy'], ['{限|かぎ}らない', 'không bị giới hạn', '', 'giới hạn']], 'Không bị giới hạn rằng cứ phải như vậy.'],
  307: [[['に', 'vào'], ['{限|かぎ}って', 'chỉ giới hạn', '', 'giới hạn']], 'Chỉ giới hạn vào lúc đó.'],
  308: [[['ずるい', 'giành phần lợi một cách không đẹp']]],
  309: [[['{声|こえ}を', 'tiếng, giọng'], ['かける', 'quăng sang']], 'Quăng một tiếng sang.'],
  310: [[['ややこしい', 'rối, không thấy đầu mối']]],
  311: [[['{見|み}る', 'nhìn'], ['{目|め}が', 'con mắt'], ['ない', 'không có']], 'Không có con mắt biết nhìn.'],
  312: [[['{顔|かお}に', 'ở trên mặt'], ['{出|で}る', 'hiện ra']], 'Hiện ra ở trên mặt.'],
  313: [[['{何|なに}か', 'cái gì đó'], ['あった', 'đã có']], 'Đã có cái gì đó à?'],
  314: [[['もう', 'đã'], ['いい', 'được, đủ']], 'Đã được rồi, đủ rồi.'],
  315: [[['て', 'làm xong'], ['{初|はじ}めて', 'lần đầu tiên']], 'Làm xong thì mới lần đầu hiểu.'],
  316: [[['から', 'vì'], ['と', 'rằng'], ['いって', 'nói', '言']], 'Nói rằng vì vậy thì vẫn chưa đủ.'],
  317: [[['さすが', 'đúng như tiếng đồn']]],
  318: [[['{決|き}め', 'quyết'], ['つける', 'dán chặt vào', '付', '']], 'Quyết rồi dán chặt lên người ta.'],
  319: [[['それは', 'chuyện đó thì'], ['それで', 'theo kiểu của nó']], 'Chuyện đó thì theo kiểu của nó, cũng được.'],
  320: [[['{意|い}', 'ý'], ['{外|がい}', 'bên ngoài'], ['と', 'mà lại']], 'Ở ngoài ý mình nghĩ.'],
  321: [[['{予定|よてい}が', 'lịch, kế hoạch', '', '='], ['{入|はい}ってる', 'đã vào rồi']], 'Kế hoạch đã vào chỗ đó rồi.'],
  322: [[['{精|せい}', 'sức lực trong người'], ['{一杯|いっぱい}', 'đầy', '', '']], 'Dốc đầy sức lực trong người.'],
  323: [[['より', 'so với'], ['まし', 'khá hơn một chút']], 'So với cái kia thì khá hơn một chút.'],
  324: [[['{気|き}が', 'tâm ý'], ['{合|あ}う', 'khớp nhau']], 'Tâm ý khớp nhau.'],
  325: [[['に', 'là'], ['{決|き}まってる', 'đã được định sẵn']], 'Đã được định sẵn là vậy.'],
  326: [[['{大|おお}', 'lớn'], ['げさ', 'áo cà sa của nhà sư', '袈裟', 'cà sa']], 'Khoác cái áo cà sa thật lớn.'],
  327: [[['{気|き}の', 'của tâm trí'], ['せい', 'tại']], 'Tại tâm trí mình thôi.'],
  328: [[['ば', 'nếu'], ['ほど', 'mức', '程', '']], 'Nếu tới mức nào thì theo mức đó.'],
  329: [[['{時|とき}も', 'lúc này cũng'], ['あれば', 'nếu có'], ['{時|とき}も', 'lúc kia cũng'], ['ある', 'có']], 'Lúc này cũng có, lúc kia cũng có.'],
  330: [[['{貴|き}', 'quý'], ['{重|ちょう}', 'nặng, trọng']], 'Vừa quý vừa nặng.'],
  331: [[['{急|いそ}ぎ', 'việc gấp'], ['じゃない', 'không phải']], 'Không phải việc gấp.'],
  332: [[['つい', 'lỡ theo đà, không kìm lại']]],
  333: [[['{手|て}を', 'tay'], ['{抜|ぬ}く', 'rút ra']], 'Rút tay ra.'],
  334: [[['{気|き}に', 'ở trong lòng'], ['なる', 'thành ra']], 'Thành ra vướng ở trong lòng.'],
  335: [[['{好|す}きで', 'vì thích'], ['やってる', 'đang làm'], ['わけじゃない', 'đâu phải là']], 'Đâu phải là đang làm vì thích.'],
  336: [[['{心|こころ}', 'lòng'], ['{強|つよ}い', 'mạnh']], 'Trong lòng thấy mạnh lên.'],
  337: [[['{言|い}った', 'đã nói'], ['でしょ', 'phải không']], 'Đã nói rồi, phải không?'],
  338: [[['とんでも', 'cái lẽ như vậy'], ['ない', 'không có'], ['です', 'ạ']], 'Không có cái lẽ như vậy đâu ạ.'],
  339: [[['ついで', 'dịp kèm theo'], ['に', 'vào']], 'Vào dịp đang làm việc khác.'],
  340: [[['{手|て}が', 'tay'], ['{離|はな}せない', 'không rời ra được']], 'Tay không rời ra được.'],
  341: [[['たまたま', 'trúng lúc, không hẹn']]],
  342: [[['どう', 'thế nào'], ['しても', 'dù có làm']], 'Dù có làm thế nào cũng…'],
  343: [[['もう', 'đã'], ['{限界|げんかい}', 'giới hạn', '', 'giới hạn']], 'Đã tới giới hạn.'],
  344: [[['{結局|けっきょく}', 'đoạn kết của ván cờ', '', '=']], '', 'Tiếng Việt *kết cục* là cái kết của câu chuyện; 結局 đứng đầu câu, nghĩa là rốt cuộc thì.'],
  345: [[['そう', 'như vậy'], ['いえば', 'nếu nói', '言']], 'Nếu nói như vậy thì…'],
  346: [[['{本|ほん}', 'thật, gốc', '', ''], ['{気|き}', 'tinh thần']], 'Tinh thần thật.'],
  347: [[['{正|しょう}', 'đúng'], ['{直|じき}', 'thẳng']], 'Đúng và thẳng.'],
  348: [[['{伝|つた}えて', 'truyền lại'], ['おく', 'làm sẵn, để đó', '置', '']], 'Truyền lại sẵn cho người ta.'],
  349: [[['{人|ひと}', 'người'], ['それぞれ', 'cái nào riêng cái đó']], 'Người nào riêng người đó.'],
  350: [[['だいたい', 'phần lớn, nhìn chung', '大体', 'đại thể'], ['こんな', 'như thế này'], ['{感|かん}じ', 'cảm giác']], 'Nhìn chung là cảm giác như thế này.'],
};
