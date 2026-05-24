import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { useVasudevStore } from "../../store/vasudevStore";
import { API_BASE } from "../../utils/constants";
import PerspectivePanel from "./PerspectivePanel";
import PulseHistory from "./PulseHistory";
import EventList from "./EventList";
import LoadingSpinner from "../Shared/LoadingSpinner";
import PulseScore from "../Shared/PulseScore";
import ShareCard from "../Shared/ShareCard";

export default function CountryPanel() {
  const country = useVasudevStore((s) => s.selectedCountry);
  const briefing = useVasudevStore((s) => s.briefing);
  const loading = useVasudevStore((s) => s.loadingBriefing);
  const setBriefing = useVasudevStore((s) => s.setBriefing);
  const setLoading = useVasudevStore((s) => s.setLoadingBriefing);
  const close = useVasudevStore((s) => s.closeBriefing);

  useEffect(() => {
    if (!country) return;
    setLoading(true);
    fetch(`${API_BASE}/briefing/${country.country_code}`)
      .then(async (r) => {
        if (!r.ok) {
          const body = await r.text();
          throw new Error(`${r.status}: ${body.slice(0, 200)}`);
        }
        return r.json();
      })
      .then(setBriefing)
      .catch((err) => {
        console.error("briefing failed", err);
        setBriefing({
          facts: `Couldn't load briefing for ${country.country_name}. ${err.message || ""}\n\nMost common causes: GROQ_API_KEY missing/invalid in backend .env, or no GDELT articles indexed for this country yet.`,
          left_perspective: "",
          right_perspective: "",
          synthesis: "",
          context: "",
          what_to_watch: "",
          sources: [],
        });
      });
  }, [country, setBriefing, setLoading]);

  if (!country) {
    return (
      <aside className="country-sidebar closed" />
    );
  }

  return (
    <aside className="country-sidebar">
      <button className="sidebar-close" onClick={close}>✕</button>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
        <h2 className="font-head" style={{ margin: 0, fontSize: 24 }}>{country.country_name}</h2>
        <PulseScore score={country.pulse_score ?? country.score} label={country.label} />
      </div>

      {loading && <LoadingSpinner message="Generating briefing…" />}

      {briefing && (
        <>
          <p className="briefing-facts">{briefing.facts}</p>

          <PerspectivePanel
            left={briefing.left_perspective}
            right={briefing.right_perspective}
            synthesis={briefing.synthesis}
          />

          {briefing.context && (
            <div className="briefing-context">
              <h4>Context</h4>
              <p>{briefing.context}</p>
            </div>
          )}

          {briefing.what_to_watch && (
            <div className="briefing-watch">
              <h4>What to watch</h4>
              <p style={{ whiteSpace: "pre-wrap" }}>{briefing.what_to_watch}</p>
            </div>
          )}

          {briefing.sources?.length > 0 && (
            <div className="briefing-sources">
              {briefing.sources.map((s) => (
                <a key={s.url || s.name} className="source-chip" href={s.url} target="_blank" rel="noreferrer">
                  {s.name}
                </a>
              ))}
            </div>
          )}

          <Link className="deep-dive-btn" to={`/topic/${country.country_code}`}>
            Go Deep →
          </Link>

          <ShareCard
            country={country.country_name}
            score={country.pulse_score ?? country.score}
            label={country.label}
          />

          <PulseHistory countryCode={country.country_code} countryName={country.country_name} />
          <EventList countryCode={country.country_code} />
        </>
      )}
    </aside>
  );
}
