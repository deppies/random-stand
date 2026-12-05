// Chỉ gửi tới trình duyệt nhóm bản dịch chứa trang wiki đang xem.
export async function translateAbilities(title, blocks) {
  const initial = title[0]?.toLowerCase();
  const group = /^[a-z]$/.test(initial) ? initial : 'other';
  const url = new URL(`../data/abilities-vi/${group}.json`, import.meta.url);
  const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const pages = await response.json();
  const translations = pages[title];
  return blocks.map(({ type, text }) => {
    // Khớp nguyên văn để đoạn mới hoặc đổi thứ tự không nhận nhầm bản dịch cũ.
    const vi = translations?.[text];
    if (typeof vi !== 'string' || !vi.trim()) throw new Error(`Thiếu bản dịch của trang ${title}`);
    return { type, text: vi };
  });
}
