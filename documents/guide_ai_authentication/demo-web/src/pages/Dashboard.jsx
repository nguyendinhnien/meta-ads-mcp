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
