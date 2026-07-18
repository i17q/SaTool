import { useState, useEffect } from 'react';
import { Shield, Save, Clock, AlertTriangle, CheckCircle, XCircle, Wrench, Globe, BookOpen, Gamepad2, Target, MessageSquare, Coins, Gift } from 'lucide-react';

// ============= إعدادات الصيانة =============
interface MaintenanceSettings {
  isActive: boolean;
  mode: 'full' | 'partial';
  sections: string[];
  message: string;
  endTime: string | null;
}

const STORAGE_KEY = 'maintenance_settings';

const defaultSettings: MaintenanceSettings = {
  isActive: false,
  mode: 'partial',
  sections: [],
  message: '🚧 جاري أعمال الصيانة والتطوير، نعتذر عن الإزعاج. سنعود قريباً!',
  endTime: null,
};

const getSettings = (): MaintenanceSettings => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
      return { ...defaultSettings, ...JSON.parse(data) };
    }
  } catch (e) {}
  return defaultSettings;
};

const saveSettings = (settings: MaintenanceSettings) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
};

// ============= الأقسام المتاحة =============
const SECTIONS = [
  { id: 'home', label: '🏠 الرئيسية', icon: Globe },
  { id: 'courses', label: '📚 الدورات', icon: BookOpen },
  { id: 'tools', label: '🛠️ الأدوات', icon: Wrench },
  { id: 'games', label: '🎮 الألعاب', icon: Gamepad2 },
  { id: 'challenges', label: '🎯 التحديات', icon: Target },
  { id: 'chat', label: '💬 الدردشة', icon: MessageSquare },
  { id: 'points', label: '⭐ النقاط', icon: Coins },
  { id: 'gifts', label: '🎁 الهدايا', icon: Gift },
];

// ============= المكون الرئيسي =============
export default function AdminMaintenance() {
  const [settings, setSettings] = useState<MaintenanceSettings>(getSettings());
  const [duration, setDuration] = useState(2);
  const [saved, setSaved] = useState(false);
  const [previewSection, setPreviewSection] = useState<string | null>(null);

  const toggleSection = (sectionId: string) => {
    setSettings(prev => {
      const sections = prev.sections.includes(sectionId)
        ? prev.sections.filter(s => s !== sectionId)
        : [...prev.sections, sectionId];
      return { ...prev, sections };
    });
  };

  const toggleFullMode = () => {
    setSettings(prev => ({
      ...prev,
      mode: prev.mode === 'full' ? 'partial' : 'full',
      sections: prev.mode === 'full' ? [] : prev.sections,
    }));
  };

  const handleSave = () => {
    const endTime = settings.isActive && duration > 0
      ? new Date(Date.now() + duration * 60 * 60 * 1000).toISOString()
      : null;

    const newSettings = { ...settings, endTime };
    saveSettings(newSettings);
    setSettings(newSettings);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const isActive = settings.isActive;
  const isFullMode = settings.mode === 'full';
  const selectedCount = settings.sections.length;

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      {/* header */}
      <div className="flex items-center gap-3 mb-6">
        <Shield className="w-8 h-8 text-red-400" />
        <h1 className="text-3xl font-bold">⚙️ إدارة الصيانة</h1>
        <div className={`px-3 py-1 rounded-full text-sm font-medium mr-auto ${
          isActive 
            ? 'bg-red-500/20 text-red-400 border border-red-500/30' 
            : 'bg-green-500/20 text-green-400 border border-green-500/30'
        }`}>
          {isActive ? '🔴 الصيانة مفعلة' : '🟢 الصيانة غير مفعلة'}
        </div>
      </div>

      {/* بطاقة التحكم الرئيسية */}
      <div className="bg-card border border-border rounded-2xl p-6 mb-6">
        <div className="flex items-center gap-4 flex-wrap">
          <button
            onClick={() => setSettings(prev => ({ ...prev, isActive: !prev.isActive }))}
            className={`px-6 py-3 rounded-xl font-medium transition-all flex items-center gap-2 ${
              isActive
                ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30 border border-green-500/30'
                : 'bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/30'
            }`}
          >
            {isActive ? <CheckCircle className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
            {isActive ? 'إلغاء الصيانة' : 'تفعيل الصيانة'}
          </button>
          
          <div className="text-sm text-muted-foreground">
            {isActive ? '🟢 الصيانة مفعلة حالياً' : '🔴 الصيانة غير مفعلة'}
          </div>
        </div>
      </div>

      {/* اختيار الأقسام */}
      <div className="bg-card border border-border rounded-2xl p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold flex items-center gap-2">
            🎯 الأقسام الخاضعة للصيانة
          </h2>
          <span className="text-sm text-muted-foreground">
            تم الاختيار: {isFullMode ? 'الكل' : `${selectedCount} قسم`}
          </span>
        </div>

        {/* زر الكل */}
        <button
          onClick={toggleFullMode}
          disabled={!isActive}
          className={`mb-4 px-4 py-2 rounded-xl text-sm font-medium transition-all flex items-center gap-2 ${
            isFullMode && isActive
              ? 'bg-red-500/20 text-red-400 border border-red-500/30'
              : 'bg-secondary/20 text-muted-foreground border border-transparent hover:bg-secondary/30'
          } ${!isActive && 'opacity-50 cursor-not-allowed'}`}
        >
          <Globe className="w-4 h-4" />
          {isFullMode ? '✅ الموقع كامل' : '☐ الموقع كامل'}
        </button>

        {/* الأقسام */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {SECTIONS.map((section) => {
            const isSelected = isFullMode || settings.sections.includes(section.id);
            const Icon = section.icon;
            
            return (
              <button
                key={section.id}
                onClick={() => toggleSection(section.id)}
                disabled={!isActive || isFullMode}
                onMouseEnter={() => setPreviewSection(section.id)}
                onMouseLeave={() => setPreviewSection(null)}
                className={`px-4 py-3 rounded-xl text-sm font-medium transition-all flex items-center gap-2 justify-center ${
                  isSelected && isActive
                    ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                    : 'bg-secondary/20 text-muted-foreground border border-transparent hover:bg-secondary/30'
                } ${(!isActive || isFullMode) && 'opacity-50 cursor-not-allowed'}`}
              >
                <Icon className="w-4 h-4" />
                {section.label}
                {isSelected && isActive && <CheckCircle className="w-3 h-3 text-green-400" />}
              </button>
            );
          })}
        </div>

        {/* رسالة توضيحية */}
        {isActive && isFullMode && (
          <div className="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
            <p className="text-yellow-400 text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              جميع أقسام الموقع في وضع الصيانة
            </p>
          </div>
        )}
      </div>

      {/* مدة الصيانة */}
      <div className="bg-card border border-border rounded-2xl p-6 mb-6">
        <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
          ⏱️ مدة الصيانة
        </h2>
        
        <div className="flex items-center gap-6">
          <input
            type="range"
            min="1"
            max="24"
            value={duration}
            onChange={(e) => setDuration(parseInt(e.target.value))}
            className="flex-1 accent-primary h-2 rounded-full appearance-none bg-secondary"
            disabled={!isActive}
          />
          <div className="text-center min-w-[80px]">
            <span className="text-3xl font-bold text-primary">{duration}</span>
            <span className="text-sm text-muted-foreground block">ساعة</span>
          </div>
        </div>

        <div className="flex justify-between text-xs text-muted-foreground mt-2">
          <span>1 ساعة</span>
          <span>12 ساعة</span>
          <span>24 ساعة</span>
        </div>

        {isActive && settings.endTime && (
          <div className="mt-4 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg flex items-center gap-2">
            <Clock className="w-4 h-4 text-blue-400" />
            <span className="text-sm text-blue-400">
              تنتهي الصيانة في: {new Date(settings.endTime).toLocaleString('ar-SA')}
            </span>
          </div>
        )}
      </div>

      {/* رسالة الصيانة */}
      <div className="bg-card border border-border rounded-2xl p-6 mb-6">
        <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
          📝 رسالة الصيانة
        </h2>
        <textarea
          value={settings.message}
          onChange={(e) => setSettings(prev => ({ ...prev, message: e.target.value }))}
          className="w-full px-4 py-3 bg-secondary/20 border border-border rounded-xl text-foreground outline-none focus:ring-2 focus:ring-primary resize-none"
          rows={3}
          placeholder="أدخل رسالة الصيانة..."
          disabled={!isActive}
        />
      </div>

      {/* زر الحفظ */}
      <button
        onClick={handleSave}
        className="w-full py-3 bg-primary text-primary-foreground rounded-xl font-medium hover:bg-primary/90 transition-all flex items-center justify-center gap-2 text-lg"
      >
        <Save className="w-5 h-5" />
        {saved ? '✅ تم الحفظ!' : '💾 حفظ إعدادات الصيانة'}
      </button>

      {/* ملخص الصيانة */}
      {isActive && (
        <div className="mt-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
          <p className="text-red-400 text-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            الصيانة مفعلة لـ: {isFullMode 
              ? '🔴 جميع أقسام الموقع' 
              : selectedCount > 0 
                ? settings.sections.map(id => SECTIONS.find(s => s.id === id)?.label).filter(Boolean).join('، ')
                : '⚠️ لم يتم اختيار أي قسم'
            }
          </p>
        </div>
      )}

      {/* معاينة سريعة */}
      {previewSection && !isFullMode && (
        <div className="mt-4 p-3 bg-secondary/20 border border-border rounded-lg">
          <p className="text-sm text-muted-foreground">
            🔍 معاينة: {SECTIONS.find(s => s.id === previewSection)?.label} 
            {settings.sections.includes(previewSection) 
              ? ' ✅ في وضع الصيانة' 
              : ' ❌ غير خاضع للصيانة'}
          </p>
        </div>
      )}
    </div>
  );
}