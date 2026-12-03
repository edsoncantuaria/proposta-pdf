"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/client";
import { tr, errMessage } from "@/lib/i18n";
import type { Locale } from "@/lib/types";

type Mode = "login" | "signup" | "forgot" | "reset";

export function AuthForm({ mode, locale, token }: { mode: Mode; locale: Locale; token?: string }) {
  const t = tr(locale);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "");
    setBusy(true); setError(""); setInfo("");
    try {
      if (mode === "login") { await api("/api/auth/login", "POST", { email: v("email"), password: v("password") }); router.push("/hoje"); router.refresh(); }
      else if (mode === "signup") { await api("/api/auth/signup", "POST", { name: v("name"), email: v("email"), password: v("password"), locale }); router.push("/hoje"); router.refresh(); }
      else if (mode === "forgot") { await api("/api/auth/forgot", "POST", { email: v("email") }); setInfo(t.forgotSent); }
      else { await api("/api/auth/reset", "POST", { token, password: v("password") }); setInfo(t.resetDone); }
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "internal";
      setError(code === "invalid_credentials" ? t.invalidLogin : code === "email_taken" ? t.emailTaken : code === "signup_invalid" ? t.signupInvalid : code === "rate_limited" ? t.rateLimited : errMessage(locale, code));
    } finally { setBusy(false); }
  }

  const title = { login: t.signIn, signup: t.createAccount, forgot: t.forgotTitle, reset: t.resetTitle }[mode];
  const cta = { login: t.signIn, signup: t.signUp, forgot: t.sendLink, reset: t.save }[mode];

  return (
    <form className="stack" onSubmit={submit} noValidate>
      <h1>{title}</h1>
      {mode === "signup" && (
        <div className="f"><label htmlFor="name">{t.yourName}</label><input id="name" name="name" className="in" autoComplete="organization" required maxLength={120} /></div>
      )}
      {mode !== "reset" && (
        <div className="f"><label htmlFor="email">{t.email}</label><input id="email" name="email" type="email" className="in" autoComplete="email" inputMode="email" required /></div>
      )}
      {mode !== "forgot" && (
        <div className="f">
          <label htmlFor="password">{mode === "reset" ? t.newPassword : t.password}</label>
          <input id="password" name="password" type="password" className="in" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={mode === "login" ? undefined : 8} aria-describedby={mode !== "login" ? "pw-hint" : undefined} />
          {mode !== "login" && <span id="pw-hint" className="hint">{t.passwordHint}</span>}
        </div>
      )}
      <div aria-live="polite">{error && <p className="err" role="alert">{error}</p>}{info && <p className="ok-msg">{info}</p>}</div>
      <button className="btn btn-primary btn-block" disabled={busy}>{cta}</button>
      <div className="row" style={{ justifyContent: "space-between" }}>
        {mode === "login" && <><Link href="/esqueci">{t.forgot}</Link><span className="muted">{t.noAccount} <Link href="/criar-conta">{t.signUp}</Link></span></>}
        {mode === "signup" && <span className="muted">{t.haveAccount} <Link href="/entrar">{t.signIn}</Link></span>}
        {(mode === "forgot" || mode === "reset") && <Link href="/entrar">{t.signIn}</Link>}
      </div>
    </form>
  );
}
