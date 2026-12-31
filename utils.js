const $ = id => document.getElementById(id);
function el(tag, cls, text) {
  const n = document.createElement(tag);
  n.className = cls;
  if (text) n.textContent = text;
  return n;
}
function iconUrl(name) {
  return `node_modules/lucide-static/icons/${name}.svg`;
}
function icon(name) {
  const i = el('img', 'glyph');
  i.alt = '';
  i.src = iconUrl(name);
  return i;
}
function readJSON(key, fallback, valid = () => true) {
  try {
    const raw = localStorage.getItem(key);
    if (raw == null) return fallback;
    const value = JSON.parse(raw);
    return valid(value) ? value : fallback;
  } catch {
    return fallback;
  }
}
function storageFailed() {
  try { window.showDeskToast?.('保存失败：本地存储空间不足'); } catch {}
}
function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    storageFailed();
    return false;
  }
}
function writeValue(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    storageFailed();
    return false;
  }
}
function cloneData(value) {
  return JSON.parse(JSON.stringify(value));
}
function currentSkin() {
  const mode = localStorage.getItem('desk-mode');
  return mode === 'code' ? 'code' : mode === 'wecom' ? 'wecom' : mode === 'ding' ? 'ding' : 'chat';
}
function skinnedKey(name) {
  return `desk-${currentSkin()}-${name}`;
}
function adoptLegacy(key, legacy) {
  if (!legacy) return;
  try {
    if (localStorage.getItem(key) == null) {
      const old = localStorage.getItem(legacy);
      if (old != null) localStorage.setItem(key, old);
    }
  } catch {}
}
function readSkinnedJSON(name, fallback, valid = () => true, legacy) {
  const key = skinnedKey(name);
  adoptLegacy(key, legacy);
  return readJSON(key, fallback, valid);
}
function writeSkinnedJSON(name, value) {
  return writeJSON(skinnedKey(name), value);
}
function readSkinnedValue(name, fallback, legacy) {
  const key = skinnedKey(name);
  adoptLegacy(key, legacy);
  try {
    const value = localStorage.getItem(key);
    return value == null ? fallback : value;
  } catch {
    return fallback;
  }
}
function writeSkinnedValue(name, value) {
  return writeValue(skinnedKey(name), value);
}
function localDateKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function earlierTime(i) {
  const m = 11 * 60 + 34 + i * 2;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}
function displayTime(entry) {
  const time = entry.time || '';
  if (entry.date && entry.date !== localDateKey()) return `${entry.date.slice(5).replace('-', '/')}${time ? ' ' + time : ''}`;
  return time;
}
function chatDayLabel(day) {
  const today = localDateKey();
  if (!day || day === today) return '今天';
  const [y, m, d] = day.split('-').map(Number);
  if (!y || !m || !d) return day;
  const now = new Date(); now.setHours(0, 0, 0, 0);
  const diff = Math.round((now - new Date(y, m - 1, d)) / 86400000);
  if (diff === 1) return '昨天';
  return `${y === now.getFullYear() ? '' : y + '年'}${m}月${d}日`;
}
function listTime(entry) {
  if (!entry) return '';
  if (entry.date && entry.date !== localDateKey()) return chatDayLabel(entry.date);
  return entry.time || '';
}
function messageSummary(msg) {
  if (!msg) return '';
  const quote = msg.reply?.text ? '[引用] ' : '';
  if (msg.url) return quote + '[内容分享] ' + (msg.text || '');
  if (msg.image) return quote + '[图片]' + (msg.text ? ' ' + msg.text : '');
  return quote + (msg.text || '');
}
async function compressChatImage(file, max = 960) {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale)), h = Math.max(1, Math.round(img.height * scale));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  c.getContext('2d').drawImage(img, 0, 0, w, h); img.close();
  return c.toDataURL('image/webp', .82);
}
function chatTimeline(chatIndex) {
  const today = localDateKey();
  const earlier = (discussions[chatIndex] || []).map(([who, text, ack], i) => ({ who, text, ack, time: earlierTime(i), discussionIndex: i }));
  const stored = records[chatIndex].map((msg, i) => ({ ...msg, recordIndex: i }));
  return [...earlier, ...stored]
    .map((entry, order) => ({ entry, order, key: `${entry.date || today}T${entry.time || '00:00'}` }))
    .sort((a, b) => a.key.localeCompare(b.key) || a.order - b.order)
    .map((item) => item.entry);
}
