// نظام الإشعارات (Toast)
let toastId = 0;
const listeners: Set<(toast: any) => void> = new Set();

export interface Toast {
  id: number;
  title: string;
  description?: string;
  type?: "success" | "error" | "info" | "warning";
  duration?: number;
}

export const toast = {
  show: (props: Omit<Toast, "id">) => {
    const id = toastId++;
    const newToast = { ...props, id, duration: props.duration || 3000 };
    listeners.forEach(listener => listener(newToast));
    return id;
  },
  success: (title: string, description?: string) => {
    return toast.show({ title, description, type: "success" });
  },
  error: (title: string, description?: string) => {
    return toast.show({ title, description, type: "error" });
  },
  info: (title: string, description?: string) => {
    return toast.show({ title, description, type: "info" });
  },
  warning: (title: string, description?: string) => {
    return toast.show({ title, description, type: "warning" });
  },
  subscribe: (listener: (toast: Toast) => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }
};

export default toast;