# TRIPFLOW — 무료 여행 플래너

여행 일정과 예산, 공식 예약처 탐색, 프로모션 메모, 가격 기록, 마일리지 계산을 한 곳에서 관리하는 반응형 웹사이트입니다.

## 주요 기능
- 항공권·숙소·투어 공식 예약처 바로가기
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
현재는 로컬 저장 모드입니다. Google 로그인과 기기간 동기화가 필요하면 Firebase 프로젝트를 Spark 무료 플랜으로 만들고 Web 앱 설정을 firebase-config.js에 입력합니다. Authentication에서 Google 로그인을 켜고 Authorized domains에 jin1202h-hub.github.io를 추가합니다. Firestore를 만들고 firestore.rules를 게시해야 합니다. Blaze 유료 플랜으로 전환하지 마세요.

## 기능상 한계
실시간 항공/숙소 가격, 자동 프로모션, 생성형 AI, Canva OAuth 및 예약 API는 공식 공급사 승인과 연동이 필요합니다. 현재 화면은 확인되지 않은 가격을 실시간 정보처럼 표시하지 않습니다. 상담은 외부 유료 AI를 호출하지 않는 체크리스트 방식입니다.
