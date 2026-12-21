"use client";

import React from "react";

export function Toast({ message, tone = "info" }: { message: string | null; tone?: "info" | "success" | "error" }) {
  if (!message) return null;
  const toneClass =
    tone === "success"
      ? "border-green-300 bg-green-50 text-green-800"
      : tone === "error"
        ? "border-red-300 bg-red-50 text-red-800"
        : "border-slate-300 bg-white text-slate-800";

  return (
    <div className={`fixed right-5 bottom-5 z-50 rounded-lg border px-4 py-3 text-sm shadow-lg ${toneClass}`}>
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
      <div className="w-full max-w-sm space-y-4 rounded-xl bg-white p-6 shadow-xl">
        <h3 className="text-base font-semibold text-slate-900">{title}</h3>
        <p className="text-sm text-slate-600">{description}</p>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="rounded-lg border px-3 py-1.5 text-sm">
            취소
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700"
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

export function CardSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="animate-pulse space-y-3 rounded-xl border bg-white p-6">
      <div className="h-5 w-1/3 rounded bg-slate-200" />
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className="h-4 w-full rounded bg-slate-100" />
      ))}
    </div>
  );
}