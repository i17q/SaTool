// ============= نظام الصيانة المتقدم =============

export interface MaintenanceSettings {
  isActive: boolean;
  mode: 'full' | 'partial';
  sections: string[];
  message: string;
  endTime: string | null;
  duration: {
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
  };
}

const STORAGE_KEY = 'maintenance_settings';

const defaultSettings: MaintenanceSettings = {
  isActive: false,
  mode: 'partial',
  sections: [],
  message: '🚧 جاري أعمال الصيانة والتطوير، نعتذر عن الإزعاج. سنعود قريباً!',
  endTime: null,
  duration: { days: 0, hours: 0, minutes: 0, seconds: 0 },
};

// جلب إعدادات الصيانة
export const getMaintenanceSettings = (): MaintenanceSettings => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
      const parsed = JSON.parse(data);
      // التحقق من انتهاء الوقت
      if (parsed.isActive && parsed.endTime) {
        const now = new Date().getTime();
        const end = new Date(parsed.endTime).getTime();
        if (now >= end) {
          // ✅ انتهت الصيانة تلقائياً
          parsed.isActive = false;
          parsed.endTime = null;
          saveMaintenanceSettings(parsed);
          return parsed;
        }
      }
      return { ...defaultSettings, ...parsed };
    }
  } catch (e) {
    console.error('Error loading maintenance settings:', e);
  }
  return defaultSettings;
};

// حفظ إعدادات الصيانة
export const saveMaintenanceSettings = (settings: MaintenanceSettings): void => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
};

// التحقق من حالة الصيانة لقسم معين
export const isSectionUnderMaintenance = (section: string): boolean => {
  const settings = getMaintenanceSettings();
  if (!settings.isActive) return false;
  if (settings.mode === 'full') return true;
  return settings.sections.includes(section);
};

// حساب الوقت المتبقي (أيام، ساعات، دقائق، ثواني)
export const getRemainingTime = (endTime: string | null): { days: number; hours: number; minutes: number; seconds: number } | null => {
  if (!endTime) return null;
  const now = new Date().getTime();
  const end = new Date(endTime).getTime();
  const diff = end - now;
  if (diff <= 0) return null;
  
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((diff % (1000 * 60)) / 1000);
  
  return { days, hours, minutes, seconds };
};

// حساب المدة الإجمالية بالثواني
export const getTotalSeconds = (duration: { days: number; hours: number; minutes: number; seconds: number }): number => {
  return (duration.days * 24 * 60 * 60) + (duration.hours * 60 * 60) + (duration.minutes * 60) + duration.seconds;
};

// حساب نسبة التقدم
export const getProgress = (endTime: string | null, totalDuration: number): number => {
  if (!endTime || totalDuration === 0) return 0;
  const now = new Date().getTime();
  const end = new Date(endTime).getTime();
  const start = end - (totalDuration * 1000);
  const diff = end - now;
  if (diff <= 0) return 100;
  const progress = ((totalDuration * 1000 - diff) / (totalDuration * 1000)) * 100;
  return Math.min(100, Math.max(0, Math.round(progress)));
};