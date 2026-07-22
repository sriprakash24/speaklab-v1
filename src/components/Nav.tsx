import { NavLink } from "react-router-dom";

const tabs = [
  { to: "/speaking", label: "Speaking" },
  { to: "/listening", label: "Listening" },
  { to: "/group-discussion", label: "Group Discussion" },
  { to: "/history", label: "Past Sessions" },
];

export default function Nav() {
  return (
    <header className="sticky top-0 z-20 border-b border-ink-700/60 bg-ink-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="flex items-end gap-[2px]" aria-hidden>
            <span className="wave-bar h-3" />
            <span className="wave-bar h-4" />
            <span className="wave-bar h-2" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-white">
            Speak<span className="text-cyan-400">Lab</span>
          </span>
        </div>
        <nav className="flex flex-wrap items-center justify-end gap-1 text-sm">
          {tabs.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                `rounded-full px-3 py-1.5 font-medium transition-colors ${
                  isActive
                    ? "bg-cyan-400/15 text-cyan-300"
                    : "text-slate-400 hover:text-slate-200"
                }`
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}
