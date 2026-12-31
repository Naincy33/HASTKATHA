"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Clock3, Leaf, Store } from "lucide-react";
import { api, ArtisanProfile } from "@/lib/api";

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
        if (user.role === "admin") { router.replace("/admin/artisans"); return; }
        if (user.role === "artisan") { router.replace("/seller"); return; }
        try {
          const current = await api.getMyArtisanProfile();
          if (!cancelled) {
            setProfile(current);
            setBusinessName(current.business_name || "");
            setSpecialization(current.craft_specialization || "");
            setBio(current.bio || "");
            setPhone(current.phone || "");
            setState(current.state || "");
            setDistrict(current.district || "");
            setPortfolioUrl(current.portfolio_url || "");
          }
        } catch {
          // A first-time applicant has no profile yet.
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Unable to load your account.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [router]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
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
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit your application.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <main className="min-h-[70vh] bg-[#f7f3e9] px-5 py-20 text-center text-[#667064]">Loading your seller application…</main>;

  if (profile?.verification_status === "pending") {
    return (
      <main className="min-h-[75vh] bg-[#f7f3e9] px-5 py-16 text-[#202720]">
        <div className="mx-auto max-w-3xl rounded-[30px] border border-[#e4dccd] bg-[#fffdf8] p-8 md:p-12">
          <div className="mb-5 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f6eddd] text-[#9c6843]"><Clock3 size={27} /></div>
          <p className="text-xs font-extrabold tracking-[.2em] text-[#a9523c]">ARTISAN APPLICATION</p>
          <h1 className="mt-3 font-serif text-4xl">Your story is <i>under review.</i></h1>
          <p className="mt-4 leading-7 text-[#70786f]">Thank you for applying to sell with HASTKATHA. Our team will review your business and craft details before enabling your seller dashboard.</p>
          <div className="mt-7 rounded-2xl bg-[#f2f3eb] p-5 text-sm leading-7">
            <strong>{profile.business_name}</strong><br />
            {profile.craft_specialization} · {profile.district}, {profile.state}<br />
            <span className="font-semibold text-[#987047]">Status: Pending verification</span>
          </div>
          <Link href="/" className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-[#a9523c]"><ArrowLeft size={16} /> Back home</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[80vh] bg-[#f7f3e9] px-5 py-10 text-[#202720] md:py-16">
      <div className="mx-auto max-w-4xl">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-[#687064]"><ArrowLeft size={16} /> Back home</Link>
        <div className="mb-8 mt-10">
          <div className="mb-4 inline-flex items-center gap-2 text-xs font-extrabold tracking-[.2em] text-[#a9523c]"><Leaf size={15} /> JOIN THE HASTKATHA COMMUNITY</div>
          <h1 className="font-serif text-5xl leading-[1.03] md:text-6xl">Your craft deserves<br /><i className="text-[#b45c43]">a wider audience.</i></h1>
          <p className="mt-5 max-w-2xl leading-7 text-[#70786f]">Tell us about your craft and your business. An administrator reviews each application before seller access is enabled. You do not need to upload Aadhaar, PAN or other sensitive identity documents here.</p>
        </div>
        {profile?.verification_status === "rejected" && (
          <div className="mb-5 rounded-2xl border border-[#ecd7c9] bg-[#fbede5] p-5 text-sm text-[#7e4e3a]">
            <strong>Your previous application needs an update.</strong>
            <p className="mt-1">{profile.rejection_reason || "Please review your details and submit an updated application."}</p>
          </div>
        )}
        {success && <div role="status" className="mb-5 rounded-xl bg-[#e8f0e4] p-4 text-sm font-semibold text-[#42613e]">{success}</div>}
        {error && <div role="alert" className="mb-5 rounded-xl bg-[#fff0ed] p-4 text-sm text-[#a33d2c]">{error}</div>}
        <form onSubmit={submit} className="rounded-[28px] border border-[#e4dccd] bg-[#fffdf8] p-6 shadow-sm md:p-9">
          <div className="mb-7 flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#e8eee2] text-[#53694d]"><Store size={21} /></span><div><h2 className="font-serif text-2xl">Your artisan profile</h2><p className="text-xs text-[#858b80]">All starred fields are required for review.</p></div></div>
          <div className="grid gap-5 md:grid-cols-2">
            <label className="text-sm font-bold">Business / artisan name *
              <input required minLength={2} maxLength={150} value={businessName} onChange={e => setBusinessName(e.target.value)} className="mt-2 w-full rounded-xl border border-[#ded8cc] bg-white px-4 py-3 font-normal outline-none focus:border-[#8c9c7c]" placeholder="e.g. Kutch Handloom Studio" />
            </label>
            <label className="text-sm font-bold">Craft specialization *
              <input required minLength={2} maxLength={150} value={specialization} onChange={e => setSpecialization(e.target.value)} className="mt-2 w-full rounded-xl border border-[#ded8cc] bg-white px-4 py-3 font-normal outline-none focus:border-[#8c9c7c]" placeholder="e.g. Ajrakh block printing" />
            </label>
            <label className="text-sm font-bold">Contact phone *
              <input required minLength={10} maxLength={20} value={phone} onChange={e => setPhone(e.target.value)} className="mt-2 w-full rounded-xl border border-[#ded8cc] bg-white px-4 py-3 font-normal outline-none focus:border-[#8c9c7c]" placeholder="Phone number" />
            </label>
            <label className="text-sm font-bold">State *
              <input required minLength={2} maxLength={100} value={state} onChange={e => setState(e.target.value)} className="mt-2 w-full rounded-xl border border-[#ded8cc] bg-white px-4 py-3 font-normal outline-none focus:border-[#8c9c7c]" placeholder="State" />
            </label>
            <label className="text-sm font-bold">District / city *
              <input required minLength={2} maxLength={100} value={district} onChange={e => setDistrict(e.target.value)} className="mt-2 w-full rounded-xl border border-[#ded8cc] bg-white px-4 py-3 font-normal outline-none focus:border-[#8c9c7c]" placeholder="District or city" />
            </label>
            <label className="text-sm font-bold">Portfolio / public work link
              <input type="url" value={portfolioUrl} onChange={e => setPortfolioUrl(e.target.value)} className="mt-2 w-full rounded-xl border border-[#ded8d8] bg-white px-4 py-3 font-normal outline-none focus:border-[#8c9c7c]" placeholder="https://…" />
            </label>
            <label className="text-sm font-bold md:col-span-2">Tell us about your craft *
              <textarea required minLength={20} maxLength={2000} rows={5} value={bio} onChange={e => setBio(e.target.value)} className="mt-2 w-full resize-y rounded-xl border border-[#ded8cc] bg-white px-4 py-3 font-normal outline-none focus:border-[#8c9c7c]" placeholder="How is it made? What materials and techniques do you use? How long has your family or community practised it?" />
            </label>
          </div>
          <div className="mt-6 rounded-xl bg-[#f2f3eb] p-4 text-xs leading-6 text-[#70786f]">Submitting this application does not automatically grant seller access. HASTKATHA will review your details first. Never share passwords, bank PINs or one-time codes.</div>
          <button disabled={submitting} className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#202720] px-6 py-4 text-sm font-bold text-white disabled:opacity-60 md:w-auto">
            {submitting ? "Submitting application…" : profile?.verification_status === "rejected" ? "Resubmit application" : "Submit artisan application"} <ArrowRight size={17} />
          </button>
        </form>
      </div>
    </main>
  );
}
