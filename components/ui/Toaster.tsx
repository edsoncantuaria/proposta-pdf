"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

export interface ToastInput {
  message: string;
  kind?: "ok" | "err";
  undo?: () => Promise<void> | void;
}
interface Toast extends ToastInput {
  id: number;
}

const Ctx = createContext<(t: ToastInput) => void>(() => {});
export const useToast = () => useContext(Ctx);

let seq = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const push = useCallback(
    (t: ToastInput) => {
      const id = ++seq;
      setToasts((x) => [...x.slice(-2), { ...t, id }]);
      setTimeout(() => dismiss(id), t.undo ? 9000 : 6000);
    },
    [dismiss],
  );
  const value = useMemo(() => push, [push]);
  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast${t.kind === "err" ? " err" : ""}`}>
            <span>{t.message}</span>
            {t.undo && (
              <button
                type="button"
                onClick={async () => {
                  dismiss(t.id);
                  await t.undo!();
                }}
              >
                Desfazer
              </button>
            )}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
