"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";

import { ArrowLeft, ArrowRight } from "@/components/icons";
import { BrandName } from "@/components/brand-name";
import { PiixButton } from "@/components/piixpal";
import { TapedExamPaper } from "@/components/taped-exam-paper";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { apiFetch } from "@/lib/api-client";
import { useBranches } from "@/lib/use-branches";
import { minecraftBold } from "@/lib/fonts";
import type { Me } from "@/types/api";

type Step = "account" | "branch" | "admin";
type SessionExchangeResponse = { ok: true; needs_branch: boolean };
const promoHeadline = "Will the question you skipped show up?";

const controlClass =
  "w-full border-2 border-ink bg-white px-[13px] py-3 outline-none focus:ring-3 focus:ring-violet/30";
const actionClass =
  "inline-flex min-h-12 items-center justify-center gap-2.5 border-2 border-ink bg-acid px-[18px] py-[13px] font-extrabold text-ink shadow-[4px_4px_0_#111] transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50";

export default function LoginPage() {
  const { branches, loaded: branchesLoaded } = useBranches();
  const router = useRouter();
  const oauthHandled = useRef(false);
  const [step, setStep] = useState<Step>("account");
  const [branch, setBranch] = useState("");
  const [pendingAccessToken, setPendingAccessToken] = useState<string | null>(null);
  const [adminCode, setAdminCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [typedHeadline, setTypedHeadline] = useState("");

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let character = 0;
    let typing: number | undefined;
    const startTyping = window.setTimeout(() => {
      if (reducedMotion.matches) {
        setTypedHeadline(promoHeadline);
        return;
      }
      typing = window.setInterval(() => {
        character += 1;
        setTypedHeadline(promoHeadline.slice(0, character));
        if (character >= promoHeadline.length && typing !== undefined) window.clearInterval(typing);
      }, 58);
    }, 0);

    return () => {
      window.clearTimeout(startTyping);
      if (typing !== undefined) window.clearInterval(typing);
    };
  }, []);

  useEffect(() => {
    let active = true;

    void apiFetch<Me>("/api/me")
      .then(() => {
        if (active) router.replace("/rooms");
      })
      .catch(() => {
        // No valid app session; remain on the login page.
      });

    return () => {
      active = false;
    };
  }, [router]);

  const finishAuthentication = useCallback(async (accessToken: string, selectedBranch?: string) => {
    const result = await apiFetch<SessionExchangeResponse>("/api/auth/supabase-session", {
      method: "POST",
      body: JSON.stringify({ access_token: accessToken, ...(selectedBranch ? { branch: selectedBranch } : {}) }),
    });

    if (result.needs_branch) {
      setPendingAccessToken(accessToken);
      setStep("branch");
      return;
    }

    await getSupabaseBrowserClient()?.auth.signOut({ scope: "local" });
    setPendingAccessToken(null);
    const user = await apiFetch<Me>("/api/me");
    if (user.role === "admin" && !user.admin_verified) setStep("admin");
    else router.replace("/rooms");
  }, [router]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.slice(1));
    const authError = params.get("error_description") || hashParams.get("error_description");
    const isAuthCallback = params.has("code") || params.has("auth") || hashParams.has("access_token");

    if (authError) {
      const errorTimer = window.setTimeout(() => setError(authError.replaceAll("+", " ")), 0);
      window.history.replaceState(null, "", "/login");
      return () => window.clearTimeout(errorTimer);
    }
    if (!isAuthCallback || oauthHandled.current) return;

    oauthHandled.current = true;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      const errorTimer = window.setTimeout(
        () => setError("Add your Supabase URL and publishable key to frontend/.env.local first."),
        0,
      );
      return () => window.clearTimeout(errorTimer);
    }

    void (async () => {
      setBusy(true);
      setError(null);
      try {
        const { data, error: sessionError } = await supabase.auth.getSession();
        window.history.replaceState(null, "", "/login");
        if (sessionError) throw sessionError;
        if (!data.session) {
          setNotice("Your sign-in session expired. Continue with Google to sign in again.");
          return;
        }
        await finishAuthentication(data.session.access_token);
      } catch (authError) {
        setError(authError instanceof Error ? authError.message : "Could not finish sign-in");
      } finally {
        setBusy(false);
      }
    })();
  }, [finishAuthentication]);

  async function signInWithGoogle() {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) throw new Error("Add your Supabase URL and publishable key to frontend/.env.local first.");
      const { error: authError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/login` },
      });
      if (authError) throw authError;
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : "Could not start Google sign-in");
      setBusy(false);
    }
  }

  async function finishBranchSelection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pendingAccessToken) {
      setError("Your sign-in expired. Please sign in again.");
      setStep("account");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await finishAuthentication(pendingAccessToken, branch);
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : "Could not finish account setup");
    } finally {
      setBusy(false);
    }
  }

  async function verifyAdmin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await apiFetch("/api/auth/admin-totp", {
        method: "POST",
        body: JSON.stringify({ code: adminCode }),
      });
      router.replace("/rooms");
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : "Could not verify admin access");
    } finally {
      setBusy(false);
    }
  }

  async function goBack() {
    setError(null);
    setNotice(null);
    if (step === "account") {
      router.replace("/");
      return;
    }
    if (step === "branch") {
      await getSupabaseBrowserClient()?.auth.signOut({ scope: "local" });
      setPendingAccessToken(null);
      setBranch("");
    }
    setStep("account");
  }

  const heading = step === "branch"
    ? "Choose your branch."
    : step === "admin"
      ? "One more check."
      : "Welcome to PaperCall.";
  const copy = step === "branch"
    ? "Choose a branch to finish setting up your account."
    : step === "admin"
      ? "Enter your admin second factor to continue."
      : "Continue with Google to create or access your account.";

  return (
    <main className="grid min-h-screen grid-cols-[minmax(440px,.9fr)_1.1fr] bg-paper max-[900px]:grid-cols-1">
        <section className="relative isolate flex min-h-screen flex-col overflow-hidden border-r-2 border-ink px-[clamp(28px,5vw,80px)] py-7 max-[900px]:border-r-0">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 opacity-20 [background-image:radial-gradient(#111_1px,transparent_1px)] [background-size:26px_26px]"
          />
          <Link
            className="relative z-10 inline-flex items-center gap-2.5 text-[1.08rem] font-black no-underline"
            href="/"
          >
            <Image className="size-9 border-2 border-ink bg-white shadow-[2px_2px_0_#111]" src="/images/papercall-logo.png" alt="" width={36} height={36} priority />
            <BrandName />
          </Link>

          <div className="relative z-10 my-auto mx-auto w-full max-w-[576px] py-12">
            <TapedExamPaper>
            <button className="mb-12 flex items-center gap-2 border-0 bg-transparent p-0 font-bold text-ink-soft" onClick={goBack}>
              <ArrowLeft /> Back
            </button>
            <h1 className="mb-3 text-[clamp(2.5rem,5vw,4.2rem)] font-black leading-[.9] tracking-tight">{heading}</h1>
            <p className="max-w-[43ch] leading-7 text-ink-soft">{copy}</p>

            {step === "account" && (
              <PiixButton size="lg" className="mt-8 w-full text-xl font-black" type="button" onClick={signInWithGoogle} disabled={busy}>
                {busy ? "Opening Google…" : "Continue with Google"}
              </PiixButton>
            )}

            {step === "branch" && (
              <form className="mt-9 grid gap-[18px]" onSubmit={finishBranchSelection}>
                <label className="grid gap-2 text-sm font-bold">
                  Your branch
                  <select
                    className={controlClass}
                    value={branch}
                    onChange={(event) => setBranch(event.target.value)}
                    disabled={!branchesLoaded || branches.length === 0}
                    required
                  >
                    <option value="">Choose branch</option>
                    {branches.map((item) => <option value={item} key={item}>{item}</option>)}
                  </select>
                </label>
                {!branchesLoaded && <p className="m-0 text-sm text-ink-soft">Loading branches…</p>}
                {branchesLoaded && branches.length === 0 && (
                  <p className="m-0 text-sm text-danger">No branches are available. Ask an admin to add one.</p>
                )}
                <button className={actionClass} disabled={busy || !branchesLoaded || branches.length === 0}>
                  {busy ? "Creating account…" : <>Finish sign up <ArrowRight /></>}
                </button>
              </form>
            )}

            {step === "admin" && (
              <form className="mt-9 grid gap-[18px]" onSubmit={verifyAdmin}>
                <label className="grid gap-2 text-sm font-bold">
                  Admin access code
                  <input className={controlClass} inputMode="numeric" autoComplete="one-time-code" maxLength={64} value={adminCode} onChange={(event) => setAdminCode(event.target.value)} required />
                </label>
                <PiixButton className="text-lg font-black" size="lg" disabled={busy} type="submit">
                  {busy ? "Checking…" : <>Open admin room <ArrowRight /></>}
                </PiixButton>
              </form>
            )}

            {notice && <p className="mt-5 border-2 border-ink bg-acid/40 p-3 font-bold text-ink" role="status">{notice}</p>}
            {error && <p className="mt-5 border-2 border-ink bg-[#ffe4df] p-3 font-bold text-[#8f302d]" role="alert">{error}</p>}
            <p className="mt-8 font-mono text-xs text-ink-soft">Virtual points only. No cash value, no real-money wagering.</p>
            </TapedExamPaper>
          </div>
        </section>

        <aside
          className="relative flex flex-col justify-between overflow-hidden bg-[#111111] p-[clamp(38px,6vw,90px)] text-ink max-[900px]:hidden"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
            suppressHydrationWarning
            dangerouslySetInnerHTML={{
              __html: '<piix-ascii scene="storm" height="100%" haze="1" palette="candy"></piix-ascii>',
            }}
          />
          <div className="relative z-10">
            <span className="font-mono text-xs font-extrabold uppercase tracking-widest">Tonight&apos;s call</span>
            <h2 aria-label={promoHeadline} className={`${minecraftBold.className} mt-3 max-w-[12ch] text-[clamp(2.25rem,4.4vw,4.8rem)] font-black leading-[.98] tracking-tight text-white`}>
              <span aria-hidden="true">{typedHeadline}</span>
              {typedHeadline.length < promoHeadline.length && <span aria-hidden="true" className="ml-1 inline-block h-[0.78em] border-r-[0.12em] border-ink align-[-0.05em] motion-safe:animate-pulse" />}
            </h2>
          </div>
          <div className="pointer-events-none absolute left-[50%] top-[53%] z-10 w-[min(90%,480px)] rotate-1 border-2 border-ink bg-surface p-[30px] text-ink shadow-[7px_7px_0_#111]">
            <span className="text-xs font-extrabold uppercase text-ink-soft">COA · Midsem</span>
            <strong className="my-8 block text-[2.2rem] font-black leading-tight">Booth&apos;s algorithm</strong>
            <div className="flex justify-between border-t-2 border-ink pt-[18px]">
              <b className="border-2 border-ink bg-gradient-to-r from-[#3685ff] to-[#54f0b3] px-4 py-2">HIT</b>
              <i className="not-italic font-black">65 pts</i>
            </div>
          </div>
          <div className="pointer-events-none absolute left-[12%] top-[68%] z-10 w-[min(76%,360px)] -rotate-2 border-2 border-ink bg-surface p-6 text-ink shadow-[7px_7px_0_#111]">
            <span className="text-[10px] font-extrabold uppercase tracking-wide text-ink-soft">DAM · Midsem</span>
            <strong className="my-6 block text-[1.8rem] font-black leading-tight">Will walking-man show up?</strong>
            <div className="flex justify-between border-t-2 border-ink pt-4">
              <b className="border-2 border-ink bg-gradient-to-r from-[#ff9b32] to-[#ef45b5] px-4 py-2">MISS</b>
              <i className="not-italic font-black">40 pts</i>
            </div>
          </div>
          <p className="relative z-10 self-end text-right font-mono text-sm font-bold leading-7 text-ink-soft">Commit to the call.<br />Let the paper decide.</p>
        </aside>
    </main>
  );
}
