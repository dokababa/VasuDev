import React, { useState } from "react";
import { generateShareCard } from "../../utils/shareCard";

export default function ShareCard({ country, score, label }) {
  const [dataUrl, setDataUrl] = useState(null);

  async function handleShare() {
    const png = await generateShareCard(country, score, label);
    setDataUrl(png);
  }

  return (
    <div style={{ marginTop: 18 }}>
      <button
        className="deep-dive-btn"
        style={{ background: "#1a1a28", color: "#e8e8f0" }}
        onClick={handleShare}
      >
        Generate share card
      </button>
      {dataUrl && (
        <a
          download={`vasudev-${country}.png`}
          href={dataUrl}
          style={{ display: "block", marginTop: 8, color: "#22c55e", fontSize: 12 }}
        >
          Download PNG
        </a>
      )}
    </div>
  );
}
