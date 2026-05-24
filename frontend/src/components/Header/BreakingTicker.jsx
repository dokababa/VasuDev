import React, { useEffect, useState } from "react";
import { API_BASE } from "../../utils/constants";

export default function BreakingTicker() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE}/events/breaking`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        setItems(Array.isArray(data) ? data.slice(0, 12) : []);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  if (!items.length) return null;

  return (
    <div className="breaking-ticker">
      <span className="label">BREAKING</span>
      <div style={{ overflow: "hidden", flex: 1 }}>
        <div className="ticker-track">
          {items.map((a, i) => (
            <span key={i} style={{ marginRight: 36 }}>
              · {a.title || a.headline}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
