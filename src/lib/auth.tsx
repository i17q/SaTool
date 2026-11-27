import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface User {
  id: number;
  username: string;
  email?: string;
  role: string;
  points: number;
  displayName: string;
  specializations?: string[];
  createdAt?: string;
}

interface AuthContextType {
  login: (username: string, password: string) => Promise<boolean>;
  register: (username: string, password: string, displayName?: string, email?: string, specializations?: string[]) => Promise<boolean>;
  logout: () => void;
  addPoints: (amount: number) => Promise<boolean>;
  removePoints: (amount: number) => Promise<boolean>;
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

const DEFAULT_USERS = [
  { id: 1, username: 'admin', password: 'admin123', email: 'admin@satool.com', role: 'admin', points: 999999, displayName: 'Administrator' },
  { id: 2, username: 'user', password: 'user123', email: 'user@example.com', role: 'user', points: 100, displayName: 'Regular User' }
];

const RESERVED_USERNAMES = ['admin', 'administrator', 'root', 'superuser', 'moderator'];

const initUsers = () => {
  if (!localStorage.getItem('app_users')) {
    localStorage.setItem('app_users', JSON.stringify(DEFAULT_USERS));
  }
};

const login = async (username: string, password: string): Promise<boolean> => {
  initUsers();
  const users = JSON.parse(localStorage.getItem('app_users') || '[]');
  const user = users.find((u: any) => u.username === username && u.password === password);
  
  if (user) {
    const savedPoints = localStorage.getItem(`user_points_${user.id}`);
    if (savedPoints) {
      user.points = parseInt(savedPoints);
    }
    const { password, ...safeUser } = user;
    localStorage.setItem('app_user', JSON.stringify(safeUser));
    return true;
  }
  return false;
};

const register = async (
  username: string, 
  password: string, 
  displayName?: string,
  email?: string,
  specializations?: string[]
): Promise<boolean> => {
  initUsers();
  
  const lowerUsername = username.toLowerCase();
  if (RESERVED_USERNAMES.includes(lowerUsername)) {
    return false;
  }
  
  const users = JSON.parse(localStorage.getItem('app_users') || '[]');
  
  if (users.find((u: any) => u.username.toLowerCase() === lowerUsername)) {
    return false;
  }
  
  if (email && users.find((u: any) => u.email === email)) {
    return false;
  }
  
  const newUser = {
    id: Date.now(),
    username,
    password,
    email: email || '',
    role: 'user',
    points: 100,
    displayName: displayName || username,
    specializations: specializations || [],
    createdAt: new Date().toISOString()
  };
  
  users.push(newUser);
  localStorage.setItem('app_users', JSON.stringify(users));
  localStorage.setItem(`user_points_${newUser.id}`, '100');
  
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
      const user = JSON.parse(userStr);
      const savedPoints = localStorage.getItem(`user_points_${user.id}`);
      if (savedPoints) {
        user.points = parseInt(savedPoints);
      }
      return user;
    } catch {
      return null;
    }
  }
  return null;
};

const addPoints = async (amount: number): Promise<boolean> => {
  const currentUser = getUser();
  if (!currentUser) return false;
  
  const currentPoints = parseInt(localStorage.getItem(`user_points_${currentUser.id}`) || "0");
  const newPoints = currentPoints + amount;
  
  localStorage.setItem(`user_points_${currentUser.id}`, newPoints.toString());
  
  const allUsers = JSON.parse(localStorage.getItem('app_users') || '[]');
  const userIndex = allUsers.findIndex((u: any) => u.id === currentUser.id);
  if (userIndex !== -1) {
    allUsers[userIndex].points = newPoints;
    localStorage.setItem('app_users', JSON.stringify(allUsers));
  }
  
  const updatedUser = { ...currentUser, points: newPoints };
  localStorage.setItem('app_user', JSON.stringify(updatedUser));
  
  return true;
};

const removePoints = async (amount: number): Promise<boolean> => {
  const currentUser = getUser();
  if (!currentUser) return false;
  
  const currentPoints = parseInt(localStorage.getItem(`user_points_${currentUser.id}`) || "0");
  const newPoints = Math.max(0, currentPoints - amount);
  
  localStorage.setItem(`user_points_${currentUser.id}`, newPoints.toString());
  
  const allUsers = JSON.parse(localStorage.getItem('app_users') || '[]');
  const userIndex = allUsers.findIndex((u: any) => u.id === currentUser.id);
  if (userIndex !== -1) {
    allUsers[userIndex].points = newPoints;
    localStorage.setItem('app_users', JSON.stringify(allUsers));
  }
  
  const updatedUser = { ...currentUser, points: newPoints };
  localStorage.setItem('app_user', JSON.stringify(updatedUser));
  
  return true;
};

const isAuthenticated = (): boolean => {
  return getUser() !== null;
};

// ===== السياق والمزود =====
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

  useEffect(() => {
    const interval = setInterval(() => {
      if (user) {
        const updatedUser = getUser();
        if (updatedUser && updatedUser.points !== user.points) {
          setUser(updatedUser);
        }
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [user]);

  return (
    <AuthContext.Provider
      value={{
        login,
        register,
        logout,
        addPoints,
        removePoints,
        user,
        isAuthenticated: isAuthenticated(),
        isLoading: false
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// ===== الخطوة السحرية: تصدير useAuth =====
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};