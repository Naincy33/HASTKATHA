"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Clock3,
  Leaf,
  ShieldCheck,
  Store,
} from "lucide-react";
import { api, type ArtisanProfile } from "@/lib/api";

function isAuthenticationError(error: unknown) {
  const message = error instanceof Error ? error.message.toLowerCase() : "";
  return message.includes("invalid or expired")
    || message.includes("unauthorized")
    || message.includes("401");
}

export default function ArtisanApplyPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<ArtisanProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [bio, setBio] = useState("");
  const [phone, setPhone] = useState("");
  const [state, setState] = useState("");
  const [district, setDistrict] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!localStorage.getItem("hastkatha_token")) {
        router.replace("/login?next=/artisan/apply");
        return;
      }

      try {
        const user = await api.getMe();
        if (cancelled) return;

        if (user.role === "admin") {
          router.replace("/admin/artisans");
          return;
        }
        if (user.role === "artisan") {
          router.replace("/seller");
          return;
        }

        try {
          const current = await api.getMyArtisanProfile();
          if (cancelled) return;

          setProfile(current);
          setBusinessName(current.business_name || "");
          setSpecialization(current.craft_specialization || "");
          setBio(current.bio || "");
          setPhone(current.phone || "");
          setState(current.state || "");
          setDistrict(current.district || "");
          setPortfolioUrl(current.portfolio_url || "");
        } catch (profileError) {
          // A 404 means this is a first-time applicant. Any other error is real.
          const message = profileError instanceof Error ? profileError.message.toLowerCase() : "";
          if (!message.includes("not found") && !message.includes("404")) {
            throw profileError;
          }
        }
      } catch (loadError) {
        if (cancelled) return;

        if (isAuthenticationError(loadError)) {
          api.logout();
          window.dispatchEvent(new CustomEvent("hastkatha:auth-updated"));
          router.replace("/login?next=/artisan/apply");
          return;
        }

        setError(loadError instanceof Error ? loadError.message : "Unable to load your account.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (phone.replace(/\D/g, "").length < 10) {
      setError("Please enter a valid contact number with at least 10 digits.");
      return;
    }
    if (bio.trim().length < 20) {
      setError("Please tell us a little more about your craft (at least 20 characters).");
      return;
    }

    setSubmitting(true);
    try {
      const result = await api.applyAsArtisan({
        business_name: businessName.trim(),
        craft_specialization: specialization.trim(),
        bio: bio.trim(),
        phone: phone.trim(),
        state: state.trim(),
        district: district.trim(),
        portfolio_url: portfolioUrl.trim() || undefined,
      });

      setProfile(result);
      setSuccess("Your artisan application has been submitted for review.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (submitError) {
      if (isAuthenticationError(submitError)) {
        api.logout();
        window.dispatchEvent(new CustomEvent("hastkatha:auth-updated"));
        router.replace("/login?next=/artisan/apply");
        return;
      }
      setError(submitError instanceof Error ? submitError.message : "Could not submit your application.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="artisan-apply artisan-apply--loading">
        <div className="artisan-apply__loader" role="status">
          <span className="artisan-apply__loader-mark">ह</span>
          <p>Preparing your artisan application…</p>
        </div>
      </main>
    );
  }

  if (profile?.verification_status === "pending" || success) {
    return (
      <main className="artisan-apply">
        <div className="artisan-apply__container">
          <Link href="/" className="artisan-apply__back"><ArrowLeft size={16} /> Back home</Link>
          <section className="artisan-apply__state-card">
            <div className="artisan-apply__state-icon"><Clock3 size={27} /></div>
            <p className="artisan-apply__eyebrow">ARTISAN APPLICATION</p>
            <h1>Your story is <i>under review.</i></h1>
            <p className="artisan-apply__state-copy">
              {success || "Thank you for applying to sell with HASTKATHA. Our team will review your business and craft details before enabling your seller dashboard."}
            </p>
            <div className="artisan-apply__summary">
              <strong>{profile?.business_name || businessName}</strong>
              <span>{profile?.craft_specialization || specialization} · {profile?.district || district}, {profile?.state || state}</span>
              <em><BadgeCheck size={15} /> Pending verification</em>
            </div>
            <Link href="/" className="artisan-apply__secondary-link">Continue exploring <ArrowRight size={16} /></Link>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="artisan-apply">
      <div className="artisan-apply__container">
        <div className="artisan-apply__topline">
          <Link href="/" className="artisan-apply__back"><ArrowLeft size={16} /> Back home</Link>
          <span className="artisan-apply__top-note"><ShieldCheck size={15} /> VERIFIED SELLERS, HUMAN REVIEW</span>
        </div>

        <section className="artisan-apply__hero">
          <div className="artisan-apply__hero-copy">
            <p className="artisan-apply__eyebrow"><Leaf size={15} /> JOIN THE HASTKATHA COMMUNITY</p>
            <h1>Your craft deserves<br /><i>a wider audience.</i></h1>
            <p className="artisan-apply__intro">
              Tell us about your craft and your business. We’ll help bring your handmade work to people who value the story behind it.
            </p>
          </div>
          <aside className="artisan-apply__promise">
            <span className="artisan-apply__promise-icon"><Store size={22} /></span>
            <p className="artisan-apply__promise-kicker">A SIMPLE, FAIR PROCESS</p>
            <h2>Your craft stays yours. We make the digital part easier.</h2>
            <p>Applications are reviewed by the HASTKATHA team before seller tools are enabled.</p>
            <div className="artisan-apply__promise-foot"><BadgeCheck size={16} /> No Aadhaar or PAN upload required</div>
          </aside>
        </section>

        {profile?.verification_status === "rejected" && (
          <div className="artisan-apply__notice artisan-apply__notice--warning" role="status">
            <strong>Your previous application needs an update.</strong>
            <p>{profile.rejection_reason || "Please review your details and submit an updated application."}</p>
          </div>
        )}
        {error && (
          <div className="artisan-apply__notice artisan-apply__notice--error" role="alert">
            <strong>We couldn’t submit your application.</strong>
            <p>{error}</p>
          </div>
        )}

        <form onSubmit={submit} className="artisan-apply__form">
          <div className="artisan-apply__form-heading">
            <span className="artisan-apply__form-icon"><Store size={21} /></span>
            <div>
              <p className="artisan-apply__form-step">YOUR FIRST STEP</p>
              <h2>Your artisan profile</h2>
              <p>Share a few details so we can get to know you and your work.</p>
            </div>
          </div>

          <div className="artisan-apply__fields">
            <label className="artisan-apply__field">
              <span>Business / artisan name <b>*</b></span>
              <input required minLength={2} maxLength={150} value={businessName} onChange={(event) => setBusinessName(event.target.value)} placeholder="e.g. Kutch Handloom Studio" autoComplete="organization" />
            </label>

            <label className="artisan-apply__field">
              <span>Craft specialization <b>*</b></span>
              <input required minLength={2} maxLength={150} value={specialization} onChange={(event) => setSpecialization(event.target.value)} placeholder="e.g. Ajrakh block printing" />
            </label>

            <label className="artisan-apply__field">
              <span>Contact phone <b>*</b></span>
              <input required type="tel" minLength={10} maxLength={20} value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+91 98765 43210" autoComplete="tel" inputMode="tel" />
            </label>

            <label className="artisan-apply__field">
              <span>State <b>*</b></span>
              <input required minLength={2} maxLength={100} value={state} onChange={(event) => setState(event.target.value)} placeholder="e.g. Gujarat" autoComplete="address-level1" />
            </label>

            <label className="artisan-apply__field">
              <span>District / city <b>*</b></span>
              <input required minLength={2} maxLength={100} value={district} onChange={(event) => setDistrict(event.target.value)} placeholder="e.g. Bhuj" autoComplete="address-level2" />
            </label>

            <label className="artisan-apply__field">
              <span>Portfolio / public work link <small>OPTIONAL</small></span>
              <input type="url" value={portfolioUrl} onChange={(event) => setPortfolioUrl(event.target.value)} placeholder="https://your-work.example" autoComplete="url" />
            </label>

            <label className="artisan-apply__field artisan-apply__field--wide">
              <span>Tell us about your craft <b>*</b></span>
              <textarea required minLength={20} maxLength={2000} rows={5} value={bio} onChange={(event) => setBio(event.target.value)} placeholder="How is it made? What materials and techniques do you use? How long has your family or community practised it?" />
              <small className="artisan-apply__field-hint">A few sentences about your process, materials and experience are enough.</small>
            </label>
          </div>

          <div className="artisan-apply__privacy-note">
            <ShieldCheck size={18} />
            <p><strong>Your information stays protected.</strong> An administrator reviews your details before seller access is enabled. You do not need to upload Aadhaar, PAN, bank PINs or one-time codes.</p>
          </div>

          <div className="artisan-apply__form-footer">
            <p>Fields marked <b>*</b> are required.</p>
            <button type="submit" disabled={submitting}>
              {submitting ? "Submitting application…" : profile?.verification_status === "rejected" ? "Resubmit application" : "Submit artisan application"}
              {submitting ? <span className="artisan-apply__button-spinner" /> : <ArrowRight size={17} />}
            </button>
          </div>
        </form>

        <p className="artisan-apply__bottom-note">DISCOVER <span>·</span> EMPOWER <span>·</span> PRESERVE</p>
      </div>
    </main>
  );
}
