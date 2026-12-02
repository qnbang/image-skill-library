import {skillPreviews} from './skill-previews.js?v=1';
const $ = (s) => document.querySelector(s);
const STORAGE_KEY = 'qnbang-skill-library:personal:v1';
const PAGE_SIZE = 24;
const SOURCE_LABELS = { installed: '설치 파일 확인', public: '공개 참고 · 설치 별도', custom: '직접 등록 · 설치 별도' };
const PALETTE = {
  marketing: ['#9a4c18', '#fff1e5'], design: ['#7650a5', '#f4eefa'], media: ['#a43d66', '#fdeef4'],
  documents: ['#236d58', '#eaf6ef'], knowledge: ['#3d6495', '#eef3fc'], automation: ['#9a6915', '#fff7df'],
  web: ['#4d54aa', '#eeefff'], mobile: ['#3f7150', '#eef7ef'], backend: ['#3b6d78', '#eaf5f7'],
  security: ['#a04444', '#fff0ee'], development: ['#56616e', '#eef1f4'], skills: ['#65519a', '#f1edfa'],
};
const ICONS = {
  marketing: [['path', {d:'m3 10 12-5v14L3 14z M15 8l5-2v12l-5-2 M6 15l1 6h4l-2-5'}]],
  design: [['path',{d:'m4 17 12-12 4 4L8 21H4z M13 8l4 4 M4 4h5 M4 4v5'}]],
  media: [['rect',{x:3,y:5,width:18,height:14,rx:2}],['path',{d:'m10 9 5 3-5 3z'}]],
  documents: [['path',{d:'M6 3h8l4 4v14H6z M14 3v5h4 M9 12h6 M9 16h6'}]],
  knowledge: [['circle',{cx:10,cy:10,r:6}],['path',{d:'m15 15 6 6 M8 10h4 M10 8v4'}]],
  automation: [['path',{d:'M19 8a8 8 0 0 0-14-2 M5 6V2 M5 6h4 M5 16a8 8 0 0 0 14 2 M19 18v4 M19 18h-4 M13 7l-4 6h4l-2 4'}]],
  web: [['rect',{x:3,y:4,width:18,height:16,rx:2}],['path',{d:'M3 9h18 M7 6.5h.1 M10 6.5h.1 M7 13h4 M7 16h10'}]],
  mobile: [['rect',{x:6,y:2,width:12,height:20,rx:2}],['path',{d:'M10 5h4 M11 19h2'}]],
  backend: [['ellipse',{cx:12,cy:5,rx:8,ry:3}],['path',{d:'M4 5v14c0 4 16 4 16 0V5 M4 12c0 4 16 4 16 0'}]],
  security: [['path',{d:'m12 2 8 4v6c0 5-8 10-8 10S4 17 4 12V6z M8 12l3 3 5-6'}]],
  development: [['path',{d:'m8 6-6 6 6 6 M16 6l6 6-6 6 M14 4l-4 16'}]],
  skills: [['rect',{x:3,y:3,width:7,height:7,rx:1}],['rect',{x:14,y:3,width:7,height:7,rx:1}],['rect',{x:3,y:14,width:7,height:7,rx:1}],['path',{d:'M17.5 14v7 M14 17.5h7'}]],
};
let catalog, publicCatalog, categories = [], allSkills = [], personal = { schemaVersion:1, entries:{}, customSkills:[] };
let editingCustomId = null;
let state = { source:'all', view:'active', category:'all', query:'', sort:'recommended', limit:PAGE_SIZE };

function el(tag, attrs={}, text) {
  const element = document.createElement(tag);
  for (const [key,value] of Object.entries(attrs)) if (value !== undefined && value !== null) element.setAttribute(key,String(value));
  if (text !== undefined) element.textContent=text;
  return element;
}
function icon(category) {
  const wrapper=el('span',{class:'category-icon','aria-hidden':'true'});
  const [color,bg]=PALETTE[category] || PALETTE.skills;
  wrapper.style.setProperty('--category-color',color); wrapper.style.setProperty('--category-bg',bg);
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'); svg.setAttribute('viewBox','0 0 24 24');
  for (const [tag,attrs] of ICONS[category] || ICONS.skills) {
    const shape=document.createElementNS(svg.namespaceURI,tag);
    for (const [key,value] of Object.entries(attrs)) shape.setAttribute(key,value);
    svg.append(shape);
  }
  wrapper.append(svg);return wrapper;
}
function starButton(skill) {
  const b=el('button',{type:'button',class:'star-button','aria-label':`${skill.title} 즐겨찾기`,'aria-pressed':!!entry(skill.id).favorite});
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d','m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z');svg.append(path);b.append(svg);
  b.addEventListener('click',()=>{setEntry(skill.id,{favorite:!entry(skill.id).favorite});render();});return b;
}
const entry=(id)=>personal.entries[id] || {};
const categoryOf=(skill)=>entry(skill.id).category || skill.category;
const categoryTitle=(id)=>categories.find(c=>c.id===id)?.title || 'AI·스킬 관리';
function safeUrl(value) {
  try {const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;} catch{return null;}
}
function notify(message){$('#appStatus').textContent=message;}
function persist(){
  try {localStorage.setItem(STORAGE_KEY,JSON.stringify(personal));return true;}
  catch {notify('브라우저 저장에 실패했습니다. 내 정리 관리에서 파일로 내보내 주세요.');return false;}
}
function setEntry(id,patch){personal.entries[id]={...entry(id),...patch};return persist();}
function validatePersonal(raw) {
  if (!raw || raw.schemaVersion!==1 || typeof raw.entries!=='object' || raw.entries===null || Array.isArray(raw.entries) || !Array.isArray(raw.customSkills)) throw Error('이 라이브러리에서 내보낸 정리 파일을 선택해 주세요.');
  if (Object.keys(raw.entries).length>5000 || raw.customSkills.length>500) throw Error('가져올 수 있는 정리 항목 수를 초과했습니다.');
  const result={schemaVersion:1,entries:{},customSkills:[]};
  const ids=new Set(categories.map(c=>c.id));
  for (const [id,value] of Object.entries(raw.entries)) {
    if (!/^(installed|public|custom):[\p{L}\p{N}_.:-]{1,240}$/u.test(id) || !value || typeof value!=='object') continue;
    const item={};
    for(const k of ['favorite','archived']) if(typeof value[k]==='boolean')item[k]=value[k];
    if (ids.has(value.category))item.category=value.category;
    if (typeof value.note==='string')item.note=value.note.slice(0,4000);
    result.entries[id]=item;
  }
  const seen=new Set();
  for(const item of raw.customSkills){
    if(!item || !/^custom:[a-zA-Z0-9-]{1,80}$/.test(item.id) || seen.has(item.id) || typeof item.title!=='string' || !item.title.trim() || typeof item.summary!=='string')continue;
    seen.add(item.id);
    result.customSkills.push({id:item.id,title:item.title.slice(0,100),summary:item.summary.slice(0,1000),name:typeof item.name==='string'?item.name.slice(0,160):'',category:ids.has(item.category)?item.category:'skills',url:safeUrl(item.url),source:'custom',provider:'직접 등록',requirements:'목록에 기록한 항목입니다. 실제 설치·실행 여부는 별도로 확인합니다.'});
  }
  return result;
}
const previewCache=new Map();
function previewsFor(skill){if(!previewCache.has(skill.id))previewCache.set(skill.id,skillPreviews(skill,publicCatalog.styles));return previewCache.get(skill.id);}
function referenceCategory(s){const tags=(s.useCases||[]).join(' ');return /카드뉴스|캐러셀|썸네일/.test(tags)?'marketing':/슬라이드|발표/.test(tags)?'documents':/(video|영상|animation|움직)/i.test(s.titleKo+' '+s.skill)?'media':'design';}
function rebuildSkills(){
  previewCache.clear();
  const references=publicCatalog.skills.map(s=>({id:'public:'+s.id,name:s.skill,title:s.titleKo,summary:s.oneLine,category:referenceCategory(s),source:'public',provider:'공개 제작 스킬',requirements:s.caveat || '실행 조건과 설치 여부를 먼저 확인합니다.',url:s.skillUrl || s.sourceUrl,example:s.exampleRequestKo,galleryId:s.id,execution:s.execution,tags:[...(s.useCases||[]),...(s.moods||[])]}));
  allSkills=[...catalog.skills,...references,...personal.customSkills];
}
function baseSkills(){return allSkills.filter(s=>state.source==='all'||s.source===state.source);}
function filteredSkills(){
  const q=state.query.trim().normalize('NFKC').toLocaleLowerCase('ko');
  const results=baseSkills().filter(s=>{
    const e=entry(s.id);
    if(state.view==='archived'?!e.archived:e.archived)return false;
    if(state.view==='favorites'&&!e.favorite)return false;
    if(state.category!=='all'&&categoryOf(s)!==state.category)return false;
    const searchable=[s.title,s.name,s.summary,s.provider,(s.tags||[]).join(' '),categoryTitle(categoryOf(s)),e.note].join(' ').normalize('NFKC').toLocaleLowerCase('ko');
    return !q||q.split(/\s+/).every(word=>searchable.includes(word));
  });
  const compare=(a,b)=>(a.title||a.name).localeCompare(b.title||b.name,'ko');
  if(state.sort==='provider')results.sort((a,b)=>a.provider.localeCompare(b.provider,'ko')||compare(a,b));
  else if(state.sort==='name')results.sort(compare);
  else results.sort((a,b)=>Number(!previewsFor(b)[0].illustrative)-Number(!previewsFor(a)[0].illustrative)||Number(b.source==='public')-Number(a.source==='public')||categories.findIndex(c=>c.id===categoryOf(a))-categories.findIndex(c=>c.id===categoryOf(b))||compare(a,b));
  return results;
}
function renderCategories(){
  $('#categoryGrid').replaceChildren(...categories.map(c=>{
    const count=baseSkills().filter(s=>categoryOf(s)===c.id&&(state.view==='archived'?entry(s.id).archived:!entry(s.id).archived)&&(state.view!=='favorites'||entry(s.id).favorite)).length;
    const b=el('button',{type:'button',class:'category-card','data-category':c.id,'aria-pressed':state.category===c.id,'aria-label':`${c.title} ${count}개`});
    const copy=el('span',{class:'category-copy'}),title=el('span',{class:'category-title'},c.title);title.append(el('span',{class:'category-count'},count));copy.append(title,el('small',{},c.examples));b.append(icon(c.id),copy);
    b.addEventListener('click',()=>{state.category=state.category===c.id?'all':c.id;state.limit=PAGE_SIZE;updateUrl();render();document.querySelector('.skills-section').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'});});return b;
  }));
}
function card(skill){
  const e=entry(skill.id),c=categoryOf(skill),previews=previewsFor(skill),preview=previews[0];const article=el('article',{class:'skill-card','data-skill':skill.id});
  const cover=el('button',{type:'button',class:'skill-cover','aria-label':`${skill.title} 이미지 크게 보기`});
  cover.append(el('img',{src:preview.image,alt:preview.title,loading:'lazy',decoding:'async'}),el('span',{class:'preview-kind'},preview.illustrative?'설명용 형식 예시':'공개 이미지 예시'),el('span',{class:'preview-count'},`${previews.length}장 · 크게 보기`));
  cover.addEventListener('click',()=>openDetail(skill.id));
  const copy=el('div',{class:'skill-card-body'}),top=el('div',{class:'card-top'}),label=el('span',{class:'card-category'});label.append(icon(c),el('span',{},categoryTitle(c)));top.append(label,starButton(skill));
  copy.append(top,el('h3',{},skill.title),el('p',{class:'card-summary'},skill.summary),el('p',{class:'card-name'},skill.name),el('p',{class:'card-meta'},skill.provider));
  const bottom=el('div',{class:'card-bottom'}),info=el('small',{},e.note?'메모 있음':SOURCE_LABELS[skill.source]);if(e.note)info.classList.add('note-indicator');
  const open=el('button',{type:'button',class:'open-detail','aria-label':`${skill.title} 자세히 보기`},'예시 크게 보기');open.addEventListener('click',()=>openDetail(skill.id));bottom.append(info,open);copy.append(bottom);article.append(cover,copy);return article;
}
function render(){
  renderCategories();const filtered=filteredSkills();
  $('#skillsGrid').replaceChildren(...filtered.slice(0,state.limit).map(card));
  const scope=state.category==='all'?'전체 분야':categoryTitle(state.category);
  const source={installed:'설치된 스킬',public:'공개 제작 스킬',custom:'직접 등록한 스킬',all:'모든 스킬'}[state.source];
  $('#skillsHeading').textContent=state.view==='favorites'?'즐겨찾기':state.view==='archived'?'보관함':state.category==='all'?'이미지로 둘러보기':categoryTitle(state.category);
  $('#resultCount').textContent=`${scope} · ${filtered.length}개 스킬${filtered.length>state.limit?` 중 ${state.limit}개 표시`:''}`;
  $('#inventoryNote').textContent=state.source==='installed'?`${catalog.snapshotDate} 설치 파일 기준 · 연결과 실행 조건은 스킬별로 확인하세요.`:state.source==='public'?'공개 저장소에서 수집한 제작법입니다. 설치·실행 검증 여부는 상세 설명에 표시합니다.':state.source==='custom'?'직접 기록한 스킬입니다. 현재 브라우저에 저장되며 실제 설치는 별도입니다.':'공개 이미지 예시와 스킬을 설명하는 형식 예시를 함께 봅니다. 이미지를 누르면 크게 넘겨볼 수 있습니다.';
  const empty=$('#emptyState');empty.hidden=filtered.length>0;
  empty.replaceChildren(el('h3',{},state.view==='favorites'?'즐겨찾기한 스킬이 없습니다.':state.view==='archived'?'보관한 스킬이 없습니다.':'조건에 맞는 스킬이 없습니다.'),el('p',{},state.view==='favorites'?'스킬 카드의 별을 누르면 여기에 모입니다.':'검색어나 분야·출처를 바꿔보세요.'));
  $('#loadMore').hidden=filtered.length<=state.limit;$('#loadMore').textContent=`스킬 더 보기 (${Math.min(PAGE_SIZE,Math.max(0,filtered.length-state.limit))}개)`;
  $('#favoriteCount').textContent=baseSkills().filter(s=>entry(s.id).favorite&&!entry(s.id).archived).length;
  $('#archiveCount').textContent=baseSkills().filter(s=>entry(s.id).archived).length;
  document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===state.view));
  $('#clearFilters').hidden=state.category==='all'&&!state.query&&state.view==='active'&&state.source==='all';
  $('#allCategories').setAttribute('aria-pressed',state.category==='all');
}
function galleryLink(skill){
  const style=publicCatalog.styles.find(s=>s.skillId===(skill.galleryId||skill.name));
  if(style)return 'image-skills.html#'+encodeURIComponent(style.id);
  return null;
}
function previewCarousel(skill,onChange){
  const previews=previewsFor(skill),section=el('section',{class:'preview-carousel','aria-label':'스킬 이미지 예시'}),stage=el('div',{class:'preview-stage',tabindex:0,'aria-label':'이미지 예시 · 좌우 방향키로 넘기기'}),image=el('img',{alt:'',decoding:'async'});
  const caption=el('div',{class:'preview-caption'}),title=el('strong'),kind=el('span'),credit=el('span'),source=el('a',{target:'_blank',rel:'noopener noreferrer'},'원본·출처 보기');caption.append(title,kind,credit,source);
  const controls=el('div',{class:'preview-controls'}),prev=el('button',{type:'button',class:'button',id:'previousPreview'},'이전 예시'),next=el('button',{type:'button',class:'button',id:'nextPreview'},'다음 예시'),count=el('span',{class:'preview-position',id:'previewPosition',role:'status','aria-live':'polite'}),thumbs=el('div',{class:'preview-thumbnails',role:'group','aria-label':'예시 선택'});
  stage.append(image);controls.append(prev,count,next);section.append(stage,caption,controls,thumbs);
  let index=0;
  const show=(value)=>{
    index=(value+previews.length)%previews.length;const p=previews[index];stage.classList.toggle('is-illustrative',!!p.illustrative);image.src=p.image;image.alt=p.title;title.textContent=p.title;kind.textContent=p.kind;credit.textContent=p.credit||'';
    const url=safeUrl(p.sourceUrl);source.hidden=!url;if(url)source.href=url;else source.removeAttribute('href');
    count.textContent=`${index+1} / ${previews.length}`;prev.disabled=next.disabled=previews.length<2;
    thumbs.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',i===index));
    onChange?.(p);
  };
  previews.forEach((p,i)=>{const b=el('button',{type:'button',class:'preview-thumbnail','aria-label':`${i+1}번째 예시: ${p.title}`,'aria-pressed':i===0});b.append(el('img',{src:p.image,alt:'',loading:'lazy'}));b.addEventListener('click',()=>show(i));thumbs.append(b);});
  prev.addEventListener('click',()=>show(index-1));next.addEventListener('click',()=>show(index+1));
  $('#skillDialog').onkeydown=(event)=>{if(event.target.matches('input,textarea,select')||event.target.isContentEditable)return;if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();show(index+(event.key==='ArrowLeft'?-1:1));}};
  let start=null;stage.addEventListener('touchstart',event=>{const t=event.touches[0];start=event.touches.length===1?{x:t.clientX,y:t.clientY}:null;},{passive:true});
  stage.addEventListener('touchend',event=>{if(!start)return;const t=event.changedTouches[0],dx=t.clientX-start.x,dy=t.clientY-start.y;start=null;if(Math.abs(dx)>64&&Math.abs(dx)>Math.abs(dy)*1.7)show(index+(dx<0?1:-1));},{passive:true});stage.addEventListener('touchcancel',()=>start=null,{passive:true});
  show(0);return section;
}
function openDetail(id){
  const skill=allSkills.find(s=>s.id===id);if(!skill)return;
  const e=entry(id),category=categoryOf(skill),body=$('#detailBody');body.replaceChildren();
  $('#detailCategory').textContent=categoryTitle(category);
  body.append(el('h2',{id:'detailTitle',class:'detail-title'},skill.title));
  let activePreview=previewsFor(skill)[0],requestField=null;
  body.append(previewCarousel(skill,p=>{activePreview=p;if(requestField)requestField.value=p.prompt||skill.example||requestField.dataset.defaultPrompt;}),el('p',{class:'detail-name'},skill.name),el('p',{class:'detail-summary'},skill.summary));
  const facts=el('dl',{class:'detail-facts'});
  for(const [title,value] of [['상태',SOURCE_LABELS[skill.source]],['제공·도구',skill.provider],['실행 조건',skill.requirements]])facts.append(el('dt',{},title),el('dd',{},value));
  body.append(facts);
  const links=el('div',{class:'detail-actions'}),url=safeUrl(skill.url),gallery=galleryLink(skill);
  if(url)links.append(el('a',{class:'button',href:url,target:'_blank',rel:'noopener noreferrer'},'공개 스킬 원문'));
  if(gallery)links.append(el('a',{class:'button',href:gallery},'이미지 예시 보기'));
  if(links.childElementCount)body.append(links);
  const promptSection=el('section',{class:'detail-section'});promptSection.append(el('h3',{},'이렇게 요청해보세요'));
  const prompt=el('textarea',{class:'prompt-text',rows:5,readonly:'','aria-label':'복사할 제작 요청문'});
  prompt.value=skill.example || `${skill.name||skill.title} 스킬을 사용해서 ${skill.title} 작업을 도와줘.\n\n작업 내용: [하고 싶은 일]\n참고 자료: [파일·링크·원문]\n원하는 결과: [형식·분량·조건]\n\n현재 도구와 실행 조건을 확인해줘. 비용이 드는 작업은 금액을 먼저 알려주고 승인받아줘.`;
  prompt.dataset.defaultPrompt=prompt.value;requestField=prompt;if(activePreview.prompt)prompt.value=activePreview.prompt;
  const copy=el('button',{type:'button',class:'button'},'요청문 복사'),copyStatus=el('p',{class:'note-status',role:'status'});
  copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(prompt.value);copyStatus.textContent='복사했습니다. Codex에 붙여넣어 요청하세요.';}catch{prompt.focus();prompt.select();copyStatus.textContent='자동 복사가 안 됩니다. 선택된 요청문을 직접 복사하세요.';}});
  promptSection.append(prompt,el('div',{class:'detail-actions'}),copyStatus);promptSection.querySelector('.detail-actions').append(copy);body.append(promptSection);
  const personalSection=el('section',{class:'detail-section detail-personal'});personalSection.append(el('h3',{},'내 정리'));
  const catLabel=el('label',{},'분야'),cat=el('select',{'aria-label':'이 스킬의 분야'});
  for(const c of categories)cat.append(el('option',{value:c.id},c.title));cat.value=category;catLabel.append(cat);
  const noteLabel=el('label',{},'메모'),note=el('textarea',{rows:3,maxlength:4000,placeholder:'언제 쓰면 좋은지, 써본 결과를 적어두세요.','aria-label':'내 메모'});note.value=e.note||'';noteLabel.append(note);noteLabel.style.marginTop='16px';
  const actions=el('div',{class:'detail-actions'}),saveNote=el('button',{type:'button',class:'button primary'},'메모 저장'),fav=el('button',{type:'button',class:'button','aria-pressed':!!e.favorite},e.favorite?'즐겨찾기 해제':'즐겨찾기'),archive=el('button',{type:'button',class:'button'},e.archived?'보관 해제':'보관함에 넣기'),status=el('p',{class:'note-status',role:'status'});
  saveNote.addEventListener('click',()=>{const saved=setEntry(id,{note:note.value});render();status.textContent=saved?'메모를 이 브라우저에 저장했습니다.':'저장에 실패했습니다. 파일로 내보내 주세요.';});
  cat.addEventListener('change',()=>{const saved=setEntry(id,{category:cat.value});$('#detailCategory').textContent=categoryTitle(cat.value);render();status.textContent=saved?'분류를 이 브라우저에 저장했습니다.':'분류 저장에 실패했습니다.';});
  fav.addEventListener('click',()=>{setEntry(id,{favorite:!entry(id).favorite});fav.textContent=entry(id).favorite?'즐겨찾기 해제':'즐겨찾기';fav.setAttribute('aria-pressed',!!entry(id).favorite);render();});
  archive.addEventListener('click',()=>{setEntry(id,{archived:!entry(id).archived});archive.textContent=entry(id).archived?'보관 해제':'보관함에 넣기';render();status.textContent='목록의 보관 상태를 바꿨습니다. 실제 스킬 설치에는 영향을 주지 않습니다.';});
  actions.append(saveNote,fav,archive);
  if(skill.source==='custom'){const edit=el('button',{type:'button',class:'button'},'등록 내용 수정');edit.addEventListener('click',()=>{dialog.close();openCustom(skill);});actions.append(edit);}
  personalSection.append(catLabel,noteLabel,actions,status);body.append(personalSection);
  const dialog=$('#skillDialog');dialog.showModal();dialog.scrollTop=0;
}
function openCustom(skill=null){
  editingCustomId=skill?.id||null;const form=$('#customForm');form.reset();
  $('#customTitle').textContent=skill?'등록한 스킬 수정':'스킬 등록';form.querySelector('[type=submit]').textContent=skill?'수정 내용 저장':'내 목록에 등록';
  if(skill)for(const key of ['title','summary','name','category','url'])form.elements[key].value=skill[key]||'';
  form.elements.url.setCustomValidity('');$('#customDialog').showModal();
}
function updateUrl(){
  const url=new URL(location.href);for(const [k,v,defaultValue] of [['category',state.category,'all'],['source',state.source,'all'],['view',state.view,'active'],['q',state.query,'']]){if(v!==defaultValue)url.searchParams.set(k,v);else url.searchParams.delete(k);}
  history.replaceState(null,'',url);
}
function applyUrl(){
  const p=new URL(location.href).searchParams;
  if(categories.some(c=>c.id===p.get('category')))state.category=p.get('category');
  if(['installed','public','custom','all'].includes(p.get('source')))state.source=p.get('source');
  if(['active','favorites','archived'].includes(p.get('view')))state.view=p.get('view');
  state.query=(p.get('q')||'').slice(0,200);$('#skillSearch').value=state.query;$('#sourceFilter').value=state.source;
}
function wire(){
  $('#skillSearch').addEventListener('input',e=>{state.query=e.target.value;state.limit=PAGE_SIZE;updateUrl();render();});
  $('#sourceFilter').addEventListener('change',e=>{state.source=e.target.value;state.limit=PAGE_SIZE;updateUrl();render();});
  $('#sortOrder').addEventListener('change',e=>{state.sort=e.target.value;render();});
  document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>{state.view=b.dataset.view;state.limit=PAGE_SIZE;updateUrl();render();}));
  $('#allCategories').addEventListener('click',()=>{state.category='all';state.limit=PAGE_SIZE;updateUrl();render();});
  $('#clearFilters').addEventListener('click',()=>{state={source:'all',view:'active',category:'all',query:'',sort:'recommended',limit:PAGE_SIZE};$('#skillSearch').value='';$('#sourceFilter').value='all';$('#sortOrder').value='recommended';updateUrl();render();});
  $('#loadMore').addEventListener('click',()=>{state.limit+=PAGE_SIZE;render();});
  document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>document.getElementById(b.dataset.close).close()));
  document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}}));
  $('#addSkill').addEventListener('click',()=>openCustom());
  $('#openSettings').addEventListener('click',()=>{$('#settingsStatus').textContent='';$('#settingsDialog').showModal();});
  $('#customCategory').replaceChildren(...categories.map(c=>el('option',{value:c.id},c.title)));
  $('#customForm').addEventListener('submit',event=>{
    event.preventDefault();const f=new FormData(event.currentTarget);const rawUrl=String(f.get('url')||'').trim();const url=safeUrl(rawUrl);
    if(rawUrl&&!url){event.currentTarget.elements.url.setCustomValidity('https://로 시작하는 공개 링크를 입력해 주세요.');event.currentTarget.elements.url.reportValidity();return;}
    if(!editingCustomId&&personal.customSkills.length>=500){notify('직접 등록은 최대 500개까지 가능합니다.');return;}
    const title=String(f.get('title')).trim(),summary=String(f.get('summary')).trim();if(!title||!summary)return;
    const item={id:editingCustomId||'custom:'+crypto.randomUUID(),title,summary,name:String(f.get('name')||'').trim(),category:String(f.get('category')),url,source:'custom',provider:'직접 등록',requirements:'목록에 기록한 항목입니다. 실제 설치·실행 여부는 별도로 확인합니다.'};
    if(editingCustomId)personal.customSkills=personal.customSkills.map(s=>s.id===editingCustomId?item:s);else personal.customSkills.push(item);
    const edited=!!editingCustomId;editingCustomId=null;
    const saved=persist();rebuildSkills();event.currentTarget.reset();$('#customDialog').close();state.source='custom';state.category='all';state.view='active';state.query='';state.limit=PAGE_SIZE;$('#skillSearch').value='';$('#sourceFilter').value='custom';updateUrl();render();if(saved)notify(edited?'등록 내용을 수정했습니다.':'내 목록에 등록했습니다. 실제 설치가 필요하면 Codex에 요청하세요.');
  });
  $('#customForm').elements.url.addEventListener('input',e=>e.target.setCustomValidity(''));
  $('#exportData').addEventListener('click',()=>{
    const blob=new Blob([JSON.stringify(personal,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=el('a',{href:url,download:'스킬라이브러리-내정리.json'});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);$('#settingsStatus').textContent='정리 파일을 다운로드했습니다.';
  });
  $('#importData').addEventListener('change',async e=>{
    const file=e.target.files?.[0];if(!file)return;
    try {
      if(file.size>3_000_000)throw Error('3MB 이하의 정리 파일을 선택해 주세요.');
      const incoming=validatePersonal(JSON.parse(await file.text()));
      const mergedEntries={...personal.entries,...incoming.entries};
      const map=new Map(personal.customSkills.map(s=>[s.id,s]));for(const s of incoming.customSkills)map.set(s.id,s);
      if(map.size>500||Object.keys(mergedEntries).length>5000)throw Error('정리 항목 수 한도를 초과했습니다.');
      personal.entries=mergedEntries;personal.customSkills=[...map.values()];
      const saved=persist();rebuildSkills();render();$('#settingsStatus').textContent=saved?'정리 내용을 가져와 이 브라우저에 저장했습니다.':'가져왔지만 브라우저 저장에 실패했습니다. 내보내기로 보관해 주세요.';
    } catch(error){$('#settingsStatus').textContent='가져오지 못했습니다. '+error.message;}
    e.target.value='';
  });
}
async function start(){
  try {
    const responses=await Promise.all([fetch('data/installed-skills.json'),fetch('data/image-skills.json')]);
    if(responses.some(r=>!r.ok))throw Error('카탈로그 요청에 실패했습니다.');
    [catalog,publicCatalog]=await Promise.all(responses.map(r=>r.json()));categories=catalog.categories;
    if(location.hash&&publicCatalog.styles.some(s=>s.id===decodeURIComponent(location.hash.slice(1)))){location.replace('image-skills.html'+location.hash);return;}
    try {const saved=localStorage.getItem(STORAGE_KEY);if(saved)personal=validatePersonal(JSON.parse(saved));}catch{notify('저장된 정리를 읽지 못했습니다. 새 변경을 저장하기 전에 내보낸 파일을 확인해 주세요.');}
    rebuildSkills();applyUrl();wire();render();
  } catch(error){$('#resultCount').textContent='스킬 목록을 불러오지 못했습니다.';$('#emptyState').hidden=false;$('#emptyState').replaceChildren(el('p',{},'잠시 후 페이지를 새로고침해 주세요.'));notify(error.message);}
}
start();
