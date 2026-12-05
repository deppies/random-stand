import { fetchStandList, fetchPage, wikiUrl } from './api.js';
import { parseStandPage } from './parse.js';
import { translateAbilities } from './abilities-vi.js';
import { clearToday, dayKey, formatDay, msUntilNextDay, readToday, saveToday, storageAvailable } from './daily.js';

const $ = (id) => document.getElementById(id);
const views = { loading: $('loading'), error: $('error'), result: $('result') };
const MAX_ABILITY_BLOCKS = 12;

let standList = null; // cache trong phiên (chỉ bộ nhớ, không lưu thiết bị)

function show(name) {
  for (const [k, el] of Object.entries(views)) el.hidden = k !== name;
}

function pickRandom(map) {
  const titles = [...map.keys()];
  return titles[Math.floor(Math.random() * titles.length)];
}

function setText(el, value, fallback = 'Không rõ') {
  el.textContent = value || fallback;
  el.classList.toggle('missing', !value);
}

function renderImage(src, alt) {
  const box = $('stand-image');
  box.replaceChildren();
  const placeholder = () => {
    const p = document.createElement('div');
    p.className = 'no-image';
    p.textContent = 'Không có hình';
    box.replaceChildren(p);
  };
  if (!src) return placeholder();
  const img = new Image();
  img.alt = alt;
  img.referrerPolicy = 'no-referrer';
  img.decoding = 'async';
  img.onerror = placeholder;
  img.src = src;
  box.append(img);
}

async function renderAbilities(title, blocks, fromIntro, stale) {
  const box = $('stand-abilities');
  box.replaceChildren();
  if (!blocks.length) {
    const p = document.createElement('p');
    p.className = 'missing';
    p.textContent = 'Wiki chưa có mô tả kỹ năng cho Stand này.';
    box.append(p);
    return;
  }
  box.append(el('p', 'note', 'Đang tải bản dịch kỹ năng…'));
  let translated;
  try {
    translated = await translateAbilities(title, blocks.slice(0, MAX_ABILITY_BLOCKS));
  } catch {
    if (!stale()) {
      const link = el('a', null, 'Đọc bài gốc trên wiki');
      link.href = wikiUrl(title);
      link.target = '_blank';
      link.rel = 'noopener';
      const warning = el('p', 'missing', 'Chưa tải được bản dịch tiếng Việt cho mô tả này. ');
      warning.append(link);
      box.replaceChildren(warning);
    }
    return;
  }
  if (stale()) return;
  box.replaceChildren();
  if (fromIntro) {
    const note = document.createElement('p');
    note.className = 'note';
    note.textContent = '(Wiki không có mục Abilities, hiển thị đoạn giới thiệu.)';
    box.append(note);
  }
  let list = null;
  for (const b of translated) {
    if (b.type === 'li') {
      if (!list) { list = document.createElement('ul'); box.append(list); }
      const li = document.createElement('li');
      li.textContent = b.text;
      list.append(li);
      continue;
    }
    list = null;
    const el = document.createElement(b.type === 'h' ? 'h4' : 'p');
    el.textContent = b.text;
    box.append(el);
  }
  if (blocks.length > MAX_ABILITY_BLOCKS) {
    const more = document.createElement('p');
    more.className = 'note';
    more.textContent = '… Xem đầy đủ trên wiki.';
    box.append(more);
  }
}

// ---------- Khối chỉ số ----------

const STAT_NAMES = {
  power: ['Power'], speed: ['Speed'], range: ['Range'],
  durability: ['Durability', 'wiki: Stamina'], precision: ['Precision'], potential: ['Potential'],
};
// Theo chú giải của wiki: A Very Good … E Very Poor.
const GRADE_MEANING = { A: 'Rất tốt', B: 'Tốt', C: 'Trung bình', D: 'Kém', E: 'Rất kém' };
const KIND_MEANING = {
  infinite: 'Vô hạn', null: 'Không có', unknown: 'Không xác định',
  note: 'Xem ghi chú', complete: 'Hoàn chỉnh', text: '',
};

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

// Chữ hiển thị cho giá trị: giữ nguyên ký hiệu wiki, thêm tên cho ký hiệu khó hiểu.
function statShown(v) {
  if (v.kind === 'null') return v.raw.includes('∅') ? v.raw.replace('∅', '∅ Null') : v.raw;
  if (v.kind === 'complete') return v.raw.includes('◎') ? v.raw.replace('◎', '◎ Complete') : v.raw;
  return v.raw;
}

function statMeaning(v) {
  const base = v.kind === 'grade' ? GRADE_MEANING[v.raw.replace(/[※+-]/g, '').trim()] : KIND_MEANING[v.kind];
  return v.hasNote && v.kind !== 'note' ? [base, 'xem ghi chú'].filter(Boolean).join(' · ') : base;
}

function statTable(set) {
  const table = el('table', 'stats-table');
  const body = document.createElement('tbody');
  for (const [key, [name, alias]] of Object.entries(STAT_NAMES)) {
    const tr = document.createElement('tr');
    const th = el('th', null, name);
    th.scope = 'row';
    if (alias) th.append(' ', el('span', 'note', `(${alias})`));
    const td = document.createElement('td');
    const v = set.stats[key];
    if (v) {
      td.className = `stat stat-${v.kind}`;
      td.append(el('span', 'stat-value', statShown(v)));
      const m = statMeaning(v);
      if (m) td.append(' ', el('span', 'stat-meaning', `(${m})`));
    } else {
      td.className = 'stat stat-missing';
      td.append(el('span', 'missing', '— Wiki không ghi'));
    }
    tr.append(th, td);
    body.append(tr);
  }
  table.append(body);
  const wrap = el('div', 'stats-set');
  wrap.append(table);
  if (set.notes.length) {
    const ul = el('ul', 'stats-notes');
    for (const n of set.notes) ul.append(el('li', null, n));
    wrap.append(ul);
  }
  return wrap;
}

// Gom các bộ theo nhãn tab thành cây (tab lồng nhau như wiki, vd Echoes → ACT3 → Part 4 / Part 5).
function buildTree(sets) {
  const root = { children: [] };
  for (const s of sets) {
    let node = root;
    s.path.forEach((label) => {
      let child = node.children.find((c) => c.label === label);
      if (!child) { child = { label, children: [] }; node.children.push(child); }
      node = child;
    });
    if (node.set) node.children.push({ label: `Bộ ${node.children.length + 1}`, children: [], set: s });
    else node.set = s;
  }
  return root;
}

let tabGroupSeq = 0;

function renderNode(node) {
  if (!node.children.length) return node.set ? statTable(node.set) : el('div');
  if (node.children.length === 1 && !node.set) return renderNode(node.children[0]);
  const wrap = el('div', 'stats-tabs');
  const bar = el('div', 'stats-tabbar');
  bar.setAttribute('role', 'tablist');
  const panel = el('div', 'stats-panel');
  panel.setAttribute('role', 'tabpanel');
  panel.id = `stats-panel-${++tabGroupSeq}`;
  const buttons = node.children.map((child, i) => {
    const b = el('button', 'stats-tab', child.label);
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-controls', panel.id);
    b.addEventListener('click', () => select(i));
    return b;
  });
  function select(i) {
    buttons.forEach((b, j) => b.setAttribute('aria-selected', String(i === j)));
    panel.replaceChildren(renderNode(node.children[i]));
  }
  bar.append(...buttons);
  wrap.append(bar, panel);
  select(0); // mặc định bộ đầu tiên
  return wrap;
}

function renderStats(stats) {
  const box = $('stand-stats');
  box.replaceChildren();
  if (!stats?.sets.length) {
    box.append(el('p', 'missing', 'Wiki chưa có chỉ số cho Stand này.'));
    return;
  }
  if (stats.partial) box.append(el('p', 'note', '(Wiki chỉ ghi một phần chỉ số dạng chữ, không có bảng chỉ số đầy đủ.)'));
  box.append(renderNode(buildTree(stats.sets)));
}

// Tên infobox có thể trùng giữa nhiều Stand (vd "Killer Queen" và "Killer Queen (JoJolion)").
// Trả về phần cần hiện thêm để phân biệt: { version } | { page } | null.
const normName = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
function variantOf(title, name) {
  if (!name || normName(name) === normName(title)) return null;
  const m = title.match(/^(.*?)\s*\(([^)]+)\)$/);
  if (m && normName(m[1]) === normName(name)) {
    // "(Stand)" chỉ để wiki phân biệt với nhân vật cùng tên, không có Stand trùng → không hiện.
    return /^stand$/i.test(m[2].trim()) ? null : { version: m[2].trim() };
  }
  return { page: title };
}

function renderVariant(title, name) {
  const box = $('stand-variant');
  const v = variantOf(title, name);
  box.hidden = !v;
  if (!v) return box.replaceChildren();
  if (v.version) box.replaceChildren('Phiên bản ', el('b', null, v.version), ` · trang wiki “${title}”`);
  else box.replaceChildren('Trang wiki: ', el('b', null, title));
}

function render(title, works, data, stale) {
  const name = data.name || title;
  const v = variantOf(title, name);
  document.title = `${name}${v?.version ? ` (${v.version})` : ''} — Stand Gacha`;
  setText($('stand-name'), name);
  renderVariant(title, name);
  renderImage(data.image, name);
  setText($('stand-user'), data.user);
  setText($('stand-works'), works.join(', '));
  renderStats(data.stats);
  renderAbilities(title, data.abilities, data.abilitiesFromIntro, stale);
  const link = $('stand-link');
  link.href = wikiUrl(title);
  link.textContent = `${title} — jojowiki.com`;
}

// URL hiện tại bỏ tham số ?stand= (giữ các tham số khác như ?noimage=1).
function urlWithoutStand() {
  const url = new URL(location.href);
  url.searchParams.delete('stand');
  return url;
}

// Bỏ tham số ?stand= khỏi URL (không tải lại trang) để lần thử lại tiếp theo về lượt hôm nay.
function dropForcedStand() {
  if (!new URL(location.href).searchParams.has('stand')) return;
  history.replaceState(null, '', urlWithoutStand());
}

// ---------- Khối "Stand hôm nay" + đếm ngược ----------

// Trạng thái khối thông báo: null (đang tải/lỗi), { mode: 'preview' }, { mode: 'daily', date }
// hoặc { mode: 'unlimited' } (không lưu được → không giới hạn theo ngày).
let banner = null;

function formatDuration(ms) {
  const s = Math.ceil(ms / 1000);
  const p = (n) => String(n).padStart(2, '0');
  return `${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
}

function setBanner(state) {
  banner = state;
  const box = $('daily');
  box.hidden = !state;
  if (!state) return;
  const preview = state.mode === 'preview';
  box.classList.toggle('preview', preview);
  $('daily-preview').hidden = !preview;
  $('daily-back').hidden = !preview;
  $('storage-warn').hidden = state.mode !== 'unlimited';
  $('back-today').href = urlWithoutStand().href;
  $('daily-msg').textContent = preview
    ? 'Đây KHÔNG phải Stand hôm nay của bạn. Xem thử không được lưu và không tính lượt.'
    : state.mode === 'unlimited' ? '' : 'Đây là Stand hôm nay của bạn!';
  $('daily-msg').hidden = state.mode === 'unlimited';
  tick();
}

// Chạy mỗi giây: cập nhật đếm ngược; ngày máy đổi (qua 00:00 hoặc chỉnh giờ) → báo có lượt mới.
function tick() {
  const daily = banner?.mode === 'daily';
  const rolled = daily && dayKey() !== banner.date;
  $('daily-countdown').hidden = !daily || rolled;
  $('daily-new').hidden = !rolled;
  if (!daily) return;
  if (rolled) {
    $('daily-msg').textContent = `Stand bên dưới là lượt của ngày ${formatDay(banner.date)}.`;
    return;
  }
  const ms = msUntilNextDay();
  const t = $('countdown');
  t.textContent = formatDuration(ms);
  t.dateTime = `PT${Math.ceil(ms / 1000)}S`;
}

setInterval(tick, 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });

// ---------- Thông báo lỗi ----------

function showError(err) {
  const offline = navigator.onLine === false;
  const notInList = err?.notInList === true;
  $('error-title').textContent = offline ? 'Bạn đang offline'
    : notInList ? 'Không tìm thấy Stand này' : 'Không tải được dữ liệu Stand';
  $('error-text').textContent = offline
    ? 'Thiết bị đang mất kết nối mạng nên không tải được dữ liệu từ wiki.'
    : err?.message || 'Đã có lỗi không xác định.';
  $('error-hint').textContent = offline
    ? 'Bật lại Wi-Fi/4G rồi bấm Thử lại. Lượt hôm nay của bạn không bị mất.'
    : notInList ? '' : 'Có thể mạng chậm hoặc wiki đang bận. Lượt hôm nay của bạn không bị mất — bấm Thử lại.';
  $('error-hint').hidden = !$('error-hint').textContent;
  show('error');
}

// ---------- Tải Stand ----------

let loadSeq = 0; // chỉ lượt tải mới nhất được phép cập nhật giao diện
const MISSING_PAGE = new Set(['missingtitle', 'invalidtitle']); // mã lỗi MediaWiki: trang không tồn tại / tên không hợp lệ

async function getStandList(stale) {
  $('loading-text').textContent = 'Đang tải danh sách Stand từ wiki…';
  if (!standList) standList = await fetchStandList();
  return !stale();
}

async function load() {
  const seq = ++loadSeq;
  const stale = () => seq !== loadSeq;
  setBanner(null);
  show('loading');
  try {
    // Tham số kiểm thử: ?stand=Tên_trang (xem thử 1 Stand), ?noimage=1 (giả lập Stand không có hình).
    const params = new URLSearchParams(location.search);
    const forced = params.get('stand');
    // mode: 'preview' (?stand=, không lưu), 'saved' (Stand đã lưu hôm nay), 'new' (lượt random mới).
    let mode, title, works, savedDate;
    if (forced) {
      if (!(await getStandList(stale))) return;
      if (!standList.has(forced)) {
        dropForcedStand();
        throw Object.assign(new Error(`"${forced}" không có trong danh sách Stand. Bấm Thử lại để về Stand hôm nay của bạn.`), { notInList: true });
      }
      mode = 'preview';
      title = forced;
      works = standList.get(forced);
      $('loading-text').textContent = `Đang tải Stand xem thử: ${forced}…`;
    } else {
      const saved = readToday();
      if (saved) {
        // Vào lại trong ngày: không tải lại danh sách, tải đúng Stand đã lưu.
        mode = 'saved';
        ({ title, works, date: savedDate } = saved);
        $('loading-text').textContent = 'Đang tải Stand hôm nay của bạn…';
      } else {
        if (!(await getStandList(stale))) return;
        mode = 'new';
        title = pickRandom(standList);
        works = standList.get(title);
        $('loading-text').textContent = `Đang tải Stand (${standList.size} Stand trong danh sách)…`;
      }
    }

    let page;
    try {
      page = await fetchPage(title);
    } catch (err) {
      // Bản ghi hôm nay trỏ tới trang wiki không tồn tại (bị đổi tên/xóa, sửa tay) → coi như dữ liệu hỏng, random lại.
      // Lỗi mạng/timeout/HTTP không vào nhánh này: Thử lại vẫn ra đúng Stand đã lưu.
      if (mode === 'saved' && !stale() && MISSING_PAGE.has(err?.code)) {
        console.warn('[Stand Gacha] Stand đã lưu không còn trên wiki, random lại:', title);
        clearToday();
        if (!readToday()) return load(); // xóa không được thì báo lỗi, tránh lặp vô hạn
      }
      throw err;
    }
    if (stale()) return;
    const data = parseStandPage(page.html);
    if (params.has('noimage')) data.image = '';

    let state;
    if (mode === 'preview') {
      state = { mode: 'preview' };
    } else if (mode === 'saved') {
      state = { mode: 'daily', date: savedDate };
    } else {
      // Tab khác đã lưu Stand hôm nay trong lúc tab này đang tải → dùng Stand đó, không ghi đè.
      const other = readToday();
      if (other && other.title !== title) return load();
      // Chỉ tính lượt khi Stand đã tải xong và sắp hiện.
      const rec = other || saveToday(title, works);
      state = rec ? { mode: 'daily', date: rec.date } : { mode: 'unlimited' };
    }

    render(page.title, works, data, stale);
    if (mode === 'preview') document.title = `[Xem thử] ${document.title}`;
    show('result');
    setBanner(state);
  } catch (err) {
    if (stale()) return;
    console.warn('[Stand Gacha]', err);
    showError(err);
  }
}

if (!storageAvailable()) console.info('[Stand Gacha] Không lưu được dữ liệu trên trình duyệt này → không giới hạn theo ngày.');

$('retry').addEventListener('click', load);
$('new-turn').addEventListener('click', load);
load();
