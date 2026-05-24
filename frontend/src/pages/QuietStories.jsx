import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { API_BASE } from "../utils/constants";
import LoadingSpinner from "../components/Shared/LoadingSpinner";

export default function QuietStories() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE}/quiet-stories/`)
      .then((r) => r.json())
      .then((d) => { setItems(d || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: 24 }}>
      <h1 className="font-head" style={{ fontSize: 28 }}>Quiet Stories</h1>
      <p style={{ color: "#888" }}>
        Countries with high pulse scores but unusually low coverage — the world
        may be looking the other way.
      </p>
      {loading ? (
        <LoadingSpinner />
      ) : items.length === 0 ? (
        <div className="pulse-history-empty" style={{ marginTop: 24 }}>
          <span className="empty-icon">🤫</span>
          <p>No quiet stories surfaced yet today. Check back after the daily snapshot runs.</p>
        </div>
      ) : (
        <ul style={{ listStyle: "none", padding: 0 }}>
          {items.map((q) => (
            <li
              key={q.country_code}
              style={{
                padding: 16, marginBottom: 12,
                background: "#12121a", border: "1px solid #1e1e2e", borderRadius: 12,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h3 style={{ margin: 0, fontFamily: "Syne, sans-serif" }}>{q.country_name}</h3>
                <span className="font-mono" style={{ color: "#f97316" }}>
                  Pulse {q.pulse_score} · Coverage -{q.coverage_deficit}%
                </span>
              </div>
              <p style={{ color: "#ccc", marginTop: 8 }}>{q.summary}</p>
              <Link
                to={`/topic/${q.country_code}`}
                style={{ color: "#22c55e", fontSize: 13 }}
              >
                Read deep dive →
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
