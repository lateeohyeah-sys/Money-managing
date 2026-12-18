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
        <li>Chỉ khi bạn bấm vào một nguồn tham khảo (Lịch › Cơ sở & nguồn tham khảo), trang đó mới mở ra ngoài app — như khi bạn tự mở.</li>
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
    'Planche — tiến trình, tư thế, lịch tập',
    [
      ['GMB — Planche (tiến trình, tư thế, lịch tập)', 'https://gmb.io/planche/'],
      ['GMB — Tập với parallettes', 'https://gmb.io/parallettes/'],
      ['Antranik — Steady State Cycle cho bài tĩnh', 'https://antranik.org/?p=21724'],
      ['GymnasticBodies forum — Tuck planche help', 'https://www.gymnasticbodies.com/forum/topic/289-tuck-planche-help'],
      ['GymnasticBodies forum — Bài tay thẳng và gân bắp tay', 'https://gymnasticbodies.com/forum/topic/266-straight-arm-work-through-mild-tendinosisitis'],
      ['GymnasticBodies forum — Planche trên sàn hay trên para', 'https://www.gymnasticbodies.com/forum/topic/6829-planche-progressions-floor-vs-parallettes'],
      ['StrongFirst forum — Bắt đầu tuck planche', 'https://www.strongfirst.com/community/goto/post?id=461887'],
      ['FitnessVolt — Planche progression', 'https://fitnessvolt.com/calisthenics/planche/'],
    ],
  ],
  [
    'Nghiên cứu — giữ tĩnh, gân, chấn thương, dinh dưỡng',
    [
      ['Oranchuk và cộng sự 2019 — isometric training và thích nghi dài hạn', 'https://openrepository.aut.ac.nz/items/1a37e689-0027-4a12-9815-07ff2818b768'],
      ['Lum & Barbosa 2019 — hiệu quả của tập sức mạnh isometric', 'https://bibliotecadigital.ipb.pt/entities/publication/6b1d08a8-242b-487c-b3e8-e62ae802bbcd/full'],
      ['Bohm và cộng sự 2015 — gân thích nghi với tải cơ học', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4532714/'],
      ['Baar 2017 — bài học từ dây chằng nuôi cấy', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5371618'],
      ['Shaw và cộng sự 2017 — gelatin + vitamin C trước vận động', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5183725'],
      ['Ngo và cộng sự 2021 — chấn thương ở người tập street workout', 'https://www.pubmed.gov/34189146/'],
      ['Cho và cộng sự 2009 — chấn thương ở b-boy', 'https://www.researchgate.net/publication/26305276_Musculoskeletal_injuries_in_break-dancers'],
      ['Morton và cộng sự 2018 — protein và tập kháng lực', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5867436/'],
    ],
  ],
  [
    'Giảm tải (deload) và luật theo dõi đau',
    [
      ['Bell và cộng sự 2023 — đồng thuận Delphi về deload', 'https://link.springer.com/article/10.1186/s40798-023-00633-0'],
      ['Rogerson và cộng sự 2024 — khảo sát thực hành deload', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10948666'],
      ['Coleman và cộng sự 2024 — nghỉ 1 tuần giữa chương trình', 'https://peerj.com/articles/16777/'],
      ['Bosquet và cộng sự 2007 — phân tích gộp về taper', 'https://www.semanticscholar.org/paper/Effects-of-tapering-on-performance:-a-Bosquet-Montpetit/a41517ab5fa06b92568b861e2b1aa32b3003d214'],
      ['Magnusson và cộng sự 2010 — bệnh gân và đáp ứng với tải (PDF)', 'https://squareonephysio.com.au/wp-content/uploads/2022/04/Magnusson-2010-The-pathogenesis-of-tendinopathy.pdf'],
      ['Silbernagel và cộng sự 2007 — tập tiếp với luật theo dõi đau (PDF)', 'https://tripp.co.za/wp-content/uploads/Continued_Sports_Activity_Using_a_Pain-Monitoring_-2.pdf'],
    ],
  ],
  [
    'Giấc ngủ và giờ tập',
    [
      ['Leota và cộng sự 2025 — tập buổi tối và giấc ngủ (14.689 người dùng WHOOP)', 'https://doaj.org/article/1dc9d3e0ebdf4b1d95d11eb0012ccbf7'],
      ['Gardiner và cộng sự 2023 — caffeine và giấc ngủ', 'https://www.pubmed.gov/36870101/'],
      ['Haghayegh và cộng sự 2019 — tắm ấm trước khi ngủ', 'https://pubmed.ncbi.nlm.nih.gov/31102877/'],
    ],
  ],
  [
    'Handstand hop và HSPU',
    [
      ['Flashmavi — Handstand hop (gymnastics)', 'https://www.flashmavi.com/learn/handstand-hop-gymnastics'],
      ['Calistack — Freestanding handstand guide', 'https://www.calistack.com/blog/freestanding-handstand-guide'],
      ['Chairon — Handstand progression guide', 'https://chairon.app/blogs/handstand-progression-guide'],
      ['Breaking Muscle — 4 techniques to improve your freestanding handstand', 'https://breakingmuscle.com/4-techniques-to-instantly-improve-your-freestanding-handstand/'],
      ['Human Kinetics — Drills for improving handstands', 'https://us.humankinetics.com/blogs/excerpt/drills-for-improving-handstands'],
      ['AOPT — A primer on the handstand (PDF)', 'https://orthopt.org/uploads/A_Primer_on_the_Handstand.pdf'],
      ['BarBend — Handstand push-up', 'https://barbend.com/handstand-push-up'],
      ['Invictus — The handstand push-up', 'https://invictusfitness.com/blog/the-handstand-push-up'],
    ],
  ],
  [
    'Luyện nghe và ghi nhớ',
    [
      ['Cepeda và cộng sự (2006) — học dàn trải hiệu quả hơn học dồn (tổng hợp nghiên cứu)', 'https://pubmed.ncbi.nlm.nih.gov/16719566/'],
      ['Vandergrift & Goh — trình tự nghe có ý thức (metacognitive sequence)', 'https://www.taylorfrancis.com/chapters/mono/10.4324/9780203843376-14/metacognitive-pedagogical-sequence-larry-vandergrift-christine-goh'],
      ['So sánh nghe rộng và nghe sâu (Comparing L2 extensive and intensive listening)', 'https://doi.org/10.56498/3112021'],
      ['van Dongen và cộng sự 2016 — tập 4 giờ sau khi học giúp nhớ lâu hơn', 'https://pubmed.ncbi.nlm.nih.gov/27321998/'],
      ['Dewar và cộng sự 2014 — nghỉ yên lặng sau khi học', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4198139'],
    ],
  ],
];

export function openSourcesSheet() {
  return openSheet({
    title: 'Cơ sở & nguồn tham khảo',
    className: 'sheet-doc',
    body: `<div class="doc">
      <h4>Lịch tập</h4>
      <ul>
        <li><b>Planche 12 tuần</b>: 3 buổi mỗi tuần (A nặng, B vừa, C nặng + thử mức khó hơn), 3 khối × 4 tuần, tuần 4 giảm tải rồi test; chỉ lên mức khi qua cổng.</li>
        <li><b>Hand hop</b> ở mức duy trì: tối đa 10 phút ở buổi breaking nhẹ (chỉ khi khuỷu ≤ 2/10), 15–20 phút ở buổi breaking chính. Khoảng 50 cái mỗi tuần thường.</li>
        <li><b>HSPU</b> ở buổi B: 5–10 cái mỗi tuần, nhiều set ít cái, không tới kiệt sức.</li>
        <li><b>Video nghe 30 video/tuần</b> — mục tiêu bạn chọn, T2–T6; mỗi video đi đủ 4 bước rồi bấm +1.</li>
        <li><b>Giờ tập</b> theo giờ đi làm: tới chỗ tập sớm nhất 18:40 ngày thường, buổi C sáng thứ Bảy.</li>
      </ul>
      <p class="doc-note">Không có nghiên cứu nào cho sẵn con số chính xác cho riêng bạn. Lịch dựa trên các hướng dẫn và nghiên cứu dưới đây; điều chỉnh theo luật đau: đau trên 3/10 thì giảm ngay.</p>
      ${SOURCES.map(
        ([h, list]) => `<h4>${esc(h)}</h4><ul class="sources">${list
          .map(([t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a></li>`)
          .join('')}</ul>`,
      ).join('')}
      <p class="doc-note">Bấm vào nguồn sẽ mở trang đó ngoài app.</p>
    </div>`,
  });
}
