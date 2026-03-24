# UA Dashboard Demo

Demo web app minh họa authentication flow với UA-Booster.

## Cài đặt

```bash
pnpm install
```

## Chạy dev server

```bash
pnpm dev
```

Mở trình duyệt tại `http://localhost:5173`

## Build production

```bash
pnpm build
pnpm preview
```

## Flow hoạt động

1. Truy cập `http://localhost:5173` → tự động redirect về `/login`
2. Click **"Login via UA-Booster"** → redirect đến UA-Booster (QC env)
3. Đăng nhập thành công → UA-Booster redirect về `/login?token={JWT}`
4. Token được lưu vào cookie → redirect về Dashboard `/`
5. Dashboard hiển thị thông tin profile decode từ JWT

## Cấu trúc

```
src/
├── main.jsx              # Entry point
├── index.css             # Tailwind CSS
├── App.jsx               # Router setup
├── components/
│   └── AuthGuard.jsx     # Bảo vệ route, redirect nếu chưa login
└── pages/
    ├── Login.jsx         # Trang login + xử lý callback token
    └── Dashboard.jsx     # Welcome + profile từ JWT
```

## Môi trường

Mặc định sử dụng **QC**: `https://qc-ua-booster.zingplay.com`

Để đổi sang Production, sửa `UA_BOOSTER_URL` trong `src/pages/Login.jsx` thành `https://ua-booster.zingplay.com`.
