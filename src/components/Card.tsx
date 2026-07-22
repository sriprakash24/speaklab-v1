import { ReactNode } from "react";

export default function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-ink-600/50 bg-ink-800/60 p-5 shadow-glow ${className}`}
    >
      {children}
    </div>
  );
}
