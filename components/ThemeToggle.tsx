"use client";

import { useEffect, useState } from "react";

export default function ThemeToggle() {
  const [dark, setDark] = useState(() =>
    typeof window !== "undefined"
      ? document.documentElement.classList.contains("dark")
      : false
  );

  // Sync class on change
  useEffect(() => {
    const root = document.documentElement;
    if (dark) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [dark]);

  return (
    <button
      aria-label="Toggle dark mode"
      className="p-2 rounded hover:bg-slate-200 dark:hover:bg-slate-700"
      onClick={() => setDark((d) => !d)}
    >
      {dark ? "☀️ Light" : "🌙 Dark"}
    </button>
  );
}
