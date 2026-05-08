import React from "react";
import { Icon, Icons } from "./Icons";

export const Card = ({ children, className = "", accent }) => (
  <div
    className={`bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden ${className}`}
    style={accent ? { borderTop: `2px solid ${accent}` } : undefined}
  >
    {children}
  </div>
);

export const KpiCard = ({ label, value, sub, color = "text-amber-400", icon, accent }) => {
  const accentColor = {
    "text-amber-400":  "#f59e0b",
    "text-violet-400": "#a78bfa",
    "text-sky-400":    "#38bdf8",
    "text-red-400":    "#f87171",
    "text-emerald-400":"#34d399",
    "text-blue-400":   "#60a5fa",
    "text-pink-400":   "#f472b6",
  }[color] ?? "#f59e0b";

  return (
    <div
      className="relative overflow-hidden rounded-xl p-5 flex items-center gap-4 transition-all duration-200"
      style={{
        background: "linear-gradient(160deg,#111318 0%,#0e1117 100%)",
        border: "1px solid rgba(255,255,255,0.07)",
        borderTop: `2px solid ${accentColor}`,
      }}
      onMouseEnter={e => { e.currentTarget.style.borderColor = accentColor + "44"; e.currentTarget.style.boxShadow = `0 0 24px ${accentColor}14`; }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.07)"; e.currentTarget.style.borderTopColor = accentColor; e.currentTarget.style.boxShadow = "none"; }}
    >
      <div
        className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}
        style={{ background: `${accentColor}18`, border: `1px solid ${accentColor}28` }}
      >
        <Icon d={Icons[icon]} size={22} />
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-bold text-white font-mono leading-none mb-1">{value ?? "—"}</p>
        <p className="text-xs text-zinc-500 font-medium">{label}</p>
        {sub && <p className="text-xs text-zinc-600 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
};
