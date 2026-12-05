// Trích dữ liệu từ HTML đã render của trang Stand (không đọc wikitext thô).
// DOMParser tạo document "trơ": không chạy script, không tải ảnh.

const NOISE = 'sup.reference, .reference, .mw-editsection, style, script, link, .noexcerpt, .mw-empty-elt, .navbox, table, figure, .thumb, .gallery, .tabber__header, audio, video';

// Lưới an toàn: xoá mọi mảnh cú pháp wiki còn sót.
export function cleanText(s) {
  return (s || '')
    .replace(/<ref[^>]*\/>|<ref[^>]*>[\s\S]*?<\/ref>/gi, '')
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .replace(/\{\{[^{}]*\}\}/g, '')
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, '$1')
    .replace(/\{\{|\}\}|\[\[|\]\]/g, '')
    .replace(/\[(?:\d+|citation needed|note \d+)\]/gi, '')
    .replace(/[ \t ]+/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .trim();
}

function textOf(el) {
  if (!el) return '';
  const c = el.cloneNode(true);
  c.querySelectorAll(NOISE).forEach((n) => n.remove());
  c.querySelectorAll('br').forEach((br) => br.replaceWith('\n'));
  return c.textContent;
}

function infoboxValue(doc, source) {
  const v = doc.querySelector(`aside.portable-infobox [data-source="${source}"] .pi-data-value`);
  if (!v) return '';
  return textOf(v).split('\n').map(cleanText).filter(Boolean).join(', ');
}

function findImage(doc) {
  const img = doc.querySelector('aside.portable-infobox [data-source="image"] img, aside.portable-infobox img');
  let src = img?.getAttribute('src') || '';
  if (!src || src.startsWith('data:')) src = img?.getAttribute('data-src') || '';
  if (!src) return '';
  if (src.startsWith('//')) src = `https:${src}`;
  if (src.startsWith('/')) src = `https://jojowiki.com${src}`;
  return /^https:\/\//.test(src) ? src : '';
}

// Lấy cấp heading của 1 phần tử con trực tiếp (h2/h3 hoặc wrapper div.mw-heading).
function headingOf(el) {
  const h = /^H[2-6]$/.test(el.tagName) ? el : el.classList?.contains('mw-heading') ? el.querySelector('h2,h3,h4,h5,h6') : null;
  return h ? { level: Number(h.tagName[1]), text: cleanText(textOf(h)) } : null;
}

/**
 * Mục "Abilities": trả về mảng block {type:'h'|'p'|'li', text}.
 */
function findAbilities(root) {
  const kids = [...root.children];
  const start = kids.findIndex((el) => {
    const h = headingOf(el);
    return h && h.level === 2 && /^abilit/i.test(h.text);
  });
  if (start < 0) return [];
  const blocks = [];
  for (const el of kids.slice(start + 1)) {
    const h = headingOf(el);
    if (h && h.level <= 2) break;
    if (h) { if (h.text) blocks.push({ type: 'h', text: h.text }); continue; }
    if (el.matches(NOISE)) continue;
    if (el.tagName === 'P') {
      const t = cleanText(textOf(el));
      if (t) blocks.push({ type: 'p', text: t });
    } else if (el.tagName === 'UL' || el.tagName === 'OL') {
      for (const li of el.querySelectorAll(':scope > li')) {
        const t = cleanText(textOf(li));
        if (t) blocks.push({ type: 'li', text: t });
      }
    } else if (el.tagName === 'DL') {
      const t = cleanText(textOf(el));
      if (t) blocks.push({ type: 'p', text: t });
    } else if (el.matches('.techBox')) {
      const name = cleanText(textOf(el.querySelector('.techName')));
      if (name) blocks.push({ type: 'h', text: name });
      for (const p of el.querySelectorAll('.techDescription p, .tech2Description p')) {
        const text = cleanText(textOf(p));
        if (text) blocks.push({ type: 'p', text });
      }
    }
  }
  return blocks;
}

// Dự phòng khi không có mục Abilities: đoạn mở đầu của bài.
function findIntro(root) {
  for (const el of root.children) {
    if (headingOf(el)) break;
    if (el.matches(NOISE)) continue;
    if (el.matches('.introMain')) {
      // Một số bài đặt câu giới thiệu ngay trước thẻ p đầu tiên.
      const first = el.querySelector('p');
      const lead = el.ownerDocument.createRange();
      lead.selectNodeContents(el);
      if (first) lead.setEndBefore(first);
      const text = cleanText(textOf(lead.cloneContents())) || cleanText(textOf(first));
      if (text) return [{ type: 'p', text }];
    }
    if (el.tagName === 'P') {
      const t = cleanText(textOf(el));
      if (t) return [{ type: 'p', text: t }];
    }
  }
  return [];
}

// ---------- Chỉ số Stand ----------

// Thứ tự hiển thị cố định. `row` = data-source của ô chỉ số dạng chữ trong infobox.
export const STAT_KEYS = ['power', 'speed', 'range', 'durability', 'precision', 'potential'];
const STAT_ROWS = { power: 'destpower', speed: 'speed', range: 'range', durability: 'stamina', precision: 'precision', potential: 'potential' };
const STAT_LABEL_RE = [
  ['power', /power/i], ['speed', /speed/i], ['range', /range/i],
  ['durability', /stamina|durab/i], ['precision', /precision/i], ['potential', /potential/i],
];

const oneLine = (s) => cleanText((s || '').replace(/\s+/g, ' '));

/**
 * Phân loại 1 giá trị chỉ số.
 * kind: grade | infinite | null | unknown | note | complete | text
 * hasNote: có dấu ※ (xem ghi chú).
 */
export function classifyStat(raw, popupName = '') {
  const v = raw.trim();
  const hasNote = v.includes('※');
  const core = v.replace(/※/g, '').trim();
  const name = popupName.trim().toLowerCase();
  let kind = 'text';
  if (/^[A-E][+-]?$/.test(core)) kind = 'grade';
  else if (core === '∞' || /^infinit/i.test(core) || name === 'infinite') kind = 'infinite';
  else if (core === '∅' || /^null$/i.test(core) || name === 'null') kind = 'null';
  else if (core === '?' || name === 'unknown') kind = 'unknown';
  else if (core === '◎' || /^complete$/i.test(core) || name === 'complete') kind = 'complete';
  else if (core === '' && hasNote) kind = 'note';
  return { raw: v, kind, hasNote };
}

// Đọc ô giá trị trong biểu đồ: ký hiệu hiển thị + tên trong popup ẩn (vd ∅ → "Null", ◎ → "Complete").
function chartValue(el) {
  const popup = el.querySelector('.popup-data-source');
  const name = popup ? oneLine(popup.textContent) : '';
  const shown = oneLine(textOf(el));
  return classifyStat(shown, name.length <= 20 ? name : '');
}

// Nhãn tab (từ ngoài vào trong) của 1 biểu đồ nằm trong các khối tab lồng nhau của wiki.
function tabPath(chart, stop) {
  const path = [];
  for (let el = chart; el && el !== stop; el = el.parentElement) {
    if (!el.classList.contains('jw-tabs-content')) continue;
    const panels = [...el.parentElement.children].filter((c) => c.classList.contains('jw-tabs-content'));
    const tabs = el.parentElement.parentElement?.querySelectorAll(':scope > .tabcontainer > .tab') ?? [];
    const label = oneLine(tabs[panels.indexOf(el)]?.textContent);
    path.unshift(label || `Bộ ${panels.indexOf(el) + 1}`);
  }
  return path;
}

function chartSet(chart, stop) {
  const labels = [...chart.querySelectorAll('.stats-chart-label')].map((l) => oneLine(textOf(l)));
  const values = [...chart.querySelectorAll('.stats-chart-value')];
  const stats = {};
  values.forEach((el, i) => {
    const key = STAT_LABEL_RE.find(([, re]) => re.test(labels[i] || ''))?.[0] ?? STAT_KEYS[i];
    if (!key || stats[key]) return;
    const v = chartValue(el);
    if (v.raw) stats[key] = v;
  });
  const outer = chart.closest('.stats-chart-outer') || chart;
  const notes = [...outer.querySelectorAll('.stats-chart-note')].map((n) => oneLine(textOf(n))).filter(Boolean);
  return { path: tabPath(chart, stop), stats, notes };
}

/**
 * Chỉ số từ infobox chính.
 * Trả về { sets: [{path: string[], stats: {key: {raw, kind, hasNote}}, notes: string[]}], partial: boolean }.
 * - Có biểu đồ: mỗi biểu đồ là 1 bộ (nhiều bộ khi wiki chia tab theo ACT/phiên bản).
 * - Không có biểu đồ: đọc các ô chỉ số dạng chữ (vd Ozon Baby chỉ có Range) → partial.
 * - Không có gì: sets rỗng.
 */
function findStats(doc) {
  const main = doc.querySelector('aside.portable-infobox');
  if (!main) return { sets: [], partial: false };
  const box = main.querySelector('[data-source="stats"]');
  const charts = box ? [...box.querySelectorAll('.stats-chart')] : [];
  const sets = charts.map((c) => chartSet(c, box)).filter((s) => Object.keys(s.stats).length);
  if (sets.length) return { sets, partial: false };

  const stats = {};
  for (const key of STAT_KEYS) {
    const cell = [...main.querySelectorAll(`td[data-source="${STAT_ROWS[key]}"], [data-source="${STAT_ROWS[key]}"] .pi-data-value`)]
      .find((c) => c.closest('aside.portable-infobox') === main);
    const t = cell ? oneLine(textOf(cell)) : '';
    if (t) stats[key] = classifyStat(t);
  }
  return Object.keys(stats).length ? { sets: [{ path: [], stats, notes: [] }], partial: true } : { sets: [], partial: false };
}

export function parseStandPage(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const root = doc.querySelector('.mw-parser-output') || doc.body;
  const abilities = findAbilities(root);
  return {
    name: cleanText(textOf(doc.querySelector('aside.portable-infobox .pi-title'))),
    image: findImage(doc),
    user: infoboxValue(doc, 'user'),
    abilities: abilities.length ? abilities : findIntro(root),
    abilitiesFromIntro: abilities.length === 0,
    stats: findStats(doc),
  };
}
