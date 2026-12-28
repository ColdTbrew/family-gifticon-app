# Family Con (`family-gifticon-app`) — Cloudflare Workers 이전 및 성능 측정

## 배포 정보
- **Cloudflare Workers URL**: `https://family-gifticon-app.shchoi8687.workers.dev`
- **기존 Vercel URL (비교 기준)**: `https://family-gifticon-app.vercel.app`
- **구성**: `@opennextjs/cloudflare` + `wrangler.jsonc` (`nodejs_compat`, Smart Placement, Images 바인딩, KV 증분 캐시 `NEXT_INC_CACHE_KV`, Cron Trigger `0 0 * * *` UTC = 09:00 KST)

---

## 1. 엔드포인트 검증 (`workers.dev`)
| 경로 | HTTP | 비고 |
|---|---|---|
| `/` | 200 | 정상 SSR 렌더링 (`가족 기프티콘 홈`, 비로그인 안내) |
| `/auth` | 200 | Google 로그인 페이지 정상 |
| `/calendar` | 200 | 월간 캘린더 페이지 정상 |
| `/icons/family-gifticon-192.png` | 200 | `Cache-Control: public, max-age=86400, stale-while-revalidate=604800` |
| `/manifest.webmanifest` | 200 | PWA 매니페스트 정상 |
| `/sw.js` | 200 | `Cache-Control: no-cache, no-store, must-revalidate`, `Service-Worker-Allowed: /` |
| `/api/cron/expiry-notifications` | 401 | 인증 헤더 없이 호출 시 정상 차단 |

---

## 2. 전후 속도 비교 측정 (2026-12-28)

### A. 한국 맥 미니 (`loc=KR`, `colo=ICN`) — Cold 연결 (매 회 새 TCP+TLS, 20회 측정)
| 경로 | Vercel TTFB (median / p90) | Cloudflare Workers TTFB (median / p90) | 비고 |
|---|---|---|---|
| `/` | 244 ms / 272 ms | 497 ms / 530 ms | CF `workers.dev`가 `LAX`로 라우팅됨 |
| `/auth` | 244 ms / 448 ms | 512 ms / 957 ms | 동일 |
| `/calendar` | 243 ms / 253 ms | 494 ms / 516 ms | 동일 |
| `/icons/family-gifticon-192.png` | 35 ms / 45 ms | 467 ms / 504 ms | 동일 |
| `/manifest.webmanifest` | 33 ms / 63 ms | 484 ms / 524 ms | 동일 |

### B. 한국 맥 미니 — Cold TCP/TLS 분해 및 Warm HTTP/2 연결 재사용 (실제 브라우저 탐색)
- **Cold 연결 분해 (`/`)**:
  - **Vercel** (`x-vercel-id: icn1::iad1`): DNS 4 ms → TCP **10 ms** → TLS **21 ms** → TTFB **238 ms** (서울 엣지 종단 후 미국 `iad1` 함수 왕복)
  - **Cloudflare Workers** (`cf-ray: ...-LAX`, `cf-placement: local-LAX`): DNS 2 ms → TCP **142 ms** → TLS **309 ms** → TTFB **490 ms** (무료 `workers.dev`가 한국 ISP 피어링으로 LAX로 우회되어 TCP+TLS에만 ~310 ms 소요)
- **Warm HTTP/2 (단일 연결 내 연속 요청, 실제 브라우저/PWA 세션과 유사)**:
  | 경로 | Vercel Warm TTFB | Cloudflare Workers Warm TTFB | 비교 |
  |---|---|---|---|
  | `/auth` | 217 ms | **174 ms** | **CF 약 20% 빠름** |
  | `/calendar` | 213 ms | **182 ms** | **CF 약 15% 빠름** |
  | `/icons/family-gifticon-192.png` | 10 ms | 185 ms | Vercel 서울 엣지 vs CF LAX 1 RTT |
  | `/manifest.webmanifest` | 8 ms | 289 ms | 동일 |

### C. 박스 (미국 동부 `IAD`, 로컬 CF 엣지 `cf-ray: ...-IAD`) — Cold 연결 (CF 20회 / Vercel 10회)
| 경로 | Vercel TTFB (median / p90) | Cloudflare Workers TTFB (median / p90) | 배수 |
|---|---|---|---|
| `/` | 1109 ms / 1377 ms | **103 ms / 134 ms** | **10.8× 빠름** |
| `/auth` | 1193 ms / 1432 ms | **304 ms / 754 ms** | **3.9× 빠름** |
| `/calendar` | 981 ms / 1181 ms | **98 ms / 472 ms** | **10.0× 빠름** |
| `/icons/family-gifticon-192.png` | 871 ms / 1019 ms | **79 ms / 121 ms** | **11.0× 빠름** |
| `/manifest.webmanifest` | 929 ms / 1210 ms | **109 ms / 151 ms** | **8.5× 빠름** |

---

## 3. 코드 레벨 성능 개선 (로그인 사용자 & 인터랙션)
| 흐름 | 이전 (Vercel `main`) | 이후 (PR #11) |
|---|---|---|
| 홈 조회 (로그인) | `getUser()`(1) + 쿼리(1) + 서명 URL(0~1) = **2~3 왕복** | `getClaims()` 로컬 JWKS(0) + 쿼리(1) + 서명 URL(0~1) = **1~2 왕복** |
| `/family/setup` | `getUser` + 가족(2) + 소유가족(2) + 초대(2) 순차 = **7 왕복** | 병렬 + 요청 내 중복 제거 = **1 왕복** |
| `/gifticons/new` | `getUser` + 가족(2) = **3 왕복** | 병렬 = **1 왕복** |
| `사용 완료` / 취소 탭 | `getUser` → update → event insert → re-render(2~3) = **5~6 왕복** | **`useOptimistic` 즉시 반영 (<16 ms 체감)** + `after()`로 감사 로그 비동기 기록 + 서버 2~3 왕복 |
| 클라이언트 JS (`/auth`, brotli) | 212.6 KB (12 chunks) | 213.3 KB (12 chunks, +0.7 KB) |
| Worker 번들 크기 | — | 9.28 MB 원본 / **2.29 MB gzip** (무료 3 MiB 한도 이내) |

---

## 4. 핵심 발견 및 추가 개선 포인트
1. **한국에서 `*.workers.dev`가 `LAX`로 라우팅되는 현상 (가장 큰 원인)**:
   - Cloudflare 무료 플랜의 `*.workers.dev`는 한국 ISP 피어링 정책상 서울(`ICN`)이 아닌 미국 서부(`LAX`)로 연결되어, 첫 연결(TCP+TLS)에만 ~310 ms, 요청당 1 RTT에 ~150 ms가 추가됩니다.
   - 반면 엣지가 가까운 환경(IAD)에서는 Workers가 Vercel 대비 **10× 빠르고**, 한국에서도 Warm HTTP/2 동적 페이지는 이미 **174~182 ms로 Vercel(213~217 ms)보다 빠릅니다**.
   - **해결책**: 한국 서울(`ICN`)/도쿄(`NRT`) 엣지를 쓰려면 커스텀 도메인 연결(Cloudflare Pro 이상 또는 한국 피어링이 되는 도메인/플랜)이 필요합니다.
2. **로그인 후 Supabase 지연**:
   - Smart Placement가 실제 트래픽(로그인된 Supabase 호출)을 관찰하면 DB 인근 리전으로 자동 배치됩니다. 배포 직후 비로그인 요청만 있어 현재는 `local-LAX`로 표시됩니다.
3. **추가 최적화 후보**:
   - 기프티콘 등록 폼의 멤버십 확인 + 이미지 업로드를 병렬화하고 이벤트 로그를 `after()`로 이동.
   - 이미지 서명 URL(45분마다 변경)을 안정 경로(`/img/<id>`) + Cache API로 전환해 재최적화 제거.
   - `Dialog`/`Collapsible`/푸시 컨트롤 lazy-load로 초기 JS(213 KB br) 축소.
