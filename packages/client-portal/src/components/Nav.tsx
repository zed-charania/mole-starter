"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview" },
  { href: "/requests", label: "Requests" },
  { href: "/outputs", label: "Outputs" },
  { href: "/approvals", label: "Approvals" },
];

interface NavProps {
  pendingApprovals?: number;
}

export default function Nav({ pendingApprovals = 0 }: NavProps) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleSignOut() {
    await fetch("/api/auth", { method: "DELETE" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-50 w-full"
      style={{
        background: "rgba(9,9,11,0.85)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        borderBottom: "1px solid #1E1E24",
      }}>
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-14">
          {/* Logo */}
          <Link href="/dashboard" className="flex items-center gap-2.5 group">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{ background: "linear-gradient(135deg, #D4A853 0%, #A07838 100%)" }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="3" fill="white" />
                <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.93 4.93l2.12 2.12M16.95 16.95l2.12 2.12M4.93 19.07l2.12-2.12M16.95 7.05l2.12-2.12"
                  stroke="white" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>
            <span className="text-sm font-medium hidden sm:block" style={{ color: "#F4F0E8" }}>
              Operations Hub
            </span>
          </Link>

          {/* Nav */}
          <nav className="flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = pathname === item.href;
              const showBadge = item.href === "/approvals" && pendingApprovals > 0;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="relative px-3 py-1.5 rounded-lg text-sm transition-colors"
                  style={{
                    color: isActive ? "#F4F0E8" : "#71717A",
                    background: isActive ? "#18181C" : "transparent",
                    fontWeight: isActive ? 500 : 400,
                  }}
                >
                  {item.label}
                  {showBadge && (
                    <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full"
                      style={{ background: "#D4A853" }} />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Sign out */}
          <button
            onClick={handleSignOut}
            className="text-xs px-3 py-1.5 rounded-lg transition-colors hidden sm:block"
            style={{ color: "#52525B" }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "#A1A1AB")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "#52525B")}
          >
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
