import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { useLocation } from 'wouter';
import { 
  FileText, 
  Download, 
  Star, 
  MessageCircle, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Eye,
  Search,
  Filter,
  ChevronDown,
  Send,
  User,
  Calendar,
  Code,
  FolderOpen,
  Award,
  Trash2,
  RefreshCw,
  Shield,
  ExternalLink
} from 'lucide-react';
import { 
  getAllSubmissions, 
  updateSubmissionStatus, 
  addSubmissionChatMessage,
  rateSubmission,
  deleteSubmission,
  Submission,
  ChatMessage 
} from '@/lib/submissions';

export default function AdminSubmissionsPage() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);
  const [filter, setFilter] = useState<'all' | 'pending' | 'reviewing' | 'approved' | 'rejected' | 'needs_fixes'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [chatMessage, setChatMessage] = useState('');
  const [ratingValue, setRatingValue] = useState(5);
  const [pointsValue, setPointsValue] = useState(50);
  const [adminNote, setAdminNote] = useState('');

  useEffect(() => {
    if (!isLoading && (!user || user.role !== 'admin')) {
      setLocation('/');
    }
  }, [user, isLoading]);

  const loadSubmissions = () => {
    const data = getAllSubmissions();
    setSubmissions(data);
  };

  useEffect(() => {
    loadSubmissions();
  }, []);

  const handleStatusChange = (id: string, status: Submission['status']) => {
    updateSubmissionStatus(id, status);
    loadSubmissions();
    if (selectedSubmission?.id === id) {
      const updated = getAllSubmissions().find(s => s.id === id);
      setSelectedSubmission(updated || null);
    }
  };

  const handleSendChat = () => {
    if (!selectedSubmission || !chatMessage.trim()) return;
    addSubmissionChatMessage(selectedSubmission.id, 'admin', chatMessage);
    setChatMessage('');
    loadSubmissions();
    const updated = getAllSubmissions().find(s => s.id === selectedSubmission.id);
    setSelectedSubmission(updated || null);
  };

  const handleRate = () => {
    if (!selectedSubmission) return;
    rateSubmission(selectedSubmission.id, ratingValue, pointsValue, adminNote || 'تم التقييم');
    setAdminNote('');
    loadSubmissions();
    const updated = getAllSubmissions().find(s => s.id === selectedSubmission.id);
    setSelectedSubmission(updated || null);
  };

  const handleDelete = (id: string) => {
    if (!confirm('⚠️ هل أنت متأكد من حذف هذه المشاركة؟')) return;
    deleteSubmission(id);
    loadSubmissions();
    if (selectedSubmission?.id === id) {
      setSelectedSubmission(null);
    }
  };

  const filteredSubmissions = submissions.filter(sub => {
    if (filter !== 'all' && sub.status !== filter) return false;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      return sub.title.toLowerCase().includes(term) || 
             sub.displayName.toLowerCase().includes(term) ||
             sub.description.toLowerCase().includes(term);
    }
    return true;
  });

  const getStatusBadge = (status: Submission['status']) => {
    const badges = {
      pending: { color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30', label: '⏳ قيد الانتظار' },
      reviewing: { color: 'bg-blue-500/20 text-blue-400 border-blue-500/30', label: '🔍 قيد المراجعة' },
      approved: { color: 'bg-green-500/20 text-green-400 border-green-500/30', label: '✅ مقبول' },
      rejected: { color: 'bg-red-500/20 text-red-400 border-red-500/30', label: '❌ مرفوض' },
      needs_fixes: { color: 'bg-orange-500/20 text-orange-400 border-orange-500/30', label: '🔧 يحتاج تعديلات' },
    };
    return badges[status] || badges.pending;
  };

  const getTypeIcon = (type: Submission['type']) => {
    const icons = {
      code: <Code className="w-4 h-4" />,
      file: <FolderOpen className="w-4 h-4" />,
      project: <FileText className="w-4 h-4" />,
    };
    return icons[type] || icons.code;
  };

  if (isLoading || !user || user.role !== 'admin') return null;

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* رأس الصفحة */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2">
            <Shield className="w-8 h-8 text-primary" />
            <h1 className="text-3xl font-bold">📤 إدارة المشاركات</h1>
          </div>
          <p className="text-muted-foreground mt-1">مراجعة وتقييم مشاركات المستخدمين</p>
        </div>
        <button
          onClick={loadSubmissions}
          className="px-4 py-2 bg-secondary/20 text-muted-foreground rounded-xl hover:bg-secondary/30 transition flex items-center gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          تحديث
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* القائمة الجانبية - جميع المشاركات */}
        <div className="lg:col-span-1">
          <div className="bg-card border border-border rounded-2xl p-4">
            {/* فلتر */}
            <div className="flex flex-col gap-3 mb-4">
              <div className="relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <input
                  type="text"
                  placeholder="بحث..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pr-10 pl-4 py-2 bg-secondary/20 border border-border rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div className="flex gap-2 flex-wrap">
                {['all', 'pending', 'reviewing', 'approved', 'rejected', 'needs_fixes'].map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f as any)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                      filter === f 
                        ? 'bg-primary/20 text-primary border border-primary/30' 
                        : 'bg-secondary/20 text-muted-foreground hover:bg-secondary/30'
                    }`}
                  >
                    {f === 'all' ? 'الكل' : 
                     f === 'pending' ? '⏳ منتظر' :
                     f === 'reviewing' ? '🔍 مراجعة' :
                     f === 'approved' ? '✅ مقبول' :
                     f === 'rejected' ? '❌ مرفوض' : '🔧 تعديلات'}
                  </button>
                ))}
              </div>
            </div>

            {/* قائمة المشاركات */}
            <div className="space-y-2 max-h-[600px] overflow-y-auto">
              {filteredSubmissions.length === 0 ? (
                <div className="text-center text-muted-foreground py-8">
                  <FileText className="w-12 h-12 mx-auto mb-2 opacity-20" />
                  <p>لا توجد مشاركات</p>
                </div>
              ) : (
                filteredSubmissions.map(sub => (
                  <div
                    key={sub.id}
                    onClick={() => setSelectedSubmission(sub)}
                    className={`p-3 rounded-xl cursor-pointer transition-all border ${
                      selectedSubmission?.id === sub.id
                        ? 'border-primary/50 bg-primary/10'
                        : 'border-transparent hover:bg-secondary/10'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          {getTypeIcon(sub.type)}
                          <span className="font-medium text-sm truncate">{sub.title}</span>
                        </div>
                        <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                          <User className="w-3 h-3" />
                          <span>{sub.displayName}</span>
                          <span className="w-1 h-1 bg-muted-foreground rounded-full" />
                          <Calendar className="w-3 h-3" />
                          <span>{new Date(sub.createdAt).toLocaleDateString('ar')}</span>
                        </div>
                      </div>
                      <div className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${getStatusBadge(sub.status).color}`}>
                        {getStatusBadge(sub.status).label}
                      </div>
                    </div>
                    {sub.rating && (
                      <div className="flex items-center gap-1 mt-1">
                        <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />
                        <span className="text-xs text-yellow-400">{sub.rating}/5</span>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* تفاصيل المشاركة المختارة */}
        <div className="lg:col-span-2">
          {selectedSubmission ? (
            <div className="bg-card border border-border rounded-2xl p-6">
              {/* رأس التفاصيل */}
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h2 className="text-xl font-bold">{selectedSubmission.title}</h2>
                  <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <User className="w-4 h-4" />
                      {selectedSubmission.displayName}
                    </span>
                    <span className="w-1 h-1 bg-muted-foreground rounded-full" />
                    <span className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      {new Date(selectedSubmission.createdAt).toLocaleString('ar')}
                    </span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleDelete(selectedSubmission.id)}
                    className="p-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getStatusBadge(selectedSubmission.status).color}`}>
                    {getStatusBadge(selectedSubmission.status).label}
                  </span>
                </div>
              </div>

              {/* الوصف */}
              <div className="bg-secondary/10 rounded-xl p-4 mb-4">
                <p className="text-muted-foreground">{selectedSubmission.description}</p>
              </div>

              {/* الكود أو الملف */}
              {selectedSubmission.type === 'code' && selectedSubmission.code && (
                <div className="mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium flex items-center gap-2">
                      <Code className="w-4 h-4" />
                      الكود المرفق
                    </span>
                    <button
                      onClick={() => {
                        const blob = new Blob([selectedSubmission.code], { type: 'text/plain' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `submission_${selectedSubmission.id}.txt`;
                        a.click();
                      }}
                      className="text-xs text-primary hover:text-primary/80 flex items-center gap-1"
                    >
                      <Download className="w-3 h-3" />
                      تحميل
                    </button>
                  </div>
                  <pre className="bg-black/30 border border-border rounded-xl p-4 text-sm text-muted-foreground overflow-x-auto max-h-64">
                    {selectedSubmission.code}
                  </pre>
                </div>
              )}

              {selectedSubmission.fileUrl && (
                <div className="mb-4 p-3 bg-secondary/10 rounded-xl flex items-center justify-between">
                  <span className="text-sm flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    {selectedSubmission.fileName || 'ملف مرفق'}
                  </span>
                  <a
                    href={selectedSubmission.fileUrl}
                    download
                    className="text-primary hover:text-primary/80 text-sm flex items-center gap-1"
                  >
                    <Download className="w-4 h-4" />
                    تحميل
                  </a>
                </div>
              )}

              {/* التقييم والنقاط */}
              {selectedSubmission.status !== 'rejected' && (
                <div className="bg-secondary/10 rounded-xl p-4 mb-4">
                  <h3 className="font-medium mb-3 flex items-center gap-2">
                    <Award className="w-4 h-4 text-yellow-400" />
                    التقييم والمكافأة
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-muted-foreground block mb-1">⭐ التقييم (1-5)</label>
                      <select
                        value={ratingValue}
                        onChange={(e) => setRatingValue(parseInt(e.target.value))}
                        disabled={selectedSubmission.status === 'approved'}
                        className="w-full px-3 py-2 bg-background border border-border rounded-lg outline-none focus:ring-2 focus:ring-primary"
                      >
                        {[1,2,3,4,5].map(n => (
                          <option key={n} value={n}>{n} ⭐</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground block mb-1">💎 النقاط</label>
                      <input
                        type="number"
                        value={pointsValue}
                        onChange={(e) => setPointsValue(parseInt(e.target.value) || 0)}
                        disabled={selectedSubmission.status === 'approved'}
                        className="w-full px-3 py-2 bg-background border border-border rounded-lg outline-none focus:ring-2 focus:ring-primary"
                        min="0"
                        step="10"
                      />
                    </div>
                  </div>
                  <div className="mt-2">
                    <label className="text-sm text-muted-foreground block mb-1">ملاحظة التقييم</label>
                    <input
                      type="text"
                      value={adminNote}
                      onChange={(e) => setAdminNote(e.target.value)}
                      disabled={selectedSubmission.status === 'approved'}
                      placeholder="أضف ملاحظة..."
                      className="w-full px-3 py-2 bg-background border border-border rounded-lg outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  {selectedSubmission.status !== 'approved' && (
                    <button
                      onClick={handleRate}
                      className="mt-3 px-4 py-2 bg-yellow-500/20 text-yellow-400 rounded-lg hover:bg-yellow-500/30 transition flex items-center gap-2"
                    >
                      <Star className="w-4 h-4" />
                      تقييم ومنح النقاط
                    </button>
                  )}
                  {selectedSubmission.rating && (
                    <div className="mt-2 flex items-center gap-2 text-sm">
                      <span className="text-green-400">✅ تم التقييم</span>
                      <span className="text-yellow-400">⭐ {selectedSubmission.rating}/5</span>
                      <span className="text-blue-400">💎 +{selectedSubmission.pointsAwarded} نقطة</span>
                    </div>
                  )}
                </div>
              )}

              {/* حالة المشاركة */}
              <div className="flex flex-wrap gap-2 mb-4">
                <button
                  onClick={() => handleStatusChange(selectedSubmission.id, 'reviewing')}
                  className="px-3 py-1.5 bg-blue-500/20 text-blue-400 rounded-lg text-sm hover:bg-blue-500/30 transition"
                >
                  🔍 بدء المراجعة
                </button>
                <button
                  onClick={() => handleStatusChange(selectedSubmission.id, 'approved')}
                  className="px-3 py-1.5 bg-green-500/20 text-green-400 rounded-lg text-sm hover:bg-green-500/30 transition"
                >
                  ✅ قبول
                </button>
                <button
                  onClick={() => handleStatusChange(selectedSubmission.id, 'needs_fixes')}
                  className="px-3 py-1.5 bg-orange-500/20 text-orange-400 rounded-lg text-sm hover:bg-orange-500/30 transition"
                >
                  🔧 طلب تعديلات
                </button>
                <button
                  onClick={() => handleStatusChange(selectedSubmission.id, 'rejected')}
                  className="px-3 py-1.5 bg-red-500/20 text-red-400 rounded-lg text-sm hover:bg-red-500/30 transition"
                >
                  ❌ رفض
                </button>
              </div>

              {/* ملاحظات الأدمن */}
              {selectedSubmission.adminNotes.length > 0 && (
                <div className="mb-4">
                  <h3 className="text-sm font-medium mb-2">📝 ملاحظات الأدمن</h3>
                  <div className="space-y-1">
                    {selectedSubmission.adminNotes.map((note, i) => (
                      <div key={i} className="bg-secondary/10 rounded-lg px-3 py-2 text-sm text-muted-foreground">
                        {note}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* شات مع المستخدم */}
              <div className="border-t border-border pt-4">
                <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
                  <MessageCircle className="w-4 h-4" />
                  الدردشة مع المستخدم
                </h3>
                
                <div className="bg-secondary/10 rounded-xl p-3 max-h-48 overflow-y-auto mb-3 space-y-2">
                  {selectedSubmission.chatMessages.length === 0 ? (
                    <p className="text-center text-muted-foreground text-sm">لا توجد رسائل</p>
                  ) : (
                    selectedSubmission.chatMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`p-2 rounded-lg max-w-[80%] ${
                          msg.sender === 'admin'
                            ? 'bg-primary/20 text-primary-foreground mr-auto'
                            : 'bg-secondary/30 text-foreground ml-auto'
                        }`}
                      >
                        <div className="text-xs font-medium opacity-70">
                          {msg.sender === 'admin' ? '👤 الأدمن' : '👤 المستخدم'}
                        </div>
                        <p className="text-sm">{msg.message}</p>
                        <div className="text-[10px] opacity-50 mt-1">
                          {new Date(msg.timestamp).toLocaleTimeString('ar')}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={chatMessage}
                    onChange={(e) => setChatMessage(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendChat()}
                    placeholder="اكتب رسالة..."
                    className="flex-1 px-4 py-2 bg-secondary/20 border border-border rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary"
                  />
                  <button
                    onClick={handleSendChat}
                    disabled={!chatMessage.trim()}
                    className="px-4 py-2 bg-primary text-primary-foreground rounded-xl hover:bg-primary/90 transition disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-card border border-border rounded-2xl p-12 text-center">
              <FileText className="w-20 h-20 text-muted-foreground/20 mx-auto mb-4" />
              <h3 className="text-xl font-medium text-muted-foreground">اختر مشاركة للمراجعة</h3>
              <p className="text-sm text-muted-foreground/70">انقر على أي مشاركة من القائمة اليمنى</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}