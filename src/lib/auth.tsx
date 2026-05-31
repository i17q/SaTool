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
  logout: () => void;
  user: User | null;
  isAuthenticated: boolean;
}

// بيانات المستخدمين الثابتة
const USERS = [
  { id: 1, username: 'admin', password: 'admin123', role: 'admin', points: 999999, displayName: 'Administrator' },
  { id: 2, username: 'user', password: 'user123', role: 'user', points: 100, displayName: 'Regular User' }
];

const login = async (username: string, password: string): Promise<boolean> => {
  console.log('Login function called with:', username, password);
  
  // البحث عن المستخدم
  const user = USERS.find(u => u.username === username && u.password === password);
  
  console.log('Found user:', user);
  
  if (user) {
    // حفظ بيانات المستخدم بدون كلمة المرور
    const { password, ...safeUser } = user;
    localStorage.setItem('user', JSON.stringify(safeUser));
    console.log('User saved to localStorage');
    return true;
  }
  
  console.log('Invalid credentials');
  return false;
};

const logout = (): void => {
  localStorage.removeItem('user');
};

const getUser = (): User | null => {
  const userStr = localStorage.getItem('user');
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
    // الاستماع للتغييرات في localStorage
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