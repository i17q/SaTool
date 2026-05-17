import { useState, useEffect } from "react";
import { Link } from "wouter";
import { useAuth } from "@/lib/auth";
import { Search, Terminal, Activity, Globe, Shield, Zap, Lock, Coins, ShoppingCart, Copy, Download, CheckCircle } from "lucide-react";

const getIcon = (name: string) => {
  const icons: Record<string, React.ElementType> = {
    Terminal, Activity, Globe, Shield, Zap, Search, Lock, ShoppingCart, Copy, Download
  };
  const Icon = icons[name] || Globe;
  return <Icon className="w-5 h-5" />;
};

// دالة لزيادة عدد المشتريات
const incrementToolPurchases = (toolId: number) => {
  const current = localStorage.getItem(`tool_purchases_${toolId}`);
  const newCount = (current ? parseInt(current) : 0) + 1;
  localStorage.setItem(`tool_purchases_${toolId}`, newCount.toString());
  
  const adminTools = localStorage.getItem("satool_uploaded_tools");
  if (adminTools) {
    const tools = JSON.parse(adminTools);
    const index = tools.findIndex((t: any) => t.id === toolId);
    if (index !== -1) {
      tools[index].purchases = (tools[index].purchases || 0) + 1;
      localStorage.setItem("satool_uploaded_tools", JSON.stringify(tools));
    }
  }
};

// جلب جميع الأدوات
const getAllTools = () => {
  const defaultTools = [
    { id: 1, name: "بحث IP", description: "اعرف معلومات أي عنوان IP", icon: "Globe", categoryName: "شبكات", isPremium: false, slug: "ip-lookup", pointsCost: 0, code: `import requests\n\ndef get_ip_info(ip):\n    try:\n        response = requests.get(f'http://ip-api.com/json/{ip}')\n        data = response.json()\n        return {\n            "IP": ip,\n            "الدولة": data.get('country'),\n            "المدينة": data.get('city'),\n            "مزود الخدمة": data.get('isp')\n        }\n    except:\n        return {"error": "حدث خطأ"}\n\nif __name__ == "__main__":\n    ip = input("أدخل IP: ")\n    print(get_ip_info(ip))` },
    { id: 2, name: "فحص DNS", description: "استعلم عن سجلات DNS", icon: "Activity", categoryName: "شبكات", isPremium: false, slug: "dns-lookup", pointsCost: 0, code: `import dns.resolver\n\ndef dns_lookup(domain, record_type='A'):\n    try:\n        answers = dns.resolver.resolve(domain, record_type)\n        return [str(rdata) for rdata in answers]\n    except:\n        return ["لم يتم العثور على سجلات"]\n\nif __name__ == "__main__":\n    domain = input("أدخل اسم النطاق: ")\n    record_type = input("نوع السجل (A, MX, TXT): ") or 'A'\n    print(dns_lookup(domain, record_type))` },
    { id: 3, name: "اختبار Ping", description: "اختبر سرعة الاستجابة", icon: "Zap", categoryName: "شبكات", isPremium: false, slug: "ping", pointsCost: 0, code: `import subprocess\nimport platform\n\ndef ping_host(host):\n    param = '-n' if platform.system().lower() == 'windows' else '-c'\n    command = ['ping', param, '4', host]\n    result = subprocess.run(command, capture_output=True, text=True)\n    return result.stdout\n\nif __name__ == "__main__":\n    host = input("أدخل العنوان: ")\n    print(ping_host(host))` },
    { id: 4, name: "HTTP Headers", description: "اعرض ترويسات HTTP", icon: "Globe", categoryName: "تطوير", isPremium: false, slug: "http-headers", pointsCost: 0, code: `import requests\n\ndef get_headers(url):\n    try:\n        response = requests.get(url, timeout=10)\n        return dict(response.headers)\n    except:\n        return {"error": "حدث خطأ"}\n\nif __name__ == "__main__":\n    url = input("أدخل الرابط: ")\n    print(get_headers(url))` },
    { id: 5, name: "مولد كلمة مرور", description: "أنشئ كلمات مرور قوية", icon: "Lock", categoryName: "أمان", isPremium: false, slug: "password-gen", pointsCost: 0, code: `import random\nimport string\n\ndef generate_password(length=16):\n    chars = string.ascii_letters + string.digits + "!@#$%^&*"\n    return ''.join(random.choice(chars) for _ in range(length))\n\nif __name__ == "__main__":\n    try:\n        length = int(input("أدخل طول كلمة المرور: ") or 16)\n        print(f"كلمة المرور: {generate_password(length)}")\n    except:\n        print(f"كلمة المرور: {generate_password()}")` },
    { id: 6, name: "محرر JSON", description: "تحقق من صحة JSON ونسّقه", icon: "Terminal", categoryName: "تطوير", isPremium: false, slug: "json-editor", pointsCost: 0, code: `import json\n\ndef format_json(json_string):\n    try:\n        parsed = json.loads(json_string)\n        return json.dumps(parsed, indent=2, ensure_ascii=False)\n    except json.JSONDecodeError as e:\n        return f"خطأ: {e}"\n\nif __name__ == "__main__":\n    print("أدخل JSON:")\n    lines = []\n    while True:\n        line = input()\n        if line:\n            lines.append(line)\n        else:\n            break\n    json_text = '\\n'.join(lines)\n    print(format_json(json_text))` },
  ];
  
  const adminTools = (() => {
    const stored = localStorage.getItem("satool_uploaded_tools");
    if (stored) {
      const uploaded = JSON.parse(stored);
      return uploaded.filter((t: any) => t.isActive === true).map((t: any) => ({
        id: t.id,
        name: t.name,
        description: t.description || "أداة مرفوعة",
        icon: "Terminal",
        categoryName: t.categoryName || "أدوات مرفوعة",
        isPremium: t.isPremium === true,
        slug: `admin_${t.id}`,
        pointsCost: t.pointsCost || 5,
        code: t.code || "# كود الأداة المرفوعة",
      }));
    }
    return [];
  })();
  
  return [...defaultTools, ...adminTools];
};

export default function Tools() {
  const { user, removePoints } = useAuth();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("الكل");
  const [allTools, setAllTools] = useState<any[]>([]);
  const [categories, setCategories] = useState<string[]>(["الكل"]);
  const [selectedTool, setSelectedTool] = useState<any>(null);
  const [purchasedTools, setPurchasedTools] = useState<number[]>([]);
  const [copied, setCopied] = useState(false);
  const [purchasing, setPurchasing] = useState(false);

  useEffect(() => {
    loadTools();
    loadPurchasedTools();
  }, [user]);

  const loadTools = () => {
    const tools = getAllTools();
    setAllTools(tools);
    const uniqueCats = ["الكل", ...new Set(tools.map((t: any) => t.categoryName))];
    setCategories(uniqueCats);
  };

  const loadPurchasedTools = () => {
    if (!user) return;
    const purchased = localStorage.getItem(`satool_purchased_tools_${user.id}`);
    setPurchasedTools(purchased ? JSON.parse(purchased) : []);
  };

  const purchaseTool = (tool: any) => {
    if (!user) {
      alert("يجب تسجيل الدخول أولاً");
      return;
    }
    
    if (purchasedTools.includes(tool.id)) {
      setSelectedTool(tool);
      return;
    }
    
    if (tool.pointsCost > 0 && user.points < tool.pointsCost) {
      alert(`⚠️ رصيدك غير كافٍ. تحتاج ${tool.pointsCost} نقطة`);
      return;
    }
    
    setPurchasing(true);
    
    if (tool.pointsCost > 0) {
      removePoints(tool.pointsCost);
    }
    
    const newPurchased = [...purchasedTools, tool.id];
    setPurchasedTools(newPurchased);
    localStorage.setItem(`satool_purchased_tools_${user.id}`, JSON.stringify(newPurchased));
    
    // ✅ زيادة عدد المشتريات
    incrementToolPurchases(tool.id);
    
    // ✅ إرسال إشعار لتحديث الصفحة الرئيسية
    window.dispatchEvent(new Event("toolsUpdated"));
    
    setPurchasing(false);
    alert(`✅ تم شراء "${tool.name}" بنجاح!`);
    setSelectedTool(tool);
    loadTools();
  };

  const copyCode = () => {
    if (selectedTool) {
      navigator.clipboard.writeText(selectedTool.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const downloadCode = () => {
    if (selectedTool) {
      const blob = new Blob([selectedTool.code], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${selectedTool.name.replace(/\s+/g, "_")}.py`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const filteredTools = allTools.filter(tool => {
    const matchesSearch = tool.name.toLowerCase().includes(search.toLowerCase()) ||
                          tool.description.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === "الكل" || tool.categoryName === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  if (selectedTool) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <button onClick={() => setSelectedTool(null)} className="text-muted-foreground hover:text-white mb-6 inline-block">
          ← العودة للأدوات
        </button>
        <div className="bg-card border border-primary/30 rounded-2xl p-6">
          <h1 className="text-2xl font-bold text-white">{selectedTool.name}</h1>
          <p className="text-muted-foreground mt-2">{selectedTool.description}</p>
          <div className="flex gap-2 mt-3">
            <span className="text-xs bg-secondary px-2 py-0.5 rounded">{selectedTool.categoryName}</span>
            {selectedTool.pointsCost > 0 ? (
              <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded flex items-center gap-1"><Coins className="w-3 h-3" /> {selectedTool.pointsCost}</span>
            ) : (
              <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded">🎁 مجاني</span>
            )}
          </div>
          <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-3 my-4">
            <p className="text-sm text-green-400">✅ تم الشراء! يمكنك نسخ الكود أو تحميله.</p>
          </div>
          <div className="flex gap-3 mb-4">
            <button onClick={copyCode} className="px-4 py-2 bg-blue-600 text-white rounded-lg flex items-center gap-2">
              {copied ? <CheckCircle className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? "تم النسخ" : "نسخ الكود"}
            </button>
            <button onClick={downloadCode} className="px-4 py-2 bg-green-600 text-white rounded-lg flex items-center gap-2">
              <Download className="w-4 h-4" /> تحميل الملف
            </button>
          </div>
          <pre className="bg-black p-4 rounded-lg overflow-x-auto text-sm text-green-400 whitespace-pre-wrap max-h-96">
            {selectedTool.code}
          </pre>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">الأدوات</h1>
          <p className="text-muted-foreground">اشتري الأداة (حتى المجانية تحتاج شراء) ثم انسخ الكود</p>
        </div>
        <div className="relative w-full md:w-64">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <input type="text" className="w-full pl-4 pr-10 py-2 bg-card border border-border rounded-lg text-white" placeholder="بحث..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-4 mb-6">
        {categories.map(cat => (
          <button key={cat} onClick={() => setSelectedCategory(cat)} className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${selectedCategory === cat ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-white border border-border"}`}>
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredTools.map(tool => {
          const isPurchased = purchasedTools.includes(tool.id);
          return (
            <div key={tool.id} className="bg-card border border-border rounded-xl p-5 hover:border-primary/50 transition-all">
              <div className="w-12 h-12 bg-background border border-border rounded-lg flex items-center justify-center text-primary mb-4">{getIcon(tool.icon)}</div>
              <h3 className="text-lg font-bold text-white mb-2">{tool.name}</h3>
              <p className="text-muted-foreground text-sm line-clamp-2">{tool.description}</p>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-xs bg-secondary px-2 py-1 rounded">{tool.categoryName}</span>
                {tool.pointsCost > 0 ? (
                  <span className="text-xs bg-amber-500/10 text-amber-500 px-2 py-1 rounded flex items-center gap-1"><Lock className="w-3 h-3" /> {tool.pointsCost} نقاط</span>
                ) : (
                  <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded">مجاني</span>
                )}
              </div>
              <button onClick={() => isPurchased ? setSelectedTool(tool) : purchaseTool(tool)} disabled={purchasing} className={`w-full mt-4 py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-2 ${isPurchased ? "bg-green-600 hover:bg-green-700" : "bg-primary hover:bg-primary/90"} text-white`}>
                <ShoppingCart className="w-4 h-4" />
                {isPurchased ? "عرض الكود" : (tool.pointsCost > 0 ? `شراء (${tool.pointsCost} نقطة)` : "احصل عليها مجاناً")}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}