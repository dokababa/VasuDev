import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useVasudevStore } from "../../store/vasudevStore";
import { API_BASE } from "../../utils/constants";
import PerspectivePanel from "./PerspectivePanel";
import LoadingSpinner from "../Shared/LoadingSpinner";
import PulseScore from "../Shared/PulseScore";

export default function MobileBottomSheet() {
  const country = useVasudevStore((s) => s.selectedCountry);
  const briefing = useVasudevStore((s) => s.briefing);
  const setBriefing = useVasudevStore((s) => s.setBriefing);
  const setLoading = useVasudevStore((s) => s.setLoadingBriefing);
  const close = useVasudevStore((s) => s.closeBriefing);
  const [expanded, setExpanded] = useState(false);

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
          facts: `Couldn't load briefing for ${country.country_name}. ${err.message || ""}`,
          left_perspective: "",
          right_perspective: "",
          synthesis: "",
          context: "",
          what_to_watch: "",
          sources: [],
        });
      });
  }, [country, setBriefing, setLoading]);

  if (!country) return null;

  return (
    <>
      <div className="sheet-backdrop" onClick={close} />
      <div className={`bottom-sheet ${expanded ? "expanded" : "peek"}`}>
        <div className="drag-handle" onClick={() => setExpanded(!expanded)}>
          <div className="handle-bar" />
        </div>

        <div className="sheet-header">
          <div className="sheet-country-info">
            <span style={{ fontWeight: 600 }}>{country.country_name}</span>
            <PulseScore score={country.pulse_score} label={country.label} />
          </div>
          <button className="sheet-close" onClick={close}>✕</button>
        </div>

        <div className="sheet-content">
          {!briefing ? (
            <LoadingSpinner message="Generating briefing…" />
          ) : (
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
              {briefing.sources?.length > 0 && (
                <div className="briefing-sources">
                  {briefing.sources.map((s) => (
                    <a
                      key={s.url || s.name}
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      className="source-chip"
                    >
                      {s.name}
                    </a>
                  ))}
                </div>
              )}
              <Link className="deep-dive-btn" to={`/topic/${country.country_code}`}>
                Go Deep →
              </Link>
            </>
          )}
        </div>
      </div>
    </>
  );
}
