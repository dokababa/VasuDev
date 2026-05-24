import React, { useState } from "react";
import FeedItem from "./FeedItem";
import CategoryFilter from "./CategoryFilter";
import { useEvents } from "../../hooks/useEvents";
import LoadingSpinner from "../Shared/LoadingSpinner";

export default function LiveFeed() {
  const [category, setCategory] = useState("all");
  const { items, loading } = useEvents(category);

  return (
    <div className="mobile-feed">
      <CategoryFilter active={category} onChange={setCategory} />
      {loading ? (
        <LoadingSpinner message="Loading the world…" />
      ) : (
        <div className="feed-list">
          {items.length === 0 && (
            <p style={{ padding: 24, color: "#666", textAlign: "center" }}>
              Nothing in this category right now.
            </p>
          )}
          {items.map((e) => (
            <FeedItem key={e.id || e.title} event={e} />
          ))}
        </div>
      )}
    </div>
  );
}
