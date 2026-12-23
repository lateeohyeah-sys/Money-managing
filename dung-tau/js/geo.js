// Vị trí hiện tại: chỉ hỏi khi người dùng bấm, không theo dõi, không gửi đi đâu.
import { t } from './i18n.js';
import { app } from './state.js';
const IN = (a, b) => a > 34.5 && a < 37.2 && b > 138.3 && b < 141.1;
export function locate() {
  return new Promise(res => {
    if (!navigator.geolocation) return res({ error: t('geoFail') });
    navigator.geolocation.getCurrentPosition(p => { const { latitude: lat, longitude: lon, accuracy } = p.coords; if (!IN(lat, lon)) return res({ error: t('outside') }); app.loc = { lat, lon, at: Date.now() }; res({ here: 1, name: t('here'), lat, lon, acc: Math.round(accuracy) }); }, e => res({ error: e.code === 1 ? t('geoDenied') : t('geoFail') }), { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
  });
}
// điểm tham chiếu để xếp kết quả tìm kiếm: vị trí mới lấy, nếu không thì điểm đi, nếu không thì ga đầu vé tháng
export const refPoint = p => (app.loc ? { lat: app.loc.lat, lon: app.loc.lon } : p?.lat ? { lat: p.lat, lon: p.lon } : app.home || {});
