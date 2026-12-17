document.querySelectorAll('[data-icon]').forEach(i => i.replaceWith(icon(i.dataset.icon)));
const groups = [
  ['吃饭啦','餐','#dfaa42','外卖红黑榜每周五更新','今天午休有人一起出去吃吗？'],
  ['产品设计小组','设','#8675bb','周五同步本周设计稿','交互稿更新了，下午一起过一下。'],
  ['陈予','予','#4c9293','','收到，稍晚我看下。'],
  ['灵感收集','集','#ba7971','把值得复看的片段放在这里','这个镜头可以留个参考。'],
  ['研发交流','研','#527db6','本周技术分享在周三下午','方案已经补到文档里了。'],
  ['周禾','禾','#779761','','刚才的记录发你了。'],
  ['消息通知','讯','#c1834b','','本周的工作摘要已更新。'],
  ['项目同步','项','#74859c','请在会前更新进展','下一次同步放在周四。']
];
const records = (() => {
  const saved = readSkinnedJSON('records', null, Array.isArray, 'chat-records');
  const list = saved ? cloneData(saved) : groups.map((g,i) => [
    {who:isGroupChat(i)?'陈予':g[0],time:'11:42',text:g[4]},
    ...(i === 0 ? [{who:'周禾',time:'11:45',text:'我也去。等餐的时候刷到的，分享给你们。'}, {who:'周禾',time:'11:46',text:'午休视频分享',url:'https://www.douyin.com/'}] : [])
  ]);
  for (let i = 0; i < Math.max(list.length, groups.length); i++) {
    list[i] = Array.isArray(list[i]) ? list[i].filter(m => m && typeof m === 'object' && typeof m.who === 'string' && typeof m.text === 'string' && (m.url === undefined || typeof m.url === 'string')) : [];
  }
  return list;
})();
const defaultDiscussions = {
  0:[['许言','楼下那家面馆今天开门了，还是老地方？'],['陆宁','可以，我先下楼取号。'],['周禾','算我一个，十二点楼下见。']],
  1:[['林夏','侧栏收起后的标注我补到稿子里了。'],['许言','看到了，小窗口也留一份对照吧。'],['陆宁','我录了一段实际操作，一会儿发群里。']],
  3:[['林夏','上次聊的转场，有人留参考吗？'],['陈予','有，我整理一下发这里。']],
  4:[['陆宁','昨天的复现步骤已经更新了。'],['许言','收到，我按这个顺序再跑一次。']],
  7:[['许言','周四先对一下交付清单？'],['林夏','可以，设计这边的两项我来补。']],
  9:[['青团','我带了两种颜色的印泥，想先试试双色叠印。'],['小满','@青团 我切了几张小卡纸，正好可以打样。','青团'],['米粒','记得留一张空白的，给晚到的伙伴试印。']]
};
const storedDiscussions = readSkinnedJSON('discussions', null, v => v && typeof v === 'object' && !Array.isArray(v), null);
const discussions = (() => {
  const data = storedDiscussions ? cloneData(storedDiscussions) : cloneData(defaultDiscussions);
  for (const key of Object.keys(data)) {
    data[key] = Array.isArray(data[key])
      ? data[key].filter(e => Array.isArray(e) && typeof e[0] === 'string' && typeof e[1] === 'string').map(e => [e[0], e[1], typeof e[2] === 'string' ? e[2] : undefined])
      : [];
  }
  return data;
})();
const colors={'陈予':'#4c9293','周禾':'#779761','我':'#218a83','林夏':'#9172ad','许言':'#6388c1','陆宁':'#bf8561'};
const palette=['#4c9293','#779761','#9172ad','#6388c1','#bf8561','#ba7971','#527db6','#c1834b','#74859c'];
const people = (() => {
  const saved = readSkinnedJSON('people', {}, v => v && typeof v === 'object' && !Array.isArray(v), null);
  for (const key of Object.keys(saved)) {
    const value = saved[key];
    if (!value || typeof value !== 'object' || Array.isArray(value)) { delete saved[key]; continue; }
    if (typeof value.name !== 'string') delete value.name;
    if (typeof value.photo !== 'string') delete value.photo;
    if (typeof value.color !== 'string') delete value.color;
  }
  return saved;
})();
const defaultDevTasks=[
  ['检查播放器首帧','打开卡片后，怎么区分页面还在加载，还是视频没有开始播放？','先看两个独立信号：页面的 DOM 是否就绪，以及视频的播放时间是否推进。仅找到 video 元素，还不能证明已经出画。','media.js','const video = document.querySelector("video");\nconst frameReady = video.readyState >= 2;\nconst playing = !video.paused && video.currentTime > 0;','先沿着预览卡片的加载顺序看一遍。页面打开和播放器出画是两个独立的状态。','首帧判断'],
  ['调整侧栏布局','窄窗口里，能否先收起会话列表，保留消息正文？','可以。把折叠条件放在布局层，让正文始终占据剩余宽度，切换时不用重新挂载会话。','desk.css','@media (max-width: 680px) {\n  .inbox { display: none; }\n}','先看主窗口的网格，再看会话列表的折叠条件。','窄窗口布局'],
  ['检查会话持久化','关闭窗口后，下次启动还可以沿用登录会话吗？','登录和播放需要使用同一个持久化分区。验证时要完整退出并重启应用，再检查账号状态。','main.js','const video = session.fromPartition("persist:video");\nawait video.cookies.flushStore();','先核对登录窗口和播放窗口使用的会话分区。','会话持久化']
];
const devTasks=readSkinnedJSON('tasks',null,v=>Array.isArray(v)&&v.every(t=>Array.isArray(t)&&t.length>=7&&t.slice(0,7).every(x=>typeof x==='string')))||cloneData(defaultDevTasks);
let devIndex=0;
let devProject=readSkinnedValue('project','diy',null)||'diy';
const devNotes=readSkinnedJSON('notes',{},v=>v&&typeof v==='object'&&!Array.isArray(v),'dev-notes');
for(const key of Object.keys(devNotes))devNotes[key]=Array.isArray(devNotes[key])?devNotes[key].filter(n=>n&&typeof n==='object'&&typeof n.text==='string'&&(n.url===undefined||typeof n.url==='string')):[];
function initDev(){
  const search=el('label','dev-search dev-only'),input=el('input','');input.placeholder='搜索线程';input.setAttribute('aria-label','搜索线程');search.append(icon('search'),input);$('recent').before(search);
  input.oninput=()=>{for(const row of $('threads').querySelectorAll('.dev-project .thread'))row.hidden=!row.textContent.includes(input.value.trim());};
  const tabs=el('nav','dev-only');tabs.id='devTabs';tabs.setAttribute('aria-label','开发线程');document.querySelector('main header').after(tabs);
  const tools=el('div','dev-controls dev-only'),preview=el('button','');preview.type='button';preview.title='添加预览';preview.setAttribute('aria-label',preview.title);preview.append(icon('plus'));preview.onclick=()=>{channel='推荐';render();};
  const picker=el('label','dev-model'),model=el('select','');model.setAttribute('aria-label','模型');const models=['GPT-6.2','GPT-6.1','GPT-5'];for(const name of models)model.add(new Option(name,name));const savedModel=readSkinnedValue('model','GPT-6.2','dev-model');model.value=models.includes(savedModel)?savedModel:'GPT-6.2';model.onchange=()=>writeSkinnedValue('model',model.value);picker.append(icon('orbit'),model,icon('chevron-down'));
  const workspace=el('span','dev-workspace');workspace.append(icon('folder-open'),devProject);tools.append(preview,picker,workspace);$('compose').after(tools);
}
function renderDev() {
  const [title,prompt,answer,file,sample,intro,check]=devTasks[devIndex];
  $('threads').replaceChildren();
  const project=el('details','dev-project'),label=el('summary','',devProject);label.prepend(icon('folder'));project.open=true;project.append(label);$('threads').append(project);
  const tabs=$('devTabs');tabs.replaceChildren();
  devTasks.forEach(([name],i)=>{for(const [parent,cls] of [[project,'thread'],[tabs,'dev-tab']]){const row=el('button',cls+(devIndex===i?' selected':''));row.append(icon(parent===tabs?'command':'circle'),name);row.setAttribute('aria-current',String(devIndex===i));row.onclick=()=>{if(i===devIndex)return;devIndex=i;channel='';$('compose').value='';render();};parent.append(row);}});
  document.querySelector('.dev-search input').oninput();
  const projectName=el('span','dev-project-name',devProject),threadName=el('span','dev-thread-name',title);
  $('name').replaceChildren(icon('panel-left'),projectName,el('span','',' / '),threadName);$('notice').style.display='none';$('compose').placeholder='给 Agent 发消息…';
  if(editing){
    makeEditable(projectName,value=>{devProject=value;writeSkinnedValue('project',devProject);const workspace=document.querySelector('.dev-workspace');if(workspace)workspace.lastChild.textContent=devProject;setTimeout(render,0);});
    makeEditable(threadName,value=>{devTasks[devIndex][0]=value;saveTasks();setTimeout(render,0);});
  }
  const history=$('history'),promptText=el('span','',prompt),question=el('p','dev-prompt');question.append(promptText);
  const reply=el('article','dev-answer'),introText=el('span','',intro),introLine=el('p','');introLine.append(introText);
  const block=el('details','dev-file'),summary=el('summary','');summary.append(icon('file-code-2'),'读取 ');
  const fileText=el('span','dev-file-name',file);summary.append(fileText,icon('chevron-down'));
  const code=el('pre','',sample);block.append(summary,code);
  const checkText=el('span','',check),checkLine=el('strong','');checkLine.append(checkText);
  const answerText=el('span','',answer),answerLine=el('p','');answerLine.append(answerText);
  reply.append(introLine,block,checkLine,answerLine);
  if(editing){
    summary.onclick=e=>{if(e.target.closest('.editing-text'))e.preventDefault();};
    makeEditable(promptText,value=>{devTasks[devIndex][1]=value;saveTasks();},{multiline:true});
    makeEditable(introText,value=>{devTasks[devIndex][5]=value;saveTasks();},{multiline:true});
    makeEditable(fileText,value=>{devTasks[devIndex][3]=value;saveTasks();});
    makeEditable(code,value=>{devTasks[devIndex][4]=value;saveTasks();},{multiline:true,trim:false});
    makeEditable(checkText,value=>{devTasks[devIndex][6]=value;saveTasks();});
    makeEditable(answerText,value=>{devTasks[devIndex][2]=value;saveTasks();},{multiline:true});
  }
  const actions=el('div','dev-actions'),copy=el('button','');copy.title='复制回复';copy.setAttribute('aria-label',copy.title);copy.append(icon('copy'));copy.onclick=()=>{const answerNow=devTasks[devIndex][2],sampleNow=devTasks[devIndex][4];navigator.clipboard.writeText(answerNow+'\n\n'+sampleNow);};actions.append(copy,icon('command'),'Codex');reply.append(actions);
  const preview=el('button','dev-preview');preview.append(icon('play'),'运行预览');preview.onclick=()=>{channel='推荐';render();};
  history.replaceChildren(question,reply);if(channel) openMedia(reply,feeds[channel],channel);else reply.append(preview);
  for(const note of devNotes[devIndex]||[]){const p=el('p','dev-prompt'),text=el('span','',note.text);p.append(text);if(editing)makeEditable(text,value=>{note.text=value;saveNotes();});history.append(p);if(note.url){const b=el('button','dev-preview','预览附件');p.append(b);b.onclick=()=>openMedia(p,note.url,'播放');}}
  history.scrollTop=history.scrollHeight;
}
const savedMode = localStorage.getItem('desk-mode');
let active = 0, code = savedMode === 'code', wecom = savedMode === 'wecom', editing = false;
let channel = '', liveCard;
const sources = {抖音:{ '精选':'https://www.douyin.com/jingxuan', '推荐':'https://www.douyin.com/?recommend=1&disable_offline=1&from_nav=1', '关注':'https://www.douyin.com/follow', '账号':'https://www.douyin.com/' },小红书:{'推荐':'https://www.xiaohongshu.com/explore','账号':'https://www.xiaohongshu.com/'}};
const savedSource=localStorage.getItem('desk-source');
let source=Object.hasOwn(sources,savedSource)?savedSource:'抖音',feeds=sources[source];
function isNote(url){try{return /^(?:www\.)?xiaohongshu\.com$|^xhslink\.com$/.test(new URL(url).hostname);}catch{return false;}}
function avatar(mark,color) { const a = el('b','avatar',mark); a.style.setProperty('--tint',color); return a; }
function select(i) { active=i; channel=''; $('compose').value=''; render(); }
function saveRecords(){writeSkinnedJSON('records',records);}
function saveDiscussions(){writeSkinnedJSON('discussions',discussions);}
function savePeople(){writeSkinnedJSON('people',people);}
function savePrefs(){writeSkinnedJSON('group-prefs',groupPrefs);}
function saveTasks(){writeSkinnedJSON('tasks',devTasks);}
function saveNotes(){writeSkinnedJSON('notes',devNotes);}
function hashName(name){let h=0;for(const ch of name)h=(h*31+ch.codePointAt(0))>>>0;return h;}
function personName(who){return who==='我'?(profile.text||'我'):people[who]?.name||who;}
function personColor(who){return people[who]?.color||colors[who]||palette[hashName(who)%palette.length];}
function personLabel(name,cls='person-name'){
  const span=el('span',cls,personName(name));
  if(editing)makeEditable(span,value=>{
    if(name==='我'){profile.text=value;writeSkinnedJSON('profile',profile);document.querySelectorAll('.own-face').forEach(paintFace);}
    else{people[name]={...people[name],name:value};savePeople();}
    setTimeout(render,0);
  });
  return span;
}
function chooseFace(apply){
  const file=el('input','');file.type='file';file.accept='image/*';file.hidden=true;document.body.append(file);
  file.onchange=async()=>{const picked=file.files[0];if(!picked)return;try{apply(await cropAvatar(picked));}catch{file.value='';}finally{file.remove();}};
  file.addEventListener('cancel',()=>file.remove(),{once:true});
  file.click();
}
function setPersonPhoto(who,photo){
  if(who==='我'){profile.photo=photo;writeSkinnedJSON('profile',profile);document.querySelectorAll('.own-face').forEach(paintFace);}
  else{people[who]={...people[who],photo};savePeople();}
  render();
}
function setChatPhoto(i,photo){
  if(isGroupChat(i)||groupPrefs[i]?.photo){groupPrefs[i]={...groupPrefs[i],photo};savePrefs();}
  else{people[groups[i][0]]={...people[groups[i][0]],photo};savePeople();}
  render();
}
function makeEditable(node,apply,{multiline=false,allowEmpty=false,trim=true}={}){
  node.classList.add('editing-text');
  node.contentEditable='plaintext-only';
  node.spellcheck=false;
  node.dataset.original=node.textContent;
  const read=()=>{const text=node.innerText.replace(/\u00a0/g,' ');return trim?text.trim():text;};
  node.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();node.textContent=node.dataset.original;node.blur();return;}
    if(e.key==='Enter'&&!multiline&&!e.isComposing){e.preventDefault();node.blur();}
  });
  node.addEventListener('blur',()=>{
    const value=read();
    if(value||allowEmpty){
      if(value!==node.dataset.original){node.dataset.original=value;apply(value);}
    }
    else node.textContent=node.dataset.original;
  });
}
function paintEditToggle(){
  const b=$('editToggle');if(!b)return;
  b.replaceChildren(icon(editing?'check':'pencil'),el('span','',editing?'完成':'编辑'));
  b.setAttribute('aria-pressed',String(editing));
  b.title=editing?'完成编辑':'编辑内容';
}
function toggleEditing(){
  if(document.activeElement?.isContentEditable)document.activeElement.blur();
  editing=!editing;
  document.body.classList.toggle('editing',editing);
  paintEditToggle();
  render();
}
function initEdit(){
  const b=el('button','edit-toggle');b.id='editToggle';b.setAttribute('aria-label','编辑内容');b.onclick=toggleEditing;$('groupTools').append(b);paintEditToggle();
  document.addEventListener('keydown',e=>{if(e.defaultPrevented)return;if(e.key==='Escape'&&editing&&!liveCard&&$('comments').hidden){e.preventDefault();toggleEditing();}});
}
const pinnedNames='周末计划|手作工坊|读书角|晨间电台|海报小组|散步地图|小满|青团|白露|晴川|纸飞机|留声室|花园日记|拾光集|插画角|观影室|相册整理|南星|溪石|风铃|阿蓝|小柚|灯塔|云帆|浅墨|晚晴|米粒|小舟|春分|共享书架|画材交换|夏至|远山|纸上旅行|青禾|小桐|茶话会|木棉'.split('|');
const recentRows=[['春日市集','小满','摊位地图画好了，大家看下入口放哪边','10:47'],['手作工坊','青团','试印的两张明信片已经晾干了','10:25'],['插画联展','米粒','@小满 周日一起去挂画吗？','10:22','外部'],['午后放映室','晴川','这周五放映的短片选好了','10:12'],['街角读书会','白露','下次带一本喜欢的短篇集来吧','11:02'],['小满','小满','窗台那盆薄荷冒新叶了','10:05'],['周末散步','小舟','桥边集合，记得带水','08:04'],['活动提醒','日程助手','今天下午有一场纸艺分享','08:00','机器人'],['折叠的会话','消息助手','有 4 个会话有新消息','']];
const recentStart=groups.length,pinOnly=new Set();
const fillerTexts=['好的，收到。','晚点再聊。','嗯，先这样。'];
function addConversation(name,who,text,time){
  const i=groups.length;groups.push([name,name.slice(0,1),Object.values(colors)[i%Object.keys(colors).length],'',text]);
  if(!records[i]?.length)records[i]=text?[{who,text,time}]:[{who:isGroupChat(i)?'陈予':name,time:'09:30',text:fillerTexts[i%fillerTexts.length]}];
  return i;
}
function chatName(i){return groupPrefs[i]?.name||(!isGroupChat(i)&&people[groups[i][0]]?.name)||groups[i][0];}
function isGroupChat(i){const original=groups[i][0];return Boolean(groups[i][3])||(original.length>2&&!/通知|提醒|助手|折叠的会话/.test(original));}
function chatMark(i){const name=chatName(i);return name===groups[i][0]?groups[i][1]:name.slice(0,1);}
function chatFace(i){const photo=groupPrefs[i]?.photo||(!isGroupChat(i)?people[groups[i][0]]?.photo:'');if(!photo)return avatar(chatMark(i),groups[i][2]);const img=el('img','conversation-photo');img.src=photo;img.alt='';return img;}
function editChat(i,anchor){
  const p=openPanel(anchor,'编辑会话','manual'),input=el('input',''),file=el('input',''),line=el('div','profile-edit'),preview=el('div','edit-chat-face');let photo=groupPrefs[i]?.photo;
  input.value=chatName(i);input.setAttribute('aria-label','会话名称');file.type='file';file.accept='image/*';file.hidden=true;preview.append(chatFace(i));line.append(preview,input);
  const save=panelButton('确认',()=>{const name=input.value.trim();if(!name){input.focus();return;}groupPrefs[i]={...groupPrefs[i],name,photo};savePrefs();p.hidePopover();const pin=$('pins').querySelector(`[data-chat="${i}"]`);if(pin)paintPin(pin);threads();if(i===active){paintChatHeader(i);$('compose').placeholder='发送给 '+name;}});
  save.className='profile-confirm';p.querySelector('.panel-title').append(save);input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)save.click();};
  file.onchange=async()=>{if(!file.files[0])return;save.disabled=true;try{photo=await cropAvatar(file.files[0]);const img=el('img','conversation-photo');img.src=photo;preview.replaceChildren(img);}catch{preview.textContent='图片无效';}finally{save.disabled=false;}};
  p.append(line,file,panelButton('上传图片',()=>file.click()),panelButton('取消',()=>p.hidePopover()));p.style.top=Math.min(anchor.getBoundingClientRect().bottom+6,innerHeight-p.offsetHeight-6)+'px';input.select();
}
function paintPin(pin){const i=Number(pin.dataset.chat);pin.title=chatName(i)+' · 右键编辑';pin.replaceChildren(chatFace(i),el('span','',chatName(i)));}
function paintChatHeader(i){
  const node=$('groupIcon');node.classList.remove('editable-face');node.onclick=null;node.title='';
  const photo=groupPrefs[i]?.photo||(!isGroupChat(i)?people[groups[i][0]]?.photo:'');
  if(photo){const img=el('img','face-photo');img.src=photo;img.alt='';node.replaceChildren(img);}
  else{node.textContent=chatMark(i);node.style.setProperty('--tint',groups[i][2]);}
  if(editing){node.classList.add('editable-face');node.title='点击更换头像';node.onclick=()=>chooseFace(photo=>setChatPhoto(i,photo));}
  const span=el('span','chat-title',chatName(i));
  if(editing)makeEditable(span,value=>{groupPrefs[i]={...groupPrefs[i],name:value};savePrefs();threads();const pin=$('pins').querySelector(`[data-chat="${i}"]`);if(pin)paintPin(pin);setTimeout(()=>{if(active===i){paintChatHeader(i);$('compose').placeholder='发送给 '+value;}},0);});
  $('name').replaceChildren(span);
}
recentRows.forEach(([name,who,text,time])=>addConversation(name,who,text,time));
groups[recentStart+1][3]='周六下午试做明信片，纸和印泥都在靠窗的桌上。';
pinnedNames.forEach((name,tile)=>{const existing=tile===1?recentStart+1:tile===6?recentStart+5:-1,i=existing<0?addConversation(name,'','',''):existing;
  if(existing<0)pinOnly.add(i);
  const pin=el('button','pin');pin.dataset.chat=i;paintPin(pin);pin.onclick=()=>select(i);pin.oncontextmenu=e=>{e.preventDefault();editChat(i,pin);};$('pins').append(pin);
});
for(let i=0;i<groups.length;i++)if(!records[i]?.length){const text=groups[i][4];records[i]=[{who:isGroupChat(i)?'陈予':groups[i][0],time:text?'11:42':'09:30',text:text||fillerTexts[i%fillerTexts.length]}];}
const fold=el('button','pin-fold');$('pins').after(fold);
function foldPins(on){$('pins').classList.toggle('folded',on);fold.textContent=on?'▼ 展开':'▲ 收起';fold.setAttribute('aria-expanded',String(!on));}
fold.onclick=()=>foldPins(!$('pins').classList.contains('folded'));foldPins(true);
const sections=['消息','知识问答','日历','云文档','多维表格','工作台','通讯录','收藏','视频会议','任务','飞行社','汇报','审批','近期下载'];
let section='消息';
function showSection(name) {
  section=name;channel='';render();
}
sections.forEach((name,i)=>{
  const row=i===13?$('downloads'):el('button','navrow');row.title=name;
  const symbol=el('i','rail-icon');symbol.style.backgroundPositionY=-18*i+'px';row.append(symbol,el('span','',name));
  if (!i) row.append(el('small','badge','478'));
  if (i===12) $('nav').append(el('hr',''));
  if (i<13) $('nav').append(row);
  row.onclick=()=>showSection(name);
});
const wecomIcons=['messages-square','circle-help','calendar-days','folder-open','table-2','grid-2x2','contact-round','star','video','list-checks','radio','chart-no-axes-column','badge-check'];
for (const [name,id] of [['精选','layout-grid'],['推荐','sparkles'],['关注','contact']]) {
  const row=el('button','');row.dataset.channel=name;row.append(icon(id),el('span','',name));$('shortcuts').append(row);
  row.onclick=()=>{section='消息';channel=name;$('shortcuts').hidePopover();render();};
}
const menu=$('shortcuts'),more=$('more');document.body.append(menu);
const sourceAction=el('button','');sourceAction.append(icon('settings-2'),'内容来源');sourceAction.onclick=()=>{menu.hidePopover();editProfile();};menu.append(sourceAction);
for(const [key,name,glyph] of [['chat','飞书外观','panels-top-left'],['code','Codex','square-terminal'],['wecom','企业微信','messages-square']]){
  const b=el('button','');b.dataset.mode=key;b.append(icon(glyph),name);menu.append(b);b.onclick=()=>{menu.hidePopover();if(b.getAttribute('aria-pressed')==='true')return;if(!writeValue('desk-mode',key))return;if(window.deskClient?.reload)window.deskClient.reload();else location.reload();};
}
const commentsAction=el('button','');commentsAction.append(icon('message-circle'),'讨论');menu.append(commentsAction);commentsAction.onclick=()=>{menu.hidePopover();if($('comments').hidden)$('shares').click();else closeComments();};
const realFeishu=el('button','');realFeishu.title='打开飞书客户端 (F8)';realFeishu.append(icon('external-link'),'打开飞书客户端');menu.append(realFeishu);realFeishu.onclick=()=>{menu.hidePopover();window.deskClient?.openFeishu?.(false);};
window.deskClient?.onClosePreview?.(()=>coverUp());
document.addEventListener('keydown',e=>{if (!code && e.ctrlKey && e.key.toLowerCase()==='k'){e.preventDefault();showSection('消息');$('query').focus();}});
document.addEventListener('keydown',e=>{if(e.defaultPrevented)return;if(e.key==='Escape'&&(liveCard||!$('comments').hidden)){e.preventDefault();coverUp();}});
function threads() {
  $('threads').replaceChildren();
  const order=groups.map((_,i)=>i);order.push(...order.splice(0,recentStart));
  order.forEach(i=>{const g=groups[i];
    if (!code && !chatName(i).includes($('query').value.trim())) return;
    if (!code && pinOnly.has(i) && i!==active && !$('query').value.trim()) return;
    const last=records[i].at(-1);if(!last && i!==active && !$('query').value.trim())return;
    const row=el('button','thread'+(i===active?' selected':'')),info=el('div',''),tag=recentRows[i-recentStart]?.[4],face=chatFace(i);
    info.append(el('time','',last?.time),el('span','',chatName(i)));if(tag)info.append(el('em','thread-tag',tag));info.append(el('small','',last?personName(last.who)+'：'+(last.url?'[内容分享]':last.text):''));
    if(editing){face.classList.add('editable-face');face.title='点击更换头像';face.onclick=e=>{e.stopPropagation();chooseFace(photo=>setChatPhoto(i,photo));};}
    row.append(face,info);row.title=chatName(i)+' · 右键编辑';row.onclick=()=>select(i);row.oncontextmenu=e=>{e.preventDefault();editChat(i,row);};$('threads').append(row);
  });
}
function setCaption(){$('recent').textContent=code?'Workspaces':wecom?'最近会话':'近期会话';}
function render() {
  refreshHeader();
  sourceAction.style.display=code?'':'none';
  for(const b of menu.querySelectorAll('[data-channel]')){b.style.display=feeds[b.dataset.channel]?'':'none';b.querySelector('span').textContent=source==='小红书'?'发现':b.dataset.channel;}
  closeComments();
  liveCard=null;
  document.body.classList.toggle('code',code);document.body.classList.toggle('wecom',wecom);
  const skin=code?'code':wecom?'wecom':'chat';
  document.title=skin==='code'?'Codex':skin==='wecom'?'企业微信':'消息 · 工作空间';
  window.deskClient?.setTitleBarOverlay?.(skin==='code'?'#ffffff':skin==='wecom'?'#f4f5f5':'#e8edf7',wecom?'#333a37':'#444c59');
  const search=$('query').closest('.search');if(wecom)$('inboxTitle').after(search);else document.querySelector('.profile').after(search);
  document.querySelectorAll('#nav .navrow').forEach(row=>{const old=row.querySelector('.rail-icon'),index=sections.indexOf(row.title);if(wecom&&old)old.replaceWith(icon(wecomIcons[index]));else if(!wecom&&row.querySelector('.glyph')){const symbol=el('i','rail-icon');symbol.style.backgroundPositionY=-18*index+'px';row.querySelector('.glyph').replaceWith(symbol);}});
  $('inboxTitle').textContent=code?'Codex':wecom?'企业微信':'消息';
  setCaption();
  if(wecom)search.after(more);else (code?$('inboxTitle'):document.querySelector('.profile')).append(more);
  menu.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===(code?'code':wecom?'wecom':'chat'))));
  const other=section!=='消息';document.body.classList.toggle('section-open',other);$('section').hidden=!other;
  document.querySelectorAll('.navrow').forEach(n=>{n.classList.toggle('current',n.title===section);n.setAttribute('aria-pressed',String(n.title===section));});
  if (other) {
    $('history').replaceChildren();$('section').querySelector('h2').textContent=section;const pane=$('sectionBody');pane.replaceChildren();
    if (section==='通讯录'||section==='工作台') {
      const entries=section==='通讯录'?['陈予','周禾']:['云文档','多维表格','日历','任务','审批'];
      entries.forEach(name=>{const b=el('button','section-link',name);pane.append(b);b.onclick=()=>{if(section==='通讯录'){section='消息';select(groups.findIndex(g=>g[0]===name));}else showSection(name);};});
    } else {
      const empty={'知识问答':'暂无问答记录','日历':'今天没有日程','云文档':'暂无文档','多维表格':'暂无数据表','收藏':'暂无收藏','视频会议':'暂无会议记录','任务':'没有待办任务','飞行社':'暂无动态','汇报':'暂无汇报','审批':'没有待处理的审批','近期下载':'暂无下载记录'};
      pane.append(el('p','section-empty',empty[section]));
    }
    return;
  }
  if(code){renderDev();return;}
  const g=groups[active];paintChatHeader(active);$('members').textContent=isGroupChat(active)?'群聊':'';
  drawNotice();
  $('compose').placeholder='发送给 '+chatName(active);threads();
  $('pins').querySelectorAll('.pin').forEach(paintPin);
  const history=$('history');history.replaceChildren();if(!wecom)history.append(el('div','message-divider','新消息'));
  const chatIndex=active;
  const earlier=(discussions[chatIndex]||[]).map(([who,text,ack],i)=>({who,text,ack,time:'11:'+String(34+i*2),discussionIndex:i}));
  const stored=records[chatIndex].map((msg,i)=>({...msg,recordIndex:i}));
  const patchText=(msg,value)=>{
    if(msg.discussionIndex!==undefined){discussions[chatIndex][msg.discussionIndex][1]=value;saveDiscussions();}
    else{records[chatIndex][msg.recordIndex].text=value;saveRecords();}
    threads();
  };
  const removeMessage=msg=>{
    if(msg.discussionIndex!==undefined){discussions[chatIndex].splice(msg.discussionIndex,1);saveDiscussions();}
    else{records[chatIndex].splice(msg.recordIndex,1);saveRecords();}
    const top=history.scrollTop;render();history.scrollTop=top;
  };
  for (const msg of [...earlier,...stored].filter(m=>!(channel && m.url==='https://www.douyin.com/'))) {
    const row=el('article','message'),content=el('div',''),sender=el('div','sender'),face=personFace(msg.who);
    sender.append(personLabel(msg.who),el('time','',msg.time));content.append(sender);
    if(editing){face.classList.add('editable-face');face.title='点击更换头像';face.onclick=()=>chooseFace(photo=>setPersonPhoto(msg.who,photo));}
    row.append(face,content);
    if (msg.url) {
      const card=el(editing?'div':'button','card'),poster=el('div','poster'),play=el('span','play'),foot=el('div','cardfoot'),title=el('strong','',msg.text);
      const url=msg.url===sources.抖音.账号?sources.抖音.推荐:msg.url===sources.小红书.账号?sources.小红书.推荐:msg.url,note=isNote(url);play.append(icon(note?'book-open':'play'));poster.append(play);foot.append(icon('link'),document.createTextNode(note?'小红书 · 笔记分享':'抖音 · 视频分享'));
      if(editing)makeEditable(title,value=>patchText(msg,value));
      card.append(poster,title,foot);if(!editing)card.onclick=()=>{card.hidden=true;content.classList.add('media-content');openMedia(content,url,'播放');};content.append(card);
    } else {
      const bubble=richBubble(msg);content.append(bubble);
      if(editing){const span=bubble.querySelector('.bubble-text');if(span)makeEditable(span,value=>patchText(msg,value));}
    }
    if(editing){const del=el('button','msg-delete');del.title='删除消息';del.setAttribute('aria-label',del.title);del.append(icon('trash-2'));del.onclick=()=>removeMessage(msg);row.append(del);}
    history.append(row);
  }
  if (channel) {
    const who=channel==='账号'?'我':isGroupChat(active)?'周禾':g[0],row=el('article','message'),content=el('div','media-content');
    const sender=el('div','sender',who);sender.append(el('time','',new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})));
    content.append(sender);row.append(personFace(who),content);history.append(row);
    openMedia(content,feeds[channel],channel);
  }
  history.scrollTop=history.scrollHeight;
}
$('query').oninput=()=>{if(section!=='消息') showSection('消息');else threads();};
function closeComments(){document.body.classList.remove('reading-comments');$('comments').hidden=true;$('comments').replaceChildren();}
function coverUp(){if(liveCard){channel='';render();}else closeComments();}
$('tabTitle').onclick=closeComments;
$('shares').onclick=async()=>{
  const pane=$('comments'),state=el('div','date','正在加载讨论…');pane.replaceChildren(state);pane.hidden=false;document.body.classList.add('reading-comments');
  const guest=liveCard?.querySelector('webview');
  if(guest?.partition==='persist:xhs'){state.textContent='内容详情中可查看讨论';const back=panelButton('收起讨论',closeComments);state.append(back);return;}
  if(!guest || !liveCard.matches('.resizable.ready')){state.textContent='请先打开一条分享内容';return;}
  try {
    const {video,rows:result,end}=await guest.executeJavaScript(`(${readVideoComments})()`);
    if(!state.isConnected) return;
    if(!result.length){state.textContent='暂无讨论';return;}
    const header=el('div','comment-heading'),sort=el('div','comment-sort'),list=el('div','comment-list');
    const count=el('small',''),nextPage=el('button','comment-next',end?'没有更多内容了':'加载更多内容');nextPage.disabled=!!end;
    header.append(el('strong','','讨论'),count,sort);pane.replaceChildren(header,list,nextPage);
    const message=({who,photo,text,time,likes})=>{const row=el('article','message'),body=el('div',''),sender=el('div','sender',who),face=avatar(who.slice(0,1),'#788fa9');
      if(photo){const img=el('img','');img.src=photo;img.alt='';face.append(img);}sender.append(el('time','',time));body.append(sender,el('div','bubble',text));row.append(face,body);
      if(likes){const count=el('small','comment-likes');count.title=`${likes} 人点赞`;count.append(icon('heart'),likes);body.append(count);}return row;};
    const makeEntry=item=>{const row=el('section','comment-thread'),branch=el('div','comment-branch'),toggle=el('button','comment-toggle'),more=el('button','comment-toggle');
      row.append(message(item),toggle,branch);let opened=false;
      function draw(){toggle.hidden=!item.replies.length && !item.more;toggle.textContent=opened?'收起回复':item.replies.length?`展开 ${item.replies.length} 条回复`:item.more;toggle.setAttribute('aria-expanded',String(opened));branch.hidden=!opened;branch.replaceChildren(...item.replies.map(message));if(item.more){more.textContent=item.more;branch.append(more);}}
      async function load(){toggle.disabled=true;more.disabled=true;const trigger=opened?more:toggle;trigger.textContent='正在加载回复…';try{const next=await guest.executeJavaScript(`(${readVideoComments})(${JSON.stringify(item.id)},${JSON.stringify(video)})`);const updated=next.rows.find(r=>r.id===item.id);if(!updated) throw Error();item=updated;opened=true;draw();}catch{trigger.textContent='回复加载失败，重试';}finally{toggle.disabled=false;more.disabled=false;}}
      toggle.onclick=()=>{if(!opened&&!item.replies.length)return load();opened=!opened;draw();};more.onclick=load;draw();return {row,score:item.score};};
    const entries=new Map(result.map(item=>[item.id,makeEntry(item)]));let order;
    function paint(){const items=[...entries.values()];if(order==='高赞')items.sort((a,b)=>b.score-a.score);list.replaceChildren(...items.map(item=>item.row));count.textContent=`已加载 ${entries.size} 条`;}
    nextPage.onclick=async()=>{nextPage.disabled=true;nextPage.textContent='正在加载…';try{
      const next=await guest.executeJavaScript(`(${readVideoComments})(null,${JSON.stringify(video)},${JSON.stringify([...entries.keys()])})`);
      if(!nextPage.isConnected)return;
      for(const item of next.rows)if(!entries.has(item.id)) entries.set(item.id,makeEntry(item));
      paint();nextPage.textContent=next.end?'没有更多内容了':'加载更多内容';nextPage.disabled=!!next.end;
    }catch{nextPage.textContent='未读到新内容，点击重试';nextPage.disabled=false;}};
    for(const label of ['推荐','高赞']){const b=el('button','',label);b.title=label==='高赞'?'按热度排序':'按分享顺序';sort.append(b);b.onclick=()=>{
      for(const item of sort.children) item.setAttribute('aria-pressed',String(item===b));
      order=label;paint();pane.scrollTop=0;
    };}sort.firstChild.click();
  }catch{if(state.isConnected) state.textContent='讨论未能加载，点击讨论重试';}
};
document.querySelector('form').onsubmit=e=>{
  e.preventDefault();const input=$('compose'), text=input.value.trim();if (!text) return;
  const matched=text.match(/https?:\/\/(?:(?:(?:www|v|m)\.)?douyin\.com|(?:www\.)?xiaohongshu\.com|xhslink\.com)\/[A-Za-z0-9/?&=_%#.+~-]*/i)?.[0],link=matched?.replace(/^http:/i,'https:');
  if(code){(devNotes[devIndex]??=[]).push({text,url:link});saveNotes();channel='';input.value='';render();return;}
  records[active].push({who:'我',time:new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'}),text:link?(text.replace(matched,'').trim()||'分享了一条链接'):text,url:link});
  saveRecords();input.value='';channel='';render();input.focus();
};
initHeader();initConversation();initEdit();initDev();render();
