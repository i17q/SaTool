import { useState, useEffect, useRef } from "react";
import { readAccounts, rememberAccount, forgetAccount, type KnownAccount } from "@/lib/accounts";
import { Link, useLocation } from "wouter";
import { useAuth, getAuthError, getAuthErrorCode, getPendingVerify } from "@/lib/auth";
import { api, API_BASE } from "@/lib/api";
import { User, Lock, Eye, EyeOff, Mail, AtSign, AlertCircle, CheckCircle, Loader2, ShieldCheck } from "lucide-react";

const USERNAME_RE = /^[\p{L}\p{N}_.-]{3,32}$/u;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function GithubIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.59.23 2.76.11 3.05.74.81 1.18 1.83 1.18 3.09 0 4.42-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}
export function GoogleIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.08.72-2.45 1.16-4.05 1.16-3.13 0-5.78-2.11-6.73-4.96H1.27v3.09A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.27 14.29A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.37-2.29V6.62H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.38l4-3.09Z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.62l4 3.09C6.22 6.86 8.87 4.75 12 4.75Z" />
    </svg>
  );
}

function strength(p: string) {
  let s = 0;
  if (p.length >= 8) s++;
  if (p.length >= 12) s++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++;
  if (/\d/.test(p) && /[^A-Za-z0-9]/.test(p)) s++;
  return s; // 0..4
}
const STRENGTH = [
  { t: "ضعيفة جداً", c: "bg-red-500" }, { t: "ضعيفة", c: "bg-orange-500" }, { t: "متوسطة", c: "bg-yellow-500" },
  { t: "جيدة", c: "bg-lime-500" }, { t: "قوية", c: "bg-green-500" },
];

function Field(props: { icon: any; label: string; hint?: string; error?: string; right?: React.ReactNode; inputRef?: React.Ref<HTMLInputElement> } & React.InputHTMLAttributes<HTMLInputElement>) {
  const { icon: Icon, label, hint, error, right, inputRef, ...input } = props;
  return (
    <label className="block">
      <span className="block text-sm font-medium mb-1.5">{label}</span>
      <span className={`flex items-center gap-2 rounded-xl border bg-background/60 px-3 transition focus-within:ring-2 focus-within:ring-primary/40 ${error ? "border-red-500/60" : "border-border focus-within:border-primary/60"}`}>
        <Icon className="w-4 h-4 text-muted-foreground shrink-0" />
        <input {...input} ref={inputRef} id={input.name} className="flex-1 min-w-0 bg-transparent py-3 outline-none text-sm placeholder:text-muted-foreground/60" />
        {right}
      </span>
      {error ? <span className="block text-xs text-red-400 mt-1">{error}</span> : hint ? <span className="block text-xs text-muted-foreground mt-1">{hint}</span> : null}
    </label>
  );
}

export default function AuthForm({ initial }: { initial: "login" | "register" }) {
  const { login, register, verifyEmail, user } = useAuth();
  const [, setLocation] = useLocation();
  const [mode, setMode] = useState<"login" | "register">(initial);
  const [isOn, setIsOn] = useState(true);
  const [isPulling, setIsPulling] = useState(false);
  const toggleLamp = () => { setIsPulling(true); setIsOn((v) => !v); window.setTimeout(() => setIsPulling(false), 300); };
  const [providers, setProviders] = useState({ google: false, github: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [touched, setTouched] = useState(false);
  const [needCode, setNeedCode] = useState(false);
  const [verifying, setVerifying] = useState<string | null>(null); // the address a code was sent to
  const [vcode, setVcode] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [info, setInfo] = useState("");
  const [code, setCode] = useState("");
  const [known, setKnown] = useState<KnownAccount[]>(() => readAccounts());
  const pwRef = useRef<HTMLInputElement>(null);
  const [f, setF] = useState({ username: "", password: "", confirm: "", displayName: "", email: "" });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((p) => ({ ...p, [k]: e.target.value }));

  useEffect(() => { if (user && !done) setLocation("/"); }, [user, done, setLocation]);
  useEffect(() => { if (cooldown <= 0) return; const t = setTimeout(() => setCooldown((c) => c - 1), 1000); return () => clearTimeout(t); }, [cooldown]);
  useEffect(() => {
    api<{ google: boolean; github: boolean }>("GET", "/api/auth/providers").then((r) => setProviders({ google: !!r.google, github: !!r.github })).catch(() => {});
    const err = new URLSearchParams(window.location.search).get("oauth_error");
    if (err) {
      const m: Record<string, string> = {
        email_not_verified: "بريد الحساب غير مؤكد لدى المزود",
        admin_use_password: "حساب الإدارة يدخل بكلمة المرور فقط",
        cancelled: "تم إلغاء تسجيل الدخول",
      };
      setError(m[err] || "تعذر تسجيل الدخول عبر المزود، حاول مرة أخرى");
    }
  }, []);

  const switchTo = (m: "login" | "register") => { setMode(m); setError(""); setTouched(false); window.history.replaceState(null, "", m === "login" ? "/login" : "/register"); };

  const errs = {
    username: f.username && !USERNAME_RE.test(f.username) ? "3 إلى 32 حرفاً: حروف أو أرقام أو _ . -" : "",
    email: f.email && !EMAIL_RE.test(f.email) ? "صيغة البريد غير صحيحة" : "",
    password: f.password && f.password.length < 8 ? "8 أحرف على الأقل" : "",
    confirm: f.confirm && f.confirm !== f.password ? "كلمتا المرور غير متطابقتين" : "",
  };
  const sc = strength(f.password);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOn) return;
    setTouched(true); setError("");
    if (mode === "login") {
      if (!f.username.trim() || !f.password) return setError("أدخل البريد الإلكتروني وكلمة المرور");
      setBusy(true);
      const ok = await login(f.username.trim(), f.password, needCode ? code.trim() : undefined);
      setBusy(false);
      if (ok) {
        rememberAccount(f.username.trim());
        // lets the browser offer to save the password (Chrome/Edge); silently skipped elsewhere
        try { const PC = (window as any).PasswordCredential; if (PC) await (navigator as any).credentials.store(new PC({ id: f.username.trim(), password: f.password, name: f.username.trim() })); } catch { /* ignore */ }
        setLocation("/");
      } else {
        if (getAuthErrorCode() === "email_not_verified") {
          const pv = getPendingVerify();
          const addr = pv.includes("@") ? pv : f.username.trim().includes("@") ? f.username.trim().toLowerCase() : "";
          if (addr) { setVerifying(addr); setVcode(""); setCooldown(60); setInfo("أرسلنا رمزاً جديداً إلى بريدك."); return; }
        }
        if (["code_required", "invalid_code"].includes(getAuthErrorCode())) setNeedCode(true);
        setError(getAuthError() || "البريد الإلكتروني أو كلمة المرور غير صحيحة");
      }
      return;
    }
    if (!f.displayName.trim()) return setError("أدخل الاسم الظاهر");
    if (!USERNAME_RE.test(f.username)) return setError(errs.username || "أدخل اسم مستخدم صحيحاً");
    if (!f.email.trim()) return setError("البريد الإلكتروني مطلوب");
    if (!EMAIL_RE.test(f.email.trim())) return setError("صيغة البريد غير صحيحة");
    if (f.password.length < 8) return setError("كلمة المرور 8 أحرف على الأقل");
    if (f.password !== f.confirm) return setError("كلمتا المرور غير متطابقتين");
    setBusy(true);
    setDone(false);
    const ok = await register(f.username.trim(), f.password, f.displayName.trim(), f.email.trim());
    setBusy(false);
    const pv = getPendingVerify();
    if (!ok && pv) { setVerifying(pv); setVcode(""); setCooldown(60); setInfo(""); return; }
    if (!ok) return setError(getAuthError() || "تعذر إنشاء الحساب، حاول مرة أخرى");
    rememberAccount(f.username.trim());
    setDone(true);
    setTimeout(() => setLocation("/"), 900);
  };

  const submitCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifying || vcode.length !== 6) return setError("أدخل الرمز المكوّن من 6 أرقام");
    setBusy(true); setError("");
    const ok = await verifyEmail(verifying, vcode);
    setBusy(false);
    if (!ok) return setError(getAuthError() || "الرمز غير صحيح");
    rememberAccount(f.username.trim() || verifying);
    setDone(true);
    setTimeout(() => setLocation("/"), 700);
  };
  const resend = async () => {
    if (!verifying || cooldown > 0) return;
    setCooldown(60); setError("");
    try { const r = await api<{ wait?: boolean }>("POST", "/api/auth/resend-code", { email: verifying }); setInfo(r.wait ? "انتظر قليلاً قبل طلب رمز جديد." : "أرسلنا رمزاً جديداً إلى بريدك."); }
    catch { setError("تعذر إرسال الرمز الآن، حاول بعد قليل"); }
  };

  const providerBtn = "w-full min-h-[48px] rounded-xl border border-border bg-secondary/30 hover:bg-secondary/60 transition flex items-center justify-center gap-3 font-medium text-sm";
  const hasProviders = providers.google || providers.github;

  return (
    <div className="relative min-h-[calc(100dvh-4rem)] grid grid-cols-1 lg:grid-cols-[.9fr_1.1fr] items-center overflow-hidden bg-[#070d19] text-white">
      <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse at 18% 35%,rgba(14,116,190,.16),transparent 48%),radial-gradient(ellipse at 85% 70%,rgba(30,64,110,.14),transparent 48%)" }} />
      {/* Interactive SaTool lamp */}
      <aside className="force-dark relative z-10 flex flex-col items-center justify-center min-h-[420px] lg:min-h-screen px-5 py-8 lg:py-12 overflow-hidden">
        <div className="pointer-events-none absolute inset-0 transition-opacity duration-700" style={{ opacity: isOn ? 1 : 0.08, background: "radial-gradient(circle at 50% 38%, rgba(35,145,255,.22), transparent 62%)" }} />
        <div className="relative flex origin-top scale-[.72] flex-col items-center sm:scale-100">
          <div className="absolute -top-5 h-44 w-64 rounded-full blur-3xl transition-opacity duration-700" style={{ opacity: isOn ? .8 : 0, background: "radial-gradient(circle, rgba(56,189,248,.42), transparent 72%)" }} />
          <button type="button" onClick={toggleLamp} aria-label={isOn ? "إطفاء المصباح" : "تشغيل المصباح"} title="اضغط لتشغيل أو إطفاء المصباح" className="relative z-10 flex flex-col items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 rounded-2xl">
            <span className="h-2 w-24 rounded-t-full border-b border-sky-100/30 bg-slate-700" />
            <span className="relative block h-28 w-44 overflow-hidden transition-all duration-500" style={{ clipPath: "polygon(18% 0%,82% 0%,100% 100%,0% 100%)", background: isOn ? "linear-gradient(180deg,#dff5ff 0%,#72c8ff 54%,#1873bd 100%)" : "linear-gradient(180deg,#3b485b 0%,#1c293c 100%)", boxShadow: isOn ? "0 18px 50px rgba(56,189,248,.38), inset 0 -10px 22px rgba(7,45,91,.35)" : "0 12px 28px rgba(0,0,0,.45)" }}>
              <span className="absolute inset-0 opacity-30" style={{ backgroundImage: "repeating-linear-gradient(90deg,transparent,transparent 10px,rgba(7,35,65,.4) 11px,transparent 13px)" }} />
            </span>
            <span className="h-1.5 w-44 rounded-b bg-sky-200/70" />
          </button>
          <button type="button" onClick={toggleLamp} aria-label="اسحب لتبديل إضاءة المصباح" className="absolute right-12 top-[112px] z-20 flex flex-col items-center">
            <span className="h-20 w-0.5 transition-colors duration-500" style={{ background: isOn ? "#7dd3fc" : "#64748b", transform: isPulling ? "translateY(9px)" : "none", transition: "transform .18s ease, background .4s" }} />
            <span className="h-4 w-3 rounded-full border transition-all duration-500" style={{ background: isOn ? "#38bdf8" : "#475569", borderColor: isOn ? "#bae6fd" : "#64748b", boxShadow: isOn ? "0 0 14px rgba(56,189,248,.9)" : "none" }} />
          </button>
          <div className="relative -mt-1 flex h-36 w-44 justify-center">
            <span className="h-36 w-1.5 rounded-full" style={{ background: isOn ? "linear-gradient(#7dd3fc,#2563a6,#334155)" : "linear-gradient(#64748b,#1e293b)" }} />
            <span className="absolute top-8 h-28 w-1.5 origin-top -rotate-[14deg] rounded-full" style={{ background: isOn ? "linear-gradient(#7dd3fc,#334155)" : "#334155" }} />
            <span className="absolute top-8 h-28 w-1.5 origin-top rotate-[14deg] rounded-full" style={{ background: isOn ? "linear-gradient(#7dd3fc,#334155)" : "#334155" }} />
          </div>
        </div>
        <div className="relative mt-1 text-center">
          <div className="flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-[.28em] text-sky-200/90"><ShieldCheck className="h-4 w-4" /> SaTool Security</div>
          <h1 className="mt-4 text-2xl leading-[1.4] sm:text-3xl lg:text-4xl font-black tracking-tight text-white">تعلّم. طبّق. احمِ.</h1>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-7 text-slate-300">مساحتك العملية لتعلّم الأمن السيبراني وبناء مهاراتك خطوة بخطوة.</p>
          <button type="button" onClick={toggleLamp} className="mt-4 rounded-full border border-sky-300/40 bg-sky-300/10 px-4 py-2 text-xs font-semibold text-sky-100 transition hover:bg-sky-300/20">
            {isOn ? "اضغط لإطفاء الإضاءة" : "اضغط لإضاءة المكان"}
          </button>
        </div>
      </aside>

      {/* form panel */}
      <main className="relative z-10 flex items-center justify-center px-4 py-8 sm:px-8 lg:py-12">
        <div className={`force-dark w-full max-w-md rounded-3xl border border-white/10 bg-[#101a2b]/85 p-6 shadow-[0_28px_90px_rgba(0,0,0,.55)] backdrop-blur-2xl transition-all duration-500 sm:p-9 ${isOn ? "brightness-100" : "brightness-75"}`}>
          <div className="lg:hidden flex items-center justify-center gap-3 mb-6">
            <span className="sat-logo" aria-hidden="true">S</span>
            <span className="text-2xl font-extrabold tracking-wide text-white">SaTool</span>
          </div>

          {!verifying && (
          <>
          <div role="tablist" className="grid grid-cols-2 p-1 rounded-xl border border-white/10 bg-black/20 mb-6">
            {(["login", "register"] as const).map((m) => (
              <button key={m} role="tab" aria-selected={mode === m} onClick={() => switchTo(m)}
                className={`min-h-[44px] rounded-lg text-sm font-bold transition ${mode === m ? "bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow" : "text-slate-400 hover:text-white"}`}>
                {m === "login" ? "تسجيل الدخول" : "إنشاء حساب"}
              </button>
            ))}
          </div>

          <div className="mb-5 flex items-start justify-between gap-3"><div><h2 className="text-2xl font-extrabold text-white">{mode === "login" ? "مرحباً بعودتك" : "أنشئ حسابك مجاناً"}</h2><p className="mt-1 text-sm text-slate-300">{mode === "login" ? "سجّل الدخول لمتابعة رحلتك في SaTool." : "أنشئ حسابك وابدأ رحلتك في الأمن السيبراني."}</p></div><span className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold ${isOn ? "border-sky-300/30 bg-sky-300/10 text-sky-200" : "border-white/10 bg-white/5 text-slate-400"}`}>{isOn ? "الإضاءة مفعّلة" : "الإضاءة مطفأة"}</span></div>
          

          {hasProviders && (
            <>
              <div className="space-y-2.5">
                {providers.github && (
                  <a href={`${API_BASE}/api/auth/oauth/github/start`} className={`${providerBtn} ${isOn ? "" : "pointer-events-none opacity-40"}`}>
                    <span className="w-8 h-8 rounded-full bg-white text-black flex items-center justify-center"><GithubIcon className="w-5 h-5" /></span>
                    المتابعة عبر GitHub
                  </a>
                )}
                {providers.google && (
                  <a href={`${API_BASE}/api/auth/oauth/google/start`} className={providerBtn}>
                    <span className="w-8 h-8 rounded-full bg-white flex items-center justify-center"><GoogleIcon className="w-5 h-5" /></span>
                    المتابعة عبر Google
                  </a>
                )}
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-400 my-5"><span className="flex-1 h-px bg-border" />أو بالبريد الإلكتروني<span className="flex-1 h-px bg-border" /></div>
            </>
          )}

          </>
          )}

          {verifying ? (
            <form onSubmit={submitCode} className="space-y-4" noValidate>
              <h2 className="text-2xl font-extrabold">أكّد بريدك الإلكتروني</h2>
              <p className="text-sm text-muted-foreground">أرسلنا رمزاً من 6 أرقام إلى <b dir="ltr" className="text-foreground">{verifying}</b>. الرمز صالح 15 دقيقة، وراجع مجلد الرسائل غير المرغوبة إن لم يصل.</p>
              {info && <div role="status" className="rounded-xl border border-primary/30 bg-primary/10 text-sm p-3">{info}</div>}
              {error && <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 text-sm p-3"><AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /><span>{error}</span></div>}
              {done && <div role="status" className="flex items-center gap-2 rounded-xl border border-green-500/30 bg-green-500/10 text-green-400 text-sm p-3"><CheckCircle className="w-4 h-4 shrink-0" /> تم تأكيد حسابك، جاري التوجيه...</div>}
              <Field icon={Lock} label="رمز التحقق" name="otp" value={vcode} onChange={(e) => setVcode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" dir="ltr" placeholder="000000" autoFocus  disabled={!isOn} />
              <button type="submit" disabled={busy || done || !isOn} className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-sky-400 to-blue-600 text-white font-bold flex items-center justify-center gap-2 disabled:opacity-50 hover:brightness-110 transition shadow-[0_12px_28px_rgba(37,99,235,.22)]">
                {busy ? <><Loader2 className="w-4 h-4 animate-spin" /> لحظة...</> : "تأكيد"}
              </button>
              <div className="flex items-center justify-between text-sm">
                <button type="button" onClick={resend} disabled={cooldown > 0} className="text-sky-300 hover:underline disabled:text-muted-foreground disabled:no-underline">{cooldown > 0 ? `إعادة الإرسال بعد ${cooldown} ثانية` : "إعادة إرسال الرمز"}</button>
                <button type="button" onClick={() => { setVerifying(null); setError(""); setInfo(""); }} className="text-muted-foreground hover:text-foreground">رجوع</button>
              </div>
            </form>
          ) : (
          <form onSubmit={submit} className="space-y-4" noValidate>
            {error && (
              <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 text-sm p-3">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /><span>{error}</span>
              </div>
            )}
            {done && (
              <div role="status" className="flex items-center gap-2 rounded-xl border border-green-500/30 bg-green-500/10 text-green-400 text-sm p-3">
                <CheckCircle className="w-4 h-4 shrink-0" /> تم إنشاء حسابك، جاري التوجيه...
              </div>
            )}

            {mode === "login" && known.length > 0 && (
              <div>
                <div className="text-sm font-medium mb-1.5">حسابات سابقة على هذا الجهاز</div>
                <div className="flex flex-wrap gap-2">
                  {known.map((a) => (
                    <span key={a.username} className="flex items-center rounded-full border border-border bg-secondary/30">
                      <button type="button" onClick={() => { setF((x) => ({ ...x, username: a.username, password: "" })); setTimeout(() => pwRef.current?.focus(), 0); }} className="flex items-center gap-2 ps-1 pe-3 py-1 text-sm">
                        <span className="grid h-6 w-6 place-items-center rounded-full bg-primary/20 text-xs font-bold">{a.username[0]?.toUpperCase()}</span>{a.username}
                      </button>
                      <button type="button" aria-label={`إزالة ${a.username}`} onClick={() => { forgetAccount(a.username); setKnown(readAccounts()); }} className="pe-2 text-muted-foreground hover:text-foreground">×</button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {mode === "register" && (
              <Field icon={User} label="الاسم الظاهر" value={f.displayName} onChange={set("displayName")} placeholder="كما تحب أن يظهر للآخرين" autoComplete="name" maxLength={60}  disabled={!isOn} />
            )}
            {mode === "login" ? (
              <Field icon={Mail} label="البريد الإلكتروني" name="username" value={f.username} onChange={set("username")} autoComplete="username" inputMode="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} dir="ltr" placeholder="name@example.com"
                hint="الحسابات القديمة بلا بريد تدخل باسم المستخدم"  disabled={!isOn} />
            ) : (
              <>
                <Field icon={Mail} label="البريد الإلكتروني" name="email" type="email" inputMode="email" value={f.email} onChange={set("email")} autoComplete="email" autoCapitalize="none" dir="ltr" placeholder="name@example.com" required
                  error={errs.email} hint="لتأكيد حسابك واستعادة كلمة المرور"  disabled={!isOn} />
                <Field icon={AtSign} label="اسم المستخدم" name="reg-username" value={f.username} onChange={set("username")} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} dir="ltr"
                  error={errs.username} hint="يظهر للآخرين، ولا يمكن تكراره"  disabled={!isOn} />
              </>
            )}
            <Field icon={Lock} label="كلمة المرور" name="password" inputRef={pwRef} type={showPw ? "text" : "password"} value={f.password} onChange={set("password")} dir="ltr"
              autoComplete={mode === "login" ? "current-password" : "new-password"} error={mode === "register" ? errs.password : ""}
              right={<button type="button" disabled={!isOn} onClick={() => setShowPw((v) => !v)} className="p-2 -m-2 text-muted-foreground hover:text-foreground disabled:opacity-40" aria-label={showPw ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}>{showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>} disabled={!isOn} />
            {mode === "login" && needCode && (
              <Field icon={Lock} label="رمز المصادقة الثنائية" name="otp" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" dir="ltr" placeholder="6 أرقام" hint="من تطبيق المصادقة مثل Google Authenticator"  disabled={!isOn} />
            )}
            {mode === "register" && f.password && (
              <div aria-live="polite">
                <div className="flex gap-1">{[0, 1, 2, 3].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i < sc ? STRENGTH[sc].c : "bg-secondary"}`} />)}</div>
                <p className="text-xs text-muted-foreground mt-1">قوة كلمة المرور: {STRENGTH[sc].t}</p>
              </div>
            )}
            {mode === "register" && (
              <Field icon={Lock} label="تأكيد كلمة المرور" type={showPw ? "text" : "password"} value={f.confirm} onChange={set("confirm")} dir="ltr" autoComplete="new-password" error={errs.confirm}  disabled={!isOn} />
            )}

            {mode === "login" && (
              <div className="text-end -mt-1"><Link href="/forgot-password" className="text-sm text-primary hover:underline">نسيت كلمة المرور؟</Link></div>
            )}

            <button type="submit" disabled={busy || done} className="w-full min-h-[48px] rounded-xl bg-primary text-white font-bold flex items-center justify-center gap-2 disabled:opacity-60 hover:brightness-110 transition">
              {busy ? <><Loader2 className="w-4 h-4 animate-spin" /> لحظة...</> : mode === "login" ? "دخول" : "إنشاء الحساب"}
            </button>
          </form>
          )}

          <p className="text-center text-sm text-slate-400 mt-5">
            {mode === "login" ? "ليس لديك حساب؟" : "لديك حساب بالفعل؟"}{" "}
            <button type="button" onClick={() => switchTo(mode === "login" ? "register" : "login")} className="text-sky-300 font-bold hover:underline">
              {mode === "login" ? "أنشئ حساباً" : "سجّل الدخول"}
            </button>
          </p>
          {mode === "register" && <p className="text-center text-xs text-slate-400 mt-3">بإنشاء الحساب فإنك توافق على <Link href="/terms" className="underline">الشروط</Link> و<Link href="/privacy" className="underline">الخصوصية</Link>.</p>}
        </div>
      </main>
    </div>
  );
}
