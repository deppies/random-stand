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

function render(title, works, data) {
  const name = data.name || title;
  document.title = `${name} — Stand Gacha`;
  setText($('stand-name'), name);
  renderImage(data.image, name);
  setText($('stand-user'), data.user);
  setText($('stand-works'), works.join(', '));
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
