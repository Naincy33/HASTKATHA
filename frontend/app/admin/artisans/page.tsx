"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, BadgeCheck, Check, Clock3, ExternalLink, ShieldCheck, X } from "lucide-react";
import { api, ArtisanApplication } from "@/lib/api";

type Tab = "pending" | "verified" | "rejected";

export default function AdminArtisanApplicationsPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("pending");
  const [applications, setApplications] = useState<ArtisanApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reasons, setReasons] = useState<Record<number, string>>({});

  async function load(status: Tab = tab) {
    setLoading(true);
    setError("");
    try {
      const user = await api.getMe();
      if (user.role !== "admin") {
        setError("Admin access is required to review applications.");
        setApplications([]);
        return;
      }
      setApplications(await api.getArtisanApplications(status));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load artisan applications.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!localStorage.getItem("hastkatha_token")) {
      router.replace("/login?next=/admin/artisans");
      return;
    }
    void load("pending");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function changeTab(next: Tab) {
    setTab(next);
    await load(next);
  }

  async function review(application: ArtisanApplication, decision: "verified" | "rejected") {
    if (decision === "rejected" && !(reasons[application.id] || "").trim()) {
      setError("Please provide a clear reason before rejecting an application.");
      return;
    }
    setWorkingId(application.id);
    setError("");
    setNotice("");
    try {
      await api.reviewArtisanApplication(application.id, decision, reasons[application.id]);
      setNotice(decision === "verified"
        ? application.business_name + " is now a verified seller."
        : application.business_name + "'s application was rejected with feedback.");
      await load(tab);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The application could not be reviewed.");
    } finally {
      setWorkingId(null);
    }
  }

  return (
    <main className="min-h-[80vh] bg-[#f7f3e9] px-5 py-10 text-[#202720] md:py-16">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-[#687064]"><ArrowLeft size={16} /> Back home</Link>
        <div className="mt-9 flex flex-wrap items-end justify-between gap-5">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 text-xs font-extrabold tracking-[.2em] text-[#a9523c]"><ShieldCheck size={15} /> HASTKATHA ADMIN</div>
            <h1 className="font-serif text-5xl md:text-6xl">Seller <i className="text-[#b45c43]">verification.</i></h1>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-[#70786f]">Review each artisan application before granting seller access. Approved sellers can publish products and receive customer orders.</p>
          </div>
          <button onClick={() => void load(tab)} className="rounded-full border border-[#ddd6c9] bg-[#fffdf8] px-5 py-3 text-sm font-bold">Refresh applications</button>
        </div>

        <div className="mt-8 flex flex-wrap gap-2">
          {(["pending", "verified", "rejected"] as Tab[]).map(value => (
            <button key={value} onClick={() => void changeTab(value)} className={"rounded-full px-5 py-2.5 text-sm font-bold capitalize " + (tab === value ? "bg-[#202720] text-white" : "border border-[#ddd6c9] bg-[#fffdf8] text-[#687064]")}>{value}</button>
          ))}
        </div>

        {notice && <div role="status" className="mt-5 rounded-xl bg-[#e8f0e4] p-4 text-sm font-semibold text-[#42613e]">{notice}</div>}
        {error && <div role="alert" className="mt-5 rounded-xl bg-[#fff0ed] p-4 text-sm text-[#a33d2c]">{error}</div>}
        {loading ? <div className="py-20 text-center text-[#778074]">Loading applications…</div> : applications.length === 0 ? (
          <div className="mt-7 rounded-[26px] border border-[#e4dccd] bg-[#fffdf8] p-12 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e8eee2] text-[#53694d]"><Clock3 size={26} /></span>
            <h2 className="mt-5 font-serif text-3xl">No {tab} applications.</h2>
            <p className="mt-2 text-sm text-[#7b8278]">New artisan applications will appear here.</p>
          </div>
        ) : (
          <div className="mt-7 grid gap-5">
            {applications.map(application => (
              <article key={application.id} className="rounded-[26px] border border-[#e4dccd] bg-[#fffdf8] p-6 shadow-sm md:p-8">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-extrabold tracking-[.18em] text-[#a9523c]">APPLICATION #{application.id}</p>
                    <h2 className="mt-2 font-serif text-3xl">{application.business_name}</h2>
                    <p className="mt-1 text-sm text-[#7a8277]">{application.applicant_name} · {application.applicant_email}</p>
                  </div>
                  <span className="rounded-full bg-[#f4eddf] px-4 py-2 text-xs font-bold capitalize text-[#92633e]">{application.verification_status}</span>
                </div>
                <div className="mt-6 grid gap-4 text-sm md:grid-cols-3">
                  <div><span className="block text-xs text-[#92978d]">Craft specialization</span><strong>{application.craft_specialization || "—"}</strong></div>
                  <div><span className="block text-xs text-[#92978d]">Location</span><strong>{application.district}, {application.state}</strong></div>
                  <div><span className="block text-xs text-[#92978d]">Contact phone</span><strong>{application.phone || "—"}</strong></div>
                </div>
                <p className="mt-5 whitespace-pre-wrap text-sm leading-7 text-[#687064]">{application.bio}</p>
                {application.portfolio_url && <a className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[#a9523c]" href={application.portfolio_url} target="_blank" rel="noreferrer">Open portfolio <ExternalLink size={14} /></a>}
                {application.rejection_reason && <div className="mt-4 rounded-xl bg-[#fbede5] p-4 text-sm text-[#87523d]"><strong>Previous feedback:</strong> {application.rejection_reason}</div>}
                {tab === "pending" && (
                  <div className="mt-7 border-t border-[#eee7dc] pt-6">
                    <label className="block text-xs font-bold text-[#687064]">Feedback (required if rejecting)</label>
                    <textarea rows={2} value={reasons[application.id] || ""} onChange={e => setReasons(current => ({ ...current, [application.id]: e.target.value }))} className="mt-2 w-full rounded-xl border border-[#ded8cc] bg-white px-4 py-3 text-sm outline-none focus:border-[#8c9c7c]" placeholder="Explain what needs clarification or correction…" />
                    <div className="mt-4 flex flex-wrap gap-3">
                      <button disabled={workingId === application.id} onClick={() => void review(application, "verified")} className="inline-flex items-center gap-2 rounded-full bg-[#26372a] px-5 py-3 text-sm font-bold text-white disabled:opacity-50"><Check size={16} /> Approve and enable seller</button>
                      <button disabled={workingId === application.id} onClick={() => void review(application, "rejected")} className="inline-flex items-center gap-2 rounded-full border border-[#ead2c7] bg-[#fff7f3] px-5 py-3 text-sm font-bold text-[#a34e38] disabled:opacity-50"><X size={16} /> Reject with feedback</button>
                    </div>
                  </div>
                )}
                {tab === "verified" && <div className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#52734b]"><BadgeCheck size={17} /> Seller access enabled</div>}
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
