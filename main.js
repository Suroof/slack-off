const { app, BrowserWindow, Menu, Tray, nativeImage, session, globalShortcut, ipcMain, shell, screen } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

app.setPath('userData', path.join(app.getPath('appData'), 'desk-messages'));

const settingsPath = () => path.join(app.getPath('userData'), 'settings.json');
const windowStatePath = () => path.join(app.getPath('userData'), 'window-state.json');
const defaultSettings = { bossKey: 'CommandOrControl+Shift+H', panicTemplate: 'excel', autoHide: true };
let settings = { ...defaultSettings };
let bossKeyOk = false, bossKeyError = '', bossKeyPaused = false, registeredKey = null;
let desk, tray, currentSkin = 'chat', panicActive = false, launching = false;
let windowBounds = null, dialogGuard = false, dialogGuardTimer = null, boundsTimer = null;

function loadWindowBounds() {
  try {
    const raw = JSON.parse(fs.readFileSync(windowStatePath(), 'utf8'));
    if (raw && [raw.x, raw.y, raw.width, raw.height].every(Number.isFinite) && raw.width >= 480 && raw.height >= 360) windowBounds = raw;
  } catch {}
}
function saveWindowBounds() {
  if (!desk || desk.isDestroyed() || desk.isMinimized() || desk.isFullScreen()) return;
  try {
    fs.mkdirSync(app.getPath('userData'), { recursive: true });
    fs.writeFileSync(windowStatePath(), JSON.stringify(desk.getBounds()));
  } catch {}
}
function scheduleBoundsSave() {
  clearTimeout(boundsTimer);
  boundsTimer = setTimeout(saveWindowBounds, 400);
}

function loadSettings() {
  try {
    const raw = JSON.parse(fs.readFileSync(settingsPath(), 'utf8'));
    if (typeof raw.bossKey === 'string' && validAccelerator(raw.bossKey)) settings.bossKey = raw.bossKey;
    if (['excel', 'word', 'terminal'].includes(raw.panicTemplate)) settings.panicTemplate = raw.panicTemplate;
    if (typeof raw.autoHide === 'boolean') settings.autoHide = raw.autoHide;
  } catch {}
}
function writeSettings() {
  try {
    fs.mkdirSync(app.getPath('userData'), { recursive: true });
    fs.writeFileSync(settingsPath(), JSON.stringify(settings));
  } catch {}
}
function validAccelerator(value) {
  if (typeof value !== 'string' || value.length > 64) return false;
  return /^(?:(?:CommandOrControl|Command|Control|Alt|Shift|Super)\+)*(?:[A-Z0-9]|F(?:[1-79]|1[0-2])|Space)$/.test(value);
}
function publicSettings() {
  return { ...settings, bossKeyOk, bossKeyError };
}
function validSender(e) {
  return Boolean(desk && !desk.isDestroyed() && e.sender === desk.webContents && e.senderFrame === desk.webContents.mainFrame);
}
function triggerBoss() {
  if (!desk || desk.isDestroyed()) return;
  if (desk.isMinimized()) desk.restore();
  desk.show();
  desk.focus();
  desk.webContents.send('boss-key');
}
function triggerTogglePanic() {
  if (!desk || desk.isDestroyed()) return;
  if (desk.isMinimized()) desk.restore();
  desk.show();
  desk.focus();
  desk.webContents.send('toggle-panic');
}
function applyBossKey(accel) {
  if (registeredKey) { try { globalShortcut.unregister(registeredKey); } catch {} registeredKey = null; }
  if (bossKeyPaused) return { ok: true };
  try {
    const ok = globalShortcut.register(accel, triggerBoss);
    if (!ok) { bossKeyOk = false; bossKeyError = '快捷键已被其他程序占用'; return { ok: false, error: bossKeyError }; }
    registeredKey = accel; bossKeyOk = true; bossKeyError = '';
    return { ok: true };
  } catch {
    bossKeyOk = false; bossKeyError = '快捷键格式无效';
    return { ok: false, error: bossKeyError };
  }
}
const skinAssets = {
  chat: { icon: 'chat.png', title: '消息 · 工作空间' },
  code: { icon: 'code.png', title: 'Codex' },
  wecom: { icon: 'wecom.png', title: '企业微信' },
  excel: { icon: 'excel.png', title: 'Q3 预算执行表.xlsx - Excel' },
  word: { icon: 'word.png', title: '产品设计规范 v2.3 - Word' },
  terminal: { icon: 'terminal.png', title: 'Windows PowerShell' }
};
function skinIcon(skin, size) {
  const img = nativeImage.createFromPath(path.join(__dirname, 'assets', 'taskbar', skinAssets[skin]?.icon || 'chat.png'));
  if (img.isEmpty()) return null;
  return size ? img.resize({ width: size, height: size, quality: 'best' }) : img;
}
function updateTray(skin) {
  if (!tray) return;
  try {
    const img = skinIcon(skin, 32);
    if (img) tray.setImage(img);
    tray.setToolTip(skinAssets[skin]?.title || '消息');
  } catch {}
}
function applyChromeIcon(key) {
  if (!skinAssets[key]) return;
  try {
    const img = skinIcon(key, process.platform === 'darwin' ? 512 : 256);
    if (img && desk && !desk.isDestroyed()) desk.setIcon(img);
    if (process.platform === 'darwin' && app.dock && img) app.dock.setIcon(img);
  } catch {}
  updateTray(key);
}
function applyWindowSkin(skin) {
  if (!skinAssets[skin]) return;
  currentSkin = skin;
  if (!panicActive) applyChromeIcon(skin);
}
function createTray() {
  try {
    const img = skinIcon(currentSkin, 32);
    if (!img) return;
    tray = new Tray(img);
    tray.setToolTip(skinAssets[currentSkin]?.title || '消息');
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: '显示主窗口', click: () => { if (desk) { if (desk.isMinimized()) desk.restore(); desk.show(); desk.focus(); } } },
      { label: '切换应急遮罩', click: triggerTogglePanic },
      { type: 'separator' },
      { label: '退出', click: () => app.quit() }
    ]));
    tray.on('click', () => { if (desk) { if (desk.isMinimized()) desk.restore(); desk.show(); desk.focus(); } });
  } catch { tray = null; }
}

async function openFeishu(silent) {
  if (launching) return;
  launching = true;
  let available = false, minimized = false;
  try { available = Boolean(app.getApplicationNameForProtocol('lark://')); } catch {}
  if (desk && !desk.isDestroyed()) desk.webContents.send('show-panic');
  try {
    if (!available) throw Error();
    desk.webContents.send('close-preview');
    desk.minimize(); minimized = true;
    await shell.openExternal('lark://', { activate: true });
  } catch {
    try { if (minimized) desk.restore(); } catch {}
    if (desk && !desk.isDestroyed()) { desk.show(); desk.focus(); desk.webContents.send('show-panic'); }
  } finally { launching = false; }
}
function shortcuts(contents) {
  contents.on('before-input-event', (event, key) => {
    if (key.type !== 'keyDown') return;
    if (key.key === 'F8' && !key.isAutoRepeat) { event.preventDefault(); openFeishu(true); return; }
    if (panicActive && key.key === 'Escape' && !key.isAutoRepeat && desk && contents !== desk.webContents) {
      event.preventDefault();
      desk.webContents.send('boss-key');
    }
  });
}
function mediaPartition(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return;
    const host = url.hostname;
    if (host === 'douyin.com' || host.endsWith('.douyin.com')) return 'persist:video';
    if (host === 'xiaohongshu.com' || host.endsWith('.xiaohongshu.com') || host === 'xhslink.com' || host.endsWith('.xhslink.com')) return 'persist:xhs';
  } catch { return false; }
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!desk || desk.isDestroyed()) return;
    if (desk.isMinimized()) desk.restore();
    desk.show();
    desk.focus();
  });
  app.whenReady().then(() => {
    loadSettings();
    loadWindowBounds();
    if (process.platform === 'darwin') Menu.setApplicationMenu(Menu.buildFromTemplate([{ label: app.name, submenu: [{ role: 'about' }, { type: 'separator' }, { role: 'hide' }, { role: 'hideOthers' }, { role: 'unhide' }, { type: 'separator' }, { role: 'quit' }] }, { label: '编辑', submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] }, { label: '窗口', submenu: [{ role: 'minimize' }, { role: 'zoom' }, { role: 'close' }] }]));
    else Menu.setApplicationMenu(null);
    const work = screen.getPrimaryDisplay().workAreaSize;
    const bounds = (() => {
      if (windowBounds && screen.getAllDisplays().some((d) => {
        const a = d.workArea, w = Math.min(windowBounds.x + windowBounds.width, a.x + a.width) - Math.max(windowBounds.x, a.x), h = Math.min(windowBounds.y + windowBounds.height, a.y + a.height) - Math.max(windowBounds.y, a.y);
        return w >= 120 && h >= 60;
      })) return { x: windowBounds.x, y: windowBounds.y, width: Math.max(480, windowBounds.width), height: Math.max(360, windowBounds.height) };
      return { width: Math.min(1410, Math.max(480, work.width - 24)), height: Math.min(910, Math.max(360, work.height - 24)), center: true };
    })();
    desk = new BrowserWindow({ ...bounds, minWidth: 480, minHeight: 360, titleBarStyle: 'hidden', titleBarOverlay: { color: '#e8edf7', symbolColor: '#444c59', height: 30 }, webPreferences: { webviewTag: true, preload: path.join(__dirname, 'desk-preload.js') } });
    shortcuts(desk.webContents);
    desk.on('blur', () => { if (dialogGuard) return; if (desk && !desk.isDestroyed()) desk.webContents.send('window-blur'); });
    desk.on('focus', () => { dialogGuard = false; clearTimeout(dialogGuardTimer); });
    desk.on('resize', scheduleBoundsSave);
    desk.on('move', scheduleBoundsSave);
    desk.on('close', saveWindowBounds);
    createTray();
    applyWindowSkin(currentSkin);
    applyBossKey(settings.bossKey);
    ipcMain.on('open-feishu', (e, silent) => { if (e.sender === desk.webContents && e.senderFrame === desk.webContents.mainFrame) openFeishu(silent === true); });
    ipcMain.on('file-dialog', (e, open) => { if (!validSender(e)) return; dialogGuard = open === true; clearTimeout(dialogGuardTimer); if (dialogGuard) dialogGuardTimer = setTimeout(() => { dialogGuard = false; }, 60000); });
    ipcMain.on('titlebar-theme', (e, color, symbolColor) => { if (!validSender(e)) return; if (!/^#[0-9a-f]{6}$/i.test(color || '') || !/^#[0-9a-f]{6}$/i.test(symbolColor || '')) return; try { desk.setTitleBarOverlay({ color, symbolColor, height: 30 }); } catch {} });
    ipcMain.on('reload-app', (e) => { if (validSender(e)) desk.webContents.reload(); });
    ipcMain.on('window-skin', (e, skin) => { if (validSender(e) && skinAssets[skin]) applyWindowSkin(skin); });
    ipcMain.on('panic-state', (e, on, template) => {
      if (!validSender(e)) return;
      if (on === true) {
        panicActive = true;
        applyChromeIcon(['excel', 'word', 'terminal'].includes(template) ? template : settings.panicTemplate);
      } else {
        panicActive = false;
        applyWindowSkin(currentSkin);
      }
    });
    ipcMain.on('boss-key-pause', (e, on) => {
      if (!validSender(e)) return;
      const paused = on === true;
      if (paused === bossKeyPaused) return;
      bossKeyPaused = paused;
      if (paused) { if (registeredKey) { try { globalShortcut.unregister(registeredKey); } catch {} registeredKey = null; } }
      else applyBossKey(settings.bossKey);
    });
    ipcMain.on('settings-get', (e) => { if (validSender(e)) e.returnValue = publicSettings(); else e.returnValue = { ...defaultSettings, bossKeyOk: false, bossKeyError: '' }; });
    ipcMain.on('settings-save', (e, patch) => {
      if (!validSender(e) || !patch || typeof patch !== 'object') { e.returnValue = { ok: false, error: '无效请求', settings: publicSettings() }; return; }
      const next = { ...settings };
      if ('panicTemplate' in patch) {
        if (!['excel', 'word', 'terminal'].includes(patch.panicTemplate)) { e.returnValue = { ok: false, error: '遮罩模板无效', settings: publicSettings() }; return; }
        next.panicTemplate = patch.panicTemplate;
      }
      if ('autoHide' in patch) {
        if (typeof patch.autoHide !== 'boolean') { e.returnValue = { ok: false, error: '自动隐藏设置无效', settings: publicSettings() }; return; }
        next.autoHide = patch.autoHide;
      }
      const keyChanged = 'bossKey' in patch;
      if (keyChanged) {
        if (!validAccelerator(patch.bossKey)) { e.returnValue = { ok: false, error: '快捷键格式无效', settings: publicSettings() }; return; }
        next.bossKey = patch.bossKey;
      }
      const previous = settings;
      settings = next;
      if (keyChanged) {
        const result = applyBossKey(next.bossKey);
        if (!result.ok) {
          settings = previous;
          applyBossKey(previous.bossKey);
          writeSettings();
          e.returnValue = { ok: false, error: result.error || '快捷键不可用', settings: publicSettings() };
          return;
        }
      }
      writeSettings();
      e.returnValue = { ok: true, settings: publicSettings() };
    });
    desk.webContents.on('will-attach-webview', (event, prefs, params) => {
      if (!params.partition || mediaPartition(params.src) !== params.partition) return event.preventDefault();
      prefs.preload = path.join(__dirname, 'video-wheel.js');
      Object.assign(prefs, { sandbox: true, nodeIntegration: false, contextIsolation: true, webSecurity: true, webviewTag: false });
    });
    desk.webContents.on('did-attach-webview', (_, guest) => {
      shortcuts(guest);
      const partition = guest.session === session.fromPartition('persist:xhs') ? 'persist:xhs' : 'persist:video';
      guest.setWindowOpenHandler(({ url }) => { if (partition === 'persist:xhs' && mediaPartition(url) === partition) guest.loadURL(url).catch(() => {}); return { action: 'deny' }; });
      for (const name of ['will-navigate', 'will-redirect']) guest.on(name, (event, url) => {
        if (url !== 'about:blank' && mediaPartition(url) !== partition) event.preventDefault();
      });
    });
    desk.webContents.on('will-navigate', (event) => event.preventDefault());
    desk.loadFile('index.html');
  });
  app.on('will-quit', () => {
    try { globalShortcut.unregisterAll(); } catch {}
    try { if (tray) { tray.destroy(); tray = null; } } catch {}
  });
  app.on('window-all-closed', async () => {
    try { await Promise.all(['persist:video', 'persist:xhs'].map((partition) => { const s = session.fromPartition(partition); s.flushStorageData(); return s.cookies.flushStore(); })); } finally { app.quit(); }
  });
}
