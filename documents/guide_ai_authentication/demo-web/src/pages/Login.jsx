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
