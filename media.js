let mediaSuspended = null;
function suspendMediaForPanic(){
  const guest=liveCard?.querySelector('webview');
  if(!guest||!guest.isConnected||mediaSuspended)return;
  mediaSuspended={guest,wasPlaying:false};
  try{guest.setAudioMuted(true);}catch{}
  guest.executeJavaScript(`(()=>{const v=[...document.querySelectorAll('video')];const playing=v.some(x=>!x.paused&&!x.ended);v.forEach(x=>x.pause());return playing;})()`).then(playing=>{if(mediaSuspended?.guest===guest)mediaSuspended.wasPlaying=playing;}).catch(()=>{});
}
function resumeMediaAfterPanic(){
  const state=mediaSuspended;
  mediaSuspended=null;
  if(!state||!state.guest.isConnected)return;
  try{state.guest.setAudioMuted(false);}catch{}
  if(state.wasPlaying)state.guest.executeJavaScript(`(()=>{const v=[...document.querySelectorAll('video')].find(x=>x.currentTime>0)||document.querySelector('video');v?.play().catch(()=>{});})()`).catch(()=>{});
}
function openMedia(content,url,kind) {
  if(mediaSuspended && !mediaSuspended.guest.isConnected) mediaSuspended=null;
  if (liveCard?.isConnected) liveCard.dispatchEvent(new Event('release'));
  const box=el('div','inline-media'),stage=el('div','media-stage'),guest=document.createElement('webview'),status=el('div','media-status','加载中…'),bar=el('div','media-bar');
  liveCard=box;
  box.addEventListener('release',()=>{box.remove();content.querySelector('.card')?.removeAttribute('hidden');content.classList.remove('media-content');});
  const action=(label,glyph,fn)=>{const b=el('button','');b.title=label;b.setAttribute('aria-label',label);b.append(icon(glyph));b.onclick=fn;bar.append(b);};
  const close=()=>{channel='';render();};
  function replace(next,type) {box.remove();openMedia(content,next,type);}
  const note=isNote(url),list=note?url===sources.小红书.推荐:kind==='精选'||kind==='关注';
  const recommend=!note&&(kind==='推荐'||url===sources.抖音.推荐);
  const head=el('div','media-head');head.append(icon(kind==='账号'?'user-round':note?'file-text':'file-video'),el('span','media-title',kind==='账号'?'账号中心':note?'图文预览':list?'内容列表':'内容预览'));
  let timer;
  const startTimer=label=>{clearTimeout(timer);status.textContent=label;timer=setTimeout(()=>fail(label+'超时'),30000);};
  if (!list && kind!=='账号') box.classList.add('resizable');
  if(note && !list)box.classList.add('note-detail');
  if(note && !list && kind!=='账号')action('返回发现','arrow-left',()=>replace(sources.小红书.推荐,'推荐'));
  if (recommend) {
    action('下一页','skip-forward',()=>{if(box.classList.contains('ready')) guest.send('next-video');});
  }
  action('收起 (Esc)','x',close);guest.setAttribute('partition',note?'persist:xhs':'persist:video');
  if (box.classList.contains('resizable')) {
    const saved=readJSON('desk-video-size',null,v=>v&&Number.isFinite(v.width)&&Number.isFinite(v.height)&&v.width>0&&v.height>0);if(saved){box.style.width=saved.width+'px';box.style.height=saved.height+'px';}
    const grip=el('span','size-grip');grip.title='调整预览大小';grip.append(icon('move-diagonal-2'));(code?bar:box).append(grip);
    grip.onpointerdown=e=>{
      const {width,height}=box.getBoundingClientRect(),x=e.clientX,y=e.clientY;
      grip.setPointerCapture(e.pointerId);e.preventDefault();
      grip.onpointermove=p=>{box.style.width=width+p.clientX-x+'px';box.style.height=height+p.clientY-y+'px';};
      grip.onlostpointercapture=()=>{grip.onpointermove=null;const r=box.getBoundingClientRect();writeJSON('desk-video-size',{width:r.width,height:r.height});};
    };
  }
  const fail=text=>{clearTimeout(timer);if (!guest.isConnected) return;box.classList.remove('ready');guest.remove();const retry=el('button','', '重试');retry.onclick=()=>replace(url,kind);status.replaceChildren(document.createTextNode(text),retry);};
  function inspect() {
    if (!guest.isConnected) return;
    if (kind==='账号'||(note&&!list)) {clearTimeout(timer);box.classList.add('ready');if(kind==='账号')box.classList.add('account-view');return;}
    startTimer(list?'读取内容列表':'等待播放');guest.send('inspect-media',list,recommend);
  }
  guest.addEventListener('ipc-message',event=>{
      if (event.channel==='desk-close') {close();return;}
      if (event.channel!=='media-result') return;
      const result=event.args[0];
      if (!guest.isConnected) return;
      if (!result) return fail(note?'内容未加载，请先在头像菜单登录账号':list?'没有读到可展示的内容':'没有读到可播放的内容');
      clearTimeout(timer);
      if (!list) {box.classList.add('ready');return;}
      if (!result.length) return fail('没有读到可展示的内容');
      guest.remove();box.classList.add('catalog');stage.replaceChildren();
      for (const item of result) {
        const b=el('button','work'),img=el('img','');img.alt='';if (item.cover) {img.src=item.cover;b.append(img);}
        b.append(el('span','',item.title));b.onclick=()=>replace(item.url,'播放');stage.append(b);
      }
  });
  guest.addEventListener('dom-ready',inspect);
  guest.addEventListener('did-fail-load',e=>{if(e.isMainFrame && e.errorCode!==-3) fail('内容未能加载：'+e.errorDescription);});
  startTimer('打开内容页面');guest.src=url;stage.append(guest,status);box.append(head,stage,bar);content.append(box);box.scrollIntoView({block:'nearest'});
}
async function readVideoComments(thread,source,knownIds) {
  const v=document.querySelector('video[data-desk-playing]'),item=v.closest('[data-e2e-vid]')||document;
  const video=item.getAttribute?.('data-e2e-vid')||v.currentSrc;
  if(source && source!==video) throw Error('视频已切换');
  const list=()=>item.querySelector('[data-e2e="comment-list"]')||document.querySelector('[data-e2e="comment-list"]');
  if(!list()) (item.querySelector('[data-e2e="feed-comment-icon"]')||document.querySelector('[data-e2e="detail-comment-icon"]'))?.click();
  const expand=n=>[...n.querySelectorAll('span,button,div')].find(e=>!e.childElementCount && /^(?:展开|查看更多|查看全部).*回复/.test(e.textContent.trim()));
  const target=thread && list()?.querySelector(`[data-desk-thread="${CSS.escape(thread)}"]`);
  const before=target?.querySelectorAll('.comment-item-info-wrap').length;
  if(thread){const button=target && expand(target);if(!button) throw Error();button.click();}
  const known=knownIds && new Set(knownIds),sheet=known && document.getElementById('desk-video-style')?.sheet;
  if(sheet) sheet.disabled=true;
  try {
  if(known){
    const panel=list();if(!panel) throw Error();
    let scroller=panel;
    while(scroller && !(scroller.scrollHeight>scroller.clientHeight && /auto|scroll|overlay/.test(getComputedStyle(scroller).overflowY))) scroller=scroller.parentElement;
    if(scroller) scroller.scrollTop=scroller.scrollHeight;
    else panel.lastElementChild?.scrollIntoView({block:'end'});
  }
  for(let i=0;i<50;i++){
    if(!v.matches('[data-desk-playing]')||!v.isConnected||(!item.hasAttribute?.('data-e2e-vid')&&video!==v.currentSrc)) throw Error();
    const panel=list(),rows=[];
    for(const n of panel?.querySelectorAll('[data-e2e="comment-item"]')||[]){
      if(n.parentElement.closest('[data-e2e="comment-item"]')) continue;
      const parts=[];
      for(const info of n.querySelectorAll('.comment-item-info-wrap')){
      const content=info.nextElementSibling,who=info.querySelector('a')?.textContent.trim();
      if(!who||!content) continue;
      const copy=content.cloneNode(true);for(const img of copy.querySelectorAll('img')) img.replaceWith(img.alt||'[图片]');
      let block=info.parentElement;while(block!==n && !block.querySelector('.comment-item-stats-container')) block=block.parentElement;
      const likes=block.querySelector('.comment-item-stats-container p:first-child span')?.textContent.trim()||'';
      const count=likes.replaceAll(',','').match(/^(\d+(?:\.\d+)?)(万|亿)?\+?$/);
      parts.push({who,photo:(parts.length?block:n).querySelector('.comment-item-avatar img')?.src,text:copy.textContent.trim(),time:content.nextElementSibling?.textContent.trim(),likes:count?likes:'',score:count?Number(count[1])*({万:10000,亿:100000000}[count[2]]||1):-1});
      }
      if(parts.length){const id=n.dataset.deskThread ||= crypto.randomUUID();rows.push({...parts[0],id,replies:parts.slice(1),more:expand(n)?.textContent.trim()});}
    }
    const end=panel && [...panel.querySelectorAll('span,div,p')].some(e=>!e.childElementCount && !e.closest('[data-e2e="comment-item"]') && /^(?:暂时)?没有更多(?:评论)?了?[~～。]?$/.test(e.textContent.trim()));
    if((!known || end || rows.some(r=>!known.has(r.id))) && (!thread || target.querySelectorAll('.comment-item-info-wrap').length>before) && (rows.length||/暂无评论|还没有评论/.test(panel?.textContent||''))) return {video,rows,end};
    await new Promise(resolve=>setTimeout(resolve,200));
  }
  throw Error();
  }finally{if(sheet) sheet.disabled=false;}
}
