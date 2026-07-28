import React, { useState } from 'react';

const ChatBotDashboard = () => {
  // إدارة حالة الدردشة
  const [messages, setMessages] = useState([
    { id: 1, sender: 'bot', text: 'مرحباً! أنا مساعدك الذكي. كيف يمكنني مساعدتك اليوم؟' },
  ]);
  const [input, setInput] = useState('');

  const handleSend = () => {
    if (!input.trim()) return;
    
    // إضافة رسالة المستخدم
    const newMessage = { id: Date.now(), sender: 'user', text: input };
    setMessages((prev) => [...prev, newMessage]);
    setInput('');

    // محاكاة رد البوت (تأخير ثانية)
    setTimeout(() => {
      setMessages((prev) => [
        ...prev, 
        { id: Date.now() + 1, sender: 'bot', text: 'تم استلام رسالتك! جاري معالجة طلبك...' }
      ]);
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-[#141424] text-white font-sans flex flex-col relative overflow-hidden">
      
      {/* ============== شريط التنقل العلوي (Header) ============== */}
      <header className="flex justify-between items-center px-8 py-4 border-b border-gray-800 bg-[#141424] z-10">
        <div className="flex items-center gap-6">
          <h1 className="text-xl font-bold tracking-wide text-purple-300">SaTool</h1>
          <nav className="hidden md:flex gap-6 text-sm text-gray-400">
            <span className="text-white cursor-pointer">الرئيسية</span>
            <span className="hover:text-white cursor-pointer">الأدوات</span>
            <span className="hover:text-white cursor-pointer">الإعدادات</span>
          </nav>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="bg-[#1e1e30] px-3 py-1 rounded-full border border-gray-700 text-xs flex items-center gap-2">
            <span className="w-2 h-2 bg-green-500 rounded-full"></span>
            متصل
          </div>
          <div className="w-8 h-8 rounded-full bg-gradient-to-r from-purple-500 to-blue-500 flex items-center justify-center text-sm font-bold cursor-pointer">
            أ
          </div>
        </div>
      </header>


      {/* ============== المنطقة الرئيسية (الشات والبوت) ============== */}
      <main className="flex-1 flex flex-col lg:flex-row gap-0 p-6 h-[calc(100vh-80px)]">
        
        {/* --- القسم 1: الشات (الجهة اليسرى أو الأعلى في الموبايل) --- */}
        <div className="flex-1 bg-[#18182b] rounded-r-xl lg:rounded-r-none lg:rounded-l-xl border border-gray-700 border-r-0 lg:border-r lg:border-gray-700 flex flex-col h-full">
          
          {/* رأس الشات */}
          <div className="p-4 border-b border-gray-700 flex items-center justify-between bg-[#1a1a2e]">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <h2 className="font-bold text-gray-200">المحادثة المباشرة</h2>
            </div>
            <span className="text-xs text-gray-500 bg-[#141424] px-3 py-1 rounded-full border border-gray-700">Chat ID: #001</span>
          </div>

          {/* مساحة الرسائل */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4 flex flex-col">
            {messages.map((msg) => (
              <div 
                key={msg.id} 
                className={`flex w-full ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div 
                  className={`max-w-[75%] p-3 rounded-2xl text-sm leading-relaxed shadow-md ${
                    msg.sender === 'user' 
                    ? 'bg-purple-600 text-white rounded-tr-none' 
                    : 'bg-[#242438] text-gray-300 rounded-tl-none border border-gray-700'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
          </div>

          {/* حقل الإدخال */}
          <div className="p-4 border-t border-gray-700 bg-[#14142a] flex gap-3">
            <input 
              type="text" 
              className="flex-1 bg-[#1c1c30] border border-gray-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition text-white placeholder-gray-500"
              placeholder="اكتب رسالة واضغط Enter..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            />
            <button 
              onClick={handleSend} 
              className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-xl text-sm font-medium transition shadow-lg shadow-purple-900/30"
            >
              إرسال
            </button>
          </div>
        </div>


        {/* --- القسم 2: البوت (الجهة اليمنى أو الأسفل في الموبايل) --- */}
        <div className="w-full lg:w-[400px] bg-[#18182b] rounded-l-xl lg:rounded-r-xl border border-gray-700 border-t-0 lg:border-t lg:border-l-0 flex flex-col h-full mt-4 lg:mt-0">
          
          {/* رأس البوت */}
          <div className="p-4 border-b border-gray-700 bg-[#1a1a2e] flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-lg shadow-lg shadow-purple-900/40">
              🤖
            </div>
            <div>
              <h3 className="font-bold text-sm text-gray-200">مساعد SaTool AI</h3>
              <p className="text-[10px] text-gray-500">أونلاين • جاهز للعمل</p>
            </div>
          </div>

          {/* محتوى البوت */}
          <div className="flex-1 p-6 flex flex-col items-start justify-center gap-6 relative overflow-hidden">
            {/* خلفية زخرفية */}
            <div className="absolute top-[-50px] right-[-50px] w-40 h-40 bg-purple-500/10 rounded-full blur-[60px] pointer-events-none"></div>
            
            <div className="bg-[#242438] p-6 rounded-xl border border-gray-700 w-full shadow-inner relative z-10">
              <h4 className="text-purple-300 font-bold text-sm mb-2">📊 حالة النظام</h4>
              <div className="space-y-2 text-xs text-gray-400">
                <div className="flex justify-between border-b border-gray-700 pb-1"><span>حالة الذكاء الاصطناعي:</span> <span className="text-green-400">فعال</span></div>
                <div className="flex justify-between border-b border-gray-700 pb-1"><span>وقت الاستجابة:</span> <span className="text-purple-300">~0.4s</span></div>
                <div className="flex justify-between"><span>جلسات اليوم:</span> <span className="text-white">12</span></div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 w-full relative z-10">
              <button className="bg-[#14142a] hover:bg-[#2e2e48] border border-gray-600 rounded-xl py-4 text-xs text-gray-300 transition flex flex-col items-center gap-1">
                <span className="text-lg">📈</span>
                تحليل البيانات
              </button>
              <button className="bg-[#14142a] hover:bg-[#2e2e48] border border-gray-600 rounded-xl py-4 text-xs text-gray-300 transition flex flex-col items-center gap-1">
                <span className="text-lg">⚡</span>
                أوامر سريعة
              </button>
            </div>

            {/* آخر رسالة من البوت */}
            <div className="mt-auto w-full p-3 bg-[#0f0f1a] border border-gray-700 rounded-xl text-xs text-gray-400 text-right border-r-4 border-r-purple-500">
              <span className="block text-white font-bold text-[10px] mb-1 text-right">آخر نشاط:</span>
              "جاري تحديث البيانات التحليلية..."
            </div>
          </div>
        </div>

      </main>

      {/* ============== الزر العائم (Floating Button) ============== */}
      <button className="fixed bottom-6 right-6 w-14 h-14 bg-purple-600 hover:bg-purple-700 rounded-full flex items-center justify-center shadow-2xl shadow-purple-900/60 text-white text-2xl transition transform hover:scale-110 z-50">
        💬
      </button>

    </div>
  );
};

export default ChatBotDashboard;