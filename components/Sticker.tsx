"use client";

export default function Sticker({
  emoji,
  className = "",
}: {
  emoji: string;
  className?: string;
}) {
  return (
    <span aria-hidden="true" className={`sticker ${className}`}>
      {emoji}
    </span>
  );
}
