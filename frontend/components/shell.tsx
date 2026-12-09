"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";

import { API_URL, api, clearToken, getToken } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import type { User } from "@/lib/types";

type AuthValue = {
  user: User;
  logout: () => void;
};

const AuthContext = createContext<AuthValue | null>(null);

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth outside shell");
  return value;
}

function Mark() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
      <rect width="28" height="28" rx="7" fill="#f3efe6" />
      <path d="M6 20V12a8 8 0 0 1 16 0v8" fill="none" stroke="#1f4d3a" strokeWidth="1.8" />
      <path d="M10 20v-5h8v5" fill="none" stroke="#1f4d3a" strokeWidth="1.8" />
    </svg>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const { t, lang, setLang } = useI18n();
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }
    let active = true;
    api<User>("/api/auth/me")
      .then((me) => {
        if (active) setUser(me);
      })
      .catch(() => {
        clearToken();
        router.replace("/login");
      });
    return () => {
      active = false;
    };
  }, [router]);

  function logout() {
    clearToken();
    router.replace("/login");
  }

  if (!user) {
    return <div className="min-h-screen bg-paper" />;
  }

  const links = [
    { href: "/", label: t("navDashboard") },
    { href: "/inventory", label: t("navInventory") },
    { href: "/tasks", label: t("navTasks") },
  ];

  return (
    <AuthContext.Provider value={{ user, logout }}>
      <div className="min-h-screen md:grid md:grid-cols-[248px_1fr]">
        <aside className="flex flex-col gap-6 bg-deep px-4 py-4 text-paper md:sticky md:top-0 md:h-screen md:self-start md:overflow-y-auto md:px-5 md:py-6">
          <Link href="/" className="flex items-center gap-3">
            <Mark />
            <span className="font-serif text-2xl leading-none">{t("appName")}</span>
          </Link>
          <nav className="flex gap-2 overflow-x-auto md:flex-col md:gap-1">
            {links.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-md px-3 py-2 text-sm whitespace-nowrap ${
                    active ? "bg-paper text-deep" : "text-[#efe8db] hover:bg-white/10"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-auto space-y-3 text-sm">
            <div className="flex rounded-md bg-white/10 p-1" role="group" aria-label={t("language")}>
              {(["pt", "en"] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`flex-1 rounded px-2 py-1 text-xs uppercase tracking-wide ${
                    lang === code ? "bg-paper text-deep" : "text-[#efe8db]"
                  }`}
                  aria-pressed={lang === code}
                >
                  {code}
                </button>
              ))}
            </div>
            <p className="truncate text-[#d9d0c0]" title={user.email}>
              {user.full_name}
            </p>
            <div className="flex items-center justify-between gap-3">
              <a className="text-xs text-[#d9d0c0] underline-offset-2 hover:underline" href={`${API_URL}/docs`}>
                {t("docsLink")}
              </a>
              <button type="button" onClick={logout} className="text-xs text-paper hover:underline">
                {t("logout")}
              </button>
            </div>
          </div>
        </aside>
        <main className="px-4 py-5 md:px-8 md:py-7">{children}</main>
      </div>
    </AuthContext.Provider>
  );
}
