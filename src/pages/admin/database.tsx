import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { useLocation, Link } from "wouter";
import { 
  Shield, 
  Database, 
  Download, 
  Upload, 
  Trash2, 
  RefreshCw,
  Server,
  HardDrive,
  Clock,
  CheckCircle,
  AlertTriangle,
  FileJson,
  FileText,
  Archive,
  Save,
  RotateCcw,
  Terminal,
  Activity,
  Users,
  Wrench,
  MessageCircle,
  Ticket,
  Gift
} from "lucide-react";

// never export/back up/restore secrets, server-owned balances, or the backups themselves
const isExcludedKey = (key: string) => key === 'backups' || key === 'satool_token' || key.startsWith('user_points_');

export default function AdminDatabasePage() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [loading, setLoading] = useState(false);
  const [backupList, setBackupList] = useState<any[]>([]);
  const [dbStats, setDbStats] = useState({
    totalUsers: 0,
    totalTools: 0,
    totalMessages: 0,
    totalTickets: 0,
    totalGifts: 0,
    totalBackups: 0,
    dbSize: "0 KB"
  });

  useEffect(() => {
    if (!isLoading && (!user || user.role !== "admin")) {
      setLocation("/");
    }
  }, [user, isLoading]);

  useEffect(() => {
    if (user?.role !== "admin") return;
    loadStats();
    loadBackups();
  }, [user]);

  const loadStats = () => {
    try {
      const users = JSON.parse(localStorage.getItem('app_users') || '[]');
      const tools = JSON.parse(localStorage.getItem('satool_uploaded_tools') || '[]');
      const messages = JSON.parse(localStorage.getItem('chat_messages') || '[]');
      const tickets = JSON.parse(localStorage.getItem('support_tickets') || '[]');
      const gifts = JSON.parse(localStorage.getItem('gifts') || '[]');
      const backups = JSON.parse(localStorage.getItem('backups') || '[]');

      let totalSize = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key) {
          const value = localStorage.getItem(key);
          if (value) {
            totalSize += value.length * 2;
          }
        }
      }

      setDbStats({
        totalUsers: users.length,
        totalTools: tools.length,
        totalMessages: messages.length,
        totalTickets: tickets.length,
        totalGifts: gifts.length,
        totalBackups: backups.length,
        dbSize: formatFileSize(totalSize)
      });
    } catch (error) {
      console.error("Error loading stats:", error);
    }
  };

  const loadBackups = () => {
    try {
      const backups = JSON.parse(localStorage.getItem('backups') || '[]');
      setBackupList(backups);
    } catch (error) {
      console.error("Error loading backups:", error);
      setBackupList([]);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    if (bytes < 1073741824) return (bytes / 1048576).toFixed(1) + ' MB';
    return (bytes / 1073741824).toFixed(1) + ' GB';
  };

  const createBackup = () => {
    setLoading(true);
    
    try {
      const backupData = {
        id: Date.now(),
        createdAt: new Date().toISOString(),
        data: {}
      };

      const fullData: any = {};
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && !isExcludedKey(key)) {
          try {
            const value = localStorage.getItem(key);
            if (value) {
              fullData[key] = JSON.parse(value);
            }
          } catch {
            fullData[key] = localStorage.getItem(key);
          }
        }
      }
      backupData.data = fullData;

      const backups = JSON.parse(localStorage.getItem('backups') || '[]');
      backups.push(backupData);
      localStorage.setItem('backups', JSON.stringify(backups));

      const backupJson = JSON.stringify(backupData, null, 2);
      const blob = new Blob([backupJson], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      loadBackups();
      loadStats();
      alert('✅ تم إنشاء النسخة الاحتياطية بنجاح!');
    } catch (error) {
      console.error("Error creating backup:", error);
      alert('❌ حدث خطأ أثناء إنشاء النسخة الاحتياطية');
    }
    
    setLoading(false);
  };

  const restoreBackup = (backupId: number) => {
    if (!confirm('⚠️ هل أنت متأكد من استعادة هذه النسخة؟ سيتم استبدال جميع البيانات الحالية!')) return;

    try {
      const backups = JSON.parse(localStorage.getItem('backups') || '[]');
      const backup = backups.find((b: any) => b.id === backupId);
      
      if (!backup) {
        alert('❌ النسخة غير موجودة!');
        return;
      }

      setLoading(true);

      const data = backup.data;
      for (const key in data) {
        if (Object.prototype.hasOwnProperty.call(data, key) && !isExcludedKey(key)) {
          localStorage.setItem(key, JSON.stringify(data[key]));
        }
      }

      loadStats();
      loadBackups();
      alert('✅ تم استعادة النسخة الاحتياطية بنجاح!');
      setTimeout(() => window.location.reload(), 1500);
    } catch (error) {
      console.error("Error restoring backup:", error);
      alert('❌ حدث خطأ أثناء استعادة النسخة');
    }
    
    setLoading(false);
  };

  const deleteBackup = (backupId: number) => {
    if (!confirm('⚠️ هل أنت متأكد من حذف هذه النسخة؟')) return;

    try {
      const backups = JSON.parse(localStorage.getItem('backups') || '[]');
      const filtered = backups.filter((b: any) => b.id !== backupId);
      localStorage.setItem('backups', JSON.stringify(filtered));
      loadBackups();
      alert('✅ تم حذف النسخة!');
    } catch (error) {
      console.error("Error deleting backup:", error);
      alert('❌ حدث خطأ أثناء حذف النسخة');
    }
  };

  const exportData = (type: string) => {
    try {
      let data: any = {};
      let filename = '';

      switch (type) {
        case 'users':
          data = JSON.parse(localStorage.getItem('app_users') || '[]');
          filename = 'users_export.json';
          break;
        case 'tools':
          data = JSON.parse(localStorage.getItem('satool_uploaded_tools') || '[]');
          filename = 'tools_export.json';
          break;
        case 'messages':
          data = JSON.parse(localStorage.getItem('chat_messages') || '[]');
          filename = 'messages_export.json';
          break;
        case 'tickets':
          data = JSON.parse(localStorage.getItem('support_tickets') || '[]');
          filename = 'tickets_export.json';
          break;
        case 'full':
          const fullData: any = {};
          for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && !isExcludedKey(key)) {
              try {
                fullData[key] = JSON.parse(localStorage.getItem(key) || '');
              } catch {
                fullData[key] = localStorage.getItem(key);
              }
            }
          }
          data = fullData;
          filename = 'full_export.json';
          break;
        default:
          return;
      }

      const json = JSON.stringify(data, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      alert(`✅ تم تصدير ${type} بنجاح!`);
    } catch (error) {
      console.error("Error exporting data:", error);
      alert('❌ حدث خطأ أثناء التصدير');
    }
  };

  const clearAllData = () => {
    if (!confirm('⚠️ تحذير شديد! هل أنت متأكد من مسح جميع البيانات؟ هذا الإجراء لا يمكن التراجع عنه!')) return;
    if (!confirm('⚠️ تأكيد نهائي: سيتم مسح كل البيانات المحلية وتسجيل الخروج. هل تريد المتابعة؟')) return;

    try {
      localStorage.clear();
      alert('✅ تم مسح جميع البيانات! سيتم تحديث الصفحة.');
      setTimeout(() => window.location.reload(), 1500);
    } catch (error) {
      console.error("Error clearing data:", error);
      alert('❌ حدث خطأ أثناء مسح البيانات');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-primary"></div>
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return null;
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* رأس الصفحة */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2">
            <Database className="w-8 h-8 text-primary" />
            <h1 className="text-3xl font-bold">🗄️ إدارة قاعدة البيانات</h1>
          </div>
          <p className="text-muted-foreground mt-1">إدارة البيانات، النسخ الاحتياطي، والتصدير</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={createBackup}
            disabled={loading}
            className="px-4 py-2 bg-primary text-white rounded-xl text-sm hover:bg-primary/90 transition flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            {loading ? 'جاري...' : 'إنشاء نسخة احتياطية'}
          </button>
          <button
            onClick={() => exportData('full')}
            className="px-4 py-2 bg-green-500/20 text-green-400 rounded-xl text-sm hover:bg-green-500/30 transition flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            تصدير الكل
          </button>
          <button
            onClick={clearAllData}
            className="px-4 py-2 bg-red-500/20 text-red-400 rounded-xl text-sm hover:bg-red-500/30 transition flex items-center gap-2"
          >
            <Trash2 className="w-4 h-4" />
            مسح الكل
          </button>
        </div>
      </div>

      {/* إحصائيات قاعدة البيانات */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        <StatCard icon={<Users className="w-4 h-4 text-blue-400" />} value={dbStats.totalUsers} label="المستخدمين" />
        <StatCard icon={<Wrench className="w-4 h-4 text-green-400" />} value={dbStats.totalTools} label="الأدوات" />
        <StatCard icon={<MessageCircle className="w-4 h-4 text-purple-400" />} value={dbStats.totalMessages} label="الرسائل" />
        <StatCard icon={<Ticket className="w-4 h-4 text-yellow-400" />} value={dbStats.totalTickets} label="التذاكر" />
        <StatCard icon={<Gift className="w-4 h-4 text-pink-400" />} value={dbStats.totalGifts} label="الهدايا" />
        <StatCard icon={<HardDrive className="w-4 h-4 text-amber-400" />} value={dbStats.dbSize} label="حجم البيانات" />
      </div>

      {/* بطاقات التصدير */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <ExportCard 
          title="المستخدمين"
          icon={<Users className="w-5 h-5" />}
          onClick={() => exportData('users')}
          color="from-blue-500/20 to-blue-600/20"
        />
        <ExportCard 
          title="الأدوات"
          icon={<Wrench className="w-5 h-5" />}
          onClick={() => exportData('tools')}
          color="from-green-500/20 to-green-600/20"
        />
        <ExportCard 
          title="الرسائل"
          icon={<MessageCircle className="w-5 h-5" />}
          onClick={() => exportData('messages')}
          color="from-purple-500/20 to-purple-600/20"
        />
        <ExportCard 
          title="التذاكر"
          icon={<Ticket className="w-5 h-5" />}
          onClick={() => exportData('tickets')}
          color="from-yellow-500/20 to-yellow-600/20"
        />
      </div>

      {/* قائمة النسخ الاحتياطية */}
      <div className="bg-card border border-border rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Archive className="w-5 h-5 text-primary" />
            📦 النسخ الاحتياطية
          </h2>
          <span className="text-xs text-muted-foreground">{backupList.length} نسخة</span>
        </div>

        {backupList.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Database className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p>لا توجد نسخ احتياطية</p>
            <p className="text-sm">اضغط على "إنشاء نسخة احتياطية" لحفظ البيانات</p>
          </div>
        ) : (
          <div className="space-y-3">
            {[...backupList].reverse().map((backup: any) => (
              <div 
                key={backup.id}
                className="flex items-center justify-between p-3 bg-secondary/10 rounded-lg hover:bg-secondary/20 transition"
              >
                <div className="flex items-center gap-3">
                  <FileJson className="w-5 h-5 text-amber-400" />
                  <div>
                    <p className="font-medium text-sm">
                      نسخة {new Date(backup.createdAt).toLocaleDateString('ar-SA')}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(backup.createdAt).toLocaleTimeString('ar-SA')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => restoreBackup(backup.id)}
                    className="p-1.5 text-green-400 hover:bg-green-500/20 rounded transition"
                    title="استعادة"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      const json = JSON.stringify(backup, null, 2);
                      const blob = new Blob([json], { type: 'application/json' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `backup_${backup.id}.json`;
                      document.body.appendChild(a);
                      a.click();
                      document.body.removeChild(a);
                      URL.revokeObjectURL(url);
                    }}
                    className="p-1.5 text-blue-400 hover:bg-blue-500/20 rounded transition"
                    title="تحميل"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => deleteBackup(backup.id)}
                    className="p-1.5 text-red-400 hover:bg-red-500/20 rounded transition"
                    title="حذف"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* معلومات إضافية */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-card border border-border rounded-xl p-4">
          <h3 className="font-bold flex items-center gap-2 mb-2">
            <Terminal className="w-4 h-4 text-primary" />
            معلومات تقنية
          </h3>
          <ul className="space-y-1 text-sm text-muted-foreground">
            <li>📌 نوع التخزين: LocalStorage</li>
            <li>📌 عدد المفاتيح: {localStorage.length}</li>
            <li>📌 حجم التخزين: {dbStats.dbSize}</li>
            <li>📌 آخر نسخة: {backupList.length > 0 ? new Date(backupList[backupList.length - 1].createdAt).toLocaleString('ar-SA') : 'لا توجد'}</li>
          </ul>
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <h3 className="font-bold flex items-center gap-2 mb-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            تنبيهات
          </h3>
          <ul className="space-y-1 text-sm">
            <li className="flex items-center gap-2 text-yellow-400">
              <AlertTriangle className="w-3 h-3" />
              تأكد من عمل نسخ احتياطية دورية
            </li>
            <li className="flex items-center gap-2 text-green-400">
              <CheckCircle className="w-3 h-3" />
              البيانات محفوظة محلياً في المتصفح
            </li>
            <li className="flex items-center gap-2 text-red-400">
              <AlertTriangle className="w-3 h-3" />
              مسح البيانات نهائي لا يمكن التراجع عنه
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

// ======== مكونات مساعدة ========
function StatCard({ icon, value, label }: any) {
  return (
    <div className="bg-card border border-border rounded-xl p-3 text-center hover:border-primary/30 transition">
      <div className="flex justify-center mb-1">{icon}</div>
      <p className="text-lg font-bold">{value}</p>
      <p className="text-[10px] text-muted-foreground">{label}</p>
    </div>
  );
}

function ExportCard({ title, icon, onClick, color }: any) {
  return (
    <button
      onClick={onClick}
      className={`bg-gradient-to-br ${color} border border-border rounded-xl p-4 hover:scale-[1.02] transition-all text-center w-full`}
    >
      <div className="flex justify-center mb-1">{icon}</div>
      <p className="font-bold text-sm">{title}</p>
      <p className="text-xs text-muted-foreground">تصدير JSON</p>
    </button>
  );
}