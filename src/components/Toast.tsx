import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n/i18n';
import type { MessageKey } from '../i18n/en';
import { useSwipeToClose } from './gestures';

/**
 * One small toast at a time, floating just above the bottom menu: "Day
 * cleared · Undo", "Pinned to Quick log", or the update notice. It goes away
 * on its own after a few seconds (unless it's sticky), or when swiped down.
 */
export interface ToastAction {
  label: MessageKey;
  run: () => void | Promise<void>;
}
interface ToastState {
  id: number;
  message: string;
  action?: ToastAction;
  /** ms before it hides by itself; Infinity keeps it until acted on. */
  duration: number;
}

export const TOAST_MS = 5000;
let nextId = 1;
let current: ToastState | null = null;
const listeners = new Set<(t: ToastState | null) => void>();
const emit = () => listeners.forEach((l) => l(current));

export function showToast(message: string, options: { action?: ToastAction; duration?: number } = {}): void {
  current = { id: nextId++, message, action: options.action, duration: options.duration ?? TOAST_MS };
  emit();
}

/** A toast with an Undo button that runs `undo`. */
export function showUndo(message: string, undo: () => void | Promise<void>): void {
  showToast(message, { action: { label: 'toast.undo', run: undo } });
}

export function hideToast(id?: number): void {
  if (id !== undefined && current?.id !== id) return;
  current = null;
  emit();
}

export function Toaster() {
  const { t } = useI18n();
  const [toast, setToast] = useState<ToastState | null>(current);
  useEffect(() => {
    listeners.add(setToast);
    return () => void listeners.delete(setToast);
  }, []);

  useEffect(() => {
    if (!toast || !Number.isFinite(toast.duration)) return;
    const timer = window.setTimeout(() => hideToast(toast.id), toast.duration);
    return () => window.clearTimeout(timer);
  }, [toast]);

  if (!toast) return null;
  return <ToastPill key={toast.id} toast={toast} t={t} />;
}

function ToastPill({ toast, t }: { toast: ToastState; t: ReturnType<typeof useI18n>['t'] }) {
  const ref = useRef<HTMLDivElement>(null);
  useSwipeToClose(ref, () => hideToast(toast.id));
  return (
    <div
      ref={ref}
      role="status"
      aria-live="polite"
      data-testid="toast"
      className="glass glass-strong anim-peek fixed inset-x-0 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+4.75rem)] z-50 mx-auto flex w-max max-w-[calc(100%-2rem)] items-center gap-3 rounded-full py-2 pl-5 pr-2 text-sm font-semibold"
    >
      <span className="min-w-0">{toast.message}</span>
      {toast.action ? (
        <button
          type="button"
          onClick={() => {
            hideToast(toast.id);
            void toast.action!.run();
          }}
          className="shrink-0 rounded-full bg-white px-3 py-1 font-bold text-leaf-deep shadow-sm transition active:scale-95"
        >
          {t(toast.action.label)}
        </button>
      ) : (
        <span className="w-2" />
      )}
    </div>
  );
}
