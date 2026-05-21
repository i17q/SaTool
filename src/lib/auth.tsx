import React, { createContext, useContext, useEffect, useState } from "react";

export type User = {
  id: number;
  username: string;
  displayName: string;
  role: "user" | "admin";
  points: number;
  createdAt: string;
};

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<boolean>;
  register: (username: string, password: string, displayName: string) => Promise<boolean>;
  logout: () => void;
  addPoints: (amount: number) => void;
  removePoints: (amount: number) => boolean;
  transferPoints: (toUserId: number, amount: number) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | null>(null);

const ADMIN_USER: User = {
  id: 1,
  username: "admin",
  displayName: "المدير",
  role: "admin",
  points: 9999,
  createdAt: new Date().toISOString(),
};
const ADMIN_PASSWORD = "admin123";

const initializeUsers = () => {
  const existing = localStorage.getItem("satool_users");
  if (!existing) {
    localStorage.setItem("satool_users", JSON.stringify([ADMIN_USER]));
  } else {
    const users = JSON.parse(existing);
    let updated = false;
    const fixedUsers = users.map((u: any) => {
      if (typeof u.points !== 'number' || isNaN(u.points)) {
        updated = true;
        return { ...u, points: u.points || 100 };
      }
      return u;
    });
    if (updated) {
      localStorage.setItem("satool_users", JSON.stringify(fixedUsers));
    }
  }
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    initializeUsers();
    const storedUser = localStorage.getItem("satool_user");
    if (storedUser) {
      const parsedUser = JSON.parse(storedUser);
      if (typeof parsedUser.points !== 'number' || isNaN(parsedUser.points)) {
        parsedUser.points = 100;
      }
      setUser(parsedUser);
    }
    setIsLoading(false);
  }, []);

  const login = async (username: string, password: string): Promise<boolean> => {
    if (username === ADMIN_USER.username && password === ADMIN_PASSWORD) {
      setUser(ADMIN_USER);
      localStorage.setItem("satool_user", JSON.stringify(ADMIN_USER));
      return true;
    }

    const users = JSON.parse(localStorage.getItem("satool_users") || "[]");
    const foundUser = users.find((u: any) => u.username === username && u.password === password);
    if (foundUser) {
      const { password: _, ...userWithoutPassword } = foundUser;
      if (typeof userWithoutPassword.points !== 'number' || isNaN(userWithoutPassword.points)) {
        userWithoutPassword.points = 100;
      }
      setUser(userWithoutPassword);
      localStorage.setItem("satool_user", JSON.stringify(userWithoutPassword));
      return true;
    }
    return false;
  };

  const register = async (username: string, password: string, displayName: string): Promise<boolean> => {
    const users = JSON.parse(localStorage.getItem("satool_users") || "[]");
    
    if (users.some((u: any) => u.username === username)) {
      return false;
    }

    const newUser = {
      id: Date.now(),
      username,
      password,
      displayName: displayName || username,
      role: "user" as const,
      points: 100,
      createdAt: new Date().toISOString(),
    };
    users.push(newUser);
    localStorage.setItem("satool_users", JSON.stringify(users));
    
    const { password: _, ...userWithoutPassword } = newUser;
    setUser(userWithoutPassword);
    localStorage.setItem("satool_user", JSON.stringify(userWithoutPassword));
    return true;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("satool_user");
  };

  const addPoints = (amount: number) => {
    if (!user) return;
    
    const currentPoints = typeof user.points === 'number' && !isNaN(user.points) ? user.points : 0;
    const newPoints = currentPoints + amount;
    const updatedUser = { ...user, points: newPoints };
    setUser(updatedUser);
    localStorage.setItem("satool_user", JSON.stringify(updatedUser));

    const users = JSON.parse(localStorage.getItem("satool_users") || "[]");
    const index = users.findIndex((u: any) => u.id === user.id);
    if (index !== -1) {
      users[index].points = newPoints;
      localStorage.setItem("satool_users", JSON.stringify(users));
    }
  };

  const removePoints = (amount: number): boolean => {
    if (!user) return false;
    
    const currentPoints = typeof user.points === 'number' && !isNaN(user.points) ? user.points : 0;
    if (currentPoints < amount) return false;
    const newPoints = currentPoints - amount;
    const updatedUser = { ...user, points: newPoints };
    setUser(updatedUser);
    localStorage.setItem("satool_user", JSON.stringify(updatedUser));

    const users = JSON.parse(localStorage.getItem("satool_users") || "[]");
    const index = users.findIndex((u: any) => u.id === user.id);
    if (index !== -1) {
      users[index].points = newPoints;
      localStorage.setItem("satool_users", JSON.stringify(users));
    }
    return true;
  };

  const transferPoints = async (toUserId: number, amount: number): Promise<boolean> => {
    if (!user) return false;
    
    const users = JSON.parse(localStorage.getItem("satool_users") || "[]");
    const fromUser = users.find((u: any) => u.id === user.id);
    const toUser = users.find((u: any) => u.id === toUserId);
    
    if (!toUser) return false;
    if (fromUser.points < amount) return false;
    
    const updatedUsers = users.map((u: any) => {
      if (u.id === user.id) {
        return { ...u, points: (u.points || 0) - amount };
      }
      if (u.id === toUserId) {
        return { ...u, points: (u.points || 0) + amount };
      }
      return u;
    });
    
    localStorage.setItem("satool_users", JSON.stringify(updatedUsers));
    
    const updatedCurrentUser = updatedUsers.find((u: any) => u.id === user.id);
    const { password: _, ...safeUser } = updatedCurrentUser;
    setUser(safeUser);
    localStorage.setItem("satool_user", JSON.stringify(safeUser));
    
    return true;
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout, addPoints, removePoints, transferPoints }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
};
