# Hướng dẫn tạo Authentication Flow với UA-Booster

Hướng dẫn dành cho Agentic AI để triển khai flow đăng nhập (login) kết hợp **Username/Password** và **Login via Microsoft (UA-Booster redirect)**.

---

## 1. Xác định môi trường

Xác định môi trường hiện tại là **QC** hay **Production**, sau đó tạo các biến môi trường tương ứng:

| Biến môi trường        | QC                                       | Production                            |
| ---------------------- | ---------------------------------------- | ------------------------------------- |
| `UA_BOOSTER_API_URL`   | `https://qc-ua-booster-api.zingplay.com` | `https://ua-booster-api.zingplay.com` |
| `UA_BOOSTER_URL`       | `https://qc-ua-booster.zingplay.com`     | `https://ua-booster.zingplay.com`     |

---

## 2. Tạo trang Login (`/login`)

Trang `/login` xử lý 3 chức năng:

1. **Hiển thị form đăng nhập** (username/password + nút Login via Microsoft).
2. **Xử lý đăng nhập bằng username/password**.
3. **Nhận callback token** từ UA-Booster (sau khi đăng nhập Microsoft).

> `CURRENT_URL` tự động xác định từ `window.location.origin` (ví dụ: `http://localhost:3000`).

### Luồng xử lý

Khi truy cập `/login`, kiểm tra query parameter `token`:

**Có `token`** → Đây là callback từ UA-Booster (flow Microsoft):

1. Lấy giá trị `token` từ query parameter.
2. Lưu vào **cookie** với key `accessToken`.
3. Redirect người dùng về trang chính của ứng dụng.

**Không có `token`** → Hiển thị trang Login với 2 phương thức:

#### Phương thức 1: Login bằng Username/Password

Hiển thị form với 2 trường **username** và **password**.

Khi người dùng nhấn nút **Login**:

1. Gửi request **POST** đến endpoint:

```text
{UA_BOOSTER_API_URL}/v1/auth/login/
```

2. Body request (JSON):

```json
{
  "username": "<username>",
  "password": "<password>",
  "captcha": ""
}
```

3. API response thành công:

```json
{
  "access_token": "<JWT>"
}
```

4. Sau khi nhận response:
   - Lấy giá trị `access_token` từ response.
   - Lưu vào **cookie** với key `accessToken`.
   - Redirect người dùng về trang chính của ứng dụng.

#### Phương thức 2: Login via Microsoft

Hiển thị button **"Login via Microsoft"**.

Khi click button, redirect người dùng đến:

```text
{UA_BOOSTER_URL}/login?cli_redirect_uri={CURRENT_URL}/login
```

Sau khi đăng nhập thành công trên UA-Booster, hệ thống sẽ redirect về:

```text
{CURRENT_URL}/login?token={JWT}
```

Lúc này trang `/login` sẽ xử lý theo luồng **"Có token"** ở trên.

### Flow tổng quan

```text
[User] → /login (không có token) → Hiển thị form đăng nhập
      ┌─────────────────────────────────────────────────────┐
      │ Cách 1: Username/Password                           │
      │   → Nhập username/password → Nhấn Login             │
      │   → POST {UA_BOOSTER_API_URL}/v1/auth/login/        │
      │   → Nhận access_token từ response                   │
      │   → Lưu cookie → Redirect về trang chính            │
      ├─────────────────────────────────────────────────────┤
      │ Cách 2: Login via Microsoft                         │
      │   → Click "Login via Microsoft"                     │
      │   → Redirect đến UA-Booster                         │
      │   → Đăng nhập thành công                            │
      │   → UA-Booster redirect về /login?token={JWT}       │
      │   → Lưu cookie → Redirect về trang chính            │
      └─────────────────────────────────────────────────────┘
```

---

## 3. Giao diện trang Login

Trang Login hiển thị:

- **Tên App** ở trên cùng.
- **Form đăng nhập**: gồm 2 trường input (username, password) và nút **"Login"**.
- **Đường phân cách** (ví dụ: "hoặc" / "or").
- **Nút "Login via Microsoft"**.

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
