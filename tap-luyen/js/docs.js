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

export function openTipsIndex() {
  const s = openSheet({
    title: 'Mẹo kỹ thuật',
    className: 'sheet-list',
    body: `<div class="group">${Object.entries(TIPS)
      .map(([k, t]) => `<button type="button" class="row" data-tip="${k}"><span class="row-icon sym">${k === 'listen' ? I.headphones : I.bulb}</span>
        <span class="row-main"><span class="row-title">${esc(t.title)}</span><span class="row-sub">${esc(t.intro)}</span></span><span class="row-chev">${I.chevron}</span></button>`)
      .join('')}</div>`,
  });
  s.body.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tip]');
    if (b) openTipsSheet(b.dataset.tip);
  });
  return s;
}

export function openPrivacySheet() {
  return openSheet({
    title: 'Dữ liệu & quyền riêng tư',
    className: 'sheet-doc',
    body: `<div class="doc">
      <div class="doc-badge">${I.shield}<span>Không tài khoản · Không quảng cáo · Không theo dõi</span></div>
      <h4>Dữ liệu nằm ở đâu?</h4>
      <ul>
        <li>Mọi bản ghi tập, video và ghi chú chỉ lưu trong bộ nhớ của trình duyệt trên máy này (IndexedDB).</li>
        <li>App không gửi dữ liệu đi đâu, không dùng máy chủ, không có thống kê truy cập hay thư viện bên ngoài.</li>
        <li>Link video chỉ được mở khi bạn bấm "Mở video" — lúc đó trang video (vd. YouTube) mở ra ngoài app như khi bạn tự mở.</li>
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
      <h4>Vì sao là những con số này?</h4>
      <ul>
        <li><b>Handstand hop 60 cái/tuần</b> = 4 buổi × 5 hiệp × 3. Mỗi hiệp dừng trước khi hỏng dáng (hông đá ra sau): tập cái đẹp nhiều lần quan trọng hơn cố thêm cái xấu.</li>
        <li><b>HSPU 20 cái/tuần</b> khi tối đa khoảng 2 cái: 3 buổi cách ngày, mỗi buổi ~7 hiệp × 1, nghỉ 2–3 phút. Mỗi hiệp ≈ một nửa số tối đa, không tới kiệt sức.</li>
        <li><b>Hạ chậm 10 cái/tuần</b>: phần hạ người (3–5 giây) giúp lên sức khi mới làm được 1–2 cái.</li>
        <li><b>5 video/tuần</b>, mỗi ngày một video 3–8 phút đi đủ 4 bước: chia đều nhiều ngày nhớ lâu hơn dồn vào một ngày.</li>
        <li><b>Kiểm tra lại mỗi 2 tuần</b> (hoặc sớm hơn khi đạt mục tiêu 2 tuần liền) rồi để app đề xuất mục tiêu mới.</li>
      </ul>
      <p class="doc-note">Không có nghiên cứu nào cho sẵn con số chính xác cho riêng bạn. Đây là chương trình khởi đầu tổng hợp từ các hướng dẫn huấn luyện và nghiên cứu dưới đây — hãy điều chỉnh theo cảm giác: đau cổ tay, vai thì giảm.</p>
      ${SOURCES.map(
        ([h, list]) => `<h4>${esc(h)}</h4><ul class="sources">${list
          .map(([t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a></li>`)
          .join('')}</ul>`,
      ).join('')}
      <p class="doc-note">Bấm vào nguồn sẽ mở trang đó ngoài app.</p>
    </div>`,
  });
}
