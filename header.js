const profile=readSkinnedJSON('profile',{text:'我'},v=>v&&typeof v==='object'&&!Array.isArray(v),'desk-profile');
if(typeof profile.text!=='string'||!profile.text.trim())profile.text='我';
if(typeof profile.photo!=='string')profile.photo='';
const groupPrefs=readSkinnedJSON('group-prefs',{},v=>v&&typeof v==='object'&&!Array.isArray(v),'desk-group-prefs');
for(const [key,prefs] of Object.entries(groupPrefs)){
  if(!prefs||typeof prefs!=='object'||Array.isArray(prefs)){delete groupPrefs[key];continue;}
  if(typeof prefs.name!=='string')delete prefs.name;
  if(typeof prefs.photo!=='string')delete prefs.photo;
  if(prefs.notice!==undefined&&typeof prefs.notice!=='string')delete prefs.notice;
  if(prefs.unread!==undefined&&(typeof prefs.unread!=='number'||!Number.isFinite(prefs.unread)||prefs.unread<0))delete prefs.unread;
  if(prefs.added!==undefined)prefs.added=Array.isArray(prefs.added)?prefs.added.filter(n=>typeof n==='string'):[];
}
function paintFace(node){
  node.textContent=profile.text;
  if(profile.photo){const img=el('img','face-photo');img.src=profile.photo;img.alt='';node.replaceChildren(img);}
}
function personFace(name){
  const node=avatar(personName(name).slice(-1),personColor(name));
  if(name==='我'){node.classList.add('own-face');paintFace(node);}
  else if(people[name]?.photo){const img=el('img','face-photo');img.src=people[name].photo;img.alt='';node.replaceChildren(img);}
  return node;
}
function refreshHeader(){const panel=$('deskPanel');if(panel.matches(':popover-open')&&panel.popover!=='manual') panel.hidePopover();paintFace($('account'));}
function openPanel(anchor,title,mode='auto'){
  const panel=$('deskPanel');if(panel.matches(':popover-open'))panel.hidePopover();
  panel.popover=mode;panel.replaceChildren(el('strong','panel-title',title));panel.showPopover();
  const r=anchor.getBoundingClientRect();panel.style.top=r.bottom+6+'px';panel.style.left=Math.max(6,Math.min(r.left,innerWidth-panel.offsetWidth-8))+'px';return panel;
}
function panelButton(label,fn){const b=el('button','panel-action',label);b.onclick=fn;return b;}
function openFilePicker(file){window.deskClient?.fileDialog?.(true);file.click();}
function closeFilePicker(){window.deskClient?.fileDialog?.(false);}
async function cropAvatar(file){const img=await createImageBitmap(file),size=Math.min(img.width,img.height),c=document.createElement('canvas');c.width=c.height=128;c.getContext('2d').drawImage(img,(img.width-size)/2,(img.height-size)/2,size,size,0,0,128,128);img.close();return c.toDataURL('image/webp',.9);}
function editProfile(){
  const p=openPanel(code?$('more'):$('account'),'账号与头像'),input=el('input',''),file=el('input',''),preview=el('b','avatar avatar-preview');paintFace(preview);
  input.value=profile.text;input.maxLength=4;input.setAttribute('aria-label','头像文字');input.placeholder='头像文字';file.type='file';file.accept='image/*';file.hidden=true;let photo=profile.photo;
  input.oninput=()=>{photo='';preview.textContent=input.value;};
  file.onchange=async()=>{const selected=file.files[0];if(!selected)return;try{photo=await cropAvatar(selected);const thumb=el('img','face-photo');thumb.src=photo;preview.replaceChildren(thumb);}catch{file.value='';preview.textContent='图片无效';}finally{closeFilePicker();}};
  file.addEventListener('cancel',()=>{closeFilePicker();file.value='';});
  const picker=el('select','');picker.setAttribute('aria-label','内容来源');for(const name of Object.keys(sources))picker.append(new Option(name,name,false,name===source));
  const tip=el('small','panel-hint','');
  function syncSource(){tip.textContent=`将打开${picker.value}网页版，扫码后自动保持登录`;}
  function applySource(){source=picker.value;feeds=sources[source];writeValue('desk-source',source);syncSource();}
  const save=panelButton('确认',()=>{profile.text=input.value.trim()||'我';profile.photo=photo;writeSkinnedJSON('profile',profile);paintFace($('account'));document.querySelectorAll('.own-face').forEach(paintFace);p.hidePopover();if(source!==picker.value){applySource();section='消息';channel='推荐';render();}});
  save.className='profile-confirm';p.querySelector('.panel-title').append(save);
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)save.click();};
  const login=panelButton('账号登录',()=>{applySource();section='消息';channel='账号';render();});login.classList.add('panel-login');login.prepend(icon('qr-code'));
  const upload=panelButton('上传图片',()=>openFilePicker(file));upload.classList.add('panel-upload');upload.prepend(icon('upload'));
  picker.onchange=syncSource;syncSource();
  const choice=el('label','profile-source','内容来源');choice.append(picker);
  const line=el('div','profile-edit');line.append(preview,input);
  p.append(line,el('small','panel-hint','头像文字最多 4 个字，也可以上传图片'),upload,el('hr',''),choice,tip,login);
}
function openGroupTool(key,anchor){
  const p=openPanel(anchor,key),g=groups[active],prefs=groupPrefs[active]||={},save=()=>{groupPrefs[active]=prefs;writeSkinnedJSON('group-prefs',groupPrefs);};
  if(key==='搜索聊天记录'){
    const field=el('input',''),results=el('div','panel-results');field.placeholder='搜索当前会话';p.append(field,results);field.focus();
    field.oninput=()=>{results.replaceChildren();const q=field.value.trim();if(!q)return;for(const row of $('history').querySelectorAll('.message')){if(!row.innerText.includes(q)&&!row.textContent.includes(q))continue;results.append(panelButton(row.textContent,()=>{closeComments();p.hidePopover();row.scrollIntoView({block:'center'});row.animate([{background:'#e1edff'},{background:'transparent'}],1000);}));}if(!results.childElementCount)results.textContent='没有匹配的消息';};
  }else if(key==='群成员'){
    const names=new Set(['我',...records[active].map(m=>m.who),...(discussions[active]||[]).map(m=>m[0]),...(prefs.added||[])]);
    for(const n of names){const row=el('div','member-row'),face=personFace(n);if(editing){face.classList.add('editable-face');face.title='点击更换头像';face.onclick=()=>chooseFace(photo=>setPersonPhoto(n,photo));}row.append(face,personLabel(n));p.append(row);}
    const field=el('input','');field.placeholder='添加本地成员';p.append(field,panelButton('添加',()=>{const n=field.value.trim();if(!n||names.has(n))return;(prefs.added??=[]).push(n);save();openGroupTool(key,anchor);}));
  }else if(key==='群设置'){
    const field=el('textarea','');field.value=prefs.notice??g[3];field.setAttribute('aria-label','群公告');
    const saveNotice=()=>{prefs.notice=field.value.trim();prefs.noticeHidden=false;if(!prefs.noticeBy)prefs.noticeBy=records[active][0]?.who||'我';save();drawNotice();p.hidePopover();};
    const saveBtn=panelButton('保存',saveNotice);saveBtn.className='profile-confirm';p.querySelector('.panel-title').append(saveBtn);
    field.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();saveNotice();}};
    p.append(el('small','','群公告'),field);
    const editBtn=panelButton(editing?'完成编辑':'编辑名称、头像和消息',()=>{p.hidePopover();if(!editing)toggleEditing();});editBtn.prepend(icon('pencil'));
    const listBtn=panelButton('管理聊天记录',()=>openRecordsPanel(anchor));listBtn.prepend(icon('list'));
    const newBtn=panelButton('新建会话',()=>{p.hidePopover();openNewChatPanel(anchor);});newBtn.prepend(icon('message-square-plus'));
    p.append(el('hr',''),editBtn,listBtn,newBtn);
  }else showSection(key);
}
function openNewChatPanel(anchor){
  const p=openPanel(anchor,'新建会话','auto');p.classList.add('records-panel');
  const place=()=>{const r=anchor.getBoundingClientRect();p.style.left=Math.max(6,Math.min(r.right-p.offsetWidth,innerWidth-p.offsetWidth-8))+'px';p.style.top=Math.max(6,Math.min(r.bottom+6,innerHeight-Math.min(p.offsetHeight,innerHeight-12)-6))+'px';};
  const field=(label,control)=>{const wrap=el('label','records-field');wrap.append(el('small','',label),control);return wrap;};
  const nameInput=el('input','');nameInput.placeholder='例如：设计评审群';nameInput.setAttribute('aria-label','会话名称');
  const whoInput=el('input','');whoInput.placeholder='发送人，默认对方或陈予';whoInput.setAttribute('aria-label','发送人');
  const area=el('textarea','');area.placeholder='首条消息（可选）';area.setAttribute('aria-label','首条消息');
  const actions=el('div','records-actions'),cancel=panelButton('取消',()=>p.hidePopover()),confirm=panelButton('创建',submit);
  cancel.classList.add('records-cancel');confirm.classList.add('records-confirm');actions.append(cancel,confirm);
  function submit(){
    const name=nameInput.value.trim();if(!name){nameInput.focus();return;}
    const who=whoInput.value.trim()||(/^.{1,2}$/.test(name)?name:'陈予');
    const idx=createCustomChat(name,who,area.value.trim());
    if(idx<0)return;
    p.hidePopover();select(idx);
  }
  nameInput.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)submit();};
  p.append(field('会话名称',nameInput),field('发送人',whoInput),field('首条消息',area),el('small','panel-hint','创建后会出现在最近会话里，之后可右键修改名称、头像和记录'),actions);
  place();nameInput.focus();
}
function openRecordsPanel(anchor,view='list'){
  const p=openPanel(anchor,view==='form'?'新增聊天记录':'聊天记录','auto');p.classList.add('records-panel');
  const place=()=>{const r=anchor.getBoundingClientRect(),w=p.offsetWidth;p.style.left=Math.max(6,Math.min(r.right-w,innerWidth-w-8))+'px';p.style.top=Math.max(6,Math.min(r.bottom+6,innerHeight-Math.min(p.offsetHeight,innerHeight-12)-6))+'px';};
  const entries=chatTimeline(active);
  if(view==='list'){
    const add=el('button','profile-confirm records-add');add.type='button';add.append(icon('plus'),el('span','','新增'));add.onclick=()=>openRecordsPanel(anchor,'form');p.querySelector('.panel-title').append(add);
    const list=el('div','records-list');
    for(const entry of entries){
      const row=el('div','records-item'),main=el('div','records-main'),head=el('div','records-head');
      head.append(el('strong','',personName(entry.who)),el('time','',displayTime(entry)));
      main.append(head,el('p','',messageSummary(entry)));
      const del=el('button','records-del');del.type='button';del.title='删除这条消息';del.setAttribute('aria-label','删除消息：'+messageSummary(entry).slice(0,20));del.append(icon('trash-2'));
      del.onclick=()=>{if(entry.discussionIndex!==undefined){discussions[active].splice(entry.discussionIndex,1);saveDiscussions();}else{records[active].splice(entry.recordIndex,1);saveRecords();}render();openRecordsPanel(anchor,'list');};
      row.append(personFace(entry.who),main,del);list.append(row);
    }
    if(!list.childElementCount)list.append(el('div','records-empty','当前会话还没有消息，点右上角「新增」补一条'));
    p.append(el('small','panel-hint','点垃圾桶删除，或点「新增」补一条聊天记录'),list);
    list.scrollTop=list.scrollHeight;
  }else{
    const raw=[...new Set(['我',...records[active].map(m=>m.who),...(discussions[active]||[]).map(m=>m[0])])];
    const datalist=el('datalist','');datalist.id='record-senders';raw.forEach(r=>{const o=document.createElement('option');o.value=personName(r);datalist.append(o);});
    const whoInput=el('input','');whoInput.value='我';whoInput.setAttribute('aria-label','发送人');whoInput.placeholder='发送人，可直接输入新名字';whoInput.setAttribute('list',datalist.id);
    const dateInput=el('input','');dateInput.type='date';dateInput.setAttribute('aria-label','日期');dateInput.value=localDateKey();
    const timeInput=el('input','');timeInput.type='time';timeInput.setAttribute('aria-label','时间');timeInput.value=new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'});
    const area=el('textarea','');area.placeholder='输入聊天内容（只选图片时可不填）';area.setAttribute('aria-label','聊天内容');
    const quoteChoices=[...entries].reverse().filter(e=>e.text||e.image).slice(0,20);
    const quoteSelect=el('select','');quoteSelect.setAttribute('aria-label','引用消息');quoteSelect.append(new Option('不引用',''));
    quoteChoices.forEach((e,i)=>quoteSelect.append(new Option(`${personName(e.who)}：${messageSummary(e).slice(0,30)}`,String(i))));
    let image='';
    const imageInput=el('input','');imageInput.type='file';imageInput.accept='image/*';imageInput.hidden=true;
    const imagePreview=el('img','records-image-preview');imagePreview.alt='';imagePreview.hidden=true;
    const imagePick=panelButton('选择图片',()=>openFilePicker(imageInput));imagePick.classList.add('records-pick-image');imagePick.prepend(icon('image'));
    const imageRemove=panelButton('移除图片',()=>{image='';imageInput.value='';syncImage();});imageRemove.classList.add('records-clear-image');imageRemove.prepend(icon('x'));imageRemove.hidden=true;
    const imageTools=el('div','records-media-tools');imageTools.append(imagePick,imageRemove,imagePreview);
    function syncImage(){imagePreview.hidden=!image;if(image)imagePreview.src=image;imageRemove.hidden=!image;}
    imageInput.onchange=async()=>{const picked=imageInput.files[0];if(!picked){closeFilePicker();return;}try{image=await compressChatImage(picked);syncImage();}catch{imageInput.value='';showDeskToast?.('图片读取失败，请换一张试试');}finally{closeFilePicker();}};
    imageInput.addEventListener('cancel',()=>{closeFilePicker();imageInput.value='';});
    const field=(label,control)=>{const wrap=el('label','records-field');wrap.append(el('small','',label),control);return wrap;};
    const actions=el('div','records-actions'),cancel=panelButton('取消',()=>openRecordsPanel(anchor,'list')),confirm=panelButton('添加',submit);
    cancel.classList.add('records-cancel');confirm.classList.add('records-confirm');actions.append(cancel,confirm);
    function submit(){
      const text=area.value.trim();if(!text&&!image){area.focus();return;}
      const shown=whoInput.value.trim()||'我',who=shown==='我'?'我':raw.find(r=>personName(r)===shown)||shown;
      const replyChoice=quoteSelect.value===''?null:quoteChoices[Number(quoteSelect.value)];
      const msg={who,time:timeInput.value||timeInput.defaultValue,date:dateInput.value||localDateKey(),text};
      if(replyChoice)msg.reply={who:replyChoice.who,text:replyChoice.image?'[图片]':(replyChoice.text||'')};
      if(image)msg.image=image;
      records[active].push(msg);if(!saveRecords()){records[active].pop();return;}
      channel='';render();openRecordsPanel(anchor,'list');
    }
    area.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();submit();}};
    const dateTime=el('div','records-datetime');dateTime.append(field('日期',dateInput),field('时间',timeInput));
    p.append(datalist,imageInput,field('发送人',whoInput),dateTime,field('内容',area),field('引用消息（可选）',quoteSelect),field('图片（可选）',imageTools),actions);
    place();area.focus();return;
  }
  place();
}
function collectBackupData(){
  const data={};for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(key&&key.startsWith('desk-'))data[key]=localStorage.getItem(key);}
  return data;
}
function validBackupData(raw){
  if(!raw||typeof raw!=='object'||raw.app!=='desk-messages'||!raw.data||typeof raw.data!=='object'||Array.isArray(raw.data))return null;
  const data={};let size=0;
  for(const [key,value] of Object.entries(raw.data)){
    if(!/^desk-(?:(?:chat|code|wecom|ding)-)?[a-z0-9-]+$/i.test(key)||typeof value!=='string')return null;
    size+=key.length+value.length;if(size>10*1024*1024)return null;
    data[key]=value;
  }
  return data;
}
function openBackupPanel(anchor){
  const p=openPanel(anchor,'备份与恢复','auto');p.classList.add('records-panel');
  p.append(el('small','panel-hint','聊天记录、头像和皮肤设置只保存在这台电脑上，可以导出成一个文件备份，换电脑时再导入恢复。'));
  const exportBtn=panelButton('导出备份文件',async()=>{
    const result=await window.deskClient?.exportBackup?.({app:'desk-messages',version:1,exportedAt:new Date().toISOString(),data:collectBackupData()});
    if(!result||result.canceled)return;
    showDeskToast?.(result.ok?'已导出备份文件':'导出失败：'+(result.error||'请重试'));
  });exportBtn.prepend(icon('download'));
  const importBtn=panelButton('从备份文件导入',async()=>{
    const result=await window.deskClient?.importBackup?.();
    if(!result||result.canceled)return;
    if(!result.ok){showDeskToast?.('导入失败：'+(result.error||'文件读取失败'));return;}
    const data=validBackupData(result.backup);if(!data){showDeskToast?.('备份文件格式不正确');return;}
    p.replaceChildren(el('strong','panel-title','确认导入'),el('p','panel-hint','导入会覆盖本机现有的聊天记录、头像和皮肤设置，确定继续吗？'));
    const row=el('div','records-actions'),cancel=panelButton('取消',()=>openBackupPanel(anchor)),go=panelButton('覆盖并导入',()=>{
      const keys=[];for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(key&&key.startsWith('desk-'))keys.push(key);}
      const previous={};for(const key of keys)previous[key]=localStorage.getItem(key);
      try{
        for(const [key,value] of Object.entries(data))localStorage.setItem(key,value);
        for(const key of keys)if(!(key in data))localStorage.removeItem(key);
      }catch{
        try{for(const key of keys)localStorage.removeItem(key);for(const [key,value] of Object.entries(previous))localStorage.setItem(key,value);}catch{}
        showDeskToast?.('导入失败：本地存储空间不足');return;
      }
      p.hidePopover();showDeskToast?.('已导入备份，正在刷新');setTimeout(()=>{if(window.deskClient?.reload)window.deskClient.reload();else location.reload();},350);
    });
    cancel.classList.add('records-cancel');go.classList.add('records-confirm');row.append(cancel,go);p.append(row);
  });importBtn.prepend(icon('upload'));
  p.append(exportBtn,importBtn);
  const r=anchor.getBoundingClientRect();p.style.top=Math.max(6,Math.min(r.bottom+6,innerHeight-p.offsetHeight-8))+'px';p.style.left=Math.max(6,Math.min(r.left,innerWidth-p.offsetWidth-8))+'px';
}
const defaultAppSettings={bossKey:'CommandOrControl+Shift+H',panicTemplate:'excel',autoHide:true};
const appSettings=(()=>{let saved=null;try{saved=window.deskClient?.getSettings?.();}catch{}return {...defaultAppSettings,...(saved&&typeof saved==='object'?saved:{})};})();
function saveAppSettings(patch){let result;try{result=window.deskClient?.saveSettings?.(patch);}catch{}if(!result||typeof result!=='object')return {ok:false,error:'设置保存失败'};if(result.settings)Object.assign(appSettings,result.settings);return result;}
function prettyHotkey(accel){return String(accel||'').split('+').map(part=>{if(part==='CommandOrControl')return /Mac|iPhone|iPad/.test(navigator.platform)?'⌘':'Ctrl';if(part==='Command')return '⌘';if(part==='Control')return 'Ctrl';if(part==='Alt')return /Mac/.test(navigator.platform)?'⌥':'Alt';if(part==='Shift')return 'Shift';if(part==='Space')return 'Space';return part;}).join(' + ');}
const modifierKeys=['Control','Meta','Alt','Shift','CapsLock','Dead','ContextMenu'];
function keyToAccel(e){
  if(modifierKeys.includes(e.key))return null;
  const mods=[];if(e.ctrlKey||e.metaKey)mods.push('CommandOrControl');if(e.altKey)mods.push('Alt');if(e.shiftKey)mods.push('Shift');
  let key=e.key;
  if(/^F(?:[1-9]|1[0-2])$/.test(key)){}
  else if(/^[a-zA-Z0-9]$/.test(key)){if(!mods.length)return null;key=key.toUpperCase();}
  else if(key===' '){if(!mods.length)return null;key='Space';}
  else return null;
  return [...mods,key].join('+');
}
function openSecurityPanel(anchor){
  const p=openPanel(anchor,'安全伪装','auto');p.classList.add('settings-panel');
  const hint=el('small','panel-hint',''),keyBtn=el('button','hotkey-btn');keyBtn.type='button';keyBtn.title='点击后按下新的组合键';keyBtn.setAttribute('aria-label','老板键');
  let recording=false;
  const paintKey=()=>keyBtn.replaceChildren(el('kbd','',prettyHotkey(appSettings.bossKey)),el('span','','点击修改'));
  const refreshHint=()=>{if(appSettings.bossKeyOk===false)hint.textContent='当前快捷键不可用：'+(appSettings.bossKeyError||'已被其他程序占用')+'，请重新设置';else hint.textContent='任意窗口下按老板键会立刻切到应急遮罩，再按一次或按 Esc 恢复';};
  paintKey();refreshHint();
  function stopRecord(){if(!recording)return;recording=false;keyBtn.classList.remove('recording');try{window.deskClient?.pauseBossKey?.(false);}catch{}paintKey();}
  keyBtn.onclick=()=>{if(recording)return;recording=true;keyBtn.classList.add('recording');keyBtn.replaceChildren(el('span','','请按下快捷键…'));try{window.deskClient?.pauseBossKey?.(true);}catch{}keyBtn.focus();};
  keyBtn.onkeydown=e=>{
    if(!recording)return;
    e.preventDefault();e.stopPropagation();
    if(e.key==='Escape'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey){stopRecord();refreshHint();return;}
    if(modifierKeys.includes(e.key)){hint.textContent='请继续按下字母、数字或 F1–F12 完成组合';return;}
    if(e.key==='F8'){hint.textContent='F8 已用于打开工作客户端，请换一个按键';return;}
    const accel=keyToAccel(e);
    if(!accel){hint.textContent='请使用 Ctrl / Alt / Shift 搭配字母或数字，或按 F1–F12';return;}
    stopRecord();
    const result=saveAppSettings({bossKey:accel});
    paintKey();refreshHint();
    if(!result.ok)hint.textContent=result.error||'快捷键已被其他程序占用，请换一个';
  };
  keyBtn.onblur=()=>{if(recording){stopRecord();refreshHint();}};
  const template=el('select','');template.setAttribute('aria-label','应急遮罩样式');
  for(const [value,label] of [['excel','仿 Excel 表格'],['word','仿 Word 文档'],['terminal','仿终端命令']])template.append(new Option(label,value,false,appSettings.panicTemplate===value));
  template.onchange=()=>{const result=saveAppSettings({panicTemplate:template.value});if(!result.ok){template.value=appSettings.panicTemplate;return;}p.hidePopover();panicReturnToSecurity=true;showPanic();};
  const auto=el('input','');auto.type='checkbox';auto.checked=appSettings.autoHide!==false;auto.setAttribute('aria-label','失焦自动切换遮罩');
  auto.onchange=()=>{const result=saveAppSettings({autoHide:auto.checked});if(!result.ok)auto.checked=appSettings.autoHide!==false;};
  const autoRow=el('label','settings-switch');autoRow.append(auto,el('span','','窗口失焦时自动切换遮罩'));
  const test=panelButton('预览当前遮罩',()=>{p.hidePopover();panicReturnToSecurity=true;showPanic();});test.prepend(icon('eye'));
  const head=el('div','settings-head');head.append(el('strong','','老板键'),el('span','','任意窗口可用'));
  const label=text=>el('small','settings-label',text);
  p.append(head,keyBtn,hint,el('hr',''),label('失焦自动隐藏'),autoRow,el('small','panel-hint','切到其他窗口约 0.3 秒后自动切换；回到窗口按 Esc 或老板键恢复'),el('hr',''),label('应急遮罩样式'),template,test,el('small','panel-hint','切换样式会立即预览，按 Esc 返回设置；F8 仍用于打开工作客户端，未安装时自动降级为应急遮罩'));
  const r=anchor.getBoundingClientRect();p.style.top=Math.max(6,Math.min(r.bottom+6,innerHeight-p.offsetHeight-8))+'px';p.style.left=Math.max(6,Math.min(r.left,innerWidth-p.offsetWidth-8))+'px';
}
function initHeader(){
  $('account').title='个人头像';$('account').onclick=editProfile;
  for(const [key,symbol] of [['搜索聊天记录','search'],['视频会议','video'],['群成员','user-round-plus'],['日历','calendar-days'],['群设置','ellipsis']]){const b=el('button','');b.title=key;b.setAttribute('aria-label',key);b.append(icon(symbol));b.onclick=()=>openGroupTool(key,b);$('groupTools').append(b);}
}
