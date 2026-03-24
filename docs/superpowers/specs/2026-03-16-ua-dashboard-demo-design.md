# UA Dashboard Demo — Design Spec

## Overview

Tạo một trang web demo đơn giản minh họa authentication flow với UA-Booster, đặt trong folder `documents/guide_ai_authentication/demo-web`.

- **Stack**: Vite + React + react-router-dom + Tailwind CSS + js-cookie + jwt-decode
- **Môi trường**: QC (`https://qc-ua-booster.zingplay.com`)
- **Số trang**: 2 routes — `/login` và `/` (Dashboard)

---

## Routes

### `/login` — Login Page

**Luồng xử lý:**

1. Kiểm tra query parameter `token`:
   - **Có `token`**: Lưu vào cookie `accessToken` → redirect về `/`
   - **Không có `token`**: Kiểm tra cookie `accessToken`:
     - **Đã có cookie**: Redirect thẳng về `/`
     - **Chưa có cookie**: Hiển thị trang login

**UI khi hiển thị trang login:**
- Tên app: "UA Dashboard"
- Button: "Login via UA-Booster"
- Click button → redirect đến: `https://qc-ua-booster.zingplay.com/login?cli_redirect_uri={CURRENT_URL}/login`

**Lưu ý:**
- `CURRENT_URL` lấy từ `window.location.origin`
- Cookie options: `{ path: '/', expires: 1 }` (1 ngày, client-side accessible)
- Enhancement so với guide gốc: thêm check cookie khi không có token param để tránh hiển thị login page cho user đã đăng nhập

### `/` — Dashboard Page

**Auth Guard:** Không có cookie `accessToken` → force redirect về `/login`

**UI:**
- **Header**: Tên app "UA Dashboard" + nút Logout (bên phải)
- **Welcome section**: Lời chào "Welcome, {username}!" (decode từ JWT)
- **Profile card**: Hiển thị thông tin decode từ JWT token:
  - Username/Name
  - Email (nếu có)
  - Role (nếu có)
  - Token expiry time
- **Logout**: Xóa cookie `accessToken` → redirect về `/login`

---

## Architecture

### Cấu trúc file

```
documents/guide_ai_authentication/demo-web/
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── src/
│   ├── main.jsx
│   ├── index.css          (Tailwind directives)
│   ├── App.jsx            (Router setup)
│   ├── pages/
│   │   ├── Login.jsx
│   │   └── Dashboard.jsx
│   └── components/
│       └── AuthGuard.jsx
```

### Dependencies

```json
{
  "dependencies": {
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "react-router-dom": "^7.0.0",
    "js-cookie": "^3.0.5",
    "jwt-decode": "^4.0.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.0.0",
    "vite": "^6.0.0",
    "tailwindcss": "^4.0.0",
    "@tailwindcss/vite": "^4.0.0"
  }
}
```

### Components

**`AuthGuard.jsx`**
- Wrapper component kiểm tra cookie `accessToken`
- Nếu không có → redirect về `/login` bằng `<Navigate to="/login" />`
- Nếu có → render children

**`App.jsx`**
- Setup `BrowserRouter` với 2 routes:
  - `/login` → `<Login />`
  - `/` → `<AuthGuard><Dashboard /></AuthGuard>`

**`Login.jsx`**
- `useEffect` kiểm tra `token` query param (từ `useSearchParams`)
- Nếu có token → `Cookies.set('accessToken', token)` → `navigate('/')`
- Nếu không có token nhưng đã có cookie → `navigate('/')`
- Nếu không có gì → render login UI

**`Dashboard.jsx`**
- Decode JWT từ cookie `accessToken` bằng `jwtDecode()`
- Hiển thị welcome message + profile card
- Nút logout → `Cookies.remove('accessToken')` → `navigate('/login')`

---

## Data Flow

```
[User] → /login (no token, no cookie)
       → Hiển thị button "Login via UA-Booster"
       → Click → Redirect đến UA-Booster
       → Đăng nhập thành công tại UA-Booster
       → UA-Booster redirect về /login?token={JWT}
       → Login page lưu cookie accessToken
       → Redirect về / (Dashboard)
       → AuthGuard check cookie → OK → Render Dashboard
       → Dashboard decode JWT → Hiển thị profile info
```

---

## Sử dụng Access Token cho API (theo guide mục 4)

> Demo app hiện tại chưa gọi backend API, nhưng khi cần thì đính kèm token trong header:
> `Authorization: Bearer {accessToken}`
> Lấy token từ `Cookies.get('accessToken')`.

---

## Error Handling

- **JWT decode fail**: Hiển thị "Invalid token" và nút login lại
- **Token expired**: Check `exp` field khi render Dashboard. Nếu `exp * 1000 < Date.now()` → xóa cookie, redirect về `/login`
- **Cookie missing on Dashboard**: AuthGuard redirect về login

---

## Styling

- Tailwind CSS 4 với `@tailwindcss/vite` plugin
- Responsive design, mobile-first
- Clean, minimal UI phù hợp cho demo
- Color scheme: neutral/blue tones
