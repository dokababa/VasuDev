import React from "react";

export default function LoadingSpinner({ message }) {
  return (
    <div className="loading-spinner">
      <span className="dot" />
      <span className="dot" />
      <span className="dot" />
      {message && <span style={{ marginLeft: 8 }}>{message}</span>}
    </div>
  );
}
