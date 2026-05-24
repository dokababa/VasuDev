import React from "react";
import DeepDivePanel from "../components/DeepDive/DeepDivePanel";

export default function Topic() {
  return (
    <main style={{ overflowY: "auto", height: "calc(100vh - 48px)" }}>
      <DeepDivePanel />
    </main>
  );
}
