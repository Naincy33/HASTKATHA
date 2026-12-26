"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  MapPin,
  Sparkles,
  ShoppingBag,
  ShieldCheck,
  Palette,
  Leaf,
  Ruler,
  Clock3,
} from "lucide-react";

import { api, CraftDetails } from "@/lib/api";
import { getCraftVisual } from "@/lib/craftVisuals";

export default function CraftDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [data, setData] = useState<CraftDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadCraft() {
      try {
        const { id } = await params;
        const craftId = Number(id);
        if (!Number.isInteger(craftId) || craftId <= 0) {
          throw new Error("This craft link is not valid.");
        }

        const result = await api.getCraftDetails(craftId);
        if (!cancelled) setData(result);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load this craft.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadCraft();
    return () => {
      cancelled = true;
    };
  }, [params]);

  if (loading) {
    return (
      <main className="craft-detail">
        <div className="craft-detail__container">
          <div className="craft-detail__loading">
            <span className="craft-detail__loading-mark"><Sparkles size={20} /></span>
            <p>Opening the craft story…</p>
          </div>
        </div>
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="craft-detail">
        <div className="craft-detail__container">
          <Link href="/crafts" className="craft-detail__back"><ArrowLeft size={16} /> Back to crafts</Link>
          <div className="craft-detail__error">
            <span className="craft-detail__section-kicker">CRAFT ARCHIVE</span>
            <h1>We couldn’t open this story.</h1>
            <p>{error || "The craft could not be found."}</p>
            <Link href="/crafts" className="craft-detail__primary-link">Return to the archive <ArrowRight size={16} /></Link>
          </div>
        </div>
      </main>
    );
  }

  const craft = data.craft;
  const visual = getCraftVisual(craft);
  const location = [craft.region, craft.state].filter(Boolean).join(", ");
  const giStatus = craft.gi_status?.trim();
  const hasGi = Boolean(giStatus && !["no", "not registered", "pending"].includes(giStatus.toLowerCase()));

  return (
    <main className="craft-detail">
      <div className="craft-detail__container">
        <div className="craft-detail__topline">
          <Link href="/crafts" className="craft-detail__back"><ArrowLeft size={16} /> Back to the archive</Link>
          <span className="craft-detail__topnote">HASTKATHA · LIVING HERITAGE</span>
        </div>

        <section className={visual ? "craft-detail__hero" : "craft-detail__hero craft-detail__hero--no-image"}>
          <div className="craft-detail__hero-copy">
            <span className="craft-detail__eyebrow"><span /> A story shaped by place and people</span>
            <h1>{craft.name}</h1>
            <p className="craft-detail__hero-description">
              {craft.description || "A living tradition carried forward through the knowledge and skill of generations of artisans."}
            </p>

            <div className="craft-detail__hero-meta">
              {location && <span><MapPin size={16} /> {location}</span>}
              {hasGi && <span className="craft-detail__gi"><ShieldCheck size={14} /> GI recognised</span>}
            </div>
          </div>

          {visual ? (
            <figure className="craft-detail__visual">
              <div className="craft-detail__visual-frame">
                <img src={visual.src} alt={visual.alt} loading="eager" />
                <span className="craft-detail__image-overline">CRAFT IN FOCUS</span>
              </div>
              <figcaption>
                <span>{visual.caption}</span>
                <span>
                  Photo: {visual.credit} · <a href={visual.sourceUrl} target="_blank" rel="noreferrer">Source</a> · <a href={visual.licenseUrl} target="_blank" rel="noreferrer">{visual.license}</a>
                </span>
              </figcaption>
            </figure>
          ) : (
            <div className="craft-detail__visual-placeholder">
              <div className="craft-detail__placeholder-rings"><Palette size={54} strokeWidth={1.1} /></div>
              <span>CRAFT · CULTURE · COMMUNITY</span>
            </div>
          )}
        </section>

        <div className="craft-detail__fact-strip">
          <div><span className="craft-detail__fact-icon"><MapPin size={17} /></span><span><small>PLACE</small><strong>{location || "Across India"}</strong></span></div>
          {craft.material && <div><span className="craft-detail__fact-icon"><Leaf size={17} /></span><span><small>MATERIAL</small><strong>{craft.material}</strong></span></div>}
          {craft.technique && <div><span className="craft-detail__fact-icon"><Palette size={17} /></span><span><small>TECHNIQUE</small><strong>{craft.technique}</strong></span></div>}
          {giStatus && <div><span className="craft-detail__fact-icon"><ShieldCheck size={17} /></span><span><small>GI STATUS</small><strong>{giStatus}</strong></span></div>}
        </div>

        <section className="craft-detail__story-grid">
          <article className="craft-detail__story-card">
            <span className="craft-detail__section-kicker"><Sparkles size={14} /> THE STORY</span>
            <h2>More than an object. A living tradition.</h2>
            <p>{craft.description || "This craft is part of India’s living heritage, preserved through the knowledge, patience and skill of artisan communities."}</p>
            <p className="craft-detail__story-note">Behind every pattern, material and technique is a community keeping its knowledge alive.</p>
          </article>

          <aside className="craft-detail__details-card">
            <span className="craft-detail__section-kicker">CRAFT DETAILS</span>
            <h3>At a glance</h3>
            <div className="craft-detail__detail-row">
              <span>State</span><strong>{craft.state || "Not recorded"}</strong>
            </div>
            <div className="craft-detail__detail-row">
              <span>Region</span><strong>{craft.region || "Not recorded"}</strong>
            </div>
            <div className="craft-detail__detail-row">
              <span>Material</span><strong>{craft.material || "Varies by artisan"}</strong>
            </div>
            <div className="craft-detail__detail-row">
              <span>Technique</span><strong>{craft.technique || "Traditional craftsmanship"}</strong>
            </div>
          </aside>
        </section>

        <section className="craft-detail__products">
          <div className="craft-detail__section-heading">
            <div>
              <span className="craft-detail__section-kicker">SUPPORT THE ARTISANS</span>
              <h2>Made in this tradition.</h2>
              <p>Explore pieces created by artisans who carry this craft forward.</p>
            </div>
            <ShoppingBag size={28} />
          </div>

          {data.products.length === 0 ? (
            <div className="craft-detail__empty-products">
              <span><ShoppingBag size={23} /></span>
              <div>
                <h3>New artisan pieces are on their way.</h3>
                <p>There are no products linked to this craft yet. Visit the marketplace to explore other artisan-made pieces.</p>
                <Link href="/products">Explore the marketplace <ArrowRight size={15} /></Link>
              </div>
            </div>
          ) : (
            <div className="craft-detail__product-grid">
              {data.products.map((product) => (
                <article key={product.id} className="craft-detail__product-card">
                  <div className="craft-detail__product-art"><ShoppingBag size={30} /></div>
                  <div className="craft-detail__product-body">
                    <h3>{product.name}</h3>
                    <p>{product.description || "An artisan-made piece from this craft tradition."}</p>
                    <div><strong>₹{Number(product.price).toLocaleString("en-IN")}</strong><span>{product.stock} available</span></div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="craft-detail__ai">
          <div className="craft-detail__ai-icon"><Sparkles size={23} /></div>
          <div>
            <span>CURIOUS ABOUT THIS CRAFT?</span>
            <h2>Let HASTKATHA tell you more.</h2>
            <p>Ask about its history, materials, techniques and the communities that keep it alive.</p>
          </div>
          <Link href="/ai-assistant">Ask HASTKATHA <ArrowRight size={16} /></Link>
        </section>

        <div className="craft-detail__bottom">
          <Link href="/crafts"><ArrowLeft size={15} /> Explore more crafts</Link>
          <span>DISCOVER · EMPOWER · PRESERVE</span>
        </div>
      </div>
    </main>
  );
}
