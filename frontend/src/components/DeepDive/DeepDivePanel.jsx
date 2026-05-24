import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import LoadingSpinner from "../Shared/LoadingSpinner";
import Timeline from "./Timeline";
import RelatedEvents from "./RelatedEvents";
import { API_BASE } from "../../utils/constants";

export default function DeepDivePanel() {
  const { code } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`${API_BASE}/deep-dive/${code}`)
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, [code]);

  if (loading) return <LoadingSpinner message="VasuDev is preparing a deep dive…" />;
  if (!data) return <p style={{ padding: 24 }}>No analysis available.</p>;

  return (
    <div className="deep-dive-panel">
      <h1>{data.topic}</h1>
      <p style={{ color: "#888", marginTop: 0 }}>Deep dive · {data.country}</p>
      <div className="analysis">{data.analysis}</div>

      <Timeline events={data.timeline} />
      <RelatedEvents countryCode={code} />
    </div>
  );
}
