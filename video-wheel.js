const { ipcRenderer } = require('electron');
async function findMedia(list,recommend) {
  for (let i=0;i<80;i++) {
    if (recommend && location.pathname.startsWith('/jingxuan')) {
      const nav=[...document.querySelectorAll('a')].find(a=>a.innerText.trim()==='推荐');
      if (nav && !nav.dataset.deskSelected) {nav.dataset.deskSelected='1';nav.click();}
      await new Promise(resolve=>setTimeout(resolve,250));continue;
    }
    if (list) {
      const items=new Map();
      for (const a of document.querySelectorAll('a[href]')) {
        if(location.hostname.endsWith('.xiaohongshu.com')){
          const u=new URL(a.href);if(u.origin!==location.origin || !/^\/(?:explore|discovery\/item)\/[\da-f]+\/?$/i.test(u.pathname))continue;
          const card=a.closest('section')||a,img=card.querySelector('img'),title=card.querySelector('.title')?.textContent.trim()||img?.alt||a.textContent.trim();
          if(title && !items.has(u.pathname))items.set(u.pathname,{url:u.href,title,cover:img?.currentSrc||img?.src});continue;
        }
        const u=new URL(a.href), id=u.pathname.match(/^\/video\/(\d+)/)?.[1] || u.searchParams.get('modal_id');
        if (!/^\d+$/.test(id||'')) continue;
        const img=a.querySelector('img'), title=(img?.alt || a.innerText || a.title || '').trim();
        if (title) items.set(id,{url:'https://www.douyin.com/video/'+id,title,cover:img?.currentSrc});
      }
      if (items.size) return [...items.values()];
    } else {
      const videos=[...document.querySelectorAll('video')].filter(v=>v.currentSrc && v.getBoundingClientRect().width);
      const v=recommend?document.querySelector('[data-e2e="feed-active-video"] video'):videos.find(v=>!v.paused) || videos.find(v=>{const r=v.getBoundingClientRect();return r.top<innerHeight && r.bottom>0;});
      if (v?.currentSrc) {
        v.dataset.deskPlaying='';v.controls=true;v.muted=true;
        if (recommend) v.dataset.deskFeed='';
        let css=document.getElementById('desk-video-style');
        if(!css){css=document.createElement('style');css.id='desk-video-style';document.head.append(css);}
        css.textContent='body *:not(:has(video[data-desk-playing])):not(video[data-desk-playing]){display:none!important}html,body,body *:has(video[data-desk-playing]){position:static!important;transform:none!important;overflow:visible!important;clip-path:none!important;margin:0!important;padding:0!important}video[data-desk-playing]{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;object-fit:contain!important;background:#111!important;z-index:2147483647!important}';
        if(recommend){
          css.textContent='html,body{overflow:hidden!important;background:#111!important}body *{visibility:hidden!important}body video[data-desk-feed]{visibility:visible!important;position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;object-fit:contain!important;background:#111!important}body *:has(video[data-desk-feed]){transform:none!important;contain:none!important;overflow:visible!important;filter:none!important}';
          if(!document.documentElement.dataset.deskFeedObserved){document.documentElement.dataset.deskFeedObserved='1';
            new MutationObserver(()=>{
              const active=document.querySelector('[data-e2e="feed-active-video"] video'),old=document.querySelector('video[data-desk-feed]');
              if(!active||active===old) return;
              if(old){delete old.dataset.deskFeed;delete old.dataset.deskPlaying;}
              active.dataset.deskFeed='';active.dataset.deskPlaying='';active.controls=true;active.muted=true;
            }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['data-e2e']});
          }
        }
        v.play().catch(()=>{});return true;
      }
    }
    await new Promise(resolve=>setTimeout(resolve,250));
  }
  return null;
}
ipcRenderer.on('inspect-media',async (_,list,recommend)=>{
  try { ipcRenderer.sendToHost('media-result',await findMedia(list,recommend)); }
  catch { ipcRenderer.sendToHost('media-result',null); }
});
function nextVideo(){document.querySelector('[data-e2e="video-switch-next-arrow"]')?.click();}
ipcRenderer.on('next-video',nextVideo);
let lastWheel=-Infinity;
window.addEventListener('wheel',event=>{
  if(event.ctrlKey || event.deltaY<=0 || !document.querySelector('video[data-desk-feed]')) return;
  event.preventDefault();event.stopImmediatePropagation();
  const now=performance.now();if(now-lastWheel>220) nextVideo();lastWheel=now;
},{capture:true,passive:false});
window.addEventListener('keydown',event=>{
  if(event.key!=='Escape') return;
  event.preventDefault();event.stopImmediatePropagation();
  ipcRenderer.sendToHost('desk-close');
},{capture:true});
const silence=()=>document.querySelectorAll('video').forEach(v=>v.muted=true);
window.addEventListener('play',event=>{if(event.target.tagName==='VIDEO')event.target.muted=true;},true);
window.addEventListener('DOMContentLoaded',silence);
setTimeout(silence,1200);
