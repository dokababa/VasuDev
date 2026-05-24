import React, { useState } from "react";
import { useVasudevStore } from "../../store/vasudevStore";
import { API_BASE, LAUNCH_DATE_FORMATTED, VASUDEV_LAUNCH_DATE } from "../../utils/constants";

export default function TimeMachine() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [dataStatus, setDataStatus] = useState("current");
  const setPulseData = useVasudevStore((s) => s.setPulseData);
  const setTimeMachineDate = useVasudevStore((s) => s.setTimeMachineDate);

  const daysSinceLaunch = Math.max(
    0,
    Math.floor((new Date() - VASUDEV_LAUNCH_DATE) / (1000 * 60 * 60 * 24))
  );

  async function load(date) {
    if (date < VASUDEV_LAUNCH_DATE) {
      setDataStatus("before_launch");
      return;
    }
    const dateStr = date.toISOString().split("T")[0];
    const res = await fetch(`${API_BASE}/pulse/snapshot/${dateStr}`);
    const data = await res.json();
    if (data.status === "before_launch") {
      setDataStatus("before_launch");
      return;
    }
    if (!data.countries_with_data) {
      setDataStatus("no_data");
      return;
    }
    if (data.countries_with_data < 50) {
      setDataStatus("partial_data");
    } else {
      setDataStatus("has_data");
    }
    setPulseData(
      (data.data || []).map((row) => ({
        country_code: row.country_code,
        country_name: row.country_name,
        pulse_score: row.pulse_score,
        color: scoreColor(row.pulse_score),
        label: scoreLabel(row.pulse_score),
        num_articles: row.num_articles,
        avg_tone: row.avg_tone,
      }))
    );
    setTimeMachineDate(dateStr);
  }

  return (
    <div className="time-machine">
      <div className="time-machine-header">
        <span className="time-machine-icon">🕐</span>
        <label>Time Machine</label>
      </div>

      <input
        type="date"
        value={selectedDate.toISOString().split("T")[0]}
        max={new Date().toISOString().split("T")[0]}
        min={VASUDEV_LAUNCH_DATE.toISOString().split("T")[0]}
        onChange={(e) => {
          const d = new Date(e.target.value);
          setSelectedDate(d);
          load(d);
        }}
      />

      {dataStatus === "before_launch" && (
        <div className="time-machine-notice before-launch">
          <span>🌱</span>
          <p>
            VasuDev launched on <strong>{LAUNCH_DATE_FORMATTED}</strong>. We
            don't have data before that date — we're just getting started.
          </p>
        </div>
      )}
      {dataStatus === "no_data" && (
        <div className="time-machine-notice no-data">
          <span>📡</span>
          <p>
            No pulse data for this date yet. VasuDev builds its history day by
            day from <strong>{LAUNCH_DATE_FORMATTED}</strong>. Check back as we
            grow.
          </p>
        </div>
      )}
      {dataStatus === "partial_data" && (
        <div className="time-machine-notice partial-data">
          <span>🌍</span>
          <p>
            Early data — VasuDev was young then. Some countries may be missing.
            Full global coverage improves over time.
          </p>
        </div>
      )}
      {dataStatus === "has_data" && (
        <div className="time-machine-notice has-data">
          <span>✓</span>
          <p>
            Showing world pulse from{" "}
            {selectedDate.toLocaleDateString("en-US", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>
      )}

      {daysSinceLaunch < 30 && (
        <div className="history-growing">
          <div className="history-bar">
            <div className="history-fill" style={{ width: `${(daysSinceLaunch / 30) * 100}%` }} />
          </div>
          <p>{daysSinceLaunch} days of history • Growing daily</p>
        </div>
      )}
    </div>
  );
}

function scoreColor(s) {
  if (s <= 20) return "#22c55e";
  if (s <= 40) return "#84cc16";
  if (s <= 60) return "#eab308";
  if (s <= 80) return "#f97316";
  return "#ef4444";
}
function scoreLabel(s) {
  if (s <= 20) return "Quiet";
  if (s <= 40) return "Normal";
  if (s <= 60) return "Elevated";
  if (s <= 80) return "Significant";
  return "Critical";
}
