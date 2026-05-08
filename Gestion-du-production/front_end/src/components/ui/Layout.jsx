import React from "react";
import { Card } from "./Card";
import { Btn } from "./Form";
import { Icon, Icons } from "./Icons";

export const PageHeader = ({ title, subtitle, action }) => (
  <div className="flex flex-wrap items-start justify-between gap-4 mb-6 pb-5 border-b border-zinc-800/60">
    <div>
      <h1
        className="text-xl font-bold text-white tracking-tight"
        style={{ fontFamily: "'Syne',sans-serif", letterSpacing: "-0.02em" }}
      >
        {title}
      </h1>
      {subtitle && (
        <p className="text-sm text-zinc-500 mt-1 font-normal">{subtitle}</p>
      )}
    </div>
    {action && <div className="flex items-center gap-2 flex-shrink-0">{action}</div>}
  </div>
);

export const Modal = ({ open, title, onClose, children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        className="relative z-10 w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col"
        style={{
          background: "linear-gradient(160deg,#13161e,#0e1117)",
          border: "1px solid rgba(255,255,255,0.09)",
          boxShadow: "0 32px 64px rgba(0,0,0,0.6)",
          maxHeight: "92svh",
        }}
      >
        <div
          className="flex items-center justify-between px-5 sm:px-6 py-4 flex-shrink-0"
          style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}
        >
          <h2
            className="text-base font-semibold text-white truncate pr-2"
            style={{ fontFamily: "'Syne',sans-serif", letterSpacing: "-0.01em" }}
          >
            {title}
          </h2>
          <Btn variant="ghost" size="xs" onClick={onClose}>
            <Icon d={Icons.close} size={16} />
          </Btn>
        </div>
        <div className="px-5 sm:px-6 py-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};
