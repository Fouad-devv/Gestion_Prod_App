// src/components/Badge.jsx
import React from "react";

const statusColors = {
  planifie:      "bg-sky-500/20 text-sky-300 border-sky-500/30",
  lance:         "bg-amber-500/20 text-amber-300 border-amber-500/30",
  en_cours:      "bg-violet-500/20 text-violet-300 border-violet-500/30",
  termine:       "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  annule:        "bg-red-500/20 text-red-300 border-red-500/30",
  propose:       "bg-sky-500/20 text-sky-300 border-sky-500/30",
  confirme:      "bg-amber-500/20 text-amber-300 border-amber-500/30",
  recu:          "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  partiellement_recu: "bg-orange-500/20 text-orange-300 border-orange-500/30",
  brouillon:     "bg-zinc-500/20 text-zinc-300 border-zinc-500/30",
  confirmee:     "bg-amber-500/20 text-amber-300 border-amber-500/30",
  livree:        "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  en_cours_livraison: "bg-violet-500/20 text-violet-300 border-violet-500/30",
  termine_cbn:   "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  erreur:        "bg-red-500/20 text-red-300 border-red-500/30",
  PF:            "bg-indigo-500/20 text-indigo-300 border-indigo-500/30",
  SF:            "bg-teal-500/20 text-teal-300 border-teal-500/30",
  MP:            "bg-orange-500/20 text-orange-300 border-orange-500/30",
};

export const Badge = ({ label }) => {
  const cls = statusColors[label] || "bg-zinc-500/20 text-zinc-300 border-zinc-500/30";

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${cls}`}>
      {label?.replace(/_/g, " ")}
    </span>
  );
};