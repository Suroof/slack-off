const { app, BrowserWindow, Menu, session, ipcMain, shell, dialog } = require('electron');

let desk;
let launching=false;
async function openFeishu(){
  if(launching)return;launching=true;
  try{if(!app.getApplicationNameForProtocol('lark://'))throw Error();await shell.openExternal('lark://',{activate:true});desk.webContents.send('close-preview');desk.minimize();}
  catch{await dialog.showMessageBox(desk,{type:'warning',message:'无法打开飞书客户端，请确认已安装飞书。'});}
  finally{launching=false;}
}
function shortcuts(contents){contents.on('before-input-event',(event,key)=>{if(key.type==='keyDown'&&key.key==='F8'&&!key.isAutoRepeat){event.preventDefault();openFeishu();}});}
function mediaPartition(value) {
  try {
    const url = new URL(value);
    if(url.protocol!=='https:')return;
    if(/^(www\.|v\.|m\.)?douyin\.com$/.test(url.hostname))return 'persist:video';
    if(/^(www\.)?xiaohongshu\.com$|^xhslink\.com$/.test(url.hostname))return 'persist:xhs';
  } catch { return false; }
}
app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  desk = new BrowserWindow({ width: 1410, height: 910, minWidth: 480, minHeight: 360, titleBarStyle: 'hidden', titleBarOverlay: { color: '#e8edf7', symbolColor: '#444c59', height: 30 }, webPreferences: { webviewTag: true, preload:require('node:path').join(__dirname,'desk-preload.js') } });
  shortcuts(desk.webContents);ipcMain.on('open-feishu',e=>{if(e.sender===desk.webContents&&e.senderFrame===desk.webContents.mainFrame)openFeishu();});
  desk.webContents.on('will-attach-webview', (event, prefs, params) => {
    if (!params.partition || mediaPartition(params.src)!==params.partition) return event.preventDefault();
    prefs.preload = require('node:path').join(__dirname,'video-wheel.js');
    Object.assign(prefs, { sandbox: true, nodeIntegration: false, contextIsolation: true, webSecurity: true, webviewTag: false });
  });
  desk.webContents.on('did-attach-webview', (_, guest) => {
    shortcuts(guest);
    const partition=guest.session===session.fromPartition('persist:xhs')?'persist:xhs':'persist:video';
    guest.setWindowOpenHandler(({url}) => {if(partition==='persist:xhs' && mediaPartition(url)===partition)guest.loadURL(url).catch(()=>{});return { action: 'deny' };});
    for(const name of ['will-navigate','will-redirect'])guest.on(name, (event, url, ...args) => { if(name==='will-redirect' && args[1]===false)return;if(mediaPartition(url)!==partition) event.preventDefault(); });
  });
  desk.webContents.on('will-navigate', event => event.preventDefault());
  desk.loadFile('index.html');
});
app.on('window-all-closed', async () => {
  try { await Promise.all(['persist:video','persist:xhs'].map(partition=>{const s=session.fromPartition(partition);s.flushStorageData();return s.cookies.flushStore();})); } finally { app.quit(); }
});
