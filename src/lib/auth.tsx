import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface User {
  id: number;
  username: string;
  role: string;
  points: number;
  displayName: string;
}

interface AuthContextType {
  login: (username: string, password: string) => Promise<boolean>;
  register: (username: string, password: string, displayName?: string) => Promise<boolean>;
  logout: () => void;
  user: User | null;
  isAuthenticated: boolean;
}

// المستخدمون الافتراضيون - admin واحد فقط لا يمكن تسجيله
const DEFAULT_USERS = [
  { id: 1, username: 'admin', password: 'admin123', role: 'admin', points: 999999, displayName: 'Administrator' }
];

// الأسماء المحجوزة (لا يمكن التسجيل بها)
const RESERVED_USERNAMES = ['admin', 'administrator', 'root', 'superuser', 'moderator'];

// تهيئة localStorage
const initUsers = () => {
  if (!localStorage.getItem('app_users')) {
    localStorage.setItem('app_users', JSON.stringify(DEFAULT_USERS));
  }
};

// تسجيل الدخول
const login = async (username: string, password: string): Promise<boolean> => {
  initUsers();
  const users = JSON.parse(localStorage.getItem('app_users') || '[]');
  const user = users.find((u: any) => u.username === username && u.password === password);
  
  if (user) {
    const { password, ...safeUser } = user;
    localStorage.setItem('app_user', JSON.stringify(safeUser));
    return true;
  }
  return false;
};

// إنشاء حساب جديد - يمنع إنشاء حساب admin أو أسماء محجوزة
const register = async (username: string, password: string, displayName?: string): Promise<boolean> => {
  initUsers();
  
  // التحقق من الأسماء المحجوزة
  const lowerUsername = username.toLowerCase();
  if (RESERVED_USERNAMES.includes(lowerUsername)) {
    console.log('Cannot register with reserved username:', username);
    return false;
  }
  
  const users = JSON.parse(localStorage.getItem('app_users') || '[]');
  
  // التحقق إذا المستخدم موجود
  if (users.find((u: any) => u.username.toLowerCase() === lowerUsername)) {
    console.log('Username already exists:', username);
    return false;
  }
  
  // إنشاء مستخدم جديد - دائماً role = 'user'
  const newUser = {
    id: Date.now(),
    username,
    password,
    role: 'user',  //强制执行 user role، لا يمكن أن يصبح admin
    points: 100,
    displayName: displayName || username
  };
  
  users.push(newUser);
  localStorage.setItem('app_users', JSON.stringify(users));
  
  // تسجيل الدخول تلقائياً
  const { password: _, ...safeUser } = newUser;
  localStorage.setItem('app_user', JSON.stringify(safeUser));
  
  console.log('New user registered:', username, 'as role: user');
  return true;
};

// تسجيل الخروج
const logout = (): void => {
  localStorage.removeItem('app_user');
};

// الحصول على المستخدم الحالي
const getUser = (): User | null => {
  const userStr = localStorage.getItem('app_user');
  if (userStr) {
    try {
      return JSON.parse(userStr);
    } catch {
      return null;
    }
  }
  return null;
};

// التحقق من المصادقة
const isAuthenticated = (): boolean => {
  return getUser() !== null;
};

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(getUser());

  useEffect(() => {
    const handleStorageChange = () => {
      setUser(getUser());
    };
    
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        login,
        register,
        logout,
        user,
        isAuthenticated: isAuthenticated()
      }}
    >
      {children}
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