// src/components/ui/Layout.jsx
import React from "react";
import {  Card } from "./Card";
import { Btn } from "./Form"; // adjust import
import { Icon, Icons } from "./Icons"; // adjust import

export const PageHeader = ({ title, subtitle, action }) => (
  <div className="flex items-center justify-between mb-6">
    <div>
      <h1 className="text-xl font-bold text-white tracking-tight">{title}</h1>
      {subtitle && <p className="text-sm text-zinc-500 mt-0.5">{subtitle}</p>}
    </div>
    {action}
  </div>
);

export const Modal = ({ open, title, onClose, children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <Card className="relative z-10 w-full max-w-lg p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold text-white">{title}</h2>
          <Btn variant="ghost" size="xs" onClick={onClose}>
            <Icon d={Icons.close} size={16} />
          </Btn>
        </div>
        {children}
      </Card>
    </div>
  );
};