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
  const project=el('details','dev-project'),label=el('summary',''),projectLabel=el('span','dev-project-label',devProject);label.append(icon('folder'),projectLabel);project.open=true;project.append(label);$('threads').append(project);
  const tabs=$('devTabs');tabs.replaceChildren();
  devTasks.forEach(([name],i)=>{for(const [parent,cls] of [[project,'thread'],[tabs,'dev-tab']]){const row=el('button',cls+(devIndex===i?' selected':''));row.append(icon(parent===tabs?'command':'circle'),el('span','thread-label',name));row.setAttribute('aria-current',String(devIndex===i));row.onclick=()=>{if(i===devIndex)return;devIndex=i;channel='';$('compose').value='';render();};parent.append(row);}});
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
function tintIcon(name,color){
  const i=el('i','tint-icon');i.style.background=color;i.style.mask=`url('${iconUrl(name)}') center no-repeat`;i.style.maskSize='contain';return i;
}
function sectionTabs(labels,initial,onPick){
  const bar=el('div','sec-tabs');
  for(const label of labels){
    const b=el('button','',label);b.type='button';b.setAttribute('aria-pressed',String(label===initial));bar.append(b);
    b.onclick=()=>{for(const other of bar.children)other.setAttribute('aria-pressed',String(other===b));onPick(label);};
  }
  return bar;
}
function secCard(title,extra){
  const card=el('section','sec-card');
  if(title){const head=el('h3','',title);if(extra)head.append(extra);card.append(head);}
  return card;
}
function secRow(iconName,tint,name,meta,extra){
  const row=el('div','sec-row'),tile=el('span','sec-tile');tile.append(tintIcon(iconName,tint));
  const body=el('div','sec-row-main');body.append(el('strong','',name),el('small','',meta));
  row.append(tile,body);if(extra)row.append(extra);return row;
}
function renderSectionBody(pane){
  const title=section;
  if(title==='日历'){
    const today=new Date();today.setHours(0,0,0,0);
    const y=today.getFullYear(),m=today.getMonth(),key=d=>`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    const events=new Map();
    events.set(key(today),[
      {time:'10:00',end:'11:00',name:'设计稿同步评审',place:'会议室 3A',people:['陈予','林夏','许言'],tone:'blue'},
      {time:'14:30',end:'15:00',name:'迭代进度周会',place:'飞书视频会议',people:['产品设计小组'],tone:'green'},
      {time:'16:00',end:'16:30',name:'1:1 沟通',place:'线上会议',people:['许言'],tone:'amber'}
    ]);
    for(const [offset,ev] of [[1,{time:'11:00',end:'11:30',name:'交互走查',place:'会议室 2B',people:['陈予','林夏'],tone:'blue'}],[2,{time:'15:00',end:'16:00',name:'用户访谈复盘',place:'会议室 3A',people:['许言','陆宁'],tone:'green'}],[5,{time:'10:30',end:'11:30',name:'设计分享会',place:'飞书视频会议',people:['产品设计小组'],tone:'amber'}]]){
      const d=new Date(y,m,today.getDate()+offset);if(d.getMonth()===m)events.set(key(d),(events.get(key(d))||[]).concat(ev));
    }
    let selected=today;
    const wrap=el('div','sec-grid sec-cal'),cal=secCard(''),agenda=secCard('');
    const head=el('div','cal-head'),reset=el('button','cal-today','今天');reset.type='button';reset.onclick=()=>{selected=today;paintCal();};
    head.append(el('strong','',`${y} 年 ${m+1} 月`),reset);
    const week=el('div','cal-week');for(const w of ['一','二','三','四','五','六','日'])week.append(el('span','',w));
    const grid=el('div','cal-grid');cal.append(head,week,grid);wrap.append(cal,agenda);
    function paintCal(){
      grid.replaceChildren();
      const first=new Date(y,m,1),lead=(first.getDay()+6)%7,days=new Date(y,m+1,0).getDate(),prevDays=new Date(y,m,0).getDate();
      for(let i=0;i<lead;i++)grid.append(el('span','cal-day muted',String(prevDays-lead+i+1)));
      for(let day=1;day<=days;day++){
        const d=new Date(y,m,day),cell=el('button','cal-day',String(day));cell.type='button';
        if(d.getTime()===today.getTime())cell.classList.add('today');
        if(d.getTime()===selected.getTime())cell.classList.add('selected');
        if(events.has(key(d)))cell.classList.add('has-event');
        cell.onclick=()=>{selected=d;paintCal();};grid.append(cell);
      }
      const rest=(7-(lead+days)%7)%7;for(let i=1;i<=rest;i++)grid.append(el('span','cal-day muted',String(i)));
      agenda.replaceChildren(el('h3','',`${selected.getMonth()+1} 月 ${selected.getDate()} 日 · 星期${'日一二三四五六'[selected.getDay()]}`));
      const list=events.get(key(selected))||[];
      if(!list.length){const empty=el('div','sec-empty');empty.append(tintIcon('calendar-check','#a0a8b4'),el('span','','当天暂无日程'));agenda.append(empty);return;}
      for(const ev of list){
        const row=el('div','cal-event'),time=el('div','cal-time');time.append(el('strong','',ev.time),el('small','',`至 ${ev.end}`));
        const info=el('div','cal-event-main');info.append(el('strong','',ev.name));
        const meta=el('div','cal-meta');meta.append(tintIcon('map-pin','#8a94a3'),el('span','',ev.place),tintIcon('users','#8a94a3'),el('span','',ev.people.join('、')));
        info.append(meta);row.append(time,el('i','cal-bar '+(ev.tone||'blue')),info);agenda.append(row);
      }
    }
    paintCal();pane.append(wrap);return;
  }
  if(title==='通讯录'){
    const wrap=el('div','sec-grid sec-two'),contacts=secCard('最近联系'),chats=secCard('我的群组');
    for(const [who,role,idx] of [['陈予','产品设计 · 交互',2],['周禾','研发 · 客户端',5],['小满','运营 · 内容',groups.findIndex(g=>g[0]==='小满')]]){
      if(idx<0)continue;
      const row=el('button','sec-row sec-contact');row.type='button';const body=el('div','sec-row-main');body.append(el('strong','',personName(who)),el('small','',role));
      row.append(personFace(who),body,icon('message-square'));row.onclick=()=>{section='消息';select(idx);};contacts.append(row);
    }
    for(const [idx,count] of [[1,'8 人'],[4,'23 人'],[3,'12 人'],[7,'6 人'],[0,'15 人']]){
      const row=el('button','sec-row sec-contact');row.type='button';const body=el('div','sec-row-main');body.append(el('strong','',chatName(idx)),el('small','',`${count} · 群聊`));
      row.append(chatFace(idx),body,icon('message-square'));row.onclick=()=>{section='消息';select(idx);};chats.append(row);
    }
    wrap.append(contacts,chats);pane.append(wrap);return;
  }
  if(title==='云文档'){
    const sets={
      '最近访问':[
        {icon:'file-text',tint:'#3370ff',name:'产品设计规范 v2.3',meta:'我的空间 · 我 · 今天 10:24'},
        {icon:'table-2',tint:'#00a870',name:'迭代排期（12 月）',meta:'产品设计小组 · 许言 · 今天 09:12'},
        {icon:'file-pen-line',tint:'#7f5bea',name:'交互走查清单',meta:'我的空间 · 我 · 昨天 18:02'},
        {icon:'file-text',tint:'#3370ff',name:'用户访谈记录',meta:'灵感收集 · 林夏 · 12-15'},
        {icon:'presentation',tint:'#e77c21',name:'设计分享会材料',meta:'产品设计小组 · 陈予 · 12-14'}
      ],
      '我的空间':[
        {icon:'file-text',tint:'#3370ff',name:'产品设计规范 v2.3',meta:'我 · 今天 10:24'},
        {icon:'file-pen-line',tint:'#7f5bea',name:'交互走查清单',meta:'我 · 昨天 18:02'},
        {icon:'file-text',tint:'#3370ff',name:'个人周报（12 月）',meta:'我 · 12-14'}
      ],
      '共享给我':[
        {icon:'table-2',tint:'#00a870',name:'迭代排期（12 月）',meta:'许言 共享 · 可编辑 · 今天 09:12'},
        {icon:'presentation',tint:'#e77c21',name:'设计分享会材料',meta:'陈予 共享 · 可查看 · 12-14'},
        {icon:'file-text',tint:'#3370ff',name:'用户访谈记录',meta:'林夏 共享 · 可评论 · 12-15'}
      ]
    };
    const list=el('div','sec-list'),draw=key=>list.replaceChildren(...sets[key].map(doc=>secRow(doc.icon,doc.tint,doc.name,doc.meta)));
    pane.append(sectionTabs(['最近访问','我的空间','共享给我'],'最近访问',draw),list);draw('最近访问');return;
  }
  if(title==='多维表格'){
    const card=el('div','sec-table-card'),head=el('div','sec-table-head'),titleBox=el('div','');
    titleBox.append(el('strong','','设计交付跟踪'),el('small','','共 5 条记录'));
    const view=el('span','sec-view');view.append(tintIcon('table-2','#64748b'),'表格视图');head.append(titleBox,view);
    const table=el('table','sec-table'),thead=el('thead',''),tbody=el('tbody',''),tr=el('tr','');
    for(const h of ['事项','负责人','状态','截止日期'])tr.append(el('th','',h));thead.append(tr);
    const statusCls={'已完成':'done','进行中':'doing','待开始':'todo','阻塞':'blocked'};
    for(const [task,who,status,due] of [['首页视觉稿走查','林夏','已完成','12-15'],['交互稿标注补齐','许言','进行中','12-17'],['组件库整理','陈予','进行中','12-19'],['动效规范初稿','陆宁','待开始','12-22'],['发布前回归检查','周禾','阻塞','12-23']]){
      const line=el('tr',''),cell=el('td','');cell.append(el('span','sec-status '+statusCls[status],status));
      line.append(el('td','',task),el('td','',who),cell,el('td','',due));tbody.append(line);
    }
    table.append(thead,tbody);card.append(head,table);pane.append(card);return;
  }
  if(title==='工作台'){
    const grid=el('div','sec-apps');
    for(const [name,glyph,tint] of [['云文档','folder-open','#3370ff'],['多维表格','table-2','#00a870'],['日历','calendar-days','#3370ff'],['任务','list-checks','#e77c21'],['审批','badge-check','#7f5bea'],['视频会议','video','#00a6a6'],['汇报','chart-no-axes-column','#e2564a'],['知识问答','circle-help','#3370ff'],['收藏','star','#e7a521'],['通讯录','contact-round','#4c9293']]){
      const b=el('button','sec-app');b.type='button';const tile=el('span','sec-tile');tile.append(tintIcon(glyph,tint));b.append(tile,el('span','',name));b.onclick=()=>showSection(name);grid.append(b);
    }
    pane.append(grid);return;
  }
  if(title==='任务'){
    const items=[['完成侧栏折叠后的走查','今天 18:00 · 产品设计小组','高',false],['更新产品设计规范 v2.3','明天 12:00 · 我的空间','中',false],['整理访谈记录并归档','12-19 · 灵感收集','中',false],['确认周五分享会议程','12-18 · 产品设计小组','低',false],['补齐交互稿标注','已完成 · 12-16','低',true]];
    const card=secCard('我负责的'),hint=el('small','sec-hint','');
    card.querySelector('h3').append(hint);
    const sync=()=>{hint.textContent=`${items.filter(t=>!t[3]).length} 项待办`;};
    for(const t of items){
      const row=el('div','sec-task'+(t[3]?' done':'')),check=el('button','sec-check');check.type='button';check.setAttribute('aria-pressed',String(t[3]));check.setAttribute('aria-label','切换完成状态');check.append(icon('check'));
      const body=el('div','sec-task-main');body.append(el('strong','',t[0]),el('small','',t[1]));
      const pri=el('span','sec-pri'+(t[2]==='高'?' high':t[2]==='中'?' mid':''),t[2]);
      check.onclick=()=>{t[3]=!t[3];row.classList.toggle('done',t[3]);check.setAttribute('aria-pressed',String(t[3]));sync();};
      row.append(check,body,pri);card.append(row);
    }
    sync();pane.append(card);return;
  }
  if(title==='审批'){
    const sets={
      '待我处理':[
        ['calendar-days','#3370ff','请假申请','陈予 · 12-17 09:20 · 年假 1 天','待处理','pending'],
        ['file-key','#7f5bea','云文档权限申请','林夏 · 12-16 17:45 · 编辑权限','待处理','pending'],
        ['receipt','#00a870','差旅报销','周禾 · 12-16 11:08 · ¥486.00','待处理','pending']
      ],
      '我发起的':[
        ['shopping-cart','#e77c21','设计资源采购申请','我 · 12-15 14:10 · ¥1,280.00','已通过','done'],
        ['monitor','#3370ff','测试设备借用','我 · 12-11 10:30 · 2 台','已通过','done'],
        ['video','#00a6a6','外部会议申请','我 · 12-09 16:02 · 12-12 14:00','已驳回','rejected']
      ]
    };
    const list=el('div','sec-list'),draw=key=>list.replaceChildren(...sets[key].map(([glyph,tint,name,meta,status,cls])=>secRow(glyph,tint,name,meta,el('span','sec-status '+cls,status))));
    pane.append(sectionTabs(['待我处理','我发起的'],'待我处理',draw),list);draw('待我处理');return;
  }
  if(title==='视频会议'){
    const list=el('div','sec-list');
    for(const [day,meetings] of [['今天',[['14:30','迭代进度周会','许言 发起 · 产品设计小组','30 分钟']]],['明天',[['10:00','设计稿评审','陈予 发起 · 产品设计小组','1 小时'],['15:00','用户访谈复盘','许言 发起 · 林夏、陆宁','45 分钟']]]]){
      list.append(el('div','sec-group-label',day));
      for(const [time,name,meta,len] of meetings){
        const row=el('div','sec-meeting'),tm=el('div','sec-meeting-time');tm.append(el('strong','',time),el('small','',len));
        const body=el('div','sec-meeting-main');body.append(el('strong','',name),el('small','',meta));
        row.append(tm,body,el('span','sec-status doing','视频会议'));list.append(row);
      }
    }
    pane.append(list);return;
  }
  if(title==='收藏'){
    const list=el('div','sec-list');
    for(const [glyph,tint,name,meta] of [['message-square','#3370ff','交互稿更新了，下午一起过一下。','产品设计小组 · 陈予 · 12-16'],['file-text','#00a870','产品设计规范 v2.3','云文档 · 我 · 12-15'],['link','#7f5bea','分享一条设计灵感：留白与层级','灵感收集 · 林夏 · 12-13'],['table-2','#e77c21','迭代排期（12 月）','多维表格 · 许言 · 12-12']])list.append(secRow(glyph,tint,name,meta));
    pane.append(list);return;
  }
  if(title==='知识问答'){
    const box=el('div','sec-qa'),search=el('label','sec-qa-search'),input=el('input','');
    input.placeholder='搜索知识库，或直接输入问题';input.setAttribute('aria-label','搜索知识库');search.append(icon('search'),input);
    const list=el('div','sec-list');
    for(const [q,tag,a] of [['新成员入职需要开通哪些权限？','入职指引','默认开通云文档、日历和任务权限；研发同事由直属负责人额外提交代码仓库与测试环境权限申请。'],['如何申请云文档的编辑权限？','权限申请','在文档右上角点击分享，添加需要协作的同事并设置为可编辑；跨部门文档需要文档所有者确认。'],['设计稿交付前需要完成哪些检查？','设计流程','确认标注与切图已更新、交互状态齐全、文案经过校对，并在走查清单中完成自检。'],['访客如何加入视频会议？','会议','由会议发起人开启“允许访客加入”，访客通过会议链接填写姓名后即可进入等候室。']]){
      const item=el('details','sec-faq'),sum=el('summary','');sum.append(el('strong','',q),el('span','sec-pill',tag));item.append(sum,el('p','',a));list.append(item);
    }
    input.oninput=()=>{const q=input.value.trim();for(const item of list.children)item.hidden=!item.textContent.includes(q);};
    box.append(search,list);pane.append(box);return;
  }
  if(title==='飞行社'){
    const feed=el('div','sec-feed');
    for(const [who,time,text,likes,replies] of [['林夏','2 小时前','分享了一组新的界面配色尝试，整体降低了蓝色饱和度，欢迎拍砖。',12,4],['陆宁','昨天 18:40','周五技术分享的 PPT 已经传到云文档，感兴趣的同学可以提前看看。',8,2],['青团','昨天 15:10','周末手作工坊还有 3 个名额，想来的同学在群里说一声。',15,6]]){
      const post=el('article','sec-post'),body=el('div','sec-post-main'),head=el('div','sec-post-head');head.append(el('strong','',who),el('small','',time));
      const acts=el('div','sec-post-actions'),like=el('span',''),talk=el('span','');like.append(icon('heart'),String(likes));talk.append(icon('message-circle'),String(replies));
      acts.append(like,talk);body.append(head,el('p','',text),acts);post.append(personFace(who),body);feed.append(post);
    }
    pane.append(feed);return;
  }
  if(title==='汇报'){
    const list=el('div','sec-list');
    for(const [glyph,tint,name,meta,status,cls] of [['file-text','#3370ff','设计组周报（12.14–12.18）','林夏 · 提交于 12-17 18:20','已提交','done'],['file-text','#7f5bea','产品设计小组周报（12.14–12.18）','陈予 · 提交于 12-17 17:05','已提交','done'],['file-text','#e77c21','我的周报（12.14–12.18）','我 · 尚未提交','待填写','pending'],['file-text','#00a870','用户访谈复盘汇报','许言 · 提交于 12-16 15:30','已查看','done']])list.append(secRow(glyph,tint,name,meta,el('span','sec-status '+cls,status)));
    pane.append(list);return;
  }
  if(title==='近期下载'){
    const list=el('div','sec-list');
    for(const [glyph,tint,name,meta] of [['file-text','#e2564a','产品设计规范 v2.3.pdf','来自 云文档 · 2.4 MB · 今天 10:26'],['file-spreadsheet','#00a870','交互走查清单.xlsx','来自 云文档 · 156 KB · 昨天 18:05'],['file-archive','#e7a521','设计稿标注包.zip','来自 产品设计小组 · 48.2 MB · 12-15'],['file-audio','#7f5bea','用户访谈录音.m4a','来自 灵感收集 · 12.8 MB · 12-14']])list.append(secRow(glyph,tint,name,meta));
    pane.append(list);return;
  }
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
const sourceAction=el('button','');sourceAction.append(icon('settings-2'),'内容来源');sourceAction.onclick=()=>{menu.hidePopover();editProfile();};
menu.append(sourceAction,el('hr',''),el('div','menu-label','外观'));
for(const [key,name,glyph] of [['chat','飞书外观','panels-top-left'],['code','Codex','square-terminal'],['wecom','企业微信','messages-square']]){
  const b=el('button','');b.dataset.mode=key;const check=icon('check');check.classList.add('menu-check');b.append(icon(glyph),el('span','',name),check);menu.append(b);b.onclick=()=>{menu.hidePopover();if(b.getAttribute('aria-pressed')==='true')return;if(!writeValue('desk-mode',key))return;if(window.deskClient?.reload)window.deskClient.reload();else location.reload();};
}
const commentsAction=el('button','');commentsAction.append(icon('message-circle'),'讨论');menu.append(el('hr',''),commentsAction);commentsAction.onclick=()=>{menu.hidePopover();if($('comments').hidden)$('shares').click();else closeComments();};
const realFeishu=el('button','');realFeishu.title='打开飞书客户端 (F8)';realFeishu.append(icon('external-link'),el('span','','打开飞书客户端'),el('span','menu-hint','F8'));menu.append(realFeishu);realFeishu.onclick=()=>{menu.hidePopover();window.deskClient?.openFeishu?.(false);};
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
    renderSectionBody(pane);$('section').scrollTop=0;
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
function commentState(title,desc,action){
  const box=el('div','comments-state');box.append(icon('message-circle'),el('strong','',title));
  if(desc)box.append(el('p','',desc));
  if(action){const b=el('button','comments-back',action.label);b.type='button';b.onclick=action.fn;box.append(b);}
  return box;
}
$('shares').onclick=async()=>{
  const pane=$('comments');pane.hidden=false;document.body.classList.add('reading-comments');
  const showState=(title,desc,action)=>{const box=commentState(title,desc,action);pane.replaceChildren(box);return box;};
  const state=showState('正在加载讨论…','');
  const guest=liveCard?.querySelector('webview');
  if(guest?.partition==='persist:xhs'){showState('当前内容请在预览中查看讨论','小红书笔记的讨论内嵌在详情页右侧。',{label:'收起讨论',fn:closeComments});return;}
  if(!guest || !liveCard.matches('.resizable.ready')){showState('还没有可查看的讨论','先打开一条分享内容，再回来查看大家的讨论。',{label:'返回会话',fn:closeComments});return;}
  try {
    const {video,rows:result,end}=await guest.executeJavaScript(`(${readVideoComments})()`);
    if(!state.isConnected) return;
    if(!result.length){showState('暂无讨论','这条内容还没有人留言。',{label:'返回会话',fn:closeComments});return;}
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
  }catch{if(state.isConnected) showState('讨论未能加载','网络可能不稳定，请稍后重试。',{label:'重新加载',fn:()=>{closeComments();$('shares').click();}});}
};
document.querySelector('form').onsubmit=e=>{
  e.preventDefault();const input=$('compose'), text=input.value.trim();if (!text) return;
  const matched=text.match(/https?:\/\/(?:(?:(?:www|v|m)\.)?douyin\.com|(?:www\.)?xiaohongshu\.com|xhslink\.com)\/[A-Za-z0-9/?&=_%#.+~-]*/i)?.[0],link=matched?.replace(/^http:/i,'https:');
  if(code){(devNotes[devIndex]??=[]).push({text,url:link});saveNotes();channel='';input.value='';render();return;}
  records[active].push({who:'我',time:new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'}),text:link?(text.replace(matched,'').trim()||'分享了一条链接'):text,url:link});
  saveRecords();input.value='';channel='';render();input.focus();
};
initHeader();initConversation();initEdit();initDev();render();
