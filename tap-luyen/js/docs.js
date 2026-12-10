// Tài liệu trong app: mẹo kỹ thuật, quyền riêng tư, cơ sở của các con số và nguồn tham khảo.

import { openSheet } from './ui.js';
import { esc } from './util.js';
import { I } from './icons.js';
import { TIPS } from './tips.js';

export function openTipsSheet(key) {
  const t = TIPS[key];
  if (!t) return null;
  return openSheet({
    title: t.title,
    className: 'sheet-doc',
    body: `<div class="doc">
      <p class="doc-intro">${esc(t.intro)}</p>
      ${t.sections
        .map(([h, items, focus]) => `<section class="${focus ? 'doc-focus' : ''}"><h4>${esc(h)}</h4><ul>${items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>`)
        .join('')}
    </div>`,
  });
}

export function openPrivacySheet() {
  return openSheet({
    title: 'Dữ liệu & quyền riêng tư',
    className: 'sheet-doc',
    body: `<div class="doc">
      <div class="doc-badge">${I.shield}<span>Không tài khoản · Không quảng cáo · Không theo dõi</span></div>
      <h4>Dữ liệu nằm ở đâu?</h4>
      <ul>
        <li>Mọi bản ghi tập và ghi chú chỉ lưu trong bộ nhớ của trình duyệt trên máy này (IndexedDB).</li>
        <li>App không gửi dữ liệu đi đâu, không dùng máy chủ, không có thống kê truy cập hay thư viện bên ngoài.</li>
        <li>Chỉ khi bạn bấm vào một nguồn tham khảo (Mẹo › Cơ sở & nguồn), trang đó mới mở ra ngoài app — như khi bạn tự mở.</li>
      </ul>
      <h4>Khi nào có thể mất dữ liệu?</h4>
      <ul>
        <li>Xoá app khỏi màn hình chính, xoá lịch sử / dữ liệu trang web của Safari, hoặc đổi máy.</li>
        <li>Dữ liệu khi mở trong Safari và khi mở từ biểu tượng ở màn hình chính là <b>hai nơi riêng</b>. Hãy dùng một chỗ cố định (nên dùng app ở màn hình chính).</li>
      </ul>
      <h4>Sao lưu</h4>
      <ul>
        <li>Cài đặt › Sao lưu dữ liệu tạo một file JSON. Chọn "Lưu vào Tệp" (iCloud Drive) để cất giữ.</li>
        <li>Khôi phục sẽ kiểm tra file trước, báo số bản ghi, rồi mới thay thế dữ liệu hiện tại.</li>
        <li>Sổ Tập và Ví Yên dùng chung địa chỉ web nhưng dữ liệu và bản sao lưu hoàn toàn tách biệt.</li>
      </ul>
    </div>`,
  });
}

const SOURCES = [
  [
    'Handstand hop — kỹ thuật, lỗi hông, bài phụ',
    [
      ['Flashmavi — Handstand hop (gymnastics)', 'https://www.flashmavi.com/learn/handstand-hop-gymnastics'],
      ['Calistack — Freestanding handstand guide', 'https://www.calistack.com/blog/freestanding-handstand-guide'],
      ['Chairon — Handstand progression guide', 'https://chairon.app/blogs/handstand-progression-guide'],
      ['Breaking Muscle — 4 techniques to improve your freestanding handstand', 'https://breakingmuscle.com/4-techniques-to-instantly-improve-your-freestanding-handstand/'],
      ['Human Kinetics — Drills for improving handstands', 'https://us.humankinetics.com/blogs/excerpt/drills-for-improving-handstands'],
      ['Art of Manliness — Build the ability to do a full handstand', 'https://www.artofmanliness.com/strength/fitness/build-ability-full-handstand/'],
      ['AOPT — A primer on the handstand (PDF)', 'https://orthopt.org/uploads/A_Primer_on_the_Handstand.pdf'],
    ],
  ],
  [
    'HSPU — khối lượng, hạ chậm',
    [
      ['BarBend — Handstand push-up', 'https://barbend.com/handstand-push-up'],
      ['Invictus — The handstand push-up', 'https://invictusfitness.com/blog/the-handstand-push-up'],
      ['CrossFit — HSPU training plan (PDF)', 'https://www.crossfit.com/wp-content/uploads/2025/10/30140241/CAP_Open_Training_Plans_06_HSPU_20251027_R1.pdf'],
      ['Caliversity — From 0 to 70 handstand push-ups', 'https://www.skool.com/school-of-caliversity-2834/how-i-would-go-from-0-70-handstand-pushups-if-i-had-to-start-over?p=92e8aa04'],
    ],
  ],
  [
    'Nhiều hiệp ít cái, không tới kiệt sức ("grease the groove")',
    [
      ['Art of Manliness — Get stronger by greasing the groove', 'https://www.artofmanliness.com/strength/fitness/get-stronger-by-greasing-the-groove/'],
      ['Breaking Muscle — Greasing the groove', 'https://breakingmuscle.com/strength-conditioning/greasing-the-groove-how-to-make-it-work-for-you'],
      ['Fitness Volt — Grease the groove', 'https://fitnessvolt.com/grease-the-groove-pull-ups/'],
    ],
  ],
  [
    'Luyện nghe — chia đều, nghe có phương pháp',
    [
      ['Cepeda và cộng sự (2006) — học dàn trải hiệu quả hơn học dồn (tổng hợp nghiên cứu)', 'https://pubmed.ncbi.nlm.nih.gov/16719566/'],
      ['Vandergrift & Goh — trình tự nghe có ý thức (metacognitive sequence)', 'https://www.taylorfrancis.com/chapters/mono/10.4324/9780203843376-14/metacognitive-pedagogical-sequence-larry-vandergrift-christine-goh'],
      ['So sánh nghe rộng và nghe sâu (Comparing L2 extensive and intensive listening)', 'https://doi.org/10.56498/3112021'],
    ],
  ],
];

export function openSourcesSheet() {
  return openSheet({
    title: 'Cơ sở & nguồn tham khảo',
    className: 'sheet-doc',
    body: `<div class="doc">
      <h4>Mục tiêu mặc định</h4>
      <ul>
        <li><b>Handstand hop 500 cái/tuần</b> — mục tiêu bạn chọn. Tập 4 buổi (T2 T4 T6 T7) thì mỗi buổi khoảng 125 cái, tức khoảng 42 hiệp × 3. Chỉ tính hop đẹp: hông bắt đầu đá ra sau thì dừng hiệp.</li>
        <li><b>HSPU 75 cái/tuần</b> = 3 buổi × 5 hiệp × 5 cái — mục tiêu bạn chọn, tập cách ngày (T2 T4 T6), nghỉ 2–3 phút giữa các hiệp. Chưa làm liền được 5 cái thì chia thành hiệp nhỏ hơn; app tính theo tổng số cái trong tuần.</li>
        <li><b>Hạ chậm 10 cái/tuần</b>: phần hạ người (3–5 giây) giúp lên sức khi mới làm được 1–2 cái.</li>
        <li><b>5 video/tuần</b>: mỗi ngày một video 3–8 phút, đi đủ 4 bước rồi bấm +1. Chia đều nhiều ngày nhớ lâu hơn dồn vào một ngày.</li>
        <li><b>Kiểm tra lại mỗi 2 tuần</b> để thấy tiến bộ. App đưa ra mục tiêu gợi ý theo nghiên cứu, nhưng chỉ đổi mục tiêu của bạn khi bạn bấm "Dùng gợi ý".</li>
      </ul>
      <p class="doc-note">Mức khởi đầu theo các hướng dẫn dưới đây (khi tối đa khoảng 2 HSPU): hop khoảng 60 cái/tuần, HSPU khoảng 20 cái/tuần, mỗi hiệp bằng khoảng một nửa số tối đa và không tập tới kiệt sức. Không có nghiên cứu nào cho sẵn con số chính xác cho riêng bạn — hãy điều chỉnh theo cảm giác: đau cổ tay hoặc vai thì giảm.</p>
      ${SOURCES.map(
        ([h, list]) => `<h4>${esc(h)}</h4><ul class="sources">${list
          .map(([t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a></li>`)
          .join('')}</ul>`,
      ).join('')}
      <p class="doc-note">Bấm vào nguồn sẽ mở trang đó ngoài app.</p>
    </div>`,
  });
}
