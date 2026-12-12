// Hồng Hưng (洪興社) — các nhân vật chính.
// Cú pháp liên kết trong chữ: {ma-nhan-vat} hoặc {ma-nhan-vat|chữ hiện ra}.

export const HONG_HUNG_1 = [
  {
    id: 'tran-hao-nam',
    name: 'Trần Hạo Nam',
    zh: '陳浩南',
    sc: '陈浩南',
    en: 'Chan Ho-nam',
    aka: 'Nam ca · chữ “Trí” trong bộ tứ Nhân – Nghĩa – Trí – Dũng',
    faction: 'hh',
    star: true,
    seal: '南',
    short: 'Long Đầu Hồng Hưng, hai lần',
    fate: 'alive',
    fateText: 'Còn sống — rời giang hồ, ẩn cư ở Lào',
    lead: 'Nhân vật chính của Cổ Hoặc Tử. Từ một cậu học trò ngoan sinh ra ở Ma Cao, Hạo Nam vào Hồng Hưng dưới trướng B ca, lên cầm quyền Causeway Bay, rồi hai lần ngồi ghế Long Đầu — người duy nhất làm được điều đó. Bản truyện khác hẳn phim: Hạo Nam mưu mô, thực dụng, dám làm mọi thứ để đạt mục đích. Anh mất gần hết anh em, nghiện ma túy, lưu lạc sang Lào và cuối cùng rời giang hồ trong thương tật.',
    facts: [
      ['Quê', 'Ma Cao (theo Wikipedia tiếng Trung)'],
      ['Bang hội', 'Hồng Hưng (洪興社)'],
      ['Chức vụ', 'Người cầm quyền Causeway Bay (銅鑼灣); Long Đầu đời 3 và đời 5'],
      ['Đại ca', '{dai-ca-b}'],
      ['Anh em', '{son-ke}, {dai-thien-nhi}, {bao-bi}, {sao-bi}'],
      ['Tri kỷ', '{lap-hoa-chinh-nhan}'],
      ['Người yêu', '{to-a-te}, {a-da}, {tai-nha}'],
      ['Học trò', '{dai-dau-tu}, {luong-gia-nhan}'],
    ],
    life: [
      {
        h: 'Cậu học trò ngoan bước vào giang hồ',
        p: [
          'Theo Wikipedia tiếng Trung, Hạo Nam sinh ra ở Ma Cao và hồi đi học là một học sinh ngoan. Tuổi thiếu niên của cậu có hai vết hằn: bị {tinh-khon} bắt nạt, và người mẹ lâm bệnh nặng.',
          'Người giúp cậu là {dai-phi}: Đại Phi bỏ tiền chữa bệnh cho mẹ cậu, rồi giới thiệu cậu với {dai-ca-b}, đường chủ Causeway Bay của Hồng Hưng. Cùng bước vào với Hạo Nam là đám bạn thân {son-ke}, {dai-thien-nhi}, {bao-bi} và {sao-bi}. B ca rất quý Hạo Nam và tiến cử cậu với Long Đầu {tuong-thien-sinh}.',
        ],
      },
      {
        h: 'Máu của B ca',
        p: [
          '{tinh-khon} ngấm ngầm cấu kết với Đông Anh. B ca bị giết cùng cả gia đình, quán bar của Hạo Nam bị đốt. Bị dồn vào đường cùng, Hạo Nam được {dai-dau-tu} — vốn ở phía đối địch — ra tay giúp; hai người hóa thù thành bạn, về sau thành thầy trò.',
          '{son-ke} sang Đài Loan truy sát Tịnh Khôn, gặp {dinh-dao} và ở lại — về sau thành bang chủ Độc Xà Bang.',
          'Kết cục của Tịnh Khôn đến bất ngờ: nhân tiệc mừng thọ mẹ hắn, nhóm Hạo Nam dụ hắn vào một con hẻm. Hắn giật được súng, bắt {bao-bi} làm con tin, rồi bị một cảnh sát tuần tra — biệt danh “Thần súng Wan Chai” (灣仔槍神) — bắn chết. Hạo Nam thay B ca cầm quyền Causeway Bay.',
        ],
      },
      {
        h: 'Ô Nha và người bạn Nhật',
        y: 'Kỳ 149–219',
        p: [
          'Khi {o-nha} — “Hạ Sơn Hổ” của Đông Anh, quyền vương Hồng Kông — xâm hại Phương Đình (方婷), người cộng sự của Sơn Kê, Sơn Kê bắt tay với Hạo Nam để đối phó Ô Nha. Phần truyện này là “Ô Nha thiên” (烏鴉篇), kỳ 149–219, xuất bản 1995–1996.',
          'Yamaguchi-gumi muốn tiến vào Hồng Kông qua tay Nguyên Thanh Nam (原青男). Hạo Nam hợp sức với sát thủ Nhật {lap-hoa-chinh-nhan} phá âm mưu ấy và hạ Nguyên Thanh Nam. Từ đó Lập Hoa thành tri kỷ của anh.',
        ],
      },
      {
        h: 'Trận Hỏa Thạch Châu',
        p: [
          'Môn sinh của Hạo Nam là {dai-dau-tu} bị {loi-dieu-duong} cùng đồng bọn phục kích. Cậu một mình cầm chân ba con hổ của Đông Anh rồi bị thanh sắt của Diệu Dương đâm xuyên người. Ước nguyện cuối của cậu là được rời giang hồ. Cái chết ấy dẫn tới trận Hỏa Thạch Châu (火石洲).',
          'Ở Hỏa Thạch Châu, Hạo Nam đá chiếc rìu bay vào ngực {o-nha}; trước khi tắt thở, Ô Nha nhờ anh giết Diệu Dương. Diệu Dương bị Cổ Hoặc Luân (古惑倫) phản bội và chết vì bị sét đánh. Sau trận, Hạo Nam ra mộ Đại Đầu Tử, nói rằng mình đã giết ba con hổ để báo thù cho cậu.',
        ],
      },
      {
        h: 'Giải “Cự nhân giang hồ” và Hồng Hưng Phân Bộ',
        p: [
          '{xa-bao-son} của Hồng Hưng Phân Bộ thỏa thuận với cảnh sát để mở giải xếp hạng “Cự nhân giang hồ” (江湖巨人排名戰). Hạo Nam và {thai-tu} cùng được xếp hàng “Nhị lộ nguyên soái” (二路元帥). Ở tứ kết, Hạo Nam thắng {son-ke} tính điểm.',
          'Về sau, chính Hạo Nam dẫn quân vây diệt Hồng Hưng Phân Bộ của {tuong-thien-duong} (độc giả tính là khoảng năm 2005).',
        ],
      },
      {
        h: 'Long Đầu đời thứ ba — và những cái chết',
        y: '2008',
        p: [
          '{tuong-thien-sinh} chỉ định Hạo Nam làm Long Đầu đời thứ ba. Một bài bình luận nhận xét: Hạo Nam của truyện khi ấy đã không còn đánh đấm như xưa, lên ngôi nhờ đầu óc và thủ đoạn — nhưng thực quyền vẫn nằm trong tay Tưởng Thiên Sinh.',
          'Hạo Nam sắp cưới {to-a-te} — cô gái anh quen vì cô trộm xe của anh — thì ngay đêm trước đám cưới, {xa-bao-son} bắt cóc và bắn chết cô. Hạo Nam báo thù: {son-ha-trung-tu} đâm thanh sắt xuyên người Xa Bảo Sơn, rồi Hạo Nam phân thây hắn (độc giả tính là ngày 7/1/2008).',
          'Nghi ngờ {a-da} — người tình của anh, người thay mặt Sơn Kê giữ Chai Wan — Hạo Nam lợi dụng chính tình cảm của cô để giết cô. Cũng ở giai đoạn này, Lam Nhãn (藍眼), người về sau nắm Chai Wan, chém đứt bàn tay phải của anh; tay được nối lại nhưng sức đánh sụt hẳn.',
          'Cái chết của A Dạ kéo Sơn Kê trở về Hồng Kông, và hai người bạn thuở nhỏ thành kẻ thù. Cũng trong những năm ấy, {y-kien} tự sát sau khi thua {dia-trung-hai} — người đầu tiên ngã xuống trên con dốc suy tàn của Hồng Hưng.',
        ],
      },
      {
        h: 'Chứng khoán, ma túy và trận Phúc Điền',
        y: '2009',
        p: [
          'Hạo Nam sa vào chứng khoán, bị {dai-dong} của Đông Anh và Sơn Kê gài bẫy, thua sạch tài sản, rồi trong tuyệt vọng nghiện ma túy nặng. Tưởng Thiên Sinh phế ngôi Long Đầu của anh.',
          'Hạo Nam một mình tới Phúc Điền (福田, Thâm Quyến) như đi tìm cái chết. {dai-phi} cùng sáu người cầm quyền — {dai-thien-nhi}, {thai-tu}, {hoi-cau}, {sinh-phien}, {son-ha-trung-tu}, {diec-long} — lao vào cứu. Sáu người chết; chỉ Hạo Nam và Đại Phi sống sót (độc giả tính là ngày 9/8/2009). Theo nhiều bài tổng hợp, Đại Đông đã tha mạng cho Hạo Nam.',
        ],
      },
      {
        h: 'Mười lăm năm ở Lào',
        p: [
          'Được người qua đường cứu, Hạo Nam lén sang Quảng Tây rồi dạt tới Lào. Ở đó anh cai được ma túy, học quyền Lào, đánh quyền chợ đen để sống, và gặp {tai-nha}. Trong lúc ấy, {han-tan} lên làm Long Đầu đời thứ tư và bắn chết Đại Đông; còn Sơn Kê bị sát thủ ném từ sân thượng một tòa nhà ở Đài Bắc.',
          'Khoảng mười lăm năm sau, Hạo Nam gặp lại Đại Phi và cùng trở về Hồng Kông. Tưởng Thiên Sinh mắc ung thư gan; trước khi mất, ông cầu xin Hạo Nam bảo vệ người đàn bà của mình, và để lại một mảnh giấy cố ý gây hiềm khích giữa Hạo Nam và Hàn Tân. Hạo Nam ép Hàn Tân thoái vị và được bầu làm Long Đầu đời thứ năm — người duy nhất hai lần ngồi ghế này.',
        ],
      },
      {
        h: 'Trận Trung Hoàn và đoạn kết',
        y: 'Kỳ 2335',
        p: [
          '{dia-trung-hai} trở lại cùng đệ tử Hoàng Tiểu Khổ (黃小苦) để báo thù; hắn và Hạo Nam cùng rơi xuống vực, Địa Trung Hải chết. Rồi tới trận quyết chiến trên bờ biển Trung Hoàn (中環, Central): Hồng Hưng chống lại liên quân các bang hội.',
          'Hạo Nam trọng thương. Theo các bài báo khi truyện kết thúc, anh giữ được mạng nhờ Đại Phi che chở; anh được cấp cứu trong một bệnh viện chui rồi nằm cáng trốn sang Lào. Không còn lưu luyến giang hồ, anh cùng Tái Nhã — cả hai đều tật nguyền, anh đẩy xe lăn cho cô — sống ẩn trong núi. Ghế Long Đầu về tay {luong-gia-nhan}.',
          'Kỳ cuối (kỳ 2335) ra ngày 30/4/2020. Hạo Nam hỏi: “Lập Hoa chết rồi phải không? Thật muốn gặp lại cậu ấy.” Trang cuối vẽ cả đám anh em cùng đi bên anh — theo người đọc trên diễn đàn PTT, đó là ý của họa sĩ Luân Dụ Quốc.',
        ],
      },
    ],
    rel: [
      ['son-ke', 'Bạn thuở nhỏ, môn sinh, rồi thành kẻ thù lớn nhất'],
      ['dai-phi', 'Người cứu mẹ anh và đưa anh vào Hồng Hưng; cùng sống sót ở Phúc Điền'],
      ['dai-ca-b', 'Đại ca đầu tiên'],
      ['tuong-thien-sinh', 'Long Đầu đưa anh lên rồi phế anh'],
      ['to-a-te', 'Người yêu, bị giết trước ngày cưới'],
      ['a-da', 'Người tình, bị chính anh giết'],
      ['tai-nha', 'Người bạn đời những năm ở Lào'],
      ['lap-hoa-chinh-nhan', 'Tri kỷ — chữ “Nhân” trong bộ tứ'],
      ['thai-tu', 'Chiến hữu — chữ “Dũng”'],
      ['xa-bao-son', 'Kẻ giết A Tế, bị anh phân thây'],
      ['dai-dong', 'Kẻ gài bẫy anh, cũng là người tha mạng cho anh'],
      ['dia-trung-hai', 'Kẻ thù cuối, cùng anh rơi xuống vực'],
      ['luong-gia-nhan', 'Học trò, Long Đầu kế nhiệm'],
    ],
    film: 'Trịnh Y Kiện (鄭伊健) đóng trong loạt phim “Người trong giang hồ” (1996–2000). Phim biến Hạo Nam thành người anh nghĩa khí, gần như anh hùng; bản truyện mưu mô, tàn nhẫn và thực dụng hơn nhiều.',
    notes: [
      'Thứ tự đời Long Đầu (đời 3 và đời 5) theo Wikipedia tiếng Trung. Các mốc 2005, 7/1/2008, 9/8/2009 do độc giả suy ra; truyện không ghi năm.',
      'Chi tiết Đại Phi che chở Hạo Nam ở trận cuối lấy từ báo chí khi truyện kết thúc (The Paper, Beijing News); mình chưa đối chiếu được với chính truyện.',
    ],
  },

  {
    id: 'tuong-thien-sinh',
    name: 'Tưởng Thiên Sinh',
    zh: '蔣天生',
    sc: '蒋天生',
    en: 'Chiang Tin-sang',
    aka: 'Tưởng tiên sinh (蔣生)',
    faction: 'hh',
    star: true,
    seal: '蔣',
    short: 'Long Đầu đời 2 của Hồng Hưng',
    fate: 'dead',
    fateText: 'Chết vì ung thư gan',
    lead: 'Long Đầu đời thứ hai của Hồng Hưng, con trưởng của người sáng lập Tưởng Chấn (蔣震). Ông đứng sau mọi lần thay ngôi: đưa Trần Hạo Nam lên nhưng giữ thực quyền, phế Hạo Nam khi anh sa ngã, chọn Hàn Tân sau thảm bại Phúc Điền — và tới lúc sắp chết vẫn còn gài một nước cờ. Một bài tổng hợp gọi ông là chính khách cực kỳ ích kỷ, tâm địa độc ác.',
    facts: [
      ['Cha', 'Tưởng Chấn (蔣震), người sáng lập Hồng Hưng'],
      ['Em trai', '{tuong-thien-duong}'],
      ['Con riêng', '{xa-bao-son} (theo Baidu Baike)'],
      ['Lên ngôi', 'Năm 1975'],
      ['Quân sư', '{tran-dieu}'],
    ],
    life: [
      {
        h: 'Người thừa kế',
        y: '1975',
        p: [
          'Năm 1975, con trưởng của Tưởng Chấn là Tưởng Thiên Sinh lên làm Long Đầu đời thứ hai của Hồng Hưng. Bên cạnh ông là quân sư (白紙扇) {tran-dieu}; dưới ông là những người cầm quyền (話事人) chia nhau các khu của Hồng Kông.',
        ],
      },
      {
        h: 'Anh em tương tàn',
        p: [
          'Em trai ông, {tuong-thien-duong}, ra tù thì lập Hồng Hưng Phân Bộ trước năm 1997, thành thế lực đối đầu với ông. Theo Baidu Baike, {xa-bao-son} — cánh tay phải của Thiên Dưỡng — lại là con riêng của Tưởng Thiên Sinh. Khi {thai-tu} bỏ sang Phân Bộ, ông nổi giận.',
          'Phân Bộ bị Hạo Nam dẫn quân vây diệt, Thiên Dưỡng trốn sang Colombia. Khi quay về, Thiên Dưỡng ám sát ông không thành và bị vệ sĩ của ông bắn chết ngay tại biệt thự (độc giả tính là ngày 7/1/2008).',
        ],
      },
      {
        h: 'Người đặt quân cờ',
        p: [
          'Ông chỉ định {tran-hao-nam} làm Long Đầu đời thứ ba nhưng không buông thực quyền. Khi Hạo Nam thua sạch vì chứng khoán và nghiện ma túy, ông phế anh. Sau thảm bại Phúc Điền, ông chọn {han-tan} làm Long Đầu đời thứ tư (độc giả tính là tháng 11/2009).',
          'Về già, ông cho tái lập mười hai người cầm quyền, khiến mâu thuẫn trong bang càng gay gắt.',
        ],
      },
      {
        h: 'Những ngày cuối',
        p: [
          'Ông mắc ung thư gan. Trước khi mất, ông cầu xin Hạo Nam bảo vệ người đàn bà của mình (Tịnh Mụ — 靚媽). Ông còn để lại một mảnh giấy cố ý gây hiềm khích giữa Hạo Nam và Hàn Tân; một bài tổng hợp viết rằng tới lúc chết ông vẫn muốn khơi nội chiến trong bang.',
        ],
      },
    ],
    rel: [
      ['tran-hao-nam', 'Người ông đưa lên, phế bỏ, rồi lại đẩy trở về'],
      ['tuong-thien-duong', 'Em trai, kẻ thù'],
      ['xa-bao-son', 'Con riêng (theo Baidu Baike)'],
      ['han-tan', 'Long Đầu đời 4 do ông chọn'],
      ['tran-dieu', 'Quân sư'],
      ['thai-tu', 'Thuộc hạ từng bỏ sang Phân Bộ'],
    ],
    film: 'Nhậm Đạt Hoa (任達華) đóng. Trong phim “Cổ Hoặc Tử 3: Chỉ thủ già thiên” (古惑仔3之隻手遮天, 1996), Tưởng Thiên Sinh bị Ô Nha phục kích bắn chết ở Hà Lan — trong truyện ông chết vì bệnh.',
    notes: [
      'Một số trang ghi cả hai kết cục: bệnh chết, và bị người của Ô Nha ám sát ở Hà Lan. Bản ám sát là của phim; theo The Paper, trong truyện ông chết vì ung thư gan.',
      'Năm mất không được ghi rõ; theo mạch truyện là quanh lúc Hạo Nam từ Lào trở về.',
    ],
  },

  {
    id: 'dai-phi',
    name: 'Đại Phi',
    zh: '大飛',
    sc: '大飞',
    en: 'Tai Fei',
    aka: 'Phi ca · chữ “Nghĩa” trong bộ tứ',
    real: 'Từ Phi Hồng (徐飛鴻)',
    faction: 'hh',
    star: true,
    seal: '飛',
    short: 'Người cầm quyền North Point, rồi Aberdeen',
    fate: 'alive',
    fateText: 'Còn sống — che chở Hạo Nam trong trận cuối',
    lead: 'Chữ “Nghĩa” trong bộ tứ Nhân – Nghĩa – Trí – Dũng. Đại Phi là người bỏ tiền chữa bệnh cho mẹ Hạo Nam và đưa cậu vào Hồng Hưng; cả đời ông gắn với Hạo Nam — cùng sống sót ở Phúc Điền, cùng trở về sau mười lăm năm, và che chở Hạo Nam trong trận cuối. Đời ông lắm mất mát: hai người phụ nữ, một lần xuống tóc đi tu, và đứa con trai.',
    facts: [
      ['Tên thật', 'Từ Phi Hồng (徐飛鴻)'],
      ['Sinh', '29/11/1965 (theo Baidu Baike)'],
      ['Địa bàn', 'North Point (北角), sau là Aberdeen (香港仔)'],
      ['Vợ', 'Chung A Tứ (鍾亞四)'],
      ['Con', 'Từ Thế Phi (徐世飛)'],
      ['Em gái', 'KK, vợ {dai-thien-nhi}'],
      ['Cháu', '{luong-gia-nhan}'],
    ],
    life: [
      {
        h: 'Người tiến cử',
        p: [
          'Theo Baidu Baike, Đại Phi ban đầu ở tổ chức “Điều Tứ” (條四) rồi mới về Hồng Hưng. Ông là người bỏ tiền khi mẹ {tran-hao-nam} bệnh nặng, và giới thiệu Hạo Nam với {dai-ca-b} — món ân tình Hạo Nam mang theo cả đời.',
        ],
      },
      {
        h: 'North Point, Aberdeen và cửa chùa',
        p: [
          'Ông làm người cầm quyền North Point, về sau giành Aberdeen sau khi đánh bại Thần Tiên Khả (神仙可) của Hồng Hưng Phân Bộ. Hai người phụ nữ của ông — Hoa Oa (華娃) và Karan — lần lượt qua đời; ông từng xuống tóc đi tu, rồi lại trở về giang hồ.',
          'Ông cưới Chung A Tứ, có con trai Từ Thế Phi. Em gái ông, KK, lấy {dai-thien-nhi}.',
        ],
      },
      {
        h: 'Phúc Điền',
        y: '2009',
        p: [
          'Khi Hạo Nam đi một mình vào chỗ chết ở Phúc Điền, Đại Phi dẫn sáu người cầm quyền đi cứu. Ông bị {dia-trung-hai} chém trọng thương; A Lượng (阿亮) của Đông Anh cứu ông đi. Từ đó ông biến mất — theo báo chí khi truyện kết thúc, ông lẫn vào phố phường Hồng Kông, thành một người trung niên không ai biết tới.',
        ],
      },
      {
        h: 'Trở về',
        p: [
          'Mười lăm năm sau, ông gặp lại Hạo Nam và cùng anh trở về giữ Hồng Hưng. Trong trận quyết chiến cuối cùng, Hạo Nam trọng thương giữ được mạng là nhờ Đại Phi che chở.',
        ],
      },
      {
        h: 'Đứa con trai',
        p: [
          'Con trai ông, Từ Thế Phi, dính vào chuyện với Triệu Vô Song (趙無雙), con gái {son-ke}, và bị Kim Tôn Quý (金尊貴) — kẻ đứng đầu “Độc Xà thất tử” (毒蛇七子) — giết chết. Trên diễn đàn, nhiều độc giả trách Đại Phi đã không báo thù cho con.',
        ],
      },
    ],
    rel: [
      ['tran-hao-nam', 'Người ông tiến cử, huynh đệ cả đời'],
      ['dai-thien-nhi', 'Em rể'],
      ['luong-gia-nhan', 'Cháu ruột'],
      ['dia-trung-hai', 'Kẻ chém ông trọng thương ở Phúc Điền'],
      ['son-ke', 'Cha của cô gái con trai ông dính vào'],
    ],
    film: 'Hoàng Thu Sinh (黃秋生) đóng Đại Phi trong “Cổ Hoặc Tử 3: Chỉ thủ già thiên” (1996).',
    notes: [
      'Ngày sinh lấy từ Baidu Baike; mình chưa đối chiếu được trong truyện.',
      'Có nguồn kể sau Phúc Điền ông mất trí nhớ và lăn lộn ở Đại Lục.',
      'Chuyện độc giả trách ông không báo thù cho con chỉ thấy trên diễn đàn.',
    ],
  },

  {
    id: 'thai-tu',
    name: 'Thái Tử',
    zh: '太子',
    sc: '太子',
    en: 'Tai Tsz',
    aka: '“Chiến thần Hồng Hưng” · chữ “Dũng” trong bộ tứ',
    real: 'Cam Tử Thái (甘子泰)',
    faction: 'hh',
    star: true,
    seal: '泰',
    short: 'Người cầm quyền Tsim Sha Tsui',
    fate: 'dead',
    fateText: 'Chết ở Phúc Điền (2009)',
    lead: 'Chữ “Dũng” trong bộ tứ, được gọi là “Chiến thần Hồng Hưng” (洪興戰神). Một võ si thật sự: học quốc thuật, Kajukenbo rồi nhu thuật Brazil, từng là quyền vương. Anh chết ở Phúc Điền khi lao vào cứu Trần Hạo Nam.',
    facts: [
      ['Tên thật', 'Cam Tử Thái (甘子泰)'],
      ['Địa bàn', 'Tsim Sha Tsui (尖沙咀)'],
      ['Thầy', 'Thiệu Bách Kiên (邵百堅), Bảo Hoa (寶華)'],
      ['Vợ', 'Trang A Lâm (莊亞琳)'],
      ['Con', 'Cam Thượng Võ (甘尚武)'],
    ],
    life: [
      {
        h: 'Võ si',
        p: [
          'Mười sáu tuổi, Cam Tử Thái vào Hội con em ngư dân (漁民子弟協會), theo danh sư Thiệu Bách Kiên học quốc thuật. Về sau anh bái Bảo Hoa — người cầm quyền khu Du Tiêm (油尖) cũ của Hồng Hưng — học Kajukenbo, môn võ đường phố gốc Hawaii; sau giải “K-1 thế giới chi tối” (K-1世界之最), anh chuyển sang nhu thuật Brazil. Anh từng đoạt danh hiệu quyền vương.',
        ],
      },
      {
        h: 'Người cầm quyền Tsim Sha Tsui',
        p: [
          'Anh trấn giữ Tsim Sha Tsui và là tay đánh mạnh nhất Hồng Hưng. Có lần phải trốn khỏi Hồng Kông, anh được {tran-hao-nam} giúp; về sau hai người cùng được xếp hàng “Nhị lộ nguyên soái” ở giải “Cự nhân giang hồ”.',
          'Đấu với {xa-bao-son} hai lần, anh thắng một thua một — lần thua vì nể {tuong-thien-duong} mà nương tay. Đấu với {dia-trung-hai}, anh thua đúng một điểm.',
        ],
      },
      {
        h: 'Ngân hộ pháp',
        p: [
          'Anh từng bỏ sang Hồng Hưng Phân Bộ làm “Ngân hộ pháp” (銀護法), khiến Long Đầu {tuong-thien-sinh} nổi giận. Anh cưới Trang A Lâm và có con trai Cam Thượng Võ.',
        ],
      },
      {
        h: 'Phúc Điền',
        y: '2009',
        p: [
          'Khi Hạo Nam tự tìm tới chỗ chết ở Phúc Điền, Thái Tử cùng {dai-phi} và các người cầm quyền lao vào cứu, và lại chạm trán Địa Trung Hải. {sinh-phien} lấy thân đỡ cho anh một nhát, nhưng rốt cuộc Thái Tử vẫn bị chém trọng thương ở thắt lưng và mất máu mà chết.',
        ],
      },
    ],
    rel: [
      ['tran-hao-nam', 'Bạn, chiến hữu — Trí và Dũng'],
      ['dia-trung-hai', 'Đối thủ định mệnh, kẻ giết anh'],
      ['xa-bao-son', 'Đối thủ ở giải Cự nhân giang hồ'],
      ['sinh-phien', 'Người lấy thân đỡ đòn cho anh'],
      ['tuong-thien-sinh', 'Long Đầu bị anh làm phật ý'],
    ],
    film: '',
    notes: [
      'Vài bản tóm tắt kể Thái Tử chết khi bị phục kích ở Las Vegas, hoặc bị Hôi Cẩu vây đánh — nhiều khả năng là nhầm lẫn; đa số nguồn ghi anh chết ở Phúc Điền dưới tay Địa Trung Hải.',
      'Danh hiệu ở giải Cự nhân giang hồ: một số chỗ ghi “Đại lộ nguyên soái”, các nguồn khác ghi “Nhị lộ nguyên soái”.',
    ],
  },

  {
    id: 'han-tan',
    name: 'Hàn Tân',
    zh: '韓賓',
    sc: '韩宾',
    en: 'Hon Bun',
    aka: 'Benny Hổ (賓尼虎)',
    faction: 'hh',
    star: true,
    seal: '賓',
    short: 'Long Đầu đời 4 của Hồng Hưng',
    fate: 'alive',
    fateText: 'Còn sống tới cuối truyện',
    lead: 'Long Đầu đời thứ tư của Hồng Hưng. Ông lên ngôi sau thảm bại Phúc Điền, lạnh lùng xóa sổ hai kẻ thù lớn nhất của bang là Đại Đông và Sơn Kê, cưới Thập Tam Muội, và là một trong số ít nhân vật lớn còn sống tới cuối truyện.',
    facts: [
      ['Biệt danh', 'Benny Hổ (賓尼虎)'],
      ['Gốc', 'Bang Hợp Đồ (合圖)'],
      ['Địa bàn', 'Kwai Tsing (葵青)'],
      ['Anh trai', 'Khủng Long (恐龍), người cầm quyền Tuen Mun đời trước'],
      ['Vợ', '{thap-tam-muoi}'],
      ['Chức vụ', 'Long Đầu đời 4'],
    ],
    life: [
      {
        h: 'Benny Hổ',
        p: [
          'Hàn Tân nổi tiếng từ hồi ở bang Hợp Đồ (合圖), với biệt danh “Benny Hổ”. Anh về Hồng Hưng với điều kiện hai người anh trai được làm người cầm quyền — một trong hai là Khủng Long (恐龍), người cầm quyền Tuen Mun đời trước — còn bản thân anh trấn giữ Kwai Tsing. Anh từng dự giải “K-1 thế giới chi tối”.',
        ],
      },
      {
        h: 'Oan gia',
        p: [
          'Anh và {thap-tam-muoi} là một cặp oan gia lâu năm — gặp nhau là đấu khẩu — và về sau thành vợ chồng.',
        ],
      },
      {
        h: 'Long Đầu đời thứ tư',
        y: '2009–2012',
        p: [
          'Sau Phúc Điền, {tuong-thien-sinh} chọn Hàn Tân làm Long Đầu đời thứ tư (độc giả tính là tháng 11/2009).',
          'Khoảng tháng 1/2012, ông bắn chết {dai-dong}, Long Đầu Đông Anh, ở nhà hàng hải sản Hỷ Lâm Môn (喜臨門海鮮酒家), ngay trước mặt gia đình Đại Đông — trong đó có cậu con trai nhỏ {tieu-dong}. Cũng năm 2012, ông phái Đại Phạm (大梵) và Tá Duy (佐維) sang Đài Bắc giết {son-ke}.',
        ],
      },
      {
        h: 'Ông trùm làm ăn ngầm',
        p: [
          'Dưới tay ông, Hồng Hưng chủ yếu làm buôn bán ngầm xuyên quốc gia, kể cả ma túy, và ít dây vào ân oán giang hồ Hồng Kông.',
        ],
      },
      {
        h: 'Thoái vị',
        p: [
          'Khi Hạo Nam từ Lào trở về, mảnh giấy Tưởng Thiên Sinh để lại khiến hai người sinh hiềm khích; Hàn Tân bị ép thoái vị. Sau trận Trung Hoàn, chính ông tiến cử {luong-gia-nhan} làm Long Đầu. Một số trang kể ông cùng Thập Tam Muội sang Canada sống.',
        ],
      },
    ],
    rel: [
      ['thap-tam-muoi', 'Vợ'],
      ['dai-dong', 'Bị ông bắn chết'],
      ['son-ke', 'Bị ông sai người giết'],
      ['tieu-dong', 'Con của người bị ông giết'],
      ['tran-hao-nam', 'Người ép ông thoái vị'],
      ['luong-gia-nhan', 'Người ông tiến cử làm Long Đầu'],
      ['tuong-thien-sinh', 'Người chọn ông'],
    ],
    film: 'Hàn Tân có mặt trong phim “97 Cổ Hoặc Tử: Chiến vô bất thắng” (1997), với cảnh đấu khẩu nổi tiếng với Thập Tam Muội ở buổi họp bang.',
    notes: [
      'Các mốc 11/2009 và 1/2012 do độc giả suy ra, truyện không ghi.',
      'Chuyện sang Canada chỉ thấy trên vài trang hỏi đáp, chưa kiểm chứng.',
    ],
  },

  {
    id: 'dai-thien-nhi',
    name: 'Đại Thiên Nhị',
    zh: '大天二',
    sc: '大天二',
    en: 'Tai Tin-yi',
    real: 'Lương Nhị (梁二)',
    faction: 'hh',
    star: true,
    seal: '二',
    short: 'Người cầm quyền Kwun Tong',
    fate: 'dead',
    fateText: 'Chết ở Phúc Điền (2009)',
    lead: 'Một trong đám bạn theo Hạo Nam vào Hồng Hưng từ thuở đầu, về sau là người cầm quyền Kwun Tong. Anh cưới em gái Đại Phi; con trai anh, Lương Gia Nhân, về sau làm Long Đầu. Ở Phúc Điền, anh là người đầu tiên ngã xuống.',
    facts: [
      ['Tên thật', 'Lương Nhị (梁二)'],
      ['Sinh', '1975 (theo Baidu Baike)'],
      ['Cha ruột', 'Âu Cẩm Đường (歐錦棠), hồng côn Đông Anh ở Tuen Mun'],
      ['Mẹ ruột', 'Lưu Ngọc (劉玉)'],
      ['Người nuôi', 'Lương Khoan (梁寬)'],
      ['Vợ', 'KK, em gái {dai-phi}'],
      ['Con', '{luong-gia-nhan}'],
      ['Địa bàn', 'Kwun Tong (觀塘)'],
    ],
    life: [
      {
        h: 'Đứa trẻ mang dòng máu Đông Anh',
        p: [
          'Theo Baidu Baike, cha ruột của Lương Nhị là Âu Cẩm Đường, một hồng côn (紅棍) của Đông Anh ở Tuen Mun; anh được Lương Khoan nuôi lớn. Anh là một trong đám bạn cùng {tran-hao-nam} theo {dai-ca-b}.',
        ],
      },
      {
        h: 'Người cầm quyền Kwun Tong',
        p: [
          'Anh lên làm người cầm quyền Kwun Tong và cưới KK, em gái {dai-phi}. Họ có con trai {luong-gia-nhan}.',
        ],
      },
      {
        h: 'Người đầu tiên ngã xuống',
        y: '2009',
        p: [
          'Anh cùng các người cầm quyền đi cứu Hạo Nam ở Phúc Điền, và là người đầu tiên gục xuống — bị Âu Kiệt Luân (歐杰倫), tổ trưởng “Trường Nha tổ” (長牙組) của Độc Xà Bang, phục kích.',
        ],
      },
      {
        h: 'Người nối nghiệp',
        p: [
          '{luong-gia-nhan} lớn lên, được Hạo Nam rèn giũa, làm người cầm quyền Kwun Tong như cha và cuối cùng thành Long Đầu Hồng Hưng.',
        ],
      },
    ],
    rel: [
      ['tran-hao-nam', 'Bạn thuở nhỏ, đại ca'],
      ['dai-phi', 'Anh vợ'],
      ['luong-gia-nhan', 'Con trai'],
    ],
    film: 'Trong phim “97 Cổ Hoặc Tử: Chiến vô bất thắng” (1997), Đại Thiên Nhị bị Lôi Diệu Dương của Đông Tinh cắt gân rồi ném từ sân thượng — khác hẳn truyện.',
    notes: ['Năm sinh và chuyện cha mẹ ruột lấy từ Baidu Baike.'],
  },

  {
    id: 'y-kien',
    name: 'Y Kiện',
    zh: '伊健',
    sc: '伊健',
    en: 'Yi Kin',
    aka: 'Y Diện (伊面)',
    faction: 'hh',
    star: true,
    seal: '健',
    short: 'Người cầm quyền Kowloon City',
    fate: 'dead',
    fateText: 'Tự sát sau khi thua Địa Trung Hải',
    lead: 'Nhân vật chính của truyện nhánh “Hồng Hưng tử” (洪興仔), về sau bước sang truyện chính làm người cầm quyền Kowloon City. Anh chết đúng như tên phần truyện cuối đời mình — “Thệ bất đê đầu” (誓不低頭), thề không cúi đầu.',
    facts: [
      ['Biệt danh', 'Y Diện (伊面)'],
      ['Địa bàn', 'Kowloon City (九龍城)'],
      ['Người phụ nữ', 'Lệ Chi (荔枝), từng ở bang Hồng An (洪安社)'],
      ['Con', 'Y Văn Hoa (伊文華)'],
      ['Bạn', '{diec-long}'],
    ],
    life: [
      {
        h: 'Từ truyện nhánh bước sang',
        p: [
          'Y Kiện là nhân vật chính của truyện nhánh “Hồng Hưng tử”. Sau trận Hỏa Thạch Châu, anh làm người cầm quyền Kowloon City.',
        ],
      },
      {
        h: 'Gia đình',
        p: [
          'Anh có con trai Y Văn Hoa với Lệ Chi. Y Văn Hoa bị tác giả cho chết ngay trong kỳ cuối của truyện.',
        ],
      },
      {
        h: 'Thệ bất đê đầu',
        p: [
          'Trong phần “Thệ bất đê đầu”, Y Kiện đơn đấu {dia-trung-hai} và thua. Anh tự sát trước khi anh em kịp tới — nhiều nguồn nói bằng kiếm Nhật, có nguồn đặt chuyện này ở Sai Kung (西貢).',
          'Độc giả coi anh là người đầu tiên ngã xuống trên con dốc suy tàn của Hồng Hưng. Bạn anh, {diec-long}, thay anh giữ Kowloon City.',
        ],
      },
    ],
    rel: [
      ['diec-long', 'Bạn, người kế nhiệm'],
      ['dia-trung-hai', 'Kẻ đánh bại anh'],
      ['tran-hao-nam', 'Đồng môn Hồng Hưng'],
    ],
    film: '',
    notes: [],
  },

  {
    id: 'luong-gia-nhan',
    name: 'Lương Gia Nhân',
    zh: '梁家仁',
    sc: '梁家仁',
    en: 'Leung Ka-yan',
    aka: 'Đao Ba Nhân (刀疤仁) — “Nhân mặt sẹo”',
    faction: 'hh',
    star: true,
    seal: '仁',
    short: 'Long Đầu Hồng Hưng sau trận Trung Hoàn',
    fate: 'alive',
    fateText: 'Còn sống — Long Đầu Hồng Hưng',
    lead: 'Gương mặt của thế hệ sau: con trai Đại Thiên Nhị, cháu Đại Phi, học trò Trần Hạo Nam. Sau trận Trung Hoàn, anh lên làm Long Đầu Hồng Hưng — người cầm lái khi lớp “cự nhân” cũ đã chết hoặc rời đi.',
    facts: [
      ['Cha', '{dai-thien-nhi}'],
      ['Mẹ', 'KK, em gái {dai-phi}'],
      ['Thầy', '{tran-hao-nam}'],
      ['Địa bàn', 'Kwun Tong (觀塘)'],
      ['Câu cửa miệng', '“勁得過我” — đại ý “mạnh hơn được tao à?”'],
    ],
    life: [
      {
        h: 'Đứa con của người đã khuất',
        p: [
          'Cha anh, {dai-thien-nhi}, là người đầu tiên tử trận ở Phúc Điền. Gia Nhân xuất hiện trong truyện năm 17 tuổi: mặt có sẹo, lưng xăm hình giống hình xăm của cha, câu cửa miệng là “勁得過我”.',
        ],
      },
      {
        h: 'Học trò của Hạo Nam',
        p: [
          'Anh từng thua Chiêu Tích (招積) của Tam Liên Bang (三聯幫), rồi được {tran-hao-nam} rèn giũa và lật ngược thế cờ. Anh lên làm người cầm quyền Kwun Tong — địa bàn cũ của cha.',
        ],
      },
      {
        h: 'Long Đầu',
        p: [
          'Sau trận quyết chiến ở Trung Hoàn, anh được {han-tan} tiến cử và lên làm Long Đầu Hồng Hưng, khi Hạo Nam rời giang hồ về Lào.',
        ],
      },
    ],
    rel: [
      ['dai-thien-nhi', 'Cha'],
      ['dai-phi', 'Cậu ruột'],
      ['tran-hao-nam', 'Thầy'],
      ['han-tan', 'Người tiến cử'],
    ],
    film: '',
    notes: [
      'Thứ tự đời Long Đầu của Gia Nhân không thống nhất: có nguồn gọi là đời thứ năm, trong khi Wikipedia tính Hạo Nam (lần thứ hai) là đời thứ năm.',
    ],
  },
];
