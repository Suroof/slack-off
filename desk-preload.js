const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('deskClient',{
  platform:process.platform,
  openFeishu:(silent=true)=>ipcRenderer.send('open-feishu',silent===true),
  setTitleBarOverlay:(color,symbolColor)=>ipcRenderer.send('titlebar-theme',color,symbolColor),
  reload:()=>ipcRenderer.send('reload-app'),
  getSettings:()=>{try{return ipcRenderer.sendSync('settings-get');}catch{return null;}},
  saveSettings:(patch)=>{try{return ipcRenderer.sendSync('settings-save',patch);}catch{return {ok:false,error:'设置保存失败'};}},
  pauseBossKey:(paused)=>ipcRenderer.send('boss-key-pause',paused===true),
  setWindowSkin:(skin)=>ipcRenderer.send('window-skin',skin),
  setPanicState:(on,template)=>ipcRenderer.send('panic-state',on===true,template),
  fileDialog:(open)=>ipcRenderer.send('file-dialog',open===true),
  onBossKey:fn=>ipcRenderer.on('boss-key',()=>fn()),
  onTogglePanic:fn=>ipcRenderer.on('toggle-panic',()=>fn()),
  onShowPanic:fn=>ipcRenderer.on('show-panic',()=>fn()),
  onWindowBlur:fn=>ipcRenderer.on('window-blur',()=>fn()),
  onClosePreview:fn=>ipcRenderer.on('close-preview',()=>fn())
});
