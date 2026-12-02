// 이미지 제작 라이브러리. 데이터는 표시하고, 실행은 사용자가 복사한 요청으로 맡긴다.
const $ = (selector, root = document) => root.querySelector(selector);
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const list = (value) => Array.isArray(value) ? value.map(String) : [];
const executionLabels = { native: '코덱스 기본 도구', code: '코드로 제작', adapt: '적용 방식 확인 필요', api: '외부 API 필요', service: '외부 서비스 필요' };
const STORAGE_KEY = 'creative-index-image-selection-v1';
const state = { tab: 'styles', query: '', useCase: '', data: { skills: [], styles: [] }, skills: new Map(), selection: null };
const grid = $('#galleryGrid');
const dialog = $('#styleDialog');
let opener = null;

function safeUrl(value, local = false) {
  if (!value) return '';
  try {
    const url = new URL(String(value), location.href);
    if (!['https:', 'http:'].includes(url.protocol)) return '';
    if (local && url.origin !== location.origin) return '';
    return url.href;
  } catch { return ''; }
}
function link(url, label) {
  const href = safeUrl(url);
  return href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>` : '';
}
function media(style, eager = false) {
  const src = safeUrl(style?.image, true);
  return src
    ? `<span class="ig-media"><img src="${esc(src)}" alt="${esc(style.titleKo || '제작 예시')}" loading="${eager ? 'eager' : 'lazy'}" decoding="async"></span>`
    : '<span class="ig-media ig-no-image">등록된 이미지 예시가 없습니다.</span>';
}
function handleImageErrors(root) {
  root.querySelectorAll('img').forEach((img) => {
    img.addEventListener('error', () => img.parentElement.classList.add('ig-broken'), { once: true });
    if (img.complete && !img.naturalWidth) img.parentElement.classList.add('ig-broken');
  });
}
function savedSelection() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; } catch { return {}; }
}
function rememberSelection() {
  const selected = state.selection;
  if (!selected) return;
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ skillId: selected.skill.id, styleId: selected.style?.id || '', topic: $('#requestTopic', dialog).value, ratio: $('#requestRatio', dialog).value })); } catch { /* 저장이 제한되어도 선택과 복사는 계속 작동한다. */ }
}
function skillExamples(skillId) { return state.data.styles.filter((style) => style.skillId === skillId); }
function installedLabel(skill) { return skill.installed === true ? '스킬 설치됨' : skill.installed === false ? '스킬 미설치' : '설치 상태 미확인'; }
function executionNote(skill) {
  return ({ api: '별도 API 키와 사용 요금 확인이 필요합니다.', service: '해당 외부 서비스 연결과 사용 조건 확인이 필요합니다.', adapt: '스킬의 지침을 현재 코덱스 도구에 맞춰 적용해야 합니다.' })[skill.execution] || '';
}
function searchText(item) {
  const skill = state.tab === 'styles' ? state.skills.get(item.skillId) : item;
  return [item.titleKo, item.description, item.oneLine, ...list(item.moods), ...list(item.useCases), skill?.skill, skill?.titleKo, skill?.oneLine].filter(Boolean).join(' ').toLocaleLowerCase('ko');
}
function activeItems() { return state.data[state.tab]; }
function renderFilters() {
  const cases = [...new Set(activeItems().flatMap((item) => list(item.useCases)))];
  if (!cases.includes(state.useCase)) state.useCase = '';
  $('#useCaseFilters').innerHTML = `<label for="useCaseSelect"><span>만들 결과</span><select id="useCaseSelect">${[{ value: '', label: '전체 용도' }, ...cases.map((value) => ({ value, label: value }))].map(({ value, label }) => `<option value="${esc(value)}"${state.useCase === value ? ' selected' : ''}>${esc(label)}</option>`).join('')}</select></label>`;
}
function styleCard(style) {
  const skill = state.skills.get(style.skillId);
  const count = skillExamples(style.skillId).length;
  return `<article class="ig-card">
    <button type="button" class="ig-image-button" data-style="${esc(style.id)}" aria-label="${esc(style.titleKo)} 상세 보기">${media(style)}</button>
    <div class="ig-card-copy"><p class="ig-card-skill">${esc(skill?.titleKo || style.skillId)}${count > 1 ? ` · 예시 ${count}개` : ''}</p>
      <h2>${esc(style.titleKo)}</h2><p class="ig-card-tags">${esc(list(style.moods).join(' · '))}</p>
      <p class="ig-card-description">${esc(style.description)}</p><button type="button" class="ig-button" data-style="${esc(style.id)}">이 느낌 고르기</button>
    </div></article>`;
}
function skillCard(skill) {
  const example = state.data.styles.find((style) => style.skillId === skill.id);
  return `<article class="ig-card${example ? '' : ' ig-card-no-preview'}">
    ${example ? `<button type="button" class="ig-image-button" data-skill="${esc(skill.id)}" aria-label="${esc(skill.titleKo)} 상세 보기">${media(example)}</button>` : '<p class="ig-meta ig-no-preview-note">공개 예시 미확인</p>'}
    <div class="ig-card-copy"><p class="ig-card-skill">${esc(executionLabels[skill.execution] || '실행 방식 확인 필요')}</p>
      <h2>${esc(skill.titleKo)}</h2><p class="ig-card-tags">${esc(list(skill.useCases).join(' · '))}</p>
      <p class="ig-card-description">${esc(skill.oneLine)}</p>
      <div class="ig-links ig-card-links">${link(skill.skillUrl || skill.sourceUrl, '스킬 원문')}${link(skill.galleryUrl, '갤러리')}</div>
      <button type="button" class="ig-button" data-skill="${esc(skill.id)}">스킬 살펴보기</button>
    </div></article>`;
}
function render() {
  const query = state.query.trim().toLocaleLowerCase('ko');
  const items = activeItems().filter((item) => (!state.useCase || list(item.useCases).includes(state.useCase)) && (!query || searchText(item).includes(query)));
  grid.innerHTML = items.map(state.tab === 'styles' ? styleCard : skillCard).join('');
  $('#resultCount').textContent = `${items.length}개 ${state.tab === 'styles' ? '예시' : '스킬'}`;
  $('#resetFilters').hidden = !state.query && !state.useCase;
  const empty = $('#galleryState');
  empty.hidden = items.length > 0;
  empty.innerHTML = '<p>조건에 맞는 항목이 없습니다. 검색어를 바꾸거나 필터를 초기화해보세요.</p>';
  handleImageErrors(grid);
}
function setTab(tab) {
  state.tab = tab;
  document.querySelectorAll('[data-tab]').forEach((button) => { const active = button.dataset.tab === tab; button.setAttribute('aria-selected', String(active)); button.tabIndex = active ? 0 : -1; });
  $('#galleryPanel').setAttribute('aria-labelledby', tab === 'styles' ? 'stylesTab' : 'skillsTab');
  renderFilters(); render();
}
function makeRequest() {
  const { style, skill } = state.selection;
  const topic = $('#requestTopic', dialog).value.trim() || '[만들고 싶은 주제]';
  const ratio = $('#requestRatio', dialog).value;
  const moods = list(style?.moods).length ? list(style.moods) : list(skill.moods);
  return [
    `${topic} 이미지 제작을 맡깁니다.`,
    `참고할 스킬: ${skill.titleKo} (${skill.skill || skill.id})`,
    `스킬 지침: ${skill.skillUrl || skill.sourceUrl || '제공된 스킬 설명 참고'}`,
    style ? `선택한 예시: ${style.titleKo} (식별자: ${style.id})` : '',
    style ? `위키 선택 화면: ${location.origin}${location.pathname}#${encodeURIComponent(style.id)}` : '',
    style?.sourceUrl ? `예시 원본: ${style.sourceUrl}` : '',
    style?.sourcePage ? `예시 설명: ${style.sourcePage}` : '',
    moods.length ? `원하는 분위기: ${moods.join(', ')}` : '',
    `화면 비율: ${ratio}`,
    (style?.exampleRequestKo || skill.exampleRequestKo) ? `스타일 참고 요청(예시의 주제와 비율은 위에서 지정한 값으로 바꿔 적용): ${style?.exampleRequestKo || skill.exampleRequestKo}` : '',
    '안내와 이미지에 들어가는 문구는 한국어를 기본으로 해주세요. 정확한 문구가 필요하면 먼저 정리해주세요.',
    '선택한 예시의 구도·색·질감을 참고하되, 주제에 맞는 새 디자인으로 만들어주세요.',
    '현재 코덱스의 기본 이미지 도구 또는 로컬 코드 제작 도구를 우선 사용해주세요. 미설치 스킬은 지침을 읽어 현재 도구로 적용 가능한지 먼저 확인해주세요.',
    '별도 스킬 설치, 외부 서비스 인증·유료 API 사용, 외부 게시가 필요하면 해당 단계 전에 알려주세요.'
  ].filter(Boolean).join('\n\n');
}
function updateRequest() { $('#requestText', dialog).value = makeRequest(); $('#copyStatus', dialog).textContent = ''; rememberSelection(); }
function renderDialog(skill, saved) {
  const examples = skillExamples(skill.id);
  const reuse = saved.skillId === skill.id;
  $('#dialogContent').innerHTML = `
    <section id="styleCarousel" class="ig-carousel" aria-roledescription="carousel" aria-label="같은 스킬의 이미지 예시"${examples.length ? '' : ' hidden'}>
      <figure class="ig-dialog-image">
        <div id="carouselStage" class="ig-carousel-stage"></div>
        <figcaption class="ig-image-caption"><p id="imageCredit" class="ig-meta"></p><div id="imageLinks" class="ig-links"></div></figcaption>
      </figure>
      <div class="ig-carousel-controls"${examples.length > 1 ? '' : ' hidden'}>
        <button type="button" id="previousStyle" class="ig-button" aria-label="같은 스킬의 이전 예시">이전 예시</button>
        <p id="slideCount" class="ig-slide-count" role="status" aria-live="polite" aria-atomic="true"></p>
        <button type="button" id="nextStyle" class="ig-button" aria-label="같은 스킬의 다음 예시">다음 예시</button>
      </div>
      <div id="styleThumbnails" class="ig-thumbnails" role="group" aria-label="같은 스킬의 예시 선택"${examples.length > 1 ? '' : ' hidden'}>
        ${examples.map((style, index) => `<button type="button" class="ig-thumbnail" data-slide="${esc(style.id)}" aria-label="${index + 1}번째 예시: ${esc(style.titleKo)}" aria-pressed="false">${media(style)}<span class="ig-sr-only">${esc(style.titleKo)}</span></button>`).join('')}
      </div>
    </section>
    <section class="ig-selection-info" aria-label="선택한 제작 방식">
      <p id="selectedDescription" class="ig-selection-description"></p>
      <p id="selectedMoods" class="ig-selection-note"></p>
      <p class="ig-selection-condition">${esc([executionLabels[skill.execution] || '실행 방식 확인 필요', installedLabel(skill), skill.verifiedAt ? `${skill.verifiedAt} 확인` : ''].filter(Boolean).join(' · '))}</p>
      ${executionNote(skill) ? `<p class="ig-selection-note">${esc(executionNote(skill))}</p>` : ''}
      ${examples.length ? '' : '<p class="ig-selection-note">공개 예시 미확인. 원문 갤러리에서 추가 사례를 확인할 수 있습니다.</p>'}
    </section>
    <details id="requestDetails" class="ig-details ig-request">
      <summary id="requestSummary">이 느낌으로 제작 요청 만들기</summary>
      <div class="ig-details-content">
        <div class="ig-request-fields">
          <div class="ig-field"><label for="requestTopic">만들고 싶은 주제</label><textarea id="requestTopic" rows="2" placeholder="예: 자동화청년의 AI 업무 자동화 강의 포스터">${esc(reuse ? saved.topic || '' : '')}</textarea></div>
          <div class="ig-field"><label for="requestRatio">화면 비율</label><select id="requestRatio"><option value="1:1">1:1 정사각형</option><option value="4:5">4:5 세로 피드</option><option value="9:16">9:16 세로 화면</option><option value="16:9">16:9 가로 화면</option><option value="주제에 맞게 제안">주제에 맞게 제안</option></select></div>
        </div>
        <div class="ig-field"><label for="requestText">코덱스에 맡길 제작 요청</label><textarea id="requestText" class="ig-request-text" rows="10"></textarea></div>
        <div class="ig-request-actions"><button type="button" id="copyRequest" class="ig-button ig-button-primary">제작 요청 복사</button><button type="button" id="rebuildRequest" class="ig-button">요청문 새로 만들기</button></div>
        <p id="copyStatus" class="ig-copy-status" role="status" aria-live="polite"></p>
      </div>
    </details>
    <details class="ig-details">
      <summary>스킬 원문·실행 조건·출처</summary>
      <div class="ig-details-content"><h3>${esc(skill.titleKo)}</h3><p>${esc(skill.oneLine)}</p>
        <dl><dt>제작 방식</dt><dd>${esc(executionLabels[skill.execution] || '확인 필요')}</dd>
          <dt>설치 상태</dt><dd>${esc(installedLabel(skill))}</dd>
          <dt>확인 범위</dt><dd>${esc(skill.verificationLabel || skill.verification || '실행 미검증')}</dd>
          <dt>확인일</dt><dd>${esc(skill.verifiedAt || '미확인')}</dd></dl>
        ${skill.caveat ? `<p class="ig-meta">${esc(skill.caveat)}</p>` : ''}
        <div id="styleProvenanceLinks" class="ig-links"></div>
        <div class="ig-links">${link(skill.skillUrl || skill.sourceUrl, '스킬 지침')}${link(skill.galleryUrl, '갤러리')}${skill.sourceUrl !== skill.skillUrl ? link(skill.sourceUrl, '프로젝트') : ''}</div>
      </div>
    </details>`;
  const ratio = $('#requestRatio', dialog);
  if (reuse && Array.from(ratio.options).some((option) => option.value === saved.ratio)) ratio.value = saved.ratio;
  $('#requestTopic', dialog).addEventListener('input', updateRequest);
  ratio.addEventListener('change', updateRequest);
  $('#rebuildRequest', dialog).addEventListener('click', updateRequest);
  $('#copyRequest', dialog).addEventListener('click', copyRequest);
  $('#previousStyle', dialog).addEventListener('click', () => moveSlide(-1));
  $('#nextStyle', dialog).addEventListener('click', () => moveSlide(1));
  $('#styleThumbnails', dialog).addEventListener('click', (event) => { const button = event.target.closest('[data-slide]'); if (button) selectStyle(button.dataset.slide); });
  attachSwipe($('#carouselStage', dialog));
  handleImageErrors($('#styleThumbnails', dialog));
}
async function copyRequest() {
  const field = $('#requestText', dialog);
  try {
    if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
    await navigator.clipboard.writeText(field.value);
    $('#copyStatus', dialog).textContent = '복사했습니다. 코덱스 대화에 붙여넣어 맡겨주세요.';
  } catch {
    field.focus(); field.select();
    $('#copyStatus', dialog).textContent = '요청문을 선택했습니다. 복사해서 코덱스 대화에 붙여넣어주세요.';
  }
}
function selectStyle(styleId, updateHash = true, focusThumbnail = false) {
  const { skill } = state.selection;
  const examples = skillExamples(skill.id);
  const style = examples.find((item) => item.id === styleId) || null;
  state.selection.style = style;
  $('#dialogSkill').textContent = style ? skill.titleKo : '이미지 제작 스킬';
  $('#dialogTitle').textContent = style?.titleKo || skill.titleKo;
  $('#selectedDescription', dialog).textContent = style?.description || skill.oneLine;
  $('#selectedMoods', dialog).textContent = (list(style?.moods).length ? list(style.moods) : list(skill.moods)).join(' · ');
  $('#requestSummary', dialog).textContent = style ? '이 느낌으로 제작 요청 만들기' : '이 스킬로 제작 요청 만들기';
  $('#carouselStage', dialog).innerHTML = style ? media(style, true) : '';
  $('#imageCredit', dialog).textContent = style ? [style.credit, style.previewKind || '제작자 공개 예시'].filter(Boolean).join(' · ') : '';
  $('#imageLinks', dialog).innerHTML = link(style?.sourceUrl, '원본 크게 보기');
  $('#slideCount', dialog).textContent = style ? `${examples.indexOf(style) + 1} / ${examples.length}` : '';
  $('#styleProvenanceLinks', dialog).innerHTML = `${link(style?.sourcePage || style?.sourceUrl, '예시 출처')}${link(style?.sourceUrl, '원본 이미지')}${link(style?.licenseUrl, '이용 조건')}`;
  const strip = $('#styleThumbnails', dialog);
  let currentThumbnail = null;
  strip.querySelectorAll('[data-slide]').forEach((button) => { const active = button.dataset.slide === style?.id; button.setAttribute('aria-pressed', String(active)); if (active) currentThumbnail = button; });
  if (currentThumbnail) revealThumbnail(currentThumbnail, strip, focusThumbnail);
  handleImageErrors($('#carouselStage', dialog));
  updateRequest();
  if (updateHash) history.replaceState(null, '', `${location.pathname}${location.search}${style ? `#${encodeURIComponent(style.id)}` : ''}`);
}
function revealThumbnail(button, strip, focus = false) {
  if (focus) button.focus({ preventScroll: true });
  if (!strip.clientWidth) return;
  const left = button.getBoundingClientRect().left - strip.getBoundingClientRect().left + strip.scrollLeft;
  if (left < strip.scrollLeft) strip.scrollLeft = left;
  else if (left + button.offsetWidth > strip.scrollLeft + strip.clientWidth) strip.scrollLeft = left + button.offsetWidth - strip.clientWidth;
}
function moveSlide(direction, focusThumbnail = false) {
  if (!state.selection?.style) return;
  const examples = skillExamples(state.selection.skill.id);
  if (examples.length < 2) return;
  const index = examples.findIndex((style) => style.id === state.selection.style.id);
  selectStyle(examples[(index + direction + examples.length) % examples.length].id, true, focusThumbnail);
}
function attachSwipe(stage) {
  let start = null;
  stage.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'touch' || !event.isPrimary) { start = null; return; }
    start = { id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp };
  });
  stage.addEventListener('pointercancel', () => { start = null; });
  stage.addEventListener('pointerup', (event) => {
    const first = start; start = null;
    if (!first || first.id !== event.pointerId) return;
    const dx = event.clientX - first.x; const dy = event.clientY - first.y;
    if (Math.abs(dx) >= 64 && Math.abs(dx) > Math.abs(dy) * 1.7 && event.timeStamp - first.time < 1400) moveSlide(dx < 0 ? 1 : -1);
  });
}
function openSelection(skillId, styleId, updateHash = true) {
  const skill = state.skills.get(skillId);
  if (!skill) return;
  if (dialog.open && state.selection?.skill.id === skillId) { selectStyle(styleId, updateHash); return; }
  const wasOpen = dialog.open;
  const saved = savedSelection();
  state.selection = { skill, style: null };
  renderDialog(skill, saved);
  selectStyle(styleId, updateHash);
  if (!wasOpen) { opener = document.activeElement; dialog.showModal(); }
  const strip = $('#styleThumbnails', dialog);
  const selectedThumbnail = strip.querySelector('[aria-pressed="true"]');
  if (selectedThumbnail) revealThumbnail(selectedThumbnail, strip);
  dialog.scrollTop = 0;
  $('#closeDialog').focus({ preventScroll: true });
}
function openFromHash() {
  let id;
  try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
  const style = state.data.styles.find((item) => item.id === id);
  if (style) openSelection(style.skillId, style.id, false);
  else if (!id && dialog.open) dialog.close();
}
$('#closeDialog').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => { history.replaceState(null, '', `${location.pathname}${location.search}`); if (opener?.isConnected) opener.focus(); });
window.addEventListener('hashchange', openFromHash);
dialog.addEventListener('keydown', (event) => {
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || event.altKey || event.ctrlKey || event.metaKey || event.target.closest('input, textarea, select, summary, [contenteditable="true"]')) return;
  if (skillExamples(state.selection?.skill.id).length < 2) return;
  event.preventDefault();
  moveSlide(event.key === 'ArrowRight' ? 1 : -1, Boolean(event.target.closest('#styleThumbnails')));
});
dialog.addEventListener('click', (event) => { if (event.target !== dialog) return; const rect = dialog.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close(); });
grid.addEventListener('click', (event) => {
  const styleButton = event.target.closest('[data-style]');
  const skillButton = event.target.closest('[data-skill]');
  if (styleButton) { const style = state.data.styles.find((item) => item.id === styleButton.dataset.style); if (style) openSelection(style.skillId, style.id); }
  else if (skillButton) openSelection(skillButton.dataset.skill, state.data.styles.find((style) => style.skillId === skillButton.dataset.skill)?.id);
});
$('.ig-tabs').addEventListener('click', (event) => { const button = event.target.closest('[data-tab]'); if (button) setTab(button.dataset.tab); });
$('.ig-tabs').addEventListener('keydown', (event) => {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  const tab = event.key === 'Home' ? 'styles' : event.key === 'End' ? 'skills' : state.tab === 'styles' ? 'skills' : 'styles';
  setTab(tab); $(`[data-tab="${tab}"]`).focus();
});
$('#gallerySearch').addEventListener('input', (event) => { state.query = event.target.value; render(); });
$('#useCaseFilters').addEventListener('change', (event) => { if (event.target.id !== 'useCaseSelect') return; state.useCase = event.target.value; render(); });
$('#resetFilters').addEventListener('click', () => { state.query = ''; state.useCase = ''; $('#gallerySearch').value = ''; renderFilters(); render(); });

async function load() {
  try {
    const response = await fetch('data/image-skills.json', { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data.skills) || !Array.isArray(data.styles)) throw new Error('Invalid data');
    state.data = data;
    state.skills = new Map(data.skills.map((skill) => [skill.id, skill]));
    $('#galleryMeta').textContent = `${data.styles.length}개 예시 · ${data.skills.length}개 스킬${data.updatedAt ? ` · ${data.updatedAt} 확인` : ''}`;
    renderFilters(); render(); openFromHash();
  } catch {
    $('#resultCount').textContent = '라이브러리를 불러오지 못했습니다.';
    $('#galleryState').hidden = false;
    $('#galleryState').innerHTML = '<p>데이터를 불러오지 못했습니다. 잠시 후 다시 시도해주세요.</p><button type="button" id="retryGallery" class="ig-button">다시 불러오기</button>';
    $('#retryGallery').addEventListener('click', load);
  }
}
load();
