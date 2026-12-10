// Hướng dẫn kỹ thuật ngắn cho từng bài (hiển thị trong app, không tải gì từ ngoài).
// Tổng hợp từ các hướng dẫn huấn luyện handstand / sức mạnh và nghiên cứu về luyện nghe — xem README.
// Mỗi mục: [tiêu đề, các ý, nhấn mạnh?]

export const TIPS = {
  hop: {
    title: 'Handstand hop 2 tay',
    intro: 'Mục tiêu: nảy cả hai tay khỏi sàn mà người vẫn thẳng một đường, rơi xuống giữ lại được thăng bằng.',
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
      ['Một buổi tập', [
        'Khởi động cổ tay kỹ.',
        'Bài phụ: nhún vai trong tư thế trồng chuối bụng quay vào tường, 2–3 hiệp × 10.',
        'Hop tại chỗ: mỗi hiệp 3 cái, nghỉ 60–90 giây giữa các hiệp.',
        'Buổi nhiều hop thì chia làm 2 lượt trong ngày (sáng / chiều) cũng được — app cộng theo ngày.',
        'Tập hop TRƯỚC HSPU, lúc vai còn khoẻ.',
      ]],
      ['Khi nào lên cấp', [
        'Làm được 5 hop đẹp liên tục trong 2 buổi → vào "Kiểm tra mức" ghi lại, rồi tăng số hop mỗi hiệp (Cài đặt › Handstand hop).',
        'Sau đó chuyển sang hop tiến về trước một chút.',
        'Đau cổ tay → giảm một nửa khối lượng tuần đó.',
      ]],
    ],
  },
  hspu: {
    title: 'Handstand push-up',
    intro: 'Đang làm được 1–2 cái: tập nhiều hiệp ít cái, không bao giờ tập tới kiệt sức.',
    sections: [
      ['Cách tập', [
        'Kế hoạch: 3 buổi/tuần × 5 hiệp × 5 cái = 75 cái/tuần.',
        'Chưa làm liền được 5 cái thì chia nhỏ: mỗi hiệp khoảng một nửa số tối đa (tối đa 2 cái → mỗi hiệp 1 cái) và làm nhiều hiệp hơn. App tính theo tổng số cái.',
        'Nghỉ 2–3 phút giữa các hiệp để mỗi cái đều chuẩn.',
        'Dừng buổi tập khi cái tiếp theo bắt đầu xấu dáng. Phần còn thiếu, app tự chia vào các buổi sau.',
      ]],
      ['Kỹ thuật', [
        'Hai tay rộng hơn vai một chút, khuỷu tay chếch về trước, không bè hẳn ra hai bên.',
        'Hạ xuống: đầu chạm nhẹ sàn/thảm, đầu và hai bàn tay tạo thành hình tam giác.',
        'Đẩy lên tới khi tay thẳng, vai đẩy sàn; thân siết, không cong lưng.',
        'Không thả rơi đầu xuống sàn; dùng thảm mỏng.',
      ]],
      ['Lịch & phục hồi', [
        'Nghỉ ít nhất 1 ngày giữa các buổi HSPU (mặc định Thứ 2 – Thứ 4 – Thứ 6).',
        'Kiểm tra lại mức tối đa mỗi 2 tuần để thấy tiến bộ.',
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
  listen: {
    title: 'Luyện nghe 4 bước',
    intro: 'Mỗi video đi đủ 4 bước mới tính là xong. Mỗi ngày một video đều đặn tốt hơn dồn nhiều video vào một ngày.',
    sections: [
      ['4 bước', [
        '① Nghe không phụ đề: nghe trọn một lượt, ghi ra ý chính và những gì nghe được.',
        '② Nghe có phụ đề: đối chiếu, đánh dấu chỗ nghe sai hoặc không nghe ra.',
        '③ Phân tích: tra từ, cụm từ, ngữ pháp; ghi lại vì sao không nghe ra (nối âm, nói nhanh, từ mới…).',
        '④ Nghe lại không phụ đề: kiểm tra những chỗ đã đánh dấu giờ đã nghe ra chưa.',
        'Xong đủ 4 bước thì bấm +1 ở Video nghe — app chỉ đếm số video.',
      ]],
      ['Chọn video', [
        'Dài 3–8 phút, có phụ đề chuẩn (không phải phụ đề tự động).',
        'Xem có phụ đề thì hiểu được phần lớn; quá khó thì chọn video dễ hơn.',
      ]],
      ['Ngoài 4 bước', [
        'Cuối tuần nghe thả lỏng: không dừng, không tra từ, chọn thứ mình thích.',
        'Ghi chú phân tích vào sổ riêng để ôn lại.',
      ]],
    ],
  },
};
