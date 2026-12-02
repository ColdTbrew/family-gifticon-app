# Cloudflare Workers 배포

Next.js 앱을 [`@opennextjs/cloudflare`](https://opennext.js.org/cloudflare)로 Cloudflare Workers에서 실행합니다. Supabase(Auth/DB/Storage)는 그대로 사용합니다.

## 구성
- `wrangler.jsonc`: Worker 설정 (`nodejs_compat`, Smart Placement, Images 바인딩, KV 증분 캐시, Cron Trigger)
- `open-next.config.ts`: 증분 캐시를 KV(`NEXT_INC_CACHE_KV`)에 저장 (R2를 쓰려면 R2 캐시로 교체)
- `worker.ts`: OpenNext 워커를 감싸고 `scheduled` 핸들러를 추가. 매일 `0 0 * * *` UTC(= 09:00 KST)에 `/api/cron/expiry-notifications`를 내부 호출해 만료 알림을 보냅니다. `vercel.json`의 cron을 대체합니다.
- `public/_headers`: `/_next/static/*` 장기 캐시, `/sw.js` 캐시 금지

## 환경 변수
- 빌드 시점(공개 값): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY` → `.env.production`(커밋 금지) 또는 빌드 환경에 설정
- 일반 변수: `VAPID_SUBJECT`는 `wrangler.jsonc`의 `vars`에 있습니다.
- 시크릿(`wrangler secret put <NAME>`): `SUPABASE_SERVICE_ROLE_KEY`, `VAPID_PRIVATE_KEY`, `CRON_SECRET`
  - `CRON_SECRET`은 Worker 안에서 cron → 라우트 호출에만 쓰는 임의의 값입니다. Vercel 값과 같을 필요가 없습니다.

## 명령어
```bash
npm run preview      # 로컬 workerd에서 실행 (.dev.vars에 시크릿 임시값)
npm run deploy       # 빌드 + 배포
```

## Supabase Auth
Redirect URLs에 `https://<worker>.workers.dev/auth/callback`을 추가해야 Google 로그인이 동작합니다.

## 참고
- Vercel 배포와 동시에 cron이 돌아도 `notification_deliveries`가 중복 발송을 막습니다.
- 로그인 사용자 확인은 `getClaims()`(JWKS 로컬 검증)을 사용하고, 가족 초대/삭제 같은 민감 액션은 `auth.getUser()`를 유지합니다.
