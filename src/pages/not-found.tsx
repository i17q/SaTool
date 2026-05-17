export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-primary mb-4">404</h1>
        <p className="text-xl text-white mb-6">الصفحة غير موجودة</p>
        <a href="/" className="px-6 py-3 bg-primary text-white rounded-xl hover:bg-primary/90">
          العودة للرئيسية
        </a>
      </div>
    </div>
  );
}