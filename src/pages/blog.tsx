import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";

import { readJSON } from "@/lib/safe-storage";
interface Post {
  id: number;
  title: string;
  content: string;
  author: string;
  date: string;
  category: string;
}

export default function BlogPage() {
  const { user } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);

  useEffect(() => {
    let saved: Post[] | null = null;
    try {
      const parsed = readJSON<any>("blog_posts", null);
      if (Array.isArray(parsed)) saved = parsed;
    } catch { /* corrupted or unavailable storage */ }
    if (saved) {
      setPosts(saved);
    } else {
      const defaultPosts: Post[] = [
        {
          id: 1,
          title: "🎉 مرحباً بكم في منصة SaTool",
          content: "نحن سعداء بانضمامكم إلى منصة الأدوات العربية الأولى...",
          author: "Admin",
          date: new Date().toISOString(),
          category: "أخبار"
        },
        {
          id: 2,
          title: "💡 نصائح لتعلم الأمن السيبراني",
          content: "إليك أفضل الطرق لبدء رحلتك في عالم الأمن السيبراني...",
          author: "Admin",
          date: new Date().toISOString(),
          category: "تعليم"
        }
      ];
      setPosts(defaultPosts);
      try { localStorage.setItem("blog_posts", JSON.stringify(defaultPosts)); } catch { /* ignore */ }
    }
  }, []);

  if (selectedPost) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <button onClick={() => setSelectedPost(null)} className="text-primary mb-4">← العودة</button>
        <div className="bg-card border border-primary/30 rounded-2xl p-6">
          <h1 className="text-2xl font-bold mb-2">{selectedPost.title}</h1>
          <p className="text-xs text-muted-foreground mb-4">
            📅 {new Date(selectedPost.date).toLocaleDateString()} | ✍️ {selectedPost.author} | 📁 {selectedPost.category}
          </p>
          <p className="text-muted-foreground leading-relaxed">{selectedPost.content}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <h1 className="text-3xl font-bold mb-6">📝 المدونة</h1>
      <div className="space-y-4">
        {posts.map(post => (
          <div key={post.id} onClick={() => setSelectedPost(post)} className="bg-card border border-border rounded-xl p-5 cursor-pointer hover:border-primary/50 transition">
            <h2 className="text-xl font-bold mb-2">{post.title}</h2>
            <p className="text-muted-foreground text-sm mb-2">{post.content.substring(0, 150)}...</p>
            <div className="flex gap-3 text-xs text-muted-foreground">
              <span>📅 {new Date(post.date).toLocaleDateString()}</span>
              <span>✍️ {post.author}</span>
              <span>📁 {post.category}</span>
            </div>
          </div>
        ))}
      </div>
      {user?.role === "admin" && (
        <button className="mt-6 px-4 py-2 bg-primary rounded-lg">➕ إضافة مقال جديد</button>
      )}
    </div>
  );
}