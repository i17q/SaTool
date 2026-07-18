import { useState } from 'react';
import { useAuth } from '@/lib/auth';
import { useLocation } from 'wouter';
import { createSubmission } from '@/lib/submissions';
import { Code, FileText, Upload, Send, CheckCircle, AlertCircle } from 'lucide-react';

export default function SubmitPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [code, setCode] = useState('');
  const [type, setType] = useState<'code' | 'file' | 'project'>('code');
  const [submitted, setSubmitted] = useState(false);
  const [submissionId, setSubmissionId] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = () => {
    if (!user) {
      setLocation('/login');
      return;
    }

    if (!title.trim() || !description.trim() || !code.trim()) {
      setError('⚠️ جميع الحقول مطلوبة');
      return;
    }

    const submission = createSubmission({
      userId: user.id,
      username: user.username,
      displayName: user.displayName || user.username,
      title: title.trim(),
      description: description.trim(),
      code: code.trim(),
      type,
    });

    setSubmissionId(submission.id);
    setSubmitted(true);
    setError('');
  };

  if (submitted) {
    return (
      <div className="container mx-auto px-4 py-12 max-w-2xl">
        <div className="bg-card border border-green-500/30 rounded-2xl p-8 text-center">
          <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-10 h-10 text-green-400" />
          </div>
          <h2 className="text-2xl font-bold text-green-400 mb-2">✅ تم المشاركة بنجاح!</h2>
          <p className="text-muted-foreground mb-4">
            تم استلام مشاركتك. سيقوم فريق الإدارة بمراجعتها وتقييمها في أقرب وقت.
          </p>
          <div className="bg-secondary/20 rounded-xl p-4 mb-4">
            <p className="text-sm text-muted-foreground">
              📋 رقم المشاركة: <span className="text-primary font-mono">{submissionId}</span>
            </p>
          </div>
          <p className="text-sm text-yellow-400 flex items-center justify-center gap-2">
            <AlertCircle className="w-4 h-4" />
            ينتظر التقييم من قبل الإدارة
          </p>
          <button
            onClick={() => setLocation('/dashboard')}
            className="mt-4 px-6 py-2 bg-primary text-primary-foreground rounded-xl hover:bg-primary/90 transition"
          >
            العودة للوحة التحكم
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-12 max-w-3xl">
      <div className="bg-card border border-border rounded-2xl p-8">
        <h1 className="text-3xl font-bold mb-2">📤 مشاركة جديدة</h1>
        <p className="text-muted-foreground mb-6">
          شارك كودك أو مشروعك مع المجتمع واحصل على نقاط وتقييم
        </p>

        {error && (
          <div className="bg-red-500/20 border border-red-500/30 rounded-xl p-3 mb-4 text-red-400 flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            {error}
          </div>
        )}

        <div className="space-y-4">
          {/* نوع المشاركة */}
          <div>
            <label className="text-sm text-muted-foreground block mb-1">نوع المشاركة</label>
            <div className="flex gap-3">
              {[
                { id: 'code', label: '💻 كود برمجي', icon: Code },
                { id: 'file', label: '📁 ملف', icon: FileText },
                { id: 'project', label: '📦 مشروع', icon: Upload },
              ].map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setType(opt.id as any)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition flex items-center gap-2 ${
                    type === opt.id
                      ? 'bg-primary/20 text-primary border border-primary/30'
                      : 'bg-secondary/20 text-muted-foreground hover:bg-secondary/30'
                  }`}
                >
                  <opt.icon className="w-4 h-4" />
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* العنوان */}
          <div>
            <label className="text-sm text-muted-foreground block mb-1">العنوان</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: أداة فحص الثغرات"
              className="w-full px-4 py-2 bg-background border border-border rounded-xl outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          {/* الوصف */}
          <div>
            <label className="text-sm text-muted-foreground block mb-1">الوصف</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="شرح مفصل عن مشاركتك..."
              rows={3}
              className="w-full px-4 py-2 bg-background border border-border rounded-xl outline-none focus:ring-2 focus:ring-primary resize-none"
            />
          </div>

          {/* الكود */}
          <div>
            <label className="text-sm text-muted-foreground block mb-1">الكود أو المحتوى</label>
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="الصق الكود هنا..."
              rows={8}
              className="w-full px-4 py-2 bg-background border border-border rounded-xl outline-none focus:ring-2 focus:ring-primary font-mono text-sm resize-none"
            />
          </div>

          <button
            onClick={handleSubmit}
            className="w-full py-3 bg-primary text-primary-foreground rounded-xl font-medium hover:bg-primary/90 transition flex items-center justify-center gap-2"
          >
            <Send className="w-4 h-4" />
            إرسال المشاركة
          </button>
        </div>
      </div>
    </div>
  );
}