"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, BadgeCheck, Clock3, FileText, ShieldCheck } from "lucide-react";
import { api, type ArtisanProfile } from "@/lib/api";

const inputStyle: CSSProperties = {
  width: "100%",
  border: "1px solid #d8d2c4",
  borderRadius: 12,
  background: "#fff",
  padding: "12px 14px",
  color: "#24231f",
};

export default function ArtisanApplicationPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<ArtisanProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [bio, setBio] = useState("");
  const [stateName, setStateName] = useState("");
  const [district, setDistrict] = useState("");
  const [phone, setPhone] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [portfolio, setPortfolio] = useState("");

  useEffect(() => {
    if (!localStorage.getItem("hastkatha_token")) {
      router.replace("/login?next=/seller/apply");
      return;
    }
    api.getMe().then(async (user) => {
      if (user.role === "admin") {
        router.replace("/admin/artisans");
        return;
      }
      if (user.role === "artisan") {
        router.replace("/seller");
        return;
      }
      try {
        const existing = await api.getMyArtisanProfile();
        setProfile(existing);
        setBusinessName(existing.business_name || "");
        setBio(existing.bio || "");
        setStateName(existing.state || "");
        setDistrict(existing.district || "");
        setPhone(existing.phone || "");
        setSpecialization(existing.craft_specialization || "");
        setPortfolio(existing.portfolio_url || "");
      } catch (err) {
        const message = err instanceof Error ? err.message : "";
        if (!message.toLowerCase().includes("not found")) setError(message || "Could not load your application.");
      }
    }).catch(() => router.replace("/login?next=/seller/apply")).finally(() => setLoading(false));
  }, [router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (phone.replace(/\D/g, "").length < 10) {
      setError("Enter a phone number with at least 10 digits.");
      return;
    }
    setSubmitting(true);
    try {
      const updated = await api.applyToSell({
        business_name: businessName.trim(),
        bio: bio.trim() || undefined,
        state: stateName.trim(),
        district: district.trim(),
        phone: phone.trim(),
        craft_specialization: specialization.trim(),
        portfolio_url: portfolio.trim() || undefined,
      });
      setProfile(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your seller application could not be submitted.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <main className="seller-page"><div className="container"><div className="seller-empty">Loading your seller application…</div></div></main>;

  if (profile?.verification_status === "pending") {
    return (
      <main className="seller-page"><div className="container">
        <Link href="/" className="back-link"><ArrowLeft size={16} /> Back home</Link>
        <section style={{ maxWidth: 760, margin: "50px auto", padding: 32, borderRadius: 24, background: "#f8f5ed", border: "1px solid #e2dccf" }}>
          <Clock3 size={34} />
          <p className="section-kicker" style={{ marginTop: 18 }}>SELLER APPLICATION</p>
          <h1 style={{ fontSize: 34 }}>Your application is <i>under review.</i></h1>
          <p style={{ marginTop: 12, color: "#625f56" }}>Thanks for sharing your craft. The HASTKATHA admin team needs to verify your application before seller tools are unlocked.</p>
          <div style={{ marginTop: 22, padding: 18, background: "#fff", borderRadius: 14 }}>
            <strong>{profile.business_name}</strong>
            <p style={{ marginTop: 4, fontSize: 14 }}>{profile.craft_specialization} · {profile.district}, {profile.state}</p>
            <p style={{ marginTop: 10, fontSize: 13, color: "#766f64" }}>Submitted {profile.submitted_at ? new Date(profile.submitted_at).toLocaleDateString("en-IN") : "successfully"}</p>
          </div>
          <Link href="/" className="seller-primary-btn" style={{ display: "inline-flex", marginTop: 22 }}>Continue exploring <ArrowRight size={17} /></Link>
        </section>
      </div></main>
    );
  }

  return (
    <main className="seller-page"><div className="container">
      <Link href="/" className="back-link"><ArrowLeft size={16} /> Back home</Link>
      <section className="new-product-header">
        <div className="section-kicker">JOIN THE HASTKATHA ARTISAN COMMUNITY</div>
        <h1>Your hands make it.<br /><i>Let the world find it.</i></h1>
        <p>Tell us a little about your craft and where you work. An admin reviews every application before seller access is enabled.</p>
      </section>

      <form onSubmit={submit} style={{ maxWidth: 820, margin: "0 auto", padding: "clamp(20px,4vw,36px)", background: "#f8f5ed", border: "1px solid #e2dccf", borderRadius: 24 }}>
        <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 24 }}><ShieldCheck size={24} /><div><strong>Artisan verification</strong><p style={{ fontSize: 13, color: "#6d685f" }}>Fields marked * are required.</p></div></div>
        {error && <div role="alert" style={{ marginBottom: 18, background: "#fff0ed", color: "#a83b27", padding: 13, borderRadius: 12 }}>{error}</div>}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))", gap: 16 }}>
          <label style={{ display: "grid", gap: 7, fontWeight: 600 }}>Business / artisan name *
            <input style={inputStyle} value={businessName} onChange={(e) => setBusinessName(e.target.value)} required minLength={2} maxLength={150} />
          </label>
          <label style={{ display: "grid", gap: 7, fontWeight: 600 }}>Craft specialization *
            <input style={inputStyle} value={specialization} onChange={(e) => setSpecialization(e.target.value)} placeholder="e.g. Madhubani painting" required minLength={2} maxLength={150} />
          </label>
          <label style={{ display: "grid", gap: 7, fontWeight: 600 }}>State *
            <input style={inputStyle} value={stateName} onChange={(e) => setStateName(e.target.value)} required minLength={2} maxLength={100} />
          </label>
          <label style={{ display: "grid", gap: 7, fontWeight: 600 }}>District *
            <input style={inputStyle} value={district} onChange={(e) => setDistrict(e.target.value)} required minLength={2} maxLength={100} />
          </label>
          <label style={{ display: "grid", gap: 7, fontWeight: 600 }}>Phone number *
            <input style={inputStyle} value={phone} onChange={(e) => setPhone(e.target.value)} required minLength={10} maxLength={20} inputMode="tel" />
          </label>
          <label style={{ display: "grid", gap: 7, fontWeight: 600 }}>Portfolio link (optional)
            <input style={inputStyle} type="url" value={portfolio} onChange={(e) => setPortfolio(e.target.value)} placeholder="https://…" />
          </label>
        </div>
        <label style={{ display: "grid", gap: 7, marginTop: 16, fontWeight: 600 }}>Your story (optional)
          <textarea style={{ ...inputStyle, minHeight: 120 }} value={bio} onChange={(e) => setBio(e.target.value)} maxLength={2000} placeholder="Tell us about your craft, techniques and experience…" />
        </label>
        <div style={{ marginTop: 18, padding: 14, borderRadius: 12, background: "#fff", fontSize: 13, color: "#6d685f" }}><FileText size={16} style={{ display: "inline", verticalAlign: "middle", marginRight: 6 }} /> Your seller account will be activated only after admin verification. You cannot publish products while the application is pending.</div>
        <button type="submit" disabled={submitting} className="generate-listing-btn" style={{ width: "100%", marginTop: 22 }}>{submitting ? "Submitting application…" : profile?.verification_status === "rejected" ? "Update and resubmit application" : "Submit artisan application"} <ArrowRight size={17} /></button>
        {profile?.verification_status === "rejected" && <p style={{ marginTop: 12, color: "#a83b27", fontSize: 13 }}>Previous application was not approved: {profile.rejection_reason || "Please review your details and resubmit."}</p>}
      </form>
    </div></main>
  );
}
