// Giới hạn 1 lượt random mỗi ngày trên thiết bị (Phase 3).
// Lưu 1 bản ghi duy nhất trong localStorage: { v, date, title, works }.
// Chỉ lưu tên trang + tác phẩm; nội dung Stand tải lại từ wiki (1 request) mỗi lần vào trang.
// Ngày tính theo giờ máy người dùng; bản ghi chỉ hợp lệ khi date trùng đúng ngày hiện tại.

const KEY = 'standGacha.daily';
const VERSION = 1;
const MAX_TITLE = 255; // giới hạn độ dài tên trang của MediaWiki

/** Khóa ngày theo giờ máy: "YYYY-MM-DD". */
export function dayKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** "YYYY-MM-DD" → "DD/MM/YYYY" để hiển thị. */
export const formatDay = (key) => key.split('-').reverse().join('/');

/** Số ms còn lại tới 00:00 ngày kế tiếp theo giờ máy. */
export function msUntilNextDay(now = new Date()) {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return Math.max(0, next - now);
}

// Trình duyệt chặn lưu (chặn cookie/dữ liệu trang…) có thể ném lỗi ngay khi truy cập window.localStorage.
function probe() {
  try {
    const s = window.localStorage;
    const t = '__standGacha_probe__';
    s.setItem(t, '1');
    s.removeItem(t);
    return s;
  } catch {
    return null;
  }
}

let storage = probe();

/** true nếu lưu được dữ liệu trên thiết bị (giới hạn theo ngày hoạt động). */
export const storageAvailable = () => storage !== null;

function isValid(rec) {
  return rec !== null && typeof rec === 'object' && !Array.isArray(rec)
    && rec.v === VERSION
    && typeof rec.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rec.date)
    && typeof rec.title === 'string' && rec.title.trim() !== '' && rec.title.length <= MAX_TITLE
    && Array.isArray(rec.works) && rec.works.every((w) => typeof w === 'string');
}

/**
 * Bản ghi Stand của hôm nay, hoặc null nếu chưa random / khác ngày / dữ liệu hỏng / không đọc được.
 */
export function readToday() {
  if (!storage) return null;
  let raw;
  try { raw = storage.getItem(KEY); } catch { return null; }
  if (!raw) return null;
  let rec;
  try { rec = JSON.parse(raw); } catch { return null; }
  if (!isValid(rec) || rec.date !== dayKey()) return null;
  return { date: rec.date, title: rec.title, works: rec.works };
}

/**
 * Lưu Stand đã hiện thành công cho hôm nay (ghi đè bản ghi cũ).
 * Trả về bản ghi đã lưu, hoặc null nếu không lưu được (khi đó coi như bị chặn lưu).
 */
export function saveToday(title, works) {
  if (!storage) return null;
  const rec = { v: VERSION, date: dayKey(), title, works };
  try {
    storage.setItem(KEY, JSON.stringify(rec));
    return { date: rec.date, title, works };
  } catch {
    storage = null;
    return null;
  }
}

/** Xóa bản ghi (dùng khi bản ghi trỏ tới trang wiki không còn tồn tại → coi như dữ liệu hỏng). */
export function clearToday() {
  if (!storage) return;
  try { storage.removeItem(KEY); } catch { /* bỏ qua: lần sau vẫn đọc ra bản ghi cũ */ }
}
