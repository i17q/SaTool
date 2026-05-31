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

// دالة تشفير بسيطة (Base64 + عكس النص)
const encrypt = (text: string): string => {
  return btoa(text.split('').reverse().join(''));
};

// دالة فك التشفير
const decrypt = (encrypted: string): string => {
  return atob(encrypted).split('').reverse().join('');
};

// المستخدمون الافتراضيون - مع تشفير كلمة المرور
const DEFAULT_USERS = [
  { id: 1, username: 'admin', password: encrypt('Saeed@Alkaabi'), role: 'admin', points: 999999, displayName: 'Administrator' }
];

// الأسماء المحجوزة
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
  
  const user = users.find((u: any) => {
    const decryptedPassword = decrypt(u.password);
    return u.username === username && decryptedPassword === password;
  });
  
  if (user) {
    const { password, ...safeUser } = user;
    localStorage.setItem('app_user', JSON.stringify(safeUser));
    return true;
  }
  return false;
};

// إنشاء حساب جديد
const register = async (username: string, password: string, displayName?: string): Promise<boolean> => {
  initUsers();
  
  const lowerUsername = username.toLowerCase();
  if (RESERVED_USERNAMES.includes(lowerUsername)) {
    return false;
  }
  
  const users = JSON.parse(localStorage.getItem('app_users') || '[]');
  
  if (users.find((u: any) => u.username.toLowerCase() === lowerUsername)) {
    return false;
  }
  
  // تشفير كلمة المرور قبل التخزين
  const encryptedPassword = encrypt(password);
  
  const newUser = {
    id: Date.now(),
    username,
    password: encryptedPassword,
    role: 'user',
    points: 100,
    displayName: displayName || username
  };
  
  users.push(newUser);
  localStorage.setItem('app_users', JSON.stringify(users));
  
  const { password: _, ...safeUser } = newUser;
  localStorage.setItem('app_user', JSON.stringify(safeUser));
  
  return true;
};

const logout = (): void => {
  localStorage.removeItem('app_user');
};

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