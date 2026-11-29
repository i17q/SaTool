import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import { Save, Eye, Download, Trash2, Copy, CheckCircle, X } from "lucide-react";

import { parseOr } from "@/lib/safe-storage";
interface SavedProject {
  id: number;
  name: string;
  html: string;
  css: string;
  js: string;
  createdAt: string;
}

export default function CodeEditor() {
  const { user } = useAuth();
  const [html, setHtml] = useState(`<div class="container">
  <h1>مرحباً بك في محرر الأكواد</h1>
  <p>اكتب HTML, CSS, JavaScript هنا</p>
  <button id="myButton">اضغط هنا</button>
</div>`);
  const [css, setCss] = useState(`.container {
  text-align: center;
  padding: 50px;
  font-family: 'Noto Kufi Arabic', sans-serif;
}

h1 {
  color: #10b981;
}

button {
  background: #10b981;
  color: white;
  border: none;
  padding: 10px 20px;
  border-radius: 8px;
  cursor: pointer;
  margin-top: 20px;
}

button:hover {
  background: #059669;
}`);
  const [js, setJs] = useState(`document.getElementById('myButton')?.addEventListener('click', () => {
  alert('مرحباً بك في محرر الأكواد!');
});`);
  const [activeTab, setActiveTab] = useState<"html" | "css" | "js">("html");
  const [output, setOutput] = useState("");
  const [savedProjects, setSavedProjects] = useState<SavedProject[]>([]);
  const [projectName, setProjectName] = useState("");
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    if (!user) return;
    const stored = localStorage.getItem(`satool_projects_${user.id}`);
    if (stored) {
      setSavedProjects(parseOr<any>(stored, []));
    }
  }, [user]);

  useEffect(() => {
    const combined = `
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
    setOutput(combined);
  }, [html, css, js]);

  const saveProject = () => {
    if (!projectName.trim()) {
      alert("يرجى إدخال اسم المشروع");
      return;
    }
    
    const newProject: SavedProject = {
      id: Date.now(),
      name: projectName,
      html,
      css,
      js,
      createdAt: new Date().toISOString(),
    };
    
    const updated = [...savedProjects, newProject];
    setSavedProjects(updated);
    localStorage.setItem(`satool_projects_${user?.id}`, JSON.stringify(updated));
    setShowSaveModal(false);
    setProjectName("");
    alert(`✅ تم حفظ المشروع "${projectName}"`);
  };

  const loadProject = (project: SavedProject) => {
    setHtml(project.html);
    setCss(project.css);
    setJs(project.js);
  };

  const deleteProject = (id: number) => {
    if (confirm("هل أنت متأكد من حذف هذا المشروع؟")) {
      const updated = savedProjects.filter(p => p.id !== id);
      setSavedProjects(updated);
      localStorage.setItem(`satool_projects_${user?.id}`, JSON.stringify(updated));
    }
  };

  const downloadProject = () => {
    const content = `<!DOCTYPE html>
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
</html>`;
    
    const blob = new Blob([content], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `project_${Date.now()}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyCode = () => {
    const fullCode = `HTML:\n${html}\n\nCSS:\n${css}\n\nJS:\n${js}`;
    navigator.clipboard.writeText(fullCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const resetEditor = () => {
    if (confirm("هل أنت متأكد؟ سيتم مسح جميع الأكواد")) {
      setHtml("");
      setCss("");
      setJs("");
    }
  };

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-white mb-4">✏️ محرر الأكواد</h1>
        <p className="text-muted-foreground mb-6">يجب تسجيل الدخول لاستخدام المحرر</p>
        <Link href="/login" className="px-6 py-3 bg-primary text-white rounded-xl inline-block">
          تسجيل الدخول
        </Link>
      </div>
    );
  }

  return (
    <div className={`container mx-auto px-4 py-8 ${fullscreen ? 'fixed inset-0 z-50 bg-background overflow-auto' : ''}`}>
      {/* Header */}
      <div className="flex justify-between items-center mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold text-white">✏️ محرر الأكواد</h1>
          <p className="text-muted-foreground text-sm">اكتب HTML، CSS، JavaScript وشاهد النتيجة مباشرة</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setFullscreen(!fullscreen)}
            className="px-3 py-1 bg-secondary text-white rounded-lg text-sm hover:bg-secondary/80"
          >
            {fullscreen ? "تصغير" : "ملء الشاشة"}
          </button>
          <button
            onClick={copyCode}
            className="px-3 py-1 bg-blue-600 text-white rounded-lg text-sm flex items-center gap-1 hover:bg-blue-700"
          >
            {copied ? <CheckCircle className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            نسخ الكل
          </button>
          <button
            onClick={resetEditor}
            className="px-3 py-1 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <button
            onClick={downloadProject}
            className="px-3 py-1 bg-green-600 text-white rounded-lg text-sm flex items-center gap-1 hover:bg-green-700"
          >
            <Download className="w-4 h-4" /> تحميل
          </button>
          <button
            onClick={() => setShowSaveModal(true)}
            className="px-3 py-1 bg-primary text-white rounded-lg text-sm flex items-center gap-1 hover:bg-primary/90"
          >
            <Save className="w-4 h-4" /> حفظ
          </button>
        </div>
      </div>

      {/* Saved Projects */}
      {savedProjects.length > 0 && (
        <div className="mb-4">
          <h3 className="text-white font-bold mb-2 text-sm">📁 مشاريعك المحفوظة</h3>
          <div className="flex flex-wrap gap-2">
            {savedProjects.map(project => (
              <div key={project.id} className="flex items-center gap-1 bg-secondary rounded-lg">
                <button
                  onClick={() => loadProject(project)}
                  className="px-3 py-1 text-white text-sm hover:text-primary transition-colors"
                >
                  {project.name}
                </button>
                <button
                  onClick={() => deleteProject(project.id)}
                  className="px-2 py-1 text-red-400 hover:text-red-300"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Editor + Preview */}
      <div className="flex flex-col lg:flex-row gap-4 h-[calc(100vh-200px)]">
        {/* Editor Side */}
        <div className="lg:w-1/2 flex flex-col bg-card border border-border rounded-xl overflow-hidden">
          <div className="flex border-b border-border">
            <button
              onClick={() => setActiveTab("html")}
              className={`px-4 py-2 text-sm font-medium transition-colors ${activeTab === "html" ? "bg-primary/20 text-primary border-b-2 border-primary" : "text-muted-foreground hover:text-white"}`}
            >
              📄 HTML
            </button>
            <button
              onClick={() => setActiveTab("css")}
              className={`px-4 py-2 text-sm font-medium transition-colors ${activeTab === "css" ? "bg-primary/20 text-primary border-b-2 border-primary" : "text-muted-foreground hover:text-white"}`}
            >
              🎨 CSS
            </button>
            <button
              onClick={() => setActiveTab("js")}
              className={`px-4 py-2 text-sm font-medium transition-colors ${activeTab === "js" ? "bg-primary/20 text-primary border-b-2 border-primary" : "text-muted-foreground hover:text-white"}`}
            >
              ⚡ JavaScript
            </button>
          </div>
          <div className="flex-1 p-3">
            {activeTab === "html" && (
              <textarea
                value={html}
                onChange={(e) => setHtml(e.target.value)}
                className="w-full h-full bg-background text-green-400 font-mono text-sm p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                placeholder="أكتب HTML هنا..."
                dir="ltr"
              />
            )}
            {activeTab === "css" && (
              <textarea
                value={css}
                onChange={(e) => setCss(e.target.value)}
                className="w-full h-full bg-background text-blue-400 font-mono text-sm p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                placeholder="أكتب CSS هنا..."
                dir="ltr"
              />
            )}
            {activeTab === "js" && (
              <textarea
                value={js}
                onChange={(e) => setJs(e.target.value)}
                className="w-full h-full bg-background text-yellow-400 font-mono text-sm p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                placeholder="أكتب JavaScript هنا..."
                dir="ltr"
              />
            )}
          </div>
        </div>

        {/* Preview Side */}
        <div className="lg:w-1/2 flex flex-col bg-card border border-border rounded-xl overflow-hidden">
          <div className="px-4 py-2 border-b border-border flex items-center gap-2">
            <Eye className="w-4 h-4 text-primary" />
            <span className="text-sm text-white">معاينة فورية</span>
          </div>
          <iframe
            srcDoc={output}
            title="preview"
            className="w-full h-full bg-white rounded-b-xl"
            sandbox="allow-scripts allow-popups allow-forms allow-modals"
          />
        </div>
      </div>

      {/* Save Modal */}
      {showSaveModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-white">حفظ المشروع</h2>
              <button onClick={() => setShowSaveModal(false)} className="text-muted-foreground hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="اسم المشروع"
              className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white mb-4"
            />
            <div className="flex gap-3">
              <button onClick={saveProject} className="flex-1 px-4 py-2 bg-primary text-white rounded-lg">
                حفظ
              </button>
              <button onClick={() => setShowSaveModal(false)} className="flex-1 px-4 py-2 bg-secondary text-white rounded-lg">
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}