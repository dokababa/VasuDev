import React from "react";
import { CATEGORIES } from "../../utils/constants";

export default function CategoryFilter({ active, onChange }) {
  return (
    <div className="category-chips">
      {CATEGORIES.map((cat) => (
        <button
          key={cat.id}
          className={`chip ${active === cat.id ? "active" : ""}`}
          onClick={() => onChange(cat.id)}
        >
          {cat.emoji} {cat.label}
        </button>
      ))}
    </div>
  );
}
