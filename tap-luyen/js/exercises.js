// Thư viện động tác: mấu chốt, góc cần đạt, cách làm, lỗi hay gặp, bậc dễ hơn / khó hơn.
// Nội dung thuần (không giao diện). Số độ và cm lấy từ chính dáng của hình (js/fig/figures.js) và được
// kiểm thử đối chiếu, nên chữ và hình luôn khớp nhau. Người mẫu cao 170 cm: người khác lệch vài độ.
//
// angles: [bộ phận, con số, cách tự kiểm, số đo để kiểm thử ("tên@khung", bỏ trống nếu không đo được)]
// wrong:  [lỗi, cách sửa]
// stages: các bậc của cùng một động tác (frame: khung hình của bậc đó)
// load:   thứ tăng dần theo buổi (kg hoặc cm), xem trainer-core.js; from: mức gợi ý cho lần đầu

export const GROUPS = {
  warm: { name: 'Khởi động', icon: '🔥' },
  planche: { name: 'Planche', icon: '🎯' },
  push: { name: 'Đẩy', icon: '⬆️' },
  pull: { name: 'Kéo và bả vai', icon: '🎒' },
  core: { name: 'Bụng, nén hông', icon: '🧱' },
  joint: { name: 'Bảo vệ khuỷu, cổ tay, vai', icon: '🛡️' },
  hand: { name: 'Trồng chuối, hand hop', icon: '🤸' },
  break: { name: 'Flare, press, footwork', icon: '🌀' },
  safe: { name: 'Thoát hiểm và test', icon: '🎥' },
};

const ELBOW = ['Khuỷu', '180°', 'khoá thẳng, gồng nhẹ bắp tay, không ưỡn ngược'];
const elbow = (f = 0) => [...ELBOW, `elbow@${f}`];
const LEVEL = ['Vai – hông', 'nằm ngang', 'đường nối hai điểm song song mặt sàn khi xem video quay ngang', 'level@0=0'];

export const EX = {
  // ================= Khởi động =================
  wrist_rock: {
    name: 'Lắc cổ tay 4 hướng',
    group: 'warm',
    key: 'Gót bàn tay dính sàn suốt. Dồn vai tới cho góc cổ tay khép từ 90° còn khoảng 65°, rồi lùi về.',
    short: 'Gót tay dính sàn, góc cổ tay 90° → 65°',
    angles: [
      ['Cổ tay lúc đầu', '90°', 'cẳng tay thẳng đứng, vai ngay trên bàn tay', 'wrist@0'],
      ['Cổ tay lúc dồn tới', '65°', 'dừng khi thấy căng; không đi vào chỗ đau', 'wrist@1'],
    ],
    steps: [
      'Quỳ bốn chân, vai ngay trên cổ tay.',
      'Ngón tay chỉ ra trước: dồn tới rồi lùi 10 lần, mỗi lần 2–3 giây.',
      'Xoay ngón ra ngoài, rồi vào trong: mỗi hướng 10 lần.',
      'Úp mu bàn tay xuống sàn: thật nhẹ, 10 lần.',
    ],
    wrong: [
      ['Gót tay nhấc khỏi sàn', 'Dồn ít lại tới khi gót tay dính sàn.'],
      ['Ngón tay quay hẳn ra sau', 'Bỏ hướng này trong 4 tuần đầu vì khuỷu bạn từng đau.'],
      ['Nhói ở mặt lưng cổ tay', 'Dừng hướng đó, tập trên para hôm nay.'],
    ],
    feel: 'Căng nhẹ ở lòng cổ tay và mặt trong cẳng tay.',
    why: 'Planche trên sàn, hand hop và flare đều dồn cả người lên cổ tay đang gập. 5 phút này không bỏ.',
    ref: ['gmb_wrists', 'bm_wrists'],
  },
  wrist_palm: {
    name: 'Nâng gót bàn tay',
    group: 'warm',
    key: 'Ngón tay ép chặt sàn, chỉ nhấc gót bàn tay lên khoảng 35°, rồi hạ thật chậm.',
    short: 'Ngón ép sàn, nhấc gót tay 35°',
    angles: [
      ['Gót bàn tay nhấc', '35°', 'bằng lực ngón tay và cẳng tay, vai đứng yên', 'palm@1'],
      elbow(1),
    ],
    steps: [
      'Quỳ bốn chân như lắc cổ tay, vai trên bàn tay.',
      'Ép cả năm đầu ngón xuống sàn, nhấc gót bàn tay.',
      'Giữ 1 giây trên đỉnh, hạ trong 2–3 giây.',
    ],
    wrong: [
      ['Lấy đà bằng vai', 'Vai đứng yên, chỉ gót bàn tay di chuyển.'],
      ['Ngón tay cong lên', 'Nghĩ như đang cào sàn, ép đầu ngón xuống.'],
    ],
    feel: 'Mặt trong cẳng tay ấm và mỏi dần.',
    easier: 'Nhích gối lại gần tay cho nhẹ bớt.',
    harder: 'Làm ở tư thế chống đẩy.',
    why: 'Ngón tay là phanh khi planche và trồng chuối: ngón khoẻ thì mới giữ được thăng bằng.',
    ref: ['gmb_wrists'],
  },
  scap_push: {
    name: 'Scap push-up',
    group: 'warm',
    key: 'Khuỷu khoá thẳng, chỉ bả vai chạy: ngực chìm xuống, rồi đẩy sàn ra xa cho lưng trên gù lên 3–5 cm.',
    short: 'Khuỷu thẳng, lưng trên gù lên 3–5 cm',
    angles: [
      elbow(1),
      ['Lưng trên', '3–5 cm', 'khoảng lên xuống của phần lưng giữa hai bả vai'],
      ['Thân', 'một đường', 'từ vai tới gót, hông không võng'],
    ],
    steps: [
      'Vào tư thế chống đẩy, hai tay rộng bằng vai.',
      'Thả ngực chìm giữa hai vai, hai bả vai khép lại 1 giây.',
      'Đẩy sàn ra xa cho lưng trên gù tròn, giữ 1 giây.',
    ],
    wrong: [
      ['Khuỷu gập, thành chống đẩy', 'Khoá khuỷu, làm biên độ nhỏ lại.'],
      ['Hông võng xuống', 'Siết mông, cuộn hông nhẹ.'],
    ],
    feel: 'Bên sườn, dưới nách (cơ răng cưa).',
    easier: 'Chống gối.',
    harder: 'Kê chân cao.',
    why: 'Vị trí "đẩy sàn ra xa" ở cuối động tác chính là vị trí vai của mọi thế planche.',
    ref: ['gmb_planche'],
  },
  scap_dep: {
    name: 'Nhún vai xuống trên para',
    group: 'warm',
    key: 'Tay thẳng, ấn para xuống cho vai rời xa tai; người nhấc lên vài cm mà khuỷu không gập.',
    short: 'Khuỷu thẳng, vai ấn xuống xa tai',
    angles: [elbow(1), ['Vai – tai', 'xa nhất có thể', 'cổ trông dài ra khi soi gương hoặc xem video']],
    steps: [
      'Chống hai tay trên para, chân chạm nhẹ sàn.',
      'Thả lỏng cho vai nhún lên sát tai.',
      'Ấn para xuống, vai hạ xa tai, giữ 1 giây.',
    ],
    wrong: [
      ['Gập duỗi khuỷu', 'Khoá khuỷu, chỉ vai chạy.'],
      ['Ngả ngực ra sau', 'Kéo sườn vào, mắt nhìn thẳng.'],
    ],
    feel: 'Dưới nách và phần lưng dưới bả vai.',
    why: 'Planche và L-sit đều cần vai ấn xuống. Vai nhún lên tai là mất lực đẩy.',
    ref: ['gmb_lsit', 'box_lsit'],
  },
  catcow: {
    name: 'Cat–cow chống tay',
    group: 'warm',
    key: 'Cuộn từ xương chậu trước, rồi đẩy sàn cho cả lưng tròn như cây cầu. Tay luôn thẳng.',
    short: 'Cuộn hông trước, đẩy sàn, lưng tròn',
    angles: [elbow(1), ['Lưng', 'tròn hết cỡ', 'đỉnh cong nằm giữa hai bả vai']],
    steps: [
      'Quỳ bốn chân: vai trên tay, hông trên gối.',
      'Thả bụng, nhìn ra trước, 2 giây.',
      'Cuộn hông, hút rốn, đẩy sàn, gập cằm, giữ 2 giây.',
    ],
    wrong: [
      ['Chỉ gù vai', 'Bắt đầu bằng cuộn hông, lưng dưới tròn trước.'],
      ['Gập khuỷu', 'Đẩy sàn ra xa cho tay thẳng.'],
    ],
    feel: 'Lưng căng nhẹ, bụng dưới siết.',
    why: 'Đây đúng là dáng lưng của tuck planche, tập lúc chưa nặng để cơ thể nhớ.',
    ref: ['gb_tuck_help'],
  },

  // ================= Planche =================
  lean: {
    name: 'Planche lean chân sàn',
    group: 'planche',
    key: 'Cả người thẳng một khối rồi nghiêng cả khối ra trước. Vai vượt cổ tay 15 cm lúc mới tập, 24 cm là chuẩn, 32 cm là khó.',
    short: 'Vai vượt cổ tay 15 → 24 → 32 cm',
    angles: [
      ['Mới tập', '15°', 'vai vượt cổ tay khoảng 15 cm', 'lean@0'],
      ['Chuẩn', '25°', 'vai vượt cổ tay khoảng 24 cm, quá đầu ngón tay', 'lean@1'],
      ['Khó', '35°', 'vai vượt cổ tay khoảng 32 cm', 'lean@2'],
      elbow(1),
      ['Ngón tay', '45°', 'xoay ra ngoài cho khuỷu đỡ căng'],
    ],
    steps: [
      'Chống đẩy, vai ngay trên cổ tay, ngón tay xoay ra ngoài 45°.',
      'Đẩy sàn ra xa cho lưng trên tròn, kéo vai xa tai.',
      'Cuộn hông, siết mông: thân thành một đường.',
      'Nhón mũi chân, đẩy cả khối ra trước tới vạch của bạn rồi giữ.',
    ],
    wrong: [
      ['Mông chổng hoặc võng', 'Siết mông trước, rồi mới nghiêng.'],
      ['Khuỷu cong', 'Lùi chân lại 3–5 cm.'],
      ['Chỉ đưa đầu ra trước', 'Vai phải đi trước: nhìn vai trên video, không nhìn đầu.'],
    ],
    feel: 'Trước vai nặng, bên sườn siết, cổ tay căng nhưng không nhói.',
    harder: ['straddle_lean'],
    stop: 'Đau mặt trong khuỷu là bớt nghiêng ngay.',
    load: {
      from: 20,
      unit: 'cm',
      step: 2,
      label: 'Vai vượt cổ tay',
      how: 'Chống đẩy với vai ngay trên cổ tay, dán băng keo ở mũi chân: đó là vạch 0. Nhích chân về phía tay bao nhiêu cm thì vai vượt cổ tay khoảng bấy nhiêu.',
      top: 20,
    },
    why: 'Bài xây lực vai và gân khuỷu cho planche. Hông tụt khi tuck gần như luôn do nghiêng chưa đủ.',
    ref: ['gb_lean', 'calisthenai_lean', 'gmb_planche'],
  },
  straddle_lean: {
    name: 'Straddle lean, nhấc từng chân',
    group: 'planche',
    key: 'Hai chân dang khoảng 100°, vai vượt quá đầu ngón tay. Nhấc từng chân mà hông không xoay.',
    short: 'Chân dang 100°, hông không xoay',
    angles: [
      ['Hai chân dang', '100°', 'càng rộng càng nhẹ; vừa sức thôi, 80° cũng được', 'legs@0'],
      ['Tay nghiêng', '25°', 'vai vượt cổ tay khoảng 24 cm', 'lean@0'],
      elbow(0),
    ],
    steps: [
      'Vào planche lean, rồi dang hai chân rộng, mũi chân chạm sàn.',
      'Nghiêng vai quá đầu ngón tay.',
      'Nhấc một chân lên ngang hông 2–3 giây, hạ, đổi chân.',
    ],
    wrong: [
      ['Hông xoay về một bên', 'Ấn đều hai tay, nhấc chân thấp hơn.'],
      ['Vai lùi lại khi nhấc chân', 'Nghiêng thêm một chút ngay trước khi nhấc.'],
    ],
    feel: 'Như planche lean, thêm lưng dưới và mông bên chân nhấc.',
    easier: ['lean'],
    harder: ['adv_toe'],
    load: { from: 15, unit: 'cm', step: 2, label: 'Vai vượt cổ tay', top: 20 },
    why: 'Bài lean của khối 2: giống lean nhưng chân nhẹ dần, sát với planche thật hơn.',
    ref: ['gmb_planche'],
  },
  frog: {
    name: 'Frog stand',
    group: 'planche',
    key: 'Gối tì mặt sau bắp tay, nghiêng ra trước tới khi chân tự nhấc. Không nhảy chân lên.',
    short: 'Nghiêng tới khi chân tự nhấc',
    angles: [
      ['Khuỷu', '100°', 'cong vừa, làm kệ đỡ gối', 'elbow@0'],
      ['Vai vượt cổ tay', '24 cm', 'mắt nhìn xuống sàn phía trước tay khoảng 30 cm', 'ahead@0'],
    ],
    steps: [
      'Ngồi xổm, hai tay rộng bằng vai, ngón xoè.',
      'Tì hai gối lên mặt sau bắp tay, ngay trên khuỷu.',
      'Nghiêng vai ra trước, mắt nhìn trước; chân nhẹ dần thì nhấc từng chân.',
      'Giữ, bấm ngón tay để thăng bằng, rồi hạ chân nhẹ.',
    ],
    wrong: [
      ['Nhảy chân lên rồi chúi', 'Nghiêng chậm tới khi chân tự nhẹ.'],
      ['Cúi nhìn xuống tay', 'Nhìn ra trước, đặt một cái gối mềm phía trước.'],
      ['Khuỷu bè ra ngoài', 'Kẹp khuỷu vào, xoay hõm khuỷu ra trước.'],
    ],
    feel: 'Ngón tay bấm sàn, vai trước gánh.',
    harder: ['frog_lift'],
    why: 'Dạy cảm giác nghiêng tới điểm cân bằng: đó cũng là cách vào tuck planche.',
    ref: ['yoga_crow', 'gmb_planche'],
  },
  frog_lift: {
    name: 'Frog → tuck lift',
    group: 'planche',
    key: 'Đừng nhấc gối. Nghiêng vai từ 9° tới khoảng 22° cho gối tự nhẹ rồi rời tay.',
    short: 'Nghiêng 9° → 22°, gối tự rời tay',
    angles: [
      ['Tay nghiêng lúc đầu', '9°', 'gối tì vào tay, mũi chân còn chạm sàn', 'lean@0'],
      ['Tay nghiêng lúc gối rời', '22°', 'vai vượt cổ tay khoảng 21 cm, hơn một gang tay', 'lean@2'],
      elbow(2),
    ],
    steps: [
      'Trên para, tay thẳng, hai gối tì vào tay, mũi chân chạm sàn.',
      'Đẩy para ra xa, giữ vai xa tai, rồi nghiêng vai ra trước từ từ.',
      'Khi chân nhẹ hẳn, kéo gối vào ngực cho rời tay, giữ 1–3 giây.',
      'Lùi vai về, hạ chân. Ba lần như vậy là một set.',
    ],
    wrong: [
      ['Giật gối lên', 'Gối chỉ rời khi vai đã ra đủ xa.'],
      ['Vai dừng ngay trên tay', 'Quay video: vai phải vượt cổ tay hơn một gang.'],
    ],
    feel: 'Vai trước nặng dần, rồi chân bỗng nhẹ hẳn.',
    easier: ['frog'],
    harder: ['tuck_para'],
    stop: 'Bỏ bài này khi tuck sạch được 8 giây.',
    why: 'Dạy đúng phần bạn đang thiếu: vai ra đủ xa thì hông mới lên được.',
    ref: ['gb_tuck', 'gmb_planche', 'gb_tuck_help'],
  },
  tuck_para: {
    name: 'Tuck planche trên para',
    group: 'planche',
    key: 'Nghiêng tới khi vai vượt cổ tay khoảng 21 cm (hơn một gang tay): đủ nghiêng thì hông mới lên ngang vai. Khuỷu khoá, lưng tròn.',
    short: 'Vai vượt cổ tay 21 cm, hông ngang vai',
    angles: [
      ['Tay nghiêng', '22°', 'vai vượt cổ tay khoảng 21 cm, hơn một gang tay', 'lean@0'],
      elbow(0),
      LEVEL,
      ['Đùi – thân', '30°', 'gối sát ngực, gót sát mông', 'hip@0'],
    ],
    steps: [
      'Nắm para, đẩy sàn ra xa cho lưng trên tròn.',
      'Kéo vai xuống xa tai.',
      'Cuộn hông, hút rốn; gối sát ngực, gót sát mông.',
      'Nghiêng vai ra trước tới khi chân tự nhẹ rồi rời sàn.',
      'Đẩy para mạnh nhất ngay giây đầu, giữ hông ngang vai.',
    ],
    wrong: [
      ['Hông tụt, gối chạy ra trước', 'Vai chưa ra đủ xa. Nghiêng thêm 3–5 cm; chống tay đẩy người lên không cứu được hông.'],
      ['Khuỷu cong', 'Dừng set, quay về bản mũi chân chạm nhẹ.'],
      ['Vai nhún lên tai', 'Ấn para xuống trước khi nhấc chân.'],
      ['Gối tì vào tay', 'Đó là frog. Kéo gối vào giữa hai tay, sát ngực.'],
    ],
    feel: 'Trước vai căng nhất, bên sườn và bụng dưới siết. Khuỷu không được đau.',
    easier: ['tuck_touch', 'tuck_chair', 'tuck_spot', 'frog_lift'],
    harder: ['tuck_floor'],
    stop: 'Dừng set khi hông tụt, khuỷu cong, vai nhún lên tai hoặc đau nhói.',
    why: 'Giữ 3 giây đúng dáng đáng giá hơn 10 giây hông tụt. Giữ ngắn, gồng gần hết sức là cách tăng lực tĩnh nhanh mà gân vẫn theo kịp.',
    ref: ['gb_tuck', 'gmb_planche', 'gb_tuck_help', 'fv_planche', 'lum2019'],
  },
  tuck_touch: {
    name: 'Tuck, một mũi chân chạm nhẹ',
    group: 'planche',
    key: 'Đúng y dáng tuck: vai vượt cổ tay khoảng 23 cm, hông ngang vai. Một mũi chân chạm hờ: nhấc thử được ngay là đúng.',
    short: 'Vai vượt 23 cm, mũi chân chỉ chạm hờ',
    angles: [
      ['Tay nghiêng', '24°', 'vai vượt cổ tay khoảng 23 cm', 'lean@0'],
      elbow(0),
      LEVEL,
    ],
    steps: [
      'Nắm para, đẩy sàn ra xa, kéo vai xa tai.',
      'Co một chân sát ngực, chân kia chạm hờ mũi chân phía sau.',
      'Nghiêng vai tới khi mũi chân gần như không còn nặng.',
      'Giữ hông ngang vai cho hết giờ.',
    ],
    wrong: [
      ['Dồn nặng lên chân', 'Giữa set nhấc thử mũi chân 1 giây; không nhấc nổi thì nghiêng thêm.'],
      ['Hông thấp hơn vai', 'Đưa vai ra trước thêm, vẫn đẩy sàn ra xa cho lưng tròn.'],
    ],
    feel: 'Giống hệt tuck nhưng giữ được lâu hơn.',
    easier: ['tuck_chair', 'lean'],
    harder: ['tuck_para'],
    why: 'Cho cơ thể nhớ vị trí hông đúng trong 10–15 giây, thứ mà tuck thật chưa giữ lâu được.',
    ref: ['gmb_planche', 'gb_tuck_help'],
  },
  tuck_chair: {
    name: 'Tuck, mũi chân kê ghế',
    group: 'planche',
    key: 'Mũi chân đặt hờ lên ghế phía sau, lưng tròn, hông ngang vai; vai vẫn vượt cổ tay khoảng 22 cm.',
    short: 'Vai vượt 22 cm, chân đặt hờ lên ghế',
    angles: [['Tay nghiêng', '23°', 'vai vượt cổ tay khoảng 22 cm', 'lean@0'], elbow(0), LEVEL],
    steps: [
      'Đặt ghế chắc phía sau, cao ngang hông khi đang tuck.',
      'Nắm para, co gối, đặt hờ hai mũi chân lên ghế.',
      'Nghiêng vai ra trước cho chân nhẹ dần, giữ.',
    ],
    wrong: [
      ['Ghế gánh hết người', 'Nghiêng thêm tới khi mũi chân chỉ còn chạm.'],
      ['Ghế trượt', 'Chặn ghế vào tường.'],
    ],
    feel: 'Trước vai và bụng dưới.',
    easier: ['lean'],
    harder: ['tuck_touch'],
    why: 'Bước đệm khi chưa giữ nổi bản mũi chân chạm sàn.',
    ref: ['gmb_planche'],
  },
  tuck_spot: {
    name: 'Tuck, bạn đỡ hông',
    group: 'planche',
    key: 'Bạn chỉ đỡ dưới hông bằng hai ngón tay, vừa đủ cho hông ngang vai. Mỗi tuần đỡ nhẹ hơn.',
    short: 'Đỡ nhẹ dưới hông, bớt dần mỗi tuần',
    angles: [['Tay nghiêng', '22°', 'vai vượt cổ tay khoảng 21 cm', 'lean@0'], elbow(0), LEVEL],
    steps: [
      'Vào tuck như bình thường.',
      'Bạn tập đứng bên cạnh, đỡ hai ngón tay dưới hông.',
      'Người đỡ nói to khi hông tụt; bạn nghiêng vai thêm.',
    ],
    wrong: [['Bạn nhấc cả người lên', 'Chỉ đỡ vài kg. Bỏ tay ra 1 giây xem bạn còn giữ được không.']],
    feel: 'Như tuck thật.',
    easier: ['tuck_chair', 'lean'],
    harder: ['tuck_para'],
    why: 'Có người nhìn thì sửa hông nhanh hơn, vì tự mình rất khó đoán hông đang ở đâu.',
    ref: ['gb_tuck_help'],
  },
  tuck_floor: {
    name: 'Tuck planche trên sàn',
    group: 'planche',
    key: 'Trên sàn phải nghiêng nhiều hơn para: vai vượt cổ tay khoảng 24 cm. Ngón tay xoay ra ngoài 45° và bấm chặt sàn.',
    short: 'Vai vượt 24 cm, ngón bấm sàn, xoay ngoài 45°',
    angles: [
      ['Tay nghiêng', '26°', 'vai vượt cổ tay khoảng 24 cm', 'lean@0'],
      elbow(0),
      LEVEL,
      ['Ngón tay', '45°', 'xoay ra ngoài, xoè rộng'],
    ],
    steps: [
      'Khởi động cổ tay kỹ, đặt tay rộng bằng vai, ngón xoay ra ngoài 45°.',
      'Đẩy sàn ra xa, kéo vai xa tai, cuộn hông.',
      'Nghiêng vai quá đầu ngón tay tới khi chân tự rời sàn.',
      'Bấm đầu ngón để không đổ.',
    ],
    wrong: [
      ['Cổ tay đau', 'Quay lại para hôm nay.'],
      ['Gối quét sàn', 'Hông còn thấp: nghiêng vai thêm 2–3 cm, co gối sát ngực hơn.'],
      ['Đổ ra trước', 'Bấm đầu ngón; đổ thật thì thả chân xuống ngay, đừng co khuỷu.'],
    ],
    feel: 'Như trên para, thêm cẳng tay và ngón tay.',
    easier: ['tuck_floor_touch', 'tuck_para'],
    harder: ['adv_tuck'],
    why: 'Para giấu bớt yêu cầu của cổ tay. Muốn planche trong breaking thì phải quen sàn.',
    ref: ['gb_floor_para', 'gmb_planche'],
  },
  tuck_floor_touch: {
    name: 'Tuck sàn, một mũi chân chạm nhẹ',
    group: 'planche',
    key: 'Vai vượt cổ tay khoảng 26 cm, hông ngang vai; một mũi chân chỉ chạm hờ để cổ tay quen dần với sàn.',
    short: 'Vai vượt 26 cm, mũi chân chạm hờ',
    angles: [['Tay nghiêng', '27°', 'vai vượt cổ tay khoảng 26 cm', 'lean@0'], elbow(0), LEVEL],
    steps: [
      'Đặt tay trên sàn, ngón xoay ra ngoài 45°.',
      'Co một chân sát ngực, chân kia chạm hờ mũi chân.',
      'Nghiêng vai ra trước tới khi mũi chân nhẹ hẳn, giữ 2–3 giây.',
    ],
    wrong: [
      ['Cổ tay nhói', 'Dừng, về para.'],
      ['Chân gánh nặng', 'Nghiêng thêm một chút.'],
    ],
    feel: 'Cẳng tay và vai trước.',
    easier: ['tuck_para'],
    harder: ['tuck_floor'],
    why: 'Cho cổ tay quen sàn từ sớm mà chưa phải gánh cả người.',
    ref: ['gb_floor_para'],
  },
  adv_tuck: {
    name: 'Advanced tuck planche',
    group: 'planche',
    key: 'Lưng phẳng như mặt bàn, đùi vuông góc với thân (90°), vai vượt cổ tay khoảng 32 cm.',
    short: 'Lưng phẳng, đùi–thân 90°, vai vượt 32 cm',
    angles: [
      ['Tay nghiêng', '34°', 'vai vượt cổ tay khoảng 32 cm: hơn tuck khoảng 11 cm', 'lean@0'],
      ['Đùi – thân', '90°', 'gối chỉ xuống sàn', 'hip@0'],
      elbow(0),
      LEVEL,
    ],
    steps: [
      'Vào tuck sạch trước.',
      'Đẩy hông ra sau, duỗi lưng phẳng dần, đồng thời nghiêng vai thêm.',
      'Dừng khi đùi vuông góc với thân.',
      'Giữ vai ấn xuống, bụng siết.',
    ],
    wrong: [
      ['Lưng võng, ngực ưỡn', 'Vẫn đẩy sàn ra xa, siết bụng; mở hông từ từ.'],
      ['Mở hông mà vai đứng yên', 'Mở tới đâu nghiêng tới đó, không thì hông rơi.'],
      ['Gối còn sát ngực', 'Đó vẫn là tuck. Mở đùi tới 90°.'],
    ],
    feel: 'Vai trước rất nặng, lưng dưới và mông giữ cho phẳng.',
    easier: ['adv_toe', 'tuck_floor'],
    stop: 'Lưng võng hoặc khuỷu cong là dừng set.',
    why: 'Đích của 12 tuần. Lưng phẳng làm trọng tâm lùi ra sau, nên vai phải ra trước thêm khoảng 11 cm.',
    ref: ['gb_adv', 'caliverse_adv', 'fv_planche'],
  },
  adv_toe: {
    name: 'Advanced tuck, kê mũi chân',
    group: 'planche',
    key: 'Lưng phẳng, đùi–thân 90°, vai vượt cổ tay 32 cm. Mũi chân đặt hờ lên bục thấp phía sau để giữ đúng dáng.',
    short: 'Lưng phẳng, 90°, mũi chân đặt hờ',
    angles: [
      ['Tay nghiêng', '34°', 'vai vượt cổ tay khoảng 32 cm', 'lean@0'],
      ['Đùi – thân', '90°', 'gối chỉ xuống sàn', 'hip@0'],
      elbow(0),
    ],
    steps: [
      'Đặt bục thấp hoặc chồng sách phía sau.',
      'Chống tay, đặt hờ mũi chân lên bục, đùi vuông góc với thân.',
      'Nghiêng vai tới khi mũi chân nhẹ hẳn, giữ lưng phẳng.',
    ],
    wrong: [
      ['Đạp vào bục', 'Bục chỉ để chạm. Nghiêng vai thêm.'],
      ['Lưng tròn như tuck', 'Duỗi lưng phẳng, vẫn siết bụng.'],
    ],
    feel: 'Vai trước, mông và lưng dưới.',
    easier: ['tuck_floor', 'straddle_lean'],
    harder: ['adv_tuck'],
    load: { from: 20, unit: 'cm', step: 2, label: 'Vai vượt cổ tay', top: 20 },
    why: 'Giữ đúng hình advanced tuck được lâu, trước khi bỏ chân.',
    ref: ['gmb_planche', 'gb_adv'],
  },

  // ================= Đẩy =================
  pppu: {
    name: 'Pseudo planche push-up',
    group: 'push',
    key: 'Xuống tới khuỷu 90° mà vai vẫn vượt cổ tay khoảng 34 cm. Vai lùi về là thành chống đẩy thường.',
    short: 'Đáy: khuỷu 90°, vai vẫn vượt 34 cm',
    angles: [
      ['Đỉnh: tay nghiêng', '24°', 'vai vượt cổ tay khoảng 23 cm', 'lean@0'],
      ['Đáy: khuỷu', '90°', 'khuỷu sát sườn', 'elbow@1'],
      ['Đáy: vai vượt cổ tay', '34 cm', 'vai đi ra trước thêm khi hạ, không lùi', 'ahead@1'],
      ['Ngón tay', '45°', 'xoay ra ngoài'],
    ],
    steps: [
      'Vào planche lean, ngón tay xoay ra ngoài 45°.',
      'Hạ trong 3 giây, khuỷu sát sườn, vai đi ra trước.',
      'Tới khuỷu 90° thì đẩy lên trong 1 giây, đẩy hết cho lưng trên tròn.',
    ],
    wrong: [
      ['Vai lùi về sau khi hạ', 'Bớt nghiêng 3 cm, làm ít lần hơn nhưng giữ vai phía trước.'],
      ['Khuỷu bè ra', 'Kẹp khuỷu vào sườn.'],
      ['Hông võng', 'Siết mông, cuộn hông.'],
    ],
    feel: 'Vai trước và ngực trên, không phải khuỷu.',
    harder: ['pppu_para'],
    load: { from: 20, unit: 'cm', step: 3, label: 'Vai vượt cổ tay', top: 8, how: 'Đo như planche lean: băng keo ở mũi chân khi vai ngay trên cổ tay là vạch 0, nhích chân lên bao nhiêu cm thì vai vượt chừng ấy.' },
    why: 'Xây sức đẩy tay cong song song với tay thẳng, để khuỷu không phải gánh một mình.',
    ref: ['mc_pppu', 'caliverse_pppu', 'gb_elbow'],
  },
  pppu_para: {
    name: 'Pseudo planche push-up trên para',
    group: 'push',
    key: 'Nghiêng sâu hơn trên sàn: đỉnh 26 cm, đáy 43 cm. Xuống tới khuỷu khoảng 105° là đủ.',
    short: 'Đáy: khuỷu 105°, vai vượt 43 cm',
    angles: [
      ['Đỉnh: tay nghiêng', '28°', 'vai vượt cổ tay khoảng 26 cm', 'lean@0'],
      ['Đáy: khuỷu', '105°', 'dừng ở đây, chưa cần sâu hơn', 'elbow@1'],
      ['Đáy: vai vượt cổ tay', '43 cm', 'người gần như nằm ngang trên tay', 'ahead@1'],
    ],
    steps: [
      'Nắm para, vào lean sâu hơn buổi A một chút.',
      'Hạ trong 3 giây, vai trượt ra trước, khuỷu sát sườn.',
      'Đẩy lên trong 1 giây.',
    ],
    wrong: [
      ['Vai lùi về sau khi hạ', 'Bớt nghiêng, giữ vai phía trước.'],
      ['Cổ tay gập trên para', 'Nắm chặt, cổ tay thẳng với cẳng tay.'],
    ],
    feel: 'Vai trước, ngực trên.',
    easier: ['pppu'],
    load: { from: 25, unit: 'cm', step: 3, label: 'Vai vượt cổ tay', top: 8 },
    why: 'Para cho cổ tay thẳng nên nghiêng được sâu hơn, gần planche thật hơn.',
    ref: ['mc_pppu', 'gmb_parallettes'],
  },
  pike: {
    name: 'Pike push-up chân kê cao',
    group: 'push',
    key: 'Hông gập khoảng 65°. Đầu hạ ra TRƯỚC hai tay thành hình tam giác, xuống tới khuỷu 90°.',
    short: 'Hông gập 65°, đầu ra trước tay, khuỷu 90°',
    angles: [
      ['Hông gập', '65°', 'mông là điểm cao nhất', 'hip@0'],
      ['Đáy: khuỷu', '90°', 'khuỷu chếch ra trước, không bè ngang', 'elbow@1'],
      ['Đầu', 'trước tay', 'đỉnh đầu và hai bàn tay tạo thành tam giác'],
    ],
    steps: [
      'Kê chân lên ghế chắc, đi tay lại gần cho mông lên cao.',
      'Hạ đầu ra trước hai tay trong 2–3 giây.',
      'Đẩy lên tới khi vai sát tai.',
    ],
    wrong: [
      ['Đầu hạ ngay giữa hai tay', 'Đưa đầu ra trước, nghĩ tới hình tam giác.'],
      ['Hông tụt thành chống đẩy', 'Đi tay lại gần ghế hơn.'],
    ],
    feel: 'Vai và tay sau.',
    harder: ['hspu'],
    why: 'Tập đúng đường đẩy của HSPU với tải nhẹ hơn, nên làm được nhiều lần sạch.',
    ref: ['barbend_hspu', 'invictus_hspu'],
  },
  hspu: {
    name: 'HSPU',
    group: 'push',
    key: 'Hạ đầu ra trước hai tay thành hình tam giác, khuỷu chếch 45°. Xuống tới khuỷu 90° rồi đẩy lên hết tay.',
    short: 'Khuỷu 90°, đầu ra trước tay',
    angles: [
      ['Đáy: khuỷu', '90°', 'đạt 5 × 3 thì hạ sâu dần', 'elbow@1'],
      ['Khuỷu xoè', '45°', 'chếch ra trước, không bè ngang 90°'],
      ['Thân', 'thẳng đứng', 'siết bụng, không ưỡn lưng'],
    ],
    steps: [
      'Lên trồng chuối, gót tựa tường nếu cần, tay rộng hơn vai một chút.',
      'Hạ trong 2–3 giây, đầu đi ra trước hai tay.',
      'Đẩy hết tay, vai sát tai.',
      'Nghỉ đủ rồi mới làm cái tiếp, không làm tới kiệt.',
    ],
    wrong: [
      ['Lưng cong như quả chuối', 'Siết mông, kéo sườn vào.'],
      ['Khuỷu bè ngang', 'Xoay hõm khuỷu ra trước, khuỷu chếch 45°.'],
      ['Rơi nhanh xuống đáy', 'Chỉ hạ tới chỗ còn kiểm soát được.'],
    ],
    feel: 'Vai và tay sau; cổ không bị dồn.',
    easier: ['pike', 'hspu_neg'],
    stages: [
      { name: 'Xuống tới khuỷu 90°', frame: 1, need: '5 × 3' },
      { name: 'Đầu cách sàn một nắm tay', frame: 1, need: '5 × 3' },
      { name: 'Đầu chạm nhẹ sàn', frame: 1, need: '' },
    ],
    why: 'Sức đẩy trên đầu giúp trụ hand hop lâu hơn và cân bằng với bài tay thẳng.',
    ref: ['barbend_hspu', 'bb_hspu', 'cf_hspu'],
  },
  hspu_neg: {
    name: 'HSPU hạ chậm',
    group: 'push',
    key: 'Hạ đều đúng 5 giây tới khi đầu chạm nhẹ thảm. Không cần đẩy lên.',
    short: 'Hạ đều 5 giây, đầu chạm nhẹ thảm',
    angles: [
      ['Thời gian hạ', '5 giây', 'đếm to: một, hai, ba, bốn, năm'],
      ['Khuỷu xoè', '45°', 'giống HSPU'],
    ],
    steps: [
      'Lên trồng chuối tựa tường, dưới đầu có thảm.',
      'Hạ đều 5 giây, đầu đi ra trước hai tay.',
      'Đầu chạm nhẹ thì thả chân xuống, đứng dậy.',
    ],
    wrong: [
      ['Nửa cuối rơi nhanh', 'Dừng ở chỗ còn giữ được tốc độ, tuần sau xuống sâu hơn.'],
      ['Đập đầu', 'Kê thêm gối, hạ ít lại.'],
    ],
    feel: 'Vai và tay sau gồng suốt đường hạ.',
    harder: ['hspu'],
    why: 'Lúc mới làm được 1–2 cái, pha hạ là phần cho nhiều sức nhất.',
    ref: ['invictus_hspu'],
  },

  // ================= Kéo & bả vai =================
  row: {
    name: 'Row ba lô một tay',
    group: 'pull',
    key: 'Kéo khuỷu về phía túi quần, không kéo tay lên ngực. Lưng dốc khoảng 20° và phẳng; siết bả vai 1 giây.',
    short: 'Khuỷu về túi quần, siết 1 giây',
    angles: [
      ['Lưng dốc', '20°', 'phẳng suốt, không xoay người', 'level@0'],
      ['Cẳng tay', 'thẳng đứng', 'khi kéo lên'],
      ['Trên đỉnh', '1 giây', 'bả vai siết về phía cột sống'],
    ],
    steps: [
      'Một tay chống ghế, chân trước chân sau; ghế đủ dài thì tì thêm gối.',
      'Lưng phẳng, tay cầm ba lô thả thẳng.',
      'Kéo khuỷu về hông, siết 1 giây, hạ trong 2 giây.',
    ],
    wrong: [
      ['Xoay người để giật', 'Giảm nặng, ngực luôn hướng xuống sàn.'],
      ['Nhún vai lên tai', 'Kéo bả vai xuống trước, rồi mới gập khuỷu.'],
    ],
    feel: 'Lưng giữa và dưới nách, không phải bắp tay.',
    harder: ['inv_row'],
    load: { from: 6, unit: 'kg', step: 1, label: 'Ba lô nặng', top: 12, how: 'Chai nước 1 L nặng 1 kg, 2 L nặng 2 kg. Chọn mức mà lần 10–12 thấy khó.' },
    why: 'Planche chỉ đẩy. Không kéo đủ thì vai lệch ra trước và dễ đau.',
    ref: ['bb_row', 'tg_row', 'nfpt_row'],
  },
  inv_row: {
    name: 'Inverted row ở xà thấp (鉄棒)',
    group: 'pull',
    key: 'Thân thẳng một khối từ vai tới gót, kéo ngực tới sát xà, khuỷu về hông.',
    short: 'Thân thẳng, ngực tới sát xà',
    angles: [
      ['Thân', 'một đường', 'từ vai tới gót, hông không tụt'],
      ['Trên đỉnh', '1 giây', 'ngực gần chạm xà, bả vai siết'],
    ],
    steps: [
      'Nằm dưới xà thấp ở công viên, nắm rộng bằng vai.',
      'Siết mông, thân thẳng.',
      'Kéo ngực tới xà, giữ 1 giây, hạ trong 2 giây.',
    ],
    wrong: [
      ['Hông tụt', 'Siết mông; vẫn tụt thì co gối cho nhẹ.'],
      ['Chỉ gập tay', 'Siết hai bả vai vào nhau trước.'],
    ],
    feel: 'Lưng giữa, sau vai.',
    easier: ['row'],
    why: 'Bản kéo tốt hơn row ba lô vì dùng được cả sức nặng người. Tiện ghé công viên thì thay cho row: 3 × 8–12.',
    ref: ['gmb_planche'],
  },
  ytw: {
    name: 'Y-T-W nằm sấp',
    group: 'pull',
    key: 'Ngón cái chỉ lên trời, nhấc tay bằng bả vai: Y chếch 45°, T ngang 90°, W khuỷu 90°.',
    short: 'Y 45° → T 90° → W khuỷu 90°',
    angles: [
      ['Chữ Y', '45°', 'tay chếch lên trên đầu, so với đường giữa thân'],
      ['Chữ T', '90°', 'tay dang ngang vai'],
      ['Chữ W', '90°', 'khuỷu gập vuông, kéo khuỷu về hông', 'elbow@2'],
    ],
    steps: [
      'Nằm sấp, trán gần sàn, ngón cái chỉ lên trời.',
      'Y: nhấc hai tay chếch lên 8 lần.',
      'T: nhấc hai tay ngang vai 8 lần.',
      'W: gập khuỷu 90°, nhấc 8 lần. Mỗi lần siết 1 giây.',
    ],
    wrong: [
      ['Ưỡn lưng để nhấc', 'Siết mông, nhấc thấp thôi.'],
      ['Vai nhún lên tai', 'Kéo bả vai xuống trước.'],
    ],
    feel: 'Giữa và dưới hai bả vai, sau vai.',
    why: 'Khoẻ phần giữ bả vai, thứ mà planche và hand hop không tự luyện được.',
    ref: ['pm_ytw1', 'pm_ytw2'],
  },

  // ================= Bụng & nén =================
  hollow: {
    name: 'Hollow body',
    group: 'core',
    key: 'Lưng dưới ép sát sàn suốt set. Hở lưng là dừng, hoặc nâng chân lên cho dễ hơn.',
    short: 'Lưng dưới dính sàn suốt set',
    angles: [
      ['Lưng dưới', '0 cm', 'không luồn được bàn tay qua'],
      ['Bậc 1: gối', '95°', 'co gối, đùi gần thẳng đứng', 'knee@0'],
      ['Bậc 2: chân', '45°', 'so với sàn', 'leg@1'],
      ['Bậc 3: chân', '20°', 'thấp nhất mà lưng vẫn dính sàn', 'leg@2'],
    ],
    steps: [
      'Nằm ngửa, ép lưng dưới xuống sàn trước.',
      'Nhấc bả vai khỏi sàn, cằm hơi gập.',
      'Nhấc chân, chỉ hạ tới mức lưng còn dính sàn.',
      'Thở ngắn đều, không nín thở.',
    ],
    wrong: [
      ['Hở lưng dưới', 'Nâng chân cao hơn hoặc co gối.'],
      ['Ngửa cổ', 'Nhìn về phía mũi chân.'],
      ['Nín thở', 'Thở ra từng nhịp ngắn.'],
    ],
    feel: 'Bụng dưới. Mỏi thắt lưng là sai.',
    stages: [
      { name: 'Co gối', frame: 0, need: '3 × 30 s' },
      { name: 'Chân cao 45°', frame: 1, need: '3 × 30 s' },
      { name: 'Chân thấp 20°, tay qua đầu', frame: 2, need: '' },
    ],
    stageUp: 30,
    why: 'Dạy cuộn hông. Thiếu nó thì hông tụt khi tuck, và lưng võng khi hop.',
    ref: ['lf_hollow', 'gmb_hollow', 'greatist_hollow'],
  },
  compress: {
    name: 'Nén hông: kéo gối, nhấc gót',
    group: 'core',
    key: 'Ngồi thẳng lưng, kéo gối sát ngực còn khoảng 35°, rồi nhấc gót khỏi sàn 6 cm mà không ngả ra sau.',
    short: 'Đùi–thân còn 35°, gót nhấc 6 cm',
    angles: [
      ['Đùi – thân', '35°', 'gối sát ngực', 'hip@1'],
      ['Gót nhấc', '6 cm', 'khoảng ba ngón tay'],
    ],
    steps: [
      'Ngồi sàn, hai tay chống cạnh hông, lưng thẳng.',
      'Kéo hai gối sát ngực.',
      'Nhấc hai gót khỏi sàn, giữ 1 giây, hạ nhẹ.',
    ],
    wrong: [
      ['Ngả lưng ra sau', 'Tay chống xa hơn về phía trước, nhấc thấp lại.'],
      ['Đá chân lấy đà', 'Nhấc chậm, giữ 1 giây.'],
    ],
    feel: 'Trước hông và bụng dưới; có thể hơi chuột rút, thả ra rồi làm tiếp.',
    harder: ['lsit'],
    why: 'Gối sát ngực được thì tuck gọn, hông dễ lên. Cũng là sức cần cho press và flare.',
    ref: ['gb_tuck_help', 'gmb_press'],
  },
  lsit: {
    name: 'L-sit trên para',
    group: 'core',
    key: 'Khuỷu khoá thẳng, ấn vai xuống xa tai cho mông rời sàn. Làm đúng bậc của mình, vai nhún lên là hết set.',
    short: 'Khuỷu thẳng, ấn vai xuống xa tai',
    angles: [
      elbow(2),
      ['Bậc 3: hông gập', '80°', 'chân thẳng, ngang hoặc hơi cao hơn hông', 'hip@2'],
      ['Vai – tai', 'xa nhất có thể', 'cổ trông dài ra'],
    ],
    steps: [
      'Nắm para, khoá khuỷu, ấn vai xuống.',
      'Kéo gối lên cho chân rời sàn.',
      'Bậc 2: duỗi một chân. Bậc 3: duỗi cả hai chân.',
      'Giữ ngực mở, thở đều.',
    ],
    wrong: [
      ['Vai nhún, tay cong', 'Lùi một bậc, ấn para mạnh hơn.'],
      ['Chân rơi dần', 'Hết set ở đó, nghỉ rồi làm lại.'],
    ],
    feel: 'Trước đùi, bụng dưới, dưới nách.',
    easier: ['compress'],
    stages: [
      { name: 'Tuck L-sit', frame: 0, need: '3 × 15 s' },
      { name: 'Duỗi một chân', frame: 1, need: '3 × 15 s' },
      { name: 'L-sit hai chân', frame: 2, need: '' },
    ],
    stageUp: 15,
    why: 'Vai ấn xuống và hông gập mạnh: đúng hai thứ mà tuck planche, press và flare cùng cần.',
    ref: ['gmb_lsit', 'fv_lsit', 'bm_lsit'],
  },

  // ================= Bảo vệ khớp =================
  curl: {
    name: 'Curl bắp tay',
    group: 'joint',
    key: 'Khuỷu đứng yên cạnh sườn. Lên 1 giây, hạ đều 3 giây tới khi tay gần thẳng.',
    short: 'Lên 1 giây, hạ 3 giây',
    angles: [
      ['Trên đỉnh: khuỷu', '50°', 'không vung người', 'elbow@1'],
      ['Dưới đáy: khuỷu', '170°', 'gần thẳng, không thả rơi', 'elbow@0'],
    ],
    steps: [
      'Đứng thẳng, cầm ba lô, chai nước hoặc giẫm dây chun.',
      'Khuỷu sát sườn, cuộn lên trong 1 giây.',
      'Hạ đều 3 giây.',
    ],
    wrong: [
      ['Vung lưng', 'Giảm nặng.'],
      ['Thả rơi', 'Đếm đủ ba giây khi hạ.'],
    ],
    feel: 'Bắp tay, không nhói ở khuỷu.',
    load: { from: 3, unit: 'kg', step: 0.5, label: 'Nặng', top: 15 },
    why: 'Bắp tay giữ khuỷu không bị duỗi quá trong mọi thế tay thẳng. Bạn từng đau mặt trong khuỷu nên bài này là bắt buộc.',
    ref: ['gb_elbow', 'bohm2015'],
  },
  hammer: {
    name: 'Hammer curl',
    group: 'joint',
    key: 'Ngón cái luôn chỉ lên trời. Lên 1 giây, hạ đều 3 giây, khuỷu đứng yên.',
    short: 'Ngón cái chỉ lên, hạ 3 giây',
    angles: [
      ['Trên đỉnh: khuỷu', '50°', 'không vung người', 'elbow@1'],
      ['Dưới đáy: khuỷu', '170°', 'gần thẳng', 'elbow@0'],
    ],
    steps: ['Cầm chai nước dọc như cầm búa.', 'Khuỷu sát sườn, cuộn lên trong 1 giây.', 'Hạ đều 3 giây.'],
    wrong: [['Xoay cổ tay khi lên', 'Giữ ngón cái chỉ lên suốt.']],
    feel: 'Mặt ngoài bắp tay và cẳng tay.',
    load: { from: 1.5, unit: 'kg', step: 0.5, label: 'Nặng', top: 15 },
    why: 'Khoẻ nhóm cơ đỡ khuỷu ở phía ngoài, bổ sung cho curl thường.',
    ref: ['gb_elbow'],
  },
  wcurl: {
    name: 'Wrist curl',
    group: 'joint',
    key: 'Cẳng tay nằm yên trên đùi, lòng tay ngửa. Cuộn lên 1 giây, hạ thật chậm 3 giây.',
    short: 'Lòng tay ngửa, hạ 3 giây',
    angles: [
      ['Cẳng tay', 'nằm yên', 'cổ tay thò ra khỏi gối'],
      ['Nhịp', '1 – 3 giây', 'lên 1 giây, hạ 3 giây'],
    ],
    steps: ['Ngồi, cẳng tay tựa đùi, lòng tay ngửa cầm chai nước.', 'Cuộn cổ tay lên hết cỡ trong 1 giây.', 'Hạ 3 giây tới khi thấy căng nhẹ.'],
    wrong: [['Nhấc cẳng tay lên', 'Dùng tay kia giữ cẳng tay, giảm nặng.']],
    feel: 'Mặt trong cẳng tay nóng dần.',
    load: { from: 1.5, unit: 'kg', step: 0.5, label: 'Nặng', top: 15 },
    why: 'Các gân gấp cổ tay bám vào mặt trong khuỷu, đúng chỗ bạn từng đau. Tập nhẹ, hạ chậm giúp chỗ đó chịu tải tốt hơn; bằng chứng còn ít nên giữ mức nhẹ.',
    ref: ['pmc_medial', 'medial_review'],
  },
  rwcurl: {
    name: 'Reverse wrist curl',
    group: 'joint',
    key: 'Lòng tay úp, cẳng tay nằm yên. Nhấc mu bàn tay lên 1 giây, hạ 3 giây.',
    short: 'Lòng tay úp, hạ 3 giây',
    angles: [
      ['Cẳng tay', 'nằm yên', 'cổ tay thò ra khỏi gối'],
      ['Nhịp', '1 – 3 giây', 'lên 1 giây, hạ 3 giây'],
    ],
    steps: ['Ngồi, cẳng tay tựa đùi, lòng tay úp cầm chai nước.', 'Nhấc mu bàn tay lên trong 1 giây.', 'Hạ 3 giây.'],
    wrong: [['Nặng quá, phải giật', 'Bài này yếu hơn wrist curl: dùng khoảng một nửa.']],
    feel: 'Mặt ngoài cẳng tay.',
    load: { from: 1, unit: 'kg', step: 0.5, label: 'Nặng', top: 15 },
    why: 'Cân lại phần gấp cổ tay vốn đã làm việc nhiều khi chống tay.',
    ref: ['gmb_wrists'],
  },
  er: {
    name: 'Xoay ngoài vai nằm nghiêng',
    group: 'joint',
    key: 'Kẹp khăn cuộn giữa khuỷu và sườn, khuỷu giữ 90°. Chỉ cẳng tay xoay lên, quá ngang khoảng 45°.',
    short: 'Khuỷu 90° kẹp khăn, xoay lên quá ngang 45°',
    angles: [
      ['Khuỷu', '90°', 'giữ nguyên suốt set', 'elbow@1'],
      ['Cẳng tay trên đỉnh', '45°', 'cao hơn mặt ngang'],
    ],
    steps: [
      'Nằm nghiêng, tay trên cầm chai nước 0,5–1 L.',
      'Kẹp khăn cuộn giữa khuỷu và sườn.',
      'Xoay cẳng tay lên trong 1 giây, hạ 2 giây.',
    ],
    wrong: [
      ['Khuỷu rời sườn', 'Khăn rơi là sai: kẹp lại.'],
      ['Ngả người ra sau', 'Giảm nặng, giữ thân đứng yên.'],
    ],
    feel: 'Sau vai, chỗ bả vai. Nhẹ thôi.',
    load: { from: 0.5, unit: 'kg', step: 0.25, label: 'Nặng', top: 15 },
    why: 'Planche và HSPU kéo vai xoay vào trong. Bài này giữ khớp vai cân lại.',
    ref: ['pm_er1', 'pm_er2'],
  },
  fstretch: {
    name: 'Giãn cẳng tay',
    group: 'joint',
    key: 'Tay thẳng, kéo bàn tay cho cổ tay gập khoảng 105°. Giữ 30 giây với ngón chỉ lên, rồi 30 giây với ngón chỉ xuống.',
    short: 'Tay thẳng, 30 giây mỗi mặt',
    angles: [['Cổ tay', '105°', 'góc giữa cẳng tay và bàn tay; căng vừa, không đau', 'whand@0'], elbow(0)],
    steps: [
      'Duỗi thẳng một tay ra trước.',
      'Mặt trong: ngón chỉ lên, tay kia kéo ngón về phía mình, 30 giây.',
      'Mặt ngoài: ngón chỉ xuống, kéo mu bàn tay về phía mình, 30 giây.',
      'Đổi tay.',
    ],
    wrong: [['Khuỷu gập', 'Duỗi thẳng khuỷu rồi mới kéo.']],
    feel: 'Căng dọc cẳng tay, thở ra thì căng dịu xuống.',
    why: 'Cuối buổi cho cẳng tay dịu lại, sáng hôm sau đỡ cứng.',
    ref: ['gmb_wrists'],
  },

  // ================= Trồng chuối & hop =================
  hs_open: {
    name: 'Mở vai áp ngực tường',
    group: 'hand',
    key: 'Đẩy sàn ra xa cho vai sát tai: tay – vai – hông thành một đường, góc vai 180°. Phải cong lưng mới thẳng được là vai chưa mở.',
    short: 'Góc vai 180°, đẩy vai sát tai',
    angles: [
      ['Góc vai', '180°', 'tai nằm giữa hai tay, tay thẳng hàng với thân', 'shoulder@0'],
      ['Tay cách tường', '15 cm', 'bắt đầu 20 cm, sát dần 10 rồi 5 cm'],
      elbow(0),
    ],
    steps: [
      'Quay ngực vào tường, đi chân lên tới khi người gần thẳng đứng.',
      'Siết mông, kéo sườn vào, đẩy sàn cho vai sát tai.',
      'Giữ, chỉ mũi chân chạm tường.',
      '5 giây cuối: ấn gót bàn tay, nhấc mũi chân rời tường 1–3 giây.',
    ],
    wrong: [
      ['Lưng cong, ngực ưỡn', 'Lùi tay ra 5 cm, siết mông lại.'],
      ['Vai lún, khuỷu chùng', 'Đẩy cao thêm, như muốn cao lên 5 cm.'],
      ['Đổ ra xa tường', 'Bước một tay sang bên, xoay người, thả từng chân xuống.'],
    ],
    feel: 'Quanh bả vai và cạnh cổ; lưng dưới không mỏi.',
    harder: ['hs_shrug', 'wall1'],
    stages: [
      { name: 'Tay cách tường 20 cm', frame: 0, need: '3 × 30 s' },
      { name: 'Tay cách tường 10 cm', frame: 0, need: '3 × 30 s' },
      { name: 'Tay cách tường 5 cm', frame: 0, need: '' },
    ],
    stageUp: 30,
    why: 'Gốc của lỗi "hop một tay bị lùi": vai chưa mở hết nên hông lệch khỏi tay.',
    ref: ['lib', 'calistack_hs', 'hk_hs'],
  },
  hs_shrug: {
    name: 'Nhún vai áp ngực tường',
    group: 'hand',
    key: 'Khuỷu khoá, chỉ vai chạy: lún xuống, rồi đẩy sàn cho vai chạm tai, cả người cao lên 5–8 cm.',
    short: 'Khuỷu khoá, người cao lên 5–8 cm',
    angles: [elbow(1), ['Người cao lên', '5–8 cm', 'nhìn gót chân trượt trên tường']],
    steps: [
      'Vào trồng chuối áp ngực tường.',
      'Thả vai lún xuống, khuỷu vẫn thẳng.',
      'Đẩy sàn thật nhanh cho vai chạm tai, giữ 1 giây.',
    ],
    wrong: [
      ['Gập khuỷu lấy đà', 'Làm chậm lại, chỉ nghĩ tới vai.'],
      ['Đung đưa chân', 'Siết mông, hai chân khép.'],
    ],
    feel: 'Cơ thang trên, quanh bả vai.',
    easier: ['hs_open'],
    harder: ['hop2'],
    why: 'Đây là cái lò xo của cú hop. Nhún khoẻ thì hop cao mà không cần đá chân.',
    ref: ['lib', 'losthand', 'flashmavi_hop'],
  },
  hop2: {
    name: 'Hand hop hai tay',
    group: 'hand',
    key: 'Siết bụng và mông trước, rồi bật bằng cú nhún vai. Tay rời sàn chỉ 1–3 cm, hông vẫn nằm trên vai.',
    short: 'Bật bằng vai, hông vẫn trên vai',
    angles: [
      ['Góc vai', '180°', 'mở hết trước khi bật', 'shoulder@1'],
      ['Khuỷu', '180°', 'khoá suốt, không lấy đà bằng khuỷu', 'elbow@1'],
      ['Tay rời sàn', '1–3 cm', 'thấp, đều nhịp'],
    ],
    steps: [
      'Lên trồng chuối, thân thẳng, mắt nhìn sàn giữa hai tay.',
      'Siết bụng, siết mông.',
      'Vai lún 2–3 cm rồi nhún thật nhanh, đầu ngón đẩy sàn.',
      'Đáp bằng đầu ngón trước, vai đẩy lên ngay để nảy tiếp.',
    ],
    wrong: [
      ['Hông bật ra sau', 'Dừng hiệp. Nảy nhỏ lại, siết bụng và mông trước khi nảy.'],
      ['Gập khuỷu lấy đà', 'Quay lại nhún vai áp tường.'],
      ['Đá chân', 'Chân khép, đứng yên; lực chỉ từ vai.'],
    ],
    feel: 'Vai trên nảy như lò xo; cổ tay không nhói.',
    easier: ['hs_shrug', 'hs_open'],
    harder: ['hop'],
    stop: 'Chỉ tính hop đẹp. Hông đá ra sau là hết hiệp; khuỷu trên 3/10 là hết buổi hop.',
    stages: [
      { name: 'Ghế, có tường phía trước', frame: 1, need: '6 × 8' },
      { name: 'Para, có tường phía trước', frame: 1, need: '6 × 8' },
      { name: 'Para, tường lùi xa 1 bước, có nệm', frame: 1, need: '6 × 8' },
      { name: 'Para, không tường, có nệm', frame: 1, need: '6 × 8' },
      { name: 'Sàn, có tường phía trước', frame: 1, need: '6 × 8' },
      { name: 'Sàn, không tường, thảm mỏng', frame: 1, need: '6 × 8' },
      { name: 'Sàn, không tường: 20 hop liền', frame: 1, need: '' },
    ],
    why: 'Trong 12 tuần planche, hand hop chỉ giữ mức duy trì vì cùng dồn tải lên cổ tay và khuỷu.',
    ref: ['lib', 'losthand', 'flashmavi_hop', 'usag_hop'],
  },
  hop: {
    name: 'Hand hop một tay',
    group: 'hand',
    key: 'Mở hết vai 180° và đưa hông lên trên tay trụ rồi mới bật. Vai gập là hông lệch, người bị lùi ra sau.',
    short: 'Vai mở 180°, hông trên tay trụ',
    angles: [
      ['Góc vai', '180°', 'người bị lùi là góc này đang nhỏ hơn 160°', 'shoulder@1~10'],
      ['Khuỷu', '180°', 'khoá suốt', 'elbow@1'],
      ['Tay rời sàn', '2–3 cm', 'thấp, không đạp chân'],
    ],
    steps: [
      'Vào từ trồng chuối hai tay.',
      'Dồn người sang tay trụ, đẩy vai sát tai.',
      'Nhún vai bật 2–3 cm; mỗi lần đáp ấn gót bàn tay và đẩy vai cao.',
      'Bắt đầu lùi thì dừng hiệp, đừng hop đuổi theo.',
    ],
    wrong: [
      ['Người lùi dần về phía chân đá', 'Vai chưa mở. Quay lại mở vai áp tường và trụ một tay.'],
      ['Chân đạp để lấy đà', 'Chân dang giữ yên làm đối trọng.'],
    ],
    feel: 'Vai tay trụ đẩy cao, sườn cùng bên siết.',
    easier: ['wall1', 'hop2'],
    why: 'Đây là lỗi bạn đang gặp: không dám mở hết vai, hông lệch về phía chân đá, rồi bị lùi. Tay trái yếu hơn nên làm trước.',
    ref: ['lib', 'losthand'],
  },
  wall1: {
    name: 'Trụ một tay tựa tường',
    group: 'hand',
    key: 'Hông nằm ngay trên tay trụ, vai đẩy cao sát tai. Chân dang khoảng 95°, mũi chân chỉ chạm tường cho khỏi đổ.',
    short: 'Hông trên tay trụ, vai đẩy cao',
    angles: [
      ['Hai chân dang', '95°', 'rộng cho dễ giữ thăng bằng', 'legs@0'],
      ['Hông', 'trên tay trụ', 'kẻ dây dọi từ hông rơi đúng bàn tay'],
      ['Khuỷu', '180°', 'khoá thẳng, vai sát tai', 'elbow@0'],
    ],
    steps: [
      'Trồng chuối ngực quay vào tường, dang hai chân, mũi chân chạm tường.',
      'Dồn hông sang tay trụ tới khi tay kia nhẹ bẫng.',
      'Nhấc tay kia dang ngang, giữ. Tay trái làm trước.',
    ],
    wrong: [
      ['Hông ở giữa hai tay', 'Dịch hông sang hẳn trên tay trụ rồi mới nhấc tay.'],
      ['Vai lún', 'Đẩy sàn, vai sát tai.'],
    ],
    feel: 'Vai và sườn bên tay trụ.',
    easier: ['hs_open'],
    harder: ['hop'],
    why: 'Giúp trụ hand hop lâu hơn và là bước trước hop một tay.',
    ref: ['lib', 'calistack_hs'],
  },

  // ================= Breaking =================
  flare: {
    name: 'Flare, mức duy trì',
    group: 'break',
    key: 'Hông cao và duỗi khi chân ở phía sau, chân dang ít nhất 100°. Vẽ vòng tròn, đừng đá ra ngoài.',
    short: 'Hông cao, chân dang ≥ 100°',
    angles: [
      ['Hai chân dang', '≥ 100°', 'càng rộng hông càng dễ cao', 'legs@0>'],
      ['Bàn tay', '45°', 'xoay ra ngoài'],
      ['Hông', 'cao, duỗi', 'khi chân ở phía sau: cúi cằm, đẩy tay mạnh'],
    ],
    steps: [
      'Nửa trước: từ chống tay dang chân, đá chân đầu lên cao qua tay, về ngồi dang chân.',
      'Nửa sau: từ ngồi dang chân, đẩy tay nâng hông, đưa chân vòng ra sau.',
      'Hai nửa đều sạch thì mới nối thành vòng.',
    ],
    wrong: [
      ['Hông tụt khi chân ở trước', 'Đẩy hông lên và ra trước, đặt tay sau xuống sớm hơn.'],
      ['Chân khép lại', 'Dang rộng rồi mới đá.'],
    ],
    feel: 'Vai và hông; cổ tay chịu xoắn nên khởi động kỹ.',
    why: 'Giữ kỹ năng trong lúc ưu tiên planche: ít lượt, sạch, đầu buổi khi còn khoẻ.',
    ref: ['redbull_flare', 'bdninja_flare', 'gb_flare'],
  },
  press: {
    name: 'Press: hạ chậm từ trồng chuối',
    group: 'break',
    key: 'Vai ra trước khoảng 20° để đối trọng, hông luôn ở trên vai; chân dang hạ xuống sau cùng, trong 5 giây.',
    short: 'Vai ra trước 20°, hạ 5 giây',
    angles: [
      ['Vai ra trước', '20°', 'càng dẻo càng cần ít hơn', 'lean@0'],
      ['Thời gian hạ', '5 giây', 'dừng được ở giữa đường là đang tiến bộ'],
      ['Khuỷu', '180°', 'khoá thẳng', 'elbow@0'],
    ],
    steps: [
      'Lên trồng chuối, dang hai chân.',
      'Nghiêng vai ra trước, giữ hông trên vai.',
      'Hạ chân dang xuống trong 5 giây, chạm sàn thật nhẹ.',
      'Khi hạ được sạch thì đi ngược lại: hông lên trước, chân lên sau.',
    ],
    wrong: [
      ['Rơi nhanh ở nửa cuối', 'Kê bục dưới chân cho ngắn đường.'],
      ['Chân đi ra sau thay vì sang ngang', 'Dang rộng hơn trước khi hạ.'],
    ],
    feel: 'Vai trước, bụng dưới, trước hông.',
    why: 'Press giúp nửa sau của flare và dùng chung sức vai với planche.',
    ref: ['gmb_press', 'cf_press', 'torok_press'],
  },
  footwork: {
    name: 'Toprock, footwork, flow',
    group: 'break',
    key: 'Trọng lượng ở chân, tay chỉ chạm sàn giữ nhịp. Buổi nhẹ là để thở và chơi nhạc, không phải để dồn tay.',
    short: 'Trọng lượng ở chân, tay chạm nhẹ',
    angles: [
      ['Tay chống', 'chạm nhẹ', 'nhấc tay lên được bất cứ lúc nào'],
      ['Vai', 'trên tay chống', 'hông thấp mà không ngồi hẳn xuống gót'],
      ['Gối', 'luôn chùng', 'đi trên nửa bàn chân trước, không đứng cứng gối'],
    ],
    steps: ['Toprock 2–3 bài nhạc cho nóng người.', 'Footwork chậm, sạch: 6-step, CC, kickout.', 'Ghép thành round ngắn, thở đều.'],
    wrong: [['Quá đà sang power, freeze', 'Để dành cho buổi breaking chính.']],
    feel: 'Đùi, bắp chân, nhịp thở.',
    why: 'Giữ cảm giác breaking mà cổ tay và khuỷu vẫn được nghỉ sau hai buổi planche.',
    ref: ['ngo2021'],
  },

  // ================= An toàn & test =================
  fall_planche: {
    name: 'Đổ ra trước: thả chân ngay',
    group: 'safe',
    key: 'Thấy chúi thì thả chân xuống sàn ngay, tay vẫn thẳng. Đừng co khuỷu để cố giữ.',
    short: 'Chúi là thả chân, không co khuỷu',
    angles: [elbow(1), ['Phía trước mặt', 'gối hoặc đệm', 'đặt sẵn trước khi tập frog và tuck']],
    steps: [
      'Đặt đệm hoặc gối mềm phía trước.',
      'Vào tuck, cố ý nghiêng quá một chút.',
      'Ngay khi thấy chúi: thả hai chân xuống sàn, tay vẫn đẩy thẳng.',
      'Tập 3–5 lần cho thành phản xạ.',
    ],
    wrong: [['Co khuỷu cố giữ', 'Mặt sẽ đập xuống. Nghĩ một chữ: thả.']],
    feel: 'Bình tĩnh khi nghiêng xa hơn.',
    why: 'Sợ đổ là lý do hay gặp khiến vai không dám ra trước đủ xa.',
    ref: ['lib', 'fv_planche'],
  },
  film: {
    name: 'Đặt điện thoại quay dáng',
    group: 'safe',
    key: 'Điện thoại nằm ngang, cách 2–3 m, cao ngang hông, vuông góc với người. Lệch góc là đo sai.',
    short: 'Cách 2–3 m, cao ngang hông, quay ngang',
    angles: [
      ['Khoảng cách', '2–3 m', 'thấy trọn từ đầu tới chân'],
      ['Độ cao', 'ngang hông', 'lúc đang giữ thế'],
      ['Góc quay', '90°', 'nhìn thẳng từ bên hông'],
    ],
    steps: [
      'Dựng điện thoại nằm ngang.',
      'Quay set đầu của bài chính.',
      'Dừng hình ở giây thứ 2, kiểm bốn điểm: vai vượt cổ tay, vai – hông nằm ngang, gối ở sau khuỷu, khuỷu thẳng.',
    ],
    wrong: [['Quay chếch từ trước hoặc từ sau', 'Hông trông cao hơn thật. Đặt lại cho vuông góc.']],
    feel: '',
    why: 'Độ cao hông rất khó tự đoán. Video ngang là thước đo thật.',
    ref: ['gb_tuck_help'],
  },
  lean_mark: {
    name: 'Đánh dấu độ lean bằng băng keo',
    group: 'safe',
    key: 'Dán băng keo ở mũi chân tại độ lean sâu nhất giữ được 20 giây. Lần sau so với vạch cũ.',
    short: 'Băng keo ở mũi chân, giữ 20 giây',
    angles: [
      ['Ví dụ trong hình', '28°', 'vai vượt cổ tay khoảng 26 cm', 'lean@0'],
      ['Thời gian', '20 giây', 'hông không tụt, khuỷu thẳng'],
    ],
    steps: [
      'Đánh dấu vị trí bàn tay.',
      'Chống đẩy với vai ngay trên cổ tay, dán vạch 0 ở mũi chân.',
      'Nhích chân lên tới độ lean sâu nhất giữ được 20 giây, dán vạch mới.',
      'Đo khoảng cách hai vạch rồi ghi vào app.',
    ],
    wrong: [['Đặt tay chỗ khác mỗi lần', 'Dán vạch cho cả tay, cả chân.']],
    feel: '',
    why: 'Biến "nghiêng sâu hơn" thành con số cm để biết mình có tiến bộ.',
    ref: ['gb_lean'],
  },
};

/**
 * Nhịp của các bài đếm lần, để app đếm nhịp cùng bạn: lời của từng pha theo chuyển động của hình
 * (số giây lấy từ hình), mid: lời lúc dừng giữa chừng. Bài chống tay lộn ngược thì bạn tự theo nhịp mình.
 */
export const BEATS = {
  wrist_palm: { say: ['Nhấc', 'Hạ'], mid: 'Giữ' },
  scap_push: { say: ['Đẩy sàn', 'Thả'], mid: 'Giữ' },
  scap_dep: { say: ['Ấn xuống', 'Thả'], mid: 'Giữ' },
  catcow: { say: ['Cuộn lưng', 'Thả bụng'], mid: 'Giữ' },
  frog_lift: { say: ['Nghiêng tới', 'Kéo gối', 'Hạ'], mid: 'Giữ' },
  pppu: { say: ['Hạ', 'Đẩy'] },
  pppu_para: { say: ['Hạ', 'Đẩy'] },
  pike: { say: ['Hạ', 'Đẩy'] },
  row: { say: ['Kéo', 'Hạ'], mid: 'Siết' },
  inv_row: { say: ['Kéo', 'Hạ'], mid: 'Siết' },
  ytw: { say: ['Nhấc', 'Hạ'], mid: 'Siết', sec: [0.8, 0.8], hold: [0.4, 1] },
  compress: { say: ['Kéo gối', 'Hạ'], mid: 'Giữ' },
  curl: { say: ['Lên', 'Hạ'] },
  hammer: { say: ['Lên', 'Hạ'] },
  wcurl: { say: ['Lên', 'Hạ'] },
  rwcurl: { say: ['Lên', 'Hạ'] },
  er: { say: ['Xoay lên', 'Hạ'], mid: 'Giữ' },
};

/** Đồ cần có cho từng động tác, để xem trước buổi phải mang gì. */
const GEAR_NAMES = {
  para: 'Parallettes',
  mat: 'Thảm',
  tape: 'Băng keo',
  chair: 'Ghế chắc',
  pack: 'Ba lô nặng',
  bottle: 'Chai nước 0,5–1 L',
  wall: 'Chỗ có tường',
  stand: 'Chỗ dựng điện thoại',
  low: 'Bục thấp hoặc chồng sách',
  bar: 'Xà thấp (鉄棒)',
};
const GEAR = {
  scap_dep: ['para'], lean: ['tape'], straddle_lean: ['tape'], lean_mark: ['tape'],
  frog: ['para'], frog_lift: ['para'], tuck_para: ['para', 'mat'], tuck_touch: ['para', 'mat'], tuck_chair: ['para', 'chair'], tuck_spot: ['para', 'mat'],
  tuck_floor: ['mat'], tuck_floor_touch: ['mat'], adv_tuck: ['para', 'mat'], adv_toe: ['low'],
  pppu: ['tape'], pppu_para: ['para'], pike: ['chair'], hspu: ['mat', 'wall'], hspu_neg: ['mat', 'wall'],
  row: ['pack', 'chair'], inv_row: ['bar'], ytw: ['mat'], hollow: ['mat'], lsit: ['para'],
  curl: ['pack'], hammer: ['bottle'], wcurl: ['bottle'], rwcurl: ['bottle'], er: ['bottle'],
  hs_open: ['wall'], hs_shrug: ['wall'], wall1: ['wall'], hop2: ['mat'], hop: ['mat'], flare: ['mat'], press: ['mat'], fall_planche: ['mat'], film: ['stand'],
};
/** Tên đồ cần có của một động tác, hoặc gộp của nhiều động tác (không trùng, đúng thứ tự danh sách trên). */
export function gearOf(...ids) {
  const need = new Set(ids.flat().flatMap((id) => GEAR[id] || []));
  return Object.keys(GEAR_NAMES).filter((g) => need.has(g)).map((g) => GEAR_NAMES[g]);
}

/** Số giây ước lượng cho một lần của bài không đếm nhịp. */
export const PACE = { hspu: 5, hop2: 1.2, hop: 1.2, hs_shrug: 3, flare: 5, press: 9 };

export const EX_IDS = Object.keys(EX);
export const exById = (id) => EX[id] || null;

/** Động tác theo nhóm, giữ đúng thứ tự trong thư viện. */
export function exByGroup() {
  return Object.keys(GROUPS).map((g) => ({ id: g, ...GROUPS[g], items: EX_IDS.filter((id) => EX[id].group === g) }));
}

const plain = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();

/** Tìm động tác theo chữ, không phân biệt dấu: đúng cả cụm trong tên đứng trước, rồi tới các chữ rời. */
export function searchEx(q) {
  const phrase = plain(q).trim().replace(/\s+/g, ' ');
  if (!phrase) return EX_IDS;
  const words = phrase.split(' ');
  const rank = (id) => {
    const e = EX[id];
    const name = plain(e.name);
    const all = plain([id.replace(/_/g, ' '), e.name, e.key, e.short, GROUPS[e.group].name].join(' '));
    if (` ${name}`.includes(` ${phrase}`)) return 0;
    if (` ${all}`.includes(` ${phrase}`)) return 1;
    const tokens = all.split(/[^a-z0-9]+/);
    return words.every((w) => tokens.some((t) => t.startsWith(w))) ? 2 : 9;
  };
  return EX_IDS.map((id, i) => ({ id, i, r: rank(id) }))
    .filter((x) => x.r < 9)
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .map((x) => x.id);
}
