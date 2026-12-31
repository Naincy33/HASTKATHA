"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, BadgeCheck, Check, Clock3, X } from "lucide-react";
import { api, type ArtisanApplication } from "@/lib/api";

export default function AdminArtisanApplicationsPage() {
  const router = useRouter();
  const [applications, setApplications] = useState<ArtisanApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState<number | null>(null);
  const [reasons, setReasons] = useState<Record<number, string>>({});
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      setApplications(await api.getArtisanApplications("pending"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load applications.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!localStorage.getItem("hastkatha_token")) {
      router.replace("/login?next=/admin/artisans");
      return;
    }
    api.getMe().then((user) => {
      if (user.role !== "admin") router.replace("/");
      else void load();
    }).catch(() => router.replace("/login?next=/admin/artisans"));
  }, [router]);

  async function review(id: number, decision: "verified" | "rejected") {
    if (decision === "rejected" && !(reasons[id] || "").trim()) {
      setError("Add a short reason before rejecting an application.");
      return;
    }
    setWorkingId(id);
    setError("");
    setMessage("");
    try {
      await api.reviewArtisanApplication(id, decision, decision === "rejected" ? reasons[id].trim() : undefined);
      setApplications((items) => items.filter((item) => item.id !== id));
      setMessage(decision === "verified" ? "Artisan verified. Seller access is now enabled." : "Application rejected with feedback.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not review this application.");
    } finally {
      setWorkingId(null);
    }
  }

  return (
    <main className="seller-page"><div className="container">
      <Link href="/" className="back-link"><ArrowLeft size={16} /> Back home</Link>
      <section className="new-product-header">
        <div className="section-kicker">HASTKATHA ADMIN</div>
        <h1>Artisan <i>verification.</i></h1>
        <p>Review the artisan's details before granting access to seller listings and orders.</p>
      </section>
      {error && <div role="alert" style={{ padding: 14, background: "#fff0ed", borderRadius: 12, color: "#a83b27", marginBottom: 16 }}>{error}</div>}
      {message && <div role="status" style={{ padding: 14, background: "#eef4e9", borderRadius: 12, color: "#31543c", marginBottom: 16 }}>{message}</div>}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <h2 style={{ fontSize: 24 }}>Pending applications ({applications.length})</h2>
        <button type="button" onClick={() => void load()} className="seller-primary-btn">Refresh</button>
      </div>
      {loading ? <div className="seller-empty">Loading applications…</div> : applications.length === 0 ? (
        <div className="seller-empty"><BadgeCheck size={34} /><h3>No pending applications</h3><p>New artisan applications will appear here.</p></div>
      ) : (
        <div style={{ display: "grid", gap: 18 }}>
          {applications.map((application) => (
            <article key={application.id} style={{ padding: 24, borderRadius: 20, background: "#f8f5ed", border: "1px solid #e2dccf" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
                <div><p className="section-kicker">APPLICATION #{application.id}</p><h3 style={{ fontSize: 22, fontWeight: 650 }}>{application.business_name}</h3><p>{application.applicant_name} · {application.applicant_email}</p></div>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13 }}><Clock3 size={15} /> {application.submitted_at ? new Date(application.submitted_at).toLocaleDateString("en-IN") : "Submitted"}</span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 12, marginTop: 18, fontSize: 14 }}>
                <p><strong>Craft:</strong> {application.craft_specialization}</p>
                <p><strong>Location:</strong> {application.district}, {application.state}</p>
                <p><strong>Phone:</strong> {application.phone}</p>
                {application.portfolio_url && <p><strong>Portfolio:</strong> <a href={application.portfolio_url} target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>Open link</a></p>}
              </div>
              {application.bio && <p style={{ marginTop: 14, lineHeight: 1.6 }}>{application.bio}</p>}
              <label style={{ display: "grid", gap: 7, marginTop: 18, fontSize: 13, fontWeight: 600 }}>Feedback (required when rejecting)
                <textarea value={reasons[application.id] || ""} onChange={(e) => setReasons((current) => ({ ...current, [application.id]: e.target.value }))} rows={2} maxLength={1000} placeholder="Explain what the applicant should correct…" style={{ width: "100%", border: "1px solid #d8d2c4", background: "#fff", borderRadius: 12, padding: 12 }} />
              </label>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 18 }}>
                <button type="button" disabled={workingId === application.id} onClick={() => void review(application.id, "verified")} className="seller-primary-btn"><Check size={16} /> Approve artisan</button>
                <button type="button" disabled={workingId === application.id} onClick={() => void review(application.id, "rejected")} style={{ display: "inline-flex", alignItems: "center", gap: 8, border: "1px solid #b64a37", color: "#a83b27", borderRadius: 999, padding: "10px 16px" }}><X size={16} /> Reject</button>
                {workingId === application.id && <span style={{ fontSize: 13, alignSelf: "center" }}>Saving review…</span>}
              </div>
            </article>
          ))}
        </div>
      )}
    </div></main>
  );
}
