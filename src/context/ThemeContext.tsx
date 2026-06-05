import { createContext, useContext, useState, useEffect, ReactNode } from "react";

type Theme = "light" | "dark";
type Language = "ar" | "en";

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const translations = {
  ar: {
    welcome: "مرحباً بك",
    tools: "الأدوات",
    courses: "الدورات",
    chat: "الشات",
    tasks: "المهام",
    games: "الألعاب",
    profile: "الملف الشخصي",
    logout: "خروج",
    login: "دخول",
    register: "إنشاء حساب",
    points: "نقاطي",
    admin: "الإدارة"
  },
  en: {
    welcome: "Welcome",
    tools: "Tools",
    courses: "Courses",
    chat: "Chat",
    tasks: "Tasks",
    games: "Games",
    profile: "Profile",
    logout: "Logout",
    login: "Login",
    register: "Register",
    points: "Points",
    admin: "Admin"
  }
};

const ThemeContext = createContext<ThemeContextType | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>("dark");
  const [language, setLanguage] = useState<Language>("ar");

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") as Theme;
    const savedLanguage = localStorage.getItem("language") as Language;
    if (savedTheme) setTheme(savedTheme);
    if (savedLanguage) setLanguage(savedLanguage);
    
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === "dark" ? "light" : "dark";
    setTheme(newTheme);
    localStorage.setItem("theme", newTheme);
    document.documentElement.classList.toggle("dark", newTheme === "dark");
  };

  const t = (key: string): string => {
    return translations[language][key as keyof typeof translations.ar] || key;
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, language, setLanguage, t }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext)!;