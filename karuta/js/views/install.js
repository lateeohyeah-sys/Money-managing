// Hướng dẫn cài lên màn hình chính, cho người đang mở bằng Safari trên iPhone hay iPad.
// Safari không cho trang web tự cài, nên chỉ có thể chỉ đúng chỗ cần bấm.
import { h, icon, sheet } from '../ui.js';

const step = (pic, text, more) => h('li', null, h('span', { class: 'install-ic' }, pic), h('p', null, text, more ? h('small', null, more) : null));

export const installSteps = () =>
  h(
    'ol',
    { class: 'install' },
    step(icon('share', 26), ['Bấm ', h('b', null, 'Chia sẻ'), ' ở thanh Safari'], 'Không thấy thì bấm nút ••• trước.'),
    step(icon('add', 26), ['Chọn ', h('b', null, 'Thêm vào MH chính')], 'Không thấy thì kéo xuống, bấm xem thêm.'),
    step(h('img', { src: 'icons/icon-192.png', alt: '', width: 48, height: 48 }), ['Bấm ', h('b', null, 'Thêm'), ', rồi mở Karuta từ biểu tượng mới']),
  );

export const installSheet = () =>
  sheet('Cài lên màn hình chính', () => [
    installSteps(),
    h('p', { class: 'sub' }, 'Tiến độ trong Safari không tự sang app đã cài. Muốn mang theo thì vào Sao lưu và khôi phục, lưu file tiến độ, rồi khôi phục file đó trong app.'),
  ]);
