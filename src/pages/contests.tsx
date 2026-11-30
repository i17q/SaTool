import WeeklyEvent from "@/components/WeeklyEvent";
import { Trophy } from "lucide-react";

export default function Contests() {
  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold flex items-center gap-3"><Trophy className="w-8 h-8 text-amber-400" /> المسابقات</h1>
        <p className="text-muted-foreground mt-1">تحدٍّ جديد كل أسبوع: شارك، واحصل على النقاط، وتنافس على لوحة المتصدرين.</p>
      </div>
      <WeeklyEvent variant="page" />
    </div>
  );
}
