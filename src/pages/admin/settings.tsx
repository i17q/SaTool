import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { useLocation } from "wouter";
import { 
  Save, 
  X, 
  Globe, 
  Mail, 
  Bell, 
  Shield, 
  User, 
  Settings as SettingsIcon,
  Moon,
  Sun,
  Languages,
  Palette,
  Lock,
  Database,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Eye,
  EyeOff,
  Users,
  MessageCircle,
  Wrench,
  Coins,
  Gift,
  Landmark,
  Activity,
  Clock,
  Construction
} from "lucide-react";

import { readJSON } from "@/lib/safe-storage";
export default function AdminSettingsPage() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState({
    siteName: "SaTool",
    siteDescription: "منصة تعليمية وتطبيقية عربية متكاملة",
    siteLogo: "",
    siteLanguage: "ar",
    theme: "dark",
    maintenanceMode: false,
    registrationEnabled: true,
    emailNotifications: true,
    chatEnabled: true,
    toolsEnabled: true,
    gamesEnabled: true,
    challengesEnabled: true,
    pointsEnabled: true,
    giftsEnabled: true,
    treasuryEnabled: true,
    maxUsers: 0,
    minPasswordLength: 6,
    maxLoginAttempts: 5,
    sessionTimeout: 60,
    defaultPoints: 100,
    referralPoints: 50,
    chatRules: "1. لا تشارك روابط\n2. احترم الأعضاء\n3. لا تستخدم ألفاظ غير لائقة",
    welcomeMessage: "👋 مرحباً بك في SaTool!",
    botName: "🤖 Bot"
  });
  const [tempSettings, setTempSettings] = useState(settings);
  const [isEditing, setIsEditing] = useState(false);

  // ✅ إعدادات الصيانة
  const [maintenanceSections, setMaintenanceSections] = useState<string[]>(['all']);
  const [maintenanceDuration, setMaintenanceDuration] = useState({ days: 0, hours: 2, minutes: 0, seconds: 0 });
  const [maintenanceMessage, setMaintenanceMessage] = useState("🚧 جاري أعمال الصيانة والتطوير، نعتذر عن الإزعاج. سنعود قريباً!");

  useEffect(() => {
    if (!isLoading && (!user || user.role !== "admin")) {
      setLocation("/");
    }
  }, [user, isLoading]);

  useEffect(() => {
    loadSettings();
    loadMaintenanceSettings();
  }, []);

  const loadSettings = () => {
    try {
      const saved = localStorage.getItem('site_settings');
      if (saved) {
        const parsed = JSON.parse(saved);
        setSettings(parsed);
        setTempSettings(parsed);
      }
    } catch (error) {
      console.error("Error loading settings:", error);
    }
  };

  const loadMaintenanceSettings = () => {
    try {
      const saved = localStorage.getItem('maintenance_settings');
      if (saved) {
        const parsed = JSON.parse(saved);
        setMaintenanceSections(parsed.mode === 'full' ? ['all'] : parsed.sections || []);
        setMaintenanceMessage(parsed.message || "🚧 جاري أعمال الصيانة والتطوير، نعتذر عن الإزعاج. سنعود قريباً!");
        if (parsed.duration) {
          setMaintenanceDuration(parsed.duration);
        }
        // إذا كانت الصيانة مفعلة ولم تنته بعد
        if (parsed.isActive && parsed.endTime) {
          const now = new Date().getTime();
          const end = new Date(parsed.endTime).getTime();
          if (now >= end) {
            // انتهت الصيانة
            parsed.isActive = false;
            parsed.endTime = null;
            localStorage.setItem('maintenance_settings', JSON.stringify(parsed));
          }
        }
      }
    } catch (error) {
      console.error("Error loading maintenance settings:", error);
    }
  };

  const saveSettings = () => {
    setLoading(true);
    
    // ✅ حفظ إعدادات الموقع
    localStorage.setItem('site_settings', JSON.stringify(tempSettings));
    setSettings(tempSettings);
    
    // ✅ حساب الوقت الإجمالي بالثواني
    const totalSeconds = 
      (maintenanceDuration.days * 24 * 60 * 60) + 
      (maintenanceDuration.hours * 60 * 60) + 
      (maintenanceDuration.minutes * 60) + 
      maintenanceDuration.seconds;
    
    // ✅ حفظ إعدادات الصيانة
    const maintenanceSettings = {
      isActive: tempSettings.maintenanceMode,
      mode: maintenanceSections.includes('all') ? 'full' : 'partial',
      sections: maintenanceSections.includes('all') ? [] : maintenanceSections,
      message: maintenanceMessage,
      endTime: tempSettings.maintenanceMode && totalSeconds > 0
        ? new Date(Date.now() + totalSeconds * 1000).toISOString()
        : null,
      duration: maintenanceDuration,
    };
    localStorage.setItem('maintenance_settings', JSON.stringify(maintenanceSettings));
    
    setIsEditing(false);
    setLoading(false);
    alert('✅ تم حفظ الإعدادات بنجاح!');
  };

  const cancelEdit = () => {
    setTempSettings(settings);
    setIsEditing(false);
    loadMaintenanceSettings();
  };

  const resetToDefault = () => {
    if (!confirm('⚠️ هل أنت متأكد من إعادة الإعدادات إلى الوضع الافتراضي؟')) return;
    
    const defaultSettings = {
      siteName: "SaTool",
      siteDescription: "منصة تعليمية وتطبيقية عربية متكاملة",
      siteLogo: "",
      siteLanguage: "ar",
      theme: "dark",
      maintenanceMode: false,
      registrationEnabled: true,
      emailNotifications: true,
      chatEnabled: true,
      toolsEnabled: true,
      gamesEnabled: true,
      challengesEnabled: true,
      pointsEnabled: true,
      giftsEnabled: true,
      treasuryEnabled: true,
      maxUsers: 0,
      minPasswordLength: 6,
      maxLoginAttempts: 5,
      sessionTimeout: 60,
      defaultPoints: 100,
      referralPoints: 50,
      chatRules: "1. لا تشارك روابط\n2. احترم الأعضاء\n3. لا تستخدم ألفاظ غير لائقة",
      welcomeMessage: "👋 مرحباً بك في SaTool!",
      botName: "🤖 Bot"
    };
    
    setTempSettings(defaultSettings);
    localStorage.setItem('site_settings', JSON.stringify(defaultSettings));
    setSettings(defaultSettings);
    
    // إعادة تعيين إعدادات الصيانة
    setMaintenanceSections(['all']);
    setMaintenanceDuration({ days: 0, hours: 2, minutes: 0, seconds: 0 });
    setMaintenanceMessage("🚧 جاري أعمال الصيانة والتطوير، نعتذر عن الإزعاج. سنعود قريباً!");
    localStorage.removeItem('maintenance_settings');
    
    alert('✅ تم إعادة الإعدادات إلى الوضع الافتراضي');
  };

  if (isLoading || !user || user.role !== "admin") return null;

  return (
    <div className="p-6 max-w-5xl mx-auto">
      {/* رأس الصفحة */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2">
            <SettingsIcon className="w-8 h-8 text-primary" />
            <h1 className="text-3xl font-bold">⚙️ إعدادات الموقع</h1>
          </div>
          <p className="text-muted-foreground mt-1">إدارة إعدادات الموقع العامة</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {!isEditing ? (
            <button
              onClick={() => setIsEditing(true)}
              className="px-4 py-2 bg-primary text-white rounded-xl text-sm hover:bg-primary/90 transition"
            >
              تعديل الإعدادات
            </button>
          ) : (
            <>
              <button
                onClick={saveSettings}
                disabled={loading}
                className="px-4 py-2 bg-green-500 text-white rounded-xl text-sm hover:bg-green-600 transition flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                {loading ? 'جاري الحفظ...' : 'حفظ'}
              </button>
              <button
                onClick={cancelEdit}
                className="px-4 py-2 bg-secondary/20 text-muted-foreground rounded-xl text-sm hover:bg-secondary/30 transition flex items-center gap-2"
              >
                <X className="w-4 h-4" />
                إلغاء
              </button>
            </>
          )}
          <button
            onClick={resetToDefault}
            className="px-4 py-2 bg-red-500/20 text-red-400 rounded-xl text-sm hover:bg-red-500/30 transition flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            افتراضي
          </button>
        </div>
      </div>

      <div className="space-y-6">
        {/* الإعدادات العامة */}
        <div className="bg-card border border-border rounded-2xl p-6">
          <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
            <Globe className="w-5 h-5 text-primary" />
            الإعدادات العامة
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-muted-foreground block mb-1">اسم الموقع</label>
              <input
                type="text"
                value={tempSettings.siteName}
                onChange={(e) => setTempSettings({ ...tempSettings, siteName: e.target.value })}
                disabled={!isEditing}
                className="w-full px-4 py-2 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
              />
            </div>
            <div>
              <label className="text-sm text-muted-foreground block mb-1">لغة الموقع</label>
              <select
                value={tempSettings.siteLanguage}
                onChange={(e) => setTempSettings({ ...tempSettings, siteLanguage: e.target.value })}
                disabled={!isEditing}
                className="w-full px-4 py-2 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
              >
                <option value="ar">العربية</option>
                <option value="en">English</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="text-sm text-muted-foreground block mb-1">وصف الموقع</label>
              <textarea
                value={tempSettings.siteDescription}
                onChange={(e) => setTempSettings({ ...tempSettings, siteDescription: e.target.value })}
                disabled={!isEditing}
                rows={2}
                className="w-full px-4 py-2 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary disabled:opacity-50 resize-none"
              />
            </div>
            <div>
              <label className="text-sm text-muted-foreground block mb-1">المظهر</label>
              <select
                value={tempSettings.theme}
                onChange={(e) => setTempSettings({ ...tempSettings, theme: e.target.value })}
                disabled={!isEditing}
                className="w-full px-4 py-2 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
              >
                <option value="dark">داكن</option>
                <option value="light">فاتح</option>
              </select>
            </div>
            <div>
              <label className="text-sm text-muted-foreground block mb-1">اسم البوت</label>
              <input
                type="text"
                value={tempSettings.botName}
                onChange={(e) => setTempSettings({ ...tempSettings, botName: e.target.value })}
                disabled={!isEditing}
                className="w-full px-4 py-2 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
              />
            </div>
          </div>
        </div>

        {/* الميزات */}
        <div className="bg-card border border-border rounded-2xl p-6">
          <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
            <SettingsIcon className="w-5 h-5 text-primary" />
            الميزات
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <ToggleSwitch
              label="وضع الصيانة"
              value={tempSettings.maintenanceMode}
              onChange={(val: any) => setTempSettings({ ...tempSettings, maintenanceMode: val })}
              disabled={!isEditing}
              color="red"
            />
            <ToggleSwitch
              label="التسجيل مفتوح"
              value={tempSettings.registrationEnabled}
              onChange={(val: any) => setTempSettings({ ...tempSettings, registrationEnabled: val })}
              disabled={!isEditing}
              color="green"
            />
            <ToggleSwitch
              label="الدردشة"
              value={tempSettings.chatEnabled}
              onChange={(val: any) => setTempSettings({ ...tempSettings, chatEnabled: val })}
              disabled={!isEditing}
              color="blue"
            />
            <ToggleSwitch
              label="الأدوات"
              value={tempSettings.toolsEnabled}
              onChange={(val: any) => setTempSettings({ ...tempSettings, toolsEnabled: val })}
              disabled={!isEditing}
              color="purple"
            />
            <ToggleSwitch
              label="الألعاب"
              value={tempSettings.gamesEnabled}
              onChange={(val: any) => setTempSettings({ ...tempSettings, gamesEnabled: val })}
              disabled={!isEditing}
              color="yellow"
            />
            <ToggleSwitch
              label="التحديات"
              value={tempSettings.challengesEnabled}
              onChange={(val: any) => setTempSettings({ ...tempSettings, challengesEnabled: val })}
              disabled={!isEditing}
              color="orange"
            />
            <ToggleSwitch
              label="النقاط"
              value={tempSettings.pointsEnabled}
              onChange={(val: any) => setTempSettings({ ...tempSettings, pointsEnabled: val })}
              disabled={!isEditing}
              color="amber"
            />
            <ToggleSwitch
              label="الهدايا"
              value={tempSettings.giftsEnabled}
              onChange={(val: any) => setTempSettings({ ...tempSettings, giftsEnabled: val })}
              disabled={!isEditing}
              color="pink"
            />
            <ToggleSwitch
              label="الخزنة"
              value={tempSettings.treasuryEnabled}
              onChange={(val: any) => setTempSettings({ ...tempSettings, treasuryEnabled: val })}
              disabled={!isEditing}
              color="emerald"
            />
          </div>
        </div>

        {/* ========== قسم الصيانة المتقدم ========== */}
        <div className="bg-card border border-border rounded-2xl p-6">
          <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
            <Construction className="w-5 h-5 text-red-400" />
            🔧 إدارة الصيانة المتقدمة
            {tempSettings.maintenanceMode && (
              <span className="text-xs bg-red-500/20 text-red-400 px-2 py-0.5 rounded-full">🟡 مفعلة</span>
            )}
          </h2>
          
          <div className="flex items-center gap-4 mb-4">
            <button
              onClick={() => {
                const newMode = !tempSettings.maintenanceMode;
                setTempSettings({ ...tempSettings, maintenanceMode: newMode });
                if (newMode && maintenanceSections.length === 0) {
                  setMaintenanceSections(['all']);
                }
              }}
              disabled={!isEditing}
              className={`px-4 py-2 rounded-xl font-medium transition flex items-center gap-2 ${
                tempSettings.maintenanceMode
                  ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                  : 'bg-red-500/20 text-red-400 border border-red-500/30'
              } disabled:opacity-50`}
            >
              {tempSettings.maintenanceMode ? <CheckCircle className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
              {tempSettings.maintenanceMode ? 'إلغاء الصيانة' : 'تفعيل الصيانة'}
            </button>
            <span className="text-sm text-muted-foreground">
              {tempSettings.maintenanceMode ? '🟢 الصيانة مفعلة' : '🔴 الصيانة غير مفعلة'}
            </span>
          </div>

          {tempSettings.maintenanceMode && (
            <>
              <div className="mb-4">
                <label className="text-sm text-muted-foreground block mb-2">🎯 اختر الأقسام الخاضعة للصيانة:</label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {[
                    { id: 'all', label: '🔴 الموقع كامل' },
                    { id: 'home', label: '🏠 الرئيسية' },
                    { id: 'courses', label: '📚 الدورات' },
                    { id: 'tools', label: '🛠️ الأدوات' },
                    { id: 'games', label: '🎮 الألعاب' },
                    { id: 'challenges', label: '🎯 التحديات' },
                    { id: 'chat', label: '💬 الدردشة' },
                    { id: 'points', label: '⭐ النقاط' },
                    { id: 'gifts', label: '🎁 الهدايا' },
                    { id: 'dashboard', label: '📊 لوحة التحكم' },
                    { id: 'profile', label: '👤 الملف الشخصي' },
                    { id: 'submit', label: '📤 المشاركات' },
                    { id: 'cert-paths', label: '🗺️ المسارات' },
                    { id: 'tasks', label: '📋 المهام' },
                    { id: 'support', label: '🆘 الدعم' },
                    { id: 'community-tools', label: '🌐 المجتمع' },
                    { id: 'plans', label: '📦 الخطط' },
                    { id: 'file-creator', label: '📄 منشئ الملفات' },
                    { id: 'blog', label: '✍️ المدونة' },
                  ].map((section) => {
                    const isSelected = maintenanceSections.includes(section.id) || 
                                      (section.id === 'all' && maintenanceSections.includes('all'));
                    return (
                      <button
                        key={section.id}
                        onClick={() => {
                          if (!isEditing) return;
                          if (section.id === 'all') {
                            setMaintenanceSections(prev => 
                              prev.includes('all') ? [] : ['all']
                            );
                          } else {
                            setMaintenanceSections(prev => {
                              const filtered = prev.filter(s => s !== 'all');
                              return filtered.includes(section.id)
                                ? filtered.filter(s => s !== section.id)
                                : [...filtered, section.id];
                            });
                          }
                        }}
                        disabled={!isEditing}
                        className={`px-3 py-2 rounded-xl text-sm font-medium transition flex items-center gap-2 justify-center ${
                          isSelected && tempSettings.maintenanceMode
                            ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                            : 'bg-secondary/20 text-muted-foreground border border-transparent hover:bg-secondary/30'
                        } ${(!isEditing || !tempSettings.maintenanceMode) && 'opacity-50 cursor-not-allowed'}`}
                      >
                        {section.label}
                        {isSelected && <CheckCircle className="w-3 h-3 text-green-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* مدة الصيانة - أيام، ساعات، دقائق، ثواني */}
              <div className="mb-4">
                <label className="text-sm text-muted-foreground block mb-2 flex items-center gap-2">
                  <Clock className="w-4 h-4" /> ⏱️ مدة الصيانة:
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {/* أيام */}
                  <div>
                    <label className="text-xs text-muted-foreground block mb-1">أيام</label>
                    <input
                      type="number"
                      min="0"
                      max="365"
                      value={maintenanceDuration.days}
                      onChange={(e) => setMaintenanceDuration(prev => ({ ...prev, days: parseInt(e.target.value) || 0 }))}
                      disabled={!isEditing}
                      className="w-full px-3 py-2 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary disabled:opacity-50 text-center"
                    />
                  </div>
                  {/* ساعات */}
                  <div>
                    <label className="text-xs text-muted-foreground block mb-1">ساعات</label>
                    <input
                      type="number"
                      min="0"
                      max="23"
                      value={maintenanceDuration.hours}
                      onChange={(e) => setMaintenanceDuration(prev => ({ ...prev, hours: parseInt(e.target.value) || 0 }))}
                      disabled={!isEditing}
                      className="w-full px-3 py-2 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary disabled:opacity-50 text-center"
                    />
                  </div>
                  {/* دقائق */}
                  <div>
                    <label className="text-xs text-muted-foreground block mb-1">دقائق</label>
                    <input
                      type="number"
                      min="0"
                      max="59"
                      value={maintenanceDuration.minutes}
                      onChange={(e) => setMaintenanceDuration(prev => ({ ...prev, minutes: parseInt(e.target.value) || 0 }))}
                      disabled={!isEditing}
                      className="w-full px-3 py-2 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary disabled:opacity-50 text-center"
                    />
                  </div>
                  {/* ثواني */}
                  <div>
                    <label className="text-xs text-muted-foreground block mb-1">ثواني</label>
                    <input
                      type="number"
                      min="0"
                      max="59"
                      value={maintenanceDuration.seconds}
                      onChange={(e) => setMaintenanceDuration(prev => ({ ...prev, seconds: parseInt(e.target.value) || 0 }))}
                      disabled={!isEditing}
                      className="w-full px-3 py-2 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary disabled:opacity-50 text-center"
                    />
                  </div>
                </div>
                <div className="text-xs text-muted-foreground mt-1 text-center">
                  {maintenanceDuration.days > 0 && `${maintenanceDuration.days} يوم `}
                  {maintenanceDuration.hours > 0 && `${maintenanceDuration.hours} ساعة `}
                  {maintenanceDuration.minutes > 0 && `${maintenanceDuration.minutes} دقيقة `}
                  {maintenanceDuration.seconds > 0 && `${maintenanceDuration.seconds} ثانية `}
                  {maintenanceDuration.days === 0 && maintenanceDuration.hours === 0 && 
                   maintenanceDuration.minutes === 0 && maintenanceDuration.seconds === 0 && 
                   '⚠️ حدد مدة للصيانة'}
                </div>
              </div>

              <div className="mb-4">
                <label className="text-sm text-muted-foreground block mb-2">📝 رسالة الصيانة:</label>
                <textarea
                  value={maintenanceMessage}
                  onChange={(e) => setMaintenanceMessage(e.target.value)}
                  disabled={!isEditing}
                  rows={2}
                  className="w-full px-4 py-2 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary disabled:opacity-50 resize-none"
                />
              </div>

              <div className={`p-3 rounded-lg ${maintenanceSections.includes('all') ? 'bg-red-500/20 border border-red-500/30' : 'bg-yellow-500/10 border border-yellow-500/20'}`}>
                <p className={`text-sm flex items-center gap-2 ${maintenanceSections.includes('all') ? 'text-red-400' : 'text-yellow-400'}`}>
                  <AlertTriangle className="w-4 h-4" />
                  الصيانة مفعلة لـ: {maintenanceSections.includes('all') 
                    ? '🔴 جميع أقسام الموقع' 
                    : maintenanceSections.length > 0 
                      ? maintenanceSections.map(id => {
                          const names: Record<string, string> = {
                            home: '🏠 الرئيسية',
                            courses: '📚 الدورات',
                            tools: '🛠️ الأدوات',
                            games: '🎮 الألعاب',
                            challenges: '🎯 التحديات',
                            chat: '💬 الدردشة',
                            points: '⭐ النقاط',
                            gifts: '🎁 الهدايا',
                            dashboard: '📊 لوحة التحكم',
                            profile: '👤 الملف الشخصي',
                            submit: '📤 المشاركات',
                            'cert-paths': '🗺️ المسارات',
                            tasks: '📋 المهام',
                            support: '🆘 الدعم',
                            'community-tools': '🌐 المجتمع',
                            plans: '📦 الخطط',
                            'file-creator': '📄 منشئ الملفات',
                            blog: '✍️ المدونة',
                          };
                          return names[id] || id;
                        }).join('، ')
                      : '⚠️ لم يتم اختيار أي قسم'
                  }
                  {maintenanceDuration.days > 0 && ` | ⏱️ ${maintenanceDuration.days} يوم`}
                  {maintenanceDuration.hours > 0 && ` ${maintenanceDuration.hours} ساعة`}
                  {maintenanceDuration.minutes > 0 && ` ${maintenanceDuration.minutes} دقيقة`}
                  {maintenanceDuration.seconds > 0 && ` ${maintenanceDuration.seconds} ثانية`}
                </p>
              </div>
            </>
          )}
        </div>

        {/* الإعدادات المتقدمة */}
        <div className="bg-card border border-border rounded-2xl p-6">
          <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
            <Shield className="w-5 h-5 text-primary" />
            الإعدادات المتقدمة
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="text-sm text-muted-foreground block mb-1">الحد الأقصى للمستخدمين</label>
              <input
                type="number"
                value={tempSettings.maxUsers}
                onChange={(e) => setTempSettings({ ...tempSettings, maxUsers: parseInt(e.target.value) || 0 })}
                disabled={!isEditing}
                className="w-full px-4 py-2 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
                placeholder="0 = غير محدود"
              />
            </div>
            <div>
              <label className="text-sm text-muted-foreground block mb-1">الحد الأدنى لكلمة المرور</label>
              <input
                type="number"
                value={tempSettings.minPasswordLength}
                onChange={(e) => setTempSettings({ ...tempSettings, minPasswordLength: parseInt(e.target.value) || 6 })}
                disabled={!isEditing}
                className="w-full px-4 py-2 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
              />
            </div>
            <div>
              <label className="text-sm text-muted-foreground block mb-1">محاولات الدخول المسموحة</label>
              <input
                type="number"
                value={tempSettings.maxLoginAttempts}
                onChange={(e) => setTempSettings({ ...tempSettings, maxLoginAttempts: parseInt(e.target.value) || 5 })}
                disabled={!isEditing}
                className="w-full px-4 py-2 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
              />
            </div>
            <div>
              <label className="text-sm text-muted-foreground block mb-1">مدة الجلسة (دقيقة)</label>
              <input
                type="number"
                value={tempSettings.sessionTimeout}
                onChange={(e) => setTempSettings({ ...tempSettings, sessionTimeout: parseInt(e.target.value) || 60 })}
                disabled={!isEditing}
                className="w-full px-4 py-2 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
              />
            </div>
            <div>
              <label className="text-sm text-muted-foreground block mb-1">النقاط الافتراضية للمستخدم الجديد</label>
              <input
                type="number"
                value={tempSettings.defaultPoints}
                onChange={(e) => setTempSettings({ ...tempSettings, defaultPoints: parseInt(e.target.value) || 100 })}
                disabled={!isEditing}
                className="w-full px-4 py-2 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
              />
            </div>
            <div>
              <label className="text-sm text-muted-foreground block mb-1">نقاط الإحالة</label>
              <input
                type="number"
                value={tempSettings.referralPoints}
                onChange={(e) => setTempSettings({ ...tempSettings, referralPoints: parseInt(e.target.value) || 50 })}
                disabled={!isEditing}
                className="w-full px-4 py-2 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
              />
            </div>
          </div>
        </div>

        {/* رسائل الموقع */}
        <div className="bg-card border border-border rounded-2xl p-6">
          <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
            <MessageCircle className="w-5 h-5 text-primary" />
            رسائل الموقع
          </h2>
          <div className="space-y-4">
            <div>
              <label className="text-sm text-muted-foreground block mb-1">رسالة الترحيب</label>
              <input
                type="text"
                value={tempSettings.welcomeMessage}
                onChange={(e) => setTempSettings({ ...tempSettings, welcomeMessage: e.target.value })}
                disabled={!isEditing}
                className="w-full px-4 py-2 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
              />
            </div>
            <div>
              <label className="text-sm text-muted-foreground block mb-1">قوانين الدردشة</label>
              <textarea
                value={tempSettings.chatRules}
                onChange={(e) => setTempSettings({ ...tempSettings, chatRules: e.target.value })}
                disabled={!isEditing}
                rows={4}
                className="w-full px-4 py-2 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary disabled:opacity-50 resize-none"
              />
            </div>
          </div>
        </div>

        {/* حالة الموقع */}
        <div className="bg-card border border-border rounded-2xl p-6">
          <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
            <Activity className="w-5 h-5 text-primary" />
            حالة الموقع
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-3 text-center">
              <Users className="w-5 h-5 text-green-400 mx-auto mb-1" />
              <p className="text-sm text-green-400">المستخدمين: {readJSON<any>('app_users', []).length}</p>
            </div>
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-3 text-center">
              <MessageCircle className="w-5 h-5 text-blue-400 mx-auto mb-1" />
              <p className="text-sm text-blue-400">الرسائل: {readJSON<any>('chat_messages', []).length}</p>
            </div>
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 text-center">
              <Landmark className="w-5 h-5 text-amber-400 mx-auto mb-1" />
              <p className="text-sm text-amber-400">الخزنة: {parseInt(localStorage.getItem('treasury') || '0').toLocaleString()}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ======== مكون Toggle Switch ========
function ToggleSwitch({ label, value, onChange, disabled, color }: any) {
  const colors: Record<string, string> = {
    red: "bg-red-500",
    green: "bg-green-500",
    blue: "bg-blue-500",
    purple: "bg-purple-500",
    yellow: "bg-yellow-500",
    orange: "bg-orange-500",
    amber: "bg-amber-500",
    pink: "bg-pink-500",
    emerald: "bg-emerald-500"
  };

  return (
    <div className="flex items-center justify-between p-2 bg-secondary/10 rounded-lg">
      <span className="text-sm">{label}</span>
      <button
        onClick={() => !disabled && onChange(!value)}
        disabled={disabled}
        className={`relative w-12 h-6 rounded-full transition ${value ? colors[color] || 'bg-primary' : 'bg-secondary'} disabled:opacity-50`}
      >
        <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition ${value ? 'right-0.5' : 'left-0.5'}`} />
      </button>
    </div>
  );
}