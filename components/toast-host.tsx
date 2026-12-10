"use client";

import { X } from "lucide-react";
import { useWorkspace } from "./workspace-provider";

export function ToastHost() {
  const { toast, dismissToast } = useWorkspace();
  if (!toast) return null;
  return (
    <div className={`toast toast-${toast.tone}`} role="status" aria-live="polite">
      <span>{toast.message}</span>
      {toast.actionLabel && toast.onAction ? (
        <button
          className="toast-action"
          onClick={() => {
            toast.onAction?.();
            dismissToast();
          }}
        >
          {toast.actionLabel}
        </button>
      ) : null}
      <button className="icon-btn toast-close" onClick={dismissToast} aria-label="Dismiss notification">
        <X size={15} />
      </button>
    </div>
  );
}
