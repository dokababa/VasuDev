import React, { useState } from "react";

export default function PerspectivePanel({ left, right, synthesis }) {
  const [tab, setTab] = useState("synthesis");

  return (
    <div style={{ marginTop: 16 }}>
      <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
        <Tab id="left" label="Progressive" current={tab} onClick={setTab} />
        <Tab id="synthesis" label="Synthesis" current={tab} onClick={setTab} />
        <Tab id="right" label="Conservative" current={tab} onClick={setTab} />
      </div>
      <div className="perspective-tab">
        <h4>
          {tab === "left" && "Progressive perspective"}
          {tab === "synthesis" && "Centrist synthesis"}
          {tab === "right" && "Conservative perspective"}
        </h4>
        <p>{tab === "left" ? left : tab === "right" ? right : synthesis}</p>
      </div>
    </div>
  );
}

export function PerspectiveTabs({ perspectives }) {
  return (
    <PerspectivePanel
      left={perspectives.left_perspective}
      right={perspectives.right_perspective}
      synthesis={perspectives.synthesis}
    />
  );
}

function Tab({ id, label, current, onClick }) {
  return (
    <button
      onClick={() => onClick(id)}
      className="chip"
      style={{
        background: current === id ? "#22c55e" : "#12121a",
        color: current === id ? "#0a0a0f" : "#e8e8f0",
        borderColor: current === id ? "#22c55e" : "#1e1e2e",
      }}
    >
      {label}
    </button>
  );
}
