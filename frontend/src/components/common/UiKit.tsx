"use client";

import React from "react";

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";

export function Button({
  variant = "primary",
  className = "",
  type = "button",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  const variantMap: Record<ButtonVariant, string> = {
    primary: "bg-[#2563EB] text-white hover:bg-[#1D4ED8] border-transparent",
    secondary: "bg-white text-slate-700 hover:bg-slate-50 border-slate-300",
    danger: "bg-[#DC2626] text-white hover:bg-red-700 border-transparent",
    ghost: "bg-transparent text-slate-600 hover:bg-slate-100 border-transparent",
  };

  return (
    <button
      type={type}
      {...props}
      className={`inline-flex items-center justify-center rounded-lg border px-3.5 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${variantMap[variant]} ${className}`}
    />
  );
}

export function Toast({
  message,
  tone = "info",
}: {
  message: string | null;
  tone?: "info" | "success" | "error";
}) {
  if (!message) return null;
  const toneClass =
    tone === "success"
      ? "border-green-300 bg-green-50 text-green-800"
      : tone === "error"
        ? "border-red-300 bg-red-50 text-red-800"
        : "border-slate-300 bg-white text-slate-800";

  return (
    <div
      role="status"
      className={`fixed right-5 bottom-5 z-50 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${toneClass}`}
    >
      {message}
    </div>
  );
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmText = "삭제",
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmText?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="w-full max-w-sm space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <h3 className="text-base font-semibold text-slate-900">{title}</h3>
        <p className="text-sm text-slate-600">{description}</p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onCancel}>
            취소
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            {confirmText}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function CardSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="animate-pulse space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
      <div className="h-5 w-1/3 rounded bg-slate-200" />
      {Array.from({ length: lines }).map((_, idx) => (
        <div key={idx} className="h-4 w-full rounded bg-slate-100" />
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      <p className="text-sm font-semibold text-slate-800">{title}</p>
      <p className="mt-1 text-xs text-slate-500">{description}</p>
      {actionLabel && onAction && (
        <Button variant="secondary" className="mt-4" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}