import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/lib/auth";
import { useParams, useLocation } from "wouter";

interface PrivateMessage {
  id: number;
  fromId: number;
  fromName: string;
  toId: number;
  toName: string;
  content: string;
  timestamp: string;
  read: boolean;
}

const API_URL = "";

export default function PrivateChatPage() {
  const { user } = useAuth();
  const params = useParams();
  const [, setLocation] = useLocation();
  const [messages, setMessages] = useState<PrivateMessage[]>([]);
  const [input, setInput] = useState("");
  const [otherUser, setOtherUser] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const otherUserId = parseInt(params.userId || "0");

  useEffect(() => {
    if (!user) {
      setLocation("/login");
      return;
    }
    loadUsers();
    if (otherUserId) {
      loadMessages();
    }
  }, [user, otherUserId]);

  const loadUsers = async () => {
    try {
      const response = await fetch(`${API_URL}/api/users`);
      const data = await response.json();
      const filtered = data.filter((u: any) => u.id !== user?.id);
      setUsers(filtered);
    } catch (error) {
      console.error("Failed to load users:", error);
    }
  };

  const loadMessages = async () => {
    if (!otherUserId) return;
    try {
      const response = await fetch(`${API_URL}/api/chat/private/${user?.id}`);
      const data = await response.json();
      const relevant = data.filter((m: any) => 
        (m.fromId === otherUserId && m.toId === user?.id) ||
        (m.fromId === user?.id && m.toId === otherUserId)
      );
      setMessages(relevant);
      const other = users.find(u => u.id === otherUserId);
      setOtherUser(other);
    } catch (error) {
      console.error("Failed to load messages:", error);
    }
  };

  const sendMessage = async () => {
    if (!user || !otherUserId || !input.trim()) return;

    const newMessage: PrivateMessage = {
      id: Date.now(),
      fromId: user.id,
      fromName: user.displayName || user.username,
      toId: otherUserId,
      toName: otherUser?.displayName || otherUser?.username,
      content: input.trim(),
      timestamp: new Date().toISOString(),
      read: false
    };

    try {
      await fetch(`${API_URL}/api/chat/private`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newMessage)
      });
      setInput("");
      loadMessages();
    } catch (error) {
      console.error("Failed to send message:", error);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="flex gap-6 flex-col md:flex-row">
        {/* قائمة المستخدمين */}
        <div className="md:w-80 bg-card border border-border rounded-xl p-4">
          <h2 className="text-xl font-bold mb-4">💬 المحادثات الخاصة</h2>
          <div className="space-y-2">
            {users.map(u => (
              <button
                key={u.id}
                onClick={() => setLocation(`/chat/private/${u.id}`)}
                className={`w-full text-right px-4 py-3 rounded-lg transition flex items-center gap-3 ${selectedUserId === u.id ? "bg-primary text-white" : "hover:bg-secondary"}`}
              >
                <div className="w-10 h-10 rounded-full bg-primary/30 flex items-center justify-center">
                  {u.role === "admin" ? "👑" : "👤"}
                </div>
                <div className="flex-1">
                  <p className="font-bold">{u.displayName || u.username}</p>
                  <p className="text-xs opacity-70">@{u.username}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* منطقة الشات الخاص */}
        <div className="flex-1 bg-card border border-border rounded-xl overflow-hidden flex flex-col h-[70vh]">
          {otherUser ? (
            <>
              <div className="bg-secondary/20 px-4 py-3 border-b border-border">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/30 flex items-center justify-center text-xl">
                    {otherUser.role === "admin" ? "👑" : "👤"}
                  </div>
                  <div>
                    <h2 className="font-bold">{otherUser.displayName || otherUser.username}</h2>
                    <p className="text-xs text-muted-foreground">@{otherUser.username}</p>
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.map(msg => (
                  <div key={msg.id} className={`flex ${msg.fromId === user?.id ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[70%] ${msg.fromId === user?.id ? "bg-primary/20" : "bg-secondary/20"} rounded-2xl p-3`}>
                      <p className="text-sm whitespace-pre-wrap break-words">{msg.content}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(msg.timestamp).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              <div className="p-4 border-t border-border flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && sendMessage()}
                  placeholder={`اكتب رسالة لـ ${otherUser.displayName || otherUser.username}...`}
                  className="flex-1 px-4 py-2 bg-background border border-border rounded-lg text-white outline-none focus:ring-2 focus:ring-primary"
                />
                <button onClick={sendMessage} className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90">
                  إرسال
                </button>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-muted-foreground">
              <p>اختر مستخدماً لبدء المحادثة</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}