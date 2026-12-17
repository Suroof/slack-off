const profile=readSkinnedJSON('profile',{text:'我'},v=>v&&typeof v==='object'&&!Array.isArray(v),'desk-profile');
if(typeof profile.text!=='string'||!profile.text.trim())profile.text='我';
if(typeof profile.photo!=='string')profile.photo='';
const groupPrefs=readSkinnedJSON('group-prefs',{},v=>v&&typeof v==='object'&&!Array.isArray(v),'desk-group-prefs');
for(const [key,prefs] of Object.entries(groupPrefs)){
  if(!prefs||typeof prefs!=='object'||Array.isArray(prefs)){delete groupPrefs[key];continue;}
  if(typeof prefs.name!=='string')delete prefs.name;
  if(typeof prefs.photo!=='string')delete prefs.photo;
  if(prefs.notice!==undefined&&typeof prefs.notice!=='string')delete prefs.notice;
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
  const panel=$('deskPanel');panel.popover=mode;panel.replaceChildren(el('strong','panel-title',title));panel.showPopover();
  const r=anchor.getBoundingClientRect();panel.style.top=r.bottom+6+'px';panel.style.left=Math.max(6,Math.min(r.left,innerWidth-panel.offsetWidth-8))+'px';return panel;
}
function panelButton(label,fn){const b=el('button','panel-action',label);b.onclick=fn;return b;}
async function cropAvatar(file){const img=await createImageBitmap(file),size=Math.min(img.width,img.height),c=document.createElement('canvas');c.width=c.height=128;c.getContext('2d').drawImage(img,(img.width-size)/2,(img.height-size)/2,size,size,0,0,128,128);img.close();return c.toDataURL('image/webp',.9);}
function editProfile(){
  const p=openPanel(code?$('more'):$('account'),'个人头像'),input=el('input',''),file=el('input',''),preview=el('b','avatar avatar-preview');paintFace(preview);
  input.value=profile.text;input.maxLength=4;input.setAttribute('aria-label','头像文字');file.type='file';file.accept='image/*';file.hidden=true;let photo=profile.photo;
  input.oninput=()=>{photo='';preview.textContent=input.value;};
  file.onchange=async()=>{const selected=file.files[0];if(!selected)return;try{photo=await cropAvatar(selected);const thumb=el('img','face-photo');thumb.src=photo;preview.replaceChildren(thumb);}catch{file.value='';preview.textContent='图片无效';}};
  const picker=el('select','');picker.setAttribute('aria-label','内容来源');for(const name of Object.keys(sources))picker.append(new Option(name,name,false,name===source));
  function applySource(){source=picker.value;feeds=sources[source];writeValue('desk-source',source);}
  const save=panelButton('确认',()=>{profile.text=input.value.trim()||'我';profile.photo=photo;writeSkinnedJSON('profile',profile);paintFace($('account'));document.querySelectorAll('.own-face').forEach(paintFace);p.hidePopover();if(source!==picker.value){applySource();section='消息';channel='推荐';render();}});
  save.className='profile-confirm';p.querySelector('.panel-title').append(save);
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)save.click();};
  const login=panelButton('账号登录',()=>{applySource();section='消息';channel='账号';render();});picker.onchange=()=>{login.textContent='账号登录';};
  const choice=el('label','profile-source','内容来源');choice.append(picker);
  const line=el('div','profile-edit');line.append(preview,input);p.append(line,file,panelButton('上传图片',()=>file.click()),el('hr',''),choice,login);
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
    const field=el('textarea','');field.value=prefs.notice??g[3];field.setAttribute('aria-label','群公告');p.append(el('small','','群公告'),field,panelButton('保存',()=>{prefs.notice=field.value.trim();save();drawNotice();p.hidePopover();}));
  }else showSection(key);
}
function initHeader(){
  $('account').title='个人头像';$('account').onclick=editProfile;
  for(const [key,symbol] of [['搜索聊天记录','search'],['视频会议','video'],['群成员','user-round-plus'],['日历','calendar-days'],['群设置','ellipsis']]){const b=el('button','');b.title=key;b.setAttribute('aria-label',key);b.append(icon(symbol));b.onclick=()=>openGroupTool(key,b);$('groupTools').append(b);}
}
