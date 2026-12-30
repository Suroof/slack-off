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
function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
function writeValue(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}
function cloneData(value) {
  return JSON.parse(JSON.stringify(value));
}
function currentSkin() {
  const mode = localStorage.getItem('desk-mode');
  return mode === 'code' ? 'code' : mode === 'wecom' ? 'wecom' : 'chat';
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
function chatTimeline(chatIndex) {
  const today = localDateKey();
  const earlier = (discussions[chatIndex] || []).map(([who, text, ack], i) => ({ who, text, ack, time: earlierTime(i), discussionIndex: i }));
  const stored = records[chatIndex].map((msg, i) => ({ ...msg, recordIndex: i }));
  return [...earlier, ...stored]
    .map((entry, order) => ({ entry, order, key: `${entry.date || today}T${entry.time || '00:00'}` }))
    .sort((a, b) => a.key.localeCompare(b.key) || a.order - b.order)
    .map((item) => item.entry);
}
