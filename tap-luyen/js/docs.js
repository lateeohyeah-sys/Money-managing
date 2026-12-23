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

/** Nguồn tham khảo: mã → [tên, địa chỉ]. Động tác trong exercises.js trỏ tới đây bằng mã. */
export const REFS = {
  // Planche
  gmb_planche: ['GMB — Planche (tiến trình, tư thế, lịch tập)', 'https://gmb.io/planche/'],
  gmb_parallettes: ['GMB — Tập với parallettes', 'https://gmb.io/parallettes/'],
  antranik: ['Antranik — Steady State Cycle cho bài tĩnh', 'https://antranik.org/?p=21724'],
  gb_tuck: ['GymnasticBodies — Tuck planche: nghiêng tới khi hông ngang vai', 'https://www.gymnasticbodies.com/exercises/tuck-planche'],
  gb_tuck_help: ['GymnasticBodies forum — Tuck planche help', 'https://www.gymnasticbodies.com/forum/topic/289-tuck-planche-help'],
  gb_elbow: ['GymnasticBodies forum — Bài tay thẳng và gân bắp tay', 'https://gymnasticbodies.com/forum/topic/266-straight-arm-work-through-mild-tendinosisitis'],
  gb_floor_para: ['GymnasticBodies forum — Planche trên sàn hay trên para', 'https://www.gymnasticbodies.com/forum/topic/6829-planche-progressions-floor-vs-parallettes'],
  gb_adv: ['GymnasticBodies forum — Kiểm dáng advanced tuck', 'https://gymnasticbodies.com/forum/topic/13640-advanced-tuck-planche-form-check'],
  gb_lean: ['GymnasticBodies forum — Vì sao planche phải nghiêng nhiều', 'https://www.gymnasticbodies.com/forum/topic/10258-planche-why-lean-so-much'],
  strongfirst: ['StrongFirst forum — Bắt đầu tuck planche', 'https://www.strongfirst.com/community/goto/post?id=461887'],
  fv_planche: ['FitnessVolt — Planche progression', 'https://fitnessvolt.com/calisthenics/planche/'],
  caliverse_adv: ['Caliverse — Advanced tuck planche', 'https://www.caliverse.app/exercises/planche-tuck-advanced-1282'],
  calisthenai_lean: ['CalisthenAI — Planche lean', 'https://calisthenai.duckdns.org/en/exercises/pl-lean'],
  // Đẩy
  mc_pppu: ['MasterClass — Planche push-up', 'https://www.masterclass.com/articles/planche-push-up-guide'],
  caliverse_pppu: ['Caliverse — Pseudo planche push-up', 'https://www.caliverse.app/exercises/18'],
  barbend_hspu: ['BarBend — Handstand push-up', 'https://barbend.com/handstand-push-up'],
  invictus_hspu: ['Invictus — The handstand push-up', 'https://invictusfitness.com/blog/the-handstand-push-up'],
  bb_hspu: ['Bodybuilding.com — Handstand push-up', 'https://bodybuilding.com/exercises/hand-stand-push-up'],
  cf_hspu: ['CrossFit Games — Freestanding handstand push-up', 'https://games.crossfit.com/article/freestanding-handstand-push'],
  // Kéo, bả vai, vai
  bb_row: ['Bodybuilding.com — 3 cách row một tay', 'https://www.bodybuilding.com/fun/3-ways-to-train-the-single-arm-dumbbell-row'],
  tg_row: ["Tom's Guide — Cách làm dumbbell row", 'https://tomsguide.com/how-to/how-to-do-a-dumbbell-row'],
  nfpt_row: ['NFPT — Dáng đúng của row một tay', 'https://nfpt.com/proper-form-for-a-one-arm-dumbbell-row/'],
  pm_ytw1: ['Nghiên cứu 2009 — bài cho cơ giữ bả vai', 'https://pubmed.ncbi.nlm.nih.gov/19083698/'],
  pm_ytw2: ['Ekstrom và cộng sự 2003 — EMG cơ thang và cơ răng cưa', 'https://pubmed.ncbi.nlm.nih.gov/12774999/'],
  pm_er1: ['Reinold và cộng sự 2004 — EMG các bài xoay ngoài vai', 'https://pubmed.ncbi.nlm.nih.gov/15296366/'],
  pm_er2: ['Nghiên cứu 2016 — kẹp khăn khi xoay ngoài vai', 'https://pubmed.ncbi.nlm.nih.gov/26740950/'],
  // Bụng, nén hông
  lf_hollow: ['Life Time — Phân tích hollow body hold', 'https://experiencelife.lifetime.life/article/break-it-down-the-hollow-body-hold/'],
  gmb_hollow: ['GMB — Hollow body', 'https://gmb.io/hollow-body/'],
  greatist_hollow: ['Greatist — Hollow hold', 'https://greatist.com/move/hollow-hold'],
  gmb_lsit: ['GMB — L-sit', 'https://gmb.io/l-sit/'],
  fv_lsit: ['FitnessVolt — L-sit', 'https://fitnessvolt.com/l-sit-exercise-guide/'],
  bm_lsit: ['Breaking Muscle — Master the L-sit', 'https://breakingmuscle.com/master-the-l-sit/'],
  box_lsit: ['BoxLife — L-sit và ấn vai xuống', 'https://boxlifemagazine.com/l-sit-scapular-depression-pulling-secret/'],
  // Cổ tay, khuỷu
  gmb_wrists: ['GMB — Bài cổ tay', 'https://gmb.io/wrists/'],
  bm_wrists: ['Breaking Muscle — Chuẩn bị cổ tay cho trồng chuối', 'https://breakingmuscle.com/get-ready-for-handstands-wrist-prep/'],
  pmc_medial: ['Đau mặt trong khuỷu — tập hạ chậm nhóm gấp cổ tay', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4060314'],
  medial_review: ['Tổng hợp 2026 — tập hạ chậm cho đau mặt trong khuỷu', 'https://knova.um.edu.my/research_publications_2026_2030/99'],
  // Trồng chuối, hop
  lib: ['Thư viện bài tập Hop · Press · Flare của bạn (Claude)', 'https://claude.ai/artifact/EgSTsjHrN9oLi59Bmwpq97'],
  flashmavi_hop: ['Flashmavi — Handstand hop (gymnastics)', 'https://www.flashmavi.com/learn/handstand-hop-gymnastics'],
  calistack_hs: ['Calistack — Freestanding handstand guide', 'https://www.calistack.com/blog/freestanding-handstand-guide'],
  chairon_hs: ['Chairon — Handstand progression guide', 'https://chairon.app/blogs/handstand-progression-guide'],
  bm_hs: ['Breaking Muscle — 4 techniques to improve your freestanding handstand', 'https://breakingmuscle.com/4-techniques-to-instantly-improve-your-freestanding-handstand/'],
  hk_hs: ['Human Kinetics — Drills for improving handstands', 'https://us.humankinetics.com/blogs/excerpt/drills-for-improving-handstands'],
  aopt_hs: ['AOPT — A primer on the handstand (PDF)', 'https://orthopt.org/uploads/A_Primer_on_the_Handstand.pdf'],
  losthand: ['Lost Art of Hand Balancing — Hop một tay', 'https://lostartofhandbalancing.com/tag/one-hand-handstand-hops'],
  usag_hop: ['USA Gymnastics — bật tay bằng vai (PDF)', 'https://members.usagym.org/PDFs/Education/library/2012_march_14.pdf'],
  // Flare, press
  redbull_flare: ['Red Bull — Cách làm flare', 'https://www.redbull.com/in-en/how-to-do-flare-breaking'],
  bdninja_flare: ['Breakdancing Ninja — Lộ trình flare', 'https://breakdancingninja.com/proto/how-to-flare/'],
  gb_flare: ['GymnasticBodies forum — Flare: bắt đầu từ đâu', 'https://www.gymnasticbodies.com/forum/topic/176-flares-where-to-start'],
  gmb_press: ['GMB — Press handstand', 'https://gmb.io/press/'],
  cf_press: ['CrossFit — The straddle press', 'https://www.crossfit.com/essentials/the-straddle-press'],
  torok_press: ['Torokhtiy — Press handstand', 'https://torokhtiy.com/blogs/guides/how-to-do-a-press-handstand'],
  yoga_crow: ['Yoga Journal — 3 cách vào thế quạ', 'https://www.yogajournal.com/practice/beginners/how-to/3-ways-get-crow-pose/?scope=anon'],
  // Nghiên cứu
  oranchuk2019: ['Oranchuk và cộng sự 2019 — isometric training và thích nghi dài hạn', 'https://openrepository.aut.ac.nz/items/1a37e689-0027-4a12-9815-07ff2818b768'],
  lum2019: ['Lum & Barbosa 2019 — hiệu quả của tập sức mạnh isometric', 'https://bibliotecadigital.ipb.pt/entities/publication/6b1d08a8-242b-487c-b3e8-e62ae802bbcd/full'],
  bohm2015: ['Bohm và cộng sự 2015 — gân thích nghi với tải cơ học', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4532714/'],
  arampatzis2017: ['Bohm và cộng sự 2017 — tải cho cơ và gân', 'https://www.frontiersin.org/articles/10.3389/fphys.2017.00987/full'],
  baar2017: ['Baar 2017 — bài học từ dây chằng nuôi cấy', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5371618'],
  shaw2017: ['Shaw và cộng sự 2017 — gelatin + vitamin C trước vận động', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5183725'],
  ngo2021: ['Ngo và cộng sự 2021 — chấn thương ở người tập street workout', 'https://www.pubmed.gov/34189146/'],
  cho2009: ['Cho và cộng sự 2009 — chấn thương ở b-boy', 'https://www.researchgate.net/publication/26305276_Musculoskeletal_injuries_in_break-dancers'],
  morton2018: ['Morton và cộng sự 2018 — protein và tập kháng lực', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5867436/'],
  rest2024: ['Phân tích gộp 2024 — nghỉ giữa set và tăng cơ', 'https://pubmed.ncbi.nlm.nih.gov/39205815/'],
  focus2021: ['Phân tích gộp 2021 — chú ý ra ngoài cơ thể khi học động tác', 'https://pubmed.ncbi.nlm.nih.gov/34843301/'],
  bell2023: ['Bell và cộng sự 2023 — đồng thuận Delphi về deload', 'https://link.springer.com/article/10.1186/s40798-023-00633-0'],
  rogerson2024: ['Rogerson và cộng sự 2024 — khảo sát thực hành deload', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10948666'],
  coleman2024: ['Coleman và cộng sự 2024 — nghỉ 1 tuần giữa chương trình', 'https://peerj.com/articles/16777/'],
  bosquet2007: ['Bosquet và cộng sự 2007 — phân tích gộp về taper', 'https://www.semanticscholar.org/paper/Effects-of-tapering-on-performance:-a-Bosquet-Montpetit/a41517ab5fa06b92568b861e2b1aa32b3003d214'],
  magnusson2010: ['Magnusson và cộng sự 2010 — bệnh gân và đáp ứng với tải (PDF)', 'https://squareonephysio.com.au/wp-content/uploads/2022/04/Magnusson-2010-The-pathogenesis-of-tendinopathy.pdf'],
  silbernagel2007: ['Silbernagel và cộng sự 2007 — tập tiếp với luật theo dõi đau (PDF)', 'https://tripp.co.za/wp-content/uploads/Continued_Sports_Activity_Using_a_Pain-Monitoring_-2.pdf'],
  // Giấc ngủ
  leota2025: ['Leota và cộng sự 2025 — tập buổi tối và giấc ngủ (14.689 người dùng WHOOP)', 'https://doaj.org/article/1dc9d3e0ebdf4b1d95d11eb0012ccbf7'],
  haghayegh2019: ['Haghayegh và cộng sự 2019 — tắm ấm trước khi ngủ', 'https://pubmed.ncbi.nlm.nih.gov/31102877/'],
  // Luyện nghe
  cepeda2006: ['Cepeda và cộng sự (2006) — học dàn trải hiệu quả hơn học dồn (tổng hợp nghiên cứu)', 'https://pubmed.ncbi.nlm.nih.gov/16719566/'],
  vandergrift: ['Vandergrift & Goh — trình tự nghe có ý thức (metacognitive sequence)', 'https://www.taylorfrancis.com/chapters/mono/10.4324/9780203843376-14/metacognitive-pedagogical-sequence-larry-vandergrift-christine-goh'],
  listening: ['So sánh nghe rộng và nghe sâu (Comparing L2 extensive and intensive listening)', 'https://doi.org/10.56498/3112021'],
  vandongen2016: ['van Dongen và cộng sự 2016 — tập 4 giờ sau khi học giúp nhớ lâu hơn', 'https://pubmed.ncbi.nlm.nih.gov/27321998/'],
  dewar2014: ['Dewar và cộng sự 2014 — nghỉ yên lặng sau khi học', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4198139'],
};

export const SOURCES = [
  ['Planche — tiến trình, tư thế, lịch tập', ['gmb_planche', 'gmb_parallettes', 'antranik', 'gb_tuck', 'gb_tuck_help', 'gb_elbow', 'gb_floor_para', 'gb_adv', 'gb_lean', 'strongfirst', 'fv_planche', 'caliverse_adv', 'calisthenai_lean', 'yoga_crow']],
  ['Đẩy: PPPU, HSPU', ['mc_pppu', 'caliverse_pppu', 'barbend_hspu', 'invictus_hspu', 'bb_hspu', 'cf_hspu']],
  ['Kéo, bả vai, khớp vai', ['bb_row', 'tg_row', 'nfpt_row', 'pm_ytw1', 'pm_ytw2', 'pm_er1', 'pm_er2']],
  ['Bụng, L-sit', ['lf_hollow', 'gmb_hollow', 'greatist_hollow', 'gmb_lsit', 'fv_lsit', 'bm_lsit', 'box_lsit']],
  ['Cổ tay, khuỷu', ['gmb_wrists', 'bm_wrists', 'pmc_medial', 'medial_review']],
  ['Trồng chuối và hand hop', ['lib', 'flashmavi_hop', 'calistack_hs', 'chairon_hs', 'bm_hs', 'hk_hs', 'aopt_hs', 'losthand', 'usag_hop']],
  ['Flare và press', ['redbull_flare', 'bdninja_flare', 'gb_flare', 'gmb_press', 'cf_press', 'torok_press']],
  ['Nghiên cứu — giữ tĩnh, gân, chấn thương, dinh dưỡng', ['oranchuk2019', 'lum2019', 'bohm2015', 'arampatzis2017', 'baar2017', 'shaw2017', 'ngo2021', 'cho2009', 'morton2018', 'rest2024', 'focus2021']],
  ['Giảm tải (deload) và luật theo dõi đau', ['bell2023', 'rogerson2024', 'coleman2024', 'bosquet2007', 'magnusson2010', 'silbernagel2007']],
  ['Giấc ngủ và giờ tập', ['leota2025', 'haghayegh2019']],
  ['Luyện nghe và ghi nhớ', ['cepeda2006', 'vandergrift', 'listening', 'vandongen2016', 'dewar2014']],
];

export const refLinks = (keys) =>
  `<ul class="sources">${keys
    .filter((k) => REFS[k])
    .map((k) => `<li><a href="${esc(REFS[k][1])}" target="_blank" rel="noopener noreferrer">${esc(REFS[k][0])}</a></li>`)
    .join('')}</ul>`;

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
      ${SOURCES.map(([h, keys]) => `<h4>${esc(h)}</h4>${refLinks(keys)}`).join('')}
      <p class="doc-note">Bấm vào nguồn sẽ mở trang đó ngoài app.</p>
    </div>`,
  });
}
