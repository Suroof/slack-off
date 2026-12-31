function drawNotice(){
  const prefs=groupPrefs[active]||{},text=prefs.notice??groups[active][3],bar=$('notice'),body=el('div','notice-copy'),by=el('small','','由 '),who=prefs.noticeBy??(records[active][0]?.who||'我');
  const textNode=el('div','notice-text'+(text?'':' empty'),text||'');
  if(editing){textNode.addEventListener('input',()=>textNode.classList.toggle('empty',!textNode.innerText.trim()));makeEditable(textNode,value=>{const next={...groupPrefs[active],notice:value};if(!next.noticeBy)next.noticeBy=who;next.noticeHidden=false;groupPrefs[active]=next;savePrefs();textNode.classList.toggle('empty',!value);},{multiline:true,allowEmpty:true});}
  by.append(personLabel(who),' 置顶');body.append(textNode,by);const close=el('button','');close.title='收起置顶公告';close.append(icon('x'));close.onclick=()=>{groupPrefs[active]={...groupPrefs[active],noticeHidden:true};savePrefs();bar.style.display='none';};bar.replaceChildren(icon('arrow-up'),body,close);bar.style.display=editing||(text&&!prefs.noticeHidden)?'flex':'none';
}
function quoteBlock(reply){
  const q=el('div','bubble-quote');q.append(el('strong','',personName(reply.who||'')),el('span','',reply.text||''));return q;
}
function richBubble(msg){
  const bubble=el('div','bubble'+(msg.reply?' has-quote':''));if(msg.reply?.text)bubble.append(quoteBlock(msg.reply));
  const text=el('span','bubble-text');for(const part of msg.text.split(/(https?:\/\/[^\s]+|@[\w\u4e00-\u9fff]+)/g)){
    if(part.startsWith('@')||/^https?:/.test(part))text.append(el('span','chat-ref',part));else text.append(part);
  }
  bubble.append(text);
  if(msg.ack){const mark=el('small','chat-ack');mark.append(icon('circle-check'),msg.ack);bubble.append(mark);}return bubble;
}
function initConversation(){
  const sharesIcon=el('i','chat-tab-icon');sharesIcon.style.background='#7d8aa5';sharesIcon.style.mask=`url('${iconUrl('message-circle')}') center/contain no-repeat`;$('shares').prepend(sharesIcon);
  for(const [label,glyph,tint] of [['群公告','megaphone','#e77c21'],['云文档','files','#4275d9'],['置顶','pin','#169e91'],['文件','folder','#e6a522']]){
    const b=el('button','chat-tab'),symbol=el('i','chat-tab-icon');symbol.style.backgroundColor=tint;symbol.style.mask=`url('${iconUrl(glyph)}') center/contain no-repeat`;b.append(symbol,label);$('shares').before(b);b.onclick=()=>{
      const p=openPanel(b,label);if(label==='群公告'||label==='置顶'){const text=groupPrefs[active]?.notice??groups[active][3],fallback=label==='置顶'?'暂无置顶内容':'暂无置顶公告';p.append(el('p','',text||fallback));if(text&&label==='群公告')p.append(panelButton('在会话中查看',()=>{p.hidePopover();closeComments();drawNotice();}));}else p.append(el('p','',label==='文件'?'暂无共享文件':'暂无共享文档'));
    };
  }
  for(const [label,glyph] of [['文字大小','type'],['表情','smile'],['提及成员','at-sign'],['插入内容','circle-plus'],['展开输入框','expand']]){
    const b=el('button','');b.type='button';b.title=label;b.append(icon(glyph));$('composeTools').append(b);b.onclick=()=>{
      const input=$('compose');if(label==='展开输入框'){input.closest('form').classList.toggle('composer-expanded');input.focus();return;}
      const p=openPanel(b,label),choices=label==='文字大小'?['标准','大字']:label==='表情'?['😊','👍','🎉']:label==='提及成员'?[...new Set([...records[active].map(m=>m.who),...(discussions[active]||[]).map(m=>m[0])].map(personName))]:['链接','待办'];
      for(const choice of choices)p.append(panelButton(choice,()=>{if(label==='文字大小')input.style.fontSize=choice==='大字'?'17px':'';else input.setRangeText(label==='提及成员'?'@'+choice+' ':label==='插入内容'?(choice==='链接'?'https://':'☐ '):choice,input.selectionStart,input.selectionEnd,'end');p.hidePopover();input.focus();}));
      p.style.top=Math.max(4,b.getBoundingClientRect().top-p.offsetHeight-6)+'px';
    };
  }
}
