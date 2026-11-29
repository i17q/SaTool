import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/components/Layout";
import { Link } from "wouter";
import { 
  FileText, 
  Code, 
  Download, 
  Upload, 
  Copy, 
  Check, 
  X,
  Sun,
  Moon,
  Laptop,
  ChevronDown,
  Search,
  AlertTriangle,
  Info,
  HelpCircle,
  Settings,
  User,
  LogOut,
  Shield,
  Zap,
  Rocket,
  Target,
  BookOpen,
  Award,
  Star,
  Trophy,
  Users,
  Clock,
  Calendar,
  ChevronRight,
  ChevronLeft,
  Eye,
  Activity,
  BarChart3,
  PieChart,
  TrendingUp,
  ArrowUp,
  ArrowDown,
  RefreshCw,
  Plus,
  Minus,
  Save,
  FolderOpen,
  Trash2,
  Edit,
  Printer,
  Share2,
  Link2,
  File,
  Folder,
  Image,
  Video,
  Music,
  Archive,
  Package,
  HardDrive,
  Database,
  Server,
  Cloud,
  Wifi,
  Lock,
  Key,
  Fingerprint,
  Smartphone,
  Monitor,
  Cpu,
  Network,
  Globe,
  MessageCircle,
  Construction,
  ChevronUp,
} from "lucide-react";

// ✅ استيراد نظام الصيانة
import { getMaintenanceSettings } from '@/lib/maintenance';
import MaintenanceScreen from '@/components/MaintenanceScreen';

export default function FileCreatorPage() {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const [theme, setTheme] = useState<"light" | "dark" | "system">(() => {
    return (localStorage.getItem('filecreator_theme') as "light" | "dark" | "system") || "dark";
  });
  const [isThemeOpen, setIsThemeOpen] = useState(false);
  const [fileName, setFileName] = useState("");
  const [fileContent, setFileContent] = useState("");
  const [fileType, setFileType] = useState<"text" | "json" | "html" | "css" | "javascript" | "python" | "markdown">("text");
  const [copied, setCopied] = useState(false);
  const [savedFiles, setSavedFiles] = useState<any[]>([]);
  const [selectedFile, setSelectedFile] = useState<any>(null);
  const [showSavedFiles, setShowSavedFiles] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // ✅ التحقق من الصيانة
  const maintenanceSettings = getMaintenanceSettings();
  const isUnderMaintenance = maintenanceSettings.isActive && 
    (maintenanceSettings.mode === 'full' || maintenanceSettings.sections.includes('file-creator'));

  // تطبيق الثيم
  useEffect(() => {
    const applyTheme = () => {
      const root = document.documentElement;
      root.classList.remove('dark', 'light');
      
      if (theme === 'system') {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        root.classList.add(prefersDark ? 'dark' : 'light');
        root.style.colorScheme = prefersDark ? 'dark' : 'light';
        root.style.backgroundColor = prefersDark ? '#0a0a0a' : '#f5f5f5';
        root.style.color = prefersDark ? '#ffffff' : '#1a1a1a';
      } else if (theme === 'dark') {
        root.classList.add('dark');
        root.style.colorScheme = 'dark';
        root.style.backgroundColor = '#0a0a0a';
        root.style.color = '#ffffff';
      } else if (theme === 'light') {
        root.classList.add('light');
        root.style.colorScheme = 'light';
        root.style.backgroundColor = '#f5f5f5';
        root.style.color = '#1a1a1a';
      }
      localStorage.setItem('filecreator_theme', theme);
    };
    applyTheme();
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemChange = () => {
      if (theme === 'system') applyTheme();
    };
    mediaQuery.addEventListener('change', handleSystemChange);
    return () => mediaQuery.removeEventListener('change', handleSystemChange);
  }, [theme]);

  // تحميل الملفات المحفوظة
  useEffect(() => {
    loadSavedFiles();
  }, []);

  const loadSavedFiles = () => {
    try {
      const saved = localStorage.getItem('filecreator_files');
      if (saved) {
        setSavedFiles(JSON.parse(saved));
      }
    } catch (error) {
      console.error("Error loading saved files:", error);
    }
  };

  const saveFile = () => {
    if (!fileName.trim() || !fileContent.trim()) {
      alert(language === 'ar' ? '⚠️ يرجى إدخال اسم الملف والمحتوى' : '⚠️ Please enter file name and content');
      return;
    }

    const newFile = {
      id: Date.now(),
      name: fileName,
      content: fileContent,
      type: fileType,
      createdAt: new Date().toISOString(),
      userId: user?.id || 0,
      username: user?.displayName || user?.username || "مستخدم"
    };

    const updatedFiles = [...savedFiles, newFile];
    setSavedFiles(updatedFiles);
    localStorage.setItem('filecreator_files', JSON.stringify(updatedFiles));
    
    alert(language === 'ar' ? '✅ تم حفظ الملف بنجاح!' : '✅ File saved successfully!');
    setFileName("");
    setFileContent("");
    setFileType("text");
  };

  const deleteFile = (id: number) => {
    if (!confirm(language === 'ar' ? 'هل أنت متأكد من حذف هذا الملف؟' : 'Are you sure you want to delete this file?')) return;
    
    const updatedFiles = savedFiles.filter(f => f.id !== id);
    setSavedFiles(updatedFiles);
    localStorage.setItem('filecreator_files', JSON.stringify(updatedFiles));
    
    if (selectedFile?.id === id) {
      setSelectedFile(null);
    }
  };

  const loadFile = (file: any) => {
    setSelectedFile(file);
    setFileName(file.name);
    setFileContent(file.content);
    setFileType(file.type || "text");
    setShowSavedFiles(false);
  };

  const downloadFile = () => {
    if (!fileContent.trim()) {
      alert(language === 'ar' ? '⚠️ لا يوجد محتوى للتحميل' : '⚠️ No content to download');
      return;
    }

    const extensions: Record<string, string> = {
      text: "txt",
      json: "json",
      html: "html",
      css: "css",
      javascript: "js",
      python: "py",
      markdown: "md"
    };

    const ext = extensions[fileType] || "txt";
    const blob = new Blob([fileContent], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fileName || "file"}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyContent = () => {
    navigator.clipboard.writeText(fileContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const clearContent = () => {
    if (!confirm(language === 'ar' ? 'هل أنت متأكد من مسح المحتوى؟' : 'Are you sure you want to clear the content?')) return;
    setFileContent("");
  };

  // ترجمات
  const tFileCreator = {
    title: language === 'ar' ? '📄 منشئ الملفات' : '📄 File Creator',
    description: language === 'ar' ? 'أنشئ، عدل، واحفظ ملفاتك بسهولة' : 'Create, edit, and save your files easily',
    fileName: language === 'ar' ? 'اسم الملف' : 'File Name',
    fileContent: language === 'ar' ? 'محتوى الملف' : 'File Content',
    fileType: language === 'ar' ? 'نوع الملف' : 'File Type',
    save: language === 'ar' ? '💾 حفظ' : '💾 Save',
    download: language === 'ar' ? '📥 تحميل' : '📥 Download',
    copy: language === 'ar' ? '📋 نسخ' : '📋 Copy',
    clear: language === 'ar' ? '🗑️ مسح' : '🗑️ Clear',
    savedFiles: language === 'ar' ? '📂 الملفات المحفوظة' : '📂 Saved Files',
    noFiles: language === 'ar' ? 'لا توجد ملفات محفوظة' : 'No saved files',
    search: language === 'ar' ? '🔍 بحث عن ملف...' : '🔍 Search files...',
    delete: language === 'ar' ? 'حذف' : 'Delete',
    load: language === 'ar' ? 'تحميل' : 'Load',
    created: language === 'ar' ? 'تم الإنشاء' : 'Created',
    by: language === 'ar' ? 'بواسطة' : 'By',
    themeLabel: language === 'ar' ? 'المظهر' : 'Theme',
    light: language === 'ar' ? 'فاتح' : 'Light',
    dark: language === 'ar' ? 'داكن' : 'Dark',
    system: language === 'ar' ? 'النظام' : 'System',
    loginRequired: language === 'ar' ? 'يرجى تسجيل الدخول لحفظ الملفات' : 'Please login to save files',
    text: language === 'ar' ? 'نص عادي' : 'Plain Text',
    json: "JSON",
    html: "HTML",
    css: "CSS",
    javascript: "JavaScript",
    python: "Python",
    markdown: "Markdown",
    examples: language === 'ar' ? '📝 أمثلة' : '📝 Examples',
    example1: language === 'ar' ? 'ملف نصي بسيط' : 'Simple text file',
    example2: language === 'ar' ? 'بيانات JSON' : 'JSON data',
    example3: language === 'ar' ? 'صفحة HTML' : 'HTML page',
    example4: language === 'ar' ? 'كود بايثون' : 'Python code',
  };

  // أمثلة للملفات
  const loadExample = (example: string) => {
    const examples: Record<string, string> = {
      text: language === 'ar' ? 'هذا مثال على ملف نصي بسيط.\nيمكنك كتابة أي شيء هنا.' : 'This is a simple text file example.\nYou can write anything here.',
      json: JSON.stringify({
        name: language === 'ar' ? 'مثال' : 'Example',
        description: language === 'ar' ? 'بيانات JSON نموذجية' : 'Sample JSON data',
        items: [1, 2, 3, 4, 5]
      }, null, 2),
      html: `<!DOCTYPE html>
<html>
<head>
  <title>${language === 'ar' ? 'صفحة مثال' : 'Example Page'}</title>
</head>
<body>
  <h1>${language === 'ar' ? 'مرحباً بالعالم!' : 'Hello World!'}</h1>
  <p>${language === 'ar' ? 'هذه صفحة HTML بسيطة' : 'This is a simple HTML page'}</p>
</body>
</html>`,
      python: `# ${language === 'ar' ? 'مثال على كود بايثون' : 'Python code example'}
def greet(name):
    return f"${language === 'ar' ? 'مرحباً' : 'Hello'}, {name}!"

print(greet("${language === 'ar' ? 'العالم' : 'World'}"))`
    };
    setFileContent(examples[example] || "");
    setFileType(example as any);
  };

  // ✅ إذا كانت الصيانة مفعلة على منشئ الملفات
  if (isUnderMaintenance) {
    return <MaintenanceScreen settings={maintenanceSettings} section="file-creator" />;
  }

  return (
    <div className="relative overflow-hidden min-h-[calc(100vh-200px)]">
      {/* ✅ خلفية متحركة */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-blue-900/20 to-cyan-900/20 animate-gradient-xy"></div>
      
      {/* جسيمات متحركة */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(25)].map((_, i) => (
          <div
            key={i}
            className="absolute w-1.5 h-1.5 bg-primary/20 rounded-full animate-float"
            style={{
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
              animationDuration: `${3 + Math.random() * 5}s`,
              animationDelay: `${Math.random() * 5}s`,
              width: `${2 + Math.random() * 4}px`,
              height: `${2 + Math.random() * 4}px`,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 container mx-auto px-4 py-8 max-w-6xl">
        {/* رأس الصفحة */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <div className="flex items-center gap-3">
              <FileText className="w-8 h-8 text-primary" />
              <h1 className="text-3xl md:text-4xl font-bold text-foreground flex items-center gap-3">
                <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-cyan-400 bg-clip-text text-transparent">
                  {tFileCreator.title}
                </span>
              </h1>
            </div>
            <p className="text-muted-foreground mt-1">{tFileCreator.description}</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            {/* زر الثيم */}
            <div className="relative">
              <button
                onClick={() => setIsThemeOpen(!isThemeOpen)}
                className="px-3 py-2 bg-secondary/20 text-muted-foreground rounded-xl text-sm hover:bg-secondary/30 transition flex items-center gap-2"
              >
                {theme === 'dark' ? <Moon className="w-4 h-4" /> : theme === 'light' ? <Sun className="w-4 h-4" /> : <Laptop className="w-4 h-4" />}
                {theme === 'dark' ? tFileCreator.dark : theme === 'light' ? tFileCreator.light : tFileCreator.system}
                <ChevronDown className="w-3 h-3" />
              </button>
              {isThemeOpen && (
                <div className="absolute top-full right-0 mt-2 bg-card border border-border rounded-xl shadow-2xl min-w-[150px] overflow-hidden z-50">
                  <button
                    onClick={() => { setTheme('light'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'light' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Sun className="w-4 h-4" /> {tFileCreator.light}
                  </button>
                  <button
                    onClick={() => { setTheme('dark'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'dark' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Moon className="w-4 h-4" /> {tFileCreator.dark}
                  </button>
                  <button
                    onClick={() => { setTheme('system'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'system' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Laptop className="w-4 h-4" /> {tFileCreator.system}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* الجانب الأيمن - الملفات المحفوظة */}
          <div className="lg:col-span-1">
            <div className="bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold flex items-center gap-2">
                  <FolderOpen className="w-4 h-4 text-primary" />
                  {tFileCreator.savedFiles} ({savedFiles.length})
                </h3>
                <button
                  onClick={() => setShowSavedFiles(!showSavedFiles)}
                  className="text-sm text-primary hover:text-primary/80 transition"
                >
                  {showSavedFiles ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
              </div>

              {showSavedFiles && (
                <>
                  <div className="relative mb-3">
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground w-3 h-3" />
                    <input
                      type="text"
                      placeholder={tFileCreator.search}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pr-8 pl-3 py-1.5 bg-background/50 border border-border rounded-lg text-sm text-foreground outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div className="space-y-2 max-h-[400px] overflow-y-auto">
                    {savedFiles.length === 0 ? (
                      <div className="text-center text-muted-foreground py-8">
                        <FileText className="w-8 h-8 mx-auto mb-2 opacity-20" />
                        <p className="text-sm">{tFileCreator.noFiles}</p>
                      </div>
                    ) : (
                      savedFiles
                        .filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase()))
                        .map((file) => (
                          <div
                            key={file.id}
                            className={`p-2 rounded-lg cursor-pointer transition-all ${
                              selectedFile?.id === file.id
                                ? 'bg-primary/20 border border-primary/30'
                                : 'hover:bg-secondary/10 border border-transparent'
                            }`}
                            onClick={() => loadFile(file)}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">{file.name}</p>
                                <p className="text-xs text-muted-foreground">
                                  {new Date(file.createdAt).toLocaleDateString(language === 'ar' ? 'ar-SA' : 'en-US')}
                                </p>
                              </div>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deleteFile(file.id);
                                }}
                                className="p-1 hover:bg-red-500/20 rounded-lg transition text-muted-foreground hover:text-red-400"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* الجانب الأيسر - المحرر */}
          <div className="lg:col-span-3">
            <div className="bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl p-6">
              {/* اسم الملف ونوعه */}
              <div className="flex flex-col sm:flex-row gap-3 mb-4">
                <div className="flex-1">
                  <label className="text-sm text-muted-foreground block mb-1">{tFileCreator.fileName}</label>
                  <input
                    type="text"
                    value={fileName}
                    onChange={(e) => setFileName(e.target.value)}
                    placeholder={language === 'ar' ? 'أدخل اسم الملف...' : 'Enter file name...'}
                    className="w-full px-4 py-2 bg-background/50 border border-border rounded-xl text-foreground outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div className="sm:w-48">
                  <label className="text-sm text-muted-foreground block mb-1">{tFileCreator.fileType}</label>
                  <select
                    value={fileType}
                    onChange={(e) => setFileType(e.target.value as any)}
                    className="w-full px-4 py-2 bg-background/50 border border-border rounded-xl text-foreground outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="text">{tFileCreator.text}</option>
                    <option value="json">{tFileCreator.json}</option>
                    <option value="html">{tFileCreator.html}</option>
                    <option value="css">{tFileCreator.css}</option>
                    <option value="javascript">{tFileCreator.javascript}</option>
                    <option value="python">{tFileCreator.python}</option>
                    <option value="markdown">{tFileCreator.markdown}</option>
                  </select>
                </div>
              </div>

              {/* الأمثلة */}
              <div className="flex flex-wrap gap-2 mb-3">
                <span className="text-xs text-muted-foreground">{tFileCreator.examples}:</span>
                <button
                  onClick={() => loadExample("text")}
                  className="text-xs bg-secondary/20 hover:bg-secondary/30 px-2 py-1 rounded transition"
                >
                  {tFileCreator.example1}
                </button>
                <button
                  onClick={() => loadExample("json")}
                  className="text-xs bg-secondary/20 hover:bg-secondary/30 px-2 py-1 rounded transition"
                >
                  {tFileCreator.example2}
                </button>
                <button
                  onClick={() => loadExample("html")}
                  className="text-xs bg-secondary/20 hover:bg-secondary/30 px-2 py-1 rounded transition"
                >
                  {tFileCreator.example3}
                </button>
                <button
                  onClick={() => loadExample("python")}
                  className="text-xs bg-secondary/20 hover:bg-secondary/30 px-2 py-1 rounded transition"
                >
                  {tFileCreator.example4}
                </button>
              </div>

              {/* محتوى الملف */}
              <div>
                <label className="text-sm text-muted-foreground block mb-1">{tFileCreator.fileContent}</label>
                <textarea
                  value={fileContent}
                  onChange={(e) => setFileContent(e.target.value)}
                  placeholder={language === 'ar' ? 'اكتب محتوى الملف هنا...' : 'Write file content here...'}
                  className="w-full px-4 py-3 bg-background/50 border border-border rounded-xl text-foreground outline-none focus:ring-2 focus:ring-primary resize-none font-mono text-sm min-h-[300px]"
                  style={{ direction: 'ltr' }}
                />
              </div>

              {/* الأزرار */}
              <div className="flex flex-wrap gap-2 mt-4">
                <button
                  onClick={saveFile}
                  className="px-4 py-2 bg-primary text-white rounded-xl hover:bg-primary/90 transition flex items-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  {tFileCreator.save}
                </button>
                <button
                  onClick={downloadFile}
                  className="px-4 py-2 bg-green-600 text-white rounded-xl hover:bg-green-700 transition flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  {tFileCreator.download}
                </button>
                <button
                  onClick={copyContent}
                  className="px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition flex items-center gap-2"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? (language === 'ar' ? 'تم النسخ' : 'Copied') : tFileCreator.copy}
                </button>
                <button
                  onClick={clearContent}
                  className="px-4 py-2 bg-red-500/20 text-red-400 rounded-xl hover:bg-red-500/30 transition flex items-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  {tFileCreator.clear}
                </button>
              </div>

              {!user && (
                <div className="mt-4 bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 text-center">
                  <p className="text-sm text-amber-400">{tFileCreator.loginRequired}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* أنماط CSS */}
      <style>{`
        @keyframes gradient-xy {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
        .animate-gradient-xy {
          background-size: 400% 400%;
          animation: gradient-xy 15s ease infinite;
        }
        @keyframes float {
          0%, 100% { transform: translateY(0px) scale(1); opacity: 0.3; }
          50% { transform: translateY(-30px) scale(1.5); opacity: 0.8; }
        }
        .animate-float {
          animation: float linear infinite;
        }
      `}</style>
    </div>
  );
}