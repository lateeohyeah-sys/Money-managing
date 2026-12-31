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
案件|!|vụ việc, dự án|Nghe "án kiện" dễ tưởng là vụ kiện ở toà. 案件 ở công ty chỉ là một việc, một dự án.
一概||gộp chung hết|
問題|=|vấn đề|
一点||một điểm|
反対|=|phản đối|
最悪|!|tệ nhất, cùng lắm|Nghe "tối ác" dễ tưởng là rất độc ác. 悪 ở đây là xấu, tệ, không phải ác.
大丈夫|!|không sao, ổn|"Đại trượng phu" là người đàn ông chí lớn. Người Nhật giữ lại mỗi ý vững vàng: không sao đâu.
対面|!|gặp mặt trực tiếp|"Đối diện" trong tiếng Việt là nằm trước mặt nhau. 対面 là gặp tận mặt, không qua mạng.
直接|=|trực tiếp|
効果|=|hiệu quả|
記憶|=|ký ức, trí nhớ|
先月||tháng trước|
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
議題||đề tài cuộc họp|
苦情|!|lời phàn nàn|Nghe "khổ tình" dễ tưởng là chuyện tình buồn. 苦情 là lời khách phàn nàn.
期待||mong đợi|
部署||phòng ban|
信用|!|sự tin tưởng, uy tín|"Tín dụng" trong tiếng Việt là chuyện vay mượn ngân hàng. 信用 là tin: tin người, tin lời.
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
余計||thừa, không cần|
月末||cuối tháng|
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
移動|!|di chuyển, đi lại|"Di động" trong tiếng Việt giờ hay chỉ điện thoại. 移動 là đi từ chỗ này sang chỗ khác.
予定|=|dự định, lịch|
本番||lúc làm thật|
前提|=|tiền đề|
用意|!|chuẩn bị sẵn|"Dụng ý" trong tiếng Việt là có ý ngầm. 用意 chỉ là chuẩn bị sẵn đồ.
準備|=|chuẩn bị|
手前||trước mặt; thể diện|
後輩|~|đàn em, người vào sau|hậu bối
弱音||lời than yếu đuối|
目的|=|mục đích|
言葉||lời nói, từ ngữ|
理解|!|hiểu|"Lý giải" trong tiếng Việt là giải thích cho người khác. 理解 là tự mình hiểu ra.
認識|=|nhận thức, cách hiểu|
途中||giữa chừng|
結論|=|kết luận|
要点|!|ý chính|"Yếu điểm" không phải điểm yếu. 要 là chính, nên 要点 là ý chính. Điểm yếu là 弱点 (nhược điểm).
面倒||phiền, mất công|
変更||thay đổi|
一番||nhất, số một|
立場|!|vị trí, chỗ đứng của mình|"Lập trường" trong tiếng Việt là quan điểm giữ vững. 立場 rộng hơn: hoàn cảnh, vị trí của một người.
誤解||hiểu lầm|
理由|=|lý do|
一度||một lần|
午後||buổi chiều|
一存||ý riêng một mình|
結局|~|rốt cuộc|kết cục
文句|!|lời phàn nàn|"Văn cú" là câu văn. Ở Nhật, 文句 giờ hay dùng nhất với nghĩa phàn nàn: 文句を言う.
本当||thật|
必要|!|cần thiết|"Tất yếu" trong tiếng Việt là chắc chắn sẽ xảy ra. 必要 là cần, phải có.
資料|~|tài liệu|tư liệu
恐縮||ngại quá, xin phép làm phiền|
有料||mất phí|
簡単|=|đơn giản, dễ|
緊張|!|căng thẳng, hồi hộp|"Khẩn trương" trong tiếng Việt là nhanh lên. 緊張 là hồi hộp, run trước giờ nói.
一方的||một chiều, chỉ theo ý mình|
印刷|~|in|ấn loát
連絡|=|liên lạc|
電話|=|điện thoại|
練習|=|luyện tập|
気楽||thoải mái, nhẹ đầu|
半分||một nửa|
参加|=|tham gia|
工場|!|nhà máy, xưởng|"Công trường" trong tiếng Việt là chỗ xây nhà. 工場 là nhà máy. Chỗ xây nhà là 工事現場.
写真||tấm ảnh|
担当者||người phụ trách|
担当|~|phụ trách|đảm đương
支払||trả tiền|
目処||chỗ nhắm tới, triển vọng|
軌道|=|quỹ đạo, đường ray|
大変|!|vất vả; rất|Nghe "đại biến" dễ tưởng là biến cố lớn. 大変 là mệt, vất vả, hoặc "rất".
修正||sửa lại|
売上||doanh thu|
発車||xe chạy|
未定||chưa định|
毎日||mỗi ngày|
状態|=|trạng thái|
来期||kỳ tới|
白紙||giấy trắng|
企画||bản kế hoạch, ý tưởng|
計画|=|kế hoạch|
日程||lịch theo ngày|
平行線||đường song song|
優先順位|~|thứ tự việc nào làm trước|thứ tự ưu tiên
議論||bàn cãi, tranh luận|
方向性||hướng đi chung|
詳細||chi tiết|
条件|=|điều kiện|
対応||xử lý, đáp lại|
打診||hỏi dò trước|
正式|=|chính thức|
感覚|=|cảm giác|
数字||con số|
一声||một tiếng|
社長|!|giám đốc|"Xã trưởng" ngày xưa là người đứng đầu một xã. 社 ở Nhật là công ty, nên 社長 là giám đốc.
判断|=|phán đoán, quyết|
検討|!|cân nhắc, xem xét|"Kiểm thảo" trong tiếng Việt là tự kể lỗi của mình. 検討 là cân nhắc xem có làm không.
今回||lần này|
都合||điều kiện thuận tiện, lý do riêng|
採用||chọn dùng; tuyển người|
絶対|=|tuyệt đối|
難色||sắc mặt khó|
商品|~|hàng hoá|thương phẩm
相談||bàn, hỏi ý kiến|
上司||cấp trên|
正直|!|thật lòng; nói thật thì|"Chính trực" trong tiếng Việt là ngay thẳng, một lời khen lớn. 正直 nhẹ hơn: thật lòng. Đứng đầu câu là "nói thật thì".
工程|!|công đoạn, các bước làm|"Công trình" trong tiếng Việt là toà nhà, cây cầu. 工程 là từng bước trong việc sản xuất.
前任者|~|người làm trước mình|tiền nhiệm
日本側||phía Nhật|
今週||tuần này|
後手||đi sau, bị động|
先手||đi trước, chủ động|
報告|=|báo cáo|
不具合||trục trặc, lỗi|
原因|=|nguyên nhân|
増加|!|sự tăng lên|"Tăng gia" trong tiếng Việt là trồng trọt, chăn nuôi thêm. 増加 là con số tăng lên.
裏目||kết quả ngược lại|
親切|!|tử tế, tốt bụng|"Thân thiết" trong tiếng Việt là chơi thân. 親切 dùng được cả với người lạ: tử tế.
支障||trở ngại|
業務|~|công việc của công ty|nghiệp vụ
課題||việc còn phải giải quyết|
齟齬||chỗ hiểu vênh nhau|
属人化||chỉ một người biết làm|
部分|=|bộ phận, phần|
説明|~|giải thích|thuyết minh
要領|~|điểm chính; cách làm khéo|yếu lĩnh
温度差||chênh lệch nhiệt tình|
適当|!|qua loa; vừa đủ|"Thích đáng" trong tiếng Việt là xứng đáng, nghiêm túc. 適当に答える lại là trả lời đại cho xong.
意見|=|ý kiến|
職場||nơi làm việc|
臨機応変|~|tùy lúc mà đổi|tùy cơ ứng biến
融通||sự linh động|
意図|!|ý định|"Ý đồ" trong tiếng Việt thường mang nghĩa xấu. 意図 trung tính: điều người ta muốn.
大事|!|quan trọng|"Đại sự" trong tiếng Việt là việc lớn. 大事な là quan trọng, việc nhỏ cũng dùng được.
場数||số lần trải qua|
弁当||cơm hộp|
追加||thêm vào|
計算|!|tính toán|"Kế toán" trong tiếng Việt là một nghề. 計算 là tính. Nghề kế toán tiếng Nhật là 経理, 会計.
金額||số tiền|
勘定||tính tiền|
合計||tổng cộng|
費用||chi phí|
折半||chia đôi|
会場代||tiền thuê hội trường|
両社||cả hai công ty|
手当||tiền trợ cấp|
概算||con số ước chừng|
指示|~|lời dặn, lời hướng dẫn|chỉ thị
統一|=|thống nhất|
反応|=|phản ứng|
責任|=|trách nhiệm|
拍子||nhịp|
来月||tháng tới|
挨拶||chào hỏi|
約束||lời hứa, cuộc hẹn|
昨日||hôm qua|
今日||hôm nay|
怪我人||người bị thương|
間違||sai, nhầm|
仲間||đồng đội, bạn cùng nhóm|
八年前||tám năm trước|
見下||coi thường, nhìn xuống|
意味|=|ý nghĩa|
実力|=|thực lực|
普段||ngày thường|
義理|!|bổn phận, tình nghĩa phải giữ|"Nghĩa lý" trong tiếng Việt là ý nghĩa của câu chữ. 義理 là món nợ ân tình mình phải giữ với người ta.
人情|=|tình người|
偽善者||kẻ đạo đức giả|
心配||lo lắng|
何人||mấy người|
出会||gặp gỡ|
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
悪夢|=|ác mộng|
安心||yên tâm|
60万||sáu trăm ngàn|
二度||hai lần|
気持||cảm xúc, tấm lòng|
結婚|=|kết hôn|
一件||một vụ, chuyện đó|
親友||bạn thân|
友達||bạn bè|
頑固||cứng đầu|
今度||lần này; lần tới|
結果|=|kết quả|
過去|=|quá khứ|
身内||người nhà, người mình|
関係|=|quan hệ|
今夜||đêm nay|
味方||phe mình, người đứng về phía mình|
本気||thật lòng, nghiêm túc|
`;

/**
 * Gỡ mặt thẻ: số thẻ → [các mảnh, câu ghép lại, câu phụ].
 * Mảnh: [chữ, nghĩa đen, chữ Hán gốc nếu thẻ viết bằng kana, từ Việt quen hợp với nghĩa này]. Ô cuối bỏ thì lấy từ quen
 * của chữ, để trống ('') thì âm Hán Việt ở đây không giúp gì nên không hiện, '=' thì chỉ hiện âm.
 * Câu ghép lại chỉ nói nghĩa đen, vì nghĩa dùng đã nằm ngay trên. Thẻ một mảnh đã nói đủ thì bỏ.
 */
export const PARTS = {
  1: [[['かどうか', 'có hay không'], ['{次第|しだい}', 'thứ tự trước sau, tức là tùy theo', '', '=']], 'Có hay không, cái đó quyết định bước kế tiếp.'],
  2: [[['より', 'dựa theo'], ['けり', 'là vậy đó (lối nói xưa)']], 'Dựa theo từng cái mà ra khác nhau.'],
  3: [[['なく', 'không'], ['はない', 'thì không phải']], 'Hai lần *không* thành ra có, mà nói cho nhẹ.'],
  4: [[['という', 'gọi là'], ['ほど', 'mức', '程'], ['じゃない', 'không phải']], 'Không phải tới mức gọi như vậy.'],
  5: [[['できれば', 'nếu làm được'], ['{最悪|さいあく}', 'tệ nhất', '', ''], ['でも', 'thì cũng được']], 'Làm được thì A, tệ nhất thì B cũng được.'],
  6: [[['{蓋|ふた}', 'cái nắp nồi'], ['{開|あ}けてみないと', 'không mở ra thử thì'], ['わからない', 'không biết']], 'Không mở nắp nồi ra thử thì không biết.'],
  7: [[['{私|わたし}の', 'của tôi'], ['{知|し}る', 'biết'], ['{限|かぎ}りでは', 'trong giới hạn']], 'Trong giới hạn những gì mình biết.'],
  8: [[['{分|ぶん}', 'phần'], ['には', 'thì']], 'Nếu chỉ trong phần đó thì…'],
  9: [[['{兼|か}ね', 'lo hai bên một lúc'], ['{合|あ}い', 'cho khớp nhau']], 'Còn phải lo cho hai bên khớp nhau.'],
  10: [[['{早|はや}くて', 'sớm thì'], ['{遅|おそ}くても', 'trễ thì cũng']], 'Sớm thì A, trễ thì cũng B.'],
  11: [[['って', 'lời vừa nói'], ['いう', 'gọi là'], ['か', 'hay sao']], 'Gọi như vậy, hay là gọi sao cho đúng.'],
  12: [[['のは', 'chuyện đó thì'], ['わかる', 'hiểu', '分', 'phân biệt'], ['んですけど', 'nhưng mà']], 'Chuyện đó thì mình hiểu, nhưng mà…', 'わかる có gốc là 分, tách ra. Tách ra thấy rõ, tức là hiểu.'],
  13: [[['いい', 'tốt, ổn'], ['として', 'coi như là'], ['{問題|もんだい}は', 'còn vấn đề thì']], 'Cái này coi như ổn, còn vấn đề thì…'],
  14: [[['{裏|うら}を', 'mặt sau'], ['{返|かえ}せば', 'nếu lật lại']], 'Nếu lật mặt sau ra xem.'],
  15: [[['だけの', 'của riêng'], ['{話|はなし}', 'câu chuyện'], ['じゃなくて', 'không phải, mà']], 'Không phải chuyện của riêng bên đó, mà…'],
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
  28: [[['たら', 'xong thì'], ['{終|お}わり', 'hết'], ['じゃなくて', 'không phải']], 'Làm xong không phải là hết.'],
  29: [[['{前提|ぜんてい}', 'điều đặt ra trước'], ['で', 'với']], 'Đặt điều đó ra trước, coi như chắc.'],
  30: [[['た', 'đã làm'], ['{手前|てまえ}', 'ngay trước mặt']], 'Đã làm vậy ngay trước mặt người ta.'],
  31: [[['うまく', 'cho khéo'], ['{言|い}えない', 'không nói được']], 'Không nói được cho khéo, nhưng…'],
  32: [[['という', 'là như vậy'], ['{理解|りかい}で', 'cách hiểu'], ['{合|あ}ってますか', 'có khớp không']], 'Cách hiểu này có khớp không?'],
  33: [[['{話|はなし}が', 'câu chuyện'], ['{逸|そ}れる', 'trượt khỏi đường']], 'Câu chuyện trượt khỏi đường.'],
  34: [[['{結論|けつろん}', 'kết luận'], ['から', 'từ'], ['{言|い}うと', 'nói thì']], 'Nói bắt đầu từ kết luận.'],
  35: [[['から', 'từ phía'], ['して', 'mà'], ['みれば', 'nhìn thì']], 'Đứng từ phía người đó mà nhìn.'],
  36: [[['{誤解|ごかい}', 'hiểu sai', '', 'ngộ nhận'], ['のないように', 'để không có'], ['{言|い}っておくと', 'nói sẵn ra']], 'Nói sẵn ra để không ai hiểu sai.'],
  37: [[['までは', 'tới chỗ đó thì'], ['できるんですけど', 'làm được, nhưng']], 'Tới chỗ đó thì làm được, nhưng…'],
  38: [[['た', 'đã'], ['つもり', 'tính trong đầu']], 'Trong đầu tính là làm rồi, nhưng…'],
  39: [[['なんだかんだ', 'cái này cái kia'], ['{言|い}って', 'nói']], 'Nói cái này cái kia một hồi.'],
  40: [[['そもそも', 'từ gốc'], ['{話|はなし}', 'chuyện']], 'Chuyện từ gốc.'],
  41: [[['どっちに', 'về bên nào'], ['{転|ころ}んでも', 'dù có ngã', '', '']], 'Dù có ngã về bên nào.'],
  42: [[['となると', 'đã thành ra vậy thì'], ['{話|はなし}は', 'câu chuyện'], ['{別|べつ}', 'khác']], 'Đã thành ra vậy thì câu chuyện khác.'],
  43: [[['その', 'cái đó'], ['{分|ぶん}', 'phần']], 'Mất phần này, được phần kia.'],
  44: [[['{言|い}うのは', 'nói thì'], ['{簡単|かんたん}', 'đơn giản']], 'Nói thì đơn giản, nhưng…'],
  45: [[['だけが', 'chỉ mình'], ['{悪|わる}い', 'có lỗi', '', ''], ['わけじゃなくて', 'đâu phải là']], 'Đâu phải chỉ mình bên đó có lỗi.'],
  46: [[['{万|まん}が{一|いち}', 'một phần mười nghìn', '', '='], ['ときのために', 'dành cho lúc đó']], 'Để dành cho cái lúc mười nghìn lần mới có một.', 'Tiếng Việt cũng có chữ *vạn nhất*.'],
  47: [[['そこまで', 'tới mức đó'], ['なくて', 'không cần'], ['{大丈夫|だいじょうぶ}', 'không sao']], 'Không cần tới mức đó cũng không sao.'],
  48: [[['{損|そん}は', 'cái thiệt'], ['ない', 'không có']], 'Làm vậy không có gì thiệt.'],
  49: [[['くらいの', 'chừng đó'], ['{気持|きも}ち', 'cảm giác trong lòng', '', ''], ['で', 'với']], 'Giữ trong lòng cảm giác chừng đó.'],
  50: [[['どうせ', 'đằng nào cũng vậy'], ['なら', 'nếu đã']], 'Đằng nào cũng phải làm, vậy thì…'],
  51: [[['{前|まえ}', 'phía trước'], ['{倒|だお}し', 'xô cho đổ']], 'Xô cả hàng việc đổ về phía trước.'],
  52: [[['{滞|とどこお}る', 'ứ lại, không chảy']]],
  53: [[['{目処|めど}が', 'cái đích mắt nhắm tới'], ['{立|た}つ', 'dựng lên']], 'Cái đích đã dựng lên trước mắt.'],
  54: [[['{軌道|きどう}に', 'đường ray'], ['{乗|の}る', 'lên']], 'Đã lên được đường ray.'],
  55: [[['{頭|あたま}', 'đầu'], ['{打|う}ち', 'đụng']], 'Đầu đụng trần.'],
  56: [[['{見切|みき}り', 'cắt ngang, thôi không chờ', '', ''], ['{発車|はっしゃ}', 'cho xe chạy', '', 'xuất phát']], 'Thôi không chờ nữa, cho xe chạy.'],
  57: [[['{綱|つな}', 'dây'], ['{渡|わた}り', 'đi qua']], 'Đi qua bằng một sợi dây.'],
  58: [[['{大|おお}', 'lớn'], ['{詰|づ}め', 'dồn tới cuối', '', '']], 'Màn lớn dồn về cuối vở kịch.'],
  59: [[['{棚|たな}', 'cái kệ'], ['{上|あ}げ', 'đưa lên']], 'Đưa lên kệ cất.'],
  60: [[['{白紙|はくし}に', 'tờ giấy trắng', '', ''], ['{戻|もど}す', 'trả về']], 'Trả về tờ giấy trắng.'],
  61: [[['たたき', 'gõ, đập'], ['{台|だい}', 'cái bệ']], 'Cái bệ để mọi người gõ lên.'],
  62: [[['すり', 'cọ, mài', '擦'], ['{合|あ}わせる', 'làm cho khớp']], 'Cọ hai mặt cho vừa nhau.'],
  63: [[['{落|お}とし', 'thả xuống', '', ''], ['どころ', 'chỗ']], 'Chỗ để thả xuống.'],
  64: [[['{歩|あゆ}み', 'bước'], ['{寄|よ}る', 'lại gần']], 'Bước lại gần nhau.', 'Tiếng Việt cũng nói *nhượng bộ*: nhường một bước.'],
  65: [[['{平行線|へいこうせん}を', 'đường song song', '', 'hình bình hành'], ['たどる', 'đi theo']], 'Đi theo hai đường song song.'],
  66: [[['{堂々|どうどう}', 'ngôi chùa', '', 'thánh đường'], ['{巡|めぐ}り', 'đi vòng quanh']], 'Đi vòng quanh ngôi chùa để cầu nguyện.'],
  67: [[['{煮|に}', 'nấu'], ['{詰|つ}まる', 'cạn đặc lại', '', '']], 'Nấu tới khi cạn đặc lại.'],
  68: [[['{蒸|む}し', 'hấp'], ['{返|かえ}す', 'lại lần nữa']], 'Món nguội đem ra hấp lại.'],
  69: [[['{詰|つ}める', 'nhét cho kín']]],
  70: [[['{線|せん}', 'đường kẻ'], ['{引|び}き', 'kéo']], 'Kéo một đường kẻ.'],
  71: [[['{根|ね}', 'rễ cây'], ['{回|まわ}し', 'làm vòng quanh']], 'Đào vòng quanh bộ rễ cho cây quen dần.'],
  72: [[['{打|だ}', 'gõ'], ['{診|しん}', 'khám']], 'Gõ nhẹ để khám.'],
  73: [[['{裏|うら}', 'mặt sau'], ['{付|づ}け', 'gắn vào']], 'Gắn thêm một lớp ở mặt sau cho chắc.'],
  74: [[['{鶴|つる}の', 'con hạc'], ['{一声|ひとこえ}', 'một tiếng kêu', '', 'âm thanh']], 'Một tiếng kêu của con hạc.'],
  75: [[['{持|も}ち', 'cầm'], ['{帰|かえ}る', 'về']], 'Cầm về.'],
  76: [[['{見|み}', 'nhìn theo'], ['{送|おく}る', 'tiễn đi']], 'Đứng nhìn theo, tiễn đi.'],
  77: [[['ダメ', 'hỏng, vô ích'], ['{元|もと}', 'lúc ban đầu', '', 'hoàn nguyên']], 'Hỏng thì cũng như lúc ban đầu.'],
  78: [[['{釘|くぎ}を', 'cây đinh'], ['{刺|さ}す', 'đâm vào']], 'Đóng cây đinh vào cho chắc.'],
  79: [[['{難色|なんしょく}を', 'sắc mặt khó'], ['{示|しめ}す', 'cho thấy']], 'Để lộ sắc mặt khó.'],
  80: [[['{二|に}の{足|あし}を', 'bước thứ hai', '', ''], ['{踏|ふ}む', 'giẫm']], 'Bước thứ hai cứ giậm tại chỗ.'],
  81: [[['{丸|まる}', 'nguyên cục'], ['{投|な}げ', 'ném']], 'Ném nguyên cục.'],
  82: [[['{抱|かか}え', 'ôm'], ['{込|こ}む', 'dồn vào trong']], 'Ôm hết vào người.'],
  83: [[['ボールを', 'quả bóng'], ['{持|も}つ', 'cầm']], 'Đang cầm quả bóng.'],
  84: [[['{巻|ま}き', 'cuộn'], ['{取|と}る', 'lấy']], 'Cuộn hết về tay mình.'],
  85: [[['{板|いた}', 'tấm ván'], ['{挟|ばさ}み', 'kẹp']], 'Bị kẹp giữa hai tấm ván.'],
  86: [[['しわ', 'nếp nhăn'], ['{寄|よ}せ', 'dồn lại']], 'Nếp nhăn dồn hết về một chỗ.'],
  87: [[['{尻|しり}', 'mông'], ['{拭|ぬぐ}い', 'lau']], 'Lau mông cho người khác.'],
  88: [[['{旗|はた}', 'lá cờ'], ['{振|ふ}り', 'phất', '', ''], ['{役|やく}', 'vai']], 'Vai người phất cờ đi đầu.'],
  89: [[['{橋|はし}', 'cây cầu'], ['{渡|わた}し', 'đưa qua']], 'Bắc cầu đưa bên này qua bên kia.'],
  90: [[['{手|て}が', 'tay'], ['{回|まわ}らない', 'không xoay tới', '', '']], 'Tay xoay không tới.'],
  91: [[['{後手|ごて}に', 'người đi sau', '', 'đối thủ'], ['{回|まわ}る', 'rơi vào phía', '', '']], 'Rơi vào phía đi sau.', 'Chơi cờ mà đi sau thì cứ phải đỡ theo. Đi trước là 先手.'],
  92: [[['{芋|いも}', 'củ khoai'], ['づる', 'dây leo'], ['{式|しき}', 'kiểu']], 'Kiểu dây khoai: củ này nối củ kia.'],
  93: [[['いたち', 'con chồn'], ['ごっこ', 'trò giả làm']], 'Trò trẻ con: thay nhau véo mu bàn tay, chồng lên mãi.'],
  94: [[['その{場|ば}', 'ngay lúc đó'], ['しのぎ', 'chịu cho qua', '凌']], 'Chịu cho qua ngay lúc đó.'],
  95: [[['{歯|は}', 'răng'], ['{止|ど}め', 'chặn'], ['をかける', 'gài vào']], 'Gài cục chèn cho bánh xe khỏi lăn.'],
  96: [[['{裏目|うらめ}に', 'mặt dưới con xúc xắc', '', ''], ['{出|で}る', 'ra']], 'Gieo xúc xắc, ra đúng mặt dưới.'],
  97: [[['{火|ひ}', 'lửa'], ['{消|け}し', 'dập']], 'Dập lửa.', 'Lính cứu hỏa ngày xưa cũng gọi là 火消し.'],
  98: [[['{支障|ししょう}を', 'thứ chắn ngang', '', 'chướng ngại'], ['きたす', 'làm xảy ra']], 'Có thứ chắn ngang đường.'],
  99: [[['{雪|ゆき}', 'tuyết'], ['だるま', 'tượng Đạt Ma tròn', '達磨'], ['{式|しき}', 'kiểu']], 'Kiểu người tuyết: lăn càng xa càng to.', 'Người Nhật thấy người tuyết tròn giống con lật đật Daruma.'],
  100: [[['{足|あし}', 'chân'], ['かせ', 'cái cùm']], 'Chân bị cùm lại.'],
  101: [[['{洗|あら}い', 'rửa'], ['{出|だ}す', 'cho lộ ra']], 'Rửa cho lộ ra.'],
  102: [[['{切|き}り', 'cắt', '', 'thiết diện'], ['{分|わ}ける', 'chia ra']], 'Cắt ra từng phần.'],
  103: [[['{齟齬|そご}', 'răng trên răng dưới lệch nhau', '', '']]],
  104: [[['{抜|ぬ}け', 'rớt mất'], ['{漏|も}れ', 'rò ra']], 'Chỗ thì rớt, chỗ thì rò.'],
  105: [[['ネック', 'cái cổ (tiếng Anh: neck)']]],
  106: [[['{属|ぞく}', 'thuộc về'], ['{人|じん}', 'người'], ['{化|か}', 'biến thành']], 'Biến thành việc của riêng một người.'],
  107: [[['{肝|きも}', 'lá gan']], 'Tiếng Việt cũng mượn lá gan để nói chuyện khác: *can đảm*, *gan dạ*.'],
  108: [[['{噛|か}み', 'nhai'], ['{砕|くだ}く', 'nghiền vụn']], 'Nhai nhỏ sẵn cho người ta dễ nuốt.'],
  109: [[['かい', 'gạt qua'], ['つまむ', 'nhón lấy', '摘', 'trích dẫn']], 'Nhón lấy vài miếng.'],
  110: [[['{要領|ようりょう}を', 'chỗ chính'], ['{得|え}ない', 'không nắm được']], 'Không nắm được chỗ chính.', '領 là cổ áo. Nắm đúng cổ áo thì nhấc được cả cái áo.'],
  111: [[['{腑|ふ}に', 'bụng dạ'], ['{落|お}ちない', 'không rơi xuống', '', '']], 'Lời nói không rơi xuống tới bụng.'],
  112: [[['{温度|おんど}', 'nhiệt độ', '', ''], ['{差|さ}', 'chênh lệch']], 'Nhiệt độ hai bên chênh nhau.'],
  113: [[['{水|みず}を', 'nước'], ['{差|さ}す', 'châm vào', '', '']], 'Đang sôi mà châm nước lạnh vào.'],
  114: [[['{耳|みみ}が', 'tai'], ['{痛|いた}い', 'đau']], 'Nghe mà đau tai.'],
  115: [[['お{茶|ちゃ}を', 'trà'], ['{濁|にご}す', 'làm cho đục']], 'Không biết pha trà nên khuấy đại cho đục.'],
  116: [[['{角|かど}が', 'góc nhọn'], ['{立|た}つ', 'dựng lên']], 'Góc nhọn chĩa ra.'],
  117: [[['{気|き}', 'lòng dạ', '', 'dũng khí'], ['{兼|が}ね', 'lo cả bên kia']], 'Lo luôn cho lòng dạ bên kia.'],
  118: [[['{腹|はら}を', 'bụng'], ['{割|わ}って', 'mở ra'], ['{話|はな}す', 'nói chuyện']], 'Mở bụng ra mà nói.', 'Tiếng Việt cũng nói *thật bụng*.'],
  119: [[['{顔|かお}を', 'mặt'], ['{立|た}てる', 'dựng cho đứng']], 'Dựng mặt người ta cho đứng vững.'],
  120: [[['{風|かぜ}', 'gió'], ['{通|とお}しが', 'đường đi qua'], ['いい', 'tốt']], 'Gió đi qua thông thoáng.'],
  121: [[['{段|だん}', 'bậc'], ['{取|ど}り', 'lấy']], 'Lấy sẵn từng bậc.'],
  122: [[['{臨機応変|りんきおうへん}', 'gặp lúc nào thì đổi theo lúc đó']], 'Giống *tùy cơ ứng biến*, chỉ khác chữ đầu: *lâm* là tới sát, như *lâm trận*.'],
  123: [[['{融通|ゆうずう}が', 'tan ra, chảy thông khắp nơi'], ['{利|き}く', 'dùng được']], 'Mềm như nước, vướng đâu cũng lách qua được.'],
  124: [[['{手|て}', 'tay'], ['{探|さぐ}り', 'dò tìm']], 'Lấy tay mà dò.'],
  125: [[['{汲|く}み', 'múc nước'], ['{取|と}る', 'lấy']], 'Múc nước dưới giếng lên.'],
  126: [[['{空|から}', 'rỗng'], ['{回|まわ}り', 'quay']], 'Bánh xe quay tít mà xe đứng yên.'],
  127: [[['{場数|ばかず}を', 'số lần ra trận', '', ''], ['{踏|ふ}む', 'bước qua']], 'Bước qua nhiều trận.'],
  128: [[['{伸|の}び', 'lớn lên'], ['しろ', 'phần chừa sẵn']], 'Gấu quần chừa sẵn cho trẻ lớn.'],
  129: [[['{腰|こし}が', 'hông'], ['{重|おも}い', 'nặng']], 'Hông nặng, nhấc không lên.'],
  130: [[['{足|あし}を', 'chân'], ['{引|ひ}っ{張|ぱ}る', 'kéo', '', '']], 'Níu chân người ta lại.'],
  131: [[['{足|あし}が', 'chân'], ['{出|で}る', 'thò ra']], 'Thò chân ra ngoài.'],
  132: [[['{元|もと}が', 'vốn', '', 'hoàn nguyên'], ['{取|と}れる', 'lấy lại được']], 'Lấy lại được phần vốn.'],
  133: [[['{割|わり}に', 'phần được chia'], ['{合|あ}わない', 'không khớp']], 'Phần được chia không khớp với công bỏ ra.'],
  134: [[['どんぶり', 'cái tô; ngày xưa là túi áo thợ'], ['{勘定|かんじょう}', 'tính tiền', '', '']], 'Thợ xưa nhét tiền vào túi, cần thì lấy, không ghi sổ.'],
  135: [[['{相|あい}', 'đặt cạnh nhau'], ['{見|み}', 'nhìn'], ['{積|つ}もり', 'cộng ra số']], 'Đặt các bản báo giá cạnh nhau.'],
  136: [[['{内|うち}', 'bên trong'], ['{訳|わけ}', 'giải ra', '', '']], 'Giải ra xem bên trong có gì.'],
  137: [[['{折|せっ}', 'bẻ'], ['{半|ぱん}', 'một nửa']], 'Bẻ làm đôi.'],
  138: [[['{雀|すずめ}の', 'chim sẻ'], ['{涙|なみだ}', 'nước mắt']], 'Nước mắt của con sẻ.'],
  139: [[['{概|がい}', 'nhìn chung'], ['{算|さん}', 'tính']], 'Tính ở mức nhìn chung.'],
  140: [[['{下駄|げた}を', 'guốc gỗ', '', ''], ['{履|は}かせる', 'cho mang vào']], 'Cho mang guốc cao vào.'],
  141: [[['ざっくり', 'tiếng chặt một nhát to']]],
  142: [[['ふわっと', 'nhẹ, bồng bềnh']]],
  143: [[['しっくり', 'vừa khít'], ['こない', 'không tới']], 'Cảm giác vừa khít mãi không tới.'],
  144: [[['ピンと', 'loé lên trong đầu'], ['こない', 'không tới']], 'Trong đầu không loé lên gì.'],
  145: [[['ちぐはぐ', 'hai thứ không thành cặp']], 'Như hai chiếc giày khác đôi.'],
  146: [[['まちまち', 'mỗi khu mỗi kiểu', '区々', '']], 'Viết bằng chữ Hán là 区々: mỗi khu mỗi kiểu.'],
  147: [[['うやむや', 'có à, không à', '有耶無耶']], 'Hỏi có hay không mà chẳng ai trả lời.'],
  148: [[['しれっと', 'mặt tỉnh như không']]],
  149: [[['とんとん', 'gõ cộc, cộc, đều đều'], ['{拍子|びょうし}', 'nhịp', '', 'nhịp phách']], 'Nhịp gõ đều, bước này gọi bước kia.'],
  150: [[['あわ', 'dịp'], ['よくば', 'nếu tốt']], 'Nếu gặp dịp tốt.'],
  // ---- lời thoại trong truyện ----
  151: [[['とは', 'rằng'], ['{言|い}わせ', 'để cho nói'], ['ない', 'không']], 'Không để cho anh nói rằng…'],
  152: [[['{水|みず}に', 'vào nước'], ['{流|なが}す', 'thả cho trôi']], 'Thả cho nước cuốn trôi.'],
  153: [[['{面目|めんぼく}が', 'thể diện'], ['{立|た}たない', 'không đứng được']], 'Cái thể diện không đứng nổi.'],
  154: [[['{強|つよ}', 'mạnh'], ['がる', 'làm ra vẻ']], 'Làm ra vẻ mạnh.'],
  155: [[['{悪|わる}く', 'một cách xấu'], ['{思|おも}わないで', 'đừng nghĩ']], 'Đừng nghĩ xấu về tôi.'],
  156: [[['{顔|かお}', 'mặt'], ['{向|む}け', 'hướng về'], ['できない', 'không thể']], 'Không thể quay mặt về phía người ta.'],
  157: [[['{恨|うら}み', 'giận, hận'], ['っこ', 'qua lại với nhau'], ['なし', 'không có']], 'Không có chuyện hận qua hận lại.'],
  158: [[['{恋|こい}しい', 'yêu tới mức mong được gặp']]],
  159: [[['{眼中|がんちゅう}に', 'ở trong mắt'], ['ない', 'không có']], 'Trong mắt không hề có.'],
  160: [[['{口|くち}', 'miệng'], ['{先|さき}', 'đầu, chót'], ['だけ', 'chỉ có']], 'Chỉ có ở đầu môi.'],
  161: [[['{綺麗|きれい}', 'đẹp', '', ''], ['{事|ごと}', 'chuyện']], 'Chuyện chỉ đẹp ở lời nói.'],
  162: [[['{気|き}が', 'lòng dạ', '', ''], ['{気|き}で', 'là lòng dạ của mình', '', ''], ['ない', 'không còn']], 'Lòng dạ không còn là lòng dạ của mình nữa.'],
  163: [[['かけがえの', 'cái để thay vào'], ['ない', 'không có']], 'Không có cái nào khác để thay vào.'],
  164: [[['{示|しめ}しが', 'cái để chỉ cho người khác noi theo'], ['つかない', 'không dính vào được', '付']], 'Không còn gì để người khác noi theo.'],
  165: [[['{丸|まる}く', 'cho tròn'], ['{収|おさ}まる', 'nằm gọn lại']], 'Mọi thứ nằm gọn thành một vòng tròn.'],
  166: [[['{借|か}りを', 'món nợ'], ['{作|つく}る', 'tạo ra']], 'Tự tạo ra một món nợ.'],
  167: [[['{口|くち}が', 'miệng'], ['{達者|たっしゃ}', 'thành thạo, giỏi']], 'Cái miệng rất thạo việc.'],
  168: [[['{濡|ぬ}れ', 'ướt'], ['{衣|ぎぬ}を', 'áo'], ['{着|き}せる', 'mặc cho']], 'Mặc cái áo ướt lên người khác.'],
  169: [[['{後|あと}の', 'phía sau, sau khi'], ['{祭|まつ}り', 'lễ hội']], 'Tới sau khi hội đã tan.'],
  170: [[['{無理|むり}', 'chuyện quá sức, vô lý', '', 'vô lý'], ['{強|じ}い', 'ép bằng sức', '', 'cưỡng ép']], 'Ép làm chuyện vô lý.'],
  171: [[['{長|なが}い', 'dài'], ['{目|め}で', 'bằng con mắt'], ['{見|み}る', 'nhìn']], 'Nhìn bằng con mắt dài.'],
  172: [[['{恩|おん}に', 'ơn'], ['{着|き}る', 'mặc vào người']], 'Mặc cái ơn đó lên người.'],
  173: [[['{感情|かんじょう}に', 'tình cảm, cảm xúc'], ['{流|なが}される', 'bị cuốn trôi']], 'Bị tình cảm cuốn trôi.'],
  174: [[['{夢|ゆめ}にも', 'ngay cả trong mơ'], ['{思|おも}わない', 'không nghĩ tới']], 'Ngay cả trong mơ cũng không nghĩ tới.'],
  175: [[['{筋|すじ}を', 'lý lẽ, đường ngay'], ['{通|とお}す', 'cho đi suốt tới cùng']], 'Giữ lý lẽ thông suốt từ đầu tới cuối.'],
  176: [[['{楽|たの}しんだ', 'đã vui'], ['もん', 'người (nói nhanh của もの)', '者'], ['{勝|が}ち', 'thắng']], 'Người nào vui thì người đó thắng.'],
  177: [[['{覚悟|かくご}が', 'biết trước và chấp nhận', '', '='], ['できている', 'đã xong rồi']], 'Phần chấp nhận trong lòng đã xong.', 'Tiếng Việt *giác ngộ* là hiểu ra; tiếng Nhật là hiểu và sẵn lòng nhận.'],
  178: [[['{今|いま}', 'bây giờ'], ['さら', 'thêm lần nữa', '更']], 'Bây giờ lại còn bày thêm.'],
  179: [[['{避|さ}けて', 'né'], ['{通|とお}れない', 'không đi qua được']], 'Không thể né mà đi qua.'],
  180: [[['くよくよ', '(tiếng tả) rầu rĩ mãi một chuyện'], ['する', 'làm']], 'Cứ rầu rĩ mãi.'],
  181: [[['お{手|て}', 'tay'], ['{上|あ}げ', 'giơ lên']], 'Giơ tay lên đầu hàng.'],
  182: [[['{埋|う}め', 'lấp'], ['{合|あ}わせ', 'cho khớp']], 'Lấp chỗ thiếu cho khớp.'],
  183: [[['{手|て}', 'tay'], ['{加|か}', 'thêm'], ['{減|げん}', 'bớt']], 'Thêm bớt sức tay cho vừa.'],
  184: [[['{気心|きごころ}が', 'tâm tính'], ['{知|し}れる', 'biết rõ']], 'Tâm tính của nhau đã rõ.'],
  185: [[['{弁解|べんかい}の', 'phân bua, chống chế', '', 'biện giải'], ['{余地|よち}も', 'khoảng trống còn lại'], ['ない', 'không có']], 'Không còn chỗ trống nào để phân bua.'],
  186: [[['ほんの', 'chỉ một chút'], ['{気持|きも}ち', 'tấm lòng', '', '']], 'Chỉ là một chút tấm lòng.'],
  187: [[['に', 'vì cái đó'], ['{免|めん}じて', 'miễn cho']], 'Vì người đó mà miễn cho.'],
  188: [[['{黙|だま}って', 'im lặng'], ['いられない', 'ở vậy không được']], 'Không ở yên mà im lặng được.'],
  189: [[['{目|め}に', 'ở con mắt'], ['{狂|くる}いは', 'sai lệch', '', ''], ['ない', 'không có']], 'Con mắt không hề lệch.'],
  190: [[['{後|うし}ろ', 'phía sau'], ['{盾|だて}', 'tấm khiên']], 'Tấm khiên đứng phía sau.'],
  191: [[['{譲|ゆず}る', 'lui lại, đưa phần mình cho người']]],
  192: [[['{猶予|ゆうよ}', 'khoảng thời gian được hoãn', '', 'do dự']], '', 'Tiếng Việt *do dự* là phân vân; tiếng Nhật là khoảng thời gian người ta hoãn cho mình.'],
  193: [[['{敵|てき}に', 'thành địch'], ['{回|まわ}す', 'xoay qua']], 'Xoay người ta qua phe địch.'],
  194: [[['{背|せ}に', 'lấy lưng'], ['{腹|はら}は', 'bụng'], ['かえられない', 'không đổi được', '替']], 'Không thể lấy bụng đổi cho lưng.'],
  195: [[['とぼける', 'làm mặt ngơ ngác']]],
  196: [[['{二|に}の', 'thứ hai'], ['{舞|まい}', 'điệu múa']], 'Điệu múa thứ hai, múa lại y người trước.'],
  197: [[['{見|み}て', 'có thấy'], ['{見|み}ぬ', 'mà không thấy'], ['ふり', 'làm như', '振']], 'Thấy rồi mà làm như không thấy.'],
  198: [[['{責|せ}める', 'bắt người ta nhận lỗi']]],
  199: [[['つき', 'dính theo', '付'], ['もの', 'thứ', '物']], 'Thứ dính theo, gỡ không ra.'],
  200: [[['もう{少|すこ}しの', 'thêm một chút'], ['{辛抱|しんぼう}', 'chịu đựng', '', '']], 'Chỉ còn một chút chịu đựng.'],
  201: [[['{恩|おん}', 'ơn'], ['{返|がえ}し', 'trả lại']], 'Trả lại cái ơn.'],
  202: [[['{代|だい}', 'thay cho'], ['{償|しょう}', 'đền']], 'Thứ phải đền thay vào.'],
  203: [[['{期待|きたい}を', 'sự mong chờ'], ['{裏切|うらぎ}る', 'phản bội', '', '']], 'Phản bội lòng mong chờ.'],
  204: [[['{合|あ}わせる', 'để giáp mặt'], ['{顔|かお}が', 'mặt'], ['ない', 'không có']], 'Không có mặt nào để giáp mặt.'],
  205: [[['{倍|ばい}', 'gấp đôi', '', ''], ['{返|がえ}し', 'trả lại']], 'Trả lại gấp đôi.'],
  206: [[['{一肌|ひとはだ}', 'một bên da, một bên vai trần', '', ''], ['{脱|ぬ}ぐ', 'cởi ra', '', '']], 'Tuột một bên áo để xắn vào làm.'],
  207: [[['やり', 'làm'], ['きれない', 'không hết, không trọn', '切']], 'Làm sao cũng không cho qua được.'],
  208: [[['{気|き}に', 'trong lòng', '', ''], ['かける', 'treo lên', '掛']], 'Treo trong lòng.'],
  209: [[['カッと', '(tiếng tả) bốc lên đánh phừng'], ['なる', 'thành ra']], 'Máu bốc lên đánh phừng.'],
  210: [[['{甘|あま}く', 'ngọt, dễ xơi'], ['{見|み}る', 'nhìn']], 'Nhìn thấy như đồ ngọt dễ ăn.'],
  211: [[['{矢面|やおもて}に', 'chỗ tên bay tới', '', ''], ['{立|た}つ', 'đứng']], 'Đứng ngay chỗ tên bay tới.'],
  212: [[['{縁|えん}を', 'duyên, mối dây'], ['{切|き}る', 'cắt']], 'Cắt mối dây nối hai người.'],
  213: [[['{踏|ふ}み', 'giẫm'], ['にじる', 'nghiến, chà']], 'Giẫm rồi chà cho nát.'],
  214: [[['{乗|の}り', 'trèo lên'], ['{越|こ}える', 'qua bên kia']], 'Trèo lên rồi qua được bên kia.'],
  215: [[['そっち', 'phía bên kia'], ['のけ', 'gạt ra']], 'Gạt qua phía bên kia.'],
  216: [[['けじめを', 'lằn ranh phân rõ'], ['つける', 'vạch ra', '付']], 'Vạch ra một lằn ranh rõ ràng.'],
  217: [[['{一生|いっしょう}を', 'cả đời', '', 'nhất sinh'], ['{棒|ぼう}に', 'cây gậy', '', ''], ['{振|ふ}る', 'vung']], 'Vung gậy một cái là cả đời đi tong.'],
  218: [[['よりを', 'chỗ xoắn của sợi dây'], ['{戻|もど}す', 'trả về như cũ']], 'Xoắn sợi dây lại như cũ.'],
  219: [[['{命|いのち}', 'mạng sống'], ['{拾|びろ}い', 'nhặt được', '', '']], 'Nhặt lại được cái mạng.'],
  220: [[['ふがい', 'sức vóc, cái đáng trông cậy'], ['ない', 'không có']], 'Không có chút gì đáng trông cậy.'],
  221: [[['{手|て}を', 'tay, cách làm'], ['{尽|つ}くす', 'dùng cho hết']], 'Dùng hết các cách trong tay.'],
  222: [[['{引|ひ}き', 'kéo'], ['ずる', 'lê sát đất']], 'Kéo lê sát mặt đất.'],
  223: [[['{身|み}に', 'vào thân mình'], ['しみる', 'ngấm vào']], 'Ngấm vào tận trong người.'],
  224: [[['{力|ちから}に', 'sức'], ['なる', 'thành ra']], 'Thành sức cho người ta.'],
  225: [[['{足|あし}を', 'chân'], ['{洗|あら}う', 'rửa']], 'Rửa chân, không quay lại chỗ bùn nữa.'],
  226: [[['{脱|だつ}', 'cởi ra', '', ''], ['{帽|ぼう}', 'cái nón', '', '']], 'Giở nón ra trước người ta.'],
  227: [[['{腹|はら}を', 'bụng'], ['くくる', 'buộc chặt']], 'Buộc chặt cái bụng lại, hết lung lay.'],
  228: [[['{筒|つつ}', 'cái ống', '', ''], ['{抜|ぬ}け', 'lọt qua']], 'Lọt thẳng qua ống, không giữ lại gì.'],
  229: [[['{朝|あさ}', 'buổi sáng'], ['{飯|めし}', 'cơm'], ['{前|まえ}', 'trước']], 'Xong trước cả bữa sáng.'],
  230: [[['{台|だい}', 'cái bệ, nền', '', ''], ['{無|な}し', 'không còn'], ['にする', 'làm cho']], 'Làm cho mất luôn cái nền.'],
  231: [[['{持|も}つ', 'có'], ['べきものは', 'thứ nên (có) là'], ['{友|とも}', 'bạn']], 'Thứ đời người nên có là bạn.'],
  232: [[['{苦肉|くにく}の', 'tự làm khổ thân mình', '', 'khổ nhục'], ['{策|さく}', 'kế']], 'Kế chịu khổ để thoát.', 'Chính là *khổ nhục kế* trong truyện Tam Quốc.'],
  233: [[['{取|と}り', 'lấy'], ['{返|かえ}しが', 'lại'], ['つかない', 'không thành được', '付']], 'Không lấy lại được nữa.'],
  234: [[['{穏便|おんびん}に', 'nhẹ nhàng, không ồn ào', '', ''], ['{済|す}ませる', 'cho xong']], 'Cho xong một cách nhẹ nhàng.'],
  235: [[['{言|い}い', 'nói'], ['{出|だ}したら', 'ra rồi thì'], ['{聞|き}かない', 'không nghe ai']], 'Nói ra rồi thì không nghe ai nữa.'],
  236: [[['{目|め}', 'mắt'], ['{先|さき}の', 'ngay phía trước'], ['{利益|りえき}', 'lợi', '', 'lợi ích']], 'Cái lợi nằm ngay trước mắt.'],
  237: [[['{逃|のが}す', 'để sổng mất'], ['{手|て}は', 'cách, nước đi'], ['ない', 'không có']], 'Không có nước đi nào là để sổng cả.'],
  238: [[['{重|おも}', 'nặng'], ['{荷|に}', 'hành lý', '', '']], 'Món hành lý nặng.'],
  239: [[['{吹|ふ}っ', 'thổi', '', ''], ['{切|き}れる', 'đứt ra']], 'Thổi một hơi là đứt hẳn.'],
  240: [[['{一皮|ひとかわ}', 'một lớp vỏ', '', ''], ['むける', 'bong ra']], 'Bong ra một lớp vỏ.'],
  241: [[['{一喜|いっき}', 'một lần mừng'], ['{一憂|いちゆう}', 'một lần lo']], 'Một mừng rồi lại một lo.'],
  242: [[['{事|こと}を', 'chuyện'], ['{荒|あら}', 'dữ, động', '', ''], ['{立|だ}てる', 'dựng lên']], 'Dựng cho sóng dữ lên.'],
  243: [[['{貸|か}し', 'cho mượn', '', ''], ['{借|か}り', 'đi mượn'], ['なし', 'không còn']], 'Cho mượn, đi mượn đều hết.'],
  244: [[['{思|おも}い', 'nỗi lòng'], ['{残|のこ}す', 'để sót lại'], ['ことはない', 'không có gì']], 'Không còn nỗi lòng nào để lại.'],
  245: [[['{肩|かた}の', 'trên vai'], ['{荷|に}が', 'món đang vác', '', ''], ['{下|お}りる', 'xuống khỏi']], 'Món đang vác đã xuống khỏi vai.'],
  246: [[['{巻|ま}き', 'cuốn'], ['{込|こ}む', 'vào trong']], 'Cuốn vào bên trong.'],
  247: [[['{二言|にごん}は', 'lời thứ hai, nói ngược lại', '', ''], ['ない', 'không có']], 'Không có lời thứ hai.'],
  248: [[['やむを', 'sự dừng lại, thôi đi'], ['{得|え}ない', 'không có được']], 'Muốn thôi cũng không thôi được.'],
  249: [[['{建|たて}', 'dựng lên'], ['{前|まえ}', 'phía trước']], 'Thứ dựng lên ở phía trước.'],
  250: [[['{肩|かた}を', 'vai'], ['{持|も}つ', 'nâng, giữ']], 'Nâng vai người ta lên.'],
};
