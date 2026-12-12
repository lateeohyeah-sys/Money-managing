// Hồng Hưng Phân Bộ (洪興分部).

export const PHAN_BO = [
  {
    id: 'tuong-thien-duong',
    name: 'Tưởng Thiên Dưỡng',
    zh: '蔣天養',
    sc: '蒋天养',
    en: 'Chiang Tin-yeung',
    aka: 'Nhị thúc (二叔)',
    faction: 'pb',
    seal: '養',
    short: 'Người lập Hồng Hưng Phân Bộ',
    fate: 'dead',
    fateText: 'Bị vệ sĩ của anh trai bắn chết (7/1/2008)',
    lead: 'Con trai thứ của người sáng lập Hồng Hưng, em ruột Tưởng Thiên Sinh. Ra tù, ông tách ra lập Hồng Hưng Phân Bộ, thành đối thủ của chính anh trai — cuộc huynh đệ tương tàn chỉ khép lại bằng cái chết của ông.',
    facts: [
      ['Cha', 'Tưởng Chấn (蔣震)'],
      ['Anh trai', '{tuong-thien-sinh}'],
      ['Cánh tay phải', '{xa-bao-son}'],
      ['Thành lập', 'Hồng Hưng Phân Bộ, trước năm 1997'],
    ],
    life: [
      {
        h: 'Ra tù, lập Phân Bộ',
        p: [
          'Sau khi ra tù, Tưởng Thiên Dưỡng lập Hồng Hưng Phân Bộ (洪興分部) trước năm 1997. Trụ cột của Phân Bộ là {xa-bao-son} — người coi ông như cha, gọi ông là “Nhị thúc”. Có lúc cả {thai-tu} cũng bỏ sang làm “Ngân hộ pháp” cho Phân Bộ, và {bao-bi} cũng trở mặt theo ông.',
        ],
      },
      {
        h: 'Thất bại',
        p: [
          'Khoảng năm 2005 (mốc độc giả suy ra), Phân Bộ bị {tran-hao-nam} dẫn quân vây diệt. Ông cùng Xa Bảo Sơn trốn sang Colombia.',
        ],
      },
      {
        h: 'Trở về và cái chết',
        y: '7/1/2008',
        p: [
          'Ông quay về Hồng Kông, mưu ám sát anh trai nhưng thất bại, và bị vệ sĩ của Tưởng Thiên Sinh bắn chết ngay trong biệt thự. Một nguồn ghi ông chết năm 58 tuổi. Cùng ngày ấy, Xa Bảo Sơn bị Hạo Nam giết.',
        ],
      },
    ],
    rel: [
      ['tuong-thien-sinh', 'Anh trai, kẻ thù'],
      ['xa-bao-son', 'Cánh tay phải, coi ông như cha'],
      ['thai-tu', 'Từng theo ông'],
      ['bao-bi', 'Từng theo ông'],
    ],
    film: '',
    notes: ['Ngày 7/1/2008 do độc giả suy ra; truyện không ghi năm.'],
  },

  {
    id: 'xa-bao-son',
    name: 'Xa Bảo Sơn',
    zh: '車寶山',
    sc: '车宝山',
    en: 'Che Bo-shan',
    faction: 'pb',
    star: true,
    seal: '寶',
    short: 'Đại tướng của Phân Bộ, kẻ giết A Tế',
    fate: 'dead',
    fateText: 'Bị Hạo Nam giết, phân thây (7/1/2008)',
    lead: 'Phản diện đáng sợ nhất của giai đoạn giữa truyện. Sống theo câu “Không làm được người hoàn hảo thì làm cầm thú” (不做完人，便為禽獸), Xa Bảo Sơn mở giải “Cự nhân giang hồ”, chiến đấu vì Tưởng Thiên Dưỡng, và giết người con gái Hạo Nam sắp cưới.',
    facts: [
      ['Phương châm', '“不做完人，便為禽獸”'],
      ['Theo', '{tuong-thien-duong} (“Nhị thúc”)'],
      ['Thân thế', 'Con riêng của {tuong-thien-sinh} (theo Baidu Baike)'],
      ['Danh hiệu', '“Đại lộ nguyên soái” ở giải Cự nhân giang hồ'],
    ],
    life: [
      {
        h: 'Người của Nhị thúc',
        p: [
          'Xa Bảo Sơn coi {tuong-thien-duong} vừa như cha vừa như anh, gọi ông là “Nhị thúc”, và là trụ cột của Hồng Hưng Phân Bộ. Theo Baidu Baike, hắn lại là con riêng của {tuong-thien-sinh} — tức đứng ở phía bên kia của chính dòng máu mình.',
        ],
      },
      {
        h: 'Giải Cự nhân giang hồ',
        p: [
          'Hắn thỏa thuận với cảnh sát để mở giải xếp hạng “Cự nhân giang hồ” (江湖巨人排名戰), và tự mình đứng hàng “Đại lộ nguyên soái”. Hắn đấu với {thai-tu} hai lần, một thắng một thua. Hắn thắng {lap-hoa-chinh-nhan} nhưng bị Lập Hoa hủy dung. Trận Cẩm Điền (錦田之戰) được coi là trận hay nhất đời hắn.',
        ],
      },
      {
        h: 'Colombia',
        p: ['Khi Phân Bộ bị vây diệt, hắn theo Tưởng Thiên Dưỡng trốn sang Colombia.'],
      },
      {
        h: 'Đêm trước đám cưới',
        y: '2008',
        p: [
          'Hắn quay lại Hồng Kông, bắt cóc {to-a-te} vào đêm trước ngày cô cưới {tran-hao-nam} và bắn chết cô.',
          'Hạo Nam báo thù: {son-ha-trung-tu} đâm thanh sắt xuyên người hắn, rồi Hạo Nam phân thây hắn (độc giả tính là ngày 7/1/2008 — cùng ngày Tưởng Thiên Dưỡng chết).',
        ],
      },
    ],
    rel: [
      ['tuong-thien-duong', '“Nhị thúc”'],
      ['tuong-thien-sinh', 'Cha ruột (theo Baidu Baike)'],
      ['to-a-te', 'Bị hắn giết'],
      ['tran-hao-nam', 'Kẻ thù, người giết hắn'],
      ['lap-hoa-chinh-nhan', 'Đối thủ, người hủy dung hắn'],
      ['thai-tu', 'Đối thủ'],
    ],
    film: '',
    notes: [],
  },
];
