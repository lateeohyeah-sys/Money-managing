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
`;

/** Gỡ mặt thẻ ra từng mảnh: [[mảnh, nghĩa đen, chữ Hán gốc nếu thẻ viết bằng kana]…], rồi ghép lại thành nghĩa của thẻ. */
export const PARTS = {
  1: [[['かどうか', 'có hay không'], ['{次第|しだい}', 'thứ tự trước sau']], 'Cái đứng trước ra sao thì cái đứng sau theo vậy. Nên 次第 nghĩa là *còn tùy*.'],
  2: [[['より', 'dựa theo', '因'], ['けり', 'đuôi câu của tiếng Nhật xưa: "là vậy đó"']], 'Dựa theo từng cái mà ra khác nhau, xưa nay là vậy.'],
  3: [[['なく', 'không', '無'], ['はない', 'thì không phải', '無']], 'Hai lần *không* thành ra có, nhưng nói nhẹ: không phải là không được.'],
  4: [[['という', 'gọi là', '言'], ['ほど', 'mức, độ', '程'], ['じゃない', 'không phải']], 'Chưa tới cái *mức* để gọi như vậy.'],
  5: [[['できれば', 'nếu làm được'], ['{最悪|さいあく}', 'tệ nhất'], ['でも', 'thì cũng được']], 'Nói mức đẹp nhất trước, rồi nói luôn mức tệ nhất mình chịu được.'],
  6: [[['{蓋|ふた}', 'cái nắp nồi'], ['{開|あ}けてみないと', 'không mở ra thử thì'], ['わからない', 'không biết']], 'Chưa mở nắp thì chưa biết trong nồi có gì.'],
  7: [[['{私|わたし}の', 'của tôi'], ['{知|し}る', 'biết'], ['{限|かぎ}りでは', 'trong giới hạn']], 'Trong *giới hạn* những gì mình biết, ngoài chỗ đó thì mình không chắc.'],
  8: [[['{分|ぶん}', 'phần'], ['には', 'thì']], 'Chỉ trong *phần* đó thôi thì không sao. Ra ngoài phần đó là chuyện khác.'],
  9: [[['{兼|か}ね', 'lo cả hai bên một lúc'], ['{合|あ}い', 'khớp với nhau']], 'Giống người kiêm hai việc: lo bên này cũng phải khớp với bên kia.'],
  10: [[['{早|はや}くて', 'sớm thì'], ['{遅|おそ}くても', 'dù trễ cũng']], 'Hai đầu của khoảng thời gian: đầu sớm và đầu trễ.'],
  11: [[['って', 'lời vừa nói'], ['いう', 'gọi là', '言'], ['か', 'hay là']], 'Gọi vậy, hay là gọi sao ta: rút lại nửa lời để nói cho đúng hơn.'],
  12: [[['のは', 'chuyện đó thì'], ['わかる', 'tách ra thấy rõ, tức là hiểu', '分'], ['んですけど', 'nhưng mà']], 'Nhận phần hiểu trước, rồi mới nói chữ *nhưng*.'],
  13: [[['いい', 'tốt, ổn', '良'], ['として', 'coi như là'], ['{問題|もんだい}は', 'còn vấn đề là']], 'Gạt cái đã ổn qua một bên, chỉ thẳng vào cái chưa ổn.'],
  14: [[['{裏|うら}を', 'mặt trái'], ['{返|かえ}せば', 'nếu lật lại']], 'Lật tờ giấy lại, coi mặt sau viết gì.'],
  15: [[['だけの', 'chỉ của'], ['{話|はなし}', 'câu chuyện'], ['じゃなくて', 'không phải, mà còn']], 'Câu chuyện này không chỉ của một mình bên đó.'],
  16: [[['って{言|い}って', 'nói là'], ['も', 'thì cũng']], 'Nói là vậy thì cũng mới tới chừng này thôi.'],
  17: [[['{強|し}いて', 'ép'], ['{言|い}えば', 'nếu nói']], 'Bị *ép* thì mới nói, chứ thật ra không có gì to tát.'],
  18: [[['なら', 'nếu chỉ là'], ['まだ', 'còn'], ['しも', 'chữ nhấn mạnh cho まだ']], 'Nếu chỉ vậy thì *còn* đỡ, đằng này lại quá hơn.'],
  19: [[['かと', 'có phải là vậy không'], ['いって', 'nói', '言']], 'Nói vậy, nhưng đâu có nghĩa là phải làm ngược lại.'],
  20: [[['{言|い}われて', 'được người ta nói cho'], ['みれば', 'nhìn thử thì', '見']], 'Có người nói cho, mình nhìn lại mới thấy.'],
  21: [[['てから', 'sau khi'], ['じゃないと', 'nếu không phải thì']], 'Không phải *sau khi* xong việc đó thì chưa được.'],
  22: [[['このままだと', 'cứ y như thế này'], ['{下手|へた}', 'tay thấp, tức là vụng'], ['したら', 'nếu làm']], 'Lỡ tay làm *vụng* một cái là thành chuyện xấu nhất.'],
  23: [[['くらい', 'mức', '位'], ['なら', 'nếu đã'], ['いっそ', 'thà làm hẳn']], 'Nếu đã phải tới mức đó thì thà làm hẳn một lần cho xong.'],
  24: [[['とりあえず', 'cứ làm cái trước mắt đã'], ['{様子|ようす}を', 'dáng vẻ, tình hình'], ['{見|み}ながら', 'vừa nhìn']], 'Làm đã, vừa nhìn *dáng vẻ* của nó vừa sửa.'],
  25: [[['ここまで', 'tới tận đây'], ['{来|き}たら', 'đã tới rồi thì']], 'Đi tới tận đây rồi, quay lại còn mệt hơn đi tiếp.'],
  26: [[['あとは', 'phần sau, phần còn lại', '後'], ['{待|ま}ち', 'chờ']], 'Việc của mình hết rồi, phần còn lại chỉ là chờ.'],
  27: [[['から', 'từ'], ['{逆算|ぎゃくさん}', 'tính ngược']], 'Lấy ngày cuối làm gốc, đếm lùi về hôm nay.'],
  28: [[['たら', 'xong rồi thì'], ['{終|お}わり', 'hết'], ['じゃなくて', 'không phải, mà']], 'Xong bước đó chưa phải là *hết*, mới là bắt đầu.'],
  29: [[['{前提|ぜんてい}', 'điều đặt ra trước'], ['で', 'với']], 'Y như *tiền đề* trong tiếng Việt: coi điều đó là chắc rồi mới tính tiếp.'],
  30: [[['た', 'đã lỡ làm'], ['{手前|てまえ}', 'trước mặt mình']], 'Đã làm vậy ngay *trước mặt* người ta, giờ rút lại thì mất mặt.'],
  31: [[['うまく', 'cho khéo', '上手'], ['{言|い}えない', 'không nói được']], 'Trong đầu có ý rồi, mà chưa tìm ra lời cho khéo.'],
  32: [[['という', 'như vậy'], ['{理解|りかい}で', 'cách hiểu'], ['{合|あ}ってますか', 'có khớp không']], 'Đưa cách mình hiểu ra, hỏi xem có *khớp* với ý họ không.'],
  33: [[['{話|はなし}が', 'câu chuyện'], ['{逸|そ}れる', 'trượt ra khỏi đường']], 'Câu chuyện đang đi thẳng thì rẽ ra ngoài một chút.'],
  34: [[['{結論|けつろん}', 'kết luận'], ['から', 'từ'], ['{言|い}うと', 'nói']], 'Nói bắt đầu *từ* kết luận, lý do để sau.'],
  35: [[['から', 'từ phía'], ['して', 'mà'], ['みれば', 'nếu nhìn', '見']], 'Bước sang chỗ người đó đứng, *từ* đó mà nhìn.'],
  36: [[['{誤解|ごかい}', 'hiểu sai'], ['のないように', 'để không có', '無'], ['{言|い}っておくと', 'nói sẵn ra']], '*Ngộ* là nhầm như trong *ngộ nhận*. Nói sẵn ra để không ai hiểu nhầm.'],
  37: [[['までは', 'tới chỗ đó thì'], ['できるんですけど', 'làm được, nhưng']], 'Vạch rõ chỗ mình làm được dừng ở đâu, rồi mới nhờ phần sau.'],
  38: [[['た', 'đã'], ['つもり', 'tính sẵn trong đầu', '積']], 'Trong đầu thì coi như làm rồi, ngoài đời thì chưa.'],
  39: [[['なんだかんだ', 'nào là cái này, nào là cái kia', '何'], ['{言|い}って', 'nói']], 'Nói này nói nọ một hồi thì cuối cùng cũng vậy.'],
  40: [[['そもそも', 'ngay từ gốc'], ['{話|はなし}', 'chuyện']], 'Quay về cái gốc của chuyện, trước khi bàn mấy cái ngọn.'],
  41: [[['どっちに', 'về phía nào'], ['{転|ころ}んでも', 'dù có ngã']], 'Ngã về bên nào thì kết quả cũng vậy, nên cứ làm.'],
  42: [[['となると', 'đã thành ra vậy thì'], ['{話|はなし}は', 'câu chuyện'], ['{別|べつ}', 'khác']], '*Biệt* là khác như trong *khác biệt*. Tới mức đó thì là câu chuyện khác.'],
  43: [[['その', 'cái đó'], ['{分|ぶん}', 'phần']], 'Mất phần này thì được đúng chừng đó ở phần kia.'],
  44: [[['{言|い}うのは', 'việc nói thì'], ['{簡単|かんたん}', 'đơn giản']], '*Giản đơn* đọc ngược lại chính là *đơn giản*.'],
  45: [[['だけが', 'chỉ một mình'], ['{悪|わる}い', 'xấu, có lỗi'], ['わけじゃなくて', 'không có lẽ đó, mà', '訳']], 'Không có lý nào chỉ một mình bên đó sai.'],
  46: [[['{万|まん}が{一|いち}', 'một trên mười nghìn'], ['ときのために', 'để dành cho lúc đó']], 'Tiếng Việt cũng có *vạn nhất*: vạn lần mới có một, nhưng vẫn phòng.'],
  47: [[['そこまで', 'tới tận mức đó'], ['なくて', 'không cần', '無'], ['{大丈夫|だいじょうぶ}', 'vững, không sao']], '*Đại trượng phu* là người đàn ông vững vàng. Từ chữ *vững* đó mà thành "không sao đâu".'],
  48: [[['{損|そん}は', 'phần thiệt'], ['ない', 'không có', '無']], 'Không có *tổn thất* gì, nên cứ làm thử.'],
  49: [[['くらいの', 'chừng đó thôi', '位'], ['{気持|きも}ち', 'cái cảm giác mình giữ trong lòng'], ['で', 'với']], 'Giữ trong lòng cái cảm giác nhẹ chừng đó thôi.'],
  50: [[['どうせ', 'đằng nào cũng vậy'], ['なら', 'nếu đã']], 'Đằng nào cũng phải làm, vậy thì làm kiểu tốt hơn.'],
  51: [[['{前|まえ}', 'phía trước'], ['{倒|だお}し', 'làm cho đổ']], 'Đẩy cả hàng việc cho *đổ về phía trước*: ngày làm tới sớm hơn.'],
  52: [[['{滞|とどこお}る', 'ứ lại, không chảy']], 'Chính là chữ *trệ* trong *đình trệ*.'],
  53: [[['{目処|めど}が', 'chỗ mắt nhắm tới'], ['{立|た}つ', 'đứng lên, dựng lên']], 'Cái đích đã dựng lên trước mắt, nhìn thấy được rồi.'],
  54: [[['{軌道|きどう}に', 'đường ray, đường bay'], ['{乗|の}る', 'lên']], 'Đã lên được *quỹ đạo* rồi thì cứ thế mà chạy.'],
  55: [[['{頭|あたま}', 'đầu'], ['{打|う}ち', 'đập, đụng']], 'Đầu đụng trần, hết chỗ để lên nữa.'],
  56: [[['{見切|みき}り', 'nhìn rồi cắt: thôi không chờ nữa'], ['{発車|はっしゃ}', 'cho xe chạy']], 'Cắt ngang, không chờ khách nữa, cho xe chạy luôn.'],
  57: [[['{綱|つな}', 'sợi dây lớn'], ['{渡|わた}り', 'đi qua']], 'Đi qua bên kia chỉ bằng một sợi dây.'],
  58: [[['{大|おお}', 'to, lớn'], ['{詰|づ}め', 'dồn tới tận cùng']], 'Dồn tới chỗ cuối cùng: màn lớn khép lại vở kịch.'],
  59: [[['{棚|たな}', 'cái kệ'], ['{上|あ}げ', 'đưa lên']], 'Đưa lên kệ cất: chưa bỏ, nhưng cũng không đụng tới.'],
  60: [[['{白紙|はくし}に', 'tờ giấy trắng'], ['{戻|もど}す', 'trả về chỗ cũ']], 'Trả về tờ giấy trắng, coi như chưa viết chữ nào.'],
  61: [[['たたき', 'đập, gõ', '叩'], ['{台|だい}', 'cái bệ']], 'Cái bệ để mọi người gõ lên, tức là bản nháp đưa ra cho người ta góp ý.'],
  62: [[['すり', 'cọ, mài', '擦'], ['{合|あ}わせる', 'làm cho khớp']], '*Sát* như trong *ma sát*: cọ qua cọ lại cho hai mặt khớp nhau.'],
  63: [[['{落|お}とし', 'thả rơi xuống'], ['どころ', 'chỗ', '処']], 'Đang lơ lửng thì phải có *chỗ để đáp xuống*, nơi cả hai cùng chịu được.'],
  64: [[['{歩|あゆ}み', 'bước'], ['{寄|よ}る', 'lại gần']], 'Mỗi bên bước lại gần một bước. Tiếng Việt cũng có *nhượng bộ* là nhường một bước.'],
  65: [[['{平行線|へいこうせん}を', 'đường song song'], ['たどる', 'lần theo']], '*Bình hành* như trong *hình bình hành*. Đi theo hai đường song song thì mãi không gặp nhau.'],
  66: [[['{堂々|どうどう}', 'nhà thờ Phật'], ['{巡|めぐ}り', 'đi vòng quanh']], 'Ngày xưa người ta đi vòng quanh ngôi chùa để cầu nguyện, vòng nào cũng về lại chỗ cũ.'],
  67: [[['{煮|に}', 'nấu'], ['{詰|つ}まる', 'dồn đặc lại']], 'Nấu cạn tới khi chỉ còn phần cốt.'],
  68: [[['{蒸|む}し', 'hấp'], ['{返|かえ}す', 'làm lại lần nữa']], '*Chưng* như trong *bánh chưng*. Món nguội rồi mà đem hấp lại.'],
  69: [[['{詰|つ}める', 'nhét cho kín']], 'Nhét kín mấy chỗ còn hở: bàn nốt từng chi tiết.'],
  70: [[['{線|せん}', 'đường kẻ'], ['{引|び}き', 'kéo']], 'Kéo một đường kẻ, giống *giới tuyến*: bên này của mình, bên kia của họ.'],
  71: [[['{根|ね}', 'rễ cây'], ['{回|まわ}し', 'làm vòng quanh']], 'Trước khi dời cây, người ta đào vòng quanh và chăm bộ rễ cho cây khỏi chết.'],
  72: [[['{打|だ}', 'gõ'], ['{診|しん}', 'khám']], 'Bác sĩ gõ nhẹ để khám: thử phản ứng trước khi nói chính thức.'],
  73: [[['{裏|うら}', 'mặt sau'], ['{付|づ}け', 'gắn vào']], 'Gắn thêm một lớp ở mặt sau cho chắc.'],
  74: [[['{鶴|つる}の', 'con hạc'], ['{一声|ひとこえ}', 'một tiếng kêu']], 'Đám chim nhỏ ồn ào, hạc kêu một tiếng là im hết.'],
  75: [[['{持|も}ち', 'cầm theo'], ['{帰|かえ}る', 'về']], '*Quy* là về như trong *vu quy*. Cầm chuyện này về công ty rồi trả lời sau.'],
  76: [[['{見|み}', 'nhìn theo'], ['{送|おく}る', 'tiễn đi']], 'Đứng nhìn chuyến tàu đi mà không lên.'],
  77: [[['ダメ', 'ô vô ích trong cờ vây', '駄目'], ['{元|もと}', 'gốc, lúc ban đầu']], 'Nói đủ là ダメでもともと: hỏng thì cũng y như lúc đầu, có mất gì đâu.'],
  78: [[['{釘|くぎ}を', 'cái đinh'], ['{刺|さ}す', 'đâm vào']], 'Đóng thêm cây đinh cho khỏi xê dịch, tức là dặn thêm một câu cho chắc.'],
  79: [[['{難色|なんしょく}を', 'sắc mặt khó'], ['{示|しめ}す', 'cho thấy']], 'Miệng chưa nói không, nhưng *sắc mặt* đã cho thấy là khó.'],
  80: [[['{二|に}の{足|あし}を', 'bước chân thứ hai'], ['{踏|ふ}む', 'giẫm']], 'Bước thứ nhất đã đi, bước thứ hai cứ giậm tại chỗ.'],
  81: [[['{丸|まる}', 'nguyên cục'], ['{投|な}げ', 'ném']], 'Ném nguyên cục, không bẻ ra, không chỉ dẫn gì.'],
  82: [[['{抱|かか}え', 'ôm'], ['{込|こ}む', 'dồn vào trong']], '*Bão* như trong *hoài bão* là ôm trong lòng. Ở đây ôm hết việc vào người.'],
  83: [[['ボールを', 'quả bóng'], ['{持|も}つ', 'cầm']], 'Bóng đang ở tay ai thì người đó phải ném đi.'],
  84: [[['{巻|ま}き', 'cuộn'], ['{取|と}る', 'lấy']], 'Cuộn hết mớ dây đang rối về tay mình.'],
  85: [[['{板|いた}', 'tấm ván'], ['{挟|ばさ}み', 'kẹp']], 'Bị kẹp giữa hai tấm ván, bên nào cũng ép.'],
  86: [[['しわ', 'nếp nhăn', '皺'], ['{寄|よ}せ', 'dồn về một phía']], 'Vuốt chỗ này cho phẳng thì nếp nhăn dồn sang chỗ khác.'],
  87: [[['{尻|しり}', 'mông'], ['{拭|ぬぐ}い', 'lau']], 'Nghĩa đen là lau mông cho người khác. Nghe hơi thô, nên đừng nói trước mặt khách.'],
  88: [[['{旗|はた}', 'lá cờ'], ['{振|ふ}り', 'phất'], ['{役|やく}', 'vai']], 'Vai người phất cờ, giống hướng dẫn viên cầm cờ cho đoàn đi theo.'],
  89: [[['{橋|はし}', 'cây cầu'], ['{渡|わた}し', 'đưa qua']], 'Bắc cầu đưa bên này qua gặp bên kia.'],
  90: [[['{手|て}が', 'tay'], ['{回|まわ}らない', 'không xoay tới được']], 'Có hai tay thôi, xoay không kịp tới việc đó.'],
  91: [[['{後手|ごて}に', 'người đi sau'], ['{回|まわ}る', 'chuyển sang']], 'Trong cờ, ai đi trước là 先手 (tiên thủ), đi sau là 後手 (hậu thủ) nên cứ phải chạy theo đỡ.'],
  92: [[['{芋|いも}', 'củ khoai'], ['づる', 'dây leo', '蔓'], ['{式|しき}', 'kiểu']], 'Kiểu dây khoai: kéo một sợi, củ này nối củ kia trồi lên.'],
  93: [[['いたち', 'con chồn', '鼬'], ['ごっこ', 'trò chơi giả làm']], 'Tên một trò của trẻ con ngày xưa: hai đứa thay nhau véo mu bàn tay, chồng lên mãi không có hồi kết.'],
  94: [[['その{場|ば}', 'chỗ đó, lúc đó'], ['しのぎ', 'chịu cho qua', '凌']], 'Chỉ cần qua được *ngay lúc đó*, chuyện sau tính sau.'],
  95: [[['{歯|は}', 'răng'], ['{止|ど}め', 'chặn'], ['をかける', 'gài vào']], 'Gài cục chèn cho bánh xe khỏi lăn.'],
  96: [[['{裏目|うらめ}に', 'mặt dưới của con xúc xắc'], ['{出|で}る', 'ra']], 'Mong ra mặt trên, ai ngờ ra đúng mặt ngược lại.'],
  97: [[['{火|ひ}', 'lửa'], ['{消|け}し', 'dập tắt']], 'Lính cứu hỏa ngày xưa cũng gọi là 火消し.'],
  98: [[['{支障|ししょう}を', 'thứ chắn ngang'], ['きたす', 'làm cho xảy tới', '来']], '*Chướng* như trong *chướng ngại*. Có thứ chắn đường nên việc không đi tới được.'],
  99: [[['{雪|ゆき}', 'tuyết'], ['だるま', 'tượng Đạt Ma', '達磨'], ['{式|しき}', 'kiểu']], 'Người Nhật gọi người tuyết là *Đạt Ma bằng tuyết*, vì tròn như con lật đật Daruma. Lăn càng xa càng to.'],
  100: [[['{足|あし}', 'chân'], ['かせ', 'cái cùm', '枷']], 'Chân bị cùm thì muốn đi nhanh cũng không được.'],
  101: [[['{洗|あら}い', 'rửa'], ['{出|だ}す', 'cho ra ngoài']], 'Rửa cho đất cát trôi đi, thứ cần tìm lộ ra hết.'],
  102: [[['{切|き}り', 'cắt'], ['{分|わ}ける', 'chia ra']], 'Cắt ra từng phần rồi coi phần nào có lỗi.'],
  103: [[['{齟齬|そご}', 'răng trên răng dưới không khớp']], 'Cả hai chữ đều có bộ 歯 (răng). Hàm vênh thì nhai không được, ý vênh thì nói không khớp.'],
  104: [[['{抜|ぬ}け', 'rớt mất'], ['{漏|も}れ', 'rò ra']], 'Hai kiểu sót: rớt hẳn ra, hoặc rò từ từ.'],
  105: [[['ネック', 'cái cổ (tiếng Anh: neck)']], 'Nói gọn của *bottleneck*, cổ chai. Chỗ hẹp nhất quyết định cả chai chảy nhanh hay chậm.'],
  106: [[['{属|ぞく}', 'thuộc về'], ['{人|じん}', 'người'], ['{化|か}', 'hoá thành']], 'Việc hoá thành *của riêng một người*. Người đó nghỉ là kẹt.'],
  107: [[['{肝|きも}', 'lá gan']], 'Người Việt cũng dùng gan để nói chuyện khác: *can đảm*, *gan dạ*. Người Nhật coi gan là chỗ cốt tử.'],
  108: [[['{噛|か}み', 'nhai'], ['{砕|くだ}く', 'nghiền vụn']], 'Nhai nhỏ sẵn cho người ta dễ nuốt.'],
  109: [[['かい', 'cào, gạt', '掻'], ['つまむ', 'nhón lấy', '摘']], 'Nhón lấy vài miếng ngon, tức là *trích* ra mấy ý chính.'],
  110: [[['{要領|ようりょう}を', 'chỗ nắm được là nắm được cả cái áo'], ['{得|え}ない', 'không có được']], '*Yếu lĩnh* là chỗ chính. Nghe hoài mà không nắm được chỗ chính nằm đâu.'],
  111: [[['{腑|ふ}に', 'bụng dạ'], ['{落|お}ちない', 'không rơi xuống']], '*Phủ* như trong *lục phủ ngũ tạng*. Nuốt chưa trôi xuống bụng, nên chưa thấy thông.'],
  112: [[['{温度|おんど}', 'nhiệt độ'], ['{差|さ}', 'chênh lệch']], 'Cùng một chuyện mà lòng người này nóng, lòng người kia nguội.'],
  113: [[['{水|みず}を', 'nước'], ['{差|さ}す', 'châm thêm vào']], 'Nồi đang sôi mà châm nước lạnh vào thì tắt sôi.'],
  114: [[['{耳|みみ}が', 'tai'], ['{痛|いた}い', 'đau']], 'Lời nói trúng chỗ yếu của mình nên lọt vào tai là đau.'],
  115: [[['お{茶|ちゃ}を', 'trà'], ['{濁|にご}す', 'làm cho đục']], 'Người không biết pha trà đúng phép cứ khuấy đại cho đục, trông giống trà là được.'],
  116: [[['{角|かど}が', 'góc nhọn'], ['{立|た}つ', 'dựng lên']], 'Lời nói có góc nhọn thì đụng vào ai cũng đau.'],
  117: [[['{気|き}', 'cảm giác, lòng dạ'], ['{兼|が}ね', 'lo thêm cho cả bên kia']], 'Lo luôn cả lòng dạ người ta, nên đâm ra ngại.'],
  118: [[['{腹|はら}を', 'bụng'], ['{割|わ}って', 'mổ ra'], ['{話|はな}す', 'nói chuyện']], 'Mở bụng cho nhau thấy. Tiếng Việt cũng nói *thật bụng*.'],
  119: [[['{顔|かお}を', 'mặt'], ['{立|た}てる', 'dựng cho đứng']], 'Giữ cho *mặt mũi* người ta đứng vững, đừng để mất mặt.'],
  120: [[['{風|かぜ}', 'gió'], ['{通|とお}しが', 'đường đi qua'], ['いい', 'tốt', '良']], 'Phòng *thông gió* thì dễ thở. Công ty mà lời nói đi lại được cũng vậy.'],
  121: [[['{段|だん}', 'bậc, từng bước'], ['{取|ど}り', 'lấy']], 'Lấy sẵn từng bậc: bước nào trước, bước nào sau.'],
  122: [[['{臨機|りんき}', 'gặp lúc nào'], ['{応変|おうへん}', 'thì đổi theo lúc đó']], 'Gần như y nguyên *tùy cơ ứng biến* của tiếng Việt, chỉ khác chữ đầu.'],
  123: [[['{融通|ゆうずう}が', 'tan ra, chảy thông khắp nơi'], ['{利|き}く', 'dùng được, có tác dụng']], 'Người có sẵn cái *mềm như nước* đó: vướng đâu cũng lách qua được, nên là linh động.'],
  124: [[['{手|て}', 'tay'], ['{探|さぐ}り', 'dò tìm']], '*Thám* như trong *thám tử*. Không thấy gì nên lấy tay mà dò.'],
  125: [[['{汲|く}み', 'múc nước'], ['{取|と}る', 'lấy']], 'Ý người ta nằm sâu như nước giếng, mình phải tự múc lên.'],
  126: [[['{空|から}', 'rỗng, không có gì'], ['{回|まわ}り', 'quay']], 'Bánh xe quay tít mà không bám đường, xe đứng yên.'],
  127: [[['{場数|ばかず}を', 'số lần ra trận'], ['{踏|ふ}む', 'bước qua']], 'Mỗi lần ra trận là một bước chân. Bước nhiều thì hết run.'],
  128: [[['{伸|の}び', 'dài ra, lớn lên'], ['しろ', 'phần chừa sẵn', '代']], 'Phần chừa sẵn để còn lớn thêm, như gấu quần chừa cho trẻ con.'],
  129: [[['{腰|こし}が', 'eo, hông'], ['{重|おも}い', 'nặng']], 'Muốn đứng dậy làm thì phải nhấc hông lên trước. Hông nặng quá nên ngồi mãi.'],
  130: [[['{足|あし}を', 'chân'], ['{引|ひ}っ{張|ぱ}る', 'kéo căng']], 'Người khác đang chạy mà mình níu chân họ lại.'],
  131: [[['{足|あし}が', 'chân'], ['{出|で}る', 'thò ra']], 'Tiền là cái chăn, chi tiêu là cái chân. Chân dài hơn chăn thì thò ra.'],
  132: [[['{元|もと}が', 'gốc, tiền vốn'], ['{取|と}れる', 'lấy lại được']], 'Lấy lại được phần gốc đã bỏ ra, từ đó trở đi là lời.'],
  133: [[['{割|わり}に', 'phần được chia'], ['{合|あ}わない', 'không khớp']], 'Công bỏ ra và phần được chia không khớp nhau.'],
  134: [[['どんぶり', 'túi áo thợ, cũng là cái tô', '丼'], ['{勘定|かんじょう}', 'tính tiền']], 'Thợ ngày xưa nhét tiền vào cái túi trước bụng gọi là どんぶり, cần thì thò tay lấy, chẳng ghi sổ.'],
  135: [[['{相|あい}', 'cùng nhau, đặt cạnh nhau'], ['{見|み}', 'nhìn'], ['{積|つ}もり', 'cộng dồn, ước tính']], '見積もり là nhìn rồi cộng ra giá. Thêm *tương* ở đầu là đặt nhiều bản giá cạnh nhau mà so.'],
  136: [[['{内|うち}', 'bên trong'], ['{訳|わけ}', 'lẽ, phần giải ra']], 'Giải ra cho thấy bên *trong* con số tổng có những gì.'],
  137: [[['{折|せっ}', 'bẻ, gập'], ['{半|ぱん}', 'một nửa']], 'Bẻ đôi, mỗi bên một nửa.'],
  138: [[['{雀|すずめ}の', 'chim sẻ'], ['{涙|なみだ}', 'nước mắt']], 'Con sẻ đã nhỏ, nước mắt của nó thì được bao nhiêu.'],
  139: [[['{概|がい}', 'nhìn chung'], ['{算|さん}', 'tính']], '*Khái* như trong *khái quát*. Tính ở mức nhìn chung, chưa cần từng đồng.'],
  140: [[['{下駄|げた}を', 'guốc gỗ'], ['{履|は}かせる', 'cho mang vào chân']], 'Mang guốc cao vào thì người lùn cũng thành cao.'],
  141: [[['ざっくり', 'tiếng chặt mạnh một nhát']], 'Chặt một nhát to thì được miếng to, chưa đều nhưng nhanh.'],
  142: [[['ふわっと', 'dáng nhẹ, bồng bềnh như bông']], 'Nắm vào không thấy gì chắc trong tay.'],
  143: [[['しっくり', 'vừa khít'], ['こない', 'không tới', '来']], 'Cái cảm giác *vừa khít* đó mãi chưa tới.'],
  144: [[['ピンと', 'loé lên một cái trong đầu'], ['こない', 'không tới', '来']], 'Nghe xong mà trong đầu không có gì *loé lên*.'],
  145: [[['ちぐはぐ', 'hai thứ không thành một cặp']], 'Như mang hai chiếc giày khác đôi.'],
  146: [[['まちまち', 'mỗi khu mỗi kiểu', '区々']], 'Viết bằng chữ Hán là 区々: chia ra từng *khu*, khu nào theo kiểu khu đó.'],
  147: [[['うやむや', 'có à, không à', '有耶無耶']], 'Hữu là có, vô là không. Hỏi *có hay không* mà chẳng ai trả lời cho rõ.'],
  148: [[['しれっと', 'mặt tỉnh như không']], 'Chỉ có kana, không có gốc chữ Hán rõ ràng. Nhớ bằng cái mặt trong hình là nhanh nhất.'],
  149: [[['とんとん', 'tiếng gõ đều: cộc, cộc'], ['{拍子|びょうし}', 'nhịp phách']], 'Việc chạy đều theo *nhịp*, bước này gọi bước kia.'],
  150: [[['あわ', 'dịp, khoảng hở'], ['よくば', 'nếu tốt', '良']], 'Ngày xưa là "nếu gặp dịp tốt". Giờ là: may thì được thêm.'],
};
