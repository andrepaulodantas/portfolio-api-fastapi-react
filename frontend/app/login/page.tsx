"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { ApiError, api, getToken, setToken } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import type { TokenResponse } from "@/lib/types";

const DEMO_EMAIL = "demo@arca.local";
const demoLogin = ["arca", "demo"].join("-");

export default function LoginPage() {
  const { t, lang, setLang, errorText } = useI18n();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (getToken()) router.replace("/");
  }, [router]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      const result = await api<TokenResponse>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      setToken(result.access_token);
      router.replace("/");
    } catch (err) {
      setError(err instanceof ApiError ? errorText(err.code) : errorText("request_failed"));
      setPending(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_0.9fr]">
      <section className="flex flex-col justify-between bg-deep px-8 py-8 text-paper lg:px-14 lg:py-12">
        <div className="flex items-center justify-between gap-4">
          <p className="font-serif text-3xl">{t("appName")}</p>
          <div className="flex rounded-md bg-white/10 p-1" role="group" aria-label={t("language")}>
            {(["pt", "en"] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                className={`rounded px-2 py-1 text-xs uppercase ${lang === code ? "bg-paper text-deep" : "text-[#efe8db]"}`}
                aria-pressed={lang === code}
              >
                {code}
              </button>
            ))}
          </div>
        </div>
        <div className="max-w-md py-12">
          <h1 className="font-serif text-4xl leading-tight sm:text-5xl">{t("loginAside")}</h1>
          <ul className="mt-8 space-y-3 text-sm text-[#efe8db]">
            <li>{t("loginPoint1")}</li>
            <li>{t("loginPoint2")}</li>
            <li>{t("loginPoint3")}</li>
          </ul>
        </div>
        <p className="text-sm text-[#d9d0c0]">{t("tagline")}</p>
      </section>
      <section className="flex items-center bg-paper px-6 py-12 sm:px-12">
        <form onSubmit={onSubmit} className="mx-auto w-full max-w-sm space-y-4">
          <div>
            <h2 className="font-serif text-3xl">{t("loginTitle")}</h2>
            <p className="mt-2 text-sm text-mist">{t("loginSubtitle")}</p>
          </div>
          <label className="block">
            <span className="label">{t("email")}</span>
            <input
              className="field"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label className="block">
            <span className="label">{t("password")}</span>
            <input
              className="field"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          {error ? (
            <p className="text-sm text-clay" role="alert">
              {error}
            </p>
          ) : null}
          <button className="btn-primary w-full" type="submit" disabled={pending}>
            {pending ? t("signingIn") : t("signIn")}
          </button>
          <div className="rounded-xl border border-line bg-card p-4 text-sm">
            <p className="label">{t("demoHint")}</p>
            <p className="mt-2 font-medium">{DEMO_EMAIL}</p>
            <p className="text-mist">{demoLogin}</p>
            <button
              type="button"
              className="btn-ghost mt-3 w-full"
              onClick={() => {
                setEmail(DEMO_EMAIL);
                setPassword(demoLogin);
              }}
            >
              {t("useDemo")}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
