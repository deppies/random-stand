import { fetchStandList, fetchPage, wikiUrl } from './api.js';
import { parseStandPage } from './parse.js';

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

function renderAbilities(blocks, fromIntro) {
  const box = $('stand-abilities');
  box.replaceChildren();
  if (!blocks.length) {
    const p = document.createElement('p');
    p.className = 'missing';
    p.textContent = 'Wiki chưa có mô tả kỹ năng cho Stand này.';
    box.append(p);
    return;
  }
  if (fromIntro) {
    const note = document.createElement('p');
    note.className = 'note';
    note.textContent = '(Wiki không có mục Abilities, hiển thị đoạn giới thiệu.)';
    box.append(note);
  }
  let list = null;
  for (const b of blocks.slice(0, MAX_ABILITY_BLOCKS)) {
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

function render(title, works, data) {
  const name = data.name || title;
  document.title = `${name} — Stand Gacha`;
  setText($('stand-name'), name);
  renderImage(data.image, name);
  setText($('stand-user'), data.user);
  setText($('stand-works'), works.join(', '));
  renderStats(data.stats);
  renderAbilities(data.abilities, data.abilitiesFromIntro);
  const link = $('stand-link');
  link.href = wikiUrl(title);
  link.textContent = `${title} trên JoJo's Bizarre Encyclopedia`;
}

// Bỏ tham số ?stand= khỏi URL (không tải lại trang) để lần thử lại tiếp theo chọn ngẫu nhiên.
function dropForcedStand() {
  const url = new URL(location.href);
  if (!url.searchParams.has('stand')) return;
  url.searchParams.delete('stand');
  history.replaceState(null, '', url);
}

let loadSeq = 0; // chỉ lượt tải mới nhất được phép cập nhật giao diện

async function load() {
  const seq = ++loadSeq;
  const stale = () => seq !== loadSeq;
  show('loading');
  $('loading-text').textContent = 'Đang tải danh sách Stand từ wiki…';
  try {
    if (!standList) standList = await fetchStandList();
    if (stale()) return;
    // Tham số kiểm thử: ?stand=Tên_trang (ép 1 Stand), ?noimage=1 (giả lập Stand không có hình).
    const params = new URLSearchParams(location.search);
    const forced = params.get('stand');
    if (forced && !standList.has(forced)) {
      dropForcedStand();
      throw new Error(`"${forced}" không có trong danh sách Stand. Bấm Thử lại để chọn ngẫu nhiên.`);
    }
    const title = forced || pickRandom(standList);
    $('loading-text').textContent = `Đang tải Stand (${standList.size} Stand trong danh sách)…`;
    const page = await fetchPage(title);
    if (stale()) return;
    const works = standList.get(page.title) || standList.get(title) || [];
    const data = parseStandPage(page.html);
    if (params.has('noimage')) data.image = '';
    render(page.title, works, data);
    show('result');
  } catch (err) {
    if (stale()) return;
    dropForcedStand();
    console.warn('[Stand Gacha]', err);
    $('error-text').textContent = err?.message || 'Đã có lỗi không xác định.';
    show('error');
  }
}

$('retry').addEventListener('click', load);
load();
