import { setActivityUser } from "./activity";
import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { api, ApiError, errorMessage, getToken, setToken, setUnauthorizedHandler } from './api';
import { hydrate, refreshDirectory, setBalance, stopSync, applyGifts, startConfigSync } from './server-sync';

interface User {
  id: number;
  username: string;
  email?: string;
  role: string;
  points: number;
  displayName: string;
  specializations?: string[];
  createdAt?: string;
  avatarV?: number;
  bio?: string;
  privacy?: "public" | "members" | "private";
  showActivity?: boolean;
}

interface AuthContextType {
  login: (username: string, password: string, code?: string) => Promise<boolean>;
  register: (username: string, password: string, displayName?: string, email?: string, specializations?: string[]) => Promise<boolean>;
  verifyEmail: (email: string, code: string) => Promise<boolean>;
  logout: () => void;
  addPoints: (amount: number) => Promise<boolean>;
  removePoints: (amount: number) => Promise<boolean>;
  refreshUser: () => Promise<void>;
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}


let lastError = '';
let lastCode = '';
let pendingVerify = ''; // set when sign-up or sign-in needs the emailed code
export const getPendingVerify = () => pendingVerify;
export const getAuthError = () => lastError;
export const getAuthErrorCode = () => lastCode;

const toLocalUser = (u: User): User => u;

const cacheUser = (u: User) => {
  localStorage.setItem('app_user', JSON.stringify(u));
};

const getUser = (): User | null => {
  try {
    const raw = localStorage.getItem('app_user');
    if (!raw) return null;
    const user = JSON.parse(raw);
    const saved = localStorage.getItem(`user_points_${user.id}`);
    if (saved) user.points = parseInt(saved);
    return user;
  } catch {
    return null;
  }
};

// Shown only when there is no cached profile and the server must answer first (e.g. the API is waking up).
function BootScreen() {
  const [slow, setSlow] = useState(false);
  useEffect(() => { const t = setTimeout(() => setSlow(true), 4000); return () => clearTimeout(t); }, []);
  return (
    <div id="boot" dir="rtl" role="status" aria-live="polite">
      <img src="/icon.png" alt="" />
      <div className="bar"><i /></div>
      <p style={{ margin: 0, fontSize: 14, minHeight: 20, opacity: slow ? 1 : 0, transition: 'opacity .3s' }}>الخادم يستيقظ، قد يستغرق الأمر حتى دقيقة في أول زيارة</p>
    </div>
  );
}

// ===== السياق والمزود =====
const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  // A returning user is shown the app at once from the cached profile; the session is verified in the background.
  // The server still decides everything (a bad token is dropped on the first 401).
  const [user, setUser] = useState<User | null>(() => (getToken() ? getUser() : null));
  const [isLoading, setIsLoading] = useState<boolean>(() => !!getToken() && !getUser());

  const startSession = useCallback(async (u: User) => {
    setActivityUser(u.id);
    await hydrate(u.id, (p) => setUser((cur) => (cur ? { ...cur, points: p } : cur)));
    cacheUser(u);
    setBalance(u.points);
    setUser(toLocalUser(u));
    // the rest is not needed to show the page
    void refreshDirectory().catch(() => {});
    void applyGifts(u.id).catch(() => {}); void import('./economy').then((m) => m.syncPlan(u.id));
  }, []);

  const endSession = useCallback(() => {
    setToken(null);
    setActivityUser(null);
    stopSync();
    setUser(null);
  }, []);

  // Restore the session on page load.
  useEffect(() => { startConfigSync(); }, []);

  useEffect(() => {
    setUnauthorizedHandler(endSession);
    const token = getToken();
    if (!token) { setIsLoading(false); return; }
    (async () => {
      try {
        const { user: u } = await api<{ user: User }>('GET', '/api/auth/me');
        await startSession(u);
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) endSession();
      } finally {
        setIsLoading(false);
      }
    })();
    return () => setUnauthorizedHandler(null);
  }, [startSession, endSession]);

  // Keep role/points/directory fresh.
  useEffect(() => {
    if (!user) return;
    const id = setInterval(async () => {
      try {
        const { user: u } = await api<{ user: User }>('GET', '/api/auth/me');
        setBalance(u.points);
        setUser((cur) => (cur ? { ...cur, ...u } : cur));
        cacheUser(u);
        await refreshDirectory();
        await applyGifts(u.id); void import('./economy').then((m) => m.syncPlan(u.id));
      } catch { /* offline or logged out */ }
    }, 30000);
    return () => clearInterval(id);
  }, [user?.id]);

  // Reflect local balance changes made elsewhere in the app.
  useEffect(() => {
    if (!user) return;
    const id = setInterval(() => {
      const updated = getUser();
      if (updated && updated.points !== user.points) setUser((cur) => (cur ? { ...cur, points: updated.points } : cur));
    }, 1000);
    return () => clearInterval(id);
  }, [user]);

  const login = async (username: string, password: string, code?: string): Promise<boolean> => {
    lastError = ''; lastCode = ''; pendingVerify = '';
    try {
      const r = await api<{ token: string; user: User }>('POST', '/api/auth/login', { username, password, ...(code ? { code } : {}) });
      setToken(r.token);
      await startSession(r.user);
      return true;
    } catch (e) {
      lastError = errorMessage(e); lastCode = e instanceof ApiError ? e.code : '';
      if (lastCode === 'email_not_verified') pendingVerify = (e instanceof ApiError && e.data?.email) || '1';
      return false;
    }
  };

  const register = async (
    username: string, password: string, displayName?: string, email?: string, specializations?: string[]
  ): Promise<boolean> => {
    lastError = ''; pendingVerify = '';
    try {
      const r = await api<{ token?: string; user?: User; verify?: boolean; email?: string }>('POST', '/api/auth/register', { username, password, displayName, email, specializations });
      if (r.verify) { pendingVerify = r.email || email || ''; return false; } // the account exists; the code comes next
      setToken(r.token!);
      await startSession(r.user!);
      return true;
    } catch (e) {
      lastError = errorMessage(e);
      return false;
    }
  };

  const verifyEmail = async (email: string, code: string): Promise<boolean> => {
    lastError = '';
    try {
      const r = await api<{ token: string; user: User }>('POST', '/api/auth/verify-email', { email, code });
      setToken(r.token);
      await startSession(r.user);
      return true;
    } catch (e) {
      lastError = errorMessage(e);
      return false;
    }
  };

  const changePoints = async (delta: number): Promise<boolean> => {
    if (!user) return false;
    try {
      const r = await api<{ points: number }>('POST', '/api/points/delta', { delta, reason: 'app' });
      setBalance(r.points);
      return true;
    } catch {
      return false;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        login,
        register,
        verifyEmail,
        logout: endSession,
        refreshUser: async () => {
          try {
            const { user: u } = await api<{ user: User }>('GET', '/api/auth/me');
            setUser((cur) => (cur ? { ...cur, ...u } : cur));
            cacheUser(u);
          } catch { /* offline */ }
        },
        addPoints: (amount: number) => changePoints(Math.abs(amount)),
        removePoints: (amount: number) => changePoints(-Math.abs(amount)),
        user,
        isAuthenticated: user !== null,
        isLoading,
      }}
    >
      {isLoading ? <BootScreen /> : children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
