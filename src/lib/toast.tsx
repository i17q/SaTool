import { useState, useEffect, useCallback, createContext, useContext, ReactNode } from "react";

type ToastType = "success" | "error" | "info" | "warning";

interface Toast {
  id: number;
  title: string;
  description?: string;
  type?: ToastType;
  duration?: number;
}

interface ToastContextType {
  toasts: Toast[];
  addToast: (toast: Omit<Toast, "id">) => void;
  removeToast: (id: number) => void;
  success: (title: string, description?: string) => void;
  error: (title: string, description?: string) => void;
  info: (title: string, description?: string) => void;
  warning: (title: string, description?: string) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return context;
};

let toastId = 0;

const STYLES: Record<ToastType, { box: string; dot: string }> = {
  success: { box: "border-emerald-400/40 bg-emerald-950/90 text-emerald-50", dot: "bg-emerald-400" },
  error: { box: "border-rose-400/40 bg-rose-950/90 text-rose-50", dot: "bg-rose-400" },
  warning: { box: "border-amber-400/40 bg-amber-950/90 text-amber-50", dot: "bg-amber-400" },
  info: { box: "border-sky-400/40 bg-slate-900/90 text-sky-50", dot: "bg-sky-400" },
};

// Old code calls window.alert("✅ done") / alert("⚠️ ..."): pick the toast type from the message and drop the leading emoji.
const LEADING_SYMBOLS = /^[\s✅⚠❌ℹ❗⭐️\u{1F300}-\u{1FAFF}]+/u;
function fromAlertMessage(raw: unknown): Omit<Toast, "id"> {
  const text = String(raw ?? "");
  let type: ToastType = "info";
  if (/^\s*(✅|\u{1F389}|✨)/u.test(text)) type = "success";
  else if (/^\s*(❌|⛔|\u{1F6AB})/u.test(text)) type = "error";
  else if (/^\s*(⚠)/u.test(text)) type = "warning";
  const clean = text.replace(LEADING_SYMBOLS, "").trim() || text;
  return { title: clean, type };
}

export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const removeToast = useCallback((id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const addToast = useCallback((toast: Omit<Toast, "id">) => {
    const id = toastId++;
    const duration = toast.duration || (toast.type === "error" ? 6000 : 4500);
    setToasts(prev => [...prev.slice(-3), { ...toast, id, duration }]);
    setTimeout(() => removeToast(id), duration);
  }, [removeToast]);

  const success = (title: string, description?: string) => addToast({ title, description, type: "success" });
  const error = (title: string, description?: string) => addToast({ title, description, type: "error" });
  const info = (title: string, description?: string) => addToast({ title, description, type: "info" });
  const warning = (title: string, description?: string) => addToast({ title, description, type: "warning" });

  // The imperative `toast.*` helper below dispatches a "toast" event: listen for it so those calls show up.
  useEffect(() => {
    const onEvent = (e: Event) => {
      const detail = (e as CustomEvent<Omit<Toast, "id">>).detail;
      if (detail && detail.title) addToast(detail);
    };
    window.addEventListener("toast", onEvent);
    return () => window.removeEventListener("toast", onEvent);
  }, [addToast]);

  // Route every remaining native alert() in the app through the same toast UI.
  useEffect(() => {
    const nativeAlert = window.alert;
    window.alert = (message?: unknown) => addToast(fromAlertMessage(message));
    return () => { window.alert = nativeAlert; };
  }, [addToast]);

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast, success, error, info, warning }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[100] flex flex-col items-center gap-2 px-4 pt-4"
        style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}
      >
        {toasts.map(toast => {
          const style = STYLES[toast.type || "info"];
          return (
            <div
              key={toast.id}
              role={toast.type === "error" ? "alert" : "status"}
              className={`sat-toast pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border px-4 py-3 shadow-xl backdrop-blur ${style.box}`}
            >
              <span aria-hidden="true" className={`mt-1.5 h-2.5 w-2.5 flex-shrink-0 rounded-full ${style.dot}`} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold leading-snug">{toast.title}</p>
                {toast.description && <p className="mt-1 text-xs leading-relaxed opacity-85">{toast.description}</p>}
              </div>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                aria-label="Close"
                className="-m-1 flex-shrink-0 rounded-md p-1 text-base leading-none opacity-70 hover:opacity-100"
              >
                ×
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

// دالة بسيطة للاستخدام البديل
export const toast = {
  success: (title: string, description?: string) => {
    window.dispatchEvent(new CustomEvent("toast", { detail: { title, description, type: "success" } }));
  },
  error: (title: string, description?: string) => {
    window.dispatchEvent(new CustomEvent("toast", { detail: { title, description, type: "error" } }));
  },
  info: (title: string, description?: string) => {
    window.dispatchEvent(new CustomEvent("toast", { detail: { title, description, type: "info" } }));
  },
  warning: (title: string, description?: string) => {
    window.dispatchEvent(new CustomEvent("toast", { detail: { title, description, type: "warning" } }));
  }
};

export default toast;
