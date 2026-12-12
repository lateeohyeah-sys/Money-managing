// Bối cảnh chung: bang hội, mốc truyện, từ lóng, nguồn.

export const COMIC = {
  title: 'Cổ Hoặc Tử',
  zh: '古惑仔',
  en: 'Teddy Boy',
  author: 'Ngưu Lão (牛佬), tên thật Văn Khải Minh (文啟明)',
  artist: 'Luân Dụ Quốc (倫裕國) vẽ chính',
  run: '16/4/1992 – 30/4/2020',
  issues: '2.335 kỳ',
  lastPublisher: 'Hòa Bình (和平出版有限公司)',
};

export const FACTIONS = {
  hh: {
    name: 'Hồng Hưng',
    zh: '洪興社',
    about:
      'Bang hội của nhân vật chính. Địa bàn Hồng Kông chia cho các người cầm quyền (話事人) từng khu, đứng đầu là Long Đầu.',
  },
  pb: {
    name: 'Phân Bộ',
    zh: '洪興分部',
    about: 'Hồng Hưng Phân Bộ — nhánh tách ra do Tưởng Thiên Dưỡng lập trước năm 1997, bị vây diệt khoảng năm 2005.',
  },
  da: {
    name: 'Đông Anh',
    zh: '東英社',
    about: 'Đối thủ lớn nhất của Hồng Hưng. Trên phim bang này bị đổi tên thành Đông Tinh (東星社).',
  },
  dx: {
    name: 'Độc Xà',
    zh: '毒蛇幫',
    about: 'Độc Xà Bang ở Đài Loan, được Sơn Kê phục hưng; có thời là bang lớn nhất Đài Loan.',
  },
  kh: {
    name: 'Ngoài bang',
    zh: '其他',
    about: 'Những người không thuộc bốn thế lực trên: sát thủ Nhật, những người phụ nữ của Hạo Nam.',
  },
};

export const FACTION_ORDER = ['hh', 'pb', 'da', 'dx', 'kh'];

// Mốc truyện theo thứ tự mạch truyện. y rỗng: truyện không ghi năm.
// pub: mốc phát hành ngoài đời, không phải chuyện trong truyện.
export const EVENTS = [
  { y: '16/4/1992', pub: true, t: 'Kỳ đầu tiên phát hành', p: 'Ngưu Lão (牛佬) viết, Luân Dụ Quốc (倫裕國) vẽ chính.' },
  { y: '1975', t: 'Tưởng Thiên Sinh lên ngôi', p: '{tuong-thien-sinh} thành Long Đầu đời 2 của Hồng Hưng.' },
  {
    y: '',
    t: 'Vào Hồng Hưng',
    p: '{dai-phi} giúp tiền chữa bệnh cho mẹ {tran-hao-nam} và đưa cậu tới {dai-ca-b}. Cùng vào có {son-ke}, {dai-thien-nhi}, {bao-bi}, {sao-bi}.',
  },
  {
    y: '',
    t: 'B ca bị giết',
    p: '{tinh-khon} cấu kết Đông Anh, giết {dai-ca-b} cả nhà. {son-ke} sang Đài Loan truy sát Tịnh Khôn và ở lại với Độc Xà Bang.',
  },
  {
    y: '',
    t: 'Tịnh Khôn chết',
    p: 'Bị dụ vào hẻm, {tinh-khon} bắt {bao-bi} làm con tin rồi bị cảnh sát tuần tra bắn chết. {tran-hao-nam} cầm quyền Causeway Bay.',
  },
  {
    y: '1995–1996',
    pub: true,
    t: 'Ô Nha thiên (kỳ 149–219)',
    p: '{son-ke} và {tran-hao-nam} liên thủ chống {o-nha}; {tieu-dien-ho} bị giết, Ô Nha rơi xuống biển.',
  },
  { y: '', t: 'Hạ Nguyên Thanh Nam', p: '{tran-hao-nam} và {lap-hoa-chinh-nhan} phá âm mưu đưa Yamaguchi-gumi vào Hồng Kông.' },
  {
    y: '',
    t: 'Trận Hỏa Thạch Châu',
    p: '{dai-dau-tu} bị {loi-dieu-duong} giết. Hạo Nam báo thù: {o-nha} và Lôi Diệu Dương cùng bỏ mạng.',
  },
  { y: 'Trước 1997', t: 'Hồng Hưng Phân Bộ ra đời', p: '{tuong-thien-duong} ra tù, lập Phân Bộ với {xa-bao-son}.' },
  {
    y: '',
    t: 'Giải Cự nhân giang hồ',
    p: '{xa-bao-son} bắt tay cảnh sát mở giải xếp hạng. {tran-hao-nam} thắng {son-ke} ở tứ kết; {lap-hoa-chinh-nhan} hủy dung Xa Bảo Sơn.',
  },
  {
    y: '~2005',
    t: 'Phân Bộ bị vây diệt',
    p: '{tran-hao-nam} dẫn quân; {tuong-thien-duong} và {xa-bao-son} trốn sang Colombia.',
  },
  { y: '2006', t: 'Sơn Kê thành con nuôi Trúc Liên Bang', p: '{son-ke} được Tôn Dung (孫庸) nhận làm con nuôi, thừa hưởng địa bàn.' },
  { y: '', t: 'Hạo Nam làm Long Đầu đời 3', p: '{tuong-thien-sinh} chỉ định {tran-hao-nam}, nhưng vẫn giữ thực quyền.' },
  { y: '2008', t: 'A Tế chết trước ngày cưới', p: '{xa-bao-son} bắt cóc và bắn chết {to-a-te}.' },
  {
    y: '7/1/2008',
    t: 'Một ngày, hai cái chết',
    p: '{son-ha-trung-tu} và {tran-hao-nam} giết {xa-bao-son}; {tuong-thien-duong} ám sát anh trai thất bại, bị vệ sĩ bắn chết.',
  },
  { y: '2008', t: 'Đại Đông làm Long Đầu Đông Anh', p: '{lac-da} chết vì ung thư gan, chọn {dai-dong} kế vị.' },
  {
    y: '',
    t: 'A Dạ chết',
    p: '{tran-hao-nam} giết {a-da}; Lam Nhãn chém đứt tay phải Hạo Nam. {son-ke} trở về Hồng Kông, thành kẻ thù.',
  },
  { y: '', t: 'Thệ bất đê đầu', p: '{y-kien} thua {dia-trung-hai} và tự sát; {diec-long} thay anh.' },
  {
    y: '',
    t: 'Chứng khoán và ma túy',
    p: '{dai-dong} và {son-ke} gài bẫy {tran-hao-nam}; Hạo Nam phá sản, nghiện ma túy, bị phế ngôi.',
  },
  {
    y: '9/8/2009',
    t: 'Phúc Điền',
    p: 'Sáu người cầm quyền chết: {dai-thien-nhi}, {thai-tu}, {hoi-cau}, {sinh-phien}, {son-ha-trung-tu}, {diec-long}. {tran-hao-nam} và {dai-phi} sống sót.',
  },
  { y: '11/2009', t: 'Hàn Tân làm Long Đầu đời 4', p: '{tuong-thien-sinh} chọn {han-tan}. {tran-hao-nam} lưu lạc sang Lào.' },
  { y: '1/2012', t: 'Đại Đông bị bắn', p: '{han-tan} bắn chết {dai-dong} trước mặt {tieu-dong}.' },
  { y: '2012', t: 'Sơn Kê chết', p: 'Sát thủ Đại Phạm và Tá Duy ném {son-ke} từ sân thượng một tòa nhà ở Đài Bắc.' },
  {
    y: '~15 năm sau',
    t: 'Hạo Nam trở về',
    p: '{tran-hao-nam} cùng {dai-phi} về Hồng Kông. {tuong-thien-sinh} chết vì ung thư gan; Hạo Nam ép {han-tan} thoái vị, làm Long Đầu đời 5.',
  },
  { y: '', t: 'Rơi xuống vực', p: '{dia-trung-hai} trở lại báo thù, cùng {tran-hao-nam} rơi xuống vực và chết.' },
  { y: '', t: 'Trận diệt Đông Anh', p: 'Đông Anh do {tieu-dong} dựng lại bị đánh tan.' },
  {
    y: '',
    t: 'Trận Trung Hoàn',
    p: 'Hồng Hưng đối đầu liên quân các bang. {tran-hao-nam} trọng thương, về Lào với {tai-nha}; {luong-gia-nhan} làm Long Đầu.',
  },
  { y: '30/4/2020', pub: true, t: 'Kỳ 2335 — hết truyện', p: 'Sau 28 năm và 2.335 kỳ, Cổ Hoặc Tử khép lại.' },
];

export const LINEAGE = {
  hh: [
    ['Tưởng Chấn (蔣震)', 'Sáng lập'],
    ['{tuong-thien-sinh}', 'Đời 2, từ 1975'],
    ['{tran-hao-nam}', 'Đời 3'],
    ['{han-tan}', 'Đời 4, từ 11/2009'],
    ['{tran-hao-nam}', 'Đời 5'],
    ['{luong-gia-nhan}', 'Sau trận Trung Hoàn'],
  ],
  da: [
    ['Lâm Tam (林三)', 'Sáng lập'],
    ['Lạc Chính Võ (駱正武)', 'Đời 2, cha của Lạc Đà'],
    ['{lac-da}', 'Đời 3'],
    ['{dai-dong}', 'Đời 4, từ 2008'],
    ['Tứ Hải (四海)', 'Quyền Long Đầu hơn 10 năm'],
    ['{tieu-dong}', 'Dựng lại Đông Anh'],
  ],
};

export const GLOSSARY = [
  ['Cổ Hoặc Tử', '古惑仔', 'Tiếng Quảng chỉ đám thanh niên đầu gấu, lăn lộn giang hồ.'],
  ['Long Đầu', '龍頭', 'Người đứng đầu cả bang hội.'],
  ['Người cầm quyền', '話事人 / 揸fit人', 'Người nắm một khu (địa bàn) của bang.'],
  ['Đường chủ', '堂主', 'Người đứng đầu một “đường” — một chi nhánh của bang.'],
  ['Hồng côn', '紅棍 · 426', 'Tay đánh hàng đầu, người ra tay khi bang cần.'],
  ['Song hoa hồng côn', '雙花紅棍', 'Hồng côn xuất sắc nhất; trong truyện chỉ Lập Hoa Chính Nhân có danh hiệu này ở Hồng Kông.'],
  ['Bạch chỉ phiến', '白紙扇 · 415', 'Quân sư, lo mưu kế.'],
  ['Thảo hài', '草鞋 · 432', 'Người liên lạc, đưa tin.'],
  ['Tứ cửu tử', '四九仔 · 49', 'Thành viên bình thường, lính lác.'],
  ['Môn sinh', '門生', 'Đàn em trực tiếp của một đại ca.'],
  ['Đổi bang', '過檔', 'Bỏ bang này sang bang khác.'],
  ['Trốn đi', '著草', 'Lánh khỏi Hồng Kông khi gặp nạn.'],
  ['Xuân minh', '春茗', 'Tiệc đầu năm của bang hội.'],
];

// Nút “Tìm ảnh” mở Google Hình ảnh trong trình duyệt; app không tự tải ảnh nào từ bên ngoài.
export const IMAGE_SEARCH = 'https://www.google.com/search?tbm=isch&q=';

export const SOURCES = [
  ['Wikipedia tiếng Trung — 古惑仔 (香港漫畫)', 'https://zh.wikipedia.org/wiki/古惑仔_(香港漫畫)'],
  ['Wikipedia tiếng Trung — 古惑仔角色列表', 'https://zh.wikipedia.org/wiki/古惑仔角色列表'],
  ['Wikipedia tiếng Trung — 陳浩南', 'https://zh.wikipedia.org/wiki/陳浩南'],
  ['Wikipedia tiếng Trung — 山雞 (古惑仔)', 'https://zh.wikipedia.org/wiki/山雞_(古惑仔)'],
  ['Wikipedia tiếng Trung — 洪興社', 'https://zh.wikipedia.org/wiki/洪興社'],
  ['Baidu Baike — 古惑仔', 'https://baike.baidu.com/item/古惑仔/10558615'],
  ['Baidu Baike — 陈浩南', 'https://baike.baidu.com/item/陈浩南/4649348'],
  ['Baidu Baike — 赵山河 (山雞)', 'https://baike.baidu.com/item/赵山河/1143138'],
  ['Baidu Baike — 蒋天生', 'https://baike.baidu.com/item/蒋天生/61105809'],
  ['Baidu Baike — 蒋天养', 'https://baike.baidu.com/item/蒋天养/61105812'],
  ['Baidu Baike — 徐飞鸿 (大飛)', 'https://baike.baidu.com/item/徐飞鸿/62217051'],
  ['Baidu Baike — 甘子泰 (太子)', 'https://baike.baidu.com/item/甘子泰/65149608'],
  ['Baidu Baike — 韩宾', 'https://baike.baidu.com/item/韩宾/1591235'],
  ['Baidu Baike — 梁二 (大天二)', 'https://baike.baidu.com/item/梁二/60321705'],
  ['Baidu Baike — 梁家仁', 'https://baike.baidu.com/item/梁家仁/63915208'],
  ['Baidu Baike — 伊健', 'https://baike.baidu.com/item/伊健/7451337'],
  ['Baidu Baike — 十三妹', 'https://baike.baidu.com/item/十三妹/61190438'],
  ['Baidu Baike — 车宝山', 'https://baike.baidu.com/item/车宝山/8047970'],
  ['Baidu Baike — 苏阿细', 'https://baike.baidu.com/item/苏阿细/61106115'],
  ['Baidu Baike — 雷耀扬', 'https://baike.baidu.com/item/雷耀扬/9485253'],
  ['Moegirl — 陈浩南', 'https://zh.moegirl.org.cn/陈浩南'],
  ['Moegirl — 立花正仁', 'https://zh.moegirl.org.cn/立花正仁'],
  ['The Paper — 连载28年的《古惑仔》完结', 'https://www.thepaper.cn/newsDetail_forward_7618024'],
  ['Beijing News — bài về kỳ cuối', 'https://m.bjnews.com.cn/detail/158860259415552.html'],
  ['換日線 Crossing — 一個時代的落幕', 'https://crossing.cw.com.tw/article/15277'],
  ['PTT HK_Comics — 古惑仔 2335 大結局', 'https://www.ptt.cc/bbs/HK_Comics/M.1588216746.A.BA0.html'],
  ['UPTOGO — nhân vật truyện và phim', 'https://uptogo.com.tw/?p=1460347'],
];
