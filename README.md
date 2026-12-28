# family-gifticon-app

가족이 함께 쓰는 기프티콘(바코드/쿠폰) 관리 앱.

## 목표
- 흩어진 기프티콘을 한 곳에서 관리
- 만료 알림으로 소멸 최소화
- 가족 간 공유/양도/사용 처리 단순화
- 만료 임박 쿠폰을 먼저 소비하도록 안내

## 현재 상태
- Web(PWA) + Google OAuth 기반 MVP 스캐폴딩 완료
- 홈/캘린더 화면은 Supabase `gifticons` 테이블 실데이터 조회로 동작
- 기기별 웹 푸시 구독과 D-7/D-3/D-1 만료 알림 예약 발송 지원

## 문서
- `docs/PRD.md` : 제품 기획 요약
- `docs/ISSUES.md` : 개발 이슈 체크리스트
- `docs/ARCHITECTURE.md` : 웹(PWA) + Google OAuth 아키텍처 초안
- `docs/SETUP.md` : Supabase + Google OAuth 로컬/운영 설정 가이드

## 로컬 실행
```bash
npm install
cp .env.example .env.local
npm run dev
```

기본 URL: `http://localhost:3000`

로그인 없이 UI를 확인하려면 개발 서버에서 `/dev/preview`를 엽니다.
참조 화면의 사진 6장과 사용 완료 2건을 표시하며, 등록·사용 처리·알림 설정은 비활성화됩니다.
`?view=calendar`, `?view=new`로 캘린더와 등록 화면도 확인할 수 있습니다.
미리보기 날짜는 참조와 같은 2026-12-28로 고정되어 있습니다. 프로덕션에서는 404를 반환합니다.

## 주요 명령어
- `npm run dev`: 개발 서버 실행
- `npm run build`: 프로덕션 빌드
- `npm run start`: 빌드 결과 실행
- `npm run typecheck`: TypeScript 타입 검사
- `npx opennextjs-cloudflare build`: Cloudflare Worker 번들 생성
- `node tests/gifticon-ui.test.cjs`: 검색·정렬·만료 배지·캘린더 회귀 테스트
- `node tests/gifticon-data.test.cjs`: 등록자 프로필 조회 실패/RLS 제한 시 목록 유지 테스트


## 핵심 화면
- `/` : 사용 상태 탭, 가족 필터, 검색·정렬이 있는 사진 그리드
- `/calendar` : 월간 만료 캘린더
- `/auth` : Google 로그인
- `/gifticons/new` : 이미지·정보 등록
- `/family/setup` : 가족 초대·참여·계정 설정

## 만료 알림
- 로그인 후 상단 벨의 `알림 설정`에서 현재 기기의 웹 푸시를 켭니다.
- Android는 지원 브라우저에서 바로 권한을 요청할 수 있습니다.
- iPhone/iPad는 홈 화면에 추가한 웹 앱에서 알림을 켤 수 있습니다.
- 매일 09:00 KST에 사용 가능한 기프티콘의 D-7, D-3, D-1 알림을 한 번씩 발송합니다.
- DB 마이그레이션, VAPID 키, Cloudflare 환경 변수 설정은 `docs/SETUP.md`를 참고하세요.

## 기술 스택
- Frontend: Next.js (App Router, TypeScript)
- Auth/DB/Storage: Supabase
- 배포: Cloudflare Workers (OpenNext)

## 브랜치 전략
- `main`: 안정 배포
- `develop`: 통합 개발
- `feature/*`: 기능 브랜치
