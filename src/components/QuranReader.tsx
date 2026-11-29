import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";

import { parseOr } from "@/lib/safe-storage";
// جميع سور القرآن الكريم (114 سورة)
const surahs = [
  { id: 1, name: "الفاتحة", verses: 7, arabicName: "سُورَةُ ٱلْفَاتِحَةِ" },
  { id: 2, name: "البقرة", verses: 286, arabicName: "سُورَةُ ٱلْبَقَرَةِ" },
  { id: 3, name: "آل عمران", verses: 200, arabicName: "سُورَةُ آلِ عِمْرَانَ" },
  { id: 4, name: "النساء", verses: 176, arabicName: "سُورَةُ النِّسَاءِ" },
  { id: 5, name: "المائدة", verses: 120, arabicName: "سُورَةُ المَائِدَةِ" },
  { id: 6, name: "الأنعام", verses: 165, arabicName: "سُورَةُ الأَنْعَامِ" },
  { id: 7, name: "الأعراف", verses: 206, arabicName: "سُورَةُ الأَعْرَافِ" },
  { id: 8, name: "الأنفال", verses: 75, arabicName: "سُورَةُ الأَنْفَالِ" },
  { id: 9, name: "التوبة", verses: 129, arabicName: "سُورَةُ التَّوْبَةِ" },
  { id: 10, name: "يونس", verses: 109, arabicName: "سُورَةُ يُونُسَ" },
  { id: 11, name: "هود", verses: 123, arabicName: "سُورَةُ هُودٍ" },
  { id: 12, name: "يوسف", verses: 111, arabicName: "سُورَةُ يُوسُفَ" },
  { id: 13, name: "الرعد", verses: 43, arabicName: "سُورَةُ الرَّعْدِ" },
  { id: 14, name: "إبراهيم", verses: 52, arabicName: "سُورَةُ إِبْرَاهِيمَ" },
  { id: 15, name: "الحجر", verses: 99, arabicName: "سُورَةُ الحِجْرِ" },
  { id: 16, name: "النحل", verses: 128, arabicName: "سُورَةُ النَّحْلِ" },
  { id: 17, name: "الإسراء", verses: 111, arabicName: "سُورَةُ الإِسْرَاءِ" },
  { id: 18, name: "الكهف", verses: 110, arabicName: "سُورَةُ الكَهْفِ" },
  { id: 19, name: "مريم", verses: 98, arabicName: "سُورَةُ مَرْيَمَ" },
  { id: 20, name: "طه", verses: 135, arabicName: "سُورَةُ طه" },
  { id: 21, name: "الأنبياء", verses: 112, arabicName: "سُورَةُ الأَنْبِيَاءِ" },
  { id: 22, name: "الحج", verses: 78, arabicName: "سُورَةُ الحَجِّ" },
  { id: 23, name: "المؤمنون", verses: 118, arabicName: "سُورَةُ المُؤْمِنُونَ" },
  { id: 24, name: "النور", verses: 64, arabicName: "سُورَةُ النُّورِ" },
  { id: 25, name: "الفرقان", verses: 77, arabicName: "سُورَةُ الفُرْقَانِ" },
  { id: 26, name: "الشعراء", verses: 227, arabicName: "سُورَةُ الشُّعَرَاءِ" },
  { id: 27, name: "النمل", verses: 93, arabicName: "سُورَةُ النَّمْلِ" },
  { id: 28, name: "القصص", verses: 88, arabicName: "سُورَةُ القَصَصِ" },
  { id: 29, name: "العنكبوت", verses: 69, arabicName: "سُورَةُ العَنْكَبُوتِ" },
  { id: 30, name: "الروم", verses: 60, arabicName: "سُورَةُ الرُّومِ" },
  { id: 31, name: "لقمان", verses: 34, arabicName: "سُورَةُ لُقْمَانَ" },
  { id: 32, name: "السجدة", verses: 30, arabicName: "سُورَةُ السَّجْدَةِ" },
  { id: 33, name: "الأحزاب", verses: 73, arabicName: "سُورَةُ الأَحْزَابِ" },
  { id: 34, name: "سبأ", verses: 54, arabicName: "سُورَةُ سَبَإٍ" },
  { id: 35, name: "فاطر", verses: 45, arabicName: "سُورَةُ فَاطِرٍ" },
  { id: 36, name: "يس", verses: 83, arabicName: "سُورَةُ يس" },
  { id: 37, name: "الصافات", verses: 182, arabicName: "سُورَةُ الصَّافَّاتِ" },
  { id: 38, name: "ص", verses: 88, arabicName: "سُورَةُ ص" },
  { id: 39, name: "الزمر", verses: 75, arabicName: "سُورَةُ الزُّمَرِ" },
  { id: 40, name: "غافر", verses: 85, arabicName: "سُورَةُ غَافِرٍ" },
  { id: 41, name: "فصلت", verses: 54, arabicName: "سُورَةُ فُصِّلَتْ" },
  { id: 42, name: "الشورى", verses: 53, arabicName: "سُورَةُ الشُّورَى" },
  { id: 43, name: "الزخرف", verses: 89, arabicName: "سُورَةُ الزُّخْرُفِ" },
  { id: 44, name: "الدخان", verses: 59, arabicName: "سُورَةُ الدُّخَانِ" },
  { id: 45, name: "الجاثية", verses: 37, arabicName: "سُورَةُ الجَاثِيَةِ" },
  { id: 46, name: "الأحقاف", verses: 35, arabicName: "سُورَةُ الأَحْقَافِ" },
  { id: 47, name: "محمد", verses: 38, arabicName: "سُورَةُ مُحَمَّدٍ" },
  { id: 48, name: "الفتح", verses: 29, arabicName: "سُورَةُ الفَتْحِ" },
  { id: 49, name: "الحجرات", verses: 18, arabicName: "سُورَةُ الحُجُرَاتِ" },
  { id: 50, name: "ق", verses: 45, arabicName: "سُورَةُ ق" },
  { id: 51, name: "الذاريات", verses: 60, arabicName: "سُورَةُ الذَّارِيَاتِ" },
  { id: 52, name: "الطور", verses: 49, arabicName: "سُورَةُ الطُّورِ" },
  { id: 53, name: "النجم", verses: 62, arabicName: "سُورَةُ النَّجْمِ" },
  { id: 54, name: "القمر", verses: 55, arabicName: "سُورَةُ القَمَرِ" },
  { id: 55, name: "الرحمن", verses: 78, arabicName: "سُورَةُ الرَّحْمَٰنِ" },
  { id: 56, name: "الواقعة", verses: 96, arabicName: "سُورَةُ الوَاقِعَةِ" },
  { id: 57, name: "الحديد", verses: 29, arabicName: "سُورَةُ الحَدِيدِ" },
  { id: 58, name: "المجادلة", verses: 22, arabicName: "سُورَةُ المُجَادَلَةِ" },
  { id: 59, name: "الحشر", verses: 24, arabicName: "سُورَةُ الحَشْرِ" },
  { id: 60, name: "الممتحنة", verses: 13, arabicName: "سُورَةُ المُمْتَحَنَةِ" },
  { id: 61, name: "الصف", verses: 14, arabicName: "سُورَةُ الصَّفِّ" },
  { id: 62, name: "الجمعة", verses: 11, arabicName: "سُورَةُ الجُمُعَةِ" },
  { id: 63, name: "المنافقون", verses: 11, arabicName: "سُورَةُ المُنَافِقُونَ" },
  { id: 64, name: "التغابن", verses: 18, arabicName: "سُورَةُ التَّغَابُنِ" },
  { id: 65, name: "الطلاق", verses: 12, arabicName: "سُورَةُ الطَّلَاقِ" },
  { id: 66, name: "التحريم", verses: 12, arabicName: "سُورَةُ التَّحْرِيمِ" },
  { id: 67, name: "الملك", verses: 30, arabicName: "سُورَةُ المُلْكِ" },
  { id: 68, name: "القلم", verses: 52, arabicName: "سُورَةُ القَلَمِ" },
  { id: 69, name: "الحاقة", verses: 52, arabicName: "سُورَةُ الحَاقَّةِ" },
  { id: 70, name: "المعارج", verses: 44, arabicName: "سُورَةُ المَعَارِجِ" },
  { id: 71, name: "نوح", verses: 28, arabicName: "سُورَةُ نُوحٍ" },
  { id: 72, name: "الجن", verses: 28, arabicName: "سُورَةُ الجِنِّ" },
  { id: 73, name: "المزمل", verses: 20, arabicName: "سُورَةُ المُزَّمِّلِ" },
  { id: 74, name: "المدثر", verses: 56, arabicName: "سُورَةُ المُدَّثِّرِ" },
  { id: 75, name: "القيامة", verses: 40, arabicName: "سُورَةُ القِيَامَةِ" },
  { id: 76, name: "الإنسان", verses: 31, arabicName: "سُورَةُ الإِنْسَانِ" },
  { id: 77, name: "المرسلات", verses: 50, arabicName: "سُورَةُ المُرْسَلَاتِ" },
  { id: 78, name: "النبأ", verses: 40, arabicName: "سُورَةُ النَّبَإِ" },
  { id: 79, name: "النازعات", verses: 46, arabicName: "سُورَةُ النَّازِعَاتِ" },
  { id: 80, name: "عبس", verses: 42, arabicName: "سُورَةُ عَبَسَ" },
  { id: 81, name: "التكوير", verses: 29, arabicName: "سُورَةُ التَّكْوِيرِ" },
  { id: 82, name: "الانفطار", verses: 19, arabicName: "سُورَةُ الانْفِطَارِ" },
  { id: 83, name: "المطففين", verses: 36, arabicName: "سُورَةُ المُطَفِّفِينَ" },
  { id: 84, name: "الانشقاق", verses: 25, arabicName: "سُورَةُ الانْشِقَاقِ" },
  { id: 85, name: "البروج", verses: 22, arabicName: "سُورَةُ البُرُوجِ" },
  { id: 86, name: "الطارق", verses: 17, arabicName: "سُورَةُ الطَّارِقِ" },
  { id: 87, name: "الأعلى", verses: 19, arabicName: "سُورَةُ الأَعْلَى" },
  { id: 88, name: "الغاشية", verses: 26, arabicName: "سُورَةُ الغَاشِيَةِ" },
  { id: 89, name: "الفجر", verses: 30, arabicName: "سُورَةُ الفَجْرِ" },
  { id: 90, name: "البلد", verses: 20, arabicName: "سُورَةُ البَلَدِ" },
  { id: 91, name: "الشمس", verses: 15, arabicName: "سُورَةُ الشَّمْسِ" },
  { id: 92, name: "الليل", verses: 21, arabicName: "سُورَةُ اللَّيْلِ" },
  { id: 93, name: "الضحى", verses: 11, arabicName: "سُورَةُ الضُّحَى" },
  { id: 94, name: "الشرح", verses: 8, arabicName: "سُورَةُ الشَّرْحِ" },
  { id: 95, name: "التين", verses: 8, arabicName: "سُورَةُ التِّينِ" },
  { id: 96, name: "العلق", verses: 19, arabicName: "سُورَةُ العَلَقِ" },
  { id: 97, name: "القدر", verses: 5, arabicName: "سُورَةُ القَدْرِ" },
  { id: 98, name: "البينة", verses: 8, arabicName: "سُورَةُ البَيِّنَةِ" },
  { id: 99, name: "الزلزلة", verses: 8, arabicName: "سُورَةُ الزَّلْزَلَةِ" },
  { id: 100, name: "العاديات", verses: 11, arabicName: "سُورَةُ العَادِيَاتِ" },
  { id: 101, name: "القارعة", verses: 11, arabicName: "سُورَةُ القَارِعَةِ" },
  { id: 102, name: "التكاثر", verses: 8, arabicName: "سُورَةُ التَّكَاثُرِ" },
  { id: 103, name: "العصر", verses: 3, arabicName: "سُورَةُ العَصْرِ" },
  { id: 104, name: "الهمزة", verses: 9, arabicName: "سُورَةُ الهُمَزَةِ" },
  { id: 105, name: "الفيل", verses: 5, arabicName: "سُورَةُ الفِيلِ" },
  { id: 106, name: "قريش", verses: 4, arabicName: "سُورَةُ قُرَيْشٍ" },
  { id: 107, name: "الماعون", verses: 7, arabicName: "سُورَةُ المَاعُونِ" },
  { id: 108, name: "الكوثر", verses: 3, arabicName: "سُورَةُ الكَوْثَرِ" },
  { id: 109, name: "الكافرون", verses: 6, arabicName: "سُورَةُ الكَافِرُونَ" },
  { id: 110, name: "النصر", verses: 3, arabicName: "سُورَةُ النَّصْرِ" },
  { id: 111, name: "المسد", verses: 5, arabicName: "سُورَةُ المَسَدِ" },
  { id: 112, name: "الإخلاص", verses: 4, arabicName: "سُورَةُ الإِخْلَاصِ" },
  { id: 113, name: "الفلق", verses: 5, arabicName: "سُورَةُ الفَلَقِ" },
  { id: 114, name: "الناس", verses: 6, arabicName: "سُورَةُ النَّاسِ" }
];

export default function QuranReader() {
  const { user, addPoints } = useAuth();
  const [selectedSurah, setSelectedSurah] = useState<any>(null);
  const [readVerses, setReadVerses] = useState<Set<string>>(new Set());
  const [totalPoints, setTotalPoints] = useState(0);
  const [message, setMessage] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const [verses, setVerses] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const versesPerPage = 10;

  useEffect(() => {
    if (user) {
      const saved = localStorage.getItem(`quran_read_${user.id}`);
      if (saved) {
        setReadVerses(new Set(parseOr<any>(saved, [])));
      }
      const savedPoints = localStorage.getItem(`quran_points_${user.id}`);
      if (savedPoints) {
        setTotalPoints(parseInt(savedPoints));
      }
    }
  }, [user]);

  // جلب الآيات من API
  const fetchVerses = async (surahId: number, start: number, end: number) => {
    setLoading(true);
    try {
      const response = await fetch(`https://api.alquran.cloud/v1/surah/${surahId}/ar.alafasy`);
      const data = await response.json();
      if (data.code === 200 && data.data) {
        const allVerses = data.data.ayahs.map((ayah: any) => ayah.text);
        return allVerses.slice(start, end);
      }
    } catch (error) {
      console.error("Error fetching verses:", error);
    }
    setLoading(false);
    return [];
  };

  useEffect(() => {
    if (selectedSurah) {
      const startIdx = currentPage * versesPerPage;
      const endIdx = Math.min(startIdx + versesPerPage, selectedSurah.verses);
      fetchVerses(selectedSurah.id, startIdx, endIdx).then(fetchedVerses => {
        setVerses(fetchedVerses);
        setLoading(false);
      });
    }
  }, [selectedSurah, currentPage]);

  const markVerseAsRead = (verseIndex: number, verseText: string) => {
    if (!user) {
      setMessage("⚠️ يجب تسجيل الدخول أولاً");
      setTimeout(() => setMessage(""), 2000);
      return;
    }
    
    const key = `${selectedSurah.id}_${verseIndex}`;
    if (readVerses.has(key)) {
      setMessage("⚠️ هذه الآية تمت قراءتها مسبقاً");
      setTimeout(() => setMessage(""), 2000);
      return;
    }
    
    const newSet = new Set(readVerses);
    newSet.add(key);
    setReadVerses(newSet);
    localStorage.setItem(`quran_read_${user.id}`, JSON.stringify(Array.from(newSet)));
    
    const earnedPoints = 10;
    const newPoints = totalPoints + earnedPoints;
    setTotalPoints(newPoints);
    localStorage.setItem(`quran_points_${user.id}`, newPoints.toString());
    
    if (addPoints) addPoints(earnedPoints);
    
    setMessage(`✅ +${earnedPoints} نقطة! تم قراءة الآية ${verseIndex + 1}`);
    setTimeout(() => setMessage(""), 3000);
  };

  const getReadCount = () => {
    return readVerses.size;
  };

  const getTotalVerses = () => {
    return surahs.reduce((sum, s) => sum + s.verses, 0);
  };

  if (selectedSurah) {
    const totalVerses = selectedSurah.verses;
    const startIdx = currentPage * versesPerPage;
    const endIdx = Math.min(startIdx + versesPerPage, totalVerses);
    const hasMore = endIdx < totalVerses;
    const hasPrev = currentPage > 0;
    const isPageComplete = verses.every((_, idx) => readVerses.has(`${selectedSurah.id}_${startIdx + idx}`));
    
    return (
      <div>
        <div className="flex justify-between items-center mb-4">
          <button onClick={() => setSelectedSurah(null)} className="text-primary">
            ← العودة للقائمة
          </button>
          <div className="flex gap-2">
            {hasPrev && (
              <button onClick={() => setCurrentPage(prev => prev - 1)} className="px-3 py-1 bg-secondary rounded-lg">
                ➡️ السابق
              </button>
            )}
            {hasMore && (
              <button onClick={() => setCurrentPage(prev => prev + 1)} className="px-3 py-1 bg-primary rounded-lg">
                التالي ⬅️
              </button>
            )}
          </div>
        </div>
        
        <div className="bg-card border border-primary/30 rounded-2xl p-6">
          <h2 className="text-2xl font-bold text-center mb-2">{selectedSurah.name}</h2>
          <p className="text-center text-muted-foreground mb-6">{selectedSurah.arabicName} | عدد الآيات: {totalVerses}</p>
          <p className="text-center text-sm text-primary mb-4">📖 الصفحة {currentPage + 1} من {Math.ceil(totalVerses / versesPerPage)}</p>
          
          {loading ? (
            <div className="text-center py-8">⏳ جاري تحميل الآيات...</div>
          ) : (
            <div className="space-y-4 max-h-[500px] overflow-y-auto">
              {verses.map((verse, idx) => {
                const actualIdx = startIdx + idx;
                const key = `${selectedSurah.id}_${actualIdx}`;
                const isRead = readVerses.has(key);
                return (
                  <div key={idx} className={`p-4 rounded-lg ${isRead ? "bg-green-500/10 border border-green-500/30" : "bg-secondary/20"}`}>
                    <div className="flex justify-between items-start gap-4">
                      <p className="text-lg leading-loose text-right flex-1">{verse}</p>
                      <div className="flex flex-col items-center gap-2">
                        <span className="text-sm text-muted-foreground">الآية {actualIdx + 1}</span>
                        {!isRead ? (
                          <button onClick={() => markVerseAsRead(actualIdx, verse)} className="px-3 py-1 bg-primary text-white rounded-lg text-sm">
                            ✅ قرأتها
                          </button>
                        ) : (
                          <span className="text-green-400 text-sm">✓ مقروءة</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          
          {isPageComplete && (
            <div className="mt-4 text-center text-green-400 text-sm">
              🎉 أكملت هذه الصفحة! انتقل إلى التالي.
            </div>
          )}
        </div>
      </div>
    );
  }

  const completedSurahs = surahs.filter(s => {
    for (let i = 0; i < s.verses; i++) {
      if (!readVerses.has(`${s.id}_${i}`)) return false;
    }
    return true;
  }).length;

  return (
    <div className="space-y-6">
      {/* الإحصائيات */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-r from-emerald-600 to-teal-600 rounded-2xl p-4 text-center text-white">
          <p className="text-2xl font-bold">{getReadCount()}</p>
          <p className="text-xs opacity-90">آية مقروءة</p>
        </div>
        <div className="bg-gradient-to-r from-blue-600 to-cyan-600 rounded-2xl p-4 text-center text-white">
          <p className="text-2xl font-bold">{completedSurahs}</p>
          <p className="text-xs opacity-90">سورة مكتملة</p>
        </div>
        <div className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl p-4 text-center text-white">
          <p className="text-2xl font-bold">{totalPoints}</p>
          <p className="text-xs opacity-90">نقطة</p>
        </div>
        <div className="bg-gradient-to-r from-orange-600 to-red-600 rounded-2xl p-4 text-center text-white">
          <p className="text-2xl font-bold">{Math.round((getReadCount() / getTotalVerses()) * 100)}%</p>
          <p className="text-xs opacity-90">إنجاز</p>
        </div>
      </div>
      
      {/* قائمة السور */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 max-h-[500px] overflow-y-auto p-2">
        {surahs.map(surah => {
          let readCount = 0;
          for (let i = 0; i < surah.verses; i++) {
            if (readVerses.has(`${surah.id}_${i}`)) readCount++;
          }
          const isCompleted = readCount === surah.verses;
          return (
            <div key={surah.id} onClick={() => { setSelectedSurah(surah); setCurrentPage(0); }} className="bg-card border border-border rounded-xl p-4 cursor-pointer hover:border-primary/50 transition relative">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-bold">{surah.name}</h3>
                  <p className="text-xs text-muted-foreground">{surah.arabicName}</p>
                </div>
                {isCompleted && <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded">✅ كاملة</span>}
                {!isCompleted && readCount > 0 && <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded">{readCount}/{surah.verses}</span>}
              </div>
              <p className="text-xs text-muted-foreground mt-2">عدد الآيات: {surah.verses}</p>
              {!isCompleted && readCount > 0 && (
                <div className="mt-2 w-full bg-secondary rounded-full h-1">
                  <div className="bg-primary h-1 rounded-full" style={{ width: `${(readCount / surah.verses) * 100}%` }}></div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      
      {/* رسالة */}
      {message && (
        <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 bg-gray-900 border border-primary/50 rounded-lg px-6 py-3 shadow-xl z-50">
          <p className="text-primary">{message}</p>
        </div>
      )}
      
      {/* إجمالي النقاط */}
      <div className="text-center text-muted-foreground text-sm">
        💡 اقرأ آية واحصل على 10 نقاط | إكمال سورة يمنحك 100 نقطة إضافية | ختم القرآن كاملاً يمنحك 5000 نقطة!
      </div>
    </div>
  );
}