import { useEffect } from "react";
import { setToken } from "@/lib/api";

// The API redirects here with #token=...; store it and reload so the session hydrates normally.
export default function AuthCallbackPage() {
  useEffect(() => {
    const token = new URLSearchParams(window.location.hash.replace(/^#/, "")).get("token");
    if (token) {
      setToken(token);
      window.location.replace("/");
    } else {
      window.location.replace("/login?oauth_error=oauth_failed");
    }
  }, []);
  return <div className="container mx-auto px-4 py-16 text-center text-muted-foreground">جارٍ تسجيل الدخول...</div>;
}
