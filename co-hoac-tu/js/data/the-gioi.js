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
      'Bang hội của nhân vật chính, do Tưởng Chấn lập ngày 18/6/1930. Địa bàn Hồng Kông chia cho mười hai người cầm quyền (揸FIT人) — về sau nâng thành “tọa quán” (坐館) — đứng đầu là Long Đầu.',
  },
  pb: {
    name: 'Phân Bộ',
    zh: '洪興分部',
    about:
      'Hồng Hưng Phân Bộ — nhánh Tưởng Thiên Dưỡng lập khi ra tù (truyện ra năm 2000), bị Trần Hạo Nam dẫn liên quân giang hồ vây diệt (truyện ra năm 2005).',
  },
  da: {
    name: 'Đông Anh',
    zh: '東英社',
    about:
      'Đối thủ truyền kiếp của Hồng Hưng, lập ở North Point sau Khởi nghĩa Vũ Xương, nổi danh với chế độ “Ngũ Hổ”. Trên phim bang này bị đổi tên thành Đông Tinh (東星社).',
  },
  dx: {
    name: 'Độc Xà',
    zh: '毒蛇幫',
    about: 'Độc Xà Bang ở Đài Loan, được Sơn Kê phục hưng; có thời là bang lớn nhất Đài Loan.',
  },
  kh: {
    name: 'Khác',
    zh: '其他',
    about:
      'Người của các bang khác và người ngoài giang hồ: sát thủ Ám Hắc Chi Môn, cao thủ quyền Thái, người Trúc Liên Bang, và những người phụ nữ của Hạo Nam.',
  },
};

export const FACTION_ORDER = ['hh', 'pb', 'da', 'dx', 'kh'];

// Mốc truyện, xếp theo mạch truyện.
// y: năm hoặc ngày. yk cho biết năm ấy từ đâu ra:
//   không có — truyện kể, hoặc nguồn ghi thẳng;
//   'issue'  — năm chặng truyện ấy phát hành (truyện không nói chuyện xảy ra năm nào);
//   'reader' — độc giả tính ngược ra, truyện không ghi.
// pub: chuyện ngoài đời (ngày ra sạp, cuộc bỏ phiếu của độc giả), không phải chuyện trong truyện.
// arc: chặng truyện và số kỳ.
export const EVENTS = [
  {
    y: 'Sau 1911',
    t: 'Đông Anh ra đời',
    p: 'Khởi nghĩa Vũ Xương nổ ra, thời cuộc rối ren. Lâm Tam (林三), biệt danh “Đại Tị Lâm” (大鼻林) — một phu khuân vác ở bến tàu Quảng Châu — tụ tập anh em, quấn vải trắng trên tay làm dấu, đi cướp của dân. Quân Thanh dẹp loạn và truy nã, cả bọn trốn sang Hồng Kông, lập một “hội liên nghị” ở tòa nhà Đông Anh (東英大廈), North Point. Bang lấy tên tòa nhà mà gọi là Đông Anh Xã; Lâm Tam là Long Đầu đời đầu.',
  },
  {
    y: '18/6/1930',
    t: 'Tưởng Chấn lập Hồng Hưng',
    p: 'Tưởng Chấn (蔣震), một người Khách Gia (客家), lập Hồng Hưng Xã và làm Long Đầu đời đầu. Con trưởng {tuong-thien-sinh} chào đời ngày 7/1/1946; con thứ {tuong-thien-duong} ngày 23/8/1950.',
  },
  {
    y: '5/12/1968',
    t: 'Trần Hạo Nam chào đời',
    p: 'Kỳ 221 ghi rõ ngày sinh của nhân vật chính {tran-hao-nam}.',
  },
  {
    y: '1975',
    t: 'Tưởng Thiên Sinh lên ngôi, Hồng Hưng chia nhánh',
    p: 'Tưởng Chấn qua đời; con trưởng {tuong-thien-sinh} thành Long Đầu đời 2 và lập chế độ mười hai người cầm quyền (十二揸FIT人) để dễ cai quản bang. Con thứ {tuong-thien-duong} vào nhà tù Stanley (赤柱). Không phục cảnh cha truyền con nối, ba thuộc hạ đắc lực là Nghiêm Tiểu Phong (嚴小風), Chung Trấn (鍾鎮) và Đới Tuyền (戴泉) bỏ đi, tách ra ba nhánh Hồng An (洪安社), Hồng Nghĩa (洪義社) và Hồng Lạc (洪樂社).',
  },
  {
    y: '1983',
    t: 'Vụ ám sát Tưởng Thiên Sinh',
    p: 'Hắc Tử Minh (黑仔明) của Hồng An định ám sát {tuong-thien-sinh} và bị {thai-tu} đánh tàn phế. Long Đầu Hồng An là Nghiêm Tiểu Phong phải mở “anh hùng yến”, xin lỗi Thiên Sinh trước mặt mọi người.',
  },
  {
    y: '1986',
    t: 'Hồng Nghĩa đắc tội Đông Anh',
    p: 'Yến Tử Đức (燕子德) của Hồng Nghĩa chọc giận rồi phục kích Long Đầu Đông Anh {lac-da} ở một hộp đêm. Lạc Đà thề diệt cả Hồng Nghĩa; Long Đầu Hồng Nghĩa là Chung Trấn phải cầu {tuong-thien-sinh} đứng ra dàn xếp.',
  },
  {
    y: '1987',
    t: 'Tịnh Khôn trở về',
    p: 'Thảo hài {tinh-khon} quay lại Hồng Kông, đem thế lực xã hội đen lấn vào giới làm phim.',
  },
  {
    y: 'Trước 1992',
    t: 'Hạo Nam vào Hồng Hưng',
    p: 'Bị {tinh-khon} bắt nạt suốt một thời gian dài, mẹ lại lâm bệnh nặng, cậu học trò {tran-hao-nam} được {dai-phi} bỏ tiền cho mẹ lên bàn mổ, rồi giới thiệu tới {dai-ca-b} — người cầm quyền Causeway Bay. Năm ấy Hạo Nam mới mười bốn tuổi.',
  },
  {
    y: '16/4/1992',
    pub: true,
    t: 'Kỳ 1 ra sạp',
    p: 'Ngưu Lão (牛佬) viết, Luân Dụ Quốc (倫裕國) vẽ chính. Kỳ đầu tiên tặng kèm tấm poster hai trang Trần Hạo Nam và A Tế, bán được 17.400 bản.',
  },
  {
    y: '1992',
    yk: 'issue',
    arc: 'Nguyên Thanh Nam thiên · kỳ 1–21',
    t: 'Sát thủ Nhật tới Hồng Kông',
    p: 'Nguyên Thanh Nam (原青男) của Yamaguchi-gumi sang Hồng Kông truy sát {lap-hoa-chinh-nhan} — kẻ đã bắn chết tổ trưởng đời 4 — và lôi kéo các bang Hồng An, Hồng Nghĩa, Hồng Lạc, Phúc Nghĩa. {tran-hao-nam} bị cuốn vào, quen Lập Hoa và cô gái nói lắp {to-a-te}. Môn sinh {sao-bi} lén đưa tin cho địch, khiến cả nhà A Tế bị giết. Nguyên Thanh Nam chết dưới tay Lập Hoa ở hội cướp pháo hoa Trường Châu.',
  },
  {
    y: '1992',
    yk: 'issue',
    arc: 'Tịnh Khôn thiên · kỳ 22–42',
    t: 'Tịnh Khôn mua ghế Long Đầu',
    p: 'Đắc tội {tuong-thien-sinh}, sắp bị giáng chức, {tinh-khon} mua chuộc bạch chỉ phiến {tran-dieu} để đoạt ghế Long Đầu. Hắn ngồi lên ghế thật — nhưng đó là bẫy của Trần Diệu: tân Long Đầu phải thay Hồng Hưng sang Đài Loan đàm phán với Yamaguchi-gumi về cái chết của Nguyên Thanh Nam.',
  },
  {
    y: '1993',
    yk: 'issue',
    arc: 'Tịnh Khôn thiên · kỳ 22–42',
    t: 'Máy bay của Tịnh Khôn rơi',
    p: 'Đàm phán đổ vỡ; {tinh-khon} bị vu là kẻ giết Nguyên Thanh Nam, bị Yamaguchi-gumi, Trúc Liên Bang cùng các băng Đài Loan vây đánh. {tran-hao-nam} và {son-ke} cũng sang Đài Loan truy sát hắn; Sơn Kê ở lại, lấy {dinh-dao} và dựng cơ nghiệp ở đó. Tịnh Khôn trốn về bằng máy bay, máy bay rơi, hắn mất tích. {tuong-thien-sinh} lấy lại ghế Long Đầu.',
  },
  {
    y: '1993',
    yk: 'issue',
    arc: 'Hoa Tử Vinh thiên · kỳ 43–79',
    t: 'B ca chết',
    p: '{hoa-tu-vinh}, cháu đích tôn của {ton-dung} bên Trúc Liên Bang, nhắm vào Causeway Bay. Con chó chọi “T tiên sinh” của hắn cắn chết {dai-ca-b}; hắn còn dùng cái chết ấy chia rẽ {tran-hao-nam} với {dai-phi}, và dụ {to-a-te} — khi ấy mất trí nhớ — sa vào ma túy. Hạo Nam thắng cuộc bầu ghế cầm quyền Causeway Bay; Hoa Tử Vinh chết dưới tay chính A Tế.',
  },
  {
    y: '1994',
    yk: 'issue',
    arc: 'Tịnh Khôn hồi quy thiên · kỳ 80–148',
    t: 'Tịnh Khôn trở lại',
    p: 'Không chết trong vụ máy bay rơi, {tinh-khon} được Tào Tứ (曹四) ở Đại Lục chống lưng, lập một nhánh Hồng Hưng riêng trên đảo Hồng Kông với sự giúp sức của {a-lang} bên Đông Anh, và tháng 8 đại chiến với {tran-hao-nam}. {son-ke} từ Đài Loan về nện hắn một trận; hắn trả đũa bằng cách cướp KK — em gái {dai-phi} — ngay giữa đám cưới của cô với {dai-thien-nhi}. Hạo Nam tát Sơn Kê trước mặt mọi người, và tình anh em của hai người chấm dứt từ đó.',
  },
  {
    y: '1994–1995',
    yk: 'issue',
    arc: 'Tịnh Khôn hồi quy thiên · kỳ 80–148',
    t: 'Tịnh Khôn bị thiêu chết',
    p: '{cap-ly} — tay đua xe Tào Tứ lôi ra từ trại tử tù cho Tịnh Khôn dùng — nhìn rõ bộ mặt chủ mình và quay sang giúp {tran-hao-nam}. Cuối cùng {tinh-khon} bị Hạo Nam thiêu chết.',
  },
  {
    y: '1995–1996',
    yk: 'issue',
    arc: 'Ô Nha thiên · kỳ 149–219',
    t: 'Ô Nha rơi xuống biển',
    p: 'Kẻ thù đổi sang Đông Anh và Ngũ Hổ của nó. Con hổ đầu tiên là {o-nha}, kẻ từng giết chính đại ca mình ở Cửu Long Thành Trại. Trận cuối: {tieu-dien-ho} bị {thai-tu} kẹp nát tay bằng thang máy rồi bị {thien-thu} xé làm đôi; Ô Nha rơi xuống biển, mất tích.',
  },
  {
    y: '1996–1998',
    yk: 'issue',
    arc: 'Diệu Dương thiên · kỳ 220–336',
    t: 'Diệu Dương mưu diệt Hồng Hưng',
    p: '{lac-da} giao cho {loi-dieu-duong} — con hổ khôn nhất — việc thống nhất giang hồ. Diệu Dương đưa {sinh-phien} lên ghế Tuen Mun, gài người cầm quyền Kwun Tong là Đại Vũ (大宇) vào tù chung thân, lôi kéo người cầm quyền North Point là Phì Lão Lê (肥佬黎). {tran-hao-nam} phá từng nước, đấu tay đôi đánh chết Phì Lão Lê; Diệu Dương mất phi vụ ma túy với Gloria — người bạn qua mạng của Hạo Nam — và phải bỏ trốn.',
  },
  {
    y: '1999',
    arc: 'Kim Mao Hổ thiên · kỳ 337–368',
    t: 'Đại Phi xuống tóc',
    p: 'Trên phố Lockhart, {kim-mao-ho} giết hai người phụ nữ của {dai-phi} là Hoa Oa (華娃) và Karen. Đau đớn tột cùng, Đại Phi xuống tóc đi tu.',
  },
  {
    y: '1999–2000',
    yk: 'issue',
    arc: 'Thủy Linh thiên · kỳ 369–409',
    t: '“Long Đầu giấu mặt” của Đông Anh',
    p: '{thuy-linh} — người tình của Long Đầu Đông Anh đời 2 Lạc Chính Võ (駱正武), người từng thay ông nhiếp chính bang năm năm — lộ diện. Bà đánh bại “chiến thần” {thai-tu} và khiến anh dính vào ma túy. Người kết thúc bà là {lap-hoa-chinh-nhan}: Thủy Linh chết dưới thanh đao Nhật của anh.',
  },
  {
    y: '2000',
    yk: 'issue',
    arc: 'Thiên Sinh – Thiên Dưỡng thiên · kỳ 409–461',
    t: 'Hồng Hưng Phân Bộ ra đời',
    p: '{tuong-thien-duong}, em ruột Long Đầu, ra tù và lập Hồng Hưng Phân Bộ (洪興分部), nhánh Hồng Hưng của riêng mình.',
  },
  {
    y: '2000–2002',
    yk: 'issue',
    arc: 'kỳ 409–539',
    t: 'Di sản của Thủy Linh',
    p: 'Các đệ tử của Thủy Linh trở mặt vì gia sản bà để lại. Thương Thiên (傷天) xé di chúc, phản sang Phân Bộ, rồi bị sư đệ Trường Tam bẻ gãy xương sống giữa chốn đông người. Yêu Thủy Linh say đắm, {cam-long-ho} căm thù {lap-hoa-chinh-nhan} tận xương; Cửu Muội — đệ tử thứ chín của bà, người yêu Lập Hoa — một mình tới xin hắn dừng tay, và chết trong tay hắn. Lập Hoa báo thù: Cầm Long Hổ bị lửa thiêu chết trong một xưởng gỗ.',
  },
  {
    y: '2001',
    t: 'Sơn Kê mất một mắt',
    p: 'Ở khách sạn Viên Sơn (圓山大飯店), Đài Bắc, {son-ke} quyết đấu với Hoành Mi (橫眉) — “Lãnh Diện Hổ” của Đông Anh. Anh đánh chết đối thủ nhưng mất một mắt, và từ đó tính tình đổi khác: ngông cuồng, hống hách, coi trời bằng vung.',
  },
  {
    y: '2002',
    yk: 'issue',
    arc: 'Đông Anh ngũ hổ thiên · kỳ 461–539',
    t: 'Trận Hỏa Thạch Châu',
    p: '{loi-dieu-duong}, {o-nha} — vừa được đánh thức trí nhớ — và {kim-mao-ho} hợp sức giết {dai-dau-tu}, môn sinh thân tín của {tran-hao-nam}. Hồng Hưng và Đông Anh dốc toàn lực, nghìn người giáp lá cà ở Hỏa Thạch Châu (火石洲), và Hồng Hưng thắng tuyệt đối. Hạo Nam giết Ô Nha bằng rìu và hạ Kim Mao Hổ; Diệu Dương chết dưới tay {hoi-cau}. Sau trận, {lac-da} chọn lứa Ngũ Hổ mới, trong đó có {dai-dong}, {a-lang} và {cap-ly}.',
  },
  {
    y: '2002–2003',
    yk: 'issue',
    arc: 'Thái Tử phản biến thiên · kỳ 540–561',
    t: 'Thái Tử đổi phe',
    p: '{thai-tu} đổi sang Phân Bộ, làm “ngân hộ pháp”, rồi đánh chết Tommy — cận vệ thân tín của {tuong-thien-sinh}. Long Đầu ra lệnh cho {tran-hao-nam} xử tử bạn mình; Hạo Nam lại lén giúp Thái Tử trốn khỏi Hồng Kông.',
  },
  {
    y: '2003',
    yk: 'issue',
    arc: 'Đại Thiên Nhị thiên · kỳ 562–583',
    t: 'Đại Thiên Nhị thua Xa Bảo Sơn',
    p: 'Ở Pháo Đài Sơn (Fortress Hill), {dai-thien-nhi} đấu tay đôi với {xa-bao-son}, đại tướng của Phân Bộ, và thua. Vương Bác Nhân (王博仁) — đệ tử của {lap-hoa-chinh-nhan} — hộ tống đại ca rút đi thì bị chém chết.',
  },
  {
    y: '2003–2005',
    yk: 'issue',
    arc: 'Giang hồ xếp hạng chiến · kỳ 584–741',
    t: 'Giải Cự nhân giang hồ',
    p: '{xa-bao-son} thỏa thuận với cảnh sát mở giải xếp hạng “Cự nhân giang hồ” cho giang hồ bớt đổ máu. Ngay vòng mười sáu, {lap-hoa-chinh-nhan} thua hắn nhưng để lại vết chém hủy dung bên trái mặt hắn; sau giải, Lập Hoa sang Nhật gieo mình từ vách núi Phú Sĩ. {tran-hao-nam} thua {a-lang}, người lên đài để giành quyền nuôi đứa con của chính Hạo Nam. Xa Bảo Sơn giành “đại lộ nguyên soái”; Hạo Nam và {thai-tu} vào hàng “nhị lộ nguyên soái”; {son-ke}, {dai-dong} và Lam Kình (藍鯨) của Tam Liên Đường là ba “song hoa hồng côn”. Giải đấu cũng làm rạn tình Sơn Kê với Hạo Nam và {han-tan} — mồi lửa của cuộc chiến Hồng Hưng – Độc Xà về sau.',
  },
  {
    y: '2005',
    yk: 'issue',
    arc: 'Phân Bộ phúc vong thiên · kỳ 742–857',
    t: 'Phân Bộ bị diệt',
    p: '{tran-hao-nam} dẫn liên quân tinh nhuệ của các bang vây diệt Phân Bộ. {bao-bi} chết trong ổ phục kích ở Las Vegas; {tuong-thien-duong} và {xa-bao-son} trốn sang Colombia. Hạo Nam cũng mất quân sư Lão Yêu (老妖) và hai môn sinh; sau trận ấy anh thành “cự nhân giang hồ” thật sự, môn sinh trực hệ hơn một nghìn.',
  },
  {
    y: '2006',
    t: 'Sơn Kê thành con nuôi Tôn Dung',
    p: 'Trước khi chết, {ton-dung} của Trúc Liên Bang nhận {son-ke} làm con nuôi và giao toàn bộ địa bàn của mình cho anh. Thế lực Sơn Kê tăng vọt.',
  },
  {
    y: '2006–2007',
    yk: 'issue',
    arc: 'K-1 tranh bá thiên · kỳ 858–1012',
    t: 'Giải K-1 thế giới',
    p: '{tran-hao-nam} cùng {han-tan} và Lam Kình buôn dầu lậu Trung Đông, chọc giận các băng quốc tế; biệt thự của {tuong-thien-sinh} bị đánh bom. Lần đầu tiên các bang Hồng Kông chung tay đối ngoại: Hạo Nam dẫn đội Hồng Kông dự giải K-1 thế giới và vào tới tốp tám. Cũng ở giải này {thai-tu} được thuyết phục trở về Hồng Hưng.',
  },
  {
    y: '2007',
    yk: 'issue',
    arc: 'Kỳ 1000 · ra ngày 16/7/2007',
    t: 'Hạo Nam làm Long Đầu đời 3',
    p: 'Kỳ thứ một nghìn, bìa ép kim, vẽ cảnh {tran-hao-nam} được phong Long Đầu đời 3 của Hồng Hưng giữa vùng biển quốc tế. {tuong-thien-sinh} trao ghế, nhưng thực quyền vẫn nằm trong tay ông.',
  },
  {
    y: '2007',
    yk: 'issue',
    arc: 'Vĩnh biệt Tô A Tế thiên · kỳ 1012–1060',
    t: 'A Tế chết',
    p: 'Đêm trước ngày cưới với {tran-hao-nam}, {to-a-te} bị Maggie — người tình của {xa-bao-son}, cố ý tiếp cận cô — bán đứng, và bị Xa Bảo Sơn bắn chết. Hạo Nam nghi oan cho {a-da} và giết cô; {lam-nhan} phục kích chém đứt tay phải anh. Hạo Nam trọng thương lại bị truy tố, và {dai-phi} tạm làm Long Đầu cho tới khi anh được thả.',
  },
  {
    y: '7/1/2008',
    t: 'Một ngày, hai cái chết',
    p: 'Trong trận quyết chiến ở một nhà xưởng tại Kam Tin (錦田), {son-ha-trung-tu} đâm thanh sắt xuyên ngực {xa-bao-son}, và {tran-hao-nam} phân thây hắn. Cùng ngày, {tuong-thien-duong} bị vệ sĩ giết ngay trong biệt thự của anh trai, thọ 58 tuổi.',
  },
  {
    y: '2008',
    t: 'Đại Đông làm Long Đầu Đông Anh',
    p: '{lac-da} chết vì ung thư gan giai đoạn cuối. Trên giường bệnh, ông điểm mặt {dai-dong} làm Long Đầu đời 4, tin rằng Đại Đông sẽ không tiếc gì để vực Đông Anh dậy. Chỉ trong vài năm, Đông Anh thành bang số một Hồng Kông.',
  },
  {
    y: '2008',
    yk: 'issue',
    arc: 'Hạnh Hoa Lâu thiên · kỳ 1061–1136',
    t: 'Đại chiến Độc Xà Bang',
    p: 'Bị chính quyền truy bắt, {tran-hao-nam} phải nhờ {son-ke} dùng quan hệ chính trị ở Đài Loan cứu mình, và trả giá bằng bốn địa bàn lớn, trong đó có Causeway Bay, Tsim Sha Tsui và Kwai Tsing. Rồi anh tuyên chiến: dẫn mười người cầm quyền, mượn thêm hai hổ Đông Anh, vượt biển sang Đài Loan liên kết Thiên Đạo Minh đánh Độc Xà Bang. Ở trận Hạnh Hoa Lâu (杏花樓), {thai-tu} đánh chết phó bang chủ bù nhìn Trần Quốc Hùng (陳國雄); Hạo Nam bị vây, được {dai-pham} và {sinh-phien} cứu ra — thắng mà thảm.',
  },
  {
    y: '11/2008',
    arc: 'Thệ bất đê đầu thiên · kỳ 1137–1170',
    t: 'Y Kiện tự sát',
    p: 'Phó bang chủ Độc Xà {dia-trung-hai} lẻn sang Hồng Kông báo thù. Ở trận Sai Kung (西貢), người cầm quyền Kowloon City {y-kien} thua hắn và tự sát chứ không chịu cúi đầu. {diec-long} lên thay bạn giữ Kowloon City.',
  },
  {
    y: '2009',
    yk: 'issue',
    arc: 'Hồng Hưng bát tráng sĩ thiên · kỳ 1171–1279',
    t: 'Hạo Nam mất ghế',
    p: '{tran-hao-nam} mê chứng khoán, cùng cô bạn gái môi giới Baby thua sạch hơn trăm triệu rồi sa vào ma túy. {tuong-thien-sinh} bãi chức Long Đầu của anh, giao {tran-dieu} tạm quyền.',
  },
  {
    y: '9/8/2009',
    arc: 'Hồng Hưng bát tráng sĩ thiên · kỳ 1171–1279',
    t: 'Phúc Điền',
    p: 'Độc Xà Bang và Đông Anh làm lễ kết minh ở Phúc Điền (福田), Thâm Quyến, để cùng diệt Hồng Hưng. {tran-hao-nam} một mình xông vào biển gần sáu nghìn người. Bảy người cầm quyền lao tới cứu anh, và sáu người chết: {dai-thien-nhi}, {thai-tu}, {hoi-cau}, {sinh-phien}, {son-ha-trung-tu}, {diec-long}. Hạo Nam và {dai-phi} sống sót trong tình trạng trọng thương — {dai-dong} không nỡ giết Hạo Nam, cố ý đánh anh ngất rồi vứt ra đường. Hạo Nam dạt sang Lào.',
  },
  {
    y: '11/2009',
    yk: 'reader',
    t: 'Hàn Tân làm Long Đầu đời 4',
    p: 'Vắng mặt ở Phúc Điền vì đang ở xa, {han-tan} về Hồng Kông và được {tuong-thien-sinh} tiến cử làm Long Đầu đời 4. Lớp con cháu Hồng Hưng — {luong-gia-nhan}, {cam-thuong-vo}, {tu-the-phi}, {ly-chi-cao}, {y-van-hoa} — khi ấy còn ẵm ngửa.',
  },
  {
    y: '1/2012',
    yk: 'reader',
    t: 'Đại Đông bị bắn',
    p: 'Để báo thù cho Phúc Điền, {han-tan} bước vào tửu lầu hải sản Hỷ Lâm Môn (喜臨門海鮮酒家), nơi {dai-dong} đang ăn tối cùng gia đình, và bắn chết ông. Đứa con trai nhỏ {tieu-dong} chứng kiến tất cả. Tứ Hải (四海) lên làm quyền Long Đầu Đông Anh.',
  },
  {
    y: '2/2012',
    yk: 'reader',
    t: 'Sơn Kê chết',
    p: 'Tháng giêng âm lịch, khi {son-ke} rời tiệc xuân ở một tửu lầu tại Đài Bắc, {dai-pham} và {ta-duy} xông lên truy sát. Đàn em liều mình che chắn, anh chạy lên sân thượng; tay không đấu với Đại Phạm, anh đánh trọng thương eo đối thủ nhưng vẫn bị ném xuống. Giang hồ xếp lại thứ bậc: Đông Anh sáu vạn hội viên đứng đầu, Tam Liên Đường bốn vạn rưỡi thứ hai, Hồng Hưng chỉ còn ba vạn, xếp thứ ba.',
  },
  {
    y: '2027',
    yk: 'reader',
    arc: 'Từ kỳ 1280 · phát hành từ 2010',
    t: 'Lớp con cháu trưởng thành',
    p: 'Truyện nhảy qua mười mấy năm. Lớp con cháu Hồng Hưng xuất hiện trong dáng người trưởng thành, mỗi người một chặng truyện riêng: {cam-thuong-vo} và {tu-the-phi}, rồi {luong-gia-nhan}, {ly-chi-cao}, {y-van-hoa}. Hồng Hưng tụt xuống thứ tư giang hồ, sau Đông Anh, Tam Liên Đường và Hòa Hưng Hòa (和興和).',
  },
  {
    y: '2011',
    yk: 'issue',
    arc: 'Trần Hạo Nam ở Lào · kỳ 1389–1436',
    t: 'Hạo Nam ở Lào',
    p: 'Ở Lào, {tran-hao-nam} học quyền Lào, võ công tiến vượt bậc, đánh những trận sinh tử ở đấu trường ngầm. Anh lập bang “Mãnh Thái” (猛傣), hạ Hắc Cổ (黑古) — kẻ nắm trật tự ngầm ở đó — và có người vợ Lào {tai-nha}, người bị Cống Tang (貢桑) chém cụt hai chân trong cuộc chiến ấy.',
  },
  {
    y: '2012',
    yk: 'issue',
    arc: 'Tái lập mười hai tọa quán · kỳ 1481–1495',
    t: 'Mười hai tọa quán',
    p: 'Đông Anh suy yếu vì nội loạn, Tam Liên Đường thay Long Đầu mà thiếu người tài. Thấy thời cơ đã tới, {han-tan} chuyển từ thủ sang công: nâng “người cầm quyền” (揸FIT人) lên thành “tọa quán” (坐館) và tổ chức lại mười hai ghế. {luong-gia-nhan} giành ghế Kwun Tong — người đầu tiên trong lớp con cháu tám tráng sĩ Phúc Điền bước lên hàng cao tầng.',
  },
  {
    y: '2013',
    yk: 'issue',
    arc: 'Huyết chiến Mã Huệ Lan · kỳ 1640–1658',
    t: 'Tưởng Thiên Sinh quỳ xuống',
    p: '{tran-hao-nam} đánh bại {tinh-ma}, giành ghế tọa quán Sham Shui Po. Mất con trong cuộc chiến ấy, Tịnh Ma chỉ còn nghĩ tới chuyện giết anh. Khi Hạo Nam suýt bắn chết bà, {tuong-thien-sinh} — kiệt quệ vì ung thư gan — lê tấm thân bệnh tới, quỳ xuống xin anh tha cho bà. Một tuần sau, ông qua đời.',
  },
  {
    y: '2014',
    yk: 'issue',
    arc: 'Ngũ hổ quy thiên · kỳ 1681–1731',
    t: 'Tứ Hải bị xử bắn',
    p: 'Đông Anh nhắm vào tọa quán North Point {ly-chi-cao}, và hai bang quyết chiến. {tran-hao-nam} giáng đòn nặng vào cơ ngơi của Tứ Hải ở Đại Lục; Tứ Hải — quyền Long Đầu Đông Anh — bị tòa án Đại Lục kết tội buôn ma túy và xử bắn.',
  },
  {
    y: '2014',
    yk: 'issue',
    arc: 'Địa Trung Hải – chặng cuối · kỳ 1731–1766',
    t: 'Địa Trung Hải chết',
    p: 'Bị {dinh-dao} lừa rằng mình sắp chết vì ung thư não, {dia-trung-hai} sang Hồng Kông tìm {tran-hao-nam} lần cuối. Hai người cùng lăn xuống vực: Địa Trung Hải chết, Hạo Nam trọng thương hôn mê.',
  },
  {
    y: '7/2015',
    pub: true,
    t: 'Độc giả hồi sinh Lập Hoa',
    p: 'Ngưu Lão mở chiến dịch “Kinh thiên trùng sinh” (驚天重生大行動), cho độc giả bỏ phiếu hồi sinh {lap-hoa-chinh-nhan} hoặc {loi-dieu-duong}. Lập Hoa được sống lại với tám phần mười số phiếu thuận, và trở lại trong chặng “Lập Hoa và Lôi Đình — tái chiến giang hồ” (kỳ 1862–1930).',
  },
  {
    y: '2016–2017',
    yk: 'issue',
    arc: 'Diệt Đông Anh thiên · kỳ 1931–2044',
    t: 'Đông Anh sụp đổ',
    p: 'Để báo thù cho cha, Lôi Đình (雷霆) — con trai {loi-dieu-duong} — bắn tỉa cao tầng Đông Anh rồi đổ tội cho Hồng Hưng, châm ngòi cuộc chiến diệt bang giữa hai bên. {tu-the-phi} bị chém từ cổ tới eo mà chết; {tran-hao-nam} giết hổ Đông Anh Hắc Tử (黑仔) ở Mong Kok. Long Đầu Đông Anh {tieu-dong} thua chạy sang Đài Loan, nương nhờ Độc Xà Bang.',
  },
  {
    y: '2017',
    yk: 'issue',
    arc: 'Sát Kế Bang thiên · kỳ 2045–2088',
    t: 'Triệu Kế Bang chết',
    p: '{han-tan} thuê {lap-hoa-chinh-nhan} và {ta-duy} sang Đài Loan giết Triệu Kế Bang (趙繼邦) — con trai {son-ke}, bang chủ Độc Xà Bang. Ám Hắc Chi Môn cử sát thủ tới bảo vệ hắn, và lần lượt bỏ mạng. Kế Bang trọng thương; vì vụ ám sát làm cả bang mất mặt, chính mẹ hắn — {dinh-dao} — rút bình dưỡng khí của con.',
  },
  {
    y: '2017–2019',
    yk: 'issue',
    arc: 'Ai là Du Tử Kiện · kỳ 2089–2222',
    t: 'Cha con nhận nhau',
    p: '{tran-hao-nam} phát hiện đứa con trai {du-tu-kien} đang làm cảnh sát chìm trong Hồng Hưng dưới cái tên Hạo Nhiên (浩然). Cha con nhận nhau; Hạo Nam bắt con về Đài Loan, tránh xa cả xã hội đen lẫn cảnh sát.',
  },
  {
    y: '5/2018',
    yk: 'issue',
    t: 'Cự tinh chi chiến',
    p: 'Thế lực Hồng Hưng và Tam Liên Đường ngang ngửa; hai bên mở “Cự tinh chi chiến” (巨星之戰) để định thứ bậc và quyết xem địa bàn cũ của Đông Anh thuộc về ai. {tran-hao-nam} giết {ngu-co} — người bạn cũ cố tình đánh liều để ép anh xuống tay — nhưng thua {kim-ton-quy} của Độc Xà Bang. {cam-thuong-vo} chọc mắt một quyền vương Thái Lan để giành chiến thắng.',
  },
  {
    y: '1/2019',
    yk: 'issue',
    arc: 'kỳ 2190–2209',
    t: 'Hạo Nam làm Long Đầu đời 5',
    p: 'Ở kỳ 2190, {tran-hao-nam} “bức cung” {han-tan}, buộc người bạn cũ thoái vị; tới kỳ 2209, qua bỏ phiếu, anh trở thành Long Đầu đời 5 — người duy nhất hai lần ngồi chiếc ghế ấy.',
  },
  {
    y: '2019',
    yk: 'issue',
    arc: 'Phương Thịnh Mãn thiên · kỳ 2223–2263',
    t: 'Nhất đới nhất lộ',
    p: 'Phó bang chủ Độc Xà {phuong-thinh-man} sang Hồng Kông dựng chuỗi cứ điểm “Nhất đới nhất lộ” (一帶一路) để hút tiền, hút người và cướp địa bàn. Hồng Hưng phản công khắp các khu; {y-van-hoa} giết “Bạch tiên sinh” Bạch Dương (白揚), {luong-gia-nhan} chém Vương Quán (王冠) đứt làm đôi. Nhờ {kim-ton-quy} dẫn viện binh tới, hắn không thua trắng, nhưng bị nhìn thấu dã tâm và phải rời Độc Xà, sang bang Lão Lợi (老利).',
  },
  {
    y: '2/2020',
    yk: 'issue',
    arc: 'Lập Hoa – Hạo Nam: sinh tử quyết · kỳ 2303–2335',
    t: 'Trận Trung Hoàn',
    p: '{tran-hao-nam} quyết thống nhất giang hồ, giết Long Đầu Hòa Hưng Hòa là Xà Phu (蛇夫) ngay giữa bàn đàm phán. Các bang còn lại — Tam Liên Đường, Trường Lạc, Trung Hưng, Hòa Ký, Độc Xà, Đông Anh, Lão Lợi và tàn quân Hòa Hưng Hòa — kết liên quân dưới tay Long Đầu Hòa Ký Cao Văn Bưu (高文彪), quyết chiến với Hồng Hưng bên bờ biển Trung Hoàn. {lap-hoa-chinh-nhan}, mang lệnh Ám Hắc Chi Môn phải giết Hạo Nam, giao đấu với bạn; Hạo Nam đâm anh rơi xuống cảng Victoria — đúng lúc Lập Hoa phóng đao giết kẻ đang chĩa súng vào Hạo Nam. Phút chót, {phuong-thinh-man} chém Hạo Nam hai nhát; {dai-phi} che chở anh rút khỏi trận.',
  },
  {
    y: '4/2020',
    yk: 'issue',
    t: 'Lương Gia Nhân làm Long Đầu đời 6',
    p: 'Theo lời tiến cử của {han-tan}, {luong-gia-nhan} thành Long Đầu đời 6. {tran-hao-nam} không quay lại ghế; anh về Lào sống với {tai-nha}. Kỳ cuối kể rằng năm năm sau, Hồng Hưng đứng thứ hai giang hồ — chỉ sau Lão Lợi của Phương Thịnh Mãn, trên Tam Liên Đường.',
  },
  {
    y: '30/4/2020',
    pub: true,
    t: 'Kỳ 2335 — “Đại kết cục”',
    p: 'Sau 28 năm và 2.335 kỳ, Cổ Hoặc Tử khép lại. Bìa kỳ cuối vẽ Trần Hạo Nam ngoảnh lại giữa đám đông.',
  },
];

// Ai ngồi ghế Long Đầu. Ghi chú ngắn: năm, và năm ấy từ đâu ra nếu không phải truyện ghi.
export const LINEAGE = {
  hh: [
    ['Tưởng Chấn (蔣震)', 'Sáng lập, 1930'],
    ['{tuong-thien-sinh}', 'Đời 2, từ 1975'],
    ['{tinh-khon}', 'Mua ghế, 1992–1993'],
    ['{tran-hao-nam}', 'Đời 3, kỳ 1000 (2007)'],
    ['{dai-phi}', 'Tạm quyền, 2007'],
    ['{tran-dieu}', 'Tạm quyền, 2009'],
    ['{han-tan}', 'Đời 4, 11/2009 (độc giả suy ra)'],
    ['{tran-hao-nam}', 'Đời 5, kỳ 2209 (2019)'],
    ['{luong-gia-nhan}', 'Đời 6, 4/2020'],
  ],
  da: [
    ['Lâm Tam (林三)', 'Sáng lập, sau 1911'],
    ['Lạc Chính Võ (駱正武)', 'Đời 2'],
    ['{thuy-linh}', 'Nhiếp chính năm năm'],
    ['{lac-da}', 'Đời 3, mất 2008'],
    ['{dai-dong}', 'Đời 4, 2008–2012'],
    ['Tứ Hải (四海)', 'Quyền Long Đầu'],
    ['{tieu-dong}', 'Con Đại Đông, về dựng lại bang'],
  ],
};

export const GLOSSARY = [
  ['Cổ Hoặc Tử', '古惑仔', 'Tiếng Quảng chỉ đám thanh niên đầu gấu, lăn lộn giang hồ.'],
  ['Long Đầu', '龍頭', 'Người đứng đầu cả bang hội.'],
  ['Người cầm quyền', '話事人 / 揸fit人', 'Người nắm một khu (địa bàn) của bang. Hồng Hưng có mười hai ghế, lập từ năm 1975.'],
  ['Tọa quán', '坐館', 'Tên gọi mới của mười hai người cầm quyền Hồng Hưng, từ khi Hàn Tân tổ chức lại bang (truyện ra năm 2012).'],
  ['Đường chủ', '堂主', 'Người đứng đầu một “đường” — một chi nhánh của bang.'],
  ['Đại để', '大底', 'Đại ca tầm trung, có môn sinh riêng, đứng dưới người cầm quyền.'],
  ['Hồng côn', '紅棍 · 426', 'Tay đánh hàng đầu, người ra tay khi bang cần.'],
  [
    'Song hoa hồng côn',
    '雙花紅棍',
    'Danh hiệu cho hồng côn xuất sắc nhất. Lập Hoa Chính Nhân có được sau khi đánh bại mười đại hồng côn của giang hồ; giải Cự nhân giang hồ phong thêm Sơn Kê, Đại Đông và Lam Kình.',
  ],
  [
    'Đại lộ / nhị lộ nguyên soái',
    '大路元帥 · 二路元帥',
    'Danh hiệu xếp hạng cao thủ: đại lộ là bậc trên, nhị lộ bậc kế. Ở giải Cự nhân giang hồ, Xa Bảo Sơn giành đại lộ; Hạo Nam và Thái Tử vào hàng nhị lộ. Thủy Linh cũng mang danh đại lộ nguyên soái khi nhiếp chính Đông Anh.',
  ],
  ['Bạch chỉ phiến', '白紙扇 · 415', 'Quân sư, lo mưu kế.'],
  ['Thảo hài', '草鞋 · 432', 'Người liên lạc, đưa tin.'],
  ['Tứ cửu tử', '四九仔 · 49', 'Thành viên bình thường, lính lác.'],
  ['Môn sinh', '門生', 'Đàn em trực tiếp của một đại ca.'],
  ['Hoàng chỉ huynh đệ', '黃紙兄弟', 'Anh em kết nghĩa, uống máu ăn thề trên tờ giấy vàng.'],
  ['Đổi bang', '過檔', 'Bỏ bang này sang bang khác.'],
  ['Trốn đi', '著草', 'Lánh khỏi Hồng Kông khi gặp nạn.'],
  ['Xuân minh', '春茗', 'Tiệc đầu năm của bang hội.'],
  ['Ngũ Hổ Đông Anh', '東英五虎', 'Năm tướng mạnh nhất Đông Anh — chế độ bang này dùng để đối trọng với mười hai người cầm quyền của Hồng Hưng. Từ thời Lạc Chính Võ đã qua nhiều lứa.'],
  ['Thủy Linh thập kiệt', '水靈十傑', 'Mười đệ tử của Thủy Linh, ngang danh với Ngũ Hổ Đông Anh.'],
  ['Bát đại sơn đường', '八大山堂', 'Tám “sơn đường” lớn của Độc Xà Bang, mỗi đường một đường chủ. Sơn Kê từng kiêm đường chủ Thái Hoa sơn đường (太華山堂).'],
  ['Ám Hắc Chi Môn', '暗黑之門', 'Tổ chức sát thủ dưới trướng Yamaguchi-gumi. Lập Hoa Chính Nhân là sát thủ số 4; Tá Duy từng là số 1.'],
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
