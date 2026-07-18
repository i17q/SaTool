import { useState, useEffect } from 'react';
import { 
  getMaintenanceSettings, 
  saveMaintenanceSettings, 
  MaintenanceSettings,
  isSectionUnderMaintenance 
} from '@/lib/maintenance';
import { 
  Wrench, 
  Save, 
  AlertTriangle, 
  Clock, 
  CheckCircle,
  XCircle,
  Settings,
  Globe,
  Code,
  Gamepad2,
  Target,
  BookOpen,
  MessageSquare,
  Coins,
  Gift
} from 'lucide-react';

const SECTIONS = [
  { id: 'full', label: '🔴 الموقع كامل', icon: Globe },
  { id: 'courses', label: '📚 الدورات', icon: BookOpen },
  { id: 'tools', label: '🛠️ الأدوات', icon: Wrench },
  { id: 'games', label: '🎮 الألعاب', icon: Gamepad2 },
  { id: 'challenges', label: '🎯 التحديات', icon: Target },
  { id: 'chat', label: '💬 الدردشة', icon: MessageSquare },
  { id: 'points', label: '⭐ النقاط', icon: Coins },
  { id: 'gifts', label: '🎁 الهدايا', icon: Gift },
];

export default function MaintenanceManager() {
  const [settings, setSettings] = useState<MaintenanceSettings>(getMaintenanceSettings());
  const [duration, setDuration] = useState(2); // ساعات
  const [saved, setSaved] = useState(false);

  const toggleSection = (sectionId: string) => {
    if (sectionId === 'full') {
      setSettings(prev => ({
        ...prev,
        mode: prev.mode === 'full' ? 'partial' : 'full',
        sections: prev.mode === 'full' ? ['courses', 'tools'] : prev.sections,
      }));
      return;
    }

    setSettings(prev => {
      const sections = prev.sections.includes(sectionId)
        ? prev.sections.filter(s => s !== sectionId)
        : [...prev.sections, sectionId];
      return { ...prev, sections };
    });
  };

  const handleSave = () => {
    const endTime = settings.isActive && duration > 0
      ? new Date(Date.now() + duration * 60 * 60 * 1000).toISOString()
      : null;

    const newSettings = {
      ...settings,
      endTime,
    };

    saveMaintenanceSettings(newSettings);
    setSettings(newSettings);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
    window.location.reload();
  };

  const isActive = settings.isActive;
  const isFullMode = settings.mode === 'full';

  return (
    <div className="bg-card border border-border rounded-2xl p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <Wrench className="w-5 h-5 text-orange-400" />
          ⚙️ إدارة الصيانة
        </h2>
        <div className={`px-3 py-1 rounded-full text-sm font-medium ${
          isActive 
            ? 'bg-red-500/20 text-red-400 border border-red-500/30' 
            : 'bg-green-500/20 text-green-400 border border-green-500/30'
        }`}>
          {isActive ? '🔴 الصيانة مفعلة' : '🟢 الصيانة غير مفعلة'}
        </div>
      </div>

      {/* زر تفعيل/إلغاء الصيانة */}
      <div className="flex items-center gap-4 mb-6 p-4 bg-secondary/20 rounded-xl">
        <button
          onClick={() => setSettings(prev => ({ ...prev, isActive: !prev.isActive }))}
          className={`px-6 py-2.5 rounded-xl font-medium transition-all flex items-center gap-2 ${
            isActive
              ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30 border border-green-500/30'
              : 'bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/30'
          }`}
        >
          {isActive ? <CheckCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
          {isActive ? 'إلغاء الصيانة' : 'تفعيل الصيانة'}
        </button>
        <span className="text-sm text-muted-foreground">
          {isActive ? 'الصيانة مفعلة حالياً' : 'الصيانة غير مفعلة'}
        </span>
      </div>

      {/* اختيار الأقسام */}
      <div className="mb-6">
        <label className="text-sm font-medium text-muted-foreground block mb-3">
          🎯 اختر الأقسام الخاضعة للصيانة:
        </label>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {SECTIONS.map((section) => {
            const isSelected = section.id === 'full' 
              ? isFullMode
              : settings.sections.includes(section.id);
            const Icon = section.icon;
            
            return (
              <button
                key={section.id}
                onClick={() => toggleSection(section.id)}
                disabled={!isActive}
                className={`px-3 py-2.5 rounded-xl text-sm font-medium transition-all flex items-center gap-2 justify-center ${
                  isSelected && isActive
                    ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                    : 'bg-secondary/20 text-muted-foreground border border-transparent hover:bg-secondary/30'
                } ${!isActive && 'opacity-50 cursor-not-allowed'}`}
              >
                <Icon className="w-4 h-4" />
                {section.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* مدة الصيانة */}
      <div className="mb-6">
        <label className="text-sm font-medium text-muted-foreground block mb-2">
          ⏱️ مدة الصيانة (ساعات):
        </label>
        <div className="flex items-center gap-4">
          <input
            type="range"
            min="1"
            max="24"
            value={duration}
            onChange={(e) => setDuration(parseInt(e.target.value))}
            className="flex-1 accent-primary"
          />
          <span className="text-2xl font-bold text-primary min-w-[60px] text-center">
            {duration}h
          </span>
        </div>
      </div>

      {/* رسالة الصيانة */}
      <div className="mb-6">
        <label className="text-sm font-medium text-muted-foreground block mb-2">
          📝 رسالة الصيانة:
        </label>
        <textarea
          value={settings.message}
          onChange={(e) => setSettings(prev => ({ ...prev, message: e.target.value }))}
          className="w-full px-4 py-3 bg-secondary/20 border border-border rounded-xl text-foreground outline-none focus:ring-2 focus:ring-primary resize-none"
          rows={3}
          placeholder="أدخل رسالة الصيانة..."
        />
      </div>

      {/* زر الحفظ */}
      <button
        onClick={handleSave}
        className="w-full py-3 bg-primary text-primary-foreground rounded-xl font-medium hover:bg-primary/90 transition-all flex items-center justify-center gap-2"
      >
        <Save className="w-4 h-4" />
        {saved ? '✅ تم الحفظ!' : '💾 حفظ الإعدادات'}
      </button>

      {/* حالة الصيانة */}
      {isActive && (
        <div className="mt-4 p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-xl">
          <p className="text-yellow-400 text-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            الصيانة مفعلة لـ: {isFullMode ? 'الموقع كامل' : settings.sections.join('، ')}
            {settings.endTime && (
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                تنتهي في: {new Date(settings.endTime).toLocaleString('ar-SA')}
              </span>
            )}
          </p>
        </div>
      )}
    </div>
  );
}