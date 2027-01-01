// Vì sao app dạy theo kiểu này: mỗi lựa chọn đi kèm nghiên cứu làm căn cứ.
// Đây là file duy nhất có đường dẫn ra ngoài; người dùng tự bấm mới mở.
export const SCIENCE = [
  {
    title: 'Tự nhớ ra, ở nhiều ngày khác nhau',
    text: 'Trong một thí nghiệm, nhớ đúng một lần ở mỗi buổi trong ba buổi cách nhau thì một tuần sau còn nhớ 68%. Nhớ đúng ba lần liền trong một buổi thì chỉ còn 26%. Vì vậy app bắt bạn nói ra trước khi lật, và hỏi lại vào hôm khác chứ không nhồi thêm trong hôm nay.',
    links: [
      ['Rawson và Dunlosky, bài tổng quan về successive relearning', 'https://journals.sagepub.com/doi/full/10.1177/09637214221100484'],
      ['Higham và cộng sự, thử trong lớp học thật', 'https://eprints.soton.ac.uk/449677/1/Higham_et_al._in_press_JEdPsych.pdf'],
    ],
  },
  {
    title: 'Ôn lại sau một giấc ngủ',
    text: 'Học, ngủ, rồi ôn lại thì ôn nhanh hơn và giữ được lâu hơn so với học và ôn trong cùng một ngày. Vì vậy thẻ mới luôn được hỏi lại vào ngày mai, không phải tối nay.',
    links: [['Mazza và cộng sự 2016', 'https://www.psychologicalscience.org/news/releases/sleep-makes-relearning-faster-and-longer-lasting.html']],
  },
  {
    title: 'Khoảng cách ôn giãn dần, tính riêng cho từng thẻ',
    text: 'Khoảng nghỉ tốt nhất tuỳ vào việc bạn muốn nhớ bao lâu. App dùng FSRS-6, mô hình trí nhớ mở mà Anki đang dùng, để đoán lúc nào bạn sắp quên và chỉ hỏi vào lúc đó.',
    links: [
      ['Cepeda và cộng sự 2008', 'https://pubmed.ncbi.nlm.nih.gov/19076480/'],
      ['So sánh các thuật toán ôn tập trên dữ liệu người dùng Anki', 'https://expertium.github.io/Benchmark.html'],
    ],
  },
  {
    title: 'Không học các thẻ gần nghĩa cùng lúc',
    text: 'Học một loạt từ gần nghĩa trong cùng buổi gây lẫn nhiều hơn. Mỗi bộ xếp theo ý giống nhau, nên app trộn lại: 141 trên 147 cặp dễ lẫn ở bộ công sở nằm cách nhau từ hai tầng trở lên, còn mỗi tầng gom các thẻ dùng chung trong một câu nói thật. Khi đã thuộc cả hai, bài Phân biệt mới đặt chúng cạnh nhau.',
    links: [
      ['Nakata và Suzuki 2019', 'https://www.cambridge.org/core/product/F58BA8D70385603B9C42E408BFCB8A10'],
      ['Tinkham 1994, nhóm theo hoàn cảnh dễ học hơn nhóm theo nghĩa', 'https://ideals.illinois.edu/items/19069'],
    ],
  },
  {
    title: 'Hán Việt làm chỗ bám, nhưng phải hiểu nó trước',
    text: 'Người Việt nghĩ tới nghĩa của từ Nhật chủ yếu qua tiếng Việt, nên từ nào có âm Hán Việt quen tai thì dịch nhanh hơn. Cách này hợp nhất khi đã qua sơ cấp. Hai chỗ phải cẩn thận: âm Hán Việt nghe lạ thì không giúp được gì, và khoảng 40 tới 50% từ hai chữ Hán không khớp nghĩa. Vì vậy app luôn kèm nghĩa thuần Việt với một từ quen có chữ đó, âm nào lạ tai thì không hiện trên thẻ, và báo rõ từ nào lệch nghĩa. Chưa tìm thấy nghiên cứu nào đo người Việt bớt được bao nhiêu giờ học.',
    links: [
      ['Hoang và Tamaoka 2021, 38 người Việt trình độ trung và cao cấp', 'https://koidekinen.org/archives/research/2021-hoangtamaoka'],
      ['Matsuda và cộng sự 2008, so nghĩa khoảng 4.000 từ hai chữ Hán', 'https://ndlsearch.ndl.go.jp/books/R000000004-I9584229'],
      ['Phan, Michiue và Hiruma 2022', 'https://ir.library.osaka-u.ac.jp/repo/ouka/all/87567/ffle_05_055.pdf'],
    ],
  },
  {
    title: 'Gỡ từng chữ, rồi ghép lại',
    text: 'Biết hình ảnh gốc của một thành ngữ thì nhớ nó tốt hơn là học thuộc cả cụm. Tách chữ Hán thành các phần có nghĩa cũng giúp sau một tháng còn nhớ nhiều hơn. Vì vậy mỗi thẻ đều nói từng mảnh nghĩa là gì, rồi ghép lại thành nghĩa đen để bạn thấy nghĩa đang dùng từ đâu ra.',
    links: [
      ['Boers và cộng sự, nghĩa gốc của thành ngữ', 'https://core.ac.uk/download/492563126.pdf'],
      ['Nghiên cứu về tách chữ Hán, JALT Journal', 'https://jalt-publications.org/sites/default/files/pdf-article/jj-20.2-art4.pdf'],
    ],
  },
  {
    title: 'Nhìn thấy chỗ lên giọng, hạ giọng',
    text: 'Khi luyện nghe cao độ tiếng Nhật, nhóm được xem ký hiệu vẽ giọng cao thấp tiến bộ cả ở từ đã luyện lẫn từ mới. Xét chung, các cách luyện trong nghiên cứu này không hơn kém nhau rõ rệt, nên app chỉ thêm một dòng ở trang của từng thẻ để bạn vừa nghe vừa nhìn, không chấm điểm.',
    links: [['Hirata và cộng sự 2024', 'https://www.cambridge.org/core/product/AB2195C963F348823C8175220F9F9EA1']],
  },
  {
    title: 'Đoán trước khi xem nghĩa',
    text: 'Đoán nghĩa của một từ chưa biết rồi mới xem đáp án thì nhớ tốt hơn là đọc ngay đáp án, kể cả khi đoán sai. Đoán mò thì mệt, nên hình có mũi tên chỉ chỗ cần nhìn và một câu tả hình, chừa lại đúng một bước để bạn tự nghĩ.',
    links: [['Potts và Shanks 2014', 'https://westminsterresearch.westminster.ac.uk/item/8y95x/the-benefit-of-generating-errors-during-learning']],
  },
  {
    title: 'Hình và mẹo, nhưng luôn kèm việc tự nhớ',
    text: 'Hình giúp nhớ từ mới, miễn là người học được kiểm tra thay vì chỉ nhìn cho quen mắt. Mẹo nhớ phát huy tác dụng khi đi cùng việc tự nhớ ra. Vì vậy hình có trên mọi thẻ, còn 6 hình có sẵn chữ đáp án thì lúc hỏi app xoá chữ đó đi.',
    links: [
      ['Carpenter và Olson 2012', 'https://doi.org/10.1037/a0024828'],
      ['Miyatsu và McDaniel 2019', 'https://link.springer.com/10.3758/s13421-019-00936-2'],
    ],
  },
  {
    title: 'Màu để chỉ chỗ, không để trang trí',
    text: 'Màu đánh dấu đúng chỗ cần nhìn giúp nhớ tốt hơn, theo một phân tích gộp nhiều nghiên cứu. Bốn màu chữ của PDF được giữ nguyên: cùng màu là cùng ý giữa câu Nhật và câu Việt. Mảnh câu còn sáng lên đúng lúc giọng đọc tới đó.',
    links: [['Tổng hợp về signalling, dựa trên Schneider và cộng sự 2018', 'https://inspire.acu.edu.au/articles/signalling']],
  },
  {
    title: 'Chữ đậm trên nền sáng, hình có khuôn mặt',
    text: 'Chữ tối trên nền sáng dễ đọc và ít sai hơn chữ sáng trên nền tối. Hình màu ấm, có nhân vật biểu cảm giúp người học hứng thú hơn. Nền tối vẫn có sẵn cho chuyến tàu đêm.',
    links: [
      ['Piepenbrock và cộng sự 2013', 'https://informahealthcare.com/doi/abs/10.1080/00140139.2013.790485'],
      ['Brom và cộng sự 2018', 'https://artemis.ms.mff.cuni.cz/main/papers/emodesign_manuscript_1rev_180928_FINAL_norev.pdf'],
    ],
  },
  {
    title: 'Nói ra tiếng',
    text: 'Từ được đọc thành tiếng nhớ tốt hơn từ chỉ đọc thầm. Trên tàu thì mấp máy môi cũng có ích.',
    links: [['MacLeod và Bodner 2017', 'https://journals.sagepub.com/doi/10.1177/0963721417691356']],
  },
  {
    title: 'Mỗi lần hỏi một kiểu',
    text: 'Học từ bằng cả tự nhớ ra lẫn nhận mặt thì dùng được trong nhiều tình huống hơn. Mỗi thẻ lần lượt được hỏi bằng hình, bằng tai, trong câu, trong câu khác, rồi nói trọn câu.',
    links: [['Nakata 2016', 'https://www.degruyterbrill.com/document/doi/10.1515/iral-2015-0022/html?lang=en']],
  },
  {
    title: 'Trò chơi để giữ nhịp, không thay việc ôn',
    text: 'Yếu tố trò chơi có tác dụng nhỏ nhưng có thật lên việc học và động lực. Vì vậy karuta dùng chính các thẻ bạn sắp quên, còn lịch ôn thì luôn do trí nhớ quyết định, không do điểm.',
    links: [['Sailer và Homner 2020', 'https://link.springer.com/article/10.1007/s10648-019-09498-w']],
  },
];

export const CREDITS = [
  ['Nội dung và hình', '57 câu và 90 hình của bộ công sở lấy từ file PDF "Karuta công sở N1–N2" của bạn. 93 câu còn lại trong PDF ít ai nói hằng ngày, nên app bỏ hẳn, thay bằng cách nói người Nhật hay dùng và vẽ lại hình cho hợp. 6 hình có thêm bản xoá chữ đáp án để dùng lúc hỏi. Phần so sánh các thẻ dễ lẫn, cách sắp lộ trình và các âm đọc sai làm bẫy do app viết thêm.'],
  ['Lời thoại trong truyện', '100 câu tiếng Việt trích từ truyện tranh Người Trong Giang Hồ (Cổ Hoặc Tử) của Ngưu Lão, theo bản dịch trên TruyenQQ, câu nào cũng ghi số chap. Lời dài chỉ lấy đoạn chính, vài lỗi gõ đã sửa. Câu tiếng Nhật, mẹo nhớ, câu dùng ngoài đời và hình minh hoạ do app làm, không lấy hình của truyện.'],
  ['Chọn câu người Nhật hay nói', 'Câu nào gần như không ai nói thì bỏ hẳn, câu hay nói mới được vào thẻ. App đếm mỗi cách nói trong 200 giờ nói chuyện thật do viện NINJAL của Nhật ghi âm (CEJC, có cả họp hành và ở chỗ làm), và trong các bộ hội thoại mở: Business Scene Dialogue (họp hành, công việc), RealPersonaChat, Japanese Daily Dialogue và hội thoại open2ch. Từ trong phim, truyện thì xem thêm bảng thứ hạng của JPDB. Chỉ đếm, không chép câu nào. Chưa có người bản xứ soát lại.'],
  ['Hán Việt', 'Phần gỡ từng chữ, nghĩa của chữ và từ lệch nghĩa do app viết thêm, không có trong PDF. Âm Hán Việt và âm On đã đối chiếu với KANJIDIC2 (EDRDG, giấy phép CC BY-SA 4.0) và Unihan của Unicode.'],
  ['Giọng đọc', 'VOICEVOX:玄野武宏, VOICEVOX:No.7, VOICEVOX:猫使アル. Giọng tổng hợp, có thể có chỗ nhấn chưa giống người thật.'],
  ['Font', 'Be Vietnam Pro, Zen Maru Gothic, Yuji Syuku, giấy phép SIL Open Font License.'],
  ['Lịch ôn', 'FSRS-6 của nhóm Open Spaced Repetition, viết lại gọn trong app.'],
];
