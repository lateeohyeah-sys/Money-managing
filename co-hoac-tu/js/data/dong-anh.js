// Đông Anh (東英社) — trên phim đổi tên thành Đông Tinh (東星社).

export const DONG_ANH = [
  {
    id: 'lac-da',
    name: 'Lạc Đà',
    zh: '駱駝',
    sc: '骆驼',
    en: 'Camel',
    real: 'Lạc Bính Nhuận (駱丙潤)',
    faction: 'da',
    seal: '駝',
    short: 'Long Đầu đời 3 của Đông Anh',
    fate: 'dead',
    fateText: 'Chết vì ung thư gan (2008)',
    lead: 'Long Đầu đời thứ ba của Đông Anh, con của Long Đầu đời hai. Ông giao cho Lôi Diệu Dương sứ mệnh tiêu diệt Hồng Hưng, và trước khi chết vì ung thư gan đã chọn Đại Đông kế vị.',
    facts: [
      ['Tên thật', 'Lạc Bính Nhuận (駱丙潤)'],
      ['Cha', 'Lạc Chính Võ (駱正武), Long Đầu đời 2'],
      ['Người sáng lập Đông Anh', 'Lâm Tam (林三)'],
      ['Kế vị', '{dai-dong}'],
    ],
    life: [
      {
        h: 'Kế nghiệp cha',
        p: [
          'Đông Anh do Lâm Tam (林三) sáng lập; Long Đầu đời thứ hai là Lạc Chính Võ, cha của Lạc Đà. Lạc Đà kế vị làm Long Đầu đời thứ ba.',
        ],
      },
      {
        h: 'Diệt Hồng Hưng',
        p: [
          'Ông trao cho {loi-dieu-duong} nhiệm vụ tiêu diệt Hồng Hưng — mở đầu chuỗi xung đột dẫn tới trận Hỏa Thạch Châu.',
        ],
      },
      {
        h: 'Truyền ngôi',
        y: '2008',
        p: ['Năm 2008, ông chết vì ung thư gan, trước đó đã chọn {dai-dong} làm Long Đầu đời thứ tư.'],
      },
    ],
    rel: [
      ['dai-dong', 'Người kế vị'],
      ['loi-dieu-duong', 'Thuộc hạ được giao diệt Hồng Hưng'],
    ],
    film: 'Trần Huệ Mẫn (陳惠敏) đóng; trên phim bang đổi tên thành Đông Tinh (東星社).',
    notes: ['Năm 2008 là mốc độc giả suy ra.'],
  },

  {
    id: 'dai-dong',
    name: 'Đại Đông',
    zh: '大東',
    sc: '大东',
    en: 'Tai Tung',
    aka: '“Vô Danh Hổ” (無名虎)',
    real: 'Lương Đông Thăng (梁東升)',
    faction: 'da',
    star: true,
    seal: '東',
    short: 'Long Đầu đời 4 của Đông Anh',
    fate: 'dead',
    fateText: 'Bị Hàn Tân bắn chết (1/2012)',
    lead: 'Từ một tay dắt gái ở Portland Street, Đại Đông leo từ tứ cửu tử lên tới Long Đầu đời thứ tư và đưa Đông Anh thành bang hội lớn nhất. Ông là nhân vật chính của truyện nhánh “Đông Anh tử” (東英仔), là người gài bẫy Hạo Nam — và cũng là người tha mạng cho Hạo Nam ở Phúc Điền.',
    facts: [
      ['Tên thật', 'Lương Đông Thăng (梁東升)'],
      ['Danh hiệu', '“Vô Danh Hổ” (無名虎), sau trận Hỏa Thạch Châu'],
      ['Chức vụ', 'Long Đầu đời 4 của Đông Anh (từ 2008)'],
      ['Con', '{tieu-dong}'],
    ],
    life: [
      {
        h: 'Từ Portland Street',
        p: [
          'Đại Đông khởi đầu là ma cô ở Portland Street (砵蘭街), leo lên từ hàng tứ cửu tử (四九仔). Anh là nhân vật chính của truyện nhánh “Đông Anh tử”.',
        ],
      },
      {
        h: 'Vô Danh Hổ',
        p: ['Sau trận Hỏa Thạch Châu — nơi Ô Nha và Lôi Diệu Dương bỏ mạng — Đại Đông được gọi là “Vô Danh Hổ”.'],
      },
      {
        h: 'Long Đầu',
        y: '2008',
        p: [
          'Năm 2008, {lac-da} chết vì ung thư gan và chọn Đại Đông kế vị. Dưới tay ông, Đông Anh thành bang hội lớn nhất.',
          'Ông cùng {son-ke} gài bẫy {tran-hao-nam} trên thị trường chứng khoán, đẩy Hạo Nam tới chỗ phá sản và nghiện ngập. Nhưng ở Phúc Điền, khi Hạo Nam đã nằm trong tay, chính Đại Đông tha cho anh.',
        ],
      },
      {
        h: 'Bữa tối cuối cùng',
        y: '1/2012',
        p: [
          'Khoảng tháng 1/2012, khi ông đang ăn tối cùng gia đình ở nhà hàng hải sản Hỷ Lâm Môn (喜臨門海鮮酒家), {han-tan} bắn chết ông ngay trước mặt con trai {tieu-dong}. Tứ Hải (四海) quyền Long Đầu Đông Anh hơn mười năm sau đó.',
        ],
      },
    ],
    rel: [
      ['tran-hao-nam', 'Kẻ thù — người ông gài bẫy rồi tha mạng'],
      ['son-ke', 'Đồng minh'],
      ['han-tan', 'Kẻ giết ông'],
      ['tieu-dong', 'Con trai'],
      ['lac-da', 'Người truyền ngôi'],
      ['son-ha-trung-tu', 'Người ông định tha ở Phúc Điền'],
    ],
    film: '',
    notes: ['Các mốc 2008 và 1/2012 do độc giả suy ra.'],
  },

  {
    id: 'tieu-dong',
    name: 'Tiểu Đông',
    zh: '小東',
    sc: '小东',
    en: 'Siu Tung',
    faction: 'da',
    seal: '小',
    short: 'Con trai Đại Đông, người dựng lại Đông Anh',
    fate: 'unknown',
    fateText: 'Chưa rõ — các nguồn kể khác nhau',
    lead: 'Cậu bé tận mắt thấy cha mình, Long Đầu Đại Đông, bị bắn chết trong bữa tối gia đình. Lớn lên ở Mỹ, Tiểu Đông trở về dựng lại Đông Anh — rồi chứng kiến bang hội của cha bị nghiền nát.',
    facts: [
      ['Cha', '{dai-dong}'],
      ['Lớn lên', 'Mỹ'],
    ],
    life: [
      {
        h: 'Bữa tối năm 2012',
        p: ['Tiểu Đông có mặt khi {han-tan} bắn chết cha cậu ở nhà hàng Hỷ Lâm Môn.'],
      },
      {
        h: 'Trở về',
        p: ['Cậu lớn lên ở Mỹ, rồi về Hồng Kông gây dựng lại Đông Anh.'],
      },
      {
        h: 'Đông Anh bị diệt',
        p: [
          'Trong “trận diệt Đông Anh” (東英滅團之戰), bang hội của cậu bị đánh tan. Kết cục của Tiểu Đông mỗi nguồn kể một khác: bị {tran-hao-nam} giết ở Mong Kok, trốn sang Đài Loan, hoặc quay về Mỹ.',
        ],
      },
    ],
    rel: [
      ['dai-dong', 'Cha'],
      ['han-tan', 'Kẻ giết cha cậu'],
      ['tran-hao-nam', 'Kẻ thù'],
    ],
    film: '',
    notes: [],
  },

  {
    id: 'o-nha',
    name: 'Ô Nha',
    zh: '烏鴉',
    sc: '乌鸦',
    en: 'Crow',
    aka: '“Con Quạ” · Hạ Sơn Hổ (下山虎)',
    real: 'Trần Thiên Hùng (陳天雄)',
    faction: 'da',
    star: true,
    seal: '鴉',
    short: 'Hạ Sơn Hổ — một trong Ngũ Hổ Đông Anh',
    fate: 'dead',
    fateText: 'Chết ở trận Hỏa Thạch Châu',
    lead: '“Hạ Sơn Hổ” trong Ngũ Hổ Đông Anh và là quyền vương Hồng Kông. Cả một phần truyện — “Ô Nha thiên” (kỳ 149–219) — xoay quanh hắn. Hắn rơi xuống biển, mất tích, trở lại trong tình trạng mất trí nhớ, và chết ở Hỏa Thạch Châu.',
    facts: [
      ['Tên thật', 'Trần Thiên Hùng (陳天雄)'],
      ['Danh hiệu', 'Hạ Sơn Hổ (下山虎), một trong Ngũ Hổ Đông Anh'],
      ['Võ', 'Quyền vương Hồng Kông'],
      ['Phần truyện', '“Ô Nha thiên” (烏鴉篇), kỳ 149–219, 1995–1996'],
    ],
    life: [
      {
        h: 'Quyền vương',
        p: ['Ô Nha là “Hạ Sơn Hổ” — một trong Ngũ Hổ của Đông Anh — và từng là quyền vương Hồng Kông.'],
      },
      {
        h: 'Ô Nha thiên',
        y: 'Kỳ 149–219',
        p: [
          'Hắn xâm hại Phương Đình (方婷), người cộng sự của {son-ke}. Sơn Kê liên thủ với {tran-hao-nam}; sát thủ Thiên Thu (天收) được phái tới. {tieu-dien-ho} bị Thiên Thu giết, còn Ô Nha rơi xuống biển và mất tích.',
        ],
      },
      {
        h: 'Trở lại không ký ức',
        p: [
          '{loi-dieu-duong} đưa Ô Nha trở về trong tình trạng mất trí nhớ. Hắn chỉ lấy lại ký ức khi giao đấu với chính Diệu Dương.',
        ],
      },
      {
        h: 'Hỏa Thạch Châu',
        p: ['Ở trận Hỏa Thạch Châu, Hạo Nam đá chiếc rìu bay vào ngực Ô Nha. Trước khi chết, Ô Nha nhờ Hạo Nam giết Diệu Dương.'],
      },
    ],
    rel: [
      ['son-ke', 'Kẻ thù'],
      ['tran-hao-nam', 'Kẻ giết hắn'],
      ['loi-dieu-duong', 'Đồng đội Ngũ Hổ, rồi kẻ thù'],
      ['tieu-dien-ho', 'Đồng đội Ngũ Hổ'],
    ],
    film: 'Trương Diệu Dương (張耀揚) đóng trong “Cổ Hoặc Tử 3: Chỉ thủ già thiên” (1996). Ô Nha trên phim là kẻ giết Tưởng Thiên Sinh và A Tế (Tiểu Kết Ba) — còn trong truyện, cả hai đều không chết dưới tay hắn.',
    notes: [],
  },

  {
    id: 'loi-dieu-duong',
    name: 'Lôi Diệu Dương',
    zh: '雷耀揚',
    sc: '雷耀扬',
    en: 'Lui Yiu-yeung',
    aka: 'Bôn Lôi Hổ (奔雷虎)',
    faction: 'da',
    star: true,
    seal: '雷',
    short: 'Bôn Lôi Hổ — một trong Ngũ Hổ Đông Anh',
    fate: 'dead',
    fateText: 'Chết ở Hỏa Thạch Châu — bị sét đánh',
    lead: '“Bôn Lôi Hổ” của Đông Anh: đọc nhiều, nói năng nho nhã, bị gọi là “mặt người dạ thú” (人面獸心). Hắn là kẻ giết Đại Đầu Tử, và chết một cái chết lạ lùng nhất truyện — bị sét đánh giữa trận Hỏa Thạch Châu.',
    facts: [
      ['Danh hiệu', 'Bôn Lôi Hổ (奔雷虎)'],
      ['Gốc', 'Đệ tử của La Hán (羅漢), hồng côn bang Hòa Nghĩa Đường (和義堂)'],
      ['Vợ', 'Cương Điền Mãn Trí (岡田滿智)'],
      ['Con', 'Lôi Đình (雷霆)'],
    ],
    life: [
      {
        h: 'Từ Hòa Nghĩa Đường sang Đông Anh',
        p: [
          'Diệu Dương vốn là đệ tử của La Hán, hồng côn bang Hòa Nghĩa Đường. Sau cái chết của người yêu, hắn đổi sang Đông Anh dưới trướng Văn Long (文龍), rồi phất lên nhờ buôn “tem ảo giác” (迷幻郵票), một loại ma túy.',
        ],
      },
      {
        h: 'Mặt người dạ thú',
        p: [
          'Được {lac-da} giao nhiệm vụ diệt Hồng Hưng, hắn phục kích {dai-dau-tu} và tự tay dùng thanh sắt kết liễu cậu. Hắn cũng là người đưa {o-nha} mất trí nhớ trở về.',
        ],
      },
      {
        h: 'Hỏa Thạch Châu',
        p: [
          'Ở trận Hỏa Thạch Châu, hắn bị Cổ Hoặc Luân (古惑倫) phản bội và chết vì bị sét đánh; xác bị phân thây. Một nguồn nói người ra tay cuối cùng là {hoi-cau}.',
        ],
      },
      {
        h: 'Đứa con báo thù',
        p: [
          'Con trai hắn là Lôi Đình (雷霆) về sau trả thù bằng cách giết các thủ lĩnh Đông Anh rồi đổ tội cho Hồng Hưng.',
        ],
      },
    ],
    rel: [
      ['dai-dau-tu', 'Bị hắn giết'],
      ['o-nha', 'Đồng đội Ngũ Hổ, rồi kẻ thù'],
      ['lac-da', 'Long Đầu giao nhiệm vụ'],
      ['tran-hao-nam', 'Kẻ thù'],
    ],
    film: 'Trong phim “97 Cổ Hoặc Tử: Chiến vô bất thắng” (1997), Diệu Dương bị Phì Lão Lê (肥佬黎) giết.',
    notes: ['Truyện kể hắn chết vì sét đánh, một nguồn lại ghi Hôi Cẩu ra tay — có thể là hai chi tiết của cùng một cảnh.'],
  },

  {
    id: 'tieu-dien-ho',
    name: 'Tiếu Diện Hổ',
    zh: '笑面虎',
    sc: '笑面虎',
    en: 'Smiling Tiger',
    aka: '“Hổ mặt cười”',
    real: 'Ngô Chí Vĩ (吳志偉) — theo một bài viết',
    faction: 'da',
    seal: '笑',
    short: 'Một trong Ngũ Hổ Đông Anh',
    fate: 'dead',
    fateText: 'Bị sát thủ Thiên Thu giết',
    lead: '“Hổ mặt cười” trong thế hệ Ngũ Hổ đầu tiên của Đông Anh. Hắn chết trong phần Ô Nha thiên dưới tay sát thủ Thiên Thu; danh hiệu của hắn được truyền lại, nhưng người kế danh cũng không sống lâu.',
    facts: [
      [
        'Ngũ Hổ đời đầu',
        'Hạ Sơn Hổ {o-nha}, Tiếu Diện Hổ, Bôn Lôi Hổ {loi-dieu-duong}, Cầm Long Hổ Hoàng Chấn Long (黃振龍), Kim Mao Hổ Cam Quốc Lượng (甘國亮)',
      ],
    ],
    life: [
      {
        h: 'Ngũ Hổ Đông Anh',
        p: [
          'Đông Anh có năm “con hổ” làm nanh vuốt. Thế hệ đầu gồm Hạ Sơn Hổ {o-nha}, Tiếu Diện Hổ, Bôn Lôi Hổ {loi-dieu-duong}, Cầm Long Hổ Hoàng Chấn Long và Kim Mao Hổ Cam Quốc Lượng.',
        ],
      },
      {
        h: 'Cái chết',
        p: [
          'Trong phần Ô Nha thiên, khi Sơn Kê và Hạo Nam liên thủ, Tiếu Diện Hổ bị sát thủ Thiên Thu (天收, tên thật Trần Phong Thu 陳豐收) giết.',
        ],
      },
      {
        h: 'Những người kế danh',
        p: [
          'Tiếu Diện Hổ đời thứ hai chết sớm, và bị thay bằng “Lãnh Diện Hổ” Hoành Mi (冷面虎 橫眉) — kẻ đã làm {son-ke} mù một mắt ở Grand Hotel Đài Bắc (圓山大飯店).',
        ],
      },
    ],
    rel: [
      ['o-nha', 'Đồng đội Ngũ Hổ'],
      ['loi-dieu-duong', 'Đồng đội Ngũ Hổ'],
      ['son-ke', 'Kẻ thù'],
    ],
    film: '',
    notes: ['Tên thật Ngô Chí Vĩ chỉ thấy trong một bài viết.'],
  },
];
