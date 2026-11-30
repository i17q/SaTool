import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { getRemainingTime, getProgress, MaintenanceSettings, getTotalSeconds } from '@/lib/maintenance';
import { Construction, Clock, AlertTriangle, Wrench, CheckCircle, ArrowLeft, Home } from 'lucide-react';

interface MaintenanceScreenProps {
  settings: MaintenanceSettings;
  section?: string;
}

export default function MaintenanceScreen({ settings, section }: MaintenanceScreenProps) {
  const [, setLocation] = useLocation();
  const [timeLeft, setTimeLeft] = useState<{ days: number; hours: number; minutes: number; seconds: number } | null>(null);
  const [progress, setProgress] = useState(0);
  const [isEnded, setIsEnded] = useState(false);

  const totalDuration = getTotalSeconds(settings.duration);

  useEffect(() => {
    // ✅ التحقق المستمر من انتهاء الوقت
    const checkEnd = () => {
      if (!settings.endTime) return;
      const now = new Date().getTime();
      const end = new Date(settings.endTime).getTime();
      if (now >= end) {
        setIsEnded(true);
        // ✅ إلغاء الصيانة تلقائياً
        const updatedSettings = { ...settings, isActive: false, endTime: null };
        localStorage.setItem('maintenance_settings', JSON.stringify(updatedSettings));
        // ✅ إعادة تحميل الصفحة للدخول الطبيعي
        window.location.reload();
        return true;
      }
      return false;
    };

    const updateTimer = () => {
      if (checkEnd()) return;
      
      if (!settings.endTime) {
        setTimeLeft(null);
        setProgress(100);
        return;
      }

      const remaining = getRemainingTime(settings.endTime);
      setTimeLeft(remaining);
      
      if (remaining) {
        const prog = getProgress(settings.endTime, totalDuration);
        setProgress(prog);
      } else {
        setProgress(100);
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [settings.endTime, settings.duration, totalDuration]);

  const sectionName = section 
    ? section.charAt(0).toUpperCase() + section.slice(1) 
    : 'الموقع';

  // ✅ إذا انتهت الصيانة، نعيد التوجيه للصفحة الرئيسية
  if (isEnded) {
    return null;
  }

  // ✅ إذا لم تكن الصيانة مفعلة، نعيد التوجيه
  if (!settings.isActive) {
    setLocation('/');
    return null;
  }

  return (
    <div className="force-dark min-h-screen flex items-center justify-center bg-gradient-to-br from-red-950 via-red-900 to-red-800 p-4 relative overflow-hidden">
      
      {/* خلفية متحركة */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-10 left-10 w-64 h-64 bg-red-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-10 right-10 w-80 h-80 bg-orange-500/10 rounded-full blur-3xl animate-pulse delay-700"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl animate-pulse delay-1000"></div>
        
        {/* جسيمات متحركة */}
        <div className="absolute inset-0">
          {[...Array(20)].map((_, i) => (
            <div
              key={i}
              className="absolute w-1.5 h-1.5 bg-red-400/30 rounded-full animate-float"
              style={{
                top: `${Math.random() * 100}%`,
                left: `${Math.random() * 100}%`,
                animationDuration: `${3 + Math.random() * 5}s`,
                animationDelay: `${Math.random() * 5}s`,
                width: `${2 + Math.random() * 4}px`,
                height: `${2 + Math.random() * 4}px`,
              }}
            />
          ))}
        </div>
        
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-red-400/30 to-transparent animate-slide-right"></div>
        <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-orange-400/30 to-transparent animate-slide-left"></div>
      </div>

      {/* البطاقة الرئيسية */}
      <div className="max-w-3xl w-full bg-black/50 backdrop-blur-xl border border-red-500/30 rounded-3xl p-8 md:p-14 shadow-2xl shadow-red-500/20 text-center relative z-10 transform scale-105">
        
        {/* زر الرجوع */}
        <button
          onClick={() => setLocation('/')}
          className="absolute top-4 left-4 md:top-6 md:left-6 flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl text-white/80 hover:text-white transition-all duration-300 text-sm group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span>رجوع</span>
          <Home className="w-4 h-4 opacity-50" />
        </button>

        {/* شعار الموقع */}
        <div className="flex items-center justify-center gap-3 mb-6">
          <div className="bg-red-500/20 border border-red-500/30 rounded-full p-2">
            <Wrench className="w-8 h-8 text-red-400" />
          </div>
          <span className="text-2xl font-bold text-white tracking-wider">Sa<span className="text-red-400">Tool</span></span>
        </div>

        {/* أيقونة الصيانة */}
        <div className="relative mb-6">
          <div className="w-28 h-28 mx-auto bg-red-500/20 rounded-full flex items-center justify-center border border-red-500/30 animate-bounce">
            <Construction className="w-14 h-14 text-red-400" />
          </div>
          <div className="absolute -top-1 -right-1 w-6 h-6 bg-red-500 rounded-full animate-ping"></div>
        </div>

        {/* العنوان */}
        <h1 className="text-3xl md:text-5xl font-bold text-white mb-3">
          🚧 {sectionName} في الصيانة
        </h1>
        
        <div className="flex items-center justify-center gap-2 text-red-300 text-sm mb-6">
          <AlertTriangle className="w-4 h-4" />
          <span>نعتذر عن الإزعاج، نعمل على تحسين تجربتك</span>
        </div>

        {/* المؤقت التنازلي - أيام، ساعات، دقائق، ثواني */}
        {settings.endTime && timeLeft && (
          <div className="mb-8">
            <div className="flex items-center justify-center gap-3 text-white/70 text-sm mb-4">
              <Clock className="w-5 h-5" />
              <span>الوقت المتبقي حتى الانتهاء:</span>
            </div>
            
            <div className="flex justify-center gap-4 md:gap-6 font-mono">
              {/* الأيام */}
              <div className="text-center">
                <div className="bg-black/50 border border-red-500/30 rounded-2xl px-5 py-4 min-w-[70px] md:min-w-[90px]">
                  <span className="text-4xl md:text-6xl font-bold text-red-400 animate-pulse">
                    {String(timeLeft.days).padStart(2, '0')}
                  </span>
                </div>
                <span className="text-xs text-white/50 mt-2 block font-bold">أيام</span>
              </div>
              
              {/* الساعات */}
              <div className="text-center">
                <div className="bg-black/50 border border-red-500/30 rounded-2xl px-5 py-4 min-w-[70px] md:min-w-[90px]">
                  <span className="text-4xl md:text-6xl font-bold text-red-400 animate-pulse">
                    {String(timeLeft.hours).padStart(2, '0')}
                  </span>
                </div>
                <span className="text-xs text-white/50 mt-2 block font-bold">ساعات</span>
              </div>
              
              {/* الدقائق */}
              <div className="text-center">
                <div className="bg-black/50 border border-red-500/30 rounded-2xl px-5 py-4 min-w-[70px] md:min-w-[90px]">
                  <span className="text-4xl md:text-6xl font-bold text-red-400 animate-pulse">
                    {String(timeLeft.minutes).padStart(2, '0')}
                  </span>
                </div>
                <span className="text-xs text-white/50 mt-2 block font-bold">دقائق</span>
              </div>
              
              {/* الثواني */}
              <div className="text-center">
                <div className="bg-black/50 border border-red-500/30 rounded-2xl px-5 py-4 min-w-[70px] md:min-w-[90px]">
                  <span className="text-4xl md:text-6xl font-bold text-red-400 animate-pulse">
                    {String(timeLeft.seconds).padStart(2, '0')}
                  </span>
                </div>
                <span className="text-xs text-white/50 mt-2 block font-bold">ثواني</span>
              </div>
            </div>

            {/* شريط التقدم */}
            <div className="mt-6">
              <div className="flex justify-between text-sm text-white/60 mb-2">
                <span className="flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-red-400" />
                  التقدم
                </span>
                <span className="text-red-400 font-bold">{Math.round(progress)}% مكتمل</span>
              </div>
              <div className="w-full bg-black/30 rounded-full h-3 overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-red-500 to-orange-400 rounded-full transition-all duration-1000"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* الرسالة */}
        <div className="bg-black/30 border border-red-500/20 rounded-xl p-4 mb-6">
          <p className="text-white/80 text-base md:text-lg leading-relaxed">
            {settings.message || '🚧 جاري أعمال الصيانة والتطوير، نعتذر عن الإزعاج. سنعود قريباً!'}
          </p>
        </div>

        {/* عبارة إضافية */}
        <div className="mt-4">
          <p className="text-white/50 text-sm">
            نعمل حالياً على تحسين المنصة وإضافة محتوى جديد. شكراً لصبركم ❤️
          </p>
        </div>

        {/* أيقونة الأدوات في الأسفل */}
        <div className="flex justify-center gap-3 text-red-500/40 text-xs mt-6">
          <span>🛠️ جاري التحسين والتطوير</span>
          <span className="animate-pulse">●</span>
          <span>✨ قريباً</span>
        </div>
      </div>

      {/* CSS */}
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px) scale(1); opacity: 0.3; }
          50% { transform: translateY(-20px) scale(1.5); opacity: 0.8; }
        }
        .animate-float {
          animation: float linear infinite;
        }
        @keyframes slide-right {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        @keyframes slide-left {
          0% { transform: translateX(100%); }
          100% { transform: translateX(-100%); }
        }
        .animate-slide-right {
          animation: slide-right 4s linear infinite;
        }
        .animate-slide-left {
          animation: slide-left 4s linear infinite;
        }
        .animate-pulse {
          animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
      `}</style>
    </div>
  );
}