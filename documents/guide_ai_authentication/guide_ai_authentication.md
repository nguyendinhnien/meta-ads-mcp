# Hướng dẫn tạo Authentication Flow với UA-Booster

Hướng dẫn dành cho Agentic AI để triển khai flow đăng nhập (login) bằng username/password.

---

## 1. Xác định môi trường

Xác định môi trường hiện tại là **QC** hay **Production**, sau đó tạo biến môi trường `UA_BOOSTER_API_URL` tương ứng:

| Môi trường | URL                                      |
| ---------- | ---------------------------------------- |
| QC         | `https://qc-ua-booster-api.zingplay.com` |
| Production | `https://ua-booster-api.zingplay.com`    |

---

## 2. Tạo trang Login (`/login`)

Trang `/login` hiển thị form đăng nhập với **username** và **password**.

### Luồng xử lý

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

### Flow tổng quan

```text
[User] → /login → Nhập username/password → Nhấn Login
      → POST {UA_BOOSTER_API_URL}/v1/auth/login/
      → Nhận access_token từ response
      → Lưu cookie → Redirect về trang chính
```

---

## 3. Sử dụng Access Token cho API

Khi gọi API, đính kèm token trong header:

```text
Authorization: Bearer {accessToken}
```

---

## 4. Bảo vệ Route (Auth Guard)

- Kiểm tra cookie `accessToken` trước khi cho phép truy cập.
- Nếu **không có** `accessToken` trong cookie → **force redirect** về trang Login.
