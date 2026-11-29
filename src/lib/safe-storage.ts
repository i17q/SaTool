// Read JSON from localStorage without ever throwing; falls back when missing, corrupt or the wrong shape.
export function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw == null) return fallback;
    const v = JSON.parse(raw);
    if (Array.isArray(fallback)) return (Array.isArray(v) ? v : fallback) as T;
    if (fallback !== null && typeof fallback === "object") {
      return (v && typeof v === "object" && !Array.isArray(v) ? v : fallback) as T;
    }
    return (v ?? fallback) as T;
  } catch {
    return fallback;
  }
}

// Parse a JSON string that may be corrupt; falls back when invalid or the wrong shape.
export function parseOr<T>(raw: string | null | undefined, fallback: T): T {
  try {
    if (raw == null) return fallback;
    const v = JSON.parse(raw);
    if (Array.isArray(fallback)) return (Array.isArray(v) ? v : fallback) as T;
    if (fallback !== null && typeof fallback === "object") {
      return (v && typeof v === "object" && !Array.isArray(v) ? v : fallback) as T;
    }
    return (v ?? fallback) as T;
  } catch {
    return fallback;
  }
}
