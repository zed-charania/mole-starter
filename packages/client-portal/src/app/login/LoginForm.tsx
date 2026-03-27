"use client";

import { useState, FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });

    if (res.ok) {
      const next = searchParams.get("next") ?? "/dashboard";
      router.push(next);
      router.refresh();
    } else {
      setError("Incorrect password. Try again.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4"
      style={{ background: "radial-gradient(ellipse 80% 60% at 50% 0%, rgba(212,168,83,0.06) 0%, transparent 70%)" }}
    >
      {/* Logo / Brand */}
      <div className="mb-10 text-center animate-in">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl mb-4"
          style={{ background: "linear-gradient(135deg, #D4A853 0%, #A07838 100%)" }}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="3" fill="white" />
            <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.93 4.93l2.12 2.12M16.95 16.95l2.12 2.12M4.93 19.07l2.12-2.12M16.95 7.05l2.12-2.12"
              stroke="white" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
        <h1
          className="text-2xl font-light tracking-tight"
          style={{ fontFamily: "var(--font-fraunces)", color: "#F4F0E8" }}
        >
          Operations Hub
        </h1>
        <p className="text-sm mt-1" style={{ color: "#71717A" }}>
          Your AI team is standing by
        </p>
      </div>

      {/* Login Card */}
      <div
        className="w-full max-w-sm rounded-2xl p-8 animate-in"
        style={{
          background: "#111113",
          border: "1px solid #1E1E24",
          animationDelay: "0.1s",
          opacity: 0,
        }}
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-medium mb-2 tracking-wider uppercase"
              style={{ color: "#71717A" }}>
              Access code
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoFocus
              required
              className="w-full rounded-xl px-4 py-3 text-sm transition-colors"
              style={{
                background: "#18181C",
                border: `1px solid ${error ? "#EF4444" : "#2A2A32"}`,
                color: "#F4F0E8",
                outline: "none",
                fontFamily: "var(--font-outfit)",
              }}
              onFocus={(e) => {
                if (!error) e.target.style.borderColor = "#D4A853";
              }}
              onBlur={(e) => {
                if (!error) e.target.style.borderColor = "#2A2A32";
              }}
            />
            {error && (
              <p className="mt-2 text-xs" style={{ color: "#EF4444" }}>{error}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || !password}
            className="w-full py-3 rounded-xl text-sm font-medium transition-all duration-150"
            style={{
              background: loading || !password
                ? "#1E1E24"
                : "linear-gradient(135deg, #D4A853 0%, #A07838 100%)",
              color: loading || !password ? "#52525B" : "#09090B",
              cursor: loading || !password ? "not-allowed" : "pointer",
            }}
          >
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>

      <p
        className="mt-6 text-xs animate-in"
        style={{ color: "#3A3A45", animationDelay: "0.2s", opacity: 0 }}
      >
        Secure single-tenant portal
      </p>
    </div>
  );
}
