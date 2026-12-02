#!/usr/bin/env python3
"""Refresh the public inventory from local skill metadata; never copy instructions or paths.
Run locally: python3 scripts/sync-installed-skills.py
Existing Korean descriptions/categories are retained. Review newly found entries before publishing.
"""
from pathlib import Path
from datetime import datetime
from zoneinfo import ZoneInfo
import json,re
SITE=Path(__file__).resolve().parents[1]
OUTPUT=SITE/'data/installed-skills.json'
CATEGORIES=[
 ('marketing','마케팅·영업','광고 카피, 캠페인, 고객 제안','광고·카드뉴스·제안'),
 ('design','이미지·디자인','이미지, 로고, 편집 가능한 디자인','사진·로고·브랜딩'),
 ('media','영상·오디오','숏폼, 스토리보드, 더빙과 음악','숏폼·영상·더빙'),
 ('documents','문서·발표·데이터','문서, 발표자료, 표와 차트','문서·발표·스프레드시트'),
 ('knowledge','지식·리서치','조사, 위키, 다이어그램과 지식 정리','조사·위키·시각화'),
 ('automation','업무·자동화','반복 업무, 일정, 파일과 업무 흐름','일정·반복 업무·운영'),
 ('web','웹·UI','웹사이트, 화면 구현과 디자인 연결','사이트·랜딩·UI'),
 ('mobile','모바일·앱','Expo, Android와 네이티브 앱','Expo·Android·iOS'),
 ('backend','서버·데이터베이스','데이터 저장, 인증과 서버 기능','Supabase·DB·인증'),
 ('security','보안·검토','취약점, 권한, 보안 정책과 검증','보안 검사·위험 검토'),
 ('development','개발·품질','코드 검토, 테스트와 개발 도구','테스트·오류 수정·코드 리뷰'),
 ('skills','AI·스킬 관리','스킬, 플러그인과 AI 도구 활용','스킬·에이전트·AI 연동')]

def scan():
 home=Path.home(); roots=[(home/'.codex/skills','Codex 개인 스킬'),(home/'.agents/skills','공용 개인 스킬')]
 for directory in ['openai-curated-remote','baepogak-marketplace','openai-primary-runtime']:
  base=home/'.codex/plugins/cache'/directory
  if not base.is_dir():continue
  for package in sorted(base.iterdir()):
   if not package.is_dir():continue
   versions=[p for p in package.iterdir() if p.is_dir() and re.match(r'^\d',p.name)]
   if not versions:continue
   latest=max(versions,key=lambda p:tuple(map(int,re.findall(r'\d+',p.name))))
   if (latest/'skills').is_dir():roots.append((latest/'skills',package.name))
 for root,provider in roots:
  if not root.is_dir():continue
  for path in sorted(root.rglob('SKILL.md')):
   raw=path.read_text(errors='replace');front=raw.split('---',2)
   if len(front)<3:continue
   match=re.search(r'^name:\s*(.+)',front[1],re.M)
   if not match:continue
   name=match.group(1).strip().strip('"\'')
   yield name,('Codex 기본 스킬' if '/.system/' in str(path) else provider)

def requirements(name,provider):
 if name.startswith('local-security-') or name=='local-deep-security-scan':return 'Daybreak 호스트가 배정한 내부 검사 단계용입니다. 일반 작업에서 직접 실행하지 않습니다.'
 if provider=='Magnific':return 'Magnific 연결이 필요합니다. 생성 전 예상 비용을 확인하고 비용 발생 시 승인을 받습니다.'
 if provider in ['Canva','Figma','Notion','Google Drive','ChatGPT Pages','Sites','Work Pets','Codex Security']:
  return provider+' 계정·도구 연결이 필요할 수 있습니다. 필요한 권한과 요금 조건은 실행 전에 확인합니다.'
 if name.startswith('paseo') or name.startswith('hide'):return '해당 전용 작업 환경에서 사용합니다. 일반 Codex 채팅에서 바로 실행되는 기능은 아닙니다.'
 if provider=='OpenAI Developers':return 'API·개발 환경이 필요할 수 있습니다. 비용이 발생하는 호출은 사전 확인과 승인을 거칩니다.'
 if name=='hatch-pet':return 'Codex 호환 펫 형식과 로컬 검수 도구를 확인합니다.'
 return '실행할 때 현재 Codex 도구·런타임·권한과 필요한 자료를 확인합니다.'

PROVIDERS={'app-6a1f227d5a848191ae3317c66947b440':'Magnific','canva':'Canva','figma':'Figma','notion':'Notion','google-drive':'Google Drive','pages':'ChatGPT Pages','sites':'Sites','work-pets':'Work Pets','defense-factory':'Codex Security','openai-developers':'OpenAI Developers','openai-templates':'문서 템플릿','cloud-environment':'클라우드 환경','plugin-management':'플러그인 관리','visualize':'시각화','write-like-me':'글쓰기','baepogak':'배포각','documents':'문서 런타임','pdf':'PDF 런타임','presentations':'발표 런타임','spreadsheets':'표 런타임','template-creator':'템플릿 제작'}
if __name__=='__main__':
 old=json.loads(OUTPUT.read_text()) if OUTPUT.exists() else {'skills':[]}
 by_name={s['name']:s for s in old['skills']}; entries=[];seen=set();new_count=0
 for name,raw_provider in scan():
  if name in seen:continue
  seen.add(name); provider=PROVIDERS.get(raw_provider,raw_provider)
  s=by_name.get(name)
  if s is None:
   s={'id':'installed:'+name,'name':name,'title':name,'category':'skills','summary':'새로 발견한 스킬입니다. 설명과 분류를 정리해 주세요.','needsReview':True};new_count+=1
  s.update(provider=provider,requirements=requirements(name,provider),source='installed')
  entries.append(s)
 entries.sort(key=lambda s:([x[0] for x in CATEGORIES].index(s['category']),s['title']))
 result={'schemaVersion':1,'snapshotDate':datetime.now(ZoneInfo('Asia/Seoul')).date().isoformat(),'inventoryBasis':'설치 파일 확인. 현재 채팅 노출·계정 연결·실행 성공을 의미하지 않습니다.','categories':[dict(id=i,title=t,description=d,examples=e) for i,t,d,e in CATEGORIES],'skills':entries}
 OUTPUT.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
 print(f'{len(entries)} skills; {new_count} new entries need description review. No local paths or instructions exported.')
