import React, { useEffect, useState } from "react";
import { API_BASE } from "../../utils/constants";

export default function EventList({ countryCode }) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    fetch(`${API_BASE}/events/feed?category=all`)
      .then((r) => r.json())
      .then((d) => {
        const filtered = (d.items || []).filter(
          (i) => (i.country_code || "").toUpperCase() === countryCode
        );
        setItems(filtered.slice(0, 8));
      })
      .catch(() => {});
  }, [countryCode]);

  if (!items.length) return null;

  return (
    <div style={{ marginTop: 22 }}>
      <h4 style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: "0.08em", color: "#888", marginBottom: 8 }}>
        Recent events
      </h4>
      <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
        {items.map((i) => (
          <li key={i.id} style={{ padding: "8px 0", borderBottom: "1px solid #1e1e2e" }}>
            <span style={{ marginRight: 6 }}>{i.category_emoji}</span>
            <a href={i.url} target="_blank" rel="noreferrer" style={{ color: "#e8e8f0", textDecoration: "none", fontSize: 13 }}>
              {i.title}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
