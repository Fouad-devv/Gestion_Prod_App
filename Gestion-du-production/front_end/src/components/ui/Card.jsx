// src/components/ui/Card.jsx
import React from "react";

import { Icon, Icons } from "./Icons"; // adjust path to your Icons component

export const Card = ({ children, className = "" }) => (
  <div className={`bg-zinc-900 border border-zinc-800 rounded-xl ${className}`}>
    {children}
  </div>
);


export const KpiCard = ({ label, value, sub, color = "text-amber-400", icon }) => (
  <Card className="p-5 flex items-center gap-4">
    <div className={`w-12 h-12 rounded-xl flex items-center justify-center bg-zinc-800 ${color}`}>
      <Icon d={Icons[icon]} size={22} />
    </div>
    <div>
      <p className="text-2xl font-bold text-white font-mono">{value ?? "—"}</p>
      <p className="text-xs text-zinc-400 mt-0.5">{label}</p>
      {sub && <p className="text-xs text-zinc-500">{sub}</p>}
    </div>
  </Card>
);