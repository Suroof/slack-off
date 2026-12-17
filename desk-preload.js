const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('deskClient',{
  openFeishu:(silent=true)=>ipcRenderer.send('open-feishu',silent===true),
  setTitleBarOverlay:(color,symbolColor)=>ipcRenderer.send('titlebar-theme',color,symbolColor),
  reload:()=>ipcRenderer.send('reload-app'),
  onClosePreview:fn=>ipcRenderer.on('close-preview',()=>fn())
});
