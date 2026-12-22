import { logActivity } from "@/lib/activity";
import { useState, useEffect } from "react";
import { useParams, Link } from "wouter";
import { downloadToolFile } from "@/lib/upload";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Copy, CheckCircle, Coins, ArrowRight, Download, Eye, Lock } from "lucide-react";
import PurchaseScanDialog from "@/components/tools/PurchaseScanDialog";

import { readJSON, parseOr } from "@/lib/safe-storage";
import { catalogTools } from "@/data/tools-catalog";
// زيادة عدد الاستخدامات للأداة
const incrementToolUses = (toolId: number) => {
  const currentUses = parseInt(localStorage.getItem(`tool_uses_${toolId}`) || "0");
  const newUses = currentUses + 1;
  localStorage.setItem(`tool_uses_${toolId}`, newUses.toString());
  localStorage.setItem("satool_tools_updated", Date.now().toString());
  console.log(`📊 أداة ID: ${toolId} - عدد الاستخدامات الجديد: ${newUses}`);
};

// الأدوات الثابتة (الافتراضية)
const staticTools: Record<string, any> = {
  "ip-lookup": {
    id: 1,
    name: "بحث IP",
    description: "اعرف معلومات أي عنوان IP",
    code: `import requests\n\ndef get_ip_info(ip):\n    try:\n        response = requests.get(f'http://ip-api.com/json/{ip}')\n        data = response.json()\n        return {\n            "IP": ip,\n            "الدولة": data.get('country'),\n            "المدينة": data.get('city'),\n            "مزود الخدمة": data.get('isp')\n        }\n    except:\n        return {"error": "حدث خطأ"}\n\nif __name__ == "__main__":\n    ip = input("أدخل IP: ")\n    print(get_ip_info(ip))`,
    isPremium: false,
    pointsCost: 0
  },
  "dns-lookup": {
    id: 2,
    name: "فحص DNS",
    description: "استعلم عن سجلات DNS",
    code: `import dns.resolver\n\ndef dns_lookup(domain, record_type='A'):\n    try:\n        answers = dns.resolver.resolve(domain, record_type)\n        return [str(rdata) for rdata in answers]\n    except:\n        return ["لم يتم العثور على سجلات"]\n\nif __name__ == "__main__":\n    domain = input("أدخل اسم النطاق: ")\n    record_type = input("نوع السجل (A, MX, TXT): ") or 'A'\n    print(dns_lookup(domain, record_type))`,
    isPremium: false,
    pointsCost: 0
  },
  "ping": {
    id: 3,
    name: "اختبار Ping",
    description: "اختبر سرعة الاستجابة",
    code: `import subprocess\nimport platform\n\ndef ping_host(host):\n    param = '-n' if platform.system().lower() == 'windows' else '-c'\n    command = ['ping', param, '4', host]\n    result = subprocess.run(command, capture_output=True, text=True)\n    return result.stdout\n\nif __name__ == "__main__":\n    host = input("أدخل العنوان: ")\n    print(ping_host(host))`,
    isPremium: false,
    pointsCost: 0
  },
  "http-headers": {
    id: 4,
    name: "HTTP Headers",
    description: "اعرض ترويسات HTTP",
    code: `import requests\n\ndef get_headers(url):\n    try:\n        response = requests.get(url, timeout=10)\n        return dict(response.headers)\n    except:\n        return {"error": "حدث خطأ"}\n\nif __name__ == "__main__":\n    url = input("أدخل الرابط: ")\n    print(get_headers(url))`,
    isPremium: false,
    pointsCost: 0
  },
  "password-gen": {
    id: 5,
    name: "مولد كلمة مرور",
    description: "أنشئ كلمات مرور قوية",
    code: `import random\nimport string\n\ndef generate_password(length=16):\n    chars = string.ascii_letters + string.digits + "!@#$%^&*"\n    return ''.join(random.choice(chars) for _ in range(length))\n\nif __name__ == "__main__":\n    try:\n        length = int(input("أدخل طول كلمة المرور: ") or 16)\n        print(f"كلمة المرور: {generate_password(length)}")\n    except:\n        print(f"كلمة المرور: {generate_password()}")`,
    isPremium: false,
    pointsCost: 0
  },
  "json-editor": {
    id: 6,
    name: "محرر JSON",
    description: "تحقق من صحة JSON ونسّقه",
    code: `import json\n\ndef format_json(json_string):\n    try:\n        parsed = json.loads(json_string)\n        return json.dumps(parsed, indent=2, ensure_ascii=False)\n    except json.JSONDecodeError as e:\n        return f"خطأ: {e}"\n\nif __name__ == "__main__":\n    print("أدخل JSON:")\n    lines = []\n    while True:\n        line = input()\n        if line:\n            lines.append(line)\n        else:\n            break\n    json_text = '\\n'.join(lines)\n    print(format_json(json_text))`,
    isPremium: false,
    pointsCost: 0
  }
};

// Paid built-in tools carry no code in the bundle; the server returns it only to owners.
const fetchToolCode = (serverKey: string, setTool: (fn: any) => void) =>
  api<{ code: string }>("GET", `/api/builtin/code/${encodeURIComponent(serverKey)}`)
    .then((c) => setTool((x: any) => (x && (x.serverKey || (x.slug && `builtin:${x.slug}`)) === serverKey ? { ...x, code: c.code } : x)))
    .catch(() => { /* not owned or offline: the code stays hidden */ });

export default function ToolRunner() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug || "";
  const { user, removePoints, refreshUser } = useAuth() as any;
  const [copied, setCopied] = useState(false);
  const [tool, setTool] = useState<any>(null);
  const [hasPurchased, setHasPurchased] = useState(false);
  const [purchasing, setPurchasing] = useState(false);
  const [gateOpen, setGateOpen] = useState(false);

  useEffect(() => {
    // 1. البحث في localStorage (الأدوات المرفوعة من صفحة الأدمن)
    const stored = localStorage.getItem("satool_uploaded_tools");
    let foundTool = null;
    
    if (stored) {
      const uploadedTools = parseOr<any>(stored, []);
      foundTool = uploadedTools.find((t: any) => 
        t.slug === slug || 
        t.name === slug || 
        t.name?.replace(/\s+/g, "_") === slug
      );
      if (foundTool) {
        const uses = parseInt(localStorage.getItem(`tool_uses_${foundTool.id}`) || "0");
        foundTool.uses = uses;
        if (Number(foundTool.price) > 0) {
          foundTool.serverKey = `upload:${foundTool.id}`;
          foundTool.pointsCost = Number(foundTool.price);
          foundTool.isPremium = true;
        }
      }
    }
    
    // 2. البحث في أدوات المجتمع (satool_user_tools)
    if (!foundTool) {
      const communityStored = localStorage.getItem("satool_user_tools");
      if (communityStored) {
        const communityTools = parseOr<any>(communityStored, []);
        foundTool = communityTools.find((t: any) => 
          t.slug === slug || 
          `community_${t.id}` === slug ||
          t.name === slug
        );
        if (foundTool) {
          const uses = parseInt(localStorage.getItem(`tool_uses_${foundTool.id}`) || "0");
          foundTool.uses = uses;
          foundTool.isPremium = foundTool.price > 0;
          foundTool.pointsCost = foundTool.price;
          foundTool.community = true;
        }
      }
    }
    
    // 3. البحث في الأدوات الثابتة
    if (!foundTool) {
      foundTool = staticTools[slug] || catalogTools.find((t) => t.slug === slug) || null;
      if (foundTool) {
        const uses = parseInt(localStorage.getItem(`tool_uses_${foundTool.id}`) || "0");
        foundTool.uses = uses;
      }
    }
    
    setTool(foundTool || null);
    if (foundTool?.community && user) {
      api<{ purchases: { tool_id: string }[] }>("GET", "/api/tools/purchases").then(async (r) => {
        const mine = foundTool.userId === user.id || user.role === "admin" || r.purchases.some((p) => p.tool_id === String(foundTool.id));
        if (!mine) return;
        setHasPurchased(true);
        if (!foundTool.code) { try { const c = await api<{ code: string }>("GET", `/api/tools/code/${foundTool.id}`); setTool((x: any) => ({ ...x, code: c.code })); } catch { /* ignore */ } }
      }).catch(() => {});
    }
    
    // Built-in tools: ownership is the server's tool_purchases list (the browser cannot grant it)
    if (foundTool && user && !foundTool.community && (foundTool.slug || foundTool.serverKey)) {
      const key = foundTool.serverKey || `builtin:${foundTool.slug}`;
      api<{ purchases: { tool_id: string }[] }>("GET", "/api/tools/purchases")
        .then((r) => {
          const owned = r.purchases.some((p) => p.tool_id === key);
          setHasPurchased(owned);
          if (owned && (!foundTool.code || foundTool.serverKey)) fetchToolCode(key, setTool); // server-gated tools always take their code from the server
        })
        .catch(() => setHasPurchased(false));
    }
  }, [slug, user]);

  const handlePurchase = async () => {
    if (!user) {
      alert("❌ يجب تسجيل الدخول أولاً");
      return;
    }
    // community and built-in tools: scan first, then the server charges and records ownership (see PurchaseScanDialog)
    if (tool.community || tool.slug || tool.serverKey) { setGateOpen(true); return; }
    
    if (user.points < tool.pointsCost) {
      alert(`❌ رصيدك غير كافٍ. تحتاج ${tool.pointsCost} نقطة`);
      return;
    }
    
    setPurchasing(true);
    
    // خصم النقاط (يتأكد منه الخادم)
    if (tool.pointsCost > 0) {
      const charged = await removePoints(tool.pointsCost);
      if (!charged) {
        setPurchasing(false);
        alert("❌ تعذر خصم النقاط. تحقق من رصيدك وحاول مرة أخرى");
        return;
      }
    }
    
    // تسجيل أن المستخدم اشترى هذه الأداة
    localStorage.setItem(`tool_purchased_${user.id}_${tool.id}`, "true");
    try {
      const list = readJSON<any>(`satool_purchased_tools_${user.id}`, []);
      if (!list.includes(tool.id)) localStorage.setItem(`satool_purchased_tools_${user.id}`, JSON.stringify([...list, tool.id]));
      logActivity(user.id, "tool", `فتحت الأداة "${tool.name}"`);
    } catch { /* ignore */ }
    
    // زيادة عدد الاستخدامات
    incrementToolUses(tool.id);
    
    setHasPurchased(true);
    setPurchasing(false);
    
    alert(`✅ تم شراء الأداة بنجاج! تم خصم ${tool.pointsCost} نقطة`);
  };

  const copyCode = () => {
    navigator.clipboard.writeText(tool.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadFile = () => {
    const blob = new Blob([tool.code], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${tool.name.replace(/\s+/g, "_")}.py`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!tool) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-white mb-4">⚠️ الأداة غير موجودة</h1>
        <Link href="/tools" className="text-primary hover:underline">← العودة للأدوات</Link>
      </div>
    );
  }

  const isOwnTool = !!user && (tool.userId === user.id || user.role === "admin"); // owners and admins are exempt from purchase
  const gated = !!(tool.community || tool.slug || tool.serverKey);
  const serverKey: string | undefined = tool.serverKey || (tool.slug ? `builtin:${tool.slug}` : undefined);
  const isPurchasable = gated ? !hasPurchased && !isOwnTool : tool.isPremium && !hasPurchased;
  const canViewCode = gated ? (hasPurchased || isOwnTool) : (!tool.isPremium || hasPurchased);

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {gateOpen && gated && (
        <PurchaseScanDialog
          kind={tool.community ? "community" : "builtin"}
          toolId={tool.community ? String(tool.id) : String(serverKey)}
          toolName={tool.name} price={Number(tool.pointsCost) || 0}
          onClose={() => setGateOpen(false)}
          onDone={async (r) => {
            setGateOpen(false);
            setHasPurchased(true); refreshUser?.();
            if (tool.community) { try { const c = await api<{ code: string }>("GET", `/api/tools/code/${tool.id}`); setTool((x: any) => ({ ...x, code: c.code })); } catch { /* shown on reload */ } }
            if (!tool.community && serverKey) fetchToolCode(serverKey, setTool);
            alert(r.points !== undefined && Number(tool.pointsCost) > 0 ? `✅ تم الشراء. رصيدك الآن ${r.points} نقطة.` : "✅ أُضيفت الأداة إلى مكتبتك.");
          }}
        />
      )}
      <Link href="/tools" className="inline-flex items-center gap-2 text-muted-foreground hover:text-white mb-6">
        <ArrowRight className="w-4 h-4" /> العودة للأدوات
      </Link>

      <div className="bg-card border border-border rounded-2xl p-6">
        <h1 className="text-2xl font-bold text-white">{tool.name}</h1>
        <p className="text-muted-foreground mt-2">{tool.description || "أداة مرفوعة"}</p>

        <div className="flex flex-wrap gap-2 mt-3">
          <span className="text-xs bg-secondary px-2 py-0.5 rounded">{tool.language || "Python"}</span>
          <span className="text-xs bg-secondary px-2 py-0.5 rounded">{tool.categoryName || "أدوات متقدمة"}</span>
          {tool.isPremium && (
            <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded flex items-center gap-1">
              <Coins className="w-3 h-3" /> {tool.pointsCost} نقاط
            </span>
          )}
          <span className="text-xs bg-secondary px-2 py-0.5 rounded">📊 {tool.uses || 0} استخدام</span>
          {hasPurchased && <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded">✅ تم الشراء</span>}
        </div>

        {tool.isPremium && (
          <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3 my-4 flex items-center gap-2">
            <Coins className="w-4 h-4 text-amber-400" />
            <span className="text-amber-400">تكلف {tool.pointsCost} نقاط (شراء لمرة واحدة)</span>
          </div>
        )}

        {isPurchasable && (
          <button
            onClick={handlePurchase}
            disabled={purchasing}
            className="w-full py-3 bg-amber-500 text-white rounded-xl font-bold hover:bg-amber-600 mb-4 flex items-center justify-center gap-2"
          >
            <Lock className="w-4 h-4" />
            {purchasing ? "جاري الشراء..." : !(Number(tool.pointsCost) > 0) ? "إضافة الأداة بعد الفحص" : `شراء الأداة (${tool.pointsCost} نقطة)`}
          </button>
        )}

        {canViewCode && (
          <>
            <div className="flex gap-3 mb-4">
              <button
                onClick={copyCode}
                className="flex-1 py-3 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 flex items-center justify-center gap-2"
              >
                <Copy className="w-4 h-4" /> نسخ الكود
              </button>
              <button
                onClick={downloadFile}
                className="px-4 py-3 bg-green-600 text-white rounded-xl font-bold hover:bg-green-700 flex items-center gap-2"
              >
                <Download className="w-4 h-4" /> تحميل
              </button>
            </div>

            <div className="mt-4">
              <div className="flex justify-between items-center mb-2">
                <h3 className="text-white font-bold">الكود:</h3>
                <button onClick={copyCode} className="px-3 py-1 bg-blue-600 text-white rounded-lg text-sm flex items-center gap-1">
                  {copied ? <CheckCircle className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? "تم النسخ" : "نسخ"}
                </button>
              </div>
              <pre className="bg-black p-4 rounded-lg overflow-x-auto text-sm text-green-400 whitespace-pre-wrap max-h-96 overflow-y-auto">
                {tool.code}
              </pre>
            </div>
          </>
        )}

        {tool.community && tool.fileId && (hasPurchased || !tool.isPremium) && (
          <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
            <div className="flex flex-wrap items-center gap-3">
              <Download className="w-5 h-5 text-amber-400" />
              <div className="flex-1 min-w-0"><div className="font-medium truncate" dir="ltr" style={{ textAlign: "right" }}>{tool.fileName}</div>{tool.fileSize ? <div className="text-xs text-muted-foreground">{(tool.fileSize / 1048576).toFixed(1)} MB</div> : null}</div>
              <button onClick={async () => { try { await downloadToolFile(tool.fileId, tool.fileName || "tool"); } catch { alert("تعذر تحميل الملف"); } }} className="rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground">تحميل الملف</button>
            </div>
            <p className="mt-2 text-xs text-amber-300">هذا الملف رفعه مستخدم ولم تفحصه المنصة. افحصه وشغّله في بيئة آمنة فقط.</p>
          </div>
        )}
        {!canViewCode && !isPurchasable && (
          <div className="text-center py-8">
            <Lock className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">قم بشراء الأداة لعرض الكود</p>
          </div>
        )}
      </div>
    </div>
  );
}