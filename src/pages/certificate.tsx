import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useParams } from "wouter";

export default function CertificatePage() {
  const { user } = useAuth();
  const params = useParams();
  const [certificate, setCertificate] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      const certificates = JSON.parse(localStorage.getItem(`certificates_${user.id}`) || "[]");
      const found = certificates.find((c: any) => c.courseId === parseInt(params.id));
      setCertificate(found);
    }
    setLoading(false);
  }, [user, params.id]);

  if (loading) {
    return <div className="text-center py-16">جاري التحميل...</div>;
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-red-500">⚠️ غير مسجل دخول</h1>
        <p className="text-muted-foreground mt-2">يجب تسجيل الدخول لعرض الشهادة</p>
      </div>
    );
  }

  if (!certificate) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-yellow-500">⚠️ لا توجد شهادة</h1>
        <p className="text-muted-foreground mt-2">لم تقم بإكمال هذه الدورة بعد</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <div className="bg-gradient-to-br from-primary/20 to-secondary/20 rounded-2xl p-8 border border-primary/30 shadow-2xl">
        {/* خلفية الشهادة */}
        <div className="bg-white rounded-xl p-8 text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-yellow-500 to-orange-500"></div>
          <div className="absolute bottom-0 left-0 w-full h-2 bg-gradient-to-r from-orange-500 to-yellow-500"></div>
          
          {/* شعار */}
          <div className="mb-6">
            <div className="inline-block px-4 py-2 bg-primary/10 rounded-full text-primary font-bold text-sm">
              🎓 SaTool Academy
            </div>
          </div>
          
          {/* عنوان الشهادة */}
          <h1 className="text-4xl font-bold text-gray-800 mb-2">شهادة إتمام</h1>
          <p className="text-gray-500 mb-8">Certificate of Completion</p>
          
          {/* نص الشهادة */}
          <p className="text-gray-600 mb-4">هذه الشهادة تُمنح لـ</p>
          <h2 className="text-3xl font-bold text-primary mb-4">{certificate.userName}</h2>
          <p className="text-gray-600 mb-2">لإكماله/ها بنجاح دورة</p>
          <h3 className="text-2xl font-bold text-gray-800 mb-6">{certificate.courseTitle}</h3>
          
          <div className="flex justify-between items-center mt-8 pt-4 border-t border-gray-200">
            <div className="text-right">
              <p className="text-gray-500 text-sm">تاريخ الإصدار</p>
              <p className="text-gray-700 font-medium">
                {new Date(certificate.completedAt).toLocaleDateString("ar-EG")}
              </p>
            </div>
            <div className="text-left">
              <p className="text-gray-500 text-sm">معرف الشهادة</p>
              <p className="text-gray-700 font-mono text-xs">{certificate.id}</p>
            </div>
          </div>
          
          {/* توقيع */}
          <div className="mt-6 pt-4 border-t border-gray-200">
            <p className="text-gray-600 text-sm">SaTool Academy</p>
            <p className="text-gray-400 text-xs">منصة الأدوات العربية الأولى</p>
          </div>
        </div>
        
        {/* أزرار */}
        <div className="flex gap-4 justify-center mt-6">
          <button 
            onClick={() => window.print()} 
            className="px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition flex items-center gap-2"
          >
            🖨️ طباعة الشهادة
          </button>
          <button 
            onClick={() => {
              const element = document.querySelector('.bg-white');
              if (element) {
                // تصدير كصورة بسيط
                alert("سيتم إضافة خاصية التحميل كصورة قريباً");
              }
            }} 
            className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition flex items-center gap-2"
          >
            📥 تحميل كصورة
          </button>
        </div>
      </div>
    </div>
  );
}