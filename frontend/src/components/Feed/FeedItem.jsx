import React from "react";
import { useVasudevStore } from "../../store/vasudevStore";
import { PulseScoreMini } from "../Shared/PulseScore";

export default function FeedItem({ event }) {
  const selectCountry = useVasudevStore((s) => s.selectCountry);

  function open() {
    if (event.country_code) {
      selectCountry({
        country_code: event.country_code,
        country_name: event.country_name || event.country_code,
        pulse_score: event.pulse_score,
        color: event.pulse_color,
        label: event.pulse_label,
      });
    } else if (event.url) {
      window.open(event.url, "_blank", "noopener");
    }
  }

  return (
    <div className="feed-item" onClick={open}>
      <div className="feed-item-header">
        <span>{event.category_emoji}</span>
        <span>{event.country_name || "Global"}</span>
        <span style={{ marginLeft: "auto" }}>{timeAgo(event.timestamp)}</span>
      </div>
      <p className="feed-item-title">{event.title}</p>
      <div className="feed-item-footer">
        <PulseScoreMini score={event.pulse_score} color={event.pulse_color} />
        <span>{event.source}</span>
      </div>
    </div>
  );
}

function timeAgo(ts) {
  if (!ts) return "";
  const t = new Date(ts);
  if (Number.isNaN(t.getTime())) return ts;
  const diff = (Date.now() - t.getTime()) / 1000;
  if (diff < 60) return "now";
  if (diff < 3600) return `${Math.round(diff / 60)}m`;
  if (diff < 86400) return `${Math.round(diff / 3600)}h`;
  return `${Math.round(diff / 86400)}d`;
}
