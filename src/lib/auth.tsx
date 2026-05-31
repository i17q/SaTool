import React, { createContext, useContext, useEffect, useState } from "react";

export type User = {
  id: number;
  username: string;
  displayName: string;
  password: string;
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
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem("satool_user");
    if (stored) setUser(JSON.parse(stored));
    setIsLoading(false);
  }, []);

  const getUsers = (): User[] => {
    return JSON.parse(localStorage.getItem("satool_users") || "[]");
  };

  const saveUsers = (users: User[]) => {
    localStorage.setItem("satool_users", JSON.stringify(users));
  };

  const register = async (username: string, password: string, displayName: string) => {
    const users = getUsers();

    const exists = users.find(u => u.username === username);
    if (exists) return false;

    const newUser: User = {
      id: Date.now(),
      username,
      password,
      displayName,
      role: "user",
      points: 100,
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    saveUsers(users);

    localStorage.setItem("satool_user", JSON.stringify(newUser));
    setUser(newUser);

    return true;
  };

  const login = async (username: string, password: string) => {
    const users = getUsers();

    const found = users.find(
      u => u.username === username && u.password === password
    );

    if (!found) return false;

    localStorage.setItem("satool_user", JSON.stringify(found));
    setUser(found);

    return true;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("satool_user");
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
