// Explanatory visual examples. These SVGs illustrate formats, not executed skill outputs.
const escape = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const COLORS={marketing:['#ec6542','#fff1ec','#242b3a'],design:['#7262d9','#eeebff','#23213c'],media:['#d45b95','#fff0f7','#272135'],documents:['#278367','#e9f7f0','#1d3330'],knowledge:['#3973b5','#edf4ff','#1e3049'],automation:['#b77b16','#fff7df','#302b20'],web:['#535ed2','#eef0ff','#222741'],mobile:['#37826a','#e8f7f1','#213a32'],backend:['#327e98','#e9f6fc','#1e3444'],security:['#be5656','#fff0ee','#352c36'],development:['#587092','#ecf1f8','#202b3d'],skills:['#8a5dbc','#f3edfc','#302440']};
const PROFILES={
 marketing:{type:'캠페인 구성',input:['상품·브랜드 자료','실제 기준 소재','전달할 핵심 문구'],steps:['기준 소재 확인','메시지·구조 정리','카피·규격 적용','최종 소재 검수'],outputs:['소재별 카피','이미지·게시물 구성','채널별 제작안']},
 design:{type:'디자인 구성',input:['브랜드·레퍼런스','이미지·로고 원본','문구·출력 규격'],steps:['레퍼런스 확인','구도·스타일 선택','디자인 제작·수정','시각적 일관성 검수'],outputs:['디자인 시안','편집·수정 방향','최종 출력물']},
 media:{type:'컷·타임라인 구성',input:['대본·주제','영상·음성 원본','길이·화면 비율'],steps:['원본·대본 확인','장면·사운드 구성','편집·생성 작업','화질·자막 검수'],outputs:['장면 구성안','영상·오디오 작업안','완성본 검수']},
 documents:{type:'문서 구성',input:['원문·보유 자료','양식·참고 문서','목적·독자·분량'],steps:['자료·양식 확인','핵심 내용 정리','문서·표 작성','내용·레이아웃 검수'],outputs:['구조화한 문서','표·차트·요약','검토 의견']},
 knowledge:{type:'지식 정리 구성',input:['질문·조사 범위','자료·참고 링크','기존 메모'],steps:['질문·범위 확정','자료와 출처 확인','근거별 내용 정리','찾기 쉬운 구조로 저장'],outputs:['출처가 있는 요약','연결된 지식 구조','핵심 판단·다음 질문']},
 automation:{type:'업무 흐름 구성',input:['반복하는 업무','입력·실행 조건','연결할 도구'],steps:['요청 받기','조건·자료 확인','후속 작업 연결','실행 결과 확인'],outputs:['입력·처리 흐름','자동화 작업안','검증·운영 기록']},
 web:{type:'웹 화면 구성',input:['화면 목적·사용자','디자인·기존 코드','콘텐츠·기능 요구'],steps:['화면·흐름 확인','구조·디자인 구현','입력·동작 연결','반응형·배포 확인'],outputs:['화면·컴포넌트','사용자 흐름','검수한 구현']},
 mobile:{type:'앱 화면 구성',input:['앱·기능 요구','프로젝트 코드','기기·실행 조건'],steps:['앱 맥락 확인','기능·화면 구성','플랫폼 기능 연결','기기·동작 검수'],outputs:['앱 화면·기능','구현·수정 코드','실행 확인 기록']},
 backend:{type:'데이터 구조 구성',input:['저장할 데이터','인증·권한 조건','기존 서버·쿼리'],steps:['데이터 흐름 확인','구조·권한 설계','저장·조회 구현','무결성·성능 확인'],outputs:['데이터 구조','서버·쿼리 구현','권한·동작 검증']},
 security:{type:'보안 검토 구성',input:['검토 대상 코드','범위·보안 정책','알림·재현 근거'],steps:['검토 범위 확인','근거·공격 경로 확인','위험·개선안 정리','수정·후속 검증'],outputs:['근거별 검토 항목','수정·개선안','확인 범위·남은 과제']},
 development:{type:'개발·검수 구성',input:['코드·변경 내용','오류·요구사항','실행 환경·로그'],steps:['현재 상태 읽기','변경·문제 분석','구현·수정 작업','관련 동작 검증'],outputs:['변경·분석 결과','수정 코드·계획','검증한 동작']},
 skills:{type:'AI 작업 구성',input:['하고 싶은 일','사용할 도구·자료','실행 조건'],steps:['작업 범위 확인','스킬·도구 선택','실행 조건 연결','결과·재사용 정리'],outputs:['스킬·도구 선택안','실행·설정 흐름','재사용 가능한 기준']},
};
function rect(x,y,w,h,fill,rx=12,stroke='none'){return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}"/>`;}
function text(value,x,y,size=24,color='#27313e',weight=400){return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${color}">${escape(value)}</text>`;}
function wrap(value,max=28){
 const measure=s=>Array.from(s).reduce((n,c)=>n+(/[\x00-\x7f]/.test(c)?.56:1),0),result=[];let line='';
 for(const word of String(value).split(/\s+/)){
  if(!word)continue;
  if(measure(word)>max){if(line){result.push(line);line='';}for(const c of word){if(measure(line+c)>max&&line){result.push(line);line='';}line+=c;}continue;}
  const candidate=line?line+' '+word:word;
  if(measure(candidate)>max&&line){result.push(line);line=word;}else line=candidate;
 }
 if(line)result.push(line);return result;
}
function block(value,x,y,max=28,size=24,color='#27313e',weight=400,count=3){return wrap(value,max).slice(0,count).map((s,i)=>text(s,x,y+i*size*1.45,size,color,weight)).join('');}
function lines(x,y,w=260,count=3,color='#dde3e9'){return Array.from({length:count},(_,i)=>rect(x,y+i*23,w*(i===count-1?.7:1),7,color,3)).join('');}
function connector(x1,y1,x2,y2,color){return `<path d="M${x1} ${y1}H${x2}" fill="none" stroke="${color}" stroke-width="3"/><circle cx="${x2}" cy="${y2}" r="4" fill="${color}"/>`;}
function profile(skill){const p={...(PROFILES[skill.category]||PROFILES.skills)};const n=skill.name||'';
 if(/ad-creative/.test(n))Object.assign(p,{type:'광고 카피 구성',outputs:['관심을 여는 첫 문장','핵심 혜택을 담은 본문','다음 행동을 제안하는 문구']});
 if(/benchmark/.test(n))Object.assign(p,{type:'기준 소재 비교',outputs:['기준 이미지·원본 출처','카피·배치·오퍼 비교','적용할 소재 구조']});
 if(/계약서/.test(n))Object.assign(p,{type:'계약 검토 메모',outputs:['조항별 검토 메모','수정 문구·협상안','추가 확인할 조건']});
 if(/logo|명함/.test(n))Object.assign(p,{type:/명함/.test(n)?'명함 구성':'로고 시안 구성',outputs:['기본 시안','배치·크기 변형','최종 출력 규격']});
 if(/sheets|Spreadsheets|excel|analytics|budget|pipeline/.test(n))Object.assign(p,{type:'표·데이터 구성',outputs:['입력·계산 표','비교·요약 차트','변경 가능한 데이터']});
 if(/slide|Presentations|review|kickoff/.test(n)&&skill.category==='documents')p.type='슬라이드 구성';
 if(/lark/.test(n))Object.assign(p,{type:'채팅 업무 연결',input:['채팅으로 보낸 요청','등록할 업무 정보','연결된 기록 도구'],steps:['채팅 요청','내용·조건 확인','업무 등록','처리 결과 확인']});
 if(/camera/.test(n))p.type='카메라 기능 구성';
 return p;
}
function outputCanvas(skill,p,c){const [accent,light,dark]=c;const name=skill.title;let s='';
 if(skill.category==='marketing'){
  s+=rect(52,150,410,410,light,18)+rect(76,174,362,362,accent,12)+text('모닝',102,214,25,'white',600)+block('일상의 새로운 시작',102,286,9,44,'white',700,2)+text('오늘의 작은 변화를 만나보세요',102,442,18,'white')+rect(100,475,190,38,'white',6)+text('자세히 살펴보기',124,501,18,dark,600);
  s+=text(p.type,514,192,26,dark,600);p.outputs.forEach((t,i)=>{s+=rect(510,220+i*100,394,82,'white',10,'#dfe3e9')+text(t,532,252+i*100,21,dark,500)+lines(532,270+i*100,300,1);});
 }else if(skill.category==='design'){
  s+=rect(52,148,555,420,light,16)+`<circle cx="330" cy="330" r="140" fill="${accent}"/><path d="M190 440 390 180 500 450Z" fill="${dark}" opacity=".9"/><circle cx="435" cy="250" r="68" fill="#ffc969"/>`+text(/logo|명함/.test(skill.name||'')?'MORNING':'새로운 시선',94,520,42,dark,650);
  s+=rect(636,148,268,180,dark,12)+text('형태 · 배치',662,190,23,'white',500)+`<circle cx="715" cy="260" r="35" fill="${accent}"/>`+rect(774,225,72,72,'#ffc969',8)+rect(636,350,268,218,'white',12,'#dfe3e9')+text('변형과 일관성',662,392,23,dark,500)+lines(662,425,208,4);
 }else if(skill.category==='media'){
  for(let i=0;i<3;i++){let x=52+i*290;s+=rect(x,150,272,226,['#293c50','#684068','#395763'][i],12)+`<circle cx="${x+195}" cy="205" r="30" fill="#ffc969"/><path d="M${x} 345 ${x+130} 220 ${x+272} 345Z" fill="${accent}" opacity=".65"/>`+text(['장면 시작','핵심 장면','마무리'][i],x+20,354,22,'white',600);}
  s+=text('컷·음성·자막의 흐름',52,425,27,dark,600);for(let j=0;j<3;j++){s+=text(['영상','음성','자막'][j],52,470+j*36,19,dark)+rect(118,449+j*36,786,25,light,4);for(let i=0;i<5;i++)s+=rect(126+i*150,453+j*36,110+(i%2)*20,17,j===0?accent:j===1?dark:'#bd8aab',3);}
 }else if(skill.category==='documents'){
  s+=rect(52,144,430,434,'white',5,'#dfe3e9')+rect(52,144,430,13,accent,0)+block(name,84,208,13,30,dark,650,2)+text('요약과 핵심 내용',84,314,22,accent,600)+lines(84,340,330,4)+text('검토·다음 행동',84,474,22,dark,600)+lines(84,498,320,2);
  s+=rect(512,144,392,205,light,12)+text('내용의 구조',540,188,25,dark,600);p.outputs.forEach((t,i)=>s+=text(t,540,233+i*34,21,dark));s+=rect(512,374,392,204,'white',12,'#dfe3e9');for(let i=0;i<4;i++)s+=rect(550+i*81,526-[46,92,68,120][i],44,[46,92,68,120][i],i===3?accent:'#b8d9cb',4);s+=text('차트 배치 예시 · 가상 데이터',539,560,16,'#64726f');
 }else if(skill.category==='web'){
  s+=rect(52,146,852,426,'white',12,'#dfe3e9')+rect(52,146,852,42,dark,12)+text('MORNING',78,174,17,'white',600)+text('소개    서비스    문의',657,174,16,'#cbd0e0')+block('아이디어를 만드는 공간',88,258,12,39,dark,650,2)+text('나에게 필요한 작업을 한곳에서',90,375,21,'#667085')+rect(88,411,188,46,accent,6)+text('자세히 살펴보기',108,442,20,'white',500)+rect(530,218,338,258,light,12)+`<circle cx="697" cy="348" r="90" fill="${accent}" opacity=".8"/>`+rect(80,504,245,40,light,6)+rect(354,504,245,40,light,6)+rect(628,504,245,40,light,6);
 }else if(skill.category==='mobile'){
  for(let i=0;i<2;i++){let x=110+i*355;s+=rect(x,140,280,438,dark,30)+rect(x+12,152,256,414,'white',22)+rect(x+94,163,92,12,dark,6)+text(i===0?'오늘의 작업':'내 기록',x+32,223,29,dark,650)+text(p.type,x+32,257,18,'#64726f');for(let j=0;j<3;j++)s+=rect(x+29,282+j*67,222,54,j===0?light:'#f4f6f8',8)+rect(x+41,298+j*67,20,20,j===0?accent:'#c8d2d5',5)+lines(x+74,303+j*67,136,1);s+=rect(x+29,499,222,38,accent,7)+text(i===0?'작업 추가':'내용 살펴보기',x+84,525,18,'white',500);}
 }else if(skill.category==='backend'){
  const tables=[['사용자',['id','name','role']],['요청',['id','user_id','status']],['기록',['id','request_id','created_at']]];
  tables.forEach(([label,fields],i)=>{const x=52+i*295;s+=rect(x,180,270,300,'white',12,'#dfe3e9')+rect(x,180,270,62,i===1?accent:dark,10)+text(label,x+23,220,25,'white',600);fields.forEach((f,j)=>s+=text(f,x+23,284+j*61,23,dark)+`<path d="M${x+20} ${305+j*61}h230" stroke="#e3e8ee"/>`);if(i<2)s+=connector(x+270,329,x+295,329,accent);});s+=text('관계·권한·저장 흐름을 함께 설계',52,546,25,dark,500);
 }else if(skill.category==='security'||skill.category==='development'){
  s+=rect(52,148,526,418,dark,12)+text('검토할 변경 내용',80,193,24,'white',600);['변경 범위를 읽습니다','입력과 권한을 확인합니다','필요한 수정을 정리합니다','관련 동작을 검증합니다'].forEach((t,i)=>{s+=text(String(i+1).padStart(2,'0'),80,260+i*66,19,'#91a0b8')+rect(120,234+i*66,425,45,i===1?'#35475c':'#293646',5)+text(t,136,264+i*66,22,i===1?'#a8e6d0':'#d9e4f5');});s+=text('검토 결과의 구조',620,190,25,dark,600);['확인한 근거','개선할 항목','후속 검증'].forEach((t,i)=>{s+=rect(616,222+i*110,288,90,i===0?light:'white',10,'#dfe3e9')+text(t,640,259+i*110,23,dark,500)+lines(640,278+i*110,200,1);});
 }else{
  const center=skill.category==='knowledge'?'질문과 근거':skill.category==='automation'?'업무 요청':'하고 싶은 일';s+=rect(330,290,300,110,accent,15)+text(center,365,355,34,'white',650);
  [['입력·자료',52,160],['연결·처리',648,160],['결과·기록',52,440],['확인·다음 단계',648,440]].forEach(([t,x,y],i)=>{s+=rect(x,y,260,112,'white',12,'#dfe3e9')+text(t,x+22,y+42,24,dark,600)+lines(x+22,y+65,212,1);const lx=x<400?x+260:x,ly=y+56;s+=`<path d="M${lx} ${ly} L${x<400?370:590} ${y<300?290:400}" fill="none" stroke="${accent}" stroke-width="3" opacity=".5"/>`;});
 }
 return s;
}
function processCanvas(skill,p,c){const [accent,light,dark]=c;let s=text('어떤 순서로 사용하는지',52,178,31,dark,600);p.steps.forEach((t,i)=>{const x=52+i*220;s+=rect(x,220,198,158,i===0?accent:'white',12,i===0?accent:'#dfe3e9')+text(['시작','확인','작업','마무리'][i],x+20,258,18,i===0?'#ffffff':'#78828e')+block(t,x+20,310,7,24,i===0?'white':dark,600,2);if(i<3)s+=connector(x+198,299,x+220,299,accent);});s+=rect(52,416,852,144,light,14)+text('이 스킬의 역할',78,453,21,accent,600)+block(skill.summary,78,500,31,25,dark,500,2);return s;}
function ioCanvas(skill,p,c){const [accent,light,dark]=c;let s='';[[52,'준비할 자료',p.input],[518,'정리되는 결과',p.outputs]].forEach(([x,title,items],column)=>{s+=rect(x,158,386,398,column?light:'white',16,'#dfe3e9')+text(title,x+28,210,28,column?accent:dark,650);items.forEach((t,i)=>{s+=rect(x+28,238+i*94,330,74,'white',8,column?'none':'#e8ecf0')+block(t,x+46,280+i*94,12,24,dark,500,2);});});s+=connector(446,352,510,352,accent);return s;}
export function illustrativePreviews(skill){
 const p=profile(skill),colors=COLORS[skill.category]||COLORS.skills;
 return [p.type,'사용 흐름 예시','준비 자료와 결과'].map((title,index)=>{
  const content=index===0?outputCanvas(skill,p,colors):index===1?processCanvas(skill,p,colors):ioCanvas(skill,p,colors);
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="960" height="660" viewBox="0 0 960 660"><rect width="960" height="660" fill="#f7f8fa"/><g font-family="Pretendard,Apple SD Gothic Neo,Malgun Gothic,sans-serif">${text('형식 예시',52,47,18,colors[0],600)}${block(skill.title,52,102,24,34,colors[2],650,1)}${content}${text('스킬을 설명하기 위한 구성 예시 · 실제 실행 결과 아님',52,624,17,'#68717e')}</g></svg>`;
  return {id:skill.id+':illustration:'+index,title,image:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg),kind:'형식 예시 · 실제 실행 결과 아님',description:skill.summary,illustrative:true};
 });
}
export function skillPreviews(skill,styles){
 const matching=styles.filter(s=>s.skillId===(skill.galleryId||skill.name));
 if(matching.length)return matching.map(s=>({id:s.id,title:s.titleKo,image:s.image,kind:s.previewKind||'공개 예시',description:s.description,credit:s.credit,sourceUrl:s.sourcePage||s.sourceUrl,prompt:s.exampleRequestKo,styleId:s.id,illustrative:false}));
 return illustrativePreviews(skill);
}
