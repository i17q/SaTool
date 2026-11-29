import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";

import { readJSON } from "@/lib/safe-storage";
export default function AdminBotSettings() {
  const { user } = useAuth();
  const [bannedWords, setBannedWords] = useState<string[]>([]);
  const [newWord, setNewWord] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (user?.role !== "admin") return;
    loadBannedWords();
  }, [user]);

  const loadBannedWords = () => {
    let saved: string[] | null = null;
    try {
      const p = readJSON<any>("chat_banned_words", null);
      if (Array.isArray(p)) saved = p;
    } catch { /* ignore */ }
    if (saved) {
      setBannedWords(saved);
    } else {
      const defaultWords = ["شتيمة1", "شتيمة2", "سب", "قذر", "وسخ", "عيب", "حرام", "كفر", "شرك"];
      setBannedWords(defaultWords);
      localStorage.setItem("chat_banned_words", JSON.stringify(defaultWords));
    }
  };

  const addWord = () => {
    if (!newWord.trim()) return;
    if (bannedWords.includes(newWord.trim())) {
      setMessage("⚠️ هذه الكلمة موجودة بالفعل");
      setTimeout(() => setMessage(""), 2000);
      return;
    }
    const updated = [...bannedWords, newWord.trim()];
    setBannedWords(updated);
    localStorage.setItem("chat_banned_words", JSON.stringify(updated));
    setNewWord("");
    setMessage("✅ تم إضافة الكلمة");
    setTimeout(() => setMessage(""), 2000);
  };

  const removeWord = (word: string) => {
    const updated = bannedWords.filter(w => w !== word);
    setBannedWords(updated);
    localStorage.setItem("chat_banned_words", JSON.stringify(updated));
    setMessage("🗑️ تم حذف الكلمة");
    setTimeout(() => setMessage(""), 2000);
  };

  const resetWarnings = () => {
    localStorage.setItem("chat_warnings", JSON.stringify([]));
    localStorage.setItem("chat_banned_users", JSON.stringify([]));
    setMessage("🔄 تم إعادة تعيين جميع التحذيرات والطرد");
    setTimeout(() => setMessage(""), 2000);
  };

  if (user?.role !== "admin") {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-red-500">⛔ غير مصرح</h1>
        <Link href="/" className="mt-4 inline-block text-primary">← العودة للرئيسية</Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">🤖 إعدادات البوت الآلي</h1>
        <Link href="/admin" className="text-primary">← العودة للوحة</Link>
      </div>

      <div className="bg-card border border-border rounded-xl p-6 mb-6">
        <h2 className="text-xl font-bold mb-4">🚫 الكلمات الممنوعة</h2>
        <div className="flex gap-2 mb-4">
          <input
            type="text"
            value={newWord}
            onChange={(e) => setNewWord(e.target.value)}
            placeholder="أدخل كلمة ممنوعة جديدة"
            className="flex-1 px-4 py-2 bg-background border border-border rounded-lg text-white"
          />
          <button onClick={addWord} className="px-4 py-2 bg-primary rounded-lg hover:bg-primary/90">➕ إضافة</button>
        </div>
        <div className="flex flex-wrap gap-2">
          {bannedWords.map(word => (
            <span key={word} className="bg-red-500/20 text-red-400 px-3 py-1 rounded-full text-sm flex items-center gap-2">
              {word}
              <button onClick={() => removeWord(word)} className="text-red-400 hover:text-red-300">✖</button>
            </span>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-4">💡 هذه الكلمات سيتم حظرها تلقائياً عند كتابتها في الشات</p>
      </div>

      <div className="bg-card border border-border rounded-xl p-6 mb-6">
        <h2 className="text-xl font-bold mb-4">⚠️ إدارة التحذيرات والطرد</h2>
        <div className="flex gap-4">
          <button onClick={resetWarnings} className="px-4 py-2 bg-yellow-500/20 text-yellow-400 rounded-lg hover:bg-yellow-500/30">
            🔄 إعادة تعيين جميع التحذيرات
          </button>
        </div>
        <p className="text-xs text-muted-foreground mt-4">
          📌 التحذير ينتهي بعد 30 دقيقة | الطرد لمدة 5 دقائق
        </p>
      </div>

      {message && (
        <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 bg-gray-900 border border-primary/50 rounded-lg px-6 py-3 shadow-xl z-50">
          <p className="text-primary">{message}</p>
        </div>
      )}
    </div>
  );
}