import React, { useEffect, useState } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import LoadingSpinner from "../Shared/LoadingSpinner";
import { API_BASE, LAUNCH_DATE_FORMATTED } from "../../utils/constants";

export default function PulseHistory({ countryCode, countryName }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`${API_BASE}/pulse/history/${countryCode}?days=30`)
      .then((r) => r.json())
      .then((data) => {
        setHistory(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [countryCode]);

  if (loading) return <LoadingSpinner />;

  if (history.length === 0) {
    return (
      <div className="pulse-history-empty">
        <span className="empty-icon">📈</span>
        <div>
          <p style={{ margin: 0 }}>
            <strong>No history yet for {countryName}.</strong>
          </p>
          <p className="empty-sub">
            VasuDev launched on {LAUNCH_DATE_FORMATTED}. Check back tomorrow — we save a
            snapshot every day.
          </p>
        </div>
      </div>
    );
  }

  if (history.length < 5) {
    return (
      <>
        <div className="pulse-history-notice">
          <span>🌱</span>
          <span>
            Showing {history.length} day{history.length > 1 ? "s" : ""} of history.
            Chart fills in as VasuDev grows.
          </span>
        </div>
        <Chart data={history} />
      </>
    );
  }

  return (
    <div className="pulse-history">
      <h3>{countryName} — 30 day pulse history</h3>
      <Chart data={history} />
      <p className="history-note">{trendNote(history)}</p>
    </div>
  );
}

function Chart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={180}>
      <LineChart data={data}>
        <XAxis
          dataKey="date"
          tickFormatter={(d) =>
            new Date(d).toLocaleDateString("en", { month: "short", day: "numeric" })
          }
          tick={{ fill: "#666", fontSize: 11 }}
        />
        <YAxis domain={[0, 100]} tick={{ fill: "#666", fontSize: 11 }} />
        <Tooltip
          formatter={(value) => [`${value}/100`, "Pulse Score"]}
          labelFormatter={(d) => new Date(d).toLocaleDateString()}
        />
        <Line type="monotone" dataKey="pulse_score" stroke="#22c55e" strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

function trendNote(history) {
  if (history.length < 2) return "";
  const today = history[history.length - 1].pulse_score;
  const avg = history.reduce((a, h) => a + h.pulse_score, 0) / history.length;
  const delta = today - avg;
  const direction = delta > 0 ? "↑" : delta < 0 ? "↓" : "→";
  return `Today vs 30-day avg: ${direction} ${Math.abs(delta).toFixed(1)}`;
}
