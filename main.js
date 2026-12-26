const { app, BrowserWindow, Menu, session, ipcMain, shell, dialog, screen } = require('electron');

app.setPath('userData', require('node:path').join(app.getPath('appData'), 'desk-messages'));

let desk;
let launching=false;
async function openFeishu(silent){
  if(launching)return;launching=true;
  desk.webContents.send('close-preview');desk.minimize();
  try{if(!app.getApplicationNameForProtocol('lark://'))throw Error();await shell.openExternal('lark://',{activate:true});}
  catch{if(!silent){desk.restore();desk.focus();await dialog.showMessageBox(desk,{type:'warning',message:'无法打开飞书客户端，请确认已安装飞书。'});}}
  finally{launching=false;}
}
function shortcuts(contents){contents.on('before-input-event',(event,key)=>{if(key.type==='keyDown'&&key.key==='F8'&&!key.isAutoRepeat){event.preventDefault();openFeishu(true);}});}
function mediaPartition(value) {
  try {
    const url = new URL(value);
    if(url.protocol!=='https:')return;
    const host=url.hostname;
    if(host==='douyin.com'||host.endsWith('.douyin.com'))return 'persist:video';
    if(host==='xiaohongshu.com'||host.endsWith('.xiaohongshu.com')||host==='xhslink.com'||host.endsWith('.xhslink.com'))return 'persist:xhs';
  } catch { return false; }
}
app.whenReady().then(() => {
  if(process.platform==='darwin')Menu.setApplicationMenu(Menu.buildFromTemplate([{label:app.name,submenu:[{role:'about'},{type:'separator'},{role:'hide'},{role:'hideOthers'},{role:'unhide'},{type:'separator'},{role:'quit'}]},{label:'编辑',submenu:[{role:'undo'},{role:'redo'},{type:'separator'},{role:'cut'},{role:'copy'},{role:'paste'},{role:'selectAll'}]},{label:'窗口',submenu:[{role:'minimize'},{role:'zoom'},{role:'close'}]}]));
  else Menu.setApplicationMenu(null);
  const work = screen.getPrimaryDisplay().workAreaSize;
  desk = new BrowserWindow({ width: Math.min(1410, Math.max(480, work.width - 24)), height: Math.min(910, Math.max(360, work.height - 24)), minWidth: 480, minHeight: 360, center: true, titleBarStyle: 'hidden', titleBarOverlay: { color: '#e8edf7', symbolColor: '#444c59', height: 30 }, webPreferences: { webviewTag: true, preload:require('node:path').join(__dirname,'desk-preload.js') } });
  shortcuts(desk.webContents);ipcMain.on('open-feishu',(e,silent)=>{if(e.sender===desk.webContents&&e.senderFrame===desk.webContents.mainFrame)openFeishu(silent===true);});
  ipcMain.on('titlebar-theme',(e,color,symbolColor)=>{if(e.sender!==desk.webContents||e.senderFrame!==desk.webContents.mainFrame)return;if(!/^#[0-9a-f]{6}$/i.test(color||'')||!/^#[0-9a-f]{6}$/i.test(symbolColor||''))return;try{desk.setTitleBarOverlay({color,symbolColor,height:30});}catch{}});
  ipcMain.on('reload-app',(e)=>{if(e.sender===desk.webContents&&e.senderFrame===desk.webContents.mainFrame)desk.webContents.reload();});
  desk.webContents.on('will-attach-webview', (event, prefs, params) => {
    if (!params.partition || mediaPartition(params.src)!==params.partition) return event.preventDefault();
    prefs.preload = require('node:path').join(__dirname,'video-wheel.js');
    Object.assign(prefs, { sandbox: true, nodeIntegration: false, contextIsolation: true, webSecurity: true, webviewTag: false });
  });
  desk.webContents.on('did-attach-webview', (_, guest) => {
    shortcuts(guest);
    const partition=guest.session===session.fromPartition('persist:xhs')?'persist:xhs':'persist:video';
    guest.setWindowOpenHandler(({url}) => {if(partition==='persist:xhs' && mediaPartition(url)===partition)guest.loadURL(url).catch(()=>{});return { action: 'deny' };});
    for(const name of ['will-navigate','will-redirect'])guest.on(name,(event,url)=>{
      if(url!=='about:blank'&&mediaPartition(url)!==partition)event.preventDefault();
    });
  });
  desk.webContents.on('will-navigate', event => event.preventDefault());
  desk.loadFile('index.html');
});
app.on('window-all-closed', async () => {
  try { await Promise.all(['persist:video','persist:xhs'].map(partition=>{const s=session.fromPartition(partition);s.flushStorageData();return s.cookies.flushStore();})); } finally { app.quit(); }
});
