// src/components/ui/Form.jsx
import React from "react";

export const Btn = ({ children, onClick, variant = "primary", size = "sm", disabled = false, className = "" }) => {
  const base =
    "inline-flex items-center gap-1.5 font-medium rounded-lg transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed";
  const sizes = {
    xs: "px-2.5 py-1 text-xs",
    sm: "px-3.5 py-1.5 text-sm",
    md: "px-5 py-2.5 text-sm",
  };
  const variants = {
    primary: "bg-amber-500 hover:bg-amber-400 text-zinc-950",
    secondary: "bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700",
    danger: "bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30",
    success: "bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/30",
    ghost: "hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200",
  };
  return (
    <button onClick={onClick} disabled={disabled} className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}>
      {children}
    </button>
  );
};

export const Input = ({ label, ...props }) => (
  <div className="flex flex-col gap-1">
    {label && <label className="text-xs font-medium text-zinc-400">{label}</label>}
    <input
      {...props}
      className="bg-zinc-800 border border-zinc-700 text-zinc-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500 transition-colors placeholder-zinc-600"
    />
  </div>
);

export const Select = ({ label, children, ...props }) => (
  <div className="flex flex-col gap-1">
    {label && <label className="text-xs font-medium text-zinc-400">{label}</label>}
    <select
      {...props}
      className="bg-zinc-800 border border-zinc-700 text-zinc-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500 transition-colors"
    >
      {children}
    </select>
  </div>
);