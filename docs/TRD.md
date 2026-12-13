# 홈페이지 V1 기술 계약

정적 HTML, CSS와 JavaScript를 Vercel에 배포한다. 별도 빌드 단계와 CMS를 추가하지 않는다. GitHub Rusty951/aurora-landing-page의 main을 배포 원본으로 사용한다. 로컬 개발은 dev-server.mjs와 4173 포트다.

## 문서와 경로

index.html은 홈과 /interview의 공통 문서다. vercel.json이 광고 경로, /work 목록과 각 상세 및 여덟 데모 경로를 연결한다. 이전 /rebrand 주소는 현재 홈으로 정규화되며 별도 비교 페이지를 제공하지 않는다. 채널 프로필에 적는 짧은 주소 /youtube, /brunch, /facebook은 해당 채널의 UTM(utm_medium=social, utm_campaign=profile)을 붙여 홈으로 임시 리디렉션한다. 개인정보 처리방침과 이용약관, robots.txt와 sitemap.xml, 공식 소셜 주소 및 인증 값을 보존한다.

공통 서체 CSS는 문서마다 한 번 불러온다. 홈에는 기본 스타일과 `rebrand/v2.css`, `rebrand/v2.js`를 함께 적용한다. 캐시 번호는 실제 HTML을 기준으로 관리하며 변경한 공개 파일의 모든 참조를 함께 확인한다.

## 서체와 실크

홈페이지와 /interview의 문서 제목, OG 및 Twitter 제목은 대표가 승인한 "오로라의소리 | 브랜드의 방향을 정하고, 실행까지 함께합니다"로 맞춘다. OG 및 Twitter 이미지는 https://www.aurorasound.kr/assets/aurora-og-20261212.png 하나를 사용한다. PNG 1200×630, MIME 유형과 대체 설명을 HTML head에서 제공한다. 2026-12-12 기준 `vercel.json`의 이전 주소 `/assets/aurora-og.png`와 브랜드 노트 목록의 OG는 `/assets/aurora-og-20261211.png`를 가리킨다. 목록을 다시 생성하면 홈페이지 OG를 가져오며 글별 대표 이미지는 유지한다. HTML 변경과 이미지 주소 변경만으로 외부 플랫폼의 기존 캐시 갱신 완료를 주장하지 않으며 실제 작성 화면에서 확인한다.

공통 --sans와 --serif 및 기존 직접 서체 선언을 보존한다. --ko-heading은 Arita Buri와 Asta Sans 대체 경로다. 선택한 한글 큰 제목과 FAQ 질문에 아리따 부리 SemiBold 600, FAQ 답변에 아리따 부리 Medium 400을 적용한다. 공식 원본 WOFF 세 파일 총 4,069,936바이트를 그대로 배포하며 변환, 서브셋 및 글자 수정은 하지 않는다. 원본과 출처 고지는 rebrand/assets/fonts에 있다. 기존 hero의 y 보정 파일과 unicode-range를 유지한다.

현재 silk renderer 및 WebGL 실패와 context loss의 정적 대체를 유지한다. 이전 메시 renderer와 실험 페이지는 제공하지 않는다. 동작 줄이기와 움직임 일시 정지를 현재 앱 상태로 처리한다.

## 음악과 문의

배경 음악은 AFTERLOOK의 `Close Looking`, 자산 `A02-BGM-003`이다. `/rebrand/assets/audio/close-looking.mp3?v=1`을 네이티브 audio로 스트리밍하고 Web Audio gain 0.22, 페이드인 시간 상수 0.65초 및 끄기 0.12초를 적용한다. 900ms 후 스트림을 멈추고 컨텍스트를 일시 정지하며 다시 켜면 같은 재생 위치에서 이어진다. 기존 합성 곡과 전환 효과음은 겹쳐 재생하지 않는다. 자동 재생이 차단되면 음원을 미리 받지 않고 실제 재생 시점에 로드한다. 네트워크 시작이 14초 안에 끝나지 않으면 버튼을 재시도 가능한 상태로 되돌린다. 브라우저가 허용하면 기본 켜짐으로 시작하고 차단되면 첫 trusted 입력에서 재시도한다. 실제 시작, 대기 및 오류 상태를 두 재생 설정에 동기화한다. sessionStorage aurora-sound는 사용자가 직접 조작한 경우에만 갱신하며 같은 탭의 명시적 끄기를 기억한다. visibility와 pagehide 및 bfcache 복원, 시작 중 취소와 중복 타이머를 보존한다.

원본은 [A02 Drive의 03-close-looking.m4a](https://drive.google.com/file/d/1iF0LETl5UQkSe0zDkyi1HutUGA6YRJmf/view)이며 SHA256은 `f73cb24538fe5d7470bd910de6206100f88825cd8167ed5ab42128ad638c3025`다. 생성 당시 Suno Pro 연간 계정 기록은 A02의 `영상_배경음악_라이브러리.md`와 보관 명세에 있다. 2026-10-15 대표가 애프터룩 Drive 음악의 오로라 홈페이지 재사용을 요청했다. 이 사용 범위는 A01 홈페이지에 한정하며 타 고객 재사용 권한으로 확대하지 않는다. A02 원본과 영상 편성은 보존한다.

웹 파생본은 전체 약 179.57초, MP3 128kbps, 44.1kHz stereo, 2,874,395바이트다. 시작 0.6초, 끝 4초 페이드와 -18 LUFS 목표의 두 패스 정규화를 적용했으며 완성 파일 실측은 -18.4 LUFS, true peak -4.8dBFS다. gain 적용 뒤 계산상 약 -31.6 LUFS다. 파일 SHA256은 `302aa9df0e06d3b0532e5fdc9bf9053a28d9af35ab72900bbf793dc0a65eefb5`다. 전체 곡을 페이드로 끝낸 뒤 반복하며 끊김 없는 박자 루프로 설명하지 않는다. 92BPM 제작 지시에 맞춘 시각 효과의 주기는 실제 비트 분석 결과가 아니다. 실제 브라우저의 재생 진행과 무음 제어 및 디코딩 검사는 청취 취향이나 보컬 부재의 판정을 대신하지 않는다.

고정 문의는 IntersectionObserver와 dialog 및 스크롤 상태에 따라 표시한다. 초점이 있는 링크는 초점 이탈까지 보존한다. observer가 없어도 기본 스크롤 및 resize 대체를 제공한다. FAQ의 네이티브 details와 답변 펼침 이후 문서 높이 갱신을 유지한다.

## 문의 폼

`api/inquiry.mjs`는 Vercel Node 함수이며 홈페이지 문의 폼의 JSON을 받아 Resend REST API로 메일을 보낸다. 운영 환경 변수는 `RESEND_API_KEY`, `INQUIRY_TO_EMAIL`(쉼표로 여러 곳), `INQUIRY_FROM_EMAIL`이다. 값이 없으면 저장하지 않고 500과 카카오톡 및 이메일 안내를 돌려준다. 로컬 `npm run dev`는 키가 없으면 `INQUIRY_DRY_RUN=1`로 메일 내용을 터미널에만 출력한다. 필수 칸 검사, 보이지 않는 자동 입력 칸, IP당 1분 5회 제한과 HTML escape를 적용한다. 메일 첫 줄들에 이번 방문 경로와 처음 들어온 경로를 사람이 읽는 말로 적는다. 처음 경로는 `rebrand/contact.js`가 모든 홈과 포트폴리오 문서에서 브라우저에 30일 기억하는 `aurora_first_touch_v1` 값이다. `rebrand/inquiry.js`는 서버 성공 뒤에만 GA4 `submit_inquiry`를 보낸다. 클라이언트 Meta Lead는 기존 계약대로 보내지 않는다. 문의 페이지 `/contact`는 `npm run contact:build`가 홈의 문의 구간(`index.html`의 `#contact`)에서 만들며 폼은 홈에서만 고친다. 하위 페이지의 문의 버튼은 `/contact`로, 홈 안의 버튼은 `#contact`로 간다. `rebrand/contact.js`가 홈의 도착 위치를 PC는 구간 머리, 모바일(700px 이하)은 폼 위 안내 줄에 맞춘다. `submit_inquiry`의 `cta_location`은 홈 `final`, 문의 페이지 `contact_page`다. `/youtube/contact`는 유입 표시를 붙여 `/contact`로 넘긴다.

## 분석 경계

GA4와 Meta는 운영 호스트에서만 실행한다. localhost, Tailscale와 Vercel Preview는 수집 대상이 아니다. Meta PageView는 운영 /interview에서 한 번만 전송된다. 카카오 외부 클릭 Contact는 실제 문의 Lead와 구분한다. HTML data-track, CTA ID와 위치 및 primary 속성, UTM과 최초 유입 맥락을 유지한다. 운영 포트폴리오와 브랜드 노트의 목록 및 상세는 공통 analytics.js로 페이지 조회를 측정한다. 샘플 데모는 별도다. 상담 안내 링크와 고정 문의 버튼은 click_contact_guide, 폼 옆 카카오 외부 이동은 click_kakao_openchat, 폼 접수는 submit_inquiry로 기록한다. GA4의 페이지 경로로 클릭 위치를 구분한다.

자연 유입은 GA4 세션 소스/매체와 세션 수동 광고 콘텐츠로 비교한다. 홈 FAQ는 질문을 처음 펼칠 때 `open_faq`를 질문마다 한 번 보내고 `faq_question`에 질문 문장을 담는다. GA4에는 `submit_inquiry`가 주요 이벤트로, `inquiry_type`, `cta_location`, `faq_question`이 이벤트 범위 맞춤 측정기준으로 등록되어 있다(2026-12-13).
프로필 링크는 스레드 `threads / social`, 인스타그램 `ig / social`로 두고 두 채널 모두 `utm_content=link_in_bio`를 쓴다.
별도 기획이 없으면 `utm_campaign`을 생략한다. 분석 시 캠페인명이 비었다는 이유로 방문을 제외하지 않는다.
`codex_audit / qa`는 점검용으로 따로 본다. 내부 링크에 UTM을 다시 붙이지 않는다.

측정 스크립트는 첫 URL에서 허용한 경로와 매개변수를 읽고 같은 문서에서 한 번만 초기화한다.
문의 메일의 30일 최초 유입 기록은 GA4의 세션 귀속을 덮어쓰지 않는다.
`landing_type`은 현재 페이지 유형이며 실제 광고 여부를 판별하는 필드가 아니다.
`button_id`는 버튼 ID를 우선하며 공통 링크는 위치별 ID로 보완한다.
폼의 정상 응답만 `submit_inquiry`로 기록하고 검증 실패, 자동 입력과 중복 전송은 제외한다.
변경 검증은 `node scripts/check-tracking.mjs`에서 외부 전송 없이 실행한다.

## 포트폴리오와 검사

[작품 수와 출처](PORTFOLIO.md)는 `work/catalog.json`을 기준으로 한다. 정적 목록과 상세, 사진 확대, 캐러셀과 캐릭터 시리즈, 키보드 및 터치 탐색을 보존한다. 분류 순서는 Website, Concepts, Photo다. category를 지정하지 않은 /work도 여덟 웹사이트를 먼저 연다. Photo 선택은 category=photography로 주소에 남겨 새로고침 후 유지한다. category=website는 여덟 웹사이트의 통합 목록을 연다. 과거 website-signature와 website-essential 공유 주소도 같은 목록으로 열고 category=website로 정규화한다. 필터 상태는 주소, aria-pressed와 보이는 열 순서 및 스크롤 모션에 동기화한다.

npm run check는 사이트와 자산 및 경로, renderer와 음악, 추적, 필터와 시리즈, 사진 출처와 해시, 데모 내부 경로, 고정 문의의 가림 방지를 검사한다. git diff --check와 실제 viewport 검수를 병행한다. 내부 docs와 scripts, QA 및 개발 자료는 .vercelignore에서 배포 제외한다. ZIP에도 .git, .env, node_modules와 도구 상태를 넣지 않는다.

## 브랜드 노트 생성

`journal/index.html`과 `journal/<slug>/index.html`은 Node 스크립트가 생성하는 정적 문서다. 외부 CMS나 런타임 의존성을 추가하지 않는다. 공유 스타일 뒤에 `journal/journal.css`을 로드하고 별도 본문 JavaScript는 사용하지 않는다. 목록과 글 상세는 운영 호스트에서 GA4를 사용한다.

`scripts/build-journal.mjs`는 승인된 사이트 원고 `journal/articles.json`과 기존 포트폴리오 목록을 읽는다. 표시 문구는 HTML escape하고 작업과 글의 연결을 확인한다. 홈페이지의 표시된 저널 구역과 기존 포트폴리오의 표시된 읽기 구역, 공통 메뉴를 갱신한다. 여러 번 실행해도 같은 결과를 유지한다. 공개 원고는 `index, follow`이며 페이지별 canonical과 OG를 제공한다. 목록과 글별 sitemap 및 Vercel rewrite를 중복 없이 생성한다. 내부 created 값은 발행일로 변환하지 않는다.

`scripts/check-journal.mjs`가 로컬 경로와 목차 대상, 양방향 포트폴리오 링크, 상담 목적지, 공개 상태, 검색 및 공유 정보와 기존 문서 메뉴 연결을 검사한다. Firebase 전환은 별도 요청에서 실제 경로 처리를 확인한다. 검색 허용만으로 실제 색인 완료를 주장하지 않는다.
