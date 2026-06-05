import { useState, useEffect, createContext, useContext, ReactNode } from "react";

interface Toast {
  id: number;
  title: string;
  description?: string;
  type?: "success" | "error" | "info" | "warning";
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

export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = (toast: Omit<Toast, "id">) => {
    const id = toastId++;
    const newToast = { ...toast, id, duration: toast.duration || 3000 };
    setToasts(prev => [...prev, newToast]);
    
    setTimeout(() => {
      removeToast(id);
    }, newToast.duration);
  };

  const removeToast = (id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const success = (title: string, description?: string) => {
    addToast({ title, description, type: "success" });
  };

  const error = (title: string, description?: string) => {
    addToast({ title, description, type: "error" });
  };

  const info = (title: string, description?: string) => {
    addToast({ title, description, type: "info" });
  };

  const warning = (title: string, description?: string) => {
    addToast({ title, description, type: "warning" });
  };

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast, success, error, info, warning }}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 space-y-2">
        {toasts.map(toast => (
          <div
            key={toast.id}
            className={`p-4 rounded-lg shadow-lg max-w-sm ${
              toast.type === "success" ? "bg-green-500" :
              toast.type === "error" ? "bg-red-500" :
              toast.type === "warning" ? "bg-yellow-500" :
              "bg-blue-500"
            } text-white animate-slide-in`}
          >
            <h4 className="font-bold">{toast.title}</h4>
            {toast.description && <p className="text-sm mt-1">{toast.description}</p>}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

// دالة بسيطة للاستخدام البديل
export const toast = {
  success: (title: string, description?: string) => {
    const event = new CustomEvent("toast", { detail: { title, description, type: "success" } });
    window.dispatchEvent(event);
  },
  error: (title: string, description?: string) => {
    const event = new CustomEvent("toast", { detail: { title, description, type: "error" } });
    window.dispatchEvent(event);
  },
  info: (title: string, description?: string) => {
    const event = new CustomEvent("toast", { detail: { title, description, type: "info" } });
    window.dispatchEvent(event);
  },
  warning: (title: string, description?: string) => {
    const event = new CustomEvent("toast", { detail: { title, description, type: "warning" } });
    window.dispatchEvent(event);
  }
};

export default toast;