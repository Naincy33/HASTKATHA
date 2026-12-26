"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Search,
  MapPin,
  Sparkles,
  ChevronRight,
  Flower2,
  Gem,
  Leaf,
  Palette,
  Waves,
  ShieldCheck,
  X,
} from "lucide-react";

import { api, Craft } from "@/lib/api";
import { getCraftVisual } from "@/lib/craftVisuals";

const craftMotifs = [Flower2, Gem, Leaf, Palette, Waves];

export default function CraftsPage() {
  const [crafts, setCrafts] = useState<Craft[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [state, setState] = useState("");

  async function loadCrafts(searchTerm = search, stateName = state) {
    try {
      setLoading(true);
      setError("");

      const data = await api.getCrafts({
        search: searchTerm.trim() || undefined,
        state: stateName.trim() || undefined,
        limit: 50,
      });

      setCrafts(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "We could not load the craft archive. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadCrafts("", "");
    // The archive loads once on entry. Search is submitted explicitly by the visitor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void loadCrafts();
  }

  function clearFilters() {
    setSearch("");
    setState("");
    void loadCrafts("", "");
  }

  const giCount = crafts.filter((craft) => {
    const value = String(craft.gi_status ?? "").trim().toLowerCase();
    return value === "yes" || value === "registered" || value === "gi tagged";
  }).length;

  return (
    <main className="craft-archive">
      <div className="craft-archive__glow craft-archive__glow--one" aria-hidden="true" />
      <div className="craft-archive__glow craft-archive__glow--two" aria-hidden="true" />

      <div className="craft-archive__container">
        <div className="craft-archive__topline">
          <Link href="/" className="craft-archive__back">
            <ArrowLeft size={16} />
            <span>Back to HASTKATHA</span>
          </Link>
          <span className="craft-archive__top-note">INDIA · CRAFT ARCHIVE</span>
        </div>

        <section className="craft-archive__hero">
          <div className="craft-archive__hero-copy">
            <div className="craft-archive__eyebrow">
              <span className="craft-archive__eyebrow-dot" />
              A living atlas of Indian heritage
            </div>

            <h1 className="craft-archive__title">
              Explore India&apos;s
              <br />
              <em>living crafts.</em>
            </h1>

            <p className="craft-archive__intro">
              Discover the hands, places and traditions behind India&apos;s
              extraordinary craft heritage. Search by craft, material or state
              and find the story behind every tradition.
            </p>

            <div className="craft-archive__quick-facts">
              <div className="craft-archive__quick-fact">
                <span className="craft-archive__fact-icon"><Sparkles size={16} /></span>
                <span><strong>{loading ? "—" : crafts.length}</strong> crafts in this view</span>
              </div>
              <span className="craft-archive__fact-divider" />
              <div className="craft-archive__quick-fact">
                <span className="craft-archive__fact-icon"><ShieldCheck size={16} /></span>
                <span><strong>{loading ? "—" : giCount}</strong> GI tagged</span>
              </div>
            </div>
          </div>

          <div className="craft-archive__hero-art" aria-label="Illustration inspired by traditional Indian craft patterns">
            <div className="craft-archive__art-orbit craft-archive__art-orbit--outer" />
            <div className="craft-archive__art-orbit craft-archive__art-orbit--inner" />
            <div className="craft-archive__art-sun"><Flower2 size={66} strokeWidth={1.1} /></div>
            <div className="craft-archive__art-stamp">
              <span>MADE BY HAND</span>
              <strong>Rooted in<br />tradition.</strong>
            </div>
            <span className="craft-archive__art-caption">CRAFT · CULTURE · COMMUNITY</span>
          </div>
        </section>

        <form className="craft-archive__search-panel" onSubmit={handleSubmit}>
          <div className="craft-archive__search-field">
            <Search size={19} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search crafts, materials or techniques"
              aria-label="Search crafts, materials or techniques"
            />
            {search && (
              <button
                className="craft-archive__clear-input"
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <div className="craft-archive__state-field">
            <MapPin size={18} />
            <input
              value={state}
              onChange={(event) => setState(event.target.value)}
              placeholder="Filter by state"
              aria-label="Filter by state"
            />
          </div>

          <button className="craft-archive__search-button" type="submit" disabled={loading}>
            <span>{loading ? "Searching..." : "Explore archive"}</span>
            <ArrowRight size={17} />
          </button>
        </form>

        <section className="craft-archive__collection">
          <div className="craft-archive__collection-heading">
            <div>
              <span className="craft-archive__section-kicker">THE COLLECTION</span>
              <h2>Stories shaped by hand.</h2>
              <p>Explore the traditions that keep India&apos;s cultural memory alive.</p>
            </div>
            {!loading && !error && (
              <span className="craft-archive__result-count">
                <strong>{crafts.length}</strong> {crafts.length === 1 ? "tradition" : "traditions"}
              </span>
            )}
          </div>

          {loading && (
            <div className="craft-archive__grid" aria-label="Loading crafts">
              {Array.from({ length: 6 }).map((_, index) => (
                <div className="craft-archive__skeleton" key={index}>
                  <div className="craft-archive__skeleton-art" />
                  <div className="craft-archive__skeleton-line craft-archive__skeleton-line--short" />
                  <div className="craft-archive__skeleton-line" />
                  <div className="craft-archive__skeleton-line craft-archive__skeleton-line--wide" />
                </div>
              ))}
            </div>
          )}

          {error && (
            <div className="craft-archive__message craft-archive__message--error">
              <div>
                <strong>We couldn&apos;t open the archive.</strong>
                <p>{error}</p>
              </div>
              <button type="button" onClick={() => void loadCrafts()}>
                Try again <ArrowRight size={16} />
              </button>
            </div>
          )}

          {!loading && !error && crafts.length === 0 && (
            <div className="craft-archive__empty">
              <span className="craft-archive__empty-icon"><Search size={25} /></span>
              <h3>No crafts found</h3>
              <p>Try a different craft name or state, or clear your filters.</p>
              <button type="button" onClick={clearFilters}>Clear filters</button>
            </div>
          )}

          {!loading && !error && crafts.length > 0 && (
            <div className="craft-archive__grid">
              {crafts.map((craft, index) => {
                const Motif = craftMotifs[index % craftMotifs.length];
                const visual = getCraftVisual(craft);
                const location = [craft.state, craft.region].filter(Boolean).join(" · ");
                const hasGi = Boolean(craft.gi_status && craft.gi_status.toLowerCase() !== "no");

                return (
                  <Link
                    key={craft.id}
                    href={"/crafts/" + craft.id}
                    className="craft-archive__card"
                  >
                    <div className={"craft-archive__card-art craft-archive__card-art--" + (index % 5)}>
                      {visual ? (
                        <>
                          <img className="craft-archive__card-photo" src={visual.src} alt={visual.alt} loading="lazy" />
                          <span className="craft-archive__photo-credit">{visual.credit} · {visual.license}</span>
                        </>
                      ) : (
                        <div className="craft-archive__card-motif"><Motif size={38} strokeWidth={1.25} /></div>
                      )}
                      <span className="craft-archive__card-number">CRAFT / {String(index + 1).padStart(2, "0")}</span>
                      <span className="craft-archive__card-art-label">INDIAN HERITAGE</span>
                    </div>

                    <div className="craft-archive__card-body">
                      <div className="craft-archive__card-meta">
                        <span className={hasGi ? "craft-archive__tag craft-archive__tag--gi" : "craft-archive__tag"}>
                          {hasGi ? <ShieldCheck size={12} /> : <Sparkles size={12} />}
                          {craft.gi_status || "Traditional craft"}
                        </span>
                        <ChevronRight size={18} className="craft-archive__card-chevron" />
                      </div>

                      <h3>{craft.name}</h3>
                      <p className="craft-archive__card-description">
                        {craft.description || "A traditional Indian craft preserved through generations of skilled artisans."}
                      </p>

                      <div className="craft-archive__card-location">
                        <MapPin size={15} />
                        <span>{location || "Across India"}</span>
                      </div>

                      {(craft.material || craft.technique) && (
                        <div className="craft-archive__card-tags">
                          {craft.material && <span>{craft.material}</span>}
                          {craft.technique && <span>{craft.technique}</span>}
                        </div>
                      )}

                      <div className="craft-archive__card-footer">
                        <span>Discover this tradition</span>
                        <ArrowRight size={16} />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <div className="craft-archive__bottom-note">
          <span className="craft-archive__bottom-mark">ह</span>
          <p>Every craft has a story. <strong>Let&apos;s keep it alive.</strong></p>
          <Link href="/products">Visit the marketplace <ArrowRight size={15} /></Link>
        </div>
      </div>
    </main>
  );
}
