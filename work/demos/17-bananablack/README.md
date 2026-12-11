# Banana Black 보관 홈페이지

현재 코드 정본은 [aurora-website-portfolio의 main](https://github.com/Rusty951/aurora-website-portfolio/tree/main/17-bananablack)이며 이 폴더는 별도 운영 사이트가 아닌 보관 시연이다. 기기별 checkout과 전체 미리보기는 [상위 README](../README.md)를 따른다.

## 현재 범위

- 기존 운영 main과 제품 비주얼 추가 작업의 파일·Git 이력은 통합 저장소에 보존했다.
- `portfolio-data.js`, `portfolio-routes.js`, `portfolio-mode.js`의 보관 모드를 유지한다. 문의 전송·업로드·관리 요청·분석은 비활성 상태다.
- 공개 사진 41장의 로컬 보존본과 제품 비주얼 사진 4장을 사용한다. 원본 Supabase DB·Storage·Vercel은 변경하지 않았으며, 이 폴더를 Vercel 루트로 재배포하지 않는다.
- `product-visual.html`의 세 CTA는 보관 모드로 차단하고 `analytics.js`를 로드하지 않는다. 로고는 로컬 보관 홈페이지로 연결한다.
- 공개/내부 페이지 경계와 출처·권리 기록을 유지한다. `works/upload.html`, `works/manage.html`, `works/portrait-private.html`을 공개 메뉴에 노출하지 않는다.

## v60 첫 화면 (2026-12-11)

대표 지시(「8개 다 오로라의소리 홈페이지 수준으로」)에 따라 `index.html`을 새로 만들고 `bb60.css`, `bb60.js`를 더했다. `docs/DESIGN.md`의 흰 바탕, 검정 구조, 절제된 노랑 기준을 따른다. 큰 BANANA BLACK 제호와 셔터 사진, 다섯 분야 목록, 공개 사진 41장을 펼친 밀착 인화지 보기, 작업 순서, 문의 구간으로 구성한다. 보관 모드 세 스크립트는 그대로 먼저 불러 문의 링크와 전송을 막고, 새 첫 화면은 `main.js`와 `public-config.js`를 불러오지 않는다. 다른 페이지는 바꾸지 않았다.

## 미리보기와 검증

상위 저장소 루트의 정적 서버에서 `http://127.0.0.1:8786/17-bananablack/`을 연다. 제품 비주얼은 같은 경로의 `product-visual.html`이다. 새 DB 연결·실제 문의 전송·분석 수집 없이 검수한다.

문서 변경은 링크·경로·명령과 `git diff --check`를 확인한다. JS 변경은 추적된 `.js`와 `.mjs`의 Node 문법 검사를 수행한다. UI 변경은 데스크톱 1280×720·모바일 390×844 및 CTA 차단·외부 전송 차단을 확인한다. 기존 2026-10-05 검증에서 세 CTA는 화면 알림만 반환했으며 분석·외부 쓰기 요청은 0이었다.

## 문서 역할

현재 안내는 이 README와 [상위 작업 규칙](../AGENTS.md)이 정본이다. 아래 문서는 고유 결정·설계·기술·배포 이력을 보존하기 위한 기록이다. 그 안의 판매·문의·업로드·추적·배포 지침을 현재 보관본의 운영 명령으로 실행하지 않는다.

- [PROJECT_GUIDE.md](PROJECT_GUIDE.md): 이전 운영의 페이지·Supabase·Vercel·분석 구조와 운영 전 체크리스트
- [PROJECT_STATUS.md](PROJECT_STATUS.md): 이전 검증·배포 기록과 보관 이전 결과
- [PRD.md](PRD.md), [docs/PRD.md](docs/PRD.md), [docs/DESIGN.md](docs/DESIGN.md): 제품 의도·브랜드·디자인 근거
- [docs/TRD.md](docs/TRD.md): 이전 기술·보안·권한·배포 계약
- [docs/WORKFLOWS.md](docs/WORKFLOWS.md): 이전 작업 루틴
- [docs/DECISIONS.md](docs/DECISIONS.md): 주요 결정 기록

옛 푸드 랜딩 감사 문서 참조 `docs/benchmarks/2026-07-25-food-photo-landing-audit/2026-07-25_바나나블랙_푸드랜딩_감사.md`는 현재 checkout에 없다. 기존 참조만 남기며 파일이 존재하거나 복구됐다고 가정하지 않는다.
