import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { Send, Trash2, Copy, Check, Bot, User, Loader2, History, Edit2 } from "lucide-react";

interface Message {
  id: number;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

interface ChatSession {
  id: string;
  name: string;
  messages: Message[];
  createdAt: Date;
  updatedAt: Date;
}

// Google Gemini API Configuration
const GEMINI_API_KEY = (import.meta.env.VITE_GEMINI_API_KEY as string | undefined) ?? "";
const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent";

const getGeminiResponse = async (question: string): Promise<string> => {
  if (!GEMINI_API_KEY) {
    return "المساعد غير مفعّل حالياً: لم يتم ضبط مفتاح الخدمة.";
  }
  try {
    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `أنت مساعد تقني محترف متخصص في البرمجة والأمن السيبراني. أجب باللغة العربية بشكل مفيد وواضح ومختصر. السؤال: ${question}`
              }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 800,
        },
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error("Gemini API Error:", errorData);
      throw new Error(`API Error: ${response.status}`);
    }

    const data = await response.json();
    const aiResponse = data.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (aiResponse) {
      return aiResponse;
    }
    
    return "عذراً، لم أستطع معالجة طلبك. حاول مرة أخرى.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "عذراً، حدث خطأ في الاتصال بالذكاء الاصطناعي. حاول مرة أخرى.";
  }
};

export default function AiBotPage() {
  const { user, addPoints } = useAuth();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: Date.now(),
      role: "assistant",
      content: "مرحباً! أنا مساعدك الذكي المدعوم من Google Gemini. اسألني أي شيء عن البرمجة، الأمن السيبراني، الشهادات، أو الأدوات 💬",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string>(() => {
    return localStorage.getItem("current_ai_session") || Date.now().toString();
  });
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { loadSessions(); }, []);
  useEffect(() => { if (messages.length > 0) saveCurrentSession(); }, [messages]);
  useEffect(() => { scrollToBottom(); if (inputRef.current) inputRef.current.focus(); }, [messages]);

  const loadSessions = () => {
    const saved = localStorage.getItem("ai_chat_sessions");
    if (saved) {
      const parsed = JSON.parse(saved);
      const sessionsWithDates = parsed.map((s: any) => ({
        ...s,
        createdAt: new Date(s.createdAt),
        updatedAt: new Date(s.updatedAt),
        messages: s.messages.map((m: any) => ({ ...m, timestamp: new Date(m.timestamp) })),
      }));
      setSessions(sessionsWithDates);
      const exists = sessionsWithDates.find((s: any) => s.id === currentSessionId);
      if (!exists && sessionsWithDates.length > 0) loadSession(sessionsWithDates[0].id);
    }
  };

  const saveCurrentSession = () => {
    const existingIndex = sessions.findIndex(s => s.id === currentSessionId);
    const session: ChatSession = {
      id: currentSessionId,
      name: existingIndex !== -1 ? sessions[existingIndex].name : `محادثة ${new Date().toLocaleDateString()}`,
      messages,
      createdAt: existingIndex !== -1 ? sessions[existingIndex].createdAt : new Date(),
      updatedAt: new Date(),
    };
    let newSessions = [...sessions];
    if (existingIndex !== -1) newSessions[existingIndex] = session;
    else newSessions = [session, ...sessions];
    setSessions(newSessions);
    localStorage.setItem("ai_chat_sessions", JSON.stringify(newSessions));
    localStorage.setItem("current_ai_session", currentSessionId);
  };

  const loadSession = (sessionId: string) => {
    const session = sessions.find(s => s.id === sessionId);
    if (session) { setMessages(session.messages); setCurrentSessionId(session.id); }
  };

  const newChat = () => {
    const newId = Date.now().toString();
    setCurrentSessionId(newId);
    setMessages([{
      id: Date.now(),
      role: "assistant",
      content: "مرحباً! أنا مساعدك الذكي المدعوم من Google Gemini. اسألني أي شيء عن البرمجة، الأمن السيبراني، الشهادات، أو الأدوات 💬",
      timestamp: new Date(),
    }]);
  };

  const deleteSession = (sessionId: string) => {
    const newSessions = sessions.filter(s => s.id !== sessionId);
    setSessions(newSessions);
    localStorage.setItem("ai_chat_sessions", JSON.stringify(newSessions));
    if (sessionId === currentSessionId) newSessions.length > 0 ? loadSession(newSessions[0].id) : newChat();
  };

  const renameSession = (sessionId: string, newName: string) => {
    const newSessions = sessions.map(s => s.id === sessionId ? { ...s, name: newName } : s);
    setSessions(newSessions);
    localStorage.setItem("ai_chat_sessions", JSON.stringify(newSessions));
    setEditingSessionId(null);
    setEditName("");
  };

  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  
  const copyMessage = (content: string) => { 
    navigator.clipboard.writeText(content); 
    setCopied(true); 
    setTimeout(() => setCopied(false), 2000); 
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    const userMessage: Message = { 
      id: Date.now(), 
      role: "user", 
      content: input.trim(), 
      timestamp: new Date() 
    };
    
    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    const aiReply = await getGeminiResponse(userMessage.content);
    
    const aiMessage: Message = { 
      id: Date.now() + 1, 
      role: "assistant", 
      content: aiReply, 
      timestamp: new Date() 
    };
    setMessages(prev => [...prev, aiMessage]);
    if (addPoints) addPoints(2);
    setLoading(false);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => { 
    if (e.key === "Enter" && !e.shiftKey) { 
      e.preventDefault(); 
      sendMessage(); 
    } 
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold mb-2">🤖 AI Assistant</h1>
        <p className="text-muted-foreground">مدعوم من Google Gemini - اسألني أي شيء عن البرمجة، الأمن السيبراني، الشهادات، أو الأدوات</p>
        {user && <div className="mt-2 text-sm text-primary">✨ مرحباً {user.displayName} | كل سؤال يمنحك نقاط!</div>}
      </div>

      <div className="flex gap-6 flex-col lg:flex-row">
        {/* القائمة الجانبية */}
        <div className="lg:w-80">
          <div className="bg-card border border-border rounded-xl p-4">
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-bold flex items-center gap-2"><History className="w-4 h-4" /> المحادثات</h2>
              <button onClick={newChat} className="px-3 py-1 bg-primary text-white rounded-lg text-sm hover:bg-primary/90">+ محادثة جديدة</button>
            </div>
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {sessions.map((session) => (
                <div key={session.id} className={`p-2 rounded-lg cursor-pointer transition ${currentSessionId === session.id ? "bg-primary/20 border border-primary/50" : "hover:bg-secondary/20"}`}>
                  <div className="flex justify-between items-center">
                    {editingSessionId === session.id ? (
                      <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} onKeyPress={(e) => e.key === "Enter" && renameSession(session.id, editName)} className="flex-1 text-sm bg-background border border-border rounded px-2 py-1" autoFocus />
                    ) : (
                      <span onClick={() => loadSession(session.id)} className="flex-1 text-sm truncate">{session.name}</span>
                    )}
                    <div className="flex gap-1">
                      {editingSessionId !== session.id && (
                        <button onClick={() => { setEditingSessionId(session.id); setEditName(session.name); }} className="text-muted-foreground hover:text-white p-1"><Edit2 className="w-3 h-3" /></button>
                      )}
                      {editingSessionId === session.id && (
                        <button onClick={() => renameSession(session.id, editName)} className="text-green-400 hover:text-green-300 p-1"><Check className="w-3 h-3" /></button>
                      )}
                      <button onClick={() => deleteSession(session.id)} className="text-red-400 hover:text-red-300 p-1"><Trash2 className="w-3 h-3" /></button>
                    </div>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">{new Date(session.updatedAt).toLocaleDateString()}</div>
                </div>
              ))}
              {sessions.length === 0 && <div className="text-center text-muted-foreground text-sm py-4">لا توجد محادثات سابقة</div>}
            </div>
          </div>
        </div>

        {/* منطقة الشات */}
        <div className="flex-1">
          <div className="bg-card border border-border rounded-2xl overflow-hidden flex flex-col h-[65vh]">
            <div className="bg-secondary/20 px-4 py-3 border-b border-border flex justify-between items-center">
              <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-green-500 animate-pulse"></div><span className="font-bold">🤖 Google Gemini Online</span></div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((msg) => (
                <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[80%] rounded-2xl p-3 ${msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-secondary/30 text-foreground"}`}>
                    <div className="flex items-center gap-2 mb-1">
                      {msg.role === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4 text-primary" />}
                      <span className="text-xs opacity-70">{msg.role === "user" ? user?.displayName || "أنت" : "Gemini AI"}</span>
                      <span className="text-xs opacity-50">{msg.timestamp.toLocaleTimeString()}</span>
                    </div>
                    <p className="text-sm whitespace-pre-wrap break-words">{msg.content}</p>
                    {msg.role === "assistant" && (
                      <button onClick={() => copyMessage(msg.content)} className="mt-2 text-xs opacity-50 hover:opacity-100 transition flex items-center gap-1">
                        {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        {copied ? "تم النسخ" : "نسخ"}
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="bg-secondary/30 rounded-2xl p-3 flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin text-primary" /><span className="text-sm">Gemini AI جاري التفكير...</span></div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="p-4 border-t border-border">
              <div className="flex gap-2">
                <textarea ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={handleKeyPress} placeholder="اكتب سؤالك هنا..." className="flex-1 p-3 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary resize-none" rows={2} disabled={loading} />
                <button onClick={sendMessage} disabled={loading || !input.trim()} className="px-5 py-2 bg-primary rounded-xl hover:bg-primary/90 transition disabled:opacity-50 flex items-center gap-2 self-end"><Send className="w-4 h-4" /> إرسال</button>
              </div>
              <p className="text-xs text-muted-foreground mt-3 text-center">💡 مدعوم من Google Gemini | اسأل عن أي شيء تقني</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}