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
