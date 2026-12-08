const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('deskClient',{openFeishu:()=>ipcRenderer.send('open-feishu'),onClosePreview:fn=>ipcRenderer.on('close-preview',()=>fn())});
