import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";

import { readJSON } from "@/lib/safe-storage";
import { api } from "@/lib/api";
export default function AdminReportsPage() {
  const { user } = useAuth();
  const [reportType, setReportType] = useState<"users" | "tools" | "sales" | "points">("users");
  const [reportData, setReportData] = useState<any[]>([]);
  const [dateRange, setDateRange] = useState({ start: "", end: "" });

  useEffect(() => {
    if (user?.role !== "admin") return;
    generateReport();
  }, [reportType, dateRange, user]);

  const generateReport = async () => {
    const read = (key: string): any[] => {
      try {
        const p = readJSON<any>(key, []);
        return Array.isArray(p) ? p : [];
      } catch { return []; }
    };
    let users: any[] = [];
    try { users = (await api<{ users: any[] }>("GET", "/api/admin/users")).users || []; } catch { users = read("app_users"); }
    const tools = read("satool_user_tools");
    
    switch (reportType) {
      case "users":
        setReportData(users.map((u: any) => ({
          الاسم: u.displayName || u.username,
          البريد: u.email || "-",
          النقاط: u.points || 0,
          الدور: u.role,
          تاريخ_التسجيل: u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "-"
        })));
        break;
      case "tools":
        setReportData(tools.map((t: any) => ({
          الاسم: t.name,
          السعر: t.price,
          البائع: t.sellerName,
          المشتريات: t.purchasedBy?.length || 0
        })));
        break;
      case "sales":
        const allPurchases: any[] = [];
        tools.forEach((t: any) => {
          allPurchases.push({
            الأداة: t.name,
            السعر: t.price,
            البائع: t.sellerName,
            تاريخ_البيع: new Date().toLocaleDateString()
          });
        });
        setReportData(allPurchases);
        break;
      case "points":
        setReportData(users.map((u: any) => ({
          الاسم: u.displayName || u.username,
          النقاط: u.points || 0,
          المستوى: Math.floor((u.points || 0) / 100) + 1
        })).sort((a: any, b: any) => b.النقاط - a.النقاط));
        break;
    }
  };

  const exportCSV = () => {
    if (reportData.length === 0) return;
    const headers = Object.keys(reportData[0]);
    const csv = [headers.join(","), ...reportData.map(row => headers.map(h => JSON.stringify(row[h])).join(","))].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${reportType}_report_${new Date().toISOString().split("T")[0]}.csv`;
    link.click();
  };

  const exportPDF = () => {
    alert("📄 سيتم إضافة تصدير PDF قريباً");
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
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">📊 التقارير والإحصائيات المتقدمة</h1>
        <Link href="/admin" className="text-primary">← العودة للوحة</Link>
      </div>

      <div className="bg-card border border-border rounded-xl p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <button onClick={() => setReportType("users")} className={`p-3 rounded-lg transition ${reportType === "users" ? "bg-primary text-white" : "bg-secondary"}`}>👥 المستخدمين</button>
          <button onClick={() => setReportType("tools")} className={`p-3 rounded-lg transition ${reportType === "tools" ? "bg-primary text-white" : "bg-secondary"}`}>🛠️ الأدوات</button>
          <button onClick={() => setReportType("sales")} className={`p-3 rounded-lg transition ${reportType === "sales" ? "bg-primary text-white" : "bg-secondary"}`}>💰 المبيعات</button>
          <button onClick={() => setReportType("points")} className={`p-3 rounded-lg transition ${reportType === "points" ? "bg-primary text-white" : "bg-secondary"}`}>🏆 النقاط</button>
        </div>

        <div className="flex gap-4 mb-6">
          <input type="date" value={dateRange.start} onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })} className="p-2 bg-background border border-border rounded-lg text-white" />
          <input type="date" value={dateRange.end} onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })} className="p-2 bg-background border border-border rounded-lg text-white" />
          <div className="flex gap-2">
            <button onClick={exportCSV} className="px-4 py-2 bg-green-600 rounded-lg">📥 تصدير CSV</button>
            <button onClick={exportPDF} className="px-4 py-2 bg-red-600 rounded-lg">📄 تصدير PDF</button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-secondary/50">
              <tr>
                {reportData[0] && Object.keys(reportData[0]).map(key => <th key={key} className="p-3 text-right">{key}</th>)}
              </tr>
            </thead>
            <tbody>
              {reportData.map((row, idx) => (
                <tr key={idx} className="border-t border-border">
                  {Object.values(row).map((val: any, i) => <td key={i} className="p-3">{val}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-center text-muted-foreground text-sm mt-4">📊 إجمالي السجلات: {reportData.length}</p>
      </div>
    </div>
  );
}