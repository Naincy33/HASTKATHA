"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, KeyRound, Leaf, ShieldCheck } from "lucide-react";
import { api } from "@/lib/api";

export default function ResetPasswordPage() {
  const [token, setToken] = useState("");
  const [checkingToken, setCheckingToken] = useState(true);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const resetToken = new URLSearchParams(window.location.search).get("token");
    setToken(resetToken || "");
    setCheckingToken(false);
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!token) {
      setError("This reset link is missing its security token. Request a new link.");
      return;
    }
    if (password.length < 8) {
      setError("Your new password must contain at least 8 characters.");
      return;
    }
    if (new TextEncoder().encode(password).length > 72) {
      setError("Please use a password of 72 bytes or fewer.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The two passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await api.resetPassword(token, password);
      setSuccess(true);
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "This reset link could not be used. Request a new one.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-story">
        <Link href="/" className="auth-brand"><span className="brand-mark">ह</span> HASTKATHA</Link>
        <div className="auth-story-copy">
          <span className="auth-eyebrow"><Leaf size={15} /> ACCOUNT SECURITY</span>
          <h1>A fresh start<br /><i>starts here.</i></h1>
          <p>Choose a strong password you haven’t used on HASTKATHA before. Your previous sessions will be signed out after the change.</p>
          <div className="auth-promise"><ShieldCheck size={19} /> Reset links expire after 30 minutes and work only once.</div>
        </div>
        <div className="auth-story-foot">DISCOVER · EMPOWER · PRESERVE</div>
      </div>

      <section className="auth-form-side">
        <div className="auth-mobile-brand"><Link href="/" className="auth-brand"><span className="brand-mark">ह</span> HASTKATHA</Link></div>
        <div className="auth-form-wrap auth-recovery-wrap">
          <Link href="/login" className="auth-recovery-back"><ArrowLeft size={15} /> Back to sign in</Link>
          <div className="auth-recovery-icon"><KeyRound size={22} /></div>
          <p className="auth-eyebrow">PASSWORD RECOVERY</p>
          <h2>Create a new password</h2>

          {checkingToken ? (
            <p className="auth-muted">Checking your reset link…</p>
          ) : success ? (
            <div className="auth-recovery-result" role="status">
              <CheckCircle2 size={25} />
              <strong>Your password has been updated.</strong>
              <p>You can now sign in using your new password. Other active HASTKATHA sessions have been invalidated for security.</p>
              <Link href="/login" className="auth-submit auth-recovery-signin">Sign in with new password <ArrowRight size={17} /></Link>
            </div>
          ) : !token ? (
            <div className="auth-recovery-result" role="alert">
              <KeyRound size={25} />
              <strong>This reset link is incomplete.</strong>
              <p>Open the full link from your email, or request a fresh password reset link.</p>
              <Link href="/forgot-password" className="auth-submit auth-recovery-signin">Request a new link <ArrowRight size={17} /></Link>
            </div>
          ) : (
            <>
              <p className="auth-muted">Choose a new password with at least 8 characters.</p>
              <form className="auth-form" onSubmit={handleSubmit}>
                <label>New password
                  <span className="auth-password">
                    <input type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" autoComplete="new-password" required minLength={8} disabled={loading} />
                    <button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)} disabled={loading}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
                  </span>
                </label>
                <label>Confirm new password
                  <span className="auth-password">
                    <input type={showConfirm ? "text" : "password"} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Enter the new password again" autoComplete="new-password" required disabled={loading} />
                    <button type="button" aria-label={showConfirm ? "Hide confirmation" : "Show confirmation"} onClick={() => setShowConfirm(!showConfirm)} disabled={loading}>{showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}</button>
                  </span>
                </label>
                {error && <div className="auth-error" role="alert">{error}</div>}
                <button className="auth-submit" type="submit" disabled={loading}>
                  {loading ? "Updating password…" : "Save new password"}
                  <ArrowRight size={17} />
                </button>
                <p className="auth-recovery-small">Use a password you do not use on other websites.</p>
              </form>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
