# TRIPFLOW — 무료 여행 플래너

여행 일정과 예산, 공식 예약처 탐색, 프로모션 메모, 가격 기록, 마일리지 계산을 한 곳에서 관리하는 반응형 웹사이트입니다.

## 주요 기능
- 항공권·숙소·투어 공식 예약처 바로가기
- 전체 대시보드 및 여행 탐색·설계·도구·기록 허브
- 검색 조건을 관심 보관함에 저장하고 직접 가격 이력 관리
- 현지 교통 경로 바로가기 및 국가별 공식 교통기관 안내
- 여행 일정 추가/삭제 및 경비 기록
- 프로모션 직접 저장
- 직접 확인한 가격 기록 및 비교 그래프
- 대한항공 마일리지 예상 계산
- 여행 준비 체크리스트
- JSON 백업·복원 및 인쇄/PDF
- 모바일 반응형, 브라우저 로컬 저장

## 배포 주소
https://jin1202h-hub.github.io/tripflow/

## GitHub Pages
저장소 Settings → Pages → Build and deployment에서 Deploy from a branch를 선택하고 Branch는 main, Folder는 /(root)로 설정한 뒤 Save를 누릅니다.

## Firebase (선택)
Firebase 설정이 완료된 환경에서만 Google 로그인을 사용할 수 있습니다. Firebase 프로젝트는 Spark 무료 플랜을 유지하고, Authentication의 Google 제공업체 활성화 및 Authorized domains 등록, Firestore 규칙 게시가 필요합니다. 현재 연결 상태는 실제 브라우저 로그인 테스트로 별도 확인해야 합니다. Blaze 유료 플랜으로 전환하지 마세요.

## 데이터 보호와 복원
- 여행 데이터는 브라우저 로컬 저장을 기본으로 하며, Firebase 로그인이 설정된 경우 계정별 Firestore 공간에 동기화합니다.
- 백업 복원은 JSON 형식과 데이터 크기를 확인한 뒤 현재 데이터를 교체합니다. 복원 전 현재 데이터 백업을 권장합니다.
- 사진 앨범과 일부 유틸리티 메모는 브라우저 로컬 저장 공간에 저장되므로 별도 백업을 권장합니다.

## 기능상 한계
실시간 항공/숙소 가격, 자동 프로모션, 생성형 AI, Canva OAuth 및 예약 API는 공식 공급사 승인과 연동이 필요합니다. 현재 화면은 확인되지 않은 가격을 실시간 정보처럼 표시하지 않습니다. AI 상담은 서버와 AI 제공자 설정이 완료된 경우에만 실제 생성형 응답을 제공합니다.

## TRIPFLOW AI 중계 서버 (선택 구성)
저장소 루트에 render.yaml과 server.js가 있습니다. Render 계정에 GitHub 저장소를 연결하고 Blueprint를 생성하면 무료 웹 서비스 설정을 읽습니다. 무료 서비스는 유휴 시 잠들 수 있어 첫 요청이 지연될 수 있습니다.

필수 환경변수:
- AI_API_URL: AI 제공사의 OpenAI 호환 Chat Completions API 주소
- AI_API_KEY: 제공사에서 발급한 비밀 키 (GitHub 코드에 절대 입력하지 마세요)
- AI_MODEL: 제공사에서 허용한 모델 ID
- ALLOWED_ORIGINS: 프런트엔드 허용 주소 (기본값은 GitHub Pages 주소)

AI 제공사 API는 별도 계정·키·요금제에 따라 비용이 발생할 수 있습니다. API 키가 없으면 실제 생성형 AI 응답은 작동하지 않습니다. 서버의 /health 응답에서 providerConfigured가 true인지 확인하세요. 배포 후 해당 서버의 HTTPS 주소를 TRIPFLOW 여행 상담 화면에 입력합니다.

## 사용자 지정 도메인
현재 공개 배포 주소는 GitHub Pages 주소입니다. 원하는 짧은 `.com` 도메인은 등록기관에서 실제 등록하고 소유권을 확인한 뒤에만 GitHub Pages의 Custom domain과 DNS에 연결할 수 있습니다. 아직 등록된 도메인이 정해지지 않았으므로 CNAME은 추가하지 않았습니다. 루트 주소로 접속하면 `.html` 확장자는 표시되지 않습니다.

## 항공권·숙소 실시간 가격
현재 검색 UI는 한국어 공항/지역 입력을 정규화해 공식 판매처 검색 URL을 구성합니다. 판매처의 실제 가격을 TRIPFLOW 내부에서 비교하려면 각 공급사의 공식 API/제휴 피드 승인과 자격 증명이 필요합니다. 승인 전에는 스크래핑이나 비공개 API를 사용하지 않습니다.
