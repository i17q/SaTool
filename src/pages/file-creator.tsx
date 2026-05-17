import { useState, useCallback } from "react";
import { FileText, Download, Trash2, Code, FileJson, FileType } from "lucide-react";

interface FileFormat {
  ext: string;
  label: string;
  mime: string;
  icon: React.ReactNode;
  placeholder: string;
}

const FILE_FORMATS: FileFormat[] = [
  { ext: "txt",  label: "نص عادي (.txt)",        mime: "text/plain",               icon: <FileText className="w-4 h-4" />, placeholder: "اكتب نصك هنا..." },
  { ext: "py",   label: "Python (.py)",           mime: "text/x-python",            icon: <Code className="w-4 h-4" />,     placeholder: "# كود Python\nprint('مرحبا بالعالم!')" },
  { ext: "js",   label: "JavaScript (.js)",       mime: "text/javascript",          icon: <Code className="w-4 h-4" />,     placeholder: "// كود JavaScript\nconsole.log('Hello World!');" },
  { ext: "ts",   label: "TypeScript (.ts)",       mime: "text/typescript",          icon: <Code className="w-4 h-4" />,     placeholder: "// كود TypeScript\nconst msg: string = 'Hello';" },
  { ext: "html", label: "HTML (.html)",           mime: "text/html",                icon: <Code className="w-4 h-4" />,     placeholder: "<!DOCTYPE html>\n<html>\n<body>\n  <h1>مرحبا</h1>\n</body>\n</html>" },
  { ext: "css",  label: "CSS (.css)",             mime: "text/css",                 icon: <Code className="w-4 h-4" />,     placeholder: "/* CSS styles */\nbody {\n  margin: 0;\n  direction: rtl;\n}" },
  { ext: "json", label: "JSON (.json)",           mime: "application/json",         icon: <FileJson className="w-4 h-4" />, placeholder: '{\n  "اسم": "قيمة"\n}' },
  { ext: "md",   label: "Markdown (.md)",         mime: "text/markdown",            icon: <FileText className="w-4 h-4" />, placeholder: "# العنوان\n\nمحتوى الملف هنا..." },
  { ext: "xml",  label: "XML (.xml)",             mime: "application/xml",          icon: <Code className="w-4 h-4" />,     placeholder: "<?xml version=\"1.0\"?>\n<root>\n  <item>قيمة</item>\n</root>" },
  { ext: "sh",   label: "Shell Script (.sh)",     mime: "text/x-shellscript",       icon: <Code className="w-4 h-4" />,     placeholder: "#!/bin/bash\necho 'مرحبا'" },
  { ext: "sql",  label: "SQL (.sql)",             mime: "application/sql",          icon: <Code className="w-4 h-4" />,     placeholder: "-- استعلام SQL\nSELECT * FROM users;" },
  { ext: "php",  label: "PHP (.php)",             mime: "text/x-php",               icon: <Code className="w-4 h-4" />,     placeholder: "<?php\necho 'مرحبا بالعالم!';" },
  { ext: "yaml", label: "YAML (.yaml)",           mime: "text/yaml",                icon: <FileText className="w-4 h-4" />, placeholder: "key: value\nlist:\n  - item1\n  - item2" },
  { ext: "csv",  label: "CSV (.csv)",             mime: "text/csv",                 icon: <FileType className="w-4 h-4" />, placeholder: "اسم,قيمة\nعمود1,بيانات1" },
];

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function FileCreator() {
  const [format, setFormat] = useState<FileFormat>(FILE_FORMATS[0]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  const selectedFormat = FILE_FORMATS.find(f => f.ext === format.ext) ?? FILE_FORMATS[0];

  function handleFormatChange(ext: string) {
    const f = FILE_FORMATS.find(f => f.ext === ext);
    if (f) setFormat(f);
  }

  function clearAll() {
    setTitle("");
    setContent("");
  }

  const handleDownload = useCallback(() => {
    if (!title.trim()) {
      alert("يرجى إدخال عنوان للملف");
      return;
    }
    if (!content.trim()) {
      alert("يرجى كتابة محتوى الملف");
      return;
    }

    const filename = `${title.trim().replace(/\s+/g, "_")}.${format.ext}`;
    downloadFile(filename, content, format.mime);
  }, [title, content, format]);

  const charCount = content.length;
  const lineCount = content.split("\n").length;

  return (
    <div className="container mx-auto px-4 py-10 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
            <FileText className="w-5 h-5 text-primary" />
          </div>
          منشئ الملفات
        </h1>
        <p className="text-muted-foreground">اختر صيغة الملف، اكتب المحتوى، ثم نزّله مباشرة.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left panel: settings */}
        <div className="lg:col-span-1 space-y-5">
          <div className="bg-card border border-border rounded-xl p-5 space-y-4">
            <h2 className="font-semibold text-white text-sm border-b border-border pb-3">إعدادات الملف</h2>

            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground">صيغة الملف</label>
              <select
                value={format.ext}
                onChange={(e) => handleFormatChange(e.target.value)}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-primary"
              >
                {FILE_FORMATS.map((f) => (
                  <option key={f.ext} value={f.ext}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground">اسم الملف (بدون امتداد)</label>
              <input
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="مثال: my_script"
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-primary"
                dir="ltr"
              />
              {title && (
                <p className="text-[11px] text-primary font-mono">
                  {title.trim().replace(/\s+/g, "_")}.{format.ext}
                </p>
              )}
            </div>

            <div className="bg-background/50 rounded-lg p-3 space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">الأحرف</span>
                <span className="text-white font-mono">{charCount.toLocaleString("ar")}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">الأسطر</span>
                <span className="text-white font-mono">{lineCount.toLocaleString("ar")}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">الحجم التقريبي</span>
                <span className="text-white font-mono">
                  {charCount < 1024 ? `${charCount} B` : `${(charCount / 1024).toFixed(1)} KB`}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-card border border-border rounded-xl p-4">
            <h3 className="text-xs font-semibold text-muted-foreground mb-3">الصيغ المدعومة</h3>
            <div className="flex flex-wrap gap-1.5">
              {FILE_FORMATS.map((f) => (
                <button
                  key={f.ext}
                  onClick={() => handleFormatChange(f.ext)}
                  className={`text-[10px] font-mono px-2 py-0.5 rounded border transition-colors ${
                    format.ext === f.ext
                      ? "bg-primary/20 border-primary/50 text-primary"
                      : "bg-background border-border text-muted-foreground hover:border-primary/30 hover:text-white"
                  }`}
                >
                  .{f.ext}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right panel: editor */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-border bg-background/30">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                {selectedFormat.icon}
                <span className="font-mono">{selectedFormat.label}</span>
              </div>
              <button
                onClick={clearAll}
                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive transition-colors"
              >
                <Trash2 className="w-3 h-3" />
                مسح
              </button>
            </div>

            <textarea
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder={selectedFormat.placeholder}
              className="min-h-[400px] w-full rounded-none border-0 bg-background/20 text-white font-mono text-sm resize-none focus:outline-none placeholder:text-muted-foreground/40 p-4"
              dir="ltr"
            />
          </div>

          <div className="flex gap-3">
            <button
              className="flex-1 gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold py-3 rounded-xl flex items-center justify-center transition-colors"
              onClick={handleDownload}
              disabled={!title.trim() || !content.trim()}
            >
              <Download className="w-4 h-4" />
              تنزيل الملف
            </button>
            <button
              className="px-6 py-3 border border-border text-muted-foreground hover:text-white rounded-xl transition-colors flex items-center gap-2"
              onClick={clearAll}
            >
              <Trash2 className="w-4 h-4" />
              مسح الكل
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}