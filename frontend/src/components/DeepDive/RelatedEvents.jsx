import React, { useEffect, useState } from "react";
import { API_BASE } from "../../utils/constants";

export default function RelatedEvents({ countryCode }) {
  const [events, setEvents] = useState([]);

  useEffect(() => {
    fetch(`${API_BASE}/events/feed?category=all`)
      .then((r) => r.json())
      .then((d) => {
        const filtered = (d.items || []).filter(
          (i) => (i.country_code || "").toUpperCase() === countryCode
        );
        setEvents(filtered.slice(0, 12));
      })
      .catch(() => {});
  }, [countryCode]);

  if (!events.length) return null;
  return (
    <div style={{ marginTop: 32 }}>
      <h3 style={{ fontFamily: "Syne, sans-serif", marginBottom: 12 }}>Related events</h3>
      <ul style={{ listStyle: "none", padding: 0 }}>
        {events.map((e) => (
          <li key={e.id} style={{ padding: "10px 0", borderBottom: "1px solid #1e1e2e" }}>
            <span style={{ marginRight: 8 }}>{e.category_emoji}</span>
            <a href={e.url} target="_blank" rel="noreferrer" style={{ color: "#e8e8f0", textDecoration: "none" }}>
              {e.title}
            </a>
            <span style={{ color: "#666", fontSize: 11, marginLeft: 8 }}>{e.source}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
