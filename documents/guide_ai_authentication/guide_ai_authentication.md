# Hướng dẫn tạo Authentication Flow với UA-Booster

Hướng dẫn dành cho Agentic AI để triển khai flow đăng nhập (login) tích hợp UA-Booster.

---

## 1. Xác định môi trường

Xác định môi trường hiện tại là **QC** hay **Production**, sau đó tạo biến môi trường `UA_BOOSTER_URL` tương ứng:

| Môi trường | URL                                  |
| ---------- | ------------------------------------ |
| QC         | `https://qc-ua-booster.zingplay.com` |
| Production | `https://ua-booster.zingplay.com`    |

---

## 2. Tạo trang Login (`/login`)

Trang `/login` xử lý cả 2 chức năng: **hiển thị form đăng nhập** và **nhận callback token**.

> `CURRENT_URL` tự động xác định từ `window.location.origin` (ví dụ: `http://localhost:3000`).

### Luồng xử lý

Khi truy cập `/login`, kiểm tra query parameter `token`:

**Có `token`** → Đây là callback từ UA-Booster:

1. Lấy giá trị `token` từ query parameter.
2. Lưu vào **cookie** với key `accessToken`.
3. Redirect người dùng về trang chính của ứng dụng.

**Không có `token`** → Hiển thị trang Login:

- Hiển thị **tên App**.
- Có một button **"Login via UA-Booster"**.
- Khi click button, redirect người dùng đến:

```text
{UA_BOOSTER_URL}/login?cli_redirect_uri={CURRENT_URL}/login
```

### Flow tổng quan

```text
[User] → /login (không có token) → Hiển thị button
      → Click "Login via UA-Booster"
      → Redirect đến UA-Booster
      → Đăng nhập thành công
      → UA-Booster redirect về /login?token={JWT}
      → Lưu cookie → Redirect về trang chính
```

---

## 4. Sử dụng Access Token cho API

Khi gọi API, đính kèm token trong header:

```text
Authorization: Bearer {accessToken}
```

---

## 5. Bảo vệ Route (Auth Guard)

- Kiểm tra cookie `accessToken` trước khi cho phép truy cập.
- Nếu **không có** `accessToken` trong cookie → **force redirect** về trang Login.
