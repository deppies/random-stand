// Gọi MediaWiki API của JoJo's Bizarre Encyclopedia (jojowiki.com) trực tiếp từ trình duyệt.
// origin=* bật CORS ẩn danh của MediaWiki.

export const WIKI_BASE = 'https://jojowiki.com';
const API = `${WIKI_BASE}/api.php`;
const TIMEOUT_MS = 15000;

// Danh mục nguồn → nhãn tác phẩm hiển thị.
// Part 1–2 không có Stand nên không có danh mục.
const MAIN_CATEGORIES = {
  'Part 3 Stands': 'Part 3: Stardust Crusaders',
  'Part 4 Stands': 'Part 4: Diamond is Unbreakable',
  'Part 5 Stands': 'Part 5: Golden Wind',
  'Part 6 Stands': 'Part 6: Stone Ocean',
  'Part 7 Stands': 'Part 7: Steel Ball Run',
  'Part 8 Stands': 'Part 8: JoJolion',
  'Part 9 Stands': 'Part 9: The JOJOLands',
  'Thus Spoke Kishibe Rohan Stands': 'Thus Spoke Kishibe Rohan',
};
// Danh mục cha của các novel; danh mục con được lấy động lúc chạy.
const NOVEL_PARENT = 'Light Novel Stands';
const NOVEL_LABELS = {
  "JoJo's Bizarre Adventure (Novel) Stands": "JoJo's Bizarre Adventure (novel 1993)",
};

// Trang hợp lệ = có dùng Template:Stand Infobox.
const STAND_TEMPLATE = 'Template:Stand Infobox';

export class WikiError extends Error {
  constructor(message, code) { super(message); this.code = code; } // code: mã lỗi API MediaWiki (vd missingtitle), nếu có
}

async function call(params) {
  const url = `${API}?${new URLSearchParams({ format: 'json', formatversion: '2', origin: '*', ...params })}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  let res;
  try {
    res = await fetch(url, { signal: ctrl.signal });
  } catch (e) {
    throw new WikiError(e.name === 'AbortError' ? 'Hết thời gian chờ wiki phản hồi.' : 'Không kết nối được tới wiki.');
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) throw new WikiError(`Wiki trả về lỗi HTTP ${res.status}.`);
  let data;
  try { data = await res.json(); } catch { throw new WikiError('Wiki trả về dữ liệu không hợp lệ.'); }
  if (data.error) throw new WikiError(`Lỗi API wiki: ${data.error.info || data.error.code}`, data.error.code);
  return data;
}

// Lấy hết kết quả của 1 list query (tự xử lý phân trang "continue").
async function listAll(params, key) {
  let out = [];
  let cont = {};
  for (let guard = 0; guard < 20; guard++) {
    const data = await call({ action: 'query', ...params, ...cont });
    out = out.concat(data.query?.[key] ?? []);
    if (!data.continue) break;
    cont = data.continue;
  }
  return out;
}

const categoryMembers = (cat, type = 'page') =>
  listAll({ list: 'categorymembers', cmtitle: `Category:${cat}`, cmlimit: '500', cmtype: type, ...(type === 'page' ? { cmnamespace: '0' } : {}) }, 'categorymembers');

// Trang dịch kiểu "Aerosmith/pl" bị loại.
const isTranslation = (t) => /\/[a-z]{2}(-[a-z]+)?$/.test(t);

/**
 * Trả về Map<title, string[] works> chứa các Stand hợp lệ.
 */
export async function fetchStandList() {
  const novelSubcats = (await categoryMembers(NOVEL_PARENT, 'subcat')).map((c) => c.title.replace(/^Category:/, ''));
  const sources = { ...MAIN_CATEGORIES };
  sources[NOVEL_PARENT] = 'Light novel';
  for (const c of novelSubcats) sources[c] = NOVEL_LABELS[c] ?? `${c.replace(/ Stands$/, '')} (novel)`;

  const [embedded, ...members] = await Promise.all([
    listAll({ list: 'embeddedin', eititle: STAND_TEMPLATE, eilimit: '500', einamespace: '0' }, 'embeddedin'),
    ...Object.keys(sources).map((c) => categoryMembers(c)),
  ]);
  const hasInfobox = new Set(embedded.map((p) => p.title));

  const stands = new Map();
  Object.values(sources).forEach((label, i) => {
    for (const { title } of members[i]) {
      if (!hasInfobox.has(title) || isTranslation(title)) continue;
      if (!stands.has(title)) stands.set(title, []);
      const works = stands.get(title);
      if (!works.includes(label)) works.push(label);
    }
  });
  // Nếu Stand đã có nhãn novel cụ thể thì bỏ nhãn chung "Light novel".
  for (const works of stands.values()) {
    if (works.length > 1 && works.includes('Light novel')) works.splice(works.indexOf('Light novel'), 1);
  }
  if (stands.size === 0) throw new WikiError('Không lấy được danh sách Stand nào từ wiki.');
  return stands;
}

/** Lấy HTML đã render của 1 trang. */
export async function fetchPage(title) {
  const data = await call({
    action: 'parse', page: title, prop: 'text', redirects: '1',
    disableeditsection: '1', disablelimitreport: '1',
  });
  return { title: data.parse.title, html: data.parse.text };
}

export const wikiUrl = (title) => `${WIKI_BASE}/${encodeURIComponent(title.replace(/ /g, '_')).replace(/%2F/g, '/')}`;
