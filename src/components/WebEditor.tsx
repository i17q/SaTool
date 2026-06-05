import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/lib/auth";

const defaultHTML = `<div class="container">
  <h1>مرحباً بك في محرر الأكواد</h1>
  <p>اكتب HTML, CSS, JavaScript هنا</p>
  <button id="myButton">اضغط هنا</button>
</div>`;

const defaultCSS = `.container {
  text-align: center;
  padding: 50px;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
}

h1 {
  color: #4CAF50;
  font-size: 2.5rem;
}

p {
  color: #666;
  font-size: 1.2rem;
}

button {
  background-color: #4CAF50;
  color: white;
  padding: 12px 24px;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 1rem;
  transition: transform 0.2s;
}

button:hover {
  background-color: #45a049;
  transform: scale(1.05);
}`;

const defaultJS = `document.getElementById('myButton').addEventListener('click', function() {
  alert('مرحباً بك في محرر الأكواد!');
});`;

export default function WebEditor() {
  const { user, addPoints } = useAuth();
  const [html, setHtml] = useState(defaultHTML);
  const [css, setCss] = useState(defaultCSS);
  const [js, setJs] = useState(defaultJS);
  const [activeTab, setActiveTab] = useState<"html" | "css" | "js">("html");
  const [fullscreen, setFullscreen] = useState(false);
  const [points, setPoints] = useState(0);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    loadPoints();
  }, [user]);

  const loadPoints = () => {
    if (user) {
      const savedPoints = localStorage.getItem(`web_editor_points_${user.id}`);
      if (savedPoints) setPoints(parseInt(savedPoints));
    }
  };

  const addPointsToUser = (amount: number) => {
    if (!user) return;
    const newPoints = points + amount;
    setPoints(newPoints);
    localStorage.setItem(`web_editor_points_${user.id}`, newPoints.toString());
    if (addPoints) addPoints(amount);
  };

  const updatePreview = () => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    
    const content = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>${css}</style>
        </head>
        <body>
          ${html}
          <script>${js}<\/script>
        </body>
      </html>
    `;
    
    iframe.srcdoc = content;
  };

  const copyAll = () => {
    const fullCode = `<style>${css}</style>\n${html}\n<script>${js}<\/script>`;
    navigator.clipboard.writeText(fullCode);
    alert("✅ تم نسخ الكود بالكامل!");
    addPointsToUser(5);
  };

  const downloadCode = () => {
    const fullCode = `<style>${css}</style>\n${html}\n<script>${js}<\/script>`;
    const blob = new Blob([fullCode], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "project.html";
    a.click();
    URL.revokeObjectURL(url);
    addPointsToUser(10);
    alert("📁 تم تحميل المشروع!");
  };

  const saveToLocal = () => {
    localStorage.setItem(`saved_html_${user?.id}`, html);
    localStorage.setItem(`saved_css_${user?.id}`, css);
    localStorage.setItem(`saved_js_${user?.id}`, js);
    addPointsToUser(5);
    alert("💾 تم حفظ المشروع!");
  };

  const loadFromLocal = () => {
    const savedHtml = localStorage.getItem(`saved_html_${user?.id}`);
    const savedCss = localStorage.getItem(`saved_css_${user?.id}`);
    const savedJs = localStorage.getItem(`saved_js_${user?.id}`);
    if (savedHtml) setHtml(savedHtml);
    if (savedCss) setCss(savedCss);
    if (savedJs) setJs(savedJs);
    addPointsToUser(3);
    alert("📂 تم تحميل المشروع المحفوظ!");
  };

  const resetCode = () => {
    setHtml(defaultHTML);
    setCss(defaultCSS);
    setJs(defaultJS);
    addPointsToUser(5);
    alert("🔄 تم إعادة ضبط الكود إلى الإعدادات الافتراضية!");
  };

  const toggleFullscreen = () => {
    setFullscreen(!fullscreen);
  };

  useEffect(() => {
    updatePreview();
  }, [html, css, js]);

  const getCurrentCode = () => {
    switch (activeTab) {
      case "html": return html;
      case "css": return css;
      case "js": return js;
    }
  };

  const handleCodeChange = (value: string) => {
    switch (activeTab) {
      case "html": setHtml(value); break;
      case "css": setCss(value); break;
      case "js": setJs(value); break;
    }
  };

  return (
    <div className={`${fullscreen ? "fixed inset-0 z-50 bg-background" : ""}`}>
      {fullscreen && (
        <button
          onClick={toggleFullscreen}
          className="absolute top-4 right-4 z-50 px-4 py-2 bg-primary text-white rounded-lg"
        >
          ✕ إغلاق
        </button>
      )}
      
      <div className="bg-card border border-primary/30 rounded-2xl overflow-hidden">
        <div className="bg-primary/10 px-4 py-2 flex justify-between items-center border-b border-border">
          <span className="text-sm text-muted-foreground">🏆 نقاطك من المحرر</span>
          <span className="text-xl font-bold text-primary">{points}</span>
        </div>

        <div className="flex gap-2 p-3 bg-secondary/20 border-b border-border flex-wrap">
          <button onClick={copyAll} className="px-3 py-1 bg-primary/20 text-primary rounded-lg text-sm hover:bg-primary/30 transition">📋 نسخ الكل</button>
          <button onClick={downloadCode} className="px-3 py-1 bg-green-500/20 text-green-400 rounded-lg text-sm hover:bg-green-500/30 transition">⬇️ تحميل</button>
          <button onClick={saveToLocal} className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded-lg text-sm hover:bg-blue-500/30 transition">💾 حفظ</button>
          <button onClick={loadFromLocal} className="px-3 py-1 bg-yellow-500/20 text-yellow-400 rounded-lg text-sm hover:bg-yellow-500/30 transition">📂 تحميل</button>
          <button onClick={resetCode} className="px-3 py-1 bg-red-500/20 text-red-400 rounded-lg text-sm hover:bg-red-500/30 transition">🔄 إعادة ضبط</button>
          <button onClick={toggleFullscreen} className="px-3 py-1 bg-purple-500/20 text-purple-400 rounded-lg text-sm hover:bg-purple-500/30 transition">⛶ ملء الشاشة</button>
        </div>

        <div className="flex border-b border-border">
          <button onClick={() => setActiveTab("html")} className={`px-4 py-2 font-medium transition-colors ${activeTab === "html" ? "text-primary border-b-2 border-primary" : "text-muted-foreground hover:text-white"}`}>📄 HTML</button>
          <button onClick={() => setActiveTab("css")} className={`px-4 py-2 font-medium transition-colors ${activeTab === "css" ? "text-primary border-b-2 border-primary" : "text-muted-foreground hover:text-white"}`}>🎨 CSS</button>
          <button onClick={() => setActiveTab("js")} className={`px-4 py-2 font-medium transition-colors ${activeTab === "js" ? "text-primary border-b-2 border-primary" : "text-muted-foreground hover:text-white"}`}>⚡ JavaScript</button>
        </div>

        <textarea
          ref={editorRef}
          value={getCurrentCode()}
          onChange={(e) => handleCodeChange(e.target.value)}
          className="w-full h-96 p-4 bg-black text-green-400 font-mono text-sm outline-none resize-none"
          style={{ fontFamily: "monospace", lineHeight: "1.5" }}
          spellCheck={false}
        />

        <div className="border-t border-border">
          <div className="bg-secondary/20 px-4 py-2 text-sm font-medium">🖥️ معاينة فورية</div>
          <iframe ref={iframeRef} className="w-full h-64 bg-white rounded-b-xl" title="preview" sandbox="allow-same-origin allow-scripts allow-popups allow-forms"></iframe>
        </div>

        <div className="bg-blue-500/10 border-t border-blue-500/20 p-3">
          <p className="text-blue-400 text-xs">💡 يمكنك كتابة HTML و CSS و JavaScript وتشاهد النتيجة فورياً.</p>
        </div>
      </div>
    </div>
  );
}