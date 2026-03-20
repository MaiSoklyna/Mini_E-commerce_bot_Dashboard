"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { adminLogin, createTgSession, pollTgSession } from "@/services/authService";
import { setAdminToken } from "@/lib/supabase";

const BOT_USERNAME = process.env.NEXT_PUBLIC_BOT_USERNAME || "FavouriteOfShop_bot";
const POLL_INTERVAL = 2000;
const POLL_TIMEOUT = 5 * 60 * 1000;

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"merchant" | "super_admin">("merchant");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [telegramPending, setTelegramPending] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("admin_token");
    if (token) router.replace("/dashboard");
  }, []);

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const handleLogin = async () => {
    if (!email || !password) { setError("Please enter email and password"); return; }
    setLoading(true); setError("");
    try {
      const data = await adminLogin(email, password, role);
      if (data.success) {
        const { access_token, user } = data.data;
        localStorage.setItem("admin_token", access_token);
        localStorage.setItem("admin_user", JSON.stringify(user));
        setAdminToken(access_token);
        router.push("/dashboard");
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || "Invalid email or password");
    } finally { setLoading(false); }
  };

  const stopPolling = useCallback(() => {
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
    if (timeoutRef.current) { clearTimeout(timeoutRef.current); timeoutRef.current = null; }
    setTelegramPending(false);
  }, []);

  const startTelegramLogin = useCallback(async () => {
    try {
      setTelegramPending(true);
      setError("");
      const data = await createTgSession();
      const sessionId = data.session_id;
      window.open(`https://t.me/${BOT_USERNAME}?start=${sessionId}`, "_blank");

      pollRef.current = setInterval(async () => {
        try {
          const poll = await pollTgSession(sessionId);
          if (poll.status === "completed") {
            stopPolling();
            localStorage.setItem("admin_token", poll.token);
            localStorage.setItem("admin_user", JSON.stringify(poll.user));
            setAdminToken(poll.token);
            router.push("/dashboard");
          } else if (poll.status === "expired") {
            stopPolling();
            setError("Login session expired. Please try again.");
          }
        } catch {
          stopPolling();
          setError("Login session failed. Please try again.");
        }
      }, POLL_INTERVAL);

      timeoutRef.current = setTimeout(() => {
        stopPolling();
        setError("Login timed out. Please try again.");
      }, POLL_TIMEOUT);
    } catch (err: any) {
      setTelegramPending(false);
      setError("Failed to start Telegram login. Please try again.");
    }
  }, [stopPolling, router]);

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "var(--bg)",
      padding: 20,
      position: "relative",
      overflow: "hidden",
    }}>
      {/* Subtle background pattern */}
      <div style={{
        position: "absolute", inset: 0, opacity: 0.4,
        backgroundImage: "radial-gradient(circle at 1px 1px, var(--border) 1px, transparent 0)",
        backgroundSize: "32px 32px",
        pointerEvents: "none",
      }} />

      <div style={{ width: "100%", maxWidth: 400, position: "relative", zIndex: 1 }} className="animate-in">
        {/* Logo & Brand */}
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <div style={{
            width: 56, height: 56, borderRadius: 16,
            background: "var(--accent-gradient)",
            color: "var(--bg-card)",
            display: "inline-flex", alignItems: "center", justifyContent: "center",
            fontWeight: 800, fontSize: 20, marginBottom: 16,
            boxShadow: "var(--shadow-lg)",
            letterSpacing: 1,
          }}>
            FS
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: "var(--text)", marginBottom: 6, letterSpacing: "-0.02em" }}>
            Favourite of Shop
          </h1>
          <p style={{ fontSize: 13, color: "var(--text-muted)", fontWeight: 500 }}>
            Admin Dashboard
          </p>
        </div>

        {/* Login Card */}
        <div className="card" style={{ padding: 28, boxShadow: "var(--shadow-lg)" }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--text)", marginBottom: 20, letterSpacing: "-0.01em" }}>
            Sign in to your account
          </h2>

          {error && (
            <div style={{
              background: "var(--danger-light)", color: "var(--danger)",
              padding: "10px 14px", borderRadius: 10, fontSize: 13, marginBottom: 18,
              fontWeight: 500, border: "1px solid rgba(239,68,68,0.15)",
              display: "flex", alignItems: "center", gap: 8,
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" />
              </svg>
              {error}
            </div>
          )}

          {/* Telegram Login */}
          {telegramPending ? (
            <div style={{ textAlign: "center", padding: "20px 0", marginBottom: 18 }}>
              <div style={{
                width: 40, height: 40, borderRadius: "50%",
                background: "#0088cc15", display: "flex", alignItems: "center", justifyContent: "center",
                margin: "0 auto 12px",
              }}>
                <div style={{
                  width: 20, height: 20, borderRadius: "50%",
                  border: "2px solid #0088cc", borderTopColor: "transparent",
                  animation: "spin 0.7s linear infinite",
                }} />
              </div>
              <p style={{ fontSize: 14, fontWeight: 600, color: "var(--text)", marginBottom: 6 }}>
                Waiting for Telegram...
              </p>
              <p style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 14 }}>
                Complete login in Telegram, then return here
              </p>
              <button onClick={stopPolling} className="btn btn-outline" style={{ fontSize: 12 }}>
                Cancel
              </button>
            </div>
          ) : (
            <button onClick={startTelegramLogin} className="btn" style={{
              width: "100%", padding: 12, borderRadius: 12, fontSize: 14, fontWeight: 600,
              background: "#0088cc", color: "#fff", marginBottom: 18,
              boxShadow: "0 2px 8px rgba(0,136,204,0.25)",
            }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
              </svg>
              Login via Telegram
            </button>
          )}

          {/* Divider */}
          <div className="divider" style={{ marginBottom: 18 }}>
            <span className="divider-text">or sign in with email</span>
          </div>

          {/* Role Selector */}
          <div style={{ marginBottom: 18 }}>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--text-secondary)", marginBottom: 8 }}>
              Sign in as
            </label>
            <div style={{ display: "flex", gap: 8 }}>
              {(["merchant", "super_admin"] as const).map((r) => (
                <button key={r} type="button" onClick={() => setRole(r)}
                  className="btn"
                  style={{
                    flex: 1, padding: "9px 0", fontSize: 12,
                    border: `1.5px solid ${role === r ? "var(--accent)" : "var(--border)"}`,
                    background: role === r ? "var(--accent)" : "transparent",
                    color: role === r ? "var(--bg-card)" : "var(--text-secondary)",
                  }}>
                  {r === "merchant" ? "Merchant Admin" : "Super Admin"}
                </button>
              ))}
            </div>
          </div>

          {/* Email */}
          <div style={{ marginBottom: 14 }}>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--text-secondary)", marginBottom: 6 }}>
              Email
            </label>
            <input type="email" className="input" value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              onKeyDown={(e) => e.key === "Enter" && handleLogin()} />
          </div>

          {/* Password */}
          <div style={{ marginBottom: 24 }}>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--text-secondary)", marginBottom: 6 }}>
              Password
            </label>
            <input type="password" className="input" value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              onKeyDown={(e) => e.key === "Enter" && handleLogin()} />
          </div>

          {/* Submit */}
          <button onClick={handleLogin} disabled={loading} className="btn btn-primary"
            style={{ width: "100%", padding: 12, fontSize: 14 }}>
            {loading ? (
              <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{
                  width: 16, height: 16, borderRadius: "50%",
                  border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff",
                  animation: "spin 0.6s linear infinite", display: "inline-block",
                }} />
                Signing in...
              </span>
            ) : "Sign In"}
          </button>
        </div>

        {/* Footer */}
        <p style={{ textAlign: "center", marginTop: 20, fontSize: 11, color: "var(--text-muted)", fontWeight: 500 }}>
          DigitalAlchemy · Multi-Tenant E-Commerce Platform
        </p>
      </div>

      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
