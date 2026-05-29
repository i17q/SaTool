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
  addPoints: (amount: number) => Promise<boolean>;
  removePoints: (amount: number) => Promise<boolean>;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3002";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // تحميل المستخدم من localStorage (مؤقت حتى نكمل الربط)
  useEffect(() => {
    const storedUser = localStorage.getItem("satool_user");
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    setIsLoading(false);
  }, []);

  const register = async (username: string, password: string, displayName: string): Promise<boolean> => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, displayName })
      });
      const data = await response.json();
      if (data.success) {
        setUser(data.user);
        localStorage.setItem("satool_user", JSON.stringify(data.user));
        return true;
      }
      return false;
    } catch (error) {
      console.error("Register error:", error);
      return false;
    }
  };

  const login = async (username: string, password: string): Promise<boolean> => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });
      const data = await response.json();
      if (data.success) {
        setUser(data.user);
        localStorage.setItem("satool_user", JSON.stringify(data.user));
        
        // تحديث قائمة المستخدمين في localStorage (مؤقت)
        const users = JSON.parse(localStorage.getItem("satool_users") || "[]");
        const index = users.findIndex((u: any) => u.id === data.user.id);
        if (index !== -1) {
          users[index] = data.user;
        } else {
          users.push(data.user);
        }
        localStorage.setItem("satool_users", JSON.stringify(users));
        
        return true;
      }
      return false;
    } catch (error) {
      console.error("Login error:", error);
      return false;
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("satool_user");
  };

  const addPoints = async (amount: number): Promise<boolean> => {
    if (!user) return false;
    try {
      const response = await fetch(`${API_BASE_URL}/api/add-points`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, amount })
      });
      const data = await response.json();
      if (data.success) {
        const updatedUser = { ...user, points: data.points };
        setUser(updatedUser);
        localStorage.setItem("satool_user", JSON.stringify(updatedUser));
        
        // تحديث في قائمة المستخدمين
        const users = JSON.parse(localStorage.getItem("satool_users") || "[]");
        const index = users.findIndex((u: any) => u.id === user.id);
        if (index !== -1) {
          users[index].points = data.points;
          localStorage.setItem("satool_users", JSON.stringify(users));
        }
        return true;
      }
      return false;
    } catch (error) {
      console.error("Add points error:", error);
      return false;
    }
  };

  const removePoints = async (amount: number): Promise<boolean> => {
    if (!user) return false;
    if (user.points < amount) return false;
    try {
      const response = await fetch(`${API_BASE_URL}/api/remove-points`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, amount })
      });
      const data = await response.json();
      if (data.success) {
        const updatedUser = { ...user, points: data.points };
        setUser(updatedUser);
        localStorage.setItem("satool_user", JSON.stringify(updatedUser));
        
        const users = JSON.parse(localStorage.getItem("satool_users") || "[]");
        const index = users.findIndex((u: any) => u.id === user.id);
        if (index !== -1) {
          users[index].points = data.points;
          localStorage.setItem("satool_users", JSON.stringify(users));
        }
        return true;
      }
      return false;
    } catch (error) {
      console.error("Remove points error:", error);
      return false;
    }
  };

  const updateUser = (updatedUser: User) => {
    setUser(updatedUser);
    localStorage.setItem("satool_user", JSON.stringify(updatedUser));
    
    const users = JSON.parse(localStorage.getItem("satool_users") || "[]");
    const index = users.findIndex((u: any) => u.id === updatedUser.id);
    if (index !== -1) {
      users[index] = updatedUser;
      localStorage.setItem("satool_users", JSON.stringify(users));
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout, addPoints, removePoints, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
};