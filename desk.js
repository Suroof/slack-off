document.querySelectorAll('[data-icon]').forEach(i => i.replaceWith(icon(i.dataset.icon)));
if (window.deskClient?.platform === 'darwin') document.body.classList.add('darwin');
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
    list[i] = Array.isArray(list[i]) ? list[i].filter(m => m && typeof m === 'object' && typeof m.who === 'string' && (typeof m.text === 'string' || typeof m.image === 'string') && (m.url === undefined || typeof m.url === 'string') && (m.image === undefined || (typeof m.image === 'string' && m.image.startsWith('data:image/') && m.image.length <= 6 * 1024 * 1024))).map(m => {
      const out = { ...m, text: typeof m.text === 'string' ? m.text : '' };
      if (m.reply && typeof m.reply === 'object' && typeof m.reply.text === 'string') out.reply = { who: typeof m.reply.who === 'string' ? m.reply.who : '', text: m.reply.text };
      else delete out.reply;
      return out;
    }) : [];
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
const devRoles=['user','assistant','tool','check'];
function threadFromTask(task,time){
  const [title,prompt,answer,file,sample,intro,check]=task;
  return {title,time,turns:[
    {role:'user',text:prompt,time},
    {role:'assistant',text:intro,time},
    {role:'tool',text:file,code:sample,time},
    {role:'check',text:check,time},
    {role:'assistant',text:answer,time}
  ]};
}
const defaultDevThreads=defaultDevTasks.map((task,i)=>threadFromTask(task,['10:47','10:25','10:12'][i]||'10:00'));
function cleanTurns(turns){
  if(!Array.isArray(turns))return [];
  return turns.filter(t=>t&&typeof t==='object'&&devRoles.includes(t.role)&&typeof t.text==='string').map(t=>{
    const out={role:t.role,text:t.text,time:typeof t.time==='string'?t.time:''};
    if(t.role==='tool'&&typeof t.code==='string')out.code=t.code;
    if(typeof t.url==='string')out.url=t.url;
    return out;
  });
}
function cleanThreads(raw){
  if(!Array.isArray(raw))return null;
  const list=raw.filter(t=>t&&typeof t==='object'&&typeof t.title==='string').map(t=>({title:t.title||'新对话',time:typeof t.time==='string'?t.time:'',turns:cleanTurns(t.turns)}));
  return list.length?list:null;
}
const legacyDevTasks=readSkinnedJSON('tasks',null,v=>Array.isArray(v)&&v.every(t=>Array.isArray(t)&&t.length>=7&&t.slice(0,7).every(x=>typeof x==='string')),'dev-tasks');
const legacyDevNotes=readSkinnedJSON('notes',{},v=>v&&typeof v==='object'&&!Array.isArray(v),'dev-notes');
const devThreads=(()=>{
  const stored=cleanThreads(readSkinnedJSON('threads',null,()=>true,'dev-threads'));
  if(stored)return stored;
  if(legacyDevTasks){
    const list=legacyDevTasks.map((task,i)=>threadFromTask(task,['10:47','10:25','10:12'][i]||'10:00'));
    for(const [key,notes] of Object.entries(legacyDevNotes||{})){
      const index=Number(key);
      if(!Number.isInteger(index)||!list[index]||!Array.isArray(notes))continue;
      for(const note of notes){if(note&&typeof note.text==='string'){const turn={role:'user',text:note.text,time:''};if(typeof note.url==='string')turn.url=note.url;list[index].turns.push(turn);}}
    }
    list.migrated=true;
    return list;
  }
  return cloneData(defaultDevThreads);
})();
if(devThreads.migrated){delete devThreads.migrated;saveThreads();}
let devIndex=0;
{const savedDev=Number(readSkinnedValue('dev-thread','0',null));if(Number.isInteger(savedDev)&&savedDev>=0&&savedDev<devThreads.length)devIndex=savedDev;}
let devProject=readSkinnedValue('project','diy',null)||'diy',filterDevThreads=()=>{};
function nowTime(){const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');}
function newThread(title='新对话'){return {title,time:nowTime(),turns:[]};}
function initDev(){
  const wrap=el('div','dev-search-row dev-only'),search=el('label','dev-search'),input=el('input','');input.placeholder='搜索线程';input.setAttribute('aria-label','搜索线程');search.append(icon('search'),input);
  const addThread=el('button','dev-new');addThread.type='button';addThread.title='新建会话';addThread.setAttribute('aria-label','新建会话');addThread.append(icon('plus'));addThread.onclick=()=>openCodexPanel(addThread,'thread');
  wrap.append(search,addThread);$('recent').before(wrap);
  input.oninput=()=>filterDevThreads();
  const tabs=el('nav','dev-only');tabs.id='devTabs';tabs.setAttribute('aria-label','开发线程');document.querySelector('main header').after(tabs);
  const tools=el('div','dev-controls dev-only'),preview=el('button','');preview.type='button';preview.title='添加预览';preview.setAttribute('aria-label',preview.title);preview.append(icon('plus'));preview.onclick=()=>{channel='推荐';render();};
  const picker=el('label','dev-model'),model=el('select','');model.setAttribute('aria-label','模型');const models=['GPT-6.2','GPT-6.1','GPT-5'];for(const name of models)model.add(new Option(name,name));const savedModel=readSkinnedValue('model','GPT-6.2','dev-model');model.value=models.includes(savedModel)?savedModel:'GPT-6.2';model.onchange=()=>writeSkinnedValue('model',model.value);picker.append(icon('orbit'),model,icon('chevron-down'));
  const workspace=el('span','dev-workspace');workspace.append(icon('folder-open'),devProject);tools.append(preview,picker,workspace);$('compose').after(tools);
}
function renderDev() {
  if(!devThreads[devIndex])devIndex=0;
  writeSkinnedValue('dev-thread',String(devIndex));
  const thread=devThreads[devIndex]||newThread();
  $('threads').replaceChildren();
  const project=el('details','dev-project'),label=el('summary',''),projectLabel=el('span','dev-project-label',devProject);label.append(icon('folder'),projectLabel);project.open=true;project.append(label);$('threads').append(project);
  const tabs=$('devTabs');tabs.replaceChildren();
  devThreads.forEach((item,i)=>{
    for(const [parent,cls] of [[project,'thread'],[tabs,'dev-tab']]){
      const row=el('button',cls+(devIndex===i?' selected':''));
      row.append(icon(parent===tabs?'command':'circle'),el('span','thread-label',item.title));
      row.setAttribute('aria-current',String(devIndex===i));
      row.title=parent===tabs?'右键管理会话记录':'点击切换；右键管理会话记录';
      row.onclick=()=>{if(i===devIndex)return;devIndex=i;channel='';$('compose').value='';render();};
      row.oncontextmenu=e=>{e.preventDefault();openCodexPanel(row,'detail',i);};
      parent.append(row);
    }
  });
  const empty=el('div','threads-empty dev-empty','未找到相关线程');$('threads').append(empty);
  filterDevThreads=()=>{
    const q=document.querySelector('.dev-search input').value.trim();let shown=0;
    for(const row of $('threads').querySelectorAll('.dev-project .thread')){row.hidden=!row.textContent.includes(q);if(!row.hidden)shown++;}
    empty.hidden=!q||shown>0;
  };
  filterDevThreads();
  const projectName=el('span','dev-project-name',devProject),threadName=el('span','dev-thread-name',thread.title);
  $('name').replaceChildren(icon('panel-left'),projectName,el('span','',' / '),threadName);$('notice').style.display='none';$('compose').placeholder='给 Agent 发消息…';
  if(editing){
    makeEditable(projectName,value=>{devProject=value;writeSkinnedValue('project',devProject);const workspace=document.querySelector('.dev-workspace');if(workspace)workspace.lastChild.textContent=devProject;setTimeout(render,0);});
    makeEditable(threadName,value=>{thread.title=value;saveThreads();setTimeout(render,0);});
  }
  const history=$('history');history.replaceChildren();
  let lastReply=null;
  const replyBlock=()=>{if(!lastReply){lastReply=el('article','dev-answer');history.append(lastReply);}return lastReply;};
  thread.turns.forEach(turn=>{
    if(turn.role==='user'){
      lastReply=null;
      const text=el('span','',turn.text),question=el('p','dev-prompt');question.append(text);
      if(editing)makeEditable(text,value=>{turn.text=value;saveThreads();},{multiline:true});
      if(turn.url){const b=el('button','dev-preview','预览附件');question.append(b);b.onclick=()=>openMedia(question,turn.url,'播放');}
      history.append(question);
      return;
    }
    const reply=replyBlock();
    if(turn.role==='assistant'){
      const text=el('span','',turn.text),line=el('p','');line.append(text);
      if(editing)makeEditable(text,value=>{turn.text=value;saveThreads();},{multiline:true});
      reply.append(line);
    }else if(turn.role==='tool'){
      const block=el('details','dev-file'),summary=el('summary','');summary.append(icon('file-code-2'),'读取 ');
      const fileText=el('span','dev-file-name',turn.text);summary.append(fileText,icon('chevron-down'));
      const code=el('pre','',turn.code||'');block.append(summary,code);
      if(editing){
        summary.onclick=e=>{if(e.target.closest('.editing-text'))e.preventDefault();};
        makeEditable(fileText,value=>{turn.text=value;saveThreads();});
        makeEditable(code,value=>{turn.code=value;saveThreads();},{multiline:true,trim:false});
      }
      reply.append(block);
    }else{
      const text=el('span','',turn.text),line=el('strong','');line.append(text);
      if(editing)makeEditable(text,value=>{turn.text=value;saveThreads();},{multiline:true});
      reply.append(line);
    }
  });
  const lastThreadReply=[...history.querySelectorAll('.dev-answer')].at(-1);
  if(lastThreadReply){
    const replyText=thread.turns.filter(t=>t.role!=='user').map(t=>t.role==='tool'?(t.code||t.text):t.text).filter(Boolean).join('\n\n');
    const actions=el('div','dev-actions'),copy=el('button','');copy.title='复制回复';copy.setAttribute('aria-label',copy.title);copy.append(icon('copy'));
    copy.onclick=async()=>{
      try{
        await navigator.clipboard.writeText(replyText);
        copy.classList.add('copied');copy.title='已复制';copy.setAttribute('aria-label','已复制');copy.replaceChildren(icon('check'),el('span','','已复制'));
        clearTimeout(copy._timer);copy._timer=setTimeout(()=>{if(!copy.isConnected)return;copy.classList.remove('copied');copy.title='复制回复';copy.setAttribute('aria-label','复制回复');copy.replaceChildren(icon('copy'));},1500);
      }catch{copy.title='复制失败，请手动选择文本';}
    };
    actions.append(copy,icon('command'),'Codex');lastThreadReply.append(actions);
  }
  const preview=el('button','dev-preview');preview.append(icon('play'),'运行预览');preview.onclick=()=>{channel='推荐';render();};
  if(channel){
    const target=lastThreadReply||el('article','dev-answer');
    if(!lastThreadReply)history.append(target);
    openMedia(target,feeds[channel],channel);
  }else if(lastThreadReply)lastThreadReply.append(preview);
  else history.append(el('p','records-empty','这个会话还没有记录，在下方输入框发送消息开始对话'));
  history.scrollTop=history.scrollHeight;
}
function roleName(role){return role==='user'?'User':role==='assistant'?'Assistant':role==='tool'?'Tool':'Check';}
function openCodexPanel(anchor,view='list',threadIndex=devIndex,turnIndex=null){
  const p=openPanel(anchor,view==='list'?'管理会话记录':view==='detail'?'管理会话':view==='thread'?'新增会话':turnIndex===null?'新增轮次':'编辑轮次','auto');
  p.classList.add('records-panel','codex-records');
  const place=()=>{const r=anchor.getBoundingClientRect(),w=p.offsetWidth,h=p.offsetHeight;p.style.left=Math.max(6,Math.min(r.left,innerWidth-w-8))+'px';p.style.top=Math.max(6,Math.min(r.bottom+6,innerHeight-Math.min(h,innerHeight-12)-6))+'px';};
  const backButton=onBack=>{const b=el('button','records-back');b.type='button';b.title='返回';b.setAttribute('aria-label','返回');b.append(icon('arrow-left'));b.onclick=onBack;return b;};
  const setTitle=(...nodes)=>p.querySelector('.panel-title').replaceChildren(...nodes);
  if(view==='list'){
    const add=el('button','profile-confirm records-add');add.type='button';add.append(icon('plus'),el('span','','新增'));add.onclick=()=>openCodexPanel(anchor,'thread');
    setTitle(el('strong','','管理会话记录'),add);
    const list=el('div','records-list');
    devThreads.forEach((thread,i)=>{
      const row=el('div','records-item clickable'),badge=el('span','records-role role-thread'),main=el('div','records-main'),head=el('div','records-head');
      badge.append(icon('message-square'));
      head.append(el('strong','',thread.title||'新对话'),el('time','',thread.time||''));
      const first=thread.turns.find(t=>t.role==='user')||thread.turns[0];
      const preview=first?(first.role==='tool'?'读取 '+first.text:first.text).replace(/\s+/g,' ').slice(0,42):'';
      main.append(head,el('p','',thread.turns.length?`${thread.turns.length} 条记录${preview?' · '+preview:''}`:'暂无记录'));
      const del=el('button','records-del');del.type='button';del.title='删除会话';del.setAttribute('aria-label','删除会话：'+thread.title);del.append(icon('trash-2'));
      del.onclick=e=>{e.stopPropagation();if(devThreads.length<=1){devThreads[0]=newThread();devIndex=0;}else{devThreads.splice(i,1);if(i<devIndex)devIndex--;else if(i===devIndex)devIndex=Math.min(devIndex,devThreads.length-1);}channel='';saveThreads();render();openCodexPanel(anchor,'list');};
      row.title='点击管理这条会话的记录';row.onclick=()=>openCodexPanel(anchor,'detail',i);
      row.append(badge,main,del);list.append(row);
    });
    p.append(el('small','panel-hint','点会话管理轮次，点垃圾桶删除整个会话'),list);
    place();return;
  }
  const thread=devThreads[threadIndex];
  if(!thread){openCodexPanel(anchor,'list');return;}
  if(view==='detail'){
    const back=backButton(()=>openCodexPanel(anchor,'list'));
    const add=el('button','profile-confirm records-add');add.type='button';add.append(icon('plus'),el('span','','新增'));add.onclick=()=>openCodexPanel(anchor,'turn',threadIndex);
    setTitle(back,el('strong','','管理会话'),add);
    const titleInput=el('input','');titleInput.value=thread.title;titleInput.setAttribute('aria-label','会话标题');
    const timeInput=el('input','');timeInput.type='time';timeInput.value=thread.time||'';timeInput.setAttribute('aria-label','会话时间');
    const commit=()=>{const title=titleInput.value.trim()||thread.title||'新对话',time=timeInput.value;if(title===thread.title&&time===thread.time)return;thread.title=title;thread.time=time;saveThreads();render();openCodexPanel(anchor,'detail',threadIndex);};
    titleInput.onchange=commit;timeInput.onchange=commit;
    const meta=el('div','records-meta'),fTitle=el('label','records-field inline'),fTime=el('label','records-field inline time');
    fTitle.append(el('small','','标题'),titleInput);fTime.append(el('small','','时间'),timeInput);meta.append(fTitle,fTime);
    const list=el('div','records-list');
    thread.turns.forEach((turn,ti)=>{
      const row=el('div','records-item clickable'),badge=el('span','records-role role-'+turn.role,roleName(turn.role).slice(0,1)),main=el('div','records-main'),head=el('div','records-head');
      head.append(el('strong','',roleName(turn.role)),el('time','',turn.time||''));
      main.append(head,el('p','',(turn.role==='tool'?'读取 ':'')+turn.text));
      const del=el('button','records-del');del.type='button';del.title='删除这条记录';del.setAttribute('aria-label','删除'+roleName(turn.role)+'记录');del.append(icon('trash-2'));
      del.onclick=e=>{e.stopPropagation();thread.turns.splice(ti,1);saveThreads();render();openCodexPanel(anchor,'detail',threadIndex);};
      row.title='点击编辑角色、时间和内容';row.onclick=()=>openCodexPanel(anchor,'turn',threadIndex,ti);
      row.append(badge,main,del);list.append(row);
    });
    if(!list.childElementCount)list.append(el('div','records-empty','这个会话还没有记录，点右上角「新增」补一条'));
    p.append(meta,el('small','panel-hint','点某条记录可改角色、时间和内容；点垃圾桶删除'),list);
    place();return;
  }
  if(view==='turn'){
    const turn=turnIndex===null?null:thread.turns[turnIndex];
    if(turnIndex!==null&&!turn){openCodexPanel(anchor,'detail',threadIndex);return;}
    const back=backButton(()=>openCodexPanel(anchor,'detail',threadIndex));
    setTitle(back,el('strong','',turn?'编辑轮次':'新增轮次'));
    const roleSel=el('select','');roleSel.setAttribute('aria-label','角色');
    for(const [value,label] of [['user','User · 用户提问'],['assistant','Assistant · 助手回复'],['tool','Tool · 读取文件 / 工具输出'],['check','Check · 校验结果']])roleSel.append(new Option(label,value,false,(turn?turn.role:'user')===value));
    const timeInput=el('input','');timeInput.type='time';timeInput.value=turn?.time||nowTime();timeInput.setAttribute('aria-label','时间');
    const contentLabel=el('small','','内容'),content=el('textarea','');content.value=turn?.text||'';content.placeholder='输入内容';content.setAttribute('aria-label','内容');
    const codeArea=el('textarea','');codeArea.value=turn?.code||'';codeArea.placeholder='工具输出或代码片段';codeArea.setAttribute('aria-label','工具输出');
    const codeWrap=el('label','records-field');codeWrap.append(el('small','','工具输出 / 代码片段（可选）'),codeArea);
    const sync=()=>{const isTool=roleSel.value==='tool';codeWrap.hidden=!isTool;contentLabel.textContent=isTool?'文件 / 工具名':'内容';};
    roleSel.onchange=sync;sync();
    const field=(labelNode,control)=>{const wrap=el('label','records-field');wrap.append(labelNode,control);return wrap;};
    const actions=el('div','records-actions'),cancel=panelButton('取消',()=>openCodexPanel(anchor,'detail',threadIndex)),confirm=panelButton('保存',submit);
    cancel.classList.add('records-cancel');confirm.classList.add('records-confirm');actions.append(cancel,confirm);
    function submit(){
      const text=content.value.trim();if(!text){content.focus();return;}
      const role=roleSel.value,time=timeInput.value||nowTime();
      if(turn){
        turn.role=role;turn.text=text;turn.time=time;
        if(role==='tool'){if(codeArea.value.trim())turn.code=codeArea.value.replace(/\s+$/,'');else delete turn.code;}
        else delete turn.code;
      }else{
        const next={role,text,time};
        if(role==='tool'&&codeArea.value.trim())next.code=codeArea.value.replace(/\s+$/,'');
        thread.turns.push(next);
      }
      saveThreads();render();openCodexPanel(anchor,'detail',threadIndex);
    }
    content.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();submit();}};
    p.append(field(el('small','','角色'),roleSel),field(el('small','','时间'),timeInput),field(contentLabel,content),codeWrap,actions);
    place();content.focus();return;
  }
  if(view==='thread'){
    setTitle(backButton(()=>openCodexPanel(anchor,'list')),el('strong','','新增会话'));
    const titleInput=el('input','');titleInput.placeholder='例如：检查支付回调';titleInput.setAttribute('aria-label','会话标题');
    const timeInput=el('input','');timeInput.type='time';timeInput.value=nowTime();timeInput.setAttribute('aria-label','会话时间');
    const promptArea=el('textarea','');promptArea.placeholder='首条提问（可选）';promptArea.setAttribute('aria-label','首条提问');
    const replyArea=el('textarea','');replyArea.placeholder='首条回复（可选）';replyArea.setAttribute('aria-label','首条回复');
    const field=(label,control)=>{const wrap=el('label','records-field');wrap.append(el('small','',label),control);return wrap;};
    const actions=el('div','records-actions'),cancel=panelButton('取消',()=>openCodexPanel(anchor,'list')),confirm=panelButton('创建',submit);
    cancel.classList.add('records-cancel');confirm.classList.add('records-confirm');actions.append(cancel,confirm);
    function submit(){
      const title=titleInput.value.trim()||'新对话',time=timeInput.value||nowTime(),prompt=promptArea.value.trim()||'帮我检查一下当前功能的实现。',reply=replyArea.value.trim();
      const turns=[{role:'user',text:prompt,time}];
      if(reply)turns.push({role:'assistant',text:reply,time});
      devThreads.unshift({title,time,turns});devIndex=0;channel='';$('compose').value='';saveThreads();render();openCodexPanel(anchor,'detail',0);
    }
    promptArea.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();submit();}};
    p.append(field('标题',titleInput),field('时间',timeInput),field('首条提问',promptArea),field('首条回复',replyArea),actions);
    place();titleInput.focus();return;
  }
  openCodexPanel(anchor,'list');
}
const savedMode = localStorage.getItem('desk-mode');
let active = 0, code = savedMode === 'code', wecom = savedMode === 'wecom', ding = savedMode === 'ding', editing = false;
let channel = '', liveCard, panicShown = false, panicCover = null, windowSkin = '', panicReturnToSecurity = false, imageViewer = null;
let mini = Boolean(window.deskClient?.isMini?.()), dingFilter = 'all';
const sources = {抖音:{ '精选':'https://www.douyin.com/jingxuan', '推荐':'https://www.douyin.com/?recommend=1&disable_offline=1&from_nav=1', '关注':'https://www.douyin.com/follow', '账号':'https://www.douyin.com/' },小红书:{'推荐':'https://www.xiaohongshu.com/explore','账号':'https://www.xiaohongshu.com/'}};
const savedSource=localStorage.getItem('desk-source');
let source=Object.hasOwn(sources,savedSource)?savedSource:'抖音',feeds=sources[source];
function isNote(url){try{return /^(?:www\.)?xiaohongshu\.com$|^xhslink\.com$/.test(new URL(url).hostname);}catch{return false;}}
function avatar(mark,color) { const a = el('b','avatar',mark); a.style.setProperty('--tint',color); return a; }
function select(i) { active=i; channel=''; $('compose').value=''; if(unreadCount(i)>0){groupPrefs[i]={...groupPrefs[i],unread:0};savePrefs();} render(); }
function saveRecords(){return writeSkinnedJSON('records',records);}
function saveDiscussions(){writeSkinnedJSON('discussions',discussions);}
function savePeople(){writeSkinnedJSON('people',people);}
function savePrefs(){writeSkinnedJSON('group-prefs',groupPrefs);}
function saveThreads(){writeSkinnedJSON('threads',devThreads);}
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
  const done=()=>{closeFilePicker();file.remove();};
  file.onchange=async()=>{const picked=file.files[0];if(!picked){done();return;}try{apply(await cropAvatar(picked));}catch{file.value='';}finally{done();}};
  file.addEventListener('cancel',done,{once:true});
  openFilePicker(file);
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
const recentRows=[['春日市集','小满','摊位地图画好了，大家看下入口放哪边','10:47'],['手作工坊','青团','试印的两张明信片已经晾干了','10:25'],['插画联展','米粒','@小满 周日一起去挂画吗？','10:22','外部'],['午后放映室','晴川','这周五放映的短片选好了','10:12'],['街角读书会','白露','下次带一本喜欢的短篇集来吧','11:02'],['小满','小满','窗台那盆薄荷冒新叶了','10:05'],['周末散步','小舟','桥边集合，记得带水','08:04'],['活动提醒','日程助手','今天下午有一场纸艺分享','08:00','机器人']];
const recentStart=groups.length,pinOnly=new Set();
const fillerTexts=['好的，收到。','晚点再聊。','嗯，先这样。'];
function addConversation(name,who,text,time){
  const i=groups.length;groups.push([name,name.slice(0,1),Object.values(colors)[i%Object.keys(colors).length],'',text]);
  if(!records[i]?.length)records[i]=text?[{who,text,time}]:[{who:isGroupChat(i)?'陈予':name,time:'09:30',text:fillerTexts[i%fillerTexts.length]}];
  return i;
}
function chatName(i){return groupPrefs[i]?.name||(!isGroupChat(i)&&people[groups[i][0]]?.name)||groups[i][0];}
function composePlaceholder(name){return ding?'请输入消息':'发送给 '+name;}
function isGroupChat(i){const original=groups[i][0];return Boolean(groups[i][3])||(original.length>2&&!/通知|提醒|助手|折叠的会话/.test(original));}
function chatMark(i){const name=chatName(i);return name===groups[i][0]?groups[i][1]:name.slice(0,1);}
function chatFace(i){const photo=groupPrefs[i]?.photo||(!isGroupChat(i)?people[groups[i][0]]?.photo:'');if(!photo)return avatar(chatMark(i),groups[i][2]);const img=el('img','conversation-photo');img.src=photo;img.alt='';return img;}
function editChat(i,anchor){
  const p=openPanel(anchor,'编辑会话','manual'),input=el('input',''),file=el('input',''),line=el('div','profile-edit'),preview=el('div','edit-chat-face');let photo=groupPrefs[i]?.photo;
  input.value=chatName(i);input.setAttribute('aria-label','会话名称');file.type='file';file.accept='image/*';file.hidden=true;preview.append(chatFace(i));line.append(preview,input);
  const save=panelButton('确认',()=>{const name=input.value.trim();if(!name){input.focus();return;}groupPrefs[i]={...groupPrefs[i],name,photo};savePrefs();p.hidePopover();const pin=$('pins').querySelector(`[data-chat="${i}"]`);if(pin)paintPin(pin);threads();if(i===active){paintChatHeader(i);$('compose').placeholder=composePlaceholder(name);}});
  save.className='profile-confirm';p.querySelector('.panel-title').append(save);input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)save.click();};
  file.onchange=async()=>{if(!file.files[0]){closeFilePicker();return;}save.disabled=true;try{photo=await cropAvatar(file.files[0]);const img=el('img','conversation-photo');img.src=photo;preview.replaceChildren(img);}catch{preview.textContent='图片无效';}finally{save.disabled=false;closeFilePicker();}};
  file.addEventListener('cancel',()=>closeFilePicker());
  p.append(line,file,panelButton('上传图片',()=>openFilePicker(file)),panelButton('标为未读',()=>{markUnread(i);p.hidePopover();}),panelButton('取消',()=>p.hidePopover()));p.style.top=Math.min(anchor.getBoundingClientRect().bottom+6,innerHeight-p.offsetHeight-6)+'px';input.select();
}
function paintPin(pin){const i=Number(pin.dataset.chat);pin.title=chatName(i)+' · 右键编辑';pin.replaceChildren(chatFace(i),el('span','',chatName(i)));}
function paintChatHeader(i){
  const node=$('groupIcon');node.classList.remove('editable-face');node.onclick=null;node.title='';
  const photo=groupPrefs[i]?.photo||(!isGroupChat(i)?people[groups[i][0]]?.photo:'');
  if(photo){const img=el('img','face-photo');img.src=photo;img.alt='';node.replaceChildren(img);}
  else{node.textContent=chatMark(i);node.style.setProperty('--tint',groups[i][2]);}
  if(editing){node.classList.add('editable-face');node.title='点击更换头像';node.onclick=()=>chooseFace(photo=>setChatPhoto(i,photo));}
  const span=el('span','chat-title',chatName(i));
  if(editing)makeEditable(span,value=>{groupPrefs[i]={...groupPrefs[i],name:value};savePrefs();threads();const pin=$('pins').querySelector(`[data-chat="${i}"]`);if(pin)paintPin(pin);setTimeout(()=>{if(active===i){paintChatHeader(i);$('compose').placeholder=composePlaceholder(value);}},0);});
  $('name').replaceChildren(span);
}
recentRows.forEach(([name,who,text,time])=>addConversation(name,who,text,time));
const foldedChats=[recentStart+3,recentStart+4,recentStart+6,recentStart+7],foldedSet=new Set(foldedChats);
groups[recentStart+1][3]='周六下午试做明信片，纸和印泥都在靠窗的桌上。';
pinnedNames.forEach((name,tile)=>{const existing=tile===1?recentStart+1:tile===6?recentStart+5:-1,i=existing<0?addConversation(name,'','',''):existing;
  if(existing<0)pinOnly.add(i);
  const pin=el('button','pin');pin.dataset.chat=i;paintPin(pin);pin.onclick=()=>select(i);pin.oncontextmenu=e=>{e.preventDefault();editChat(i,pin);};$('pins').append(pin);
});
const customChats=(()=>{const saved=readSkinnedJSON('custom-chats',[],Array.isArray,null);return Array.isArray(saved)?saved.filter(c=>c&&typeof c==='object'&&typeof c.name==='string'&&c.name.trim()).map(c=>({name:c.name.trim(),who:typeof c.who==='string'&&c.who.trim()?c.who.trim():'陈予',text:typeof c.text==='string'?c.text:'',time:typeof c.time==='string'&&/^\d{2}:\d{2}$/.test(c.time)?c.time:'09:30'})):[];})();
for(const meta of customChats)addConversation(meta.name,meta.who,meta.text,meta.time);
const defaultUnread={1:3,8:1,13:2};
{const savedActive=Number(readSkinnedValue('active-chat','0',null));if(Number.isInteger(savedActive)&&savedActive>=0&&savedActive<groups.length)active=savedActive;}
if(defaultUnread[active]&&groupPrefs[active]?.unread===undefined)groupPrefs[active]={...groupPrefs[active],unread:0};
function unreadCount(i){const value=groupPrefs[i]?.unread;return typeof value==='number'?value:defaultUnread[i]||0;}
function markUnread(i){groupPrefs[i]={...groupPrefs[i],unread:1};savePrefs();threads();}
function createCustomChat(name,who,text){
  const seedText=text||'在吗？',i=addConversation(name,who||'陈予',seedText,nowTime()),seed=records[i][0];
  customChats.push({name:groups[i][0],who:seed.who,text:seed.text,time:seed.time});
  if(!writeSkinnedJSON('custom-chats',customChats)||!saveRecords()){customChats.pop();groups.length=i;records.length=i;showDeskToast?.('保存失败：本地存储空间不足');return -1;}
  return i;
}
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
    const taskState=readSkinnedJSON('task-state',{},v=>v&&typeof v==='object'&&!Array.isArray(v));
    const items=[['完成侧栏折叠后的走查','今天 18:00 · 产品设计小组','高',false],['更新产品设计规范 v2.3','明天 12:00 · 我的空间','中',false],['整理访谈记录并归档','12-19 · 灵感收集','中',false],['确认周五分享会议程','12-18 · 产品设计小组','低',false],['补齐交互稿标注','已完成 · 12-16','低',true]].map(t=>{const saved=taskState[t[0]];return typeof saved==='boolean'?[t[0],t[1],t[2],saved]:t;});
    const card=secCard('我负责的'),hint=el('small','sec-hint','');
    card.querySelector('h3').append(hint);
    const sync=()=>{hint.textContent=`${items.filter(t=>!t[3]).length} 项待办`;};
    for(const t of items){
      const row=el('div','sec-task'+(t[3]?' done':'')),check=el('button','sec-check');check.type='button';check.setAttribute('aria-pressed',String(t[3]));check.setAttribute('aria-label','切换完成状态');check.append(icon('check'));
      const body=el('div','sec-task-main');body.append(el('strong','',t[0]),el('small','',t[1]));
      const pri=el('span','sec-pri'+(t[2]==='高'?' high':t[2]==='中'?' mid':''),t[2]);
      check.onclick=()=>{t[3]=!t[3];taskState[t[0]]=t[3];writeSkinnedJSON('task-state',taskState);row.classList.toggle('done',t[3]);check.setAttribute('aria-pressed',String(t[3]));sync();};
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
    input.oninput=()=>{const q=input.value.trim();let shown=0;for(const item of list.children){item.hidden=!item.textContent.includes(q);if(!item.hidden)shown++;}empty.hidden=!q||shown>0;};
    const empty=el('div','sec-empty sec-qa-empty');empty.hidden=true;empty.append(tintIcon('search','#a0a8b4'),el('span','','没有找到相关问题'));
    box.append(search,list,empty);pane.append(box);return;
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
const dingIcons=['message-circle','sparkles','calendar-days','file-text','table-2','layout-grid','contact-round','star','video','list-checks','radio','chart-no-axes-column','badge-check','download'];
for (const [name,id] of [['精选','layout-grid'],['推荐','sparkles'],['关注','contact']]) {
  const row=el('button','');row.dataset.channel=name;row.append(icon(id),el('span','',name));$('shortcuts').append(row);
  row.onclick=()=>{section='消息';channel=name;$('shortcuts').hidePopover();render();};
}
const menu=$('shortcuts'),more=$('more');document.body.append(menu);
const dingTopbar=el('div','ding-topbar'),dingBrand=el('div','ding-brand'),dingSearch=el('div','ding-search-slot'),dingActions=el('div','ding-actions');
function dingNavIcon(name){const i=el('i','nav-tint');const mask=`url('${iconUrl(name)}') center no-repeat`;i.style.mask=mask;i.style.maskSize='contain';i.style.webkitMask=mask;i.style.webkitMaskSize='contain';return i;}
const dingBrandCaret=icon('chevron-down');dingBrandCaret.classList.add('ding-org-caret');
dingBrand.append(el('span','ding-org','设计中心'),dingBrandCaret);
const dingHistory=el('span','ding-top-icon');dingHistory.title='历史记录';dingHistory.append(icon('clock-3'));dingActions.append(dingHistory);
dingTopbar.append(dingBrand,dingSearch,dingActions);document.body.append(dingTopbar);
const dingBar=el('div','ding-filters');
for(const [key,label] of [['all','全部'],['unread','未读'],['mentions','@我']]){
  const b=el('button','',label);b.type='button';b.dataset.filter=key;b.setAttribute('aria-pressed',String(key===dingFilter));b.onclick=()=>{dingFilter=key;threads();};dingBar.append(b);
}
$('recent').after(dingBar);
const sourceAction=el('button','');sourceAction.append(icon('settings-2'),'内容来源');sourceAction.onclick=()=>{menu.hidePopover();editProfile();};
const securityAction=el('button','');securityAction.append(icon('shield-check'),'安全伪装');securityAction.onclick=()=>{menu.hidePopover();openSecurityPanel(more);};
const backupAction=el('button','');backupAction.append(icon('database-backup'),'备份与恢复');backupAction.onclick=()=>{menu.hidePopover();openBackupPanel(more);};
const miniAction=el('button','');miniAction.append(icon('picture-in-picture'),'悬浮小窗');miniAction.onclick=()=>{menu.hidePopover();setMini(true);};
menu.append(sourceAction,securityAction,backupAction,miniAction,el('hr',''),el('div','menu-label','外观'));
for(const [key,name,glyph] of [['chat','飞书外观','panels-top-left'],['code','Codex','square-terminal'],['wecom','企业微信','messages-square'],['ding','钉钉外观','zap']]){
  const b=el('button','');b.dataset.mode=key;const check=icon('check');check.classList.add('menu-check');b.append(icon(glyph),el('span','',name),check);menu.append(b);b.onclick=()=>{menu.hidePopover();if(b.getAttribute('aria-pressed')==='true')return;if(!writeValue('desk-mode',key))return;if(window.deskClient?.reload)window.deskClient.reload();else location.reload();};
}
const codeRecordsHr=el('hr',''),codeRecords=el('button','');codeRecords.append(icon('list'),'管理会话记录');codeRecords.onclick=()=>{menu.hidePopover();openCodexPanel(more,'list');};menu.append(codeRecordsHr,codeRecords);
const commentsAction=el('button','');commentsAction.append(icon('message-circle'),'讨论');menu.append(el('hr',''),commentsAction);commentsAction.onclick=()=>{menu.hidePopover();if($('comments').hidden)$('shares').click();else closeComments();};
const realFeishu=el('button','');const realFeishuLabel=el('span','','打开飞书客户端');realFeishu.title='打开飞书客户端 (F8)';realFeishu.append(icon('external-link'),realFeishuLabel,el('span','menu-hint','F8'));menu.append(realFeishu);realFeishu.onclick=()=>{menu.hidePopover();window.deskClient?.openFeishu?.(false);};
window.deskClient?.onClosePreview?.(()=>coverUp());
document.addEventListener('keydown',e=>{if (mini) return; if (!code && e.ctrlKey && e.key.toLowerCase()==='k'){e.preventDefault();showSection('消息');$('query').focus();}else if(ding&&e.ctrlKey&&e.shiftKey&&e.key.toLowerCase()==='f'){e.preventDefault();showSection('消息');$('query').focus();}});
document.addEventListener('keydown',e=>{if(e.defaultPrevented)return;if(e.key==='Escape'&&(liveCard||!$('comments').hidden)){e.preventDefault();coverUp();}});
function openFoldPanel(anchor){
  const p=openPanel(anchor,'折叠的会话');p.classList.add('fold-panel');
  p.append(el('small','panel-hint','已折叠的会话不会弹出提醒，点击可进入查看'));
  for(const i of foldedChats){
    const last=records[i].at(-1),b=panelButton('',()=>{p.hidePopover();select(i);}),text=el('span','fold-item-text');
    b.classList.add('fold-item');text.append(el('strong','',chatName(i)),el('small','',last?personName(last.who)+'：'+messageSummary(last):'暂无消息'));b.append(chatFace(i),text);p.append(b);
  }
  const r=anchor.getBoundingClientRect();p.style.top=Math.max(6,Math.min(r.bottom+6,innerHeight-p.offsetHeight-8))+'px';p.style.left=Math.max(6,Math.min(r.left,innerWidth-p.offsetWidth-8))+'px';
}
function threads() {
  $('threads').replaceChildren();
  const q=$('query').value.trim(),order=groups.map((_,i)=>i);order.push(...order.splice(0,recentStart));
  if(ding)dingBar.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===dingFilter)));
  const meName=profile.text||'我',mention=new RegExp('@(?:我|'+meName.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')');
  const mentionsMe=i=>[...records[i],...(discussions[i]||[]).map(([who,text])=>({text}))].some(m=>mention.test(m.text||''));
  order.forEach(i=>{const g=groups[i];
    if (!code && !chatName(i).includes(q)) return;
    if (ding && dingFilter==='unread' && unreadCount(i)<1) return;
    if (ding && dingFilter==='mentions' && !mentionsMe(i)) return;
    if (!code && !wecom && !ding && foldedSet.has(i) && !q && i!==active) return;
    if (!code && pinOnly.has(i) && i!==active && !q) return;
    const last=records[i].at(-1);if(!last && i!==active && !q)return;
    const row=el('button','thread'+(i===active?' selected':'')),info=el('div',''),tag=recentRows[i-recentStart]?.[4],face=chatFace(i);
    const unread=unreadCount(i);if(unread){row.classList.add('unread');row.title=`${chatName(i)} · ${unread} 条未读`;}else row.title=chatName(i)+' · 右键编辑';
    info.append(el('time','',listTime(last)),el('span','',chatName(i)));if(tag)info.append(el('em','thread-tag',tag));info.append(el('small','',last?personName(last.who)+'：'+messageSummary(last):''));
    if(unread){const dot=el('em','thread-unread',unread>99?'99+':String(unread));dot.title=`${unread} 条未读`;info.append(dot);}
    if(editing){face.classList.add('editable-face');face.title='点击更换头像';face.onclick=e=>{e.stopPropagation();chooseFace(photo=>setChatPhoto(i,photo));};}
    row.append(face,info);row.onclick=()=>select(i);row.oncontextmenu=e=>{e.preventDefault();editChat(i,row);};$('threads').append(row);
  });
  if(!code&&!wecom&&!ding&&!q){
    const row=el('button','thread fold-thread'),face=avatar('','#93a0b0'),info=el('div','');face.classList.add('fold-icon');face.append(icon('archive'));
    info.append(el('strong','','折叠的会话'),el('small','',`${foldedChats.length} 个会话`));
    row.append(face,info);row.title='查看折叠的会话';row.onclick=()=>openFoldPanel(row);$('threads').append(row);
  }
  if(q && !$('threads').children.length) $('threads').append(el('div','threads-empty','未找到相关会话'));
  else if(ding && !$('threads').children.length && order.length) $('threads').append(el('div','threads-empty',dingFilter==='unread'?'暂无未读消息':dingFilter==='mentions'?'暂无 @我的消息':'暂无会话'));
}
function setCaption(){$('recent').textContent=code?'Workspaces':wecom?'最近会话':'近期会话';}
function applySkinChrome(skin){
  if(windowSkin!==skin){windowSkin=skin;window.deskClient?.setWindowSkin?.(skin);}
  if(panicShown)return;
  const colors=skin==='code'?['#ffffff','#444c59']:skin==='wecom'?['#f4f5f5','#333a37']:skin==='ding'?(window.deskClient?.platform==='darwin'?['#f2f3f5','#1f2329']:['#0b7ff5','#ffffff']):['#e8edf7','#444c59'];
  document.title=skin==='code'?'Codex':skin==='wecom'?'企业微信':skin==='ding'?'钉钉':'消息 · 工作空间';
  window.deskClient?.setTitleBarOverlay?.(colors[0],colors[1]);
}
function miniSwitchPanel(anchor){
  if($('deskPanel').matches(':popover-open'))$('deskPanel').hidePopover();
  const p=openPanel(anchor,'切换会话','manual');p.classList.add('mini-switch-panel');
  let items;
  if(code){
    items=devThreads.map((t,i)=>{
      const face=avatar('','#34343a');face.append(tintIcon('command','#ffffff'));
      return {name:t.title||'新对话',face,summary:`${t.turns?.length||0} 轮对话`,on:devIndex===i,pick:()=>{devIndex=i;channel='';$('compose').value='';}};
    });
  }else{
    const order=groups.map((_,i)=>i);order.push(...order.splice(0,recentStart));
    items=order.filter(i=>!pinOnly.has(i)||i===active).map(i=>{
      const last=records[i].at(-1);
      return {name:chatName(i),face:chatFace(i),summary:last?personName(last.who)+'：'+messageSummary(last):'暂无消息',on:active===i,pick:()=>{active=i;channel='';$('compose').value='';if(unreadCount(i)>0){groupPrefs[i]={...groupPrefs[i],unread:0};savePrefs();}}};
    });
  }
  if(!items.length)p.append(el('div','threads-empty','暂无会话'));
  for(const item of items){
    const b=el('button','mini-switch-item'+(item.on?' selected':'')),text=el('span','fold-item-text');text.append(el('strong','',item.name),el('small','',item.summary));
    b.append(item.face,text);if(item.on)b.append(icon('check'));
    b.onclick=()=>{p.hidePopover();item.pick();render();};
    p.append(b);
  }
  const r=anchor.getBoundingClientRect();
  p.style.top=Math.max(6,Math.min(r.bottom+6,innerHeight-p.offsetHeight-8))+'px';
  p.style.left=Math.max(6,Math.min(r.left,innerWidth-p.offsetWidth-8))+'px';
}
async function setMini(on){
  on=on===true;
  if(mini===on)return true;
  if($('shortcuts').matches(':popover-open'))$('shortcuts').hidePopover();
  if($('deskPanel').matches(':popover-open'))$('deskPanel').hidePopover();
  const result=await(window.deskClient?.setMini?.(on)??{ok:true});
  if(result&&result.ok===false)return false;
  mini=on;
  document.body.classList.toggle('mini',mini);
  if(mini){
    if(editing)toggleEditing();
    if(imageViewer)closeImageViewer();
    if(!$('comments').hidden)closeComments();
    if(section!=='消息')showSection('消息');
  }
  return true;
}
function initMini(){
  const switcher=el('button','mini-only');switcher.id='miniSwitch';switcher.type='button';switcher.title='切换会话';switcher.setAttribute('aria-label','切换会话');switcher.append(icon('chevrons-up-down'));switcher.onclick=()=>miniSwitchPanel(switcher);
  const restore=el('button','mini-only');restore.id='miniRestore';restore.type='button';restore.title='还原主窗口';restore.setAttribute('aria-label','还原主窗口');restore.append(icon('maximize-2'));restore.onclick=()=>setMini(false);
  $('groupTools').append(switcher,restore);
}
function excelMarkup(){
  const budget=[
    ['1','市场推广','120,000','135,000','255,000','84%','陈予','投放中'],
    ['2','差旅费用','42,000','38,500','80,500','71%','周禾','含出差'],
    ['3','软件订阅','18,600','21,400','40,000','95%','林夏','年度续费'],
    ['4','培训费用','9,800','12,000','21,800','62%','许言','Q4 计划'],
    ['5','办公耗材','3,200','2,800','6,000','58%','陆宁',''],
    ['6','外包服务','60,000','72,000','132,000','78%','陈予','设计外包'],
    ['7','合计','253,600','281,700','535,300','82%','','']
  ];
  const rows=[];
  for(let n=1;n<=26;n++){
    const values=budget[n-1];
    const cells=values?values.map((value,c)=>`<td${n===4&&c===4?' class="selected"':''}>${value}</td>`).join(''):'<td></td>'.repeat(8);
    rows.push(`<tr><th>${n}</th>${cells}</tr>`);
  }
  return `<div class="panic-sheet panic-excel">
    <header class="panic-title"><span class="panic-applogo">X</span><span class="panic-file">Q3 预算执行表.xlsx</span><span class="panic-saved">已保存到这台电脑</span><span class="panic-search">搜索</span><span class="panic-user">S</span></header>
    <div class="panic-ribbon">
      <div class="panic-tabs"><span class="active">开始</span><span>插入</span><span>页面布局</span><span>公式</span><span>数据</span><span>审阅</span><span>视图</span><span>帮助</span></div>
      <div class="panic-toolbar">
        <div class="panic-tool"><span class="tool-big">粘贴</span><small>剪贴板</small></div>
        <div class="panic-tool"><div class="tool-row"><b class="tool-select">等线</b><b class="tool-select num">11</b></div><div class="tool-row"><b class="tool-mini">B</b><b class="tool-mini italic">I</b><b class="tool-mini under">U</b><b class="tool-mini">田</b></div><small>字体</small></div>
        <div class="panic-tool"><div class="tool-row"><b class="tool-mini">左</b><b class="tool-mini">中</b><b class="tool-mini">右</b></div><div class="tool-row"><b class="tool-mini">换行</b><b class="tool-mini">合并</b></div><small>对齐方式</small></div>
        <div class="panic-tool"><div class="tool-row"><b class="tool-select">常规</b></div><div class="tool-row"><b class="tool-mini">¥</b><b class="tool-mini">%</b><b class="tool-mini">,</b></div><small>数字</small></div>
        <div class="panic-tool"><b class="tool-big">行和列</b><small>单元格</small></div>
        <div class="panic-tool"><b class="tool-big">条件格式</b><small>样式</small></div>
        <div class="panic-tool"><b class="tool-big">排序和筛选</b><small>编辑</small></div>
      </div>
    </div>
    <div class="panic-formula"><span class="panic-namebox">E4</span><span class="panic-fx">fx</span><div class="panic-formula-input">=SUM(C4:D4)</div></div>
    <div class="panic-grid"><table>
      <colgroup><col class="col-head"><col class="col-a"><col class="col-b"><col><col><col><col><col><col></colgroup>
      <thead><tr><th></th>${['A','B','C','D','E','F','G','H'].map((c,i)=>`<th${i===4?' class="selected-col"':''}>${c}</th>`).join('')}</tr></thead>
      <tbody>${rows.join('')}</tbody>
    </table></div>
    <div class="panic-sheetbar"><span class="sheet-nav">◀ ▶</span><span class="sheet-tab active">预算明细</span><span class="sheet-tab">执行进度</span><span class="sheet-tab">差异分析</span><span class="sheet-plus">+</span></div>
    <footer class="panic-status"><span>就绪</span><span>平均值: 21,800  计数: 1  求和: 21,800</span><span>100%</span><span>− ━━━━━━ +</span></footer>
  </div>`;
}
function wordMarkup(){
  return `<div class="panic-sheet panic-word">
    <header class="panic-title"><span class="panic-applogo">W</span><span class="panic-file">产品设计规范 v2.3.docx</span><span class="panic-saved">已保存到这台电脑</span><span class="panic-search">搜索</span><span class="panic-user">S</span></header>
    <div class="panic-ribbon">
      <div class="panic-tabs"><span class="active">开始</span><span>插入</span><span>设计</span><span>布局</span><span>引用</span><span>邮件</span><span>审阅</span><span>视图</span></div>
      <div class="panic-toolbar">
        <div class="panic-tool"><span class="tool-big">粘贴</span><small>剪贴板</small></div>
        <div class="panic-tool"><div class="tool-row"><b class="tool-select">等线</b><b class="tool-select num">小四</b></div><div class="tool-row"><b class="tool-mini">B</b><b class="tool-mini italic">I</b><b class="tool-mini under">U</b><b class="tool-mini">A</b></div><small>字体</small></div>
        <div class="panic-tool"><div class="tool-row"><b class="tool-mini">左</b><b class="tool-mini">中</b><b class="tool-mini">右</b><b class="tool-mini">两端</b></div><div class="tool-row"><b class="tool-mini">项目符号</b><b class="tool-mini">编号</b></div><small>段落</small></div>
        <div class="panic-tool"><div class="tool-row"><b class="tool-style">AaBbCc 标题 1</b></div><div class="tool-row"><b class="tool-style">AaBbCc 正文</b></div><small>样式</small></div>
        <div class="panic-tool"><b class="tool-big">查找</b><small>编辑</small></div>
      </div>
    </div>
    <div class="panic-docwrap"><div class="panic-page">
      <h1>产品设计规范</h1>
      <p class="doc-meta">文档编号：PD-SPEC-023 · 版本 v2.3 · 更新日期 2026-12-18</p>
      <h2>1. 目标与范围</h2>
      <p>本规范用于统一桌面端产品的界面结构、交互反馈与视觉语言，覆盖窗口布局、导航、表单、消息与空状态等基础组件，供设计与研发在评审和实现时共同遵循。</p>
      <h2>2. 布局原则</h2>
      <p>桌面端采用稳定的三栏结构：左侧导航负责模块切换，中间列表承载会话或文档，右侧区域展示当前内容。窗口宽度不足 720px 时，应优先收起中间列表，保证正文阅读区域不被压缩。</p>
      <ul>
        <li>主要操作固定放在内容区右上角，避免随滚动位置变化；</li>
        <li>同一层级内的间距使用 4px 栅格，卡片圆角统一为 8px；</li>
        <li>危险操作必须二次确认，确认按钮使用红色语义色。</li>
      </ul>
      <h2>3. 交互反馈</h2>
      <p>所有异步操作都需要明确的加载、成功与失败状态。加载超过 300ms 时展示骨架屏或加载指示器；失败后保留用户输入并提供重试入口。弹层关闭后应回到触发元素，保持键盘焦点连续。</p>
      <h2>4. 视觉与排版</h2>
      <p>正文使用 14px 字号与 1.6 倍行高，标题层级不超过三级。强调信息使用字重与字号区分，避免大面积高饱和色块。表格隔行使用浅灰底色，选中行使用品牌色 8% 透明度高亮。</p>
      <h2>5. 评审流程</h2>
      <p>设计稿需在评审前一个工作日同步至项目空间，并附上交互说明与边界状态。评审通过后由设计负责人更新版本记录，研发按最新标注实现。</p>
      <p class="doc-sign">设计中心 · 2026 年 12 月</p>
    </div></div>
    <footer class="panic-status"><span>第 1 页，共 1 页</span><span>786 个字</span><span>简体中文(中国)</span><span>100%</span><span>− ━━━ +</span></footer>
  </div>`;
}
function terminalMarkup(){
  return `<div class="panic-sheet panic-term">
    <header class="panic-term-bar"><span class="term-tab active">Windows PowerShell</span><span class="term-plus">+</span><span class="term-x">×</span></header>
    <div class="panic-term-body">
      <div>Windows PowerShell</div>
      <div>版权所有 (C) Microsoft Corporation。保留所有权利。</div>
      <div></div>
      <div>尝试新的跨平台 PowerShell https://aka.ms/pscore6</div>
      <div></div>
      <div><span class="term-prompt">PS D:\Work\portal&gt;</span> git status</div>
      <div>On branch main</div>
      <div>Your branch is up to date with 'origin/main'.</div>
      <div></div>
      <div>nothing to commit, working tree clean</div>
      <div><span class="term-prompt">PS D:\Work\portal&gt;</span> npm run build</div>
      <div></div>
      <div>&gt; portal-web@1.4.0 build</div>
      <div>&gt; vite build</div>
      <div></div>
      <div>vite v5.4.11 building for production...</div>
      <div>✓ 182 modules transformed.</div>
      <div>dist/index.html                   0.87 kB │ gzip:  0.48 kB</div>
      <div>dist/assets/index-8f2c1a.css    42.16 kB │ gzip:  8.92 kB</div>
      <div>dist/assets/index-4d9a7e.js    318.42 kB │ gzip: 96.18 kB</div>
      <div class="term-ok">✓ built in 4.82s</div>
      <div></div>
      <div><span class="term-prompt">PS D:\Work\portal&gt;</span> git log --oneline -3</div>
      <div>c4f81e2 Merge branch 'feat/order-export'</div>
      <div>a91d7b4 fix: correct date range filter</div>
      <div>7e2d310 feat: add order export api</div>
      <div></div>
      <div><span class="term-prompt">PS D:\Work\portal&gt;</span> <span class="term-cursor">▌</span></div>
    </div>
  </div>`;
}
function panicMarkup(template){
  if(template==='word')return wordMarkup();
  if(template==='terminal')return terminalMarkup();
  return excelMarkup();
}
function showPanic(){
  if(panicShown)return;
  panicShown=true;
  closeImageViewer();
  suspendMediaForPanic();
  const template=['excel','word','terminal'].includes(appSettings.panicTemplate)?appSettings.panicTemplate:'excel';
  const cover=el('div','panic-cover');cover.id='panicCover';cover.tabIndex=-1;cover.innerHTML=panicMarkup(template);
  panicCover=cover;document.body.append(cover);
  const meta=template==='word'?['产品设计规范 v2.3 - Word','#185abd','#ffffff']:template==='terminal'?['Windows PowerShell','#202124','#e8eaed']:['Q3 预算执行表.xlsx - Excel','#217346','#ffffff'];
  document.title=meta[0];window.deskClient?.setTitleBarOverlay?.(meta[1],meta[2]);window.deskClient?.setPanicState?.(true,template);
  cover.focus({preventScroll:true});
}
function hidePanic(){
  if(!panicShown)return;
  panicShown=false;
  if(panicCover){panicCover.remove();panicCover=null;}
  resumeMediaAfterPanic();
  window.deskClient?.setPanicState?.(false);
  applySkinChrome(windowSkin||'chat');
  if(panicReturnToSecurity){panicReturnToSecurity=false;openSecurityPanel($('more'));}
}
function togglePanic(){if(panicShown)hidePanic();else showPanic();}
let toastTimer=null;
function showDeskToast(text){
  let toast=document.querySelector('.desk-toast');
  if(!toast){toast=el('div','desk-toast');toast.setAttribute('role','status');document.body.append(toast);}
  toast.textContent=text;toast.classList.add('show');clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>toast.classList.remove('show'),2400);
}
window.showDeskToast=showDeskToast;
function openImageViewer(src){
  closeImageViewer();
  const v=el('div','image-viewer');v.tabIndex=-1;
  const img=el('img','');img.src=src;img.alt='';
  const close=el('button','image-viewer-close');close.type='button';close.title='关闭 (Esc)';close.setAttribute('aria-label','关闭图片预览');close.append(icon('x'));
  close.onclick=e=>{e.stopPropagation();closeImageViewer();};
  v.append(img,close);v.onclick=()=>closeImageViewer();imageViewer=v;document.body.append(v);v.focus({preventScroll:true});
}
function closeImageViewer(){if(imageViewer){imageViewer.remove();imageViewer=null;}}
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&imageViewer){e.preventDefault();e.stopImmediatePropagation();closeImageViewer();}},true);
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&panicShown){e.preventDefault();e.stopImmediatePropagation();hidePanic();}},true);
let blurTimer=null;
window.addEventListener('focus',()=>{clearTimeout(blurTimer);});
window.deskClient?.onBossKey?.(()=>{if(panicShown){hidePanic();return;}showPanic();window.deskClient?.openFeishu?.(true);});
window.deskClient?.onTogglePanic?.(()=>togglePanic());
window.deskClient?.onShowPanic?.(()=>showPanic());
window.deskClient?.onWindowBlur?.(()=>{if(appSettings.autoHide===false)return;clearTimeout(blurTimer);blurTimer=setTimeout(()=>{if(!panicShown)showPanic();},280);});
function render() {
  refreshHeader();
  sourceAction.style.display=code?'':'none';
  codeRecords.style.display=code?'':'none';codeRecordsHr.style.display=code?'':'none';
  for(const b of menu.querySelectorAll('[data-channel]')){b.style.display=feeds[b.dataset.channel]?'':'none';b.querySelector('span').textContent=source==='小红书'?'发现':b.dataset.channel;}
  closeComments();closeImageViewer();
  liveCard=null;
  document.body.classList.toggle('code',code);document.body.classList.toggle('wecom',wecom);document.body.classList.toggle('ding',ding);document.body.classList.toggle('mini',mini);
  const skin=code?'code':wecom?'wecom':ding?'ding':'chat';
  applySkinChrome(skin);
  const search=$('query').closest('.search');
  if(ding){dingBrand.prepend($('account'));$('query').title='搜索 (Ctrl+Shift+F)';$('query').placeholder='搜索';}
  if(wecom)$('inboxTitle').after(search);else if(!ding)document.querySelector('.profile').after(search);
  document.querySelectorAll('#nav .navrow, #downloads').forEach(row=>{const old=row.querySelector('.rail-icon'),index=sections.indexOf(row.title);
    if(ding){if(old)old.replaceWith(dingNavIcon(dingIcons[index]||'circle'));}
    else if(wecom&&old)old.replaceWith(icon(wecomIcons[index]));
    else if(!wecom&&row.querySelector('.glyph')){const symbol=el('i','rail-icon');symbol.style.backgroundPositionY=-18*index+'px';row.querySelector('.glyph').replaceWith(symbol);}
  });
  $('inboxTitle').textContent=code?'Codex':wecom?'企业微信':'消息';
  setCaption();
  if(ding){dingSearch.append(search);dingActions.append(more);}
  else if(wecom)search.after(more);else (code?$('inboxTitle'):document.querySelector('.profile')).append(more);
  menu.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===(code?'code':wecom?'wecom':ding?'ding':'chat'))));
  const openFeishuLabel=code||wecom||ding?'打开工作客户端':'打开飞书客户端';realFeishuLabel.textContent=openFeishuLabel;realFeishu.title=openFeishuLabel+' (F8)';
  const other=section!=='消息';document.body.classList.toggle('section-open',other);$('section').hidden=!other;
  document.querySelectorAll('.navrow').forEach(n=>{n.classList.toggle('current',n.title===section);n.setAttribute('aria-pressed',String(n.title===section));});
  if (other) {
    $('history').replaceChildren();$('section').querySelector('h2').textContent=section;const pane=$('sectionBody');pane.replaceChildren();
    renderSectionBody(pane);$('section').scrollTop=0;
    return;
  }
  if(code){renderDev();return;}
  writeSkinnedValue('active-chat',String(active));
  const g=groups[active];paintChatHeader(active);$('members').textContent=isGroupChat(active)?(ding?'内部群':'群聊'):'';
  drawNotice();
  $('compose').placeholder=composePlaceholder(chatName(active));threads();
  $('threads').querySelector('.thread.selected')?.scrollIntoView({block:'nearest'});
  $('pins').querySelectorAll('.pin').forEach(paintPin);
  const history=$('history');history.replaceChildren();
  const chatIndex=active;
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
  const today=localDateKey(),timeline=chatTimeline(chatIndex).filter(m=>!(channel && m.url==='https://www.douyin.com/'));
  const multiDay=timeline.some(m=>{const d=m.date&&/^\d{4}-\d{2}-\d{2}$/.test(m.date)?m.date:today;return d!==today;});
  if(!wecom&&!ding&&!multiDay)history.append(el('div','message-divider','新消息'));
  let lastDay=multiDay?'':today,lastOwn=null;
  for (const msg of timeline) {
    const day=msg.date&&/^\d{4}-\d{2}-\d{2}$/.test(msg.date)?msg.date:today;
    if(day!==lastDay){history.append(el('div','chat-date',chatDayLabel(day)));lastDay=day;}
    const row=el('article','message'),content=el('div',''),sender=el('div','sender'),face=personFace(msg.who);
    sender.append(personLabel(msg.who),el('time','',msg.time||''));content.append(sender);
    if(editing){face.classList.add('editable-face');face.title='点击更换头像';face.onclick=()=>chooseFace(photo=>setPersonPhoto(msg.who,photo));}
    row.append(face,content);
    if (msg.url) {
      const card=el(editing?'div':'button','card'),poster=el('div','poster'),play=el('span','play'),foot=el('div','cardfoot'),title=el('strong','',msg.text);
      const url=msg.url===sources.抖音.账号?sources.抖音.推荐:msg.url===sources.小红书.账号?sources.小红书.推荐:msg.url,note=isNote(url);play.append(icon(note?'book-open':'play'));poster.append(play);foot.append(icon('link'),document.createTextNode(note?'小红书 · 笔记分享':'抖音 · 视频分享'));
      if(editing)makeEditable(title,value=>patchText(msg,value));
      card.append(poster,title,foot);if(!editing)card.onclick=()=>{card.hidden=true;content.classList.add('media-content');openMedia(content,url,'播放');};content.append(card);
    } else if (msg.image) {
      const wrap=el('div','image-bubble'),frame=el(editing?'div':'button','image-frame'),img=el('img','');img.src=msg.image;img.alt=msg.text||'图片';
      if(!editing){frame.type='button';frame.title='点击查看大图';frame.onclick=()=>openImageViewer(msg.image);}
      frame.append(img);wrap.append(frame);
      if(msg.reply?.text||msg.text){
        const caption=el('div','bubble image-caption');
        if(msg.reply?.text)caption.append(quoteBlock(msg.reply));
        if(msg.text){const span=el('span','bubble-text',msg.text);if(editing)makeEditable(span,value=>patchText(msg,value),{multiline:true,allowEmpty:true});caption.append(span);}
        wrap.append(caption);
      }
      content.append(wrap);
    } else {
      const bubble=richBubble(msg);content.append(bubble);
      if(editing){const span=bubble.querySelector('.bubble-text');if(span)makeEditable(span,value=>patchText(msg,value));}
    }
    if(editing){const del=el('button','msg-delete');del.title='删除消息';del.setAttribute('aria-label',del.title);del.append(icon('trash-2'));del.onclick=()=>removeMessage(msg);row.append(del);}
    history.append(row);
    if(ding&&msg.who==='我')lastOwn=content;
  }
  if(ding&&lastOwn)lastOwn.append(el('div','ding-read','全部已读'));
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
  if(code){(devThreads[devIndex]??=newThread()).turns.push({role:'user',text,time:nowTime(),...(link?{url:link}:{})});if(!devThreads[devIndex].title||devThreads[devIndex].title==='新对话')devThreads[devIndex].title=text.slice(0,16);saveThreads();channel='';input.value='';render();return;}
  records[active].push({who:'我',time:nowTime(),date:localDateKey(),text:link?(text.replace(matched,'').trim()||'分享了一条链接'):text,url:link});
  if(!saveRecords()){records[active].pop();return;}
  input.value='';channel='';render();input.focus();
};
$('compose').addEventListener('paste',async e=>{
  if(code||!e.clipboardData)return;
  const item=[...e.clipboardData.items].find(it=>it.kind==='file'&&it.type.startsWith('image/'));
  if(!item)return;
  const file=item.getAsFile();if(!file)return;
  e.preventDefault();
  const chat=active;
  try{
    const image=await compressChatImage(file),msg={who:'我',time:nowTime(),date:localDateKey(),text:'',image};
    records[chat].push(msg);
    if(!saveRecords()){records[chat].pop();return;}
    if(active===chat){channel='';render();$('compose').focus();}
  }catch{showDeskToast?.('图片读取失败，请换一张试试');}
});
initHeader();initConversation();initEdit();initDev();initMini();render();
