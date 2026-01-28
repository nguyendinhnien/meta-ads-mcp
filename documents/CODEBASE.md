# CODEBASE — Kiến trúc tổng quan

## Mục tiêu

Tài liệu này mô tả kiến trúc tổng quan, cấu trúc App Router và các khối chính
trong dự án UA-Booster.

## Tổng quan hệ thống

UA-Booster là ứng dụng web dùng Next.js App Router, có thể đóng gói desktop
bằng Tauri. Hệ thống phục vụ các màn hình quản trị UA và vận hành chiến dịch
(FB/Google), chia theo route và nhóm chức năng.

## Công nghệ chính

- Next.js 15 (App Router), React 19, TypeScript
- Tailwind CSS + Shadcn UI + Radix UI
- Axios cho gọi API
- Tauri cho desktop
- Cypress cho E2E

## Runtime targets

- Web app (SSR mặc định)
- Static export khi NEXT_PUBLIC_IS_WEB=true
- Desktop app qua Tauri

## Cấu trúc App Router

Gốc App Router: src/app

### Public routes

- /login
- /~offline

### Private routes (route group: (private))

- /admin
- /budget-report
- /campaign-rules
- /dashboard
- /fb
- /gg
- /machine
- /profile
- /tracking

### Shared layouts

- src/app/layout.tsx (layout gốc)
- src/app/(private)/layout.tsx (layout cho khu vực private)

## Cấu trúc thư mục chính

- src/app: App Router pages, layouts, assets
- src/components: UI, layout, custom components
- src/providers: Providers cho state chia sẻ
- src/lib: API, axios instance, utils, types
- src/constants: hằng số cấu hình và rules
- cypress: E2E tests
- src-tauri: cấu hình và mã Tauri

## Luồng dữ liệu tổng quan

1. UI gọi hàm trong src/lib/api.ts
2. api.ts dùng axios instance, gắn token từ cookie
3. Base URL lấy từ env:
   - NEXT_PUBLIC_URL_API
   - NEXT_PUBLIC_URL_OPTIMIZER_API
   - NEXT_PUBLIC_URL_OPTIMIZER_TRACKING_API
4. Lỗi được ghi nhận và gửi về backend qua collectErrorLog

## Quản lý trạng thái

- KeysProvider lưu state dùng chung trong localStorage (the_creator_keys)
- Dữ liệu người dùng, workspace, account, cấu hình layout giữ ở client

## PWA & Analytics

- Service worker: public/sw.js cho offline/caching cơ bản
- Google Analytics bật khi:
  NEXT_PUBLIC_ENVIRONMENT=production và NEXT_PUBLIC_MEASUREMENT_ID có giá trị

## Cấu hình môi trường

- File env: .env.np.local, .env.np.dev, .env.np.qc, .env.np.production
- Biến chính:
  - NEXT_PUBLIC_URL_API
  - NEXT_PUBLIC_URL_OPTIMIZER_API
  - NEXT_PUBLIC_URL_OPTIMIZER_TRACKING_API
  - NEXT_PUBLIC_ENVIRONMENT
  - NEXT_PUBLIC_IS_WEB
  - NEXT_PUBLIC_BUILD
  - NEXT_PUBLIC_MEASUREMENT_ID

## Build & Deploy (tổng quan)

- dev: env-cmd -f .env.np.local next dev --turbopack
- build: build-dev, build-qc, build-production
- web export: NEXT_PUBLIC_IS_WEB=true
- tauri: npm run tauri dev/build

## Kiểm thử

- Cypress E2E trong cypress/

## Bảo mật (tổng quan)

- Token lấy từ cookie và gắn Authorization header trong axios interceptor
- Endpoint backend lấy từ env, tránh hardcode
