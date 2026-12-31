"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, KeyRound, Leaf, Mail, ShieldCheck } from "lucide-react";
import { api } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [deliveryConfigured, setDeliveryConfigured] = useState<boolean | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      const result = await api.requestPasswordReset(email.trim());
      setDeliveryConfigured(result.email_delivery_configured);
      setMessage(result.message);
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "We could not process this request. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-story">
        <Link href="/" className="auth-brand"><span className="brand-mark">ह</span> HASTKATHA</Link>
        <div className="auth-story-copy">
          <span className="auth-eyebrow"><Leaf size={15} /> YOUR ACCOUNT, YOUR JOURNEY</span>
          <h1>Let’s get you<br /><i>back in.</i></h1>
          <p>We’ll help you regain access securely. A password reset link can only be used once and expires after 30 minutes.</p>
          <div className="auth-promise"><ShieldCheck size={19} /> Your password is changed only after you create a new one.</div>
        </div>
        <div className="auth-story-foot">DISCOVER · EMPOWER · PRESERVE</div>
      </div>

      <section className="auth-form-side">
        <div className="auth-mobile-brand"><Link href="/" className="auth-brand"><span className="brand-mark">ह</span> HASTKATHA</Link></div>
        <div className="auth-form-wrap auth-recovery-wrap">
          <Link href="/login" className="auth-recovery-back"><ArrowLeft size={15} /> Back to sign in</Link>
          <div className="auth-recovery-icon"><KeyRound size={22} /></div>
          <p className="auth-eyebrow">PASSWORD RECOVERY</p>
          <h2>Forgot your password?</h2>
          <p className="auth-muted">Enter the email address linked to your HASTKATHA account. We’ll send you a secure reset link.</p>

          {submitted ? (
            <div className="auth-recovery-result" role="status">
              {deliveryConfigured ? <CheckCircle2 size={25} /> : <Mail size={25} />}
              <strong>{deliveryConfigured ? "Check your inbox." : "Email recovery needs setup."}</strong>
              <p>{deliveryConfigured
                ? "If an account exists for " + email.trim() + ", password reset instructions have been sent. Check your spam folder too."
                : "The reset request page is ready, but HASTKATHA’s backend email provider has not been configured. The administrator must add Resend or SMTP credentials in Render before reset emails can be delivered."}</p>
              {!deliveryConfigured && <p className="auth-recovery-small">No password has been changed. You can still sign in with your current password.</p>}
              <button type="button" className="auth-recovery-text-button" onClick={() => { setSubmitted(false); setDeliveryConfigured(null); setMessage(""); }}>Try another email</button>
            </div>
          ) : (
            <form className="auth-form" onSubmit={handleSubmit}>
              <label>Email address
                <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" autoComplete="email" required disabled={loading} />
              </label>

              {error && <div className="auth-error" role="alert">{error}</div>}

              <button className="auth-submit" type="submit" disabled={loading}>
                {loading ? "Sending reset instructions…" : "Send reset link"}
                <ArrowRight size={17} />
              </button>
              <p className="auth-recovery-small">For your security, HASTKATHA never tells anyone whether an email address is registered.</p>
            </form>
          )}

          <p className="auth-switch">Remembered your password? <Link href="/login">Sign in</Link></p>
        </div>
      </section>
    </main>
  );
}
