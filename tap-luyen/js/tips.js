// Hướng dẫn trong app (không tải gì từ ngoài): kỹ thuật từng bài, quy tắc của lịch tập, luyện nghe.
// Tổng hợp từ tài liệu "Lịch tập Planche — từ tuck đến advanced tuck" và các nguồn ở Cơ sở & nguồn.
// Mỗi mục: [tiêu đề, các ý, nhấn mạnh?]

export const TIPS = {
  rules: {
    title: 'Luật đau & giảm tải khẩn',
    intro: 'Đau từ 3/10 trở xuống lúc tập và hết vào sáng hôm sau thì tập tiếp; vượt mức đó thì giảm ngay, không đợi.',
    sections: [
      ['Khi đau vượt 3/10, giảm theo thứ tự', [
        'Lean ngắn lại hoặc lùi một mức.',
        'Bớt 1–2 set.',
        'Chuyển sang para hoặc xoay ngón tay ra ngoài 45°.',
        'Nghỉ riêng bài gây đau 3–5 ngày, vẫn tập phần không đau.',
      ], true],
      ['Chuyển ngay sang tuần giảm tải nếu có 1 trong các dấu hiệu', [
        'Đau khuỷu hoặc cổ tay trên 3/10 lúc tập, hoặc sáng hôm sau chưa về như cũ.',
        'Đau hoặc cứng buổi sáng tăng 2 tuần liền (app tự nhắc khi bạn ghi đau mỗi sáng).',
        'Thời gian giữ ở set đầu giảm 2 buổi liền dù ngủ đủ.',
        'Ngủ kém hoặc mất hứng tập từ 3 ngày trở lên, kèm tập kém đi.',
        'Chuyển ở tab Lịch › Giảm tải tuần này. Lịch 12 tuần tự lùi lại 1 tuần.',
      ]],
      ['Dừng hẳn và đi khám chỉnh hình (整形外科) nếu', [
        'Đau nhói, tê hoặc rần, sưng.',
        'Đau cả khi nghỉ hoặc ban đêm, hoặc đau không giảm sau 1–2 tuần.',
      ]],
      ['Khuỷu (bạn từng đau mặt trong)', [
        'Bài tay thẳng dồn tải rất lớn lên gân bắp tay, nên curl bắp tay trong cả 3 buổi là bắt buộc.',
        'Khóa thẳng khuỷu nhưng không ưỡn ngược; gồng nhẹ bắp tay ở tư thế thẳng.',
        '4 tuần đầu tránh kiểu ngón tay quay ra sau; dùng para hoặc xoay ngón ra ngoài 45°.',
        'Tăng thời gian giữ từ từ. Gân thích nghi chậm hơn cơ: thấy khỏe chưa có nghĩa gân đã theo kịp.',
      ]],
      ['Cổ tay và vai', [
        'Khởi động cổ tay khoảng 5 phút trước mỗi buổi. Đau thì dùng para, xoay tay ra ngoài, hoặc lean ngắn lại.',
        'Luôn đẩy sàn ra xa và kéo vai xa tai (protraction + depression).',
        'Mỗi buổi có bài kéo để cân bằng: row ba lô, Y-T-W nằm sấp, xoay ngoài vai.',
      ]],
    ],
  },
  week: {
    title: 'Đổi ngày, tuần bận, bản 30 phút',
    intro: 'Đổi ngày tập thoải mái, miễn 3 buổi planche A, B, C cách nhau ít nhất 48 giờ.',
    sections: [
      ['Khung tuần mặc định', [
        'Thứ Hai 18:40 Planche A (nặng) · Thứ Tư 18:40 Planche B (vừa) · Thứ Năm 18:40 Breaking nhẹ.',
        'Thứ Bảy 09:30 Planche C (nặng + thử mức khó hơn), 16:00 Breaking chính (hand hop, flare, press).',
        'Thứ Ba, thứ Sáu, Chủ nhật nghỉ, không chống tay. A → B 48 giờ, B → C khoảng 63 giờ, C → A khoảng 57 giờ.',
        'Buổi C để sáng thứ Bảy: tay tươi sau cả tuần đi làm, và ngày test luôn cùng một giờ nên các lần test so được với nhau.',
      ]],
      ['Đổi lịch', [
        'Cài đặt › Giờ các buổi. App báo khi 2 buổi planche cách nhau dưới 48 giờ.',
        'Không dồn hai buổi A, B, C vào hai ngày liền.',
        'Breaking cùng ngày với planche thì cách ít nhất 6 giờ.',
      ]],
      ['Tuần bận', [
        'Bỏ buổi Breaking nhẹ (thứ Năm) trước.',
        'Ngày bận hoặc ngủ dưới 6 giờ: làm bản 30 phút (khởi động 8 phút, mức tiếp, mức hiện tại, rồi về), hoặc bớt 1/3 số set.',
        'Cả tuần bận, đi xa, Tết: tab Lịch › Tạm nghỉ tuần này. Tuần đó không tính vào 12 tuần.',
      ], true],
      ['Sau tuần 8', [
        'Nếu khuỷu và cổ tay không đau, có thể thêm 15 phút mức tiếp vào buổi Breaking nhẹ, thay cho hand hop.',
      ]],
    ],
  },
  planche: {
    title: 'Planche: sửa hông thấp, gối ra trước',
    intro: 'Gối ra trước thường do lean chưa đủ: vai chưa vượt cổ tay đủ xa nên cơ thể hạ hông, đưa gối lên trước để giữ thăng bằng.',
    sections: [
      ['Cue mỗi lần lên thế, theo thứ tự', [
        'Đẩy sàn ra xa → vai xuống xa tai → cuộn hông, hút rốn → gối sát ngực, gót sát mông → nghiêng vai tới đến khi chân tự nhẹ.',
        'Đẩy tay chéo 45°: tưởng tượng đẩy sàn về phía chân, không phải đẩy thẳng xuống.',
      ], true],
      ['Bài sửa', [
        'Frog → tuck lift: từ frog trên para, lean tới đến khi gối nhẹ rời tay, giữ 1–3 s.',
        'Tuck mũi chân chạm nhẹ (#33), tuck chân kê ghế, hoặc bạn đỡ nhẹ dưới hông (bớt dần lực đỡ).',
        'Học cuộn hông và đẩy vai: hollow body (#52) và cat–cow ở tư thế chống tay.',
      ]],
      ['Đo cho đúng', [
        'Giữ 3 s đúng dáng có giá trị hơn 10 s sai dáng.',
        'Quay phim ngang: điện thoại ngang hông, cách 2–3 m. Đạt khi đường vai – hông gần nằm ngang và gối ở sau khuỷu.',
        'Dừng set khi hông tụt, khuỷu cong, vai nhún lên tai hoặc đau nhói. Nghỉ 2–3 phút giữa các set giữ tĩnh.',
      ]],
      ['Mức tiếp và mức hiện tại', [
        'Mức tiếp: bản khó hơn, đúng dáng, giữ ngắn 2–4 s, gồng hết sức nhưng không tới kiệt.',
        'Mức hiện tại: bản dễ hơn, mỗi set giữ 50–70% thời gian max của lần test gần nhất.',
        'Qua mỗi cổng test, mức tiếp cũ thành mức hiện tại mới.',
      ]],
    ],
  },
  hop: {
    title: 'Handstand hop 2 tay',
    intro: 'Trong 12 tuần planche, hand hop ở mức duy trì: tối đa 10 phút ở buổi breaking nhẹ (chỉ khi khuỷu ≤ 2/10) và 15–20 phút ở buổi breaking chính.',
    sections: [
      ['Tư thế trước khi nảy', [
        'Cổ tay – vai – hông – cổ chân thẳng một đường dọc.',
        'Tay thẳng, áp sát tai; nhún vai đẩy sàn ra xa.',
        'Siết bụng, siết mông, hai chân khép, gối thẳng, mũi chân duỗi.',
        'Mắt nhìn sàn giữa hai bàn tay, đầu không ngửa ra.',
      ]],
      ['Nảy bằng vai, không bằng chân', [
        'Khuỷu tay luôn thẳng. Lực nảy đến từ cú nhún vai thật nhanh + đầu ngón tay đẩy sàn.',
        'Chân và hông đứng yên — không đá chân, không gập hông để lấy đà.',
        'Bắt đầu bằng cú nảy nhỏ (1–3 cm) tại chỗ, đều nhịp.',
      ]],
      ['Hông đá ra sau là sao?', [
        'Là người đã mất thẳng hàng: thường do lấy đà bằng chân/hông, nhả bụng lúc tay rời sàn, hoặc gập khuỷu tay.',
        'Sửa: nảy nhỏ lại, siết bụng + mông TRƯỚC khi nảy, nghĩ "đẩy vai lên tai".',
        'Chỉ tính hop đẹp: hông vẫn nằm trên vai. Hông bắt đầu đá ra sau → dừng hiệp, nghỉ rồi làm lại.',
      ], true],
      ['Trong lịch tập', [
        'Mỗi hiệp 3 cái, nghỉ 60–90 giây. Bấm +3 ở bài Hand hop của buổi để ghi.',
        'Breaking nhẹ: khoảng 6 hiệp (tối đa 10 phút), chỉ khi khuỷu sáng đó ≤ 2/10.',
        'Breaking chính: khoảng 10–12 hiệp (15–20 phút), thêm wall hold 1 tay (#13) 3 × 10–15 s mỗi tay để trụ lâu hơn.',
        'Tuần giảm tải: buổi nhẹ không hop; buổi chính sau test cũng không hop để sáng hôm sau đo khuỷu cho chính xác.',
        'Khuỷu trên 3/10 thì dừng hop hôm đó.',
      ]],
    ],
  },
  hspu: {
    title: 'Handstand push-up',
    intro: 'Ở buổi B: nhiều set ít cái, không bao giờ tập tới kiệt sức. Đang làm được khoảng 2 cái, khuỷu xuống 90°.',
    sections: [
      ['Theo tuần (buổi B)', [
        'Tuần 1: 5 × 1 + 3 lần hạ chậm 5 s. Tuần 2: 6 × 1 + 3 lần hạ chậm.',
        'Tuần 3: 5 × 2; nếu max vẫn là 2 thì 6 × 1. Tuần giảm tải: 3 × 1, dời sang buổi A.',
        'Max từ 4 cái trở lên: 4–5 set, mỗi set khoảng nửa max. Đạt 5 × 3 thì hạ sâu dần tới đầu chạm sàn.',
        'Thêm pike push-up chân kê cao 2 × 6–10.',
      ], true],
      ['Kỹ thuật', [
        'Hai tay rộng hơn vai một chút, khuỷu tay chếch về trước, không bè hẳn ra hai bên.',
        'Hạ xuống: đầu và hai bàn tay tạo thành hình tam giác.',
        'Đẩy lên tới khi tay thẳng, vai đẩy sàn; thân siết, không cong lưng.',
        'Hạ chậm: hạ thật chậm 5 s tới khi đầu chạm nhẹ thảm, không cần đẩy lên.',
      ]],
      ['Vì sao ít hơn trước', [
        'HSPU, pseudo planche push-up và planche cùng dồn tải lên vai, khuỷu. Lịch giữ HSPU ở buổi B để xây sức đẩy tay co song song mà không quá tải.',
        'Đau vai/cổ → giảm hoặc nghỉ, đừng cố.',
      ]],
    ],
  },
  neg: {
    title: 'HSPU hạ chậm',
    intro: 'Giai đoạn hạ người là phần giúp lên sức nhanh nhất khi mới làm được 1–2 cái.',
    sections: [
      ['Cách làm', [
        'Lên trồng chuối (dựa tường nếu cần).',
        'Hạ người thật chậm 3–5 giây cho tới khi đầu chạm nhẹ thảm — đếm "1, 2, 3, 4".',
        'Hạ chân xuống, đứng dậy rồi làm cái tiếp; không cần đẩy lên.',
      ]],
      ['Lưu ý', [
        'Làm sau các hiệp HSPU đơn trong cùng buổi.',
        'Dừng khi không còn giữ được tốc độ hạ chậm.',
        'Khi làm được 5 HSPU liên tục thì giảm hoặc bỏ bài này.',
      ]],
    ],
  },
  recovery: {
    title: 'Ngủ, ăn, hồi phục',
    intro: 'Cơ và gân lớn lên lúc nghỉ, nên tuần giảm tải và giấc ngủ là một phần của lịch, không phải tùy chọn.',
    sections: [
      ['Ngủ', [
        'Ngủ 7–9 giờ. Mặc định 23:00 – 06:30 (7,5 giờ) ngày thường, cuối tuần dậy 07:30.',
        'Ngày thường tới chỗ tập sớm nhất 18:40 nên buổi kết thúc khoảng 19:40, cách giờ ngủ hơn 3 giờ. Dữ liệu WHOOP (Leota 2025) thấy buổi tập căng kết thúc trong vòng 4 giờ trước khi ngủ gắn với ngủ ít và muộn hơn; đây là nghiên cứu quan sát, nên lịch ưu tiên ngủ đủ giờ hơn là lùi giờ ngủ.',
        'Tắm ấm 40–42,5 °C khoảng 10 phút, 1–2 giờ trước khi ngủ giúp vào giấc nhanh hơn (Haghayegh 2019).',
        'Đêm ngủ dưới 6 giờ: làm bản 30 phút.',
      ], true],
      ['Caffeine', [
        'Bạn không uống cà phê. Trà xanh, trà đen, matcha, nước tăng lực cũng có caffeine: nếu dùng thì trước khoảng 14:00 (cách giờ ngủ 9 giờ).',
        'Pre-workout cần tới khoảng 13 giờ mới hết ảnh hưởng, nên đừng dùng khi tập tối (Gardiner 2023).',
      ]],
      ['Ăn', [
        'Protein khoảng 1,6 g mỗi kg cân nặng mỗi ngày (60 kg thì khoảng 95–100 g); trên mức này gần như không tăng thêm cơ (Morton 2018).',
        'Bữa nhẹ khoảng 1–2 giờ trước buổi tập tối (cơm nắm, chuối, sữa chua…).',
        'Tùy chọn cho gân: 15 g gelatin cùng vitamin C, 30–60 phút trước buổi planche (Baar 2017). Bằng chứng còn mỏng, coi là thử rẻ tiền.',
      ]],
    ],
  },
  why: {
    title: 'Vì sao lịch thiết kế như vậy',
    intro: 'Planche là bài tĩnh: giữ ngắn ở cường độ cao, nghỉ dài, 3 buổi mỗi tuần, tăng chậm vì gân thích nghi chậm hơn cơ.',
    sections: [
      ['Khung 12 tuần', [
        '3 khối × 4 tuần: tuần 1–3 tăng dần, tuần 4 giảm khoảng 60% khối lượng (giữ độ khó) rồi test.',
        'Chỉ lên mức khi qua cổng: đạt số giây VÀ khuỷu sáng hôm sau ≤ 2/10; chưa đạt thì lặp khối.',
        'Khối 1 sửa hông thấp và xây nền lean; khối 2 tuck sạch trên para, bắt đầu sàn; khối 3 tuck vững, thử advanced tuck.',
      ]],
      ['Cơ sở', [
        'Giữ nặng, ngắn: gồng 80–100% sức, mỗi lần 1–5 s, tổng 30–90 s mỗi bài mỗi buổi (Lum & Barbosa 2019).',
        'Gân chỉ cải thiện cấu trúc khi tải từ khoảng 70% sức trở lên (Oranchuk 2019); cần tải cao kéo dài hơn 12 tuần (Bohm 2015).',
        'Giảm tải: cắt 41–60% khối lượng mà giữ cường độ là hiệu quả nhất (Bosquet 2007); nghỉ hẳn 1 tuần không giúp thêm (Coleman 2024).',
        'Người từng chấn thương có nguy cơ bị lại cao hơn nhiều (Ngo 2021), nên tăng tải chậm là bắt buộc với bạn.',
      ]],
      ['Hand hop, flare, press', [
        'Cũng dồn tải lên cổ tay, khuỷu: trong 12 tuần planche giữ ở mức duy trì.',
        'Muốn ưu tiên hand hop hơn planche thì cần lập lịch khác, đừng chỉ tăng số hop.',
      ]],
    ],
  },
  listen: {
    title: 'Luyện nghe 4 bước',
    intro: 'Mỗi video đi đủ 4 bước mới tính là xong. Chia đều mỗi ngày tốt hơn dồn nhiều video vào một ngày.',
    sections: [
      ['4 bước', [
        '① Nghe không phụ đề: nghe trọn một lượt, ghi ra ý chính và những gì nghe được.',
        '② Nghe có phụ đề: đối chiếu, đánh dấu chỗ nghe sai hoặc không nghe ra.',
        '③ Phân tích: tra từ, cụm từ, ngữ pháp; ghi lại vì sao không nghe ra (nối âm, nói nhanh, từ mới…).',
        '④ Nghe lại không phụ đề: kiểm tra những chỗ đã đánh dấu giờ đã nghe ra chưa.',
        'Xong đủ 4 bước thì bấm +1 ở Video nghe — app chỉ đếm số video.',
      ]],
      ['Xếp vào ngày', [
        'Tàu buổi sáng: Anki 15–20 phút trước, rồi bước ① ② của video mới.',
        'Buổi tối: bước ③ ④ (tối có tập: khoảng 40 phút; tối nghỉ: khoảng 1 giờ cho video mới).',
        'Học trước rồi mới tập thì không sao; đừng học trong lúc tập. Một nghiên cứu thấy tập khoảng 4 giờ sau khi học giúp nhớ lâu hơn, còn tập ngay sau khi học thì không (van Dongen 2016).',
        'Học xong nghỉ vài phút, nhắm mắt, không xem điện thoại có thể giúp nhớ (Dewar 2014), dù không phải nghiên cứu nào cũng thấy.',
      ], true],
      ['Chọn video', [
        'Dài 3–8 phút, có phụ đề chuẩn (không phải phụ đề tự động).',
        'Xem có phụ đề thì hiểu được phần lớn; quá khó thì chọn video dễ hơn.',
        'Cuối tuần nghe thả lỏng: không dừng, không tra từ, chọn thứ mình thích.',
      ]],
    ],
  },
};
