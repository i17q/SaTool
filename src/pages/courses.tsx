import { useState } from "react";

export default function Courses() {
  const [count, setCount] = useState(0);
  
  console.log("✅ Courses component rendered");
  
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-4xl font-bold text-white text-center mb-4">📚 أكاديمية SaTool</h1>
      <p className="text-muted-foreground text-center mb-8">دورات تدريبية في الأمن السيبراني والاختراق الأخلاقي</p>
      
      <div className="text-center">
        <button 
          onClick={() => setCount(count + 1)}
          className="px-6 py-3 bg-primary text-white rounded-xl hover:bg-primary/80 transition"
        >
          Click me: {count}
        </button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
        {[1,2,3,4,5,6].map(i => (
          <div key={i} className="bg-card border border-border rounded-xl p-5">
            <h3 className="text-lg font-bold text-white">دورة تدريبية #{i}</h3>
            <p className="text-muted-foreground text-sm">هذه دورة تجريبية</p>
          </div>
        ))}
      </div>
    </div>
  );
}