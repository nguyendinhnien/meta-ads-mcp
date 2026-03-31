# UA Dashboard Demo Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tạo demo web app minh họa authentication flow với UA-Booster, gồm Login page và Dashboard page (welcome + profile).

**Architecture:** Vite + React SPA với 2 routes. Login page xử lý redirect đến UA-Booster và nhận callback token. Dashboard page decode JWT hiển thị thông tin user, được bảo vệ bởi AuthGuard component.

**Tech Stack:** Vite 6, React 19, react-router-dom 7, Tailwind CSS 4 (via @tailwindcss/vite), js-cookie, jwt-decode

**Spec:** `docs/superpowers/specs/2026-03-16-ua-dashboard-demo-design.md`

---

## File Structure

```
documents/guide_ai_authentication/demo-web/
├── index.html                  # HTML entry point
├── package.json                # Dependencies & scripts
├── vite.config.js              # Vite config with React + Tailwind plugins
├── src/
│   ├── main.jsx                # React DOM render entry
│   ├── index.css               # Tailwind CSS import
│   ├── App.jsx                 # BrowserRouter + route definitions
│   ├── components/
│   │   └── AuthGuard.jsx       # Cookie check → redirect if missing
│   └── pages/
│       ├── Login.jsx           # UA-Booster redirect + token callback
│       └── Dashboard.jsx       # Welcome + profile card + logout
```

> **Note:** Tailwind CSS 4 không cần `tailwind.config.js` hay `postcss.config.js` — cấu hình qua `@tailwindcss/vite` plugin và CSS `@import "tailwindcss"`.

---

## Chunk 1: Project Setup & All Components

### Task 1: Scaffold Vite + React project

**Files:**
- Create: `documents/guide_ai_authentication/demo-web/package.json`
- Create: `documents/guide_ai_authentication/demo-web/index.html`
- Create: `documents/guide_ai_authentication/demo-web/vite.config.js`
- Create: `documents/guide_ai_authentication/demo-web/src/main.jsx`
- Create: `documents/guide_ai_authentication/demo-web/src/index.css`

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "ua-dashboard-demo",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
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
    "@tailwindcss/vite": "^4.0.0",
    "tailwindcss": "^4.0.0"
  }
}
```

- [ ] **Step 2: Create `vite.config.js`**

```js
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
});
```

- [ ] **Step 3: Create `index.html`**

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>UA Dashboard</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

- [ ] **Step 4: Create `src/index.css`**

```css
@import "tailwindcss";
```

- [ ] **Step 5: Create `src/main.jsx`**

```jsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

- [ ] **Step 6: Create `.gitignore`**

```
node_modules
dist
```

- [ ] **Step 7: Install dependencies**

Run: `cd documents/guide_ai_authentication/demo-web && npm install`
Expected: `node_modules` created, no errors.

- [ ] **Step 8: Commit**

```bash
git add documents/guide_ai_authentication/demo-web/package.json \
       documents/guide_ai_authentication/demo-web/index.html \
       documents/guide_ai_authentication/demo-web/vite.config.js \
       documents/guide_ai_authentication/demo-web/src/main.jsx \
       documents/guide_ai_authentication/demo-web/src/index.css \
       documents/guide_ai_authentication/demo-web/.gitignore
git commit -m "feat(demo-web): scaffold Vite + React + Tailwind CSS 4 project"
```

---

### Task 2: AuthGuard component

**Files:**
- Create: `documents/guide_ai_authentication/demo-web/src/components/AuthGuard.jsx`

- [ ] **Step 1: Create `AuthGuard.jsx`**

```jsx
import Cookies from "js-cookie";
import { Navigate } from "react-router-dom";

export default function AuthGuard({ children }) {
  const token = Cookies.get("accessToken");

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
```

- [ ] **Step 2: Commit**

```bash
git add documents/guide_ai_authentication/demo-web/src/components/AuthGuard.jsx
git commit -m "feat(demo-web): add AuthGuard component with cookie check"
```

---

### Task 3: Login page

**Files:**
- Create: `documents/guide_ai_authentication/demo-web/src/pages/Login.jsx`

- [ ] **Step 1: Create `Login.jsx`**

```jsx
import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import Cookies from "js-cookie";

const UA_BOOSTER_URL = "https://qc-ua-booster.zingplay.com";

export default function Login() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = searchParams.get("token");

    if (token) {
      Cookies.set("accessToken", token, { path: "/", expires: 1 });
      navigate("/", { replace: true });
      return;
    }

    if (Cookies.get("accessToken")) {
      navigate("/", { replace: true });
      return;
    }

    setLoading(false);
  }, [searchParams, navigate]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  const handleLogin = () => {
    const redirectUri = `${window.location.origin}/login`;
    window.location.href = `${UA_BOOSTER_URL}/login?cli_redirect_uri=${encodeURIComponent(redirectUri)}`;
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <div className="w-full max-w-sm rounded-lg bg-white p-8 shadow-md">
        <h1 className="mb-6 text-center text-2xl font-bold text-gray-900">
          UA Dashboard
        </h1>
        <button
          onClick={handleLogin}
          className="w-full cursor-pointer rounded-lg bg-blue-600 px-4 py-3 font-medium text-white transition-colors hover:bg-blue-700"
        >
          Login via UA-Booster
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add documents/guide_ai_authentication/demo-web/src/pages/Login.jsx
git commit -m "feat(demo-web): add Login page with UA-Booster redirect flow"
```

---

### Task 4: Dashboard page

**Files:**
- Create: `documents/guide_ai_authentication/demo-web/src/pages/Dashboard.jsx`

- [ ] **Step 1: Create `Dashboard.jsx`**

```jsx
import { useNavigate } from "react-router-dom";
import Cookies from "js-cookie";
import { jwtDecode } from "jwt-decode";

export default function Dashboard() {
  const navigate = useNavigate();
  let user = null;
  let error = null;

  try {
    const token = Cookies.get("accessToken");
    const decoded = jwtDecode(token);

    if (decoded.exp && decoded.exp * 1000 < Date.now()) {
      Cookies.remove("accessToken", { path: "/" });
      navigate("/login", { replace: true });
      return null;
    }

    user = decoded;
  } catch {
    error = "Invalid token";
  }

  const handleLogout = () => {
    Cookies.remove("accessToken", { path: "/" });
    navigate("/login", { replace: true });
  };

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <p className="mb-4 text-red-600">{error}</p>
          <button
            onClick={handleLogout}
            className="cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
          >
            Login Again
          </button>
        </div>
      </div>
    );
  }

  const displayName = user.name || user.username || user.email || "User";
  const expiryDate = user.exp
    ? new Date(user.exp * 1000).toLocaleString()
    : "N/A";

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <h1 className="text-xl font-bold text-gray-900">UA Dashboard</h1>
          <button
            onClick={handleLogout}
            className="cursor-pointer rounded-lg bg-red-500 px-4 py-2 text-sm text-white transition-colors hover:bg-red-600"
          >
            Logout
          </button>
        </div>
      </header>

      {/* Content */}
      <main className="mx-auto max-w-4xl px-6 py-8">
        <h2 className="mb-6 text-2xl font-semibold text-gray-800">
          Welcome, {displayName}!
        </h2>

        <div className="rounded-lg bg-white p-6 shadow">
          <h3 className="mb-4 text-lg font-medium text-gray-700">
            Profile Information
          </h3>
          <dl className="space-y-3">
            {user.name && (
              <div className="flex">
                <dt className="w-32 font-medium text-gray-500">Name</dt>
                <dd className="text-gray-900">{user.name}</dd>
              </div>
            )}
            {user.username && (
              <div className="flex">
                <dt className="w-32 font-medium text-gray-500">Username</dt>
                <dd className="text-gray-900">{user.username}</dd>
              </div>
            )}
            {user.email && (
              <div className="flex">
                <dt className="w-32 font-medium text-gray-500">Email</dt>
                <dd className="text-gray-900">{user.email}</dd>
              </div>
            )}
            {user.role && (
              <div className="flex">
                <dt className="w-32 font-medium text-gray-500">Role</dt>
                <dd className="text-gray-900">{user.role}</dd>
              </div>
            )}
            <div className="flex">
              <dt className="w-32 font-medium text-gray-500">Expires</dt>
              <dd className="text-gray-900">{expiryDate}</dd>
            </div>
          </dl>
        </div>
      </main>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add documents/guide_ai_authentication/demo-web/src/pages/Dashboard.jsx
git commit -m "feat(demo-web): add Dashboard page with JWT profile display"
```

---

### Task 5: App router setup & verify

**Files:**
- Create: `documents/guide_ai_authentication/demo-web/src/App.jsx`

- [ ] **Step 1: Create `App.jsx`**

```jsx
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import AuthGuard from "./components/AuthGuard";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/"
          element={
            <AuthGuard>
              <Dashboard />
            </AuthGuard>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
```

- [ ] **Step 2: Start dev server and verify**

Run: `cd documents/guide_ai_authentication/demo-web && npm run dev`

Verify:
1. Truy cập `http://localhost:5173` → redirect về `/login`
2. Trang Login hiển thị "UA Dashboard" + button "Login via UA-Booster"
3. Click button → redirect đến `https://qc-ua-booster.zingplay.com/login?cli_redirect_uri=...`

- [ ] **Step 3: Commit**

```bash
git add documents/guide_ai_authentication/demo-web/src/App.jsx
git commit -m "feat(demo-web): add App router with AuthGuard-protected Dashboard"
```

